/*
  Arkeol v0.3.5 · Copyright (C) 2026 JP Hakoluoto
  Free software under the GNU GPL v3 or later, with an attribution term (see LICENSE and NOTICE).
  debug.js – a hidden test hall with doors to every layer, biome, era and the other side.
             Reached by pressing End while standing at the tent on the surface.
*/
'use strict';
let inDebug = false,
  debugOptions = null; // forced options for the next generated layer {biome, era, shop, junk, bake, dragon}

// Hall B: one door per biome (on layer 4) and per lost era (on layer 5).
const DEBUG_BIOME_DOORS = [
  ['normal', 'Earth', 'Multa'],
  ['hot', 'Hot', 'Kuuma'],
  ['cold', 'Ice', 'Jää'],
  ['moss', 'Moss', 'Sammal'],
  ['shroom', 'Shrooms', 'Sienet'],
  ['desert', 'Desert', 'Aavikko'],
];
const DEBUG_ERA_DOORS = [
  ['stone', 'Stone Age', 'Kivikausi'],
  ['roman', 'Rome', 'Rooma'],
  ['medieval', 'Middle Ages', 'Keskiaika'],
  ['future', 'Future', 'Tulevaisuus'],
  ['dino', 'Dinosaurs', 'Dinosaurukset'],
];
// Hall C: people, beasts and the other side, as [English, Finnish, layer, layer options]. The
// other side has no layer: its door opens the void instead. 'last' is the bottom layer, looked up
// when the door is used because domains.js, which sets LAST_LAYER, loads after this file.
const DEBUG_SPECIAL_DOORS = [
  ["Sabu's shop", 'Sabun kauppa', 3, { shop: 1 }],
  ["Reijo's scrap", 'Reijon romu', 3, { junk: 1 }],
  ['Bakery', 'Leipomo', 3, { bake: 1 }],
  ['Dragon', 'Lohikäärme', 9, { dragon: 1 }],
  ['The other side', 'Toinen puoli', null, null],
  ['Philosopher', 'Filosofi', 5, { domain: 'philo' }],
  ['Fisher', 'Kalastaja', 5, { domain: 'fisher' }],
  ['Traveller', 'Matkailija', 5, { domain: 'traveler' }],
  ['People', 'Ihmiset', 6, { people: 1 }],
  ['The bottom', 'Pohja', 'last', null],
  ['Back to camp', 'Takaisin leiriin', 1, null],
];

// The doors of the three debug halls: every layer, then biomes and eras, then special places.
function debugDoors() {
  const doors = [];
  for (let layer = 1; layer <= LAST_LAYER; layer++)
    doors.push({
      hall: 0,
      tag: '' + layer,
      label: () => inLanguage('Layer ', 'Kerros ') + layer,
      go: () => goLayer(layer, null),
    });
  for (const [biomeName, english, finnish] of DEBUG_BIOME_DOORS)
    doors.push({
      hall: 1,
      label: () => inLanguage(english, finnish),
      go: () => goLayer(4, { biome: biomeName }),
    });
  for (const [eraName, english, finnish] of DEBUG_ERA_DOORS)
    doors.push({
      hall: 1,
      label: () => inLanguage(english, finnish),
      go: () => goLayer(5, { era: eraName }),
    });
  for (const [english, finnish, layer, options] of DEBUG_SPECIAL_DOORS)
    doors.push({
      hall: 2,
      label: () => inLanguage(english, finnish),
      go:
        layer === null
          ? enterVoidFromDebugHall
          : () => goLayer(layer === 'last' ? LAST_LAYER : layer, options),
    });
  return doors;
}
function enterVoidFromDebugHall() {
  state = 'play';
  enterVoid({ tx: 0, ty: 0 });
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
// A hidden hall of doors to every layer, biome and dimension, for testing.
function buildDebugRoom() {
  resetAtmosphere();
  level = 2;
  genLevel(2);
  inDebug = true;
  debugOptions = null;
  biome = 'normal';
  era = null;
  resetTilesForDebugRoom();
  clearPlacedThings();
  clearMovingThings();
  levelKills = 0;
  door = { x: -999, y: -999, w: 0, h: 0 };
  surface = null;
  carveDebugHalls();
  placeDebugDoors();
  placePlayerInDebugHall();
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
// Solid, protected stone everywhere, already explored, with a bedrock frame.
function resetTilesForDebugRoom() {
  grid.fill(STONE);
  tileDamage.fill(0);
  tileWebs.fill(0);
  protectedTiles.fill(1);
  seen.fill(1);
  if (openSkyTiles) openSkyTiles.fill(0);
  for (let y = 0; y < MAP_HEIGHT; y++)
    for (let x = 0; x < MAP_WIDTH; x++)
      if (x <= 1 || y <= 1 || x >= MAP_WIDTH - 2 || y >= MAP_HEIGHT - 2) grid[tileIndex(x, y)] = BEDROCK;
}
// Three halls with brick floors, joined by a ladder shaft on the right, with a little shaft down
// to the entrance.
function carveDebugHalls() {
  for (const top of HALLS) {
    for (let y = top; y < top + 4; y++) for (let x = 3; x < MAP_WIDTH - 3; x++) grid[tileIndex(x, y)] = AIR;
    for (let x = 3; x < MAP_WIDTH - 3; x++) grid[tileIndex(x, top + 4)] = BRICK;
  }
  for (let y = HALLS[0]; y < HALLS[2] + 4; y++)
    for (const x of [MAP_WIDTH - 6, MAP_WIDTH - 5]) grid[tileIndex(x, y)] = AIR;
  for (let y = 2; y < HALLS[0]; y++) for (const x of [4, 5]) grid[tileIndex(x, y)] = AIR;
  shaft = { x: 4, y0: 2, y1: HALLS[0] - 1 };
  const ladderLength = HALLS[2] + 4 - HALLS[0];
  ropes = [
    {
      tx: MAP_WIDTH - 6,
      top: HALLS[0],
      len: ladderLength,
      cur: ladderLength,
      head: HALLS[0] * TILE_SIZE,
      lad: true,
    },
  ];
}
// Doors spaced along each hall, with a torch after every other door.
function placeDebugDoors() {
  const doors = debugDoors();
  for (let hall = 0; hall < HALLS.length; hall++) {
    const hallDoors = doors.filter(door => door.hall === hall),
      gap = hallDoors.length > 12 ? 3 : Math.floor((MAP_WIDTH - 16) / hallDoors.length),
      floorRow = HALLS[hall] + 3;
    hallDoors.forEach((door, i) => {
      const x = 8 + i * gap;
      decos.push({ tx: x, ty: floorRow, k: 'ddoor', sx: 0, sy: 1, dd: door });
      if (i % 2 === 0) decos.push({ tx: x + Math.floor(gap / 2), ty: floorRow, k: 'ftorch', sx: 0, sy: 1 });
    });
  }
}
// At the entrance of the first hall, healed, with the camera on them.
function placePlayerInDebugHall() {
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
// The tent on the surface can be entered within this reach.
const TENT_REACH_X = 2.5 * TILE_SIZE;
const TENT_REACH_Y = 3 * TILE_SIZE;
function nearTent() {
  if (!player || level !== 1 || !surface) return false;
  const cx = player.x + player.w / 2;
  return decos.some(
    deco => deco.k === 'tent' && isNearDeco(deco, 8, 0, cx, player.y, TENT_REACH_X, TENT_REACH_Y)
  );
}
function debugHint(figure, cx) {
  if (!inDebug) return '';
  const cy = figure.y + figure.h / 2;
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
  const label = doorway.dd.tag || doorway.dd.label();
  ctx.fillStyle = '#000';
  ctx.fillText(label, x + 8.5, y - 6.5);
  ctx.fillStyle = '#cfe8ff';
  ctx.fillText(label, x + 8, y - 7);
  ctx.textAlign = 'left';
}
Object.assign(DECO_DRAWERS, { ddoor: drawDebugDoor });
