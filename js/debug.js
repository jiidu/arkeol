/*
  Arkeol v0.3.5 · Copyright (C) 2026 JP Hakoluoto
  Free software under the GNU GPL v3 or later, with an attribution term (see LICENSE and NOTICE).
  debug.js – a hidden test hall with doors to every layer, biome, era and the other side.
             Reached by pressing End while standing at the tent on the surface.
*/
'use strict';
let inDebug = false,
  debugOptions = null; // forced options for the next generated layer {biome, era, shop, junk, bake, dragon}

function debugDoors() {
  const D = [];
  // hall A: every layer
  for (let n = 1; n <= 15; n++)
    D.push({
      hall: 0,
      tag: '' + n,
      label: () => inLanguage('Layer ', 'Kerros ') + n,
      go: () => goLayer(n, null),
    });
  // hall B: biomes and eras
  for (const [b, en, fi] of [
    ['normal', 'Earth', 'Multa'],
    ['hot', 'Hot', 'Kuuma'],
    ['cold', 'Ice', 'Jää'],
    ['moss', 'Moss', 'Sammal'],
    ['shroom', 'Shrooms', 'Sienet'],
    ['desert', 'Desert', 'Aavikko'],
  ])
    D.push({ hall: 1, label: () => inLanguage(en, fi), go: () => goLayer(4, { biome: b }) });
  for (const [e, en, fi] of [
    ['stone', 'Stone Age', 'Kivikausi'],
    ['roman', 'Rome', 'Rooma'],
    ['medieval', 'Middle Ages', 'Keskiaika'],
    ['future', 'Future', 'Tulevaisuus'],
    ['dino', 'Dinosaurs', 'Dinosaurukset'],
  ])
    D.push({ hall: 1, label: () => inLanguage(en, fi), go: () => goLayer(5, { era: e }) });
  // hall C: people, beasts and the other side
  D.push({
    hall: 2,
    label: () => inLanguage("Sabu's shop", 'Sabun kauppa'),
    go: () => goLayer(3, { shop: 1 }),
  });
  D.push({
    hall: 2,
    label: () => inLanguage("Reijo's scrap", 'Reijon romu'),
    go: () => goLayer(3, { junk: 1 }),
  });
  D.push({ hall: 2, label: () => inLanguage('Bakery', 'Leipomo'), go: () => goLayer(3, { bake: 1 }) });
  D.push({ hall: 2, label: () => inLanguage('Dragon', 'Lohikäärme'), go: () => goLayer(9, { dragon: 1 }) });
  D.push({
    hall: 2,
    label: () => inLanguage('The other side', 'Toinen puoli'),
    go: () => {
      state = 'play';
      enterVoid({ tx: 0, ty: 0 });
    },
  });
  D.push({
    hall: 2,
    label: () => inLanguage('Philosopher', 'Filosofi'),
    go: () => goLayer(5, { domain: 'philo' }),
  });
  D.push({
    hall: 2,
    label: () => inLanguage('Fisher', 'Kalastaja'),
    go: () => goLayer(5, { domain: 'fisher' }),
  });
  D.push({
    hall: 2,
    label: () => inLanguage('Traveller', 'Matkailija'),
    go: () => goLayer(5, { domain: 'traveler' }),
  });
  D.push({ hall: 2, label: () => inLanguage('People', 'Ihmiset'), go: () => goLayer(6, { people: 1 }) });
  D.push({ hall: 2, label: () => inLanguage('The bottom', 'Pohja'), go: () => goLayer(LAST_LAYER, null) });
  D.push({
    hall: 2,
    label: () => inLanguage('Back to camp', 'Takaisin leiriin'),
    go: () => goLayer(1, null),
  });
  return D;
}

const HALLS = [8, 18, 28]; // ceiling row of each hall; the floor is 4 rows below
function openDebugRoom() {
  if (state !== 'play' || inVoid) return;
  state = 'trans';
  sfx.door();
  irisClose(player.x + player.w / 2, player.y + player.h / 2, 30, () => {
    buildDebugRoom();
    state = 'play';
    irisOpen(player.x + 5, player.y + 8, 40);
  });
}
function buildDebugRoom() {
  resetAtmosphere();
  level = 2;
  genLevel(2);
  inDebug = true;
  debugOptions = null;
  biome = 'normal';
  era = null;
  grid.fill(STONE);
  tileDamage.fill(0);
  tileWebs.fill(0);
  protectedTiles.fill(1);
  seen.fill(1);
  if (openSkyTiles) openSkyTiles.fill(0);
  for (let y = 0; y < MAP_HEIGHT; y++)
    for (let x = 0; x < MAP_WIDTH; x++)
      if (x <= 1 || y <= 1 || x >= MAP_WIDTH - 2 || y >= MAP_HEIGHT - 2) grid[tileIndex(x, y)] = BEDROCK;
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
  acids = [];
  puddles = [];
  arrows = [];
  bombs = [];
  shots = [];
  tossed = [];
  fireballs = [];
  flies = [];
  parts = [];
  texts = [];
  flashes = [];
  levelKills = 0;
  door = { x: -999, y: -999, w: 0, h: 0 };
  surface = null;
  // three halls joined by a ladder shaft on the right, with a little light shaft above the entrance
  for (const top of HALLS) {
    for (let y = top; y < top + 4; y++) for (let x = 3; x < MAP_WIDTH - 3; x++) grid[tileIndex(x, y)] = AIR;
    for (let x = 3; x < MAP_WIDTH - 3; x++) grid[tileIndex(x, top + 4)] = BRICK;
  }
  for (let y = HALLS[0]; y < HALLS[2] + 4; y++)
    for (const x of [MAP_WIDTH - 6, MAP_WIDTH - 5]) grid[tileIndex(x, y)] = AIR;
  for (let y = 2; y < HALLS[0]; y++) for (const x of [4, 5]) grid[tileIndex(x, y)] = AIR;
  shaft = { x: 4, y0: 2, y1: HALLS[0] - 1 };
  ropes = [
    {
      tx: MAP_WIDTH - 6,
      top: HALLS[0],
      len: HALLS[2] + 4 - HALLS[0],
      cur: HALLS[2] + 4 - HALLS[0],
      head: HALLS[0] * TILE_SIZE,
      lad: true,
    },
  ];
  // doors, spaced along each hall, with torches between them
  const D = debugDoors();
  for (let h = 0; h < 3; h++) {
    const list = D.filter(d => d.hall === h),
      gap = list.length > 12 ? 3 : Math.floor((MAP_WIDTH - 16) / list.length);
    list.forEach((d, i) => {
      const tx = 8 + i * gap,
        fy = HALLS[h] + 3;
      decos.push({ tx, ty: fy, k: 'ddoor', sx: 0, sy: 1, dd: d });
      if (i % 2 === 0) decos.push({ tx: tx + Math.floor(gap / 2), ty: fy, k: 'ftorch', sx: 0, sy: 1 });
    });
  }
  player.x = 4 * TILE_SIZE + 8;
  player.y = (HALLS[0] + 4) * TILE_SIZE - player.h - 0.01;
  player.vx = player.vy = 0;
  player.peak = player.y;
  player.climb = null;
  player.safeFall = true;
  player.hp = Math.max(player.hp, player.maxHp);
  player.line = null;
  cam.x = player.x - viewWidth / 2;
  cam.y = player.y - viewHeight / 2;
  clampCam();
  showToast(
    'DEBUG',
    inLanguage(
      'Doors to every layer, biome and dimension',
      'Ovet kaikkiin kerroksiin, maailmoihin ja ulottuvuuksiin'
    ),
    inLanguage('Hidden hall', 'Salainen halli')
  );
  Music.play(levelTrack());
}
function goLayer(layer, opts) {
  state = 'trans';
  sfx.door();
  irisClose(player.x + player.w / 2, player.y + player.h / 2, 30, () => {
    inDebug = false;
    debugOptions = opts;
    level = layer;
    buildLevel();
    debugOptions = null;
    state = 'play';
    cam.x = player.x + 5 - viewWidth / 2;
    cam.y = player.y + 20 - viewHeight / 2;
    renderHotbar();
    if (level === 1) startAtTent();
    irisOpen(player.x + 5, player.y + 20, 40);
  });
}
function nearTent() {
  if (!player || level !== 1 || !surface) return false;
  const cx = player.x + player.w / 2;
  return decos.some(
    deco =>
      deco.k === 'tent' &&
      Math.abs(deco.tx * TILE_SIZE + 8 - cx) < 2.5 * TILE_SIZE &&
      Math.abs(deco.ty * TILE_SIZE - player.y) < 3 * TILE_SIZE
  );
}
function debugHint(p, cx) {
  if (!inDebug) return '';
  const cy = p.y + p.h / 2;
  for (const deco of decos) {
    if (deco.k !== 'ddoor') continue;
    if (
      Math.abs(deco.tx * TILE_SIZE + 8 - cx) < TILE_SIZE &&
      Math.abs(deco.ty * TILE_SIZE - cy) < 1.6 * TILE_SIZE
    ) {
      if (hit.act || hit.up) deco.dd.go();
      return (isCoarsePointer ? '' : 'E / W: ') + deco.dd.label();
    }
  }
  return '';
}
function drawDebugDoor(doorway) {
  const x = doorway.tx * TILE_SIZE,
    y = doorway.ty * TILE_SIZE - 8;
  fillRect(x - 3, y - 3, 22, 27, '#3a3f52');
  fillRect(x - 3, y - 3, 22, 1, '#5a6078');
  fillRect(x, y, 16, 24, '#120e1a');
  const pulse = 0.6 + 0.4 * Math.sin(frame * 0.05 + doorway.tx);
  ctx.fillStyle = `rgba(120,200,255,${0.35 * pulse})`;
  ctx.fillRect(x + 2, y + 2, 12, 22);
  ctx.fillStyle = `rgba(220,240,255,${0.35 * pulse})`;
  ctx.fillRect(x + 5, y + 7, 6, 17);
  ctx.font = '6px "Pixelify Sans", monospace';
  ctx.textAlign = 'center';
  const lb = doorway.dd.tag || doorway.dd.label();
  ctx.fillStyle = '#000';
  ctx.fillText(lb, x + 8.5, y - 6.5);
  ctx.fillStyle = '#cfe8ff';
  ctx.fillText(lb, x + 8, y - 7);
  ctx.textAlign = 'left';
}
