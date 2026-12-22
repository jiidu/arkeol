/*
  Arkeol v0.3.5 · Copyright (C) 2026 JP Hakoluoto
  Free software under the GNU GPL v3 or later, with an attribution term (see LICENSE and NOTICE).
  tent.js – the inside of the tent at the camp: a calm place with its own music, the relic shelf,
            the photo board, the wardrobe trunk and the layer album (jump to any layer you have reached)
*/
'use strict';
let inTent = false,
  tentSnap = null,
  tentBack = null;
(function () {
  const saved = readSavedStore();
  if (saved) {
    store.shots = saved.shots || {};
    store.maxLayer = saved.maxLayer || 1;
  }
})();

BIOME_BACKGROUNDS.tent = bgSet([96, 70, 44], 3900);
BIOME_TILE_TEXTURES.tent = biomeSet([120, 90, 56], [176, 146, 100], [150, 120, 80], [210, 180, 130], 4000);

/* a slow lullaby: soft pad, music box and a little harp */
TRACKS.tent = {
  bpm: 54,
  step(time, beat, music) {
    const eighth = music.eighth;
    const chords = [
      [48, 55, 60, 64],
      [45, 52, 57, 60],
      [41, 48, 53, 57],
      [43, 50, 55, 59],
    ];
    const chordIndex = Math.floor(beat / 16) % 4;
    if (beat % 16 === 0) {
      music.pad(time, chords[chordIndex], eighth * 16, 'sine', 0.018, 900);
      music.bassN(time, chords[chordIndex][0] - 12, eighth * 16, 0.035, true);
    }
    const melody = [0, 2, 3, 1, 2, 3, 1, 0];
    if (beat % 2 === 0 && Math.random() < 0.85)
      music.box(time, chords[chordIndex][melody[((beat / 2) | 0) % 8]] + 24);
    if (beat % 8 === 5 && Math.random() < 0.45) music.harp(time, chords[chordIndex][2] + 12);
    if (Math.random() < 0.03) music.crackle(time);
  },
  tension: false,
};
if (typeof TRACKSETS !== 'undefined') TRACKSETS.tent = ['tent'];

/* ------------------------------------------------ a photograph of every layer you have cleared */
function recordLayerShot() {
  if (inDebug || inVoid || inTent) return;
  store.shots = store.shots || {};
  if (!store.shots[level]) store.shots[level] = { b: biome, e: era || '', s: (Math.random() * 1e9) | 0 };
  store.maxLayer = Math.max(store.maxLayer || 1, level + 1);
  save();
}
const BIOPAL = {
  normal: [
    [60, 44, 32],
    [118, 84, 56],
    [170, 130, 90],
  ],
  hot: [
    [70, 30, 20],
    [150, 70, 40],
    [240, 140, 60],
  ],
  cold: [
    [30, 40, 60],
    [100, 130, 170],
    [210, 230, 250],
  ],
  moss: [
    [26, 40, 24],
    [70, 110, 50],
    [150, 200, 100],
  ],
  shroom: [
    [36, 24, 50],
    [100, 70, 140],
    [200, 150, 255],
  ],
  void: [
    [30, 6, 12],
    [90, 20, 40],
    [200, 60, 80],
  ],
};
function drawLayerShot(canvas, layer, info) {
  const shotWidth = 96,
    shotHeight = 64;
  canvas.width = shotWidth;
  canvas.height = shotHeight;
  const context = canvas.getContext('2d'),
    random = mulberry32((info && info.s) || layer * 977),
    palette = BIOPAL[info && info.b] || BIOPAL.normal;
  const colorAt = (paletteIndex, brightness) =>
    `rgb(${palette[paletteIndex].map(channel => Math.max(0, Math.min(255, channel * brightness)) | 0).join(',')})`;
  drawShotPassage(context, random, colorAt, shotWidth, shotHeight);
  drawShotGlints(context, random, colorAt, shotWidth);
  drawShotEra(context, colorAt, info && info.e);
  drawShotExplorer(context, shotWidth, shotHeight);
  addShotGrain(context, random, shotWidth, shotHeight);
}
// the cave passage: rock, wavy ceiling and floor, and loose rubble
function drawShotPassage(context, random, colorAt, shotWidth, shotHeight) {
  context.fillStyle = colorAt(0, 1);
  context.fillRect(0, 0, shotWidth, shotHeight);
  context.fillStyle = colorAt(1, 1);
  fillShotWave(context, random, shotWidth, 0, 10, 0.08, 5);
  fillShotWave(context, random, shotWidth, shotHeight, 48, 0.06, 4);
  for (let i = 0; i < 30; i++) {
    context.fillStyle = colorAt(1, 0.7 + random() * 0.5);
    context.fillRect(random() * shotWidth, random() < 0.5 ? random() * 14 : 46 + random() * 18, 2, 2);
  }
}
// one wavy rock edge, filled from the photo's top or bottom edge (edgeY) to the wave
function fillShotWave(context, random, shotWidth, edgeY, waveY, waveFrequency, waveHeight) {
  context.beginPath();
  context.moveTo(0, edgeY);
  for (let x = 0; x <= shotWidth; x += 4)
    context.lineTo(x, waveY + Math.sin(x * waveFrequency + random() * 2) * waveHeight + random() * 3);
  context.lineTo(shotWidth, edgeY);
  context.fill();
}
// glints of something precious in the ceiling and the floor
function drawShotGlints(context, random, colorAt, shotWidth) {
  for (let i = 0; i < 4; i++) {
    context.fillStyle = colorAt(2, 1.1);
    const x = random() * shotWidth,
      y = random() < 0.5 ? 8 + random() * 6 : 50 + random() * 6;
    context.fillRect(x, y, 2, 2);
    context.fillStyle = 'rgba(255,255,255,.7)';
    context.fillRect(x, y, 1, 1);
  }
}
// the era, if the layer had slipped in time
function drawShotEra(context, colorAt, era) {
  context.fillStyle = colorAt(2, 0.9);
  if (era === 'roman') {
    for (const x of [20, 70]) {
      context.fillRect(x, 22, 5, 26);
      context.fillRect(x - 2, 20, 9, 3);
    }
  } else if (era === 'stone') {
    context.fillRect(56, 24, 10, 2);
    context.fillRect(60, 20, 2, 10);
  } else if (era === 'medieval') {
    context.fillRect(20, 28, 8, 20);
    context.fillRect(18, 26, 12, 3);
  } else if (era === 'future') {
    context.fillStyle = 'rgba(140,240,255,.7)';
    context.fillRect(64, 22, 14, 10);
  }
}
// a small explorer with a lamp, and the lamp's glow over the whole photo
function drawShotExplorer(context, shotWidth, shotHeight) {
  context.fillStyle = '#1a1410';
  context.fillRect(40, 38, 6, 10);
  context.fillRect(41, 34, 4, 4);
  context.fillRect(39, 33, 8, 2);
  context.fillStyle = 'rgba(255,230,160,.9)';
  context.fillRect(45, 35, 2, 1);
  const gradient = context.createRadialGradient(46, 35, 0, 46, 35, 22);
  gradient.addColorStop(0, 'rgba(255,220,150,.35)');
  gradient.addColorStop(1, 'rgba(255,220,150,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, shotWidth, shotHeight);
}
// photo grain and vignette
function addShotGrain(context, random, shotWidth, shotHeight) {
  const imageData = context.getImageData(0, 0, shotWidth, shotHeight);
  for (let i = 0; i < imageData.data.length; i += 4) {
    const grain = (random() - 0.5) * 16,
      x = (i / 4) % shotWidth,
      y = (i / 4 / shotWidth) | 0,
      vignette =
        1 -
        Math.pow(Math.hypot((x - shotWidth / 2) / shotWidth, (y - shotHeight / 2) / shotHeight) * 1.35, 2) *
          0.5;
    for (let k = 0; k < 3; k++) imageData.data[i + k] = (imageData.data[i + k] + grain) * vignette;
  }
  context.putImageData(imageData, 0, 0);
}
function openAlbum() {
  const shots = store.shots || {},
    max = store.maxLayer || 1;
  let html = `<h2 style="margin:0 0 12px">${escapeHtml(inLanguage('Layer album', 'Kerrosalbumi'))}</h2><div class="album">`;
  const cleared = Object.keys(shots)
    .map(Number)
    .filter(layer => layer >= 2 && layer < max)
    .sort((first, second) => first - second);
  for (const layer of cleared)
    html += `<button type="button" class="ashot" data-l="${layer}"><canvas data-shot="${layer}"></canvas><b>${escapeHtml(inLanguage('Layer ', 'Kerros ') + layer)}</b><span>${escapeHtml(t('b_' + (shots[layer].b === 'void' ? 'normal' : shots[layer].b)))}</span></button>`;
  html += '</div>';
  openModal(html, true);
  document.querySelectorAll('[data-shot]').forEach(canvas => {
    const layer = +canvas.dataset.shot;
    drawLayerShot(canvas, layer, shots[layer]);
  });
  document.querySelectorAll('.ashot').forEach(button =>
    button.addEventListener('click', () => {
      const layer = +button.dataset.l;
      closeModal();
      inTent = false;
      tentSnap = null;
      goLayer(layer, null);
    })
  );
}

/* ------------------------------------------------ entering and leaving */
const TENT_CENTER_X = 28,
  TENT_FLOOR_Y = 25;
function enterTent() {
  if (state !== 'play' || inTent) return;
  state = 'trans';
  sfx.door();
  irisClose(player.x + player.w / 2, player.y + player.h / 2, 30, () => {
    tentSnap = snapWorld();
    tentBack = { x: player.x, y: player.y };
    buildTentRoom();
    state = 'play';
    irisOpen(player.x + 5, player.y + 8, 40);
  });
}
function leaveTent(then) {
  if (!inTent) return;
  state = 'trans';
  sfx.door();
  irisClose(player.x + player.w / 2, player.y + player.h / 2, 26, () => {
    inTent = false;
    restoreWorld(tentSnap);
    tentSnap = null;
    player.x = tentBack.x;
    player.y = tentBack.y;
    player.vx = player.vy = 0;
    player.peak = player.y;
    player.climb = null;
    cam.x = player.x - viewWidth / 2;
    cam.y = player.y - viewHeight / 2;
    clampCam();
    state = 'play';
    Music.play(levelTrack());
    if (then) then();
    else irisOpen(player.x + 5, player.y + 8, 36);
  });
}
// The room is a block of canvas (stone tiles) with a peaked hollow inside: it opens at TENT_PEAK_ROW
// and widens downward by TENT_WALL_SLOPE per row up to TENT_INNER_HALF_WIDTH, over a plank floor.
const TENT_TOP_ROW = 14;
const TENT_PEAK_ROW = 16;
const TENT_OUTER_HALF_WIDTH = 14;
const TENT_INNER_HALF_WIDTH = 11;
const TENT_WALL_SLOPE = 1.45;
const TENT_FLOOR_HALF_WIDTH = 12;
const TENT_GROUND_HALF_WIDTH = 16;
const TENT_GROUND_DEPTH = 4;
// The things on the floor, by column from the middle; the player starts just inside the flap.
const TENT_FURNITURE = [
  [-10, 'tflap'],
  [-6, 'relicshelf'],
  [-2, 'photoboard'],
  [2, 'albumtable'],
  [6, 'trunk'],
  [9, 'cot'],
];
const TENT_RUG_X = -3;
const TENT_START_X = -9;
function buildTentRoom() {
  resetAtmosphere();
  inTent = true;
  // fresh arrays: the camp's own arrays live on untouched in tentSnap
  createTileArrays(BEDROCK, true);
  clearPlacedThings();
  ropes = [];
  clearMovingThings();
  surface = null;
  door = { x: -999, y: -999, w: 0, h: 0 };
  biome = 'tent';
  era = null;
  // a peaked canvas room on a plank floor
  for (let y = TENT_TOP_ROW; y <= TENT_FLOOR_Y; y++)
    for (let x = TENT_CENTER_X - TENT_OUTER_HALF_WIDTH; x <= TENT_CENTER_X + TENT_OUTER_HALF_WIDTH; x++)
      grid[tileIndex(x, y)] = STONE;
  for (let y = TENT_PEAK_ROW; y < TENT_FLOOR_Y; y++) {
    const halfWidth = Math.min(TENT_INNER_HALF_WIDTH, 1 + Math.round((y - TENT_PEAK_ROW) * TENT_WALL_SLOPE));
    for (let x = TENT_CENTER_X - halfWidth; x <= TENT_CENTER_X + halfWidth; x++) grid[tileIndex(x, y)] = AIR;
  }
  for (let x = TENT_CENTER_X - TENT_FLOOR_HALF_WIDTH; x <= TENT_CENTER_X + TENT_FLOOR_HALF_WIDTH; x++)
    grid[tileIndex(x, TENT_FLOOR_Y)] = PLANK;
  for (let y = TENT_FLOOR_Y + 1; y <= TENT_FLOOR_Y + TENT_GROUND_DEPTH; y++)
    for (let x = TENT_CENTER_X - TENT_GROUND_HALF_WIDTH; x <= TENT_CENTER_X + TENT_GROUND_HALF_WIDTH; x++)
      grid[tileIndex(x, y)] = DIRT;
  shaft = { x: TENT_CENTER_X, y0: TENT_PEAK_ROW, y1: TENT_PEAK_ROW };
  const floorRow = TENT_FLOOR_Y - 1;
  for (const [offsetX, kind] of TENT_FURNITURE)
    decos.push({ tx: TENT_CENTER_X + offsetX, ty: floorRow, k: kind, sx: 0, sy: 1 });
  decos.push(
    { tx: TENT_CENTER_X, ty: TENT_PEAK_ROW, k: 'tlantern', sx: 0, sy: -1 },
    { tx: TENT_CENTER_X + TENT_RUG_X, ty: floorRow, k: 'rug', sx: 0, sy: 1 }
  );
  player.x = (TENT_CENTER_X + TENT_START_X) * TILE_SIZE + 2;
  player.y = TENT_FLOOR_Y * TILE_SIZE - player.h - 0.01;
  player.vx = player.vy = 0;
  player.peak = player.y;
  player.climb = null;
  player.line = null;
  player.safeFall = true;
  cam.x = player.x - viewWidth / 2;
  cam.y = player.y - viewHeight / 2;
  clampCam();
  showToast(
    inLanguage('The tent', 'Teltta'),
    inLanguage('Quiet. Warm. Safe for a while.', 'Hiljaista. Lämmintä. Turvassa hetken.'),
    inLanguage('Camp', 'Leiri')
  );
  Music.play('tent');
}

/* ------------------------------------------------ what you can do inside */
function tentScreen(screenId, tab) {
  if (tab) curTab = tab;
  state = 'modal';
  releaseAll();
  openScreen(screenId);
}
const TENT_ACTS = {
  tflap: { h: () => inLanguage('E: go outside', 'E: mene ulos'), go: () => leaveTent() },
  relicshelf: {
    h: () => inLanguage('E: admire your relics', 'E: ihastele reliikkejä'),
    go: () => tentScreen('archive', 'relics'),
  },
  photoboard: {
    h: () => inLanguage('E: look at the photographs', 'E: katsele valokuvia'),
    go: () => tentScreen('archive', 'photos'),
  },
  albumtable: {
    h: () => inLanguage('E: open the layer album', 'E: avaa kerrosalbumi'),
    go: () => openAlbum(),
  },
  trunk: {
    h: () => inLanguage('E: change clothes', 'E: vaihda vaatteita'),
    go: () => tentScreen('wardrobe'),
  },
  cot: {
    h: () => inLanguage('E: rest for a moment', 'E: lepää hetki'),
    go: () => {
      player.hp = Math.max(player.hp, player.maxHp);
      player.poison = 0;
      floatText(player.x + 5, player.y - 10, inLanguage('Rested', 'Levännyt'), '#ffe0b0');
      sfx.tea && sfx.tea();
    },
  },
};
// Things in the tent can be used within this reach.
const TENT_THING_REACH_X = 1.3 * TILE_SIZE;
const TENT_THING_REACH_Y = 1.6 * TILE_SIZE;
function tentHint(figure, cx) {
  if (!inTent) {
    if (level === 1 && surface && !inVoid && !inDebug && nearTent()) {
      if (hit.act) enterTent();
      return inLanguage('E: go into the tent', 'E: mene telttaan');
    }
    return '';
  }
  const cy = figure.y + figure.h / 2;
  for (const deco of decos) {
    const action = TENT_ACTS[deco.k];
    if (!action) continue;
    if (isNearDeco(deco, 8, 8, cx, cy, TENT_THING_REACH_X, TENT_THING_REACH_Y)) {
      if (hit.act || (deco.k === 'tflap' && hit.up)) action.go();
      return action.h();
    }
  }
  return '';
}

/* ------------------------------------------------ drawing */
function drawTentFlap(deco, x, y) {
  fillRect(x + 2, y - 12, 12, 28, '#6a5236');
  fillRect(x + 4, y - 10, 8, 26, '#2a1e14');
  ctx.fillStyle = '#b8a070';
  ctx.beginPath();
  ctx.moveTo(x + 2, y - 12);
  ctx.lineTo(x + 10, y - 12);
  ctx.lineTo(x + 3, y + 16);
  ctx.fill();
  fillRect(x + 12, y - 4, 2, 8, '#8a6a40');
}
function drawRelicShelf(deco, x, y) {
  fillRect(x - 4, y - 14, 24, 30, '#5a3a22');
  fillRect(x - 3, y - 13, 22, 28, '#3a2416');
  for (const shelfY of [-4, 6, 15]) fillRect(x - 4, y + shelfY, 24, 2, '#7a5230');
  const got = RELICS.filter(relic => store.relics[relic.id]);
  got.slice(0, 9).forEach((relic, i) => {
    const slotX = x - 1 + (i % 3) * 7,
      slotY = y - 10 + Math.floor(i / 3) * 10,
      color = ['#f2c84b', '#c8d0dc', '#6aa8ff', '#d8a040', '#e2483d'][i % 5],
      glow = 0.6 + 0.4 * Math.sin(frame * 0.05 + i);
    fillRect(slotX, slotY, 4, 5, color);
    fillRect(slotX, slotY, 4, 1, '#fff6c0');
    ctx.fillStyle = `rgba(255,230,150,${0.15 * glow})`;
    ctx.fillRect(slotX - 1, slotY - 1, 6, 7);
  });
  if (!got.length) {
    ctx.font = '5px "Pixelify Sans", monospace';
    ctx.fillStyle = '#a08060';
    ctx.textAlign = 'center';
    ctx.fillText('…', x + 8, y);
    ctx.textAlign = 'left';
  }
}
function drawPhotoBoard(deco, x, y) {
  fillRect(x - 2, y - 14, 20, 20, '#8a6a44');
  fillRect(x - 1, y - 13, 18, 18, '#c8a878');
  fillRect(x + 3, y + 6, 2, 10, '#6a5236');
  fillRect(x + 11, y + 6, 2, 10, '#6a5236');
  const photoCount = Math.min(
    6,
    Object.keys(store.lore).filter(loreKey => loreKey[0] === 'f').length +
      Object.keys(store.shots || {}).length
  );
  for (let i = 0; i < Math.max(2, photoCount); i++) {
    const photoX = x + (i % 3) * 6,
      photoY = y - 12 + Math.floor(i / 3) * 8;
    fillRect(photoX, photoY, 5, 6, i < photoCount ? '#f3ead8' : '#a89070');
    if (i < photoCount) fillRect(photoX + 1, photoY + 1, 3, 3, ['#7a6a52', '#5a7aa8', '#8a5a3a'][i % 3]);
    fillRect(photoX + 2, photoY, 1, 1, '#c0392b');
  }
}
function drawAlbumTable(deco, x, y) {
  fillRect(x - 2, y + 4, 20, 3, '#7a5230');
  fillRect(x, y + 7, 2, 9, '#5a3a22');
  fillRect(x + 14, y + 7, 2, 9, '#5a3a22');
  fillRect(x + 2, y, 12, 4, '#3a5a8a');
  fillRect(x + 2, y, 12, 1, '#5a7aa8');
  fillRect(x + 8, y, 1, 4, '#c8a030');
  if ((frame >> 5) % 3 === 0) {
    ctx.fillStyle = 'rgba(255,236,170,.6)';
    ctx.fillRect(x + 4, y - 2, 1, 1);
  }
}
function drawWardrobeTrunk(deco, x, y) {
  fillRect(x - 1, y + 3, 18, 13, '#6a4224');
  fillRect(x - 1, y + 3, 18, 2, '#8a5a32');
  fillRect(x - 1, y + 8, 18, 1, '#4a2a14');
  fillRect(x + 7, y + 6, 3, 4, '#c8a030');
  fillRect(x + 1, y + 1, 4, 3, '#b03a2e');
  fillRect(x + 12, y + 2, 3, 2, '#3d5fb8');
}
function drawCot(deco, x, y) {
  fillRect(x - 4, y + 8, 24, 3, '#4a6a3a');
  fillRect(x - 4, y + 7, 24, 1, '#6a8a5a');
  fillRect(x - 3, y + 11, 2, 5, '#5a3a22');
  fillRect(x + 17, y + 11, 2, 5, '#5a3a22');
  fillRect(x + 12, y + 4, 8, 4, '#efe8dc');
  fillRect(x - 2, y + 6, 12, 2, '#b03a2e');
}
function drawTentLantern(deco, x, y) {
  const sway = Math.sin(frame * 0.02) * 1.5;
  fillRect(x + 7, y, 1, 6, '#3a3236');
  ctx.save();
  ctx.translate(x + 8 + sway * 0.3, y + 6);
  fillRect(-3, 0, 6, 7, '#3a3236');
  fillRect(-2, 1, 4, 5, '#ffd27a');
  fillRect(-3, 0, 6, 1, '#5a5250');
  ctx.restore();
}
function drawTentRug(deco, x, y) {
  fillRect(x - 6, y + 15, 44, 1, '#8a2a2a');
  for (let k = 0; k < 44; k += 4) fillRect(x - 6 + k, y + 15, 2, 1, '#c8a030');
}
Object.assign(DECO_DRAWERS, {
  tflap: drawTentFlap,
  relicshelf: drawRelicShelf,
  photoboard: drawPhotoBoard,
  albumtable: drawAlbumTable,
  trunk: drawWardrobeTrunk,
  cot: drawCot,
  tlantern: drawTentLantern,
  rug: drawTentRug,
});
function tentLight(hole, glows) {
  if (!inTent) return;
  const lampX = TENT_CENTER_X * TILE_SIZE + 8,
    lampY = 16 * TILE_SIZE + 10,
    flicker = 1 + Math.sin(frame * 0.07) * 0.03;
  hole(lampX, lampY, 9 * TILE_SIZE * flicker, 0.95);
  glows.push([lampX, lampY, 5 * TILE_SIZE, 'rgba(255,190,110,.28)']);
  for (const deco of decos)
    if (deco.k === 'relicshelf')
      glows.push([
        deco.tx * TILE_SIZE + 8,
        deco.ty * TILE_SIZE - 2,
        1.6 * TILE_SIZE,
        'rgba(255,220,140,.12)',
      ]);
}
