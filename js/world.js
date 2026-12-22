/*
  Arkeol v0.3.5 · Copyright (C) 2026 JP Hakoluoto
  Free software under the GNU GPL v3 or later, with an attribution term (see LICENSE and NOTICE).
*/
'use strict';
/* =========================================================== world state */
let grid,
  tileDamage,
  tileWebs,
  seen,
  protectedTiles,
  openSkyTiles,
  level = 1,
  state = 'menu',
  frame = 0;
let npcs = [],
  foods = [],
  gnats = [],
  drips = [],
  rocks = [],
  biome = 'normal',
  lastBiome = 'normal',
  shimC = null,
  player,
  foes,
  acids,
  puddles,
  arrows,
  bombs,
  shots,
  pickups,
  crates,
  pots,
  ropes,
  parts,
  texts,
  links,
  flashes,
  door,
  decos,
  springs,
  shop,
  levelKills = 0,
  waterAwake = true;
let surface = null,
  shaft = null,
  clouds = [],
  motes = [],
  pendingRopes = [];
let cam = { x: 0, y: 0 },
  shake = 0,
  gemsTotal = 0,
  relicsRun = 0,
  mapOn = false,
  underwaterT = 0;
const tileIndex = (x, y) => y * MAP_WIDTH + x;
const tileAt = (x, y) =>
  y >= MAP_HEIGHT && typeof bottom !== 'undefined' && bottom && x === bottom.tx
    ? AIR
    : x < 0 || y < 0 || x >= MAP_WIDTH || y >= MAP_HEIGHT
      ? BEDROCK
      : grid[tileIndex(x, y)];
const isSolid = (x, y) => IS_SOLID[tileAt(x, y)] === 1;
const isWater = (x, y) => tileAt(x, y) === WATER;
const isSky = (x, y) =>
  x >= 0 && y >= 0 && x < MAP_WIDTH && y < MAP_HEIGHT && openSkyTiles[tileIndex(x, y)] === 1;
function boxHits(x, y, w, h) {
  const x0 = Math.floor(x / TILE_SIZE),
    x1 = Math.floor((x + w - 0.001) / TILE_SIZE),
    y0 = Math.floor(y / TILE_SIZE),
    y1 = Math.floor((y + h - 0.001) / TILE_SIZE);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (isSolid(tx, ty)) return true;
  return false;
}
// Speeds up a fall by `gravity` each step, up to `maxFallSpeed`. Each kind of thing has its own
// values: heavy creatures fall faster, and things in water sink slowly.
function applyGravity(entity, gravity, maxFallSpeed) {
  entity.vy = Math.min(entity.vy + gravity, maxFallSpeed);
}
function move(entity) {
  entity.hitX = 0;
  entity.hitY = 0;
  entity.onGround = false;
  if (entity.vx) {
    let nextX = entity.x + entity.vx;
    if (boxHits(nextX, entity.y, entity.w, entity.h)) {
      nextX =
        entity.vx > 0
          ? Math.floor((nextX + entity.w) / TILE_SIZE) * TILE_SIZE - entity.w - 0.001
          : Math.floor(nextX / TILE_SIZE) * TILE_SIZE + TILE_SIZE + 0.001;
      if (boxHits(nextX, entity.y, entity.w, entity.h)) nextX = entity.x;
      entity.hitX = Math.sign(entity.vx);
    }
    entity.x = nextX;
  }
  if (entity.vy) {
    let nextY = entity.y + entity.vy;
    if (boxHits(entity.x, nextY, entity.w, entity.h)) {
      if (entity.vy > 0) {
        nextY = Math.floor((nextY + entity.h) / TILE_SIZE) * TILE_SIZE - entity.h - 0.001;
        entity.onGround = true;
      } else nextY = Math.floor(nextY / TILE_SIZE) * TILE_SIZE + TILE_SIZE + 0.001;
      if (boxHits(entity.x, nextY, entity.w, entity.h)) nextY = entity.y;
      entity.hitY = Math.sign(entity.vy);
    }
    entity.y = nextY;
  }
  if (!entity.onGround && entity.vy >= 0 && boxHits(entity.x, entity.y + 1, entity.w, entity.h))
    entity.onGround = true;
}
const overlap = (first, second) =>
  first.x < second.x + second.w &&
  first.x + first.w > second.x &&
  first.y < second.y + second.h &&
  first.y + first.h > second.y;
function hasLineOfSight(x0, y0, x1, y1) {
  const distance = Math.hypot(x1 - x0, y1 - y0),
    samples = Math.ceil(distance / 3);
  for (let i = 1; i < samples; i++) {
    const x = x0 + ((x1 - x0) * i) / samples,
      y = y0 + ((y1 - y0) * i) / samples;
    if (isSolid(Math.floor(x / TILE_SIZE), Math.floor(y / TILE_SIZE))) return false;
  }
  return true;
}
const inWaterAt = (x, y) => isWater(Math.floor(x / TILE_SIZE), Math.floor(y / TILE_SIZE));

/* =========================================================== level generation */
function newPlayer() {
  return {
    x: 0,
    y: 0,
    w: 10,
    h: 15,
    vx: 0,
    vy: 0,
    face: 1,
    onGround: false,
    hp: 4,
    maxHp: 4,
    bombs: 0,
    ropes: 0,
    fuel: FULL_TANK,
    money: 0,
    earned: 0,
    inv: 0,
    coy: 0,
    jbuf: 0,
    peak: 0,
    climb: null,
    swing: 0,
    swingCd: 0,
    drilling: false,
    anim: 0,
    acid: 0,
    dead: false,
    cause: '',
    ang: 0,
    aimAng: 0,
    slot: 5,
    pick: 1,
    drill: 1,
    hasDrill: false,
    weapons: [],
    wi: 0,
    stones: 0,
    arrows: 0,
    ammo: 0,
    rod: false,
    line: null,
    wcd: 0,
    whip: 0,
    lampR: 7.2,
    jumpV: 5.3,
    softBoots: false,
    breath: 100,
    maxBreath: 100,
    compass: false,
    fuelWarn: false,
    inWater: false,
    safeFall: true,
    mats: {},
    torches: 0,
    ladders: 0,
    fires: 0,
    regen: 0,
    dark: 0,
    wdur: {},
    meals: {},
    bake: {},
    cozy: 0,
    souls: 0,
  };
}
const DWELLER_TYPES = ['coffee', 'fisher', 'harmonica', 'knitter', 'reader'];
// Empties the lists of things a layer is built with and removes the traders. Every way of building a
// layer or a room starts with this, so nothing placed in the previous place is left behind.
function clearPlacedThings() {
  decos = [];
  springs = [];
  foes = [];
  crates = [];
  pots = [];
  pickups = [];
  links = [];
  npcs = [];
  foods = [];
  gnats = [];
  drips = [];
  rocks = [];
  terms = [];
  vaults = [];
  fishes = [];
  shop = null;
  junk = null;
}
// Empties the lists of short-lived things in motion: projectiles, particles, floating texts.
// Separate from clearPlacedThings() because a side trip keeps them until its own scene is set up.
function clearMovingThings() {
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
}
// Fresh per-tile arrays. Rooms that are shown whole (rest layers, the tent) start fully revealed on
// the minimap and fully protected, so no random content is placed in them.
function createTileArrays(fillTile, revealedAndProtected) {
  const tileCount = MAP_WIDTH * MAP_HEIGHT;
  const startValue = revealedAndProtected ? 1 : 0;
  grid = new Uint8Array(tileCount).fill(fillTile);
  tileDamage = new Float32Array(tileCount);
  tileWebs = new Uint8Array(tileCount);
  seen = new Uint8Array(tileCount).fill(startValue);
  protectedTiles = new Uint8Array(tileCount).fill(startValue);
  openSkyTiles = new Uint8Array(tileCount);
  corruptedTiles = new Uint8Array(tileCount);
}
// Builds a whole layer into the shared world globals, step by step. Every step that shapes the
// layout draws from one seeded generator (random / randomInt), never from Math.random, and the steps
// must stay in this order because each one consumes the generator and sees what earlier ones built.
function genLevel(layer) {
  const seed = (Math.random() * 2 ** 31) | 0;
  const random = mulberry32(seed),
    rockNoise = makeNoise(random),
    graniteNoise = makeNoise(random),
    sandNoise = makeNoise(random);
  const randomInt = (min, max) => min + Math.floor(random() * (max - min + 1));
  chooseBiome(layer, randomInt);
  const isMapEdge = (x, y) => x <= 1 || y <= 1 || x >= MAP_WIDTH - 2 || y >= MAP_HEIGHT - 2;
  // shared by the steps below; a step adds what later steps need (shaft, exit, placement helpers)
  const gen = { layer, random, rockNoise, graniteNoise, sandNoise, randomInt, isMapEdge };
  shapeSurfaceAndCaves(gen);
  carveTunnels(gen);
  fillTiles(gen);
  digDropShaft(gen);
  setUpPlacement(gen);
  clearPlacedThings();
  placeSurfaceCamp(gen);
  placeShop(gen);
  placeSecrets(gen);
  placeScrapStallAndBakery(gen);
  placeRelicChamber(gen);
  placeOreVeins(gen);
  placeWaterBasins(gen);
  placeDwellers(gen);
  placeArrowTraps(gen);
  placeSpiders(gen);
  placeWolves(gen);
  placeSnakes(gen);
  placeMummies(gen);
  spawnOtherCreatures(gen);
  placeDrips(gen);
  placeFood(gen);
  placeLooseRocks(gen);
  placeWebs(gen);
  placeCrates(gen);
  placePots(gen);
  placeLore(gen);
  decorateCaveSurfaces(gen);
  decorateBiomePlants(gen);
  addExtraLife(gen);
  placeSupportBeams(gen);
  placeRemnants(gen);
  placeWallMarkings(gen);
  placeGnats(gen);
  placeWallTorches(gen);
  placeAbandonedCamps(gen);
  placeRecipeNote(gen);
  spawnDeepAndEraContent(gen);
  return finishLevel(gen);
}
// The other side has its own biome, the debug hall can force one, layer 1 is always normal, and
// deeper layers never repeat the biome of the layer above.
function chooseBiome(layer, randomInt) {
  if (inVoid) biome = 'void';
  else if (debugOptions && debugOptions.biome) {
    biome = debugOptions.biome;
    lastBiome = biome;
  } else {
    if (layer === 1) biome = 'normal';
    else {
      const opts = ['normal', 'hot', 'cold', 'moss', 'shroom', 'desert'].filter(
        candidate => candidate !== lastBiome
      );
      biome = opts[randomInt(0, opts.length - 1)];
    }
    lastBiome = biome;
  }
}
// The surface line (layer 1) or a flat ceiling, the shaft position, and the cave shape grown with a
// cellular automaton from random noise: each tile starts as rock with ROCK_SEED_CHANCE, then for
// CAVE_SMOOTHING_PASSES a rock tile stays rock with at least ROCK_KEEP_NEIGHBOURS rock neighbours and
// an open tile fills in with at least ROCK_GROW_NEIGHBOURS.
const SURFACE_HEIGHT = 8;
const SURFACE_HILL_HEIGHT = 4;
const SHAFT_DEPTH = 6;
const DEEP_SHAFT_BOTTOM = 5;
const ROCK_SEED_CHANCE = 0.535;
const CAVE_SMOOTHING_PASSES = 5;
const ROCK_KEEP_NEIGHBOURS = 4;
const ROCK_GROW_NEIGHBOURS = 5;
function shapeSurfaceAndCaves(gen) {
  const { layer, random, graniteNoise, randomInt, isMapEdge } = gen;
  // the surface (layer 1) or a ceiling with a light shaft (deeper layers)
  const shaftX = randomInt(6, MAP_WIDTH - 7);
  const surfaceTop = new Int16Array(MAP_WIDTH);
  if (layer === 1) {
    for (let x = 0; x < MAP_WIDTH; x++)
      surfaceTop[x] = SURFACE_HEIGHT + Math.round((graniteNoise(x / 10, 3.3) - 0.5) * SURFACE_HILL_HEIGHT);
    // flat ground for the dig camp (placeSurfaceCamp) and the shaft
    const flatStart = shaftX - CAMP_FROM_SHAFT;
    if (flatStart > 4) {
      const h = surfaceTop[flatStart];
      for (let x = flatStart - 4; x <= shaftX - 1; x++) surfaceTop[x] = h;
      surfaceTop[shaftX] = Math.max(surfaceTop[shaftX], h);
      surfaceTop[shaftX + 1] = Math.max(surfaceTop[shaftX + 1], h);
    }
  } else surfaceTop.fill(1);
  const groundLevel = Math.max(surfaceTop[shaftX], surfaceTop[shaftX + 1]);
  const shaftBottom = layer === 1 ? groundLevel + SHAFT_DEPTH : DEEP_SHAFT_BOTTOM;
  let caveMap = new Uint8Array(MAP_WIDTH * MAP_HEIGHT);
  for (let y = 0; y < MAP_HEIGHT; y++)
    for (let x = 0; x < MAP_WIDTH; x++)
      caveMap[tileIndex(x, y)] = isMapEdge(x, y) ? 1 : random() < ROCK_SEED_CHANCE ? 1 : 0;
  for (let pass = 0; pass < CAVE_SMOOTHING_PASSES; pass++) {
    const nextMap = new Uint8Array(MAP_WIDTH * MAP_HEIGHT);
    for (let y = 0; y < MAP_HEIGHT; y++)
      for (let x = 0; x < MAP_WIDTH; x++) {
        if (isMapEdge(x, y)) {
          nextMap[tileIndex(x, y)] = 1;
          continue;
        }
        let rockNeighbours = 0;
        for (let j = -1; j <= 1; j++)
          for (let i = -1; i <= 1; i++) {
            if (!i && !j) continue;
            rockNeighbours += caveMap[tileIndex(x + i, y + j)];
          }
        const neededNeighbours = caveMap[tileIndex(x, y)] ? ROCK_KEEP_NEIGHBOURS : ROCK_GROW_NEIGHBOURS;
        nextMap[tileIndex(x, y)] = rockNeighbours >= neededNeighbours ? 1 : 0;
      }
    caveMap = nextMap;
  }
  Object.assign(gen, { shaftX, surfaceTop, groundLevel, shaftBottom, caveMap });
}
// A solid crust under the surface, a winding tunnel from the start to the exit door, two short
// side tunnels, and open rooms at the start and the exit.
// The main tunnel's walker carves on most steps (sometimes wider), and half the time steps toward the
// exit, mostly downward; otherwise it wanders. The exit is at least EXIT_MIN_SHAFT_DISTANCE columns
// from the shaft.
const CRUST_DEPTH = 3;
const EXIT_MIN_SHAFT_DISTANCE = 16;
const EXIT_ABOVE_BOTTOM = 5;
const TUNNEL_STEPS = 900;
const TUNNEL_CARVE_CHANCE = 0.62;
const TUNNEL_WIDE_CHANCE = 0.15;
const TUNNEL_TOWARD_EXIT_CHANCE = 0.5;
const TUNNEL_DOWN_CHANCE = 0.65;
const SIDE_TUNNELS = 2;
const SIDE_TUNNEL_STEPS = 70;
const SIDE_TUNNEL_WIDE_CHANCE = 0.25;
// one step right, left, down or up
const STEP_X = [1, -1, 0, 0];
const STEP_Y = [0, 0, 1, -1];
function carveTunnels(gen) {
  const { random, randomInt, isMapEdge, shaftX, surfaceTop, shaftBottom, caveMap } = gen;
  // solid crust right under the surface
  for (let x = 0; x < MAP_WIDTH; x++)
    for (let y = surfaceTop[x]; y < surfaceTop[x] + CRUST_DEPTH && y < MAP_HEIGHT; y++)
      caveMap[tileIndex(x, y)] = 1;
  const carve = (x, y, radius) => {
    for (let j = -radius; j <= radius; j++)
      for (let i = -radius; i <= radius; i++) {
        const column = x + i,
          row = y + j;
        if (!isMapEdge(column, row) && Math.abs(i) + Math.abs(j) <= radius)
          caveMap[tileIndex(column, row)] = 0;
      }
  };
  let exitX;
  do {
    exitX = randomInt(5, MAP_WIDTH - 6);
  } while (Math.abs(exitX - shaftX) < EXIT_MIN_SHAFT_DISTANCE);
  const exitY = MAP_HEIGHT - EXIT_ABOVE_BOTTOM;
  let walkerX = shaftX + 2,
    walkerY = shaftBottom + 1;
  for (
    let step = 0;
    step < TUNNEL_STEPS && !(Math.abs(walkerX - exitX) < 2 && Math.abs(walkerY - exitY) < 2);
    step++
  ) {
    if (random() < TUNNEL_CARVE_CHANCE) carve(walkerX, walkerY, random() < TUNNEL_WIDE_CHANCE ? 1 : 0);
    if (random() < TUNNEL_TOWARD_EXIT_CHANCE) {
      if (random() < TUNNEL_DOWN_CHANCE) walkerY += Math.sign(exitY - walkerY);
      else walkerX += Math.sign(exitX - walkerX);
    } else {
      const direction = randomInt(0, 3);
      walkerX += STEP_X[direction];
      walkerY += STEP_Y[direction];
    }
    walkerX = clamp(walkerX, 2, MAP_WIDTH - 3);
    walkerY = clamp(walkerY, shaftBottom, MAP_HEIGHT - 3);
  }
  for (let tunnel = 0; tunnel < SIDE_TUNNELS; tunnel++) {
    let x = randomInt(3, MAP_WIDTH - 4),
      y = randomInt(shaftBottom + 6, MAP_HEIGHT - 8);
    for (let step = 0; step < SIDE_TUNNEL_STEPS; step++) {
      carve(x, y, random() < SIDE_TUNNEL_WIDE_CHANCE ? 1 : 0);
      const direction = randomInt(0, 3);
      x = clamp(x + STEP_X[direction], 2, MAP_WIDTH - 3);
      y = clamp(y + STEP_Y[direction], shaftBottom + 3, MAP_HEIGHT - 3);
    }
  }
  for (let y = shaftBottom - 1; y <= shaftBottom + 1; y++)
    for (let x = shaftX - 2; x <= shaftX + 3; x++) caveMap[tileIndex(x, y)] = 0;
  for (let x = shaftX - 2; x <= shaftX + 3; x++) caveMap[tileIndex(x, shaftBottom + 2)] = 1;
  for (let y = exitY - 2; y <= exitY; y++)
    for (let x = exitX - 2; x <= exitX + 2; x++) caveMap[tileIndex(x, y)] = 0;
  Object.assign(gen, { exitX, exitY });
}
// Turns the cave shape into tiles: sky, bedrock edges, air, and dirt, stone, granite or sand by depth
// and noise. Hardness grows with depth and layer: below STONE_HARDNESS it is dirt, above it stone.
// Granite veins start below GRANITE_TOP of the map and grow with depth and layer; sand patches (never
// in the cold biome) are where the sand noise is above SAND_NOISE_LIMIT.
const STONE_HARDNESS = 0.6;
const GRANITE_TOP = 0.3;
const GRANITE_NOISE_LIMIT = 0.66;
const SAND_NOISE_LIMIT = 0.74;
// the surface layer's ground stays dirt this deep, and sand-free a tile deeper
const SURFACE_DIRT_DEPTH = 3;
const SURFACE_SANDLESS_DEPTH = 4;
function fillTiles(gen) {
  const { layer, random, rockNoise, graniteNoise, sandNoise, surfaceTop, caveMap } = gen;
  createTileArrays(AIR, false);
  for (let y = 0; y < MAP_HEIGHT; y++)
    for (let x = 0; x < MAP_WIDTH; x++) {
      const i = tileIndex(x, y);
      if (layer === 1 && y < surfaceTop[x]) {
        grid[i] = AIR;
        openSkyTiles[i] = 1;
        continue;
      }
      if (x === 0 || y === 0 || x === MAP_WIDTH - 1 || y === MAP_HEIGHT - 1) {
        grid[i] = BEDROCK;
        continue;
      }
      if (!caveMap[i]) {
        grid[i] = AIR;
        continue;
      }
      const hardness =
        rockNoise(x / 6, y / 6) * 0.75 + (y / MAP_HEIGHT) * 0.6 + layer * 0.03 + random() * 0.04;
      let tile = hardness < STONE_HARDNESS ? DIRT : STONE;
      if (layer === 1 && y < surfaceTop[x] + SURFACE_DIRT_DEPTH) tile = DIRT;
      if (
        y > MAP_HEIGHT * GRANITE_TOP &&
        graniteNoise(x / 5, y / 5) > GRANITE_NOISE_LIMIT - layer * 0.015 - (y / MAP_HEIGHT) * 0.08
      )
        tile = GRANITE;
      else if (
        sandNoise(x / 4, y / 3) > SAND_NOISE_LIMIT &&
        !(layer === 1 && y < surfaceTop[x] + SURFACE_SANDLESS_DEPTH) &&
        biome !== 'cold'
      )
        tile = SAND;
      grid[i] = tile;
    }
}
// The drop shaft, the floor under the exit door, and loose sand settled before anything is placed.
function digDropShaft(gen) {
  const { layer, shaftX, surfaceTop, groundLevel, shaftBottom, exitX, exitY } = gen;
  // the drop shaft: two tiles wide, from the light down to the first cavern
  for (let y = layer === 1 ? 0 : 0; y < shaftBottom; y++)
    for (const x of [shaftX, shaftX + 1]) {
      grid[tileIndex(x, y)] = AIR;
      if (layer === 1 && y < surfaceTop[x]) openSkyTiles[tileIndex(x, y)] = 1;
    }
  for (let x = exitX - 2; x <= exitX + 2; x++) grid[tileIndex(x, exitY + 1)] = STONE;
  {
    let moved = true,
      passes = 0;
    while (moved && passes < MAP_HEIGHT) {
      moved = false;
      passes++;
      for (let y = MAP_HEIGHT - 2; y >= 1; y--)
        for (let x = 1; x < MAP_WIDTH - 1; x++) {
          const i = tileIndex(x, y);
          if (grid[i] === SAND && grid[tileIndex(x, y + 1)] === AIR) {
            grid[tileIndex(x, y + 1)] = SAND;
            grid[i] = AIR;
            moved = true;
          }
        }
    }
    for (let y = 0; y < shaftBottom; y++)
      for (const x of [shaftX, shaftX + 1]) if (grid[tileIndex(x, y)] === SAND) grid[tileIndex(x, y)] = AIR;
  }
  surface = layer === 1 ? { top: surfaceTop, ground: groundLevel } : null;
  if (layer === 1) firstGround = groundLevel;
  shaft = { x: shaftX, y0: layer === 1 ? groundLevel : 0, y1: shaftBottom };
}
// Protects the start, the exit and the surface from random content, and defines the placement helpers
// that the later steps share.
function setUpPlacement(gen) {
  const { layer, shaftX, surfaceTop, shaftBottom, exitX, exitY } = gen;
  const protectRect = (x0, y0, x1, y1) => {
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++)
        if (x > 0 && y >= 0 && x < MAP_WIDTH - 1 && y < MAP_HEIGHT - 1) protectedTiles[tileIndex(x, y)] = 1;
  };
  protectRect(shaftX - 3, 0, shaftX + 4, shaftBottom + 3);
  protectRect(exitX - 3, exitY - 3, exitX + 3, exitY + 1);
  for (let x = 0; x < MAP_WIDTH; x++)
    for (let y = 0; y < (layer === 1 ? surfaceTop[x] + 2 : 2); y++) protectedTiles[tileIndex(x, y)] = 1;
  const farFromStart = (x, y, distance) => Math.hypot(x - shaftX, y - shaftBottom) > distance;
  const isFreeRect = (x0, y0, w, h) => {
    for (let y = y0 - 2; y < y0 + h + 2; y++)
      for (let x = x0 - 2; x < x0 + w + 2; x++) {
        if (x < 1 || y < 1 || x >= MAP_WIDTH - 1 || y >= MAP_HEIGHT - 1 || protectedTiles[tileIndex(x, y)])
          return false;
      }
    return true;
  };
  const isAirOverFloor = (x, y) =>
    grid[tileIndex(x, y)] === AIR && isSolid(x, y + 1) && !protectedTiles[tileIndex(x, y)];
  Object.assign(gen, { protectRect, farFromStart, isFreeRect, isAirOverFloor });
}
// The dig camp, the derrick, trees and clouds on the surface layer. The camp stands CAMP_FROM_SHAFT
// columns left of the shaft; trees (every TREE_EVERY-th column by hash) and sprouts grow elsewhere,
// leaving the camp and the shaft clear.
const CAMP_FROM_SHAFT = 4;
const SHAFT_CLEAR_RADIUS = 5;
const CAMP_CLEAR_WIDTH = 9;
const TREE_EVERY = 9;
const SPROUT_EVERY = 3;
const SURFACE_CLOUDS = 7;
function placeSurfaceCamp(gen) {
  const { layer, random, shaftX, surfaceTop, groundLevel } = gen;
  if (layer === 1) {
    const camp = shaftX - CAMP_FROM_SHAFT;
    if (camp > 4) {
      decos.push({ tx: camp, ty: surfaceTop[camp] - 1, k: 'tent', sx: 0, sy: 1 });
      decos.push(
        { tx: camp - 3, ty: surfaceTop[camp] - 1, k: 'campfire', sx: 0, sy: 1 },
        { tx: camp - 3, ty: surfaceTop[camp] - 1, k: 'kettle', sx: 0, sy: 1 },
        { tx: camp - 2, ty: surfaceTop[camp] - 1, k: 'campchair', sx: 0, sy: 1 }
      );
    }
    decos.push({ tx: shaftX, ty: groundLevel - 1, k: 'derrick', sx: 0, sy: 0 });
    for (let x = 2; x < MAP_WIDTH - 2; x++) {
      if (Math.abs(x - shaftX) < SHAFT_CLEAR_RADIUS || (x >= shaftX - CAMP_CLEAR_WIDTH && x <= shaftX))
        continue;
      const hashed = hash(x, 77);
      if (hashed % TREE_EVERY === 0)
        decos.push({ tx: x, ty: surfaceTop[x] - 1, k: 'tree', sx: 0, sy: 1, v: (hashed >> 8) & 3 });
      else if (hashed % SPROUT_EVERY === 0)
        decos.push({ tx: x, ty: surfaceTop[x] - 1, k: 'sprout', sx: 0, sy: 1, v: (hashed >> 8) & 3 });
    }
    clouds = makeClouds(SURFACE_CLOUDS, random);
  }
}
// Clouds drifting across the sky at different heights, sizes and speeds.
function makeClouds(count, random) {
  const made = [];
  for (let i = 0; i < count; i++)
    made.push({
      x: random() * MAP_WIDTH * TILE_SIZE,
      y: random() * 60 + 10,
      w: 30 + random() * 50,
      s: 0.05 + random() * 0.12,
    });
  return made;
}
// Tries random tiles until `count` things are placed or `attempts` run out. Each try picks a column
// in `columns` and a row in `rows` (inclusive [min, max] pairs) with the layer's seeded random and
// calls place(x, y), which places something and returns true, or returns false to try again.
// Returns how many were placed.
function placeAtRandomTiles(gen, { count, attempts, columns, rows }, place) {
  let placed = 0;
  for (let attempt = 0; attempt < attempts && placed < count; attempt++) {
    const x = gen.randomInt(columns[0], columns[1]),
      y = gen.randomInt(rows[0], rows[1]);
    if (place(x, y)) placed++;
  }
  return placed;
}
// Whether a point in pixels lies inside the main trader's shop.
function isInShopArea(x, y) {
  return (
    shop &&
    x > shop.x0 * TILE_SIZE &&
    x < (shop.x0 + shop.w) * TILE_SIZE &&
    y > shop.y0 * TILE_SIZE &&
    y < (shop.y0 + shop.h) * TILE_SIZE
  );
}
// The main trader's shop, carved into the rock when this layer has one.
// Sabu's shop: a walled room with open doorways at both ends of its floor.
const SHOP_WIDTH = 13;
const SHOP_HEIGHT = 6;
// How far the passages dug from the doorways reach into the rock, in tiles.
const SHOP_PASSAGE_LENGTH = 3;

// Layer 2 always has Sabu's shop; deeper layers have it most of the time.
const SHOP_LAYER = 2;
const DEEP_SHOP_CHANCE = 0.7;
const SHOP_TRIES = 300;
function placeShop(gen) {
  const { layer, random } = gen;
  if (inVoid) return;
  // the debug room's shop switch skips the chance roll, so test it first
  const wantsShop =
    (debugOptions && debugOptions.shop) ||
    (layer >= SHOP_LAYER && (layer === SHOP_LAYER || random() < DEEP_SHOP_CHANCE));
  if (!wantsShop) return;
  placeAtRandomTiles(
    gen,
    {
      count: 1,
      attempts: SHOP_TRIES,
      columns: [3, MAP_WIDTH - SHOP_WIDTH - 3],
      rows: [9, MAP_HEIGHT - SHOP_HEIGHT - 8],
    },
    (left, top) => {
      if (!gen.isFreeRect(left, top, SHOP_WIDTH, SHOP_HEIGHT)) return false;
      buildShopRoom(left, top);
      gen.protectRect(left - 4, top - 1, left + SHOP_WIDTH + 3, top + SHOP_HEIGHT);
      const middleColumn = left + Math.floor(SHOP_WIDTH / 2);
      shop = {
        x0: left,
        y0: top,
        w: SHOP_WIDTH,
        h: SHOP_HEIGHT,
        merchant: {
          x: middleColumn * TILE_SIZE + 1,
          y: (top + SHOP_HEIGHT - 1) * TILE_SIZE - 18,
          w: 14,
          h: 18,
        },
        stock: null,
        greeted: false,
      };
      decorateShop(left, top, middleColumn);
      return true;
    }
  );
}
// Walls, two-tile doorways at both ends, and short passages out of them with a stone floor.
function buildShopRoom(left, top) {
  const right = left + SHOP_WIDTH - 1,
    floorRow = top + SHOP_HEIGHT - 1,
    doorwayRows = [floorRow - 2, floorRow - 1];
  for (let y = top; y <= floorRow; y++)
    for (let x = left; x <= right; x++) {
      const wall = y === top || y === floorRow || x === left || x === right;
      grid[tileIndex(x, y)] = wall ? SHOP_WALL : AIR;
    }
  for (const x of [left, right]) for (const y of doorwayRows) grid[tileIndex(x, y)] = AIR;
  for (let step = 1; step <= SHOP_PASSAGE_LENGTH; step++)
    for (const y of doorwayRows)
      for (const x of [left - step, right + step])
        if (grid[tileIndex(x, y)] !== BEDROCK) grid[tileIndex(x, y)] = AIR;
  for (let step = 1; step <= SHOP_PASSAGE_LENGTH; step++)
    for (const x of [left - step, right + step])
      if (grid[tileIndex(x, floorRow)] === AIR) grid[tileIndex(x, floorRow)] = STONE;
}
// Herbs and chimes from the ceiling, a mask and potions on the back wall, and the merchant's
// things on the floor.
function decorateShop(left, top, middleColumn) {
  const right = left + SHOP_WIDTH - 1;
  for (let x = left + 1; x < right; x += 2)
    decos.push({ tx: x, ty: top + 1, k: x % 4 === 1 ? 'herbs' : 'chimes', sx: 0, sy: -1, v: x % 3 });
  decos.push(
    { tx: middleColumn, ty: top + 1, k: 'mask', sx: 0, sy: 0 },
    { tx: middleColumn - 3, ty: top + 2, k: 'potions', sx: 0, sy: 0, v: 1 },
    { tx: middleColumn + 3, ty: top + 2, k: 'potions', sx: 0, sy: 0, v: 2 },
    { tx: left + 1, ty: top + 1, k: 'cweb', sx: -1, sy: -1 },
    { tx: right - 1, ty: top + 1, k: 'cweb', sx: 1, sy: -1 }
  );
  const floorRow = top + SHOP_HEIGHT - 2;
  decos.push(
    { tx: left + 1, ty: floorRow, k: 'bigplant', sx: 0, sy: 1 },
    { tx: right - 1, ty: floorRow, k: 'bigplant', sx: 0, sy: 1 },
    { tx: left + 2, ty: floorRow, k: 'skullcandle', sx: 0, sy: 1 },
    { tx: right - 2, ty: floorRow, k: 'skullcandle', sx: 0, sy: 1 },
    { tx: middleColumn - 2, ty: floorRow, k: 'crystals', sx: 0, sy: 1, v: 1 },
    { tx: middleColumn + 2, ty: floorRow, k: 'incense', sx: 0, sy: 1 },
    { tx: left + 3, ty: floorRow, k: 'drum', sx: 0, sy: 1 },
    { tx: right - 3, ty: floorRow, k: 'candle', sx: 0, sy: 1, v: 0 },
    { tx: middleColumn - 4, ty: floorRow, k: 'candle', sx: 0, sy: 1, v: 1 },
    { tx: middleColumn + 4, ty: floorRow, k: 'rugpile', sx: 0, sy: 1 },
    { tx: left + 4, ty: floorRow, k: 'skulls', sx: 0, sy: 1 }
  );
}
// Hidden interactive content (secrets.js).
function placeSecrets(gen) {
  const { layer } = gen;
  if (!inVoid) spawnSecrets(layer, gen);
}
// The second trader's scrap stall, and the bakery (folk.js).
// The stall is a low nook from the second layer on, kept away from the shop, with
// STALL_PASSAGE_LENGTH tiles of passage dug out on both sides.
const STALL_FIRST_LAYER = 2;
const STALL_CHANCE = 0.5;
const STALL_TRIES = 300;
const STALL_WIDTH = 9;
const STALL_HEIGHT = 5;
const STALL_SHOP_SPACING_X = 18;
const STALL_SHOP_SPACING_Y = 10;
const STALL_PASSAGE_LENGTH = 3;
function placeScrapStallAndBakery(gen) {
  const { layer, random, randomInt, protectRect, isFreeRect } = gen;
  // Reijo's scrap stall: a low nook with an oil-drum fire
  if (
    !inVoid &&
    ((debugOptions && debugOptions.junk) || (layer >= STALL_FIRST_LAYER && random() < STALL_CHANCE))
  ) {
    for (let attempt = 0; attempt < STALL_TRIES; attempt++) {
      const w = STALL_WIDTH,
        h = STALL_HEIGHT,
        x0 = randomInt(3, MAP_WIDTH - w - 3),
        y0 = randomInt(9, MAP_HEIGHT - h - 6);
      if (!isFreeRect(x0, y0, w, h)) continue;
      if (
        shop &&
        Math.abs(x0 - shop.x0) < STALL_SHOP_SPACING_X &&
        Math.abs(y0 - shop.y0) < STALL_SHOP_SPACING_Y
      )
        continue;
      for (let y = y0; y < y0 + h; y++)
        for (let x = x0; x < x0 + w; x++) {
          const wall = y === y0 || y === y0 + h - 1 || x === x0 || x === x0 + w - 1;
          grid[tileIndex(x, y)] = wall ? (y === y0 + h - 1 ? STONE : DIRT) : AIR;
        }
      for (const dx of [0, w - 1]) for (const dy of [h - 3, h - 2]) grid[tileIndex(x0 + dx, y0 + dy)] = AIR;
      for (let step = 1; step <= STALL_PASSAGE_LENGTH; step++)
        for (const dy of [h - 3, h - 2]) {
          for (const column of [x0 - step, x0 + w - 1 + step])
            if (grid[tileIndex(column, y0 + dy)] !== BEDROCK && !protectedTiles[tileIndex(column, y0 + dy)])
              grid[tileIndex(column, y0 + dy)] = AIR;
        }
      for (let step = 1; step <= STALL_PASSAGE_LENGTH; step++) {
        for (const column of [x0 - step, x0 + w - 1 + step]) {
          const floorRow = y0 + h - 1;
          if (grid[tileIndex(column, floorRow)] === AIR) grid[tileIndex(column, floorRow)] = STONE;
        }
      }
      protectRect(x0 - 4, y0 - 1, x0 + w + 3, y0 + h);
      const middleX = x0 + 3;
      junk = {
        x0,
        y0,
        w,
        h,
        merchant: { x: middleX * TILE_SIZE + 1, y: (y0 + h - 1) * TILE_SIZE - 18, w: 14, h: 18 },
        stock: null,
        greeted: false,
      };
      decos.push(
        { tx: x0 + 1, ty: y0 + h - 2, k: 'junkpile', sx: 0, sy: 1, v: 0 },
        { tx: x0 + w - 2, ty: y0 + h - 2, k: 'junkpile', sx: 0, sy: 1, v: 1 },
        { tx: x0 + w - 3, ty: y0 + h - 2, k: 'junkpile', sx: 0, sy: 1, v: 2 },
        { tx: x0 + 2, ty: y0 + 1, k: 'tarp', sx: 0, sy: -1 }
      );
      break;
    }
  }
  spawnBakery(layer, gen);
}
// Sometimes a sealed brick chamber with a relic inside.
function placeRelicChamber(gen) {
  const { layer, random, randomInt, protectRect, isFreeRect } = gen;
  // sealed relic chamber
  if (layer >= 2 && random() < 0.5) {
    for (let attempt = 0; attempt < 300; attempt++) {
      const w = 9,
        h = 6,
        x0 = randomInt(3, MAP_WIDTH - w - 3),
        y0 = randomInt(Math.floor(MAP_HEIGHT * 0.3), MAP_HEIGHT - h - 5);
      if (!isFreeRect(x0, y0, w, h)) continue;
      for (let y = y0; y < y0 + h; y++)
        for (let x = x0; x < x0 + w; x++) {
          const wall = y === y0 || y === y0 + h - 1 || x === x0 || x === x0 + w - 1;
          grid[tileIndex(x, y)] = wall ? (random() < 0.3 ? GLYPH : BRICK) : AIR;
        }
      protectRect(x0, y0, x0 + w - 1, y0 + h - 1);
      const cx = x0 + 4,
        floorRow = y0 + h - 2;
      decos.push({ tx: cx, ty: floorRow, k: 'pedestal', sx: 0, sy: 1 });
      for (let x = x0 + 1; x < x0 + w - 1; x++)
        decos.push({ tx: x, ty: y0 + 1, k: 'mural', sx: 0, sy: -1, v: x - x0 });
      decos.push(
        { tx: x0 + 1, ty: y0 + 2, k: 'torch', sx: -1, sy: 0 },
        { tx: x0 + w - 2, ty: y0 + 2, k: 'torch', sx: 1, sy: 0 }
      );
      const relic = chooseRelic(random);
      addPickup('relic', cx * TILE_SIZE + 4, floorRow * TILE_SIZE + 2, {
        rid: relic.id,
        value: relic.value,
        t: 99,
        still: true,
      });
      pots.push(
        { x: (x0 + 1) * TILE_SIZE + 3, y: (floorRow + 1) * TILE_SIZE - 10, w: 10, h: 10 },
        { x: (x0 + w - 2) * TILE_SIZE + 3, y: (floorRow + 1) * TILE_SIZE - 10, w: 10, h: 10 }
      );
      if (random() < 0.55)
        foes.push(mkMummy((x0 + w - 3) * TILE_SIZE + 3, (floorRow + 1) * TILE_SIZE - 16.001));
      if (random() < 0.6) {
        const side = random() < 0.5 ? -1 : 1;
        const pedestalX = cx + side,
          tx = side < 0 ? x0 : x0 + w - 1;
        grid[tileIndex(pedestalX, floorRow + 1)] = PRESSURE_PLATE;
        grid[tileIndex(tx, floorRow)] = side < 0 ? TRAP_RIGHT : TRAP_LEFT;
        links.push({
          tx,
          ty: floorRow,
          dir: -side,
          px: pedestalX,
          py: floorRow + 1,
          pressed: false,
          anim: 0,
        });
      }
      break;
    }
  }
}
// Gold and diamond veins, and ice in the cold biome. Each vein is a short random walk: more gold
// veins on deeper layers, and from the second layer diamond veins below DIAMOND_TOP of the map, one
// more every second layer up to MAX_DIAMOND_VEINS. In the cold biome floors often freeze.
const GOLD_VEINS = 8;
const GOLD_VEIN_LENGTH = [2, 4];
const DIAMOND_FIRST_LAYER = 2;
const MAX_DIAMOND_VEINS = 5;
const DIAMOND_TOP = 0.4;
const DIAMOND_VEIN_LENGTH = [1, 2];
const FROZEN_FLOOR_CHANCE = 0.35;
function placeOreVeins(gen) {
  const { layer, random, randomInt, shaftBottom } = gen;
  const vein = (count, ymin, lenA, lenB, type) => {
    for (let k = 0; k < count; k++) {
      let x = randomInt(2, MAP_WIDTH - 3),
        y = randomInt(ymin, MAP_HEIGHT - 3),
        len = randomInt(lenA, lenB);
      for (let j = 0; j < len; j++) {
        const i = tileIndex(x, y),
          tile = grid[i];
        if (!protectedTiles[i] && (tile === DIRT || tile === STONE || tile === GRANITE)) grid[i] = type;
        const direction = randomInt(0, 3);
        x = clamp(x + STEP_X[direction], 1, MAP_WIDTH - 2);
        y = clamp(y + STEP_Y[direction], 1, MAP_HEIGHT - 2);
      }
    }
  };
  vein(GOLD_VEINS + layer, shaftBottom + 2, ...GOLD_VEIN_LENGTH, GOLD);
  if (layer >= DIAMOND_FIRST_LAYER)
    vein(
      Math.min(1 + Math.floor(layer / 2), MAX_DIAMOND_VEINS),
      Math.floor(MAP_HEIGHT * DIAMOND_TOP),
      ...DIAMOND_VEIN_LENGTH,
      DIAMOND
    );
  if (biome === 'cold')
    for (let y = shaftBottom; y < MAP_HEIGHT - 1; y++)
      for (let x = 1; x < MAP_WIDTH - 1; x++) {
        const i = tileIndex(x, y),
          tile = grid[i];
        if (
          (tile === DIRT || tile === STONE) &&
          grid[tileIndex(x, y - 1)] === AIR &&
          !protectedTiles[i] &&
          random() < FROZEN_FLOOR_CHANCE
        )
          grid[i] = ICE;
      }
}
// Water basins (lava in the hot biome, frozen over in the cold one), below BASIN_TOP of the map: up
// to BASIN_MAX_DEPTH rows filled between two walls at most BASIN_MAX_WIDTH apart. In green caves a
// spring often feeds one from a ceiling SPRING_MIN_HEIGHT to SPRING_MAX_HEIGHT tiles above.
const BASIN_TRIES = 500;
const BASIN_TOP = 0.25;
const BASIN_MIN_START_DISTANCE = 8;
const BASIN_MAX_DEPTH = 4;
const BASIN_MAX_WIDTH = 14;
const SPRING_CHANCE = 0.75;
const SPRING_MIN_HEIGHT = 4;
const SPRING_MAX_HEIGHT = 16;
function placeWaterBasins(gen) {
  const { layer, random, randomInt, farFromStart } = gen;
  const basins = [];
  for (let attempt = 0; attempt < BASIN_TRIES && basins.length < 2 + (layer % 3); attempt++) {
    const x = randomInt(3, MAP_WIDTH - 4),
      y = randomInt(Math.floor(MAP_HEIGHT * BASIN_TOP), MAP_HEIGHT - 4);
    if (
      grid[tileIndex(x, y)] !== AIR ||
      !isSolid(x, y + 1) ||
      protectedTiles[tileIndex(x, y)] ||
      !farFromStart(x, y, BASIN_MIN_START_DISTANCE)
    )
      continue;
    let rows = 0,
      topRow = null;
    for (let row = y; row > y - BASIN_MAX_DEPTH; row--) {
      let leftEdge = x,
        rightEdge = x;
      const isSupported = column => isSolid(column, row + 1) || IS_LIQUID[tileAt(column, row + 1)];
      if (grid[tileIndex(x, row)] !== AIR) break;
      while (
        grid[tileIndex(leftEdge - 1, row)] === AIR &&
        isSupported(leftEdge - 1) &&
        x - leftEdge < BASIN_MAX_WIDTH
      )
        leftEdge--;
      while (
        grid[tileIndex(rightEdge + 1, row)] === AIR &&
        isSupported(rightEdge + 1) &&
        rightEdge - x < BASIN_MAX_WIDTH
      )
        rightEdge++;
      if (
        !isSolid(leftEdge - 1, row) ||
        !isSolid(rightEdge + 1, row) ||
        rightEdge - leftEdge >= BASIN_MAX_WIDTH
      )
        break;
      let bad = false;
      for (let column = leftEdge; column <= rightEdge; column++)
        if (protectedTiles[tileIndex(column, row)]) bad = true;
      if (bad) break;
      for (let column = leftEdge; column <= rightEdge; column++)
        grid[tileIndex(column, row)] = biome === 'hot' ? LAVA : WATER;
      rows++;
      topRow = { y: row, l: leftEdge, rr: rightEdge };
    }
    if (rows && biome === 'cold')
      for (let column = topRow.l; column <= topRow.rr; column++) grid[tileIndex(column, topRow.y)] = ICE;
    if (rows) {
      basins.push(topRow);
      if ((biome === 'normal' || biome === 'moss') && random() < SPRING_CHANCE) {
        const column = randomInt(topRow.l, topRow.rr);
        for (let height = 2; height < SPRING_MAX_HEIGHT; height++) {
          const ty = topRow.y - height;
          if (ty < 2) break;
          if (isSolid(column, ty)) {
            if (height >= SPRING_MIN_HEIGHT && tileAt(column, ty) !== BEDROCK)
              springs.push({ tx: column, ty });
            break;
          }
        }
      }
    }
  }
  Object.assign(gen, { basins });
}
// People who live underground: who comes depends on the layer and luck, and each gets a quiet spot
// away from the others, the start and the exit.
const DWELLER_TRIES = 900;
function placeDwellers(gen) {
  for (const type of chooseDwellers(gen)) {
    placeAtRandomTiles(
      gen,
      {
        count: 1,
        attempts: DWELLER_TRIES,
        columns: [3, MAP_WIDTH - 4],
        rows: [gen.shaftBottom, MAP_HEIGHT - 3],
      },
      (x, y) => {
        if (!isGoodDwellerSpot(gen, x, y, type)) return false;
        let face = gen.random() < 0.5 ? -1 : 1,
          waterX = 0,
          waterY = 0;
        if (type === 'fisher') {
          const water = findFishingWater(x, y);
          if (!water) return false;
          ({ face, waterX, waterY } = water);
        } else if (!isSolid(x + face, y + 1)) return false;
        npcs.push({
          type,
          name: NPC_TYPES[type].names[gen.randomInt(0, 2)],
          x: x * TILE_SIZE + 8,
          y: (y + 1) * TILE_SIZE,
          face,
          gift: false,
          li: 0,
          anim: gen.random() * 99,
          wx: waterX,
          wy: waterY,
        });
        gen.protectRect(x - 2, y - 2, x + 2, y + 1);
        return true;
      }
    );
  }
}
// Chances for each kind of dweller on a layer below the first (some only from a deeper layer), and
// for one or two extra of any kind.
const SURFACE_COFFEE_CHANCE = 0.5;
const THINKER_CHANCE = 0.4;
const HIPPIE_SHARE = 0.35;
const SOLDIER_FIRST_LAYER = 3;
const SOLDIER_CHANCE = 0.16;
const TRAVELER_CHANCE = 0.16;
const FISHER_CHANCE = 0.4;
const ALIEN_FIRST_LAYER = 4;
const ALIEN_CHANCE = 0.11;
const EXTRA_DWELLER_CHANCE = 0.45;
const SECOND_EXTRA_DWELLER_CHANCE = 0.12;
// The kinds of dweller this layer gets, in the order they are placed.
function chooseDwellers({ layer, random, randomInt, basins }) {
  if (inVoid) return [];
  if (debugOptions && debugOptions.people) return ['soldier', 'traveler', 'alien', 'hippie'];
  const dwellers = [];
  if (layer === 1) {
    if (random() < SURFACE_COFFEE_CHANCE) dwellers.push('coffee');
    return dwellers;
  }
  // a fisher needs a pond, in a biome where fish live
  const fisherFits = basins.length && (biome === 'normal' || biome === 'moss' || biome === 'desert');
  if (random() < THINKER_CHANCE) dwellers.push(random() < HIPPIE_SHARE ? 'hippie' : 'stoic');
  if (layer >= SOLDIER_FIRST_LAYER && random() < SOLDIER_CHANCE) dwellers.push('soldier');
  if (random() < TRAVELER_CHANCE) dwellers.push('traveler');
  if (fisherFits && random() < FISHER_CHANCE) dwellers.push('fisher');
  if (layer >= ALIEN_FIRST_LAYER && random() < ALIEN_CHANCE) dwellers.push('alien');
  // sometimes one or two more, of any kind that fits
  const pool = DWELLER_TYPES.filter(type => type !== 'fisher' || fisherFits);
  if (random() < EXTRA_DWELLER_CHANCE) {
    dwellers.push(pool[randomInt(0, pool.length - 1)]);
    if (random() < SECOND_EXTRA_DWELLER_CHANCE) {
      const others = pool.filter(type => type !== dwellers[0]);
      dwellers.push(others[randomInt(0, others.length - 1)]);
    }
  }
  return dwellers;
}
// Open, unprotected air three tiles wide and two high on solid floor (a fisher may stand at the
// water's edge), not near another person, the start or the exit.
// People and traps keep this many tiles from the exit door.
const EXIT_CLEARANCE = 4;
const DWELLER_SPACING_X = 8;
const DWELLER_SPACING_Y = 6;
const SURFACE_DWELLER_START_DISTANCE = 5;
const DWELLER_START_DISTANCE = 9;
function isGoodDwellerSpot({ layer, exitX, exitY, farFromStart }, x, y, type) {
  if (
    npcs.some(
      npc =>
        Math.abs(npc.x / TILE_SIZE - x) < DWELLER_SPACING_X &&
        Math.abs(npc.y / TILE_SIZE - y) < DWELLER_SPACING_Y
    )
  )
    return false;
  let clear = true;
  for (let dx = -1; dx <= 1; dx++) {
    for (let dy = -1; dy <= 0; dy++) {
      const i = tileIndex(x + dx, y + dy);
      if (grid[i] !== AIR || protectedTiles[i]) clear = false;
    }
    if (!IS_SOLID[tileAt(x + dx, y + 1)] && type !== 'fisher') clear = false;
  }
  return (
    clear &&
    isSolid(x, y + 1) &&
    farFromStart(x, y, layer === 1 ? SURFACE_DWELLER_START_DISTANCE : DWELLER_START_DISTANCE) &&
    Math.hypot(x - exitX, y - exitY) >= EXIT_CLEARANCE
  );
}
// Water one or two tiles to the left (checked first) or right of a fisher at (x, y): the way to
// face and the point on the surface where the line goes in, or null if there is none.
function findFishingWater(x, y) {
  for (const side of [-1, 1])
    for (let distance = 1; distance <= 2; distance++) {
      const waterColumn = x + side * distance;
      if (!isWater(waterColumn, y + 1) && !isWater(waterColumn, y)) continue;
      let surfaceRow = isWater(waterColumn, y) ? y : y + 1;
      while (isWater(waterColumn, surfaceRow - 1)) surfaceRow--;
      return { face: side, waterX: waterColumn * TILE_SIZE + 8, waterY: surfaceRow * TILE_SIZE + 3 };
    }
  return null;
}
// Pressure plates linked to arrow traps in the walls: one more every second layer, up to MAX_TRAPS.
// The trap sits in a wall MIN_TRAP_REACH to MAX_TRAP_REACH tiles beside the plate.
const MAX_TRAPS = 5;
const TRAP_TRIES = 900;
const TRAP_MIN_START_DISTANCE = 8;
const MIN_TRAP_REACH = 3;
const MAX_TRAP_REACH = 10;
const TRAP_SPACING_X = 3;
const TRAP_SPACING_Y = 2;
function placeArrowTraps(gen) {
  const { layer, random, randomInt, shaftBottom, exitX, exitY, farFromStart } = gen;
  const trapCount = Math.min(1 + Math.floor(layer / 2), MAX_TRAPS);
  for (let attempt = 0; attempt < TRAP_TRIES && links.length < trapCount; attempt++) {
    const x = randomInt(2, MAP_WIDTH - 3),
      y = randomInt(shaftBottom, MAP_HEIGHT - 3);
    if (grid[tileIndex(x, y)] !== AIR || grid[tileIndex(x, y - 1)] !== AIR || protectedTiles[tileIndex(x, y)])
      continue;
    const tile = grid[tileIndex(x, y + 1)];
    if (tile !== DIRT && tile !== STONE) continue;
    if (!farFromStart(x, y, TRAP_MIN_START_DISTANCE) || Math.hypot(x - exitX, y - exitY) < EXIT_CLEARANCE)
      continue;
    const dir = random() < 0.5 ? -1 : 1;
    let wallFound = false,
      distance = 1;
    for (; distance <= MAX_TRAP_REACH; distance++) {
      const tile = tileAt(x + dir * distance, y);
      if (tile !== AIR) {
        wallFound = distance >= MIN_TRAP_REACH && (tile === DIRT || tile === STONE || tile === GRANITE);
        break;
      }
    }
    if (!wallFound) continue;
    const tx = x + dir * distance;
    if (
      links.some(
        link => Math.abs(link.px - x) < TRAP_SPACING_X && Math.abs(link.py - (y + 1)) < TRAP_SPACING_Y
      )
    )
      continue;
    grid[tileIndex(tx, y)] = dir > 0 ? TRAP_LEFT : TRAP_RIGHT;
    grid[tileIndex(x, y + 1)] = PRESSURE_PLATE;
    links.push({ tx, ty: y, dir: -dir, px: x, py: y + 1, pressed: false, anim: 0 });
  }
}
// Spiders hanging from ceilings: two more per layer up to MAX_SPIDERS, kept apart, often with webs
// spun to the ceiling beside them.
const MAX_SPIDERS = 20;
const SPIDER_TRIES = 1500;
const SPIDER_MIN_START_DISTANCE = 13;
const SPIDER_SPACING = 4;
const SPIDER_WEB_CHANCE = 0.6;
function placeSpiders(gen) {
  const { layer, random, randomInt, shaftBottom, farFromStart } = gen;
  const spiderCount = Math.min(4 + layer * 2, MAX_SPIDERS);
  for (let attempt = 0; attempt < SPIDER_TRIES && foes.length < spiderCount; attempt++) {
    const x = randomInt(2, MAP_WIDTH - 3),
      y = randomInt(shaftBottom, MAP_HEIGHT - 3);
    if (
      grid[tileIndex(x, y)] !== AIR ||
      !isSolid(x, y - 1) ||
      isSolid(x, y + 1) ||
      protectedTiles[tileIndex(x, y)] ||
      !farFromStart(x, y, SPIDER_MIN_START_DISTANCE)
    )
      continue;
    if (
      foes.some(
        foe =>
          Math.abs(foe.x / TILE_SIZE - x) < SPIDER_SPACING && Math.abs(foe.y / TILE_SIZE - y) < SPIDER_SPACING
      )
    )
      continue;
    foes.push(mkSpider(x * TILE_SIZE + 2, y * TILE_SIZE + 0.01, 'hang'));
    for (const dx of [-1, 1])
      if (
        grid[tileIndex(x + dx, y)] === AIR &&
        isSolid(x + dx, y - 1) &&
        !protectedTiles[tileIndex(x + dx, y)] &&
        random() < SPIDER_WEB_CHANCE
      )
        tileWebs[tileIndex(x + dx, y)] = isSolid(x + dx * 2, y) ? (dx < 0 ? 1 : 2) : 3;
  }
}
// Wolves and mummies are placed well away from the start.
const BIG_FOE_TRIES = 1500;
const BIG_FOE_MIN_START_DISTANCE = 15;
// Wolves: one on the first layer, then one more per layer up to MAX_WOLVES.
const MAX_WOLVES = 8;
function placeWolves(gen) {
  const { layer, random, shaftBottom, farFromStart, isAirOverFloor } = gen;
  const wolfCount = layer <= 1 ? 1 : Math.min(1 + layer, MAX_WOLVES);
  placeAtRandomTiles(
    gen,
    {
      count: wolfCount,
      attempts: BIG_FOE_TRIES,
      columns: [2, MAP_WIDTH - 3],
      rows: [shaftBottom + 2, MAP_HEIGHT - 3],
    },
    (x, y) => {
      if (
        !isAirOverFloor(x, y) ||
        grid[tileIndex(x, y - 1)] !== AIR ||
        !farFromStart(x, y, BIG_FOE_MIN_START_DISTANCE) ||
        isWater(x, y)
      )
        return false;
      if (!isAirOverFloor(x + 1, y) && !isAirOverFloor(x - 1, y)) return false;
      foes.push(
        newFoe('wolf', x * TILE_SIZE + 1, (y + 1) * TILE_SIZE - 11.001, 14, 11, {
          face: random() < 0.5 ? -1 : 1,
          hp: 3,
          st: 'idle',
          cd: 0,
          jcd: 0,
          lost: 0,
          anim: random() * 99,
          howled: false,
          turn: 60,
        })
      );
      return true;
    }
  );
}
// Snakes (not in the cold biome): many in moss caves, more every third layer; elsewhere one, and two
// after the second layer.
const MOSS_SNAKES = 3;
const SNAKE_TRIES = 1500;
const SNAKE_MIN_START_DISTANCE = 12;
function placeSnakes(gen) {
  const { layer, shaftBottom, farFromStart, isAirOverFloor } = gen;
  if (biome !== 'cold') {
    const snakeCount = biome === 'moss' ? MOSS_SNAKES + Math.floor(layer / 3) : 1 + (layer > 2 ? 1 : 0);
    placeAtRandomTiles(
      gen,
      {
        count: snakeCount,
        attempts: SNAKE_TRIES,
        columns: [2, MAP_WIDTH - 3],
        rows: [shaftBottom + 2, MAP_HEIGHT - 3],
      },
      (x, y) => {
        if (
          !isAirOverFloor(x, y) ||
          !isAirOverFloor(x + 1, y) ||
          !farFromStart(x, y, SNAKE_MIN_START_DISTANCE) ||
          isWater(x, y)
        )
          return false;
        foes.push(mkSnake(x * TILE_SIZE + 1, (y + 1) * TILE_SIZE - 7.001));
        return true;
      }
    );
  }
}
// Mummies from layer 2 down: one (two in the hot biome) and one more every third layer, up to MAX_MUMMIES.
const MUMMY_FIRST_LAYER = 2;
const MAX_MUMMIES = 5;
function placeMummies(gen) {
  const { layer, shaftBottom, farFromStart, isAirOverFloor } = gen;
  if (layer >= MUMMY_FIRST_LAYER) {
    const mummyCount = Math.min((biome === 'hot' ? 2 : 1) + Math.floor(layer / 3), MAX_MUMMIES);
    placeAtRandomTiles(
      gen,
      {
        count: mummyCount,
        attempts: BIG_FOE_TRIES,
        columns: [2, MAP_WIDTH - 3],
        rows: [shaftBottom + 2, MAP_HEIGHT - 3],
      },
      (x, y) => {
        if (
          !isAirOverFloor(x, y) ||
          grid[tileIndex(x, y - 1)] !== AIR ||
          !farFromStart(x, y, BIG_FOE_MIN_START_DISTANCE) ||
          isWater(x, y)
        )
          return false;
        foes.push(mkMummy(x * TILE_SIZE + 3, (y + 1) * TILE_SIZE - 16.001));
        return true;
      }
    );
  }
}
// Creatures and features added by other files: extra enemies, bugs, fish, vents, desert props and
// the other side seeping in.
function spawnOtherCreatures(gen) {
  const { layer } = gen;
  spawnExtraFoes(layer, gen);
  spawnBugs(layer, gen);
  spawnAmbientFish();
  spawnVents(layer, gen);
  spawnDesertDecor(gen);
  decorateAllNpcs();
  spawnCorruption(layer, gen);
  drips = [];
}
// Ceiling drips, kept apart; many in the cold biome, few in the hot one.
const SURFACE_LAYER_DRIPS = 6;
const COLD_DRIPS = 9;
const HOT_DRIPS = 2;
const CAVE_DRIPS = 4;
const DRIP_TRIES = 900;
const DRIP_MIN_START_DISTANCE = 6;
const DRIP_SPACING = 3;
function placeDrips(gen) {
  const { layer, randomInt, shaftBottom, farFromStart } = gen;
  const dripCount =
    layer === 1
      ? SURFACE_LAYER_DRIPS
      : biome === 'cold'
        ? COLD_DRIPS
        : biome === 'hot'
          ? HOT_DRIPS
          : CAVE_DRIPS;
  for (let attempt = 0; attempt < DRIP_TRIES && drips.length < dripCount; attempt++) {
    const x = randomInt(2, MAP_WIDTH - 3),
      y = randomInt(shaftBottom, MAP_HEIGHT - 4);
    if (
      grid[tileIndex(x, y)] !== AIR ||
      !isSolid(x, y - 1) ||
      isSolid(x, y + 1) ||
      isSolid(x, y + 2) ||
      isSolid(x, y + 3) ||
      protectedTiles[tileIndex(x, y)] ||
      !farFromStart(x, y, DRIP_MIN_START_DISTANCE)
    )
      continue;
    if (
      drips.some(
        drip =>
          Math.abs(drip.x / TILE_SIZE - x) < DRIP_SPACING && Math.abs(drip.y / TILE_SIZE - y) < DRIP_SPACING
      )
    )
      continue;
    drips.push({
      x: x * TILE_SIZE + 4,
      y: y * TILE_SIZE,
      w: 8,
      h: 11,
      st: 'hang',
      t: 0,
      vy: 0,
      ice: biome === 'cold',
    });
  }
  foods = [];
}
// Food growing on the cave floors: a few patches, more in mushroom and moss caves, kept apart.
// Each kind takes the share of the roll up to its value; the rest are blue berries.
const FOOD_PATCHES = 3;
const EXTRA_FOOD_PATCHES = 2;
const SHROOM_EXTRA_FOOD = 3;
const MOSS_EXTRA_FOOD = 2;
const FOOD_TRIES = 900;
const FOOD_SPACING_X = 3;
const FOOD_SPACING_Y = 2;
const SHROOM_CAVE_FOOD = [
  ['mushR', 0.45],
  ['mushP', 0.85],
];
const CAVE_FOOD = [
  ['mushR', 0.28],
  ['mushP', 0.46],
  ['berryR', 0.78],
];
function placeFood(gen) {
  const { random, randomInt, shaftBottom, isAirOverFloor } = gen;
  const foodCount =
    FOOD_PATCHES +
    randomInt(0, EXTRA_FOOD_PATCHES) +
    (biome === 'shroom' ? SHROOM_EXTRA_FOOD : 0) +
    (biome === 'moss' ? MOSS_EXTRA_FOOD : 0);
  for (let attempt = 0; attempt < FOOD_TRIES && foods.length < foodCount; attempt++) {
    const x = randomInt(2, MAP_WIDTH - 3),
      y = randomInt(shaftBottom, MAP_HEIGHT - 3);
    if (
      !isAirOverFloor(x, y) ||
      isWater(x, y) ||
      tileAt(x, y + 1) === PRESSURE_PLATE ||
      foods.some(
        food =>
          Math.abs(food.x / TILE_SIZE - x) < FOOD_SPACING_X &&
          Math.abs(food.y / TILE_SIZE - y) < FOOD_SPACING_Y
      )
    )
      continue;
    const kind = pickByShare(biome === 'shroom' ? SHROOM_CAVE_FOOD : CAVE_FOOD, random(), 'berryB');
    foods.push({ x: x * TILE_SIZE + 3, y: (y + 1) * TILE_SIZE - 9, kind, ph: random() * 7 });
  }
  rocks = [];
}
// Loose rocks the player can pick up and throw.
const LOOSE_ROCKS = 10;
const LOOSE_ROCK_TRIES = 900;
function placeLooseRocks(gen) {
  const { randomInt, shaftBottom, isAirOverFloor } = gen;
  for (let attempt = 0; attempt < LOOSE_ROCK_TRIES && rocks.length < LOOSE_ROCKS; attempt++) {
    const x = randomInt(2, MAP_WIDTH - 3),
      y = randomInt(shaftBottom, MAP_HEIGHT - 3);
    if (!isAirOverFloor(x, y) || isWater(x, y) || tileAt(x, y + 1) === PRESSURE_PLATE) continue;
    rocks.push({
      x: x * TILE_SIZE + 5,
      y: (y + 1) * TILE_SIZE - 5.001,
      w: 6,
      h: 5,
      vx: 0,
      vy: 0,
      thrown: false,
      t: 0,
    });
  }
}
// Spider webs in corners, two more per layer; sometimes one hangs from a ceiling with no wall beside.
const WEBS = 12;
const WEB_TRIES = 800;
const WEB_MIN_START_DISTANCE = 6;
const CEILING_WEB_CHANCE = 0.3;
function placeWebs(gen) {
  const { layer, random, randomInt, shaftBottom, farFromStart } = gen;
  let webs = 0;
  for (let attempt = 0; attempt < WEB_TRIES && webs < WEBS + layer * 2; attempt++) {
    const x = randomInt(2, MAP_WIDTH - 3),
      y = randomInt(shaftBottom, MAP_HEIGHT - 3),
      i = tileIndex(x, y);
    if (
      tileWebs[i] ||
      grid[i] !== AIR ||
      !isSolid(x, y - 1) ||
      protectedTiles[i] ||
      !farFromStart(x, y, WEB_MIN_START_DISTANCE)
    )
      continue;
    if (isSolid(x - 1, y)) tileWebs[i] = 1;
    else if (isSolid(x + 1, y)) tileWebs[i] = 2;
    else if (random() < CEILING_WEB_CHANCE) tileWebs[i] = 3;
    if (tileWebs[i]) webs++;
  }
}
// Supply crates, one more every second layer, CRATE_SPACING columns apart.
const CRATES = 3;
const CRATE_TRIES = 900;
const CRATE_MIN_START_DISTANCE = 6;
const CRATE_SPACING = 5;
function placeCrates(gen) {
  const { layer, randomInt, shaftBottom, farFromStart, isAirOverFloor } = gen;
  for (let attempt = 0; attempt < CRATE_TRIES && crates.length < CRATES + Math.floor(layer / 2); attempt++) {
    const x = randomInt(2, MAP_WIDTH - 3),
      y = randomInt(shaftBottom, MAP_HEIGHT - 3);
    if (
      !isAirOverFloor(x, y) ||
      !farFromStart(x, y, CRATE_MIN_START_DISTANCE) ||
      tileAt(x, y + 1) === PRESSURE_PLATE ||
      isWater(x, y)
    )
      continue;
    if (crates.some(crate => Math.abs(crate.x / TILE_SIZE - x) < CRATE_SPACING)) continue;
    crates.push({ x: x * TILE_SIZE + 2, y: (y + 1) * TILE_SIZE - 11.001, w: 12, h: 11 });
  }
}
// Breakable pots, one more per layer, kept apart.
const POTS = 6;
const POT_TRIES = 900;
const POT_MIN_START_DISTANCE = 5;
const POT_SPACING_X = 3;
const POT_SPACING_Y = 2;
function placePots(gen) {
  const { layer, randomInt, shaftBottom, farFromStart, isAirOverFloor } = gen;
  for (let attempt = 0; attempt < POT_TRIES && pots.length < POTS + layer; attempt++) {
    const x = randomInt(2, MAP_WIDTH - 3),
      y = randomInt(shaftBottom, MAP_HEIGHT - 3);
    if (!isAirOverFloor(x, y) || !farFromStart(x, y, POT_MIN_START_DISTANCE) || isWater(x, y)) continue;
    if (
      pots.some(
        pot =>
          Math.abs(pot.x / TILE_SIZE - x) < POT_SPACING_X && Math.abs(pot.y / TILE_SIZE - y) < POT_SPACING_Y
      )
    )
      continue;
    pots.push({ x: x * TILE_SIZE + 3, y: (y + 1) * TILE_SIZE - 10.001, w: 10, h: 10 });
  }
}
// One or two collectible notes, photographs or relics, and sometimes a recipe note; both lie on the
// floor away from the start.
const SECOND_LORE_CHANCE = 0.55;
const NOTE_TRIES = 600;
const LORE_MIN_START_DISTANCE = 7;
function placeLore(gen) {
  const { random, shaftBottom, farFromStart, isAirOverFloor } = gen;
  const loreCount = 1 + (random() < SECOND_LORE_CHANCE ? 1 : 0);
  for (let n = 0; n < loreCount; n++) {
    const item = chooseLore();
    if (!item) break;
    placeAtRandomTiles(
      gen,
      { count: 1, attempts: NOTE_TRIES, columns: [2, MAP_WIDTH - 3], rows: [shaftBottom, MAP_HEIGHT - 3] },
      (x, y) => {
        if (!isAirOverFloor(x, y) || !farFromStart(x, y, LORE_MIN_START_DISTANCE) || isWater(x, y))
          return false;
        addPickup('lore', x * TILE_SIZE + 4, (y + 1) * TILE_SIZE - 6.001, {
          cat: item.cat,
          lid: item.id,
          value: 0,
          t: 99,
        });
        return true;
      }
    );
  }
}
// Stalactites, roots, mushrooms, sprouts, bones and crystals on free cave surfaces. Every check
// compares the same per-tile roll, so a later kind only gets the part of its chance that the earlier
// ones on the same tile left over. Crystals grow only below CRYSTAL_TOP of the map.
const CAVE_DECO_CHANCE = { stal: 0.1, roots: 0.16, mush: 0.03, sprout: 0.09, bones: 0.105, crystal: 0.125 };
const CRYSTAL_TOP = 0.45;
function decorateCaveSurfaces(gen) {
  const { layer } = gen;
  for (let y = 2; y < MAP_HEIGHT - 1; y++)
    for (let x = 1; x < MAP_WIDTH - 1; x++) {
      const i = tileIndex(x, y);
      if (grid[i] !== AIR || protectedTiles[i]) continue;
      const tile = tileAt(x, y - 1),
        below = tileAt(x, y + 1);
      const hashed = hash(x + layer * 131, y);
      const chance = (hashed % 1000) / 1000;
      if ((tile === STONE || tile === GRANITE) && !isSolid(x, y + 1) && chance < CAVE_DECO_CHANCE.stal)
        decos.push({ tx: x, ty: y, k: 'stal', sx: 0, sy: -1, v: (hashed >> 12) & 3 });
      else if (tile === DIRT && chance < CAVE_DECO_CHANCE.roots)
        decos.push({ tx: x, ty: y, k: 'roots', sx: 0, sy: -1, v: (hashed >> 12) & 3 });
      else if ((below === DIRT || below === STONE) && chance < CAVE_DECO_CHANCE.mush)
        decos.push({ tx: x, ty: y, k: 'mush', sx: 0, sy: 1, v: (hashed >> 12) & 3 });
      else if (below === DIRT && chance < CAVE_DECO_CHANCE.sprout)
        decos.push({ tx: x, ty: y, k: 'sprout', sx: 0, sy: 1, v: (hashed >> 12) & 3 });
      else if (IS_SOLID[below] && chance < CAVE_DECO_CHANCE.bones)
        decos.push({ tx: x, ty: y, k: 'bones', sx: 0, sy: 1, v: (hashed >> 12) & 3 });
      else if (
        y > MAP_HEIGHT * CRYSTAL_TOP &&
        (IS_SOLID[below] || IS_SOLID[tile]) &&
        chance < CAVE_DECO_CHANCE.crystal
      )
        decos.push({ tx: x, ty: y, k: 'crys', sx: 0, sy: IS_SOLID[below] ? 1 : -1, v: (hashed >> 12) & 3 });
    }
}
// Hanging vines in moss caves, large and small mushrooms in mushroom caves (sharing one roll per
// tile, like the cave decorations).
const MOSS_VINE_CHANCE = 0.2;
const BIG_MUSHROOM_CHANCE = 0.06;
const SMALL_MUSHROOM_CHANCE = 0.16;
function decorateBiomePlants(gen) {
  const { layer, shaftBottom } = gen;
  if (biome === 'moss' || biome === 'shroom')
    for (let y = shaftBottom; y < MAP_HEIGHT - 1; y++)
      for (let x = 1; x < MAP_WIDTH - 1; x++) {
        const i = tileIndex(x, y);
        if (grid[i] !== AIR || protectedTiles[i]) continue;
        const hashed = hash(x * 7 + layer, y * 3),
          chance = (hashed % 1000) / 1000;
        if (biome === 'moss' && isSolid(x, y - 1) && !isSolid(x, y + 1) && chance < MOSS_VINE_CHANCE)
          decos.push({ tx: x, ty: y, k: 'vine', sx: 0, sy: -1, v: 1 + ((hashed >>> 9) % 3) });
        if (
          biome === 'shroom' &&
          isSolid(x, y + 1) &&
          !isSolid(x, y - 1) &&
          !isSolid(x, y - 2) &&
          chance < BIG_MUSHROOM_CHANCE
        )
          decos.push({ tx: x, ty: y, k: 'bigmush', sx: 0, sy: 1, v: (hashed >>> 9) % 3 });
        else if (biome === 'shroom' && isSolid(x, y + 1) && chance < SMALL_MUSHROOM_CHANCE)
          decos.push({ tx: x, ty: y, k: 'mush', sx: 0, sy: 1, v: (hashed >>> 9) & 3 });
      }
}
// Ferns, grass, glowing flowers, glow-worms, hanging vines and wall moss.
// At most this many floating light motes on a layer.
const MAX_MOTES = 16;
// How much of the floor (and, less, the ceiling) is covered with moss in each biome.
const MOSS_COVER = { moss: 0.75, normal: 0.32, shroom: 0.14 };

// Extra life below the shaft: ferns, grass, glowing flowers, glow-worms, hanging vines, wall moss and
// moss carpets. Plants are picked by a hash of the tile, so they stay put for the layer.
function addExtraLife(gen) {
  const { layer, shaftBottom } = gen;
  const taken = new Set(decos.map(deco => deco.tx + ',' + deco.ty));
  motes = [];
  for (let y = shaftBottom; y < MAP_HEIGHT - 1; y++)
    for (let x = 1; x < MAP_WIDTH - 1; x++) {
      const i = tileIndex(x, y);
      if (grid[i] !== AIR || protectedTiles[i] || taken.has(x + ',' + y) || isWater(x, y)) continue;
      const plant = chooseCavePlant(x, y, layer);
      addMossCover(x, y, layer);
      if (!plant) continue;
      decos.push(plant);
      taken.add(x + ',' + y);
      if ((plant.k === 'glowflower' || plant.k === 'fern') && motes.length < MAX_MOTES && gen.random() < 0.3)
        addMote(gen, x, y);
    }
}
// The plant growing on this air tile: on the floor below, from the ceiling above, or on a wall
// beside it; null if nothing grows here. As with the cave decorations, the checks share one roll.
// Glowing plants grow only below DEEP_PLANT_TOP of the map; moss caves are the most overgrown.
const DEEP_PLANT_TOP = 0.4;
const FERN_CHANCE = 0.055;
const GRASS_CHANCE = 0.12;
const GLOWFLOWER_CHANCE = 0.145;
const MOSS_GRASS_CHANCE = 0.2;
const GLOWWORM_CHANCE = 0.05;
const VINE_CHANCE = { moss: 0.32, lush: 0.24, other: 0.07 };
const WALL_MOSS_CHANCE = { moss: 0.32, lush: 0.13 };
function chooseCavePlant(x, y, layer) {
  const above = tileAt(x, y - 1),
    below = tileAt(x, y + 1),
    tileHash = hash(x * 13 + layer * 7, y * 29) >>> 0,
    chance = (tileHash % 1000) / 1000,
    deep = y > MAP_HEIGHT * DEEP_PLANT_TOP,
    lush = biome === 'moss' || biome === 'normal';
  let kind = null,
    supportX = 0,
    supportY = 0,
    variant = (tileHash >>> 10) & 7;
  if (IS_SOLID[below] && below !== SAND) {
    if (lush && (below === DIRT || below === STONE) && chance < FERN_CHANCE) kind = 'fern';
    else if (lush && chance < GRASS_CHANCE && (below === DIRT || below === STONE)) kind = 'grass';
    else if (deep && biome !== 'hot' && chance < GLOWFLOWER_CHANCE) kind = 'glowflower';
    else if (biome === 'moss' && chance < MOSS_GRASS_CHANCE) kind = 'grass';
    supportY = 1;
  } else if (IS_SOLID[above] && !isSolid(x, y + 1)) {
    if (deep && biome !== 'hot' && chance < GLOWWORM_CHANCE) kind = 'glowworm';
    else if (
      biome !== 'hot' &&
      biome !== 'cold' &&
      chance < (biome === 'moss' ? VINE_CHANCE.moss : lush ? VINE_CHANCE.lush : VINE_CHANCE.other) &&
      !isSolid(x, y + 2)
    ) {
      kind = 'hangvine';
      // shorter vines where the floor is close
      variant = 1 + ((tileHash >>> 12) % (isSolid(x, y + 3) ? 2 : 4));
    }
    supportY = -1;
  } else if (
    (isSolid(x - 1, y) || isSolid(x + 1, y)) &&
    lush &&
    chance < (biome === 'moss' ? WALL_MOSS_CHANCE.moss : WALL_MOSS_CHANCE.lush)
  ) {
    kind = 'wallmoss';
    supportX = isSolid(x - 1, y) ? -1 : 1;
  }
  return kind ? { tx: x, ty: y, k: kind, sx: supportX, sy: supportY, v: variant } : null;
}
// A moss carpet on the floor and moss hanging from the ceiling, as thick as the biome allows.
function addMossCover(x, y, layer) {
  const cover = MOSS_COVER[biome] || 0;
  if (!cover) return;
  const above = tileAt(x, y - 1),
    below = tileAt(x, y + 1),
    chance = ((hash(x * 5 + layer, y * 11) >>> 0) % 1000) / 1000;
  if (IS_SOLID[below] && below !== SAND && chance < cover)
    decos.push({ tx: x, ty: y, k: 'mosscarpet', sx: 0, sy: 1, v: ((chance * 997) | 0) & 7 });
  if (IS_SOLID[above] && above !== SAND && chance > 1 - cover * 0.6)
    decos.push({ tx: x, ty: y, k: 'mossceil', sx: 0, sy: -1, v: ((chance * 991) | 0) & 7 });
}
// A slowly drifting light mote over a glowing flower or a fern.
function addMote({ random }, x, y) {
  motes.push({
    x: x * TILE_SIZE + 8,
    y: y * TILE_SIZE + 2,
    r: 6 + random() * 10,
    s: 0.01 + random() * 0.02,
    p: random() * 7,
  });
}
// Old wooden support beams under flat ceilings BEAM_MIN_HEIGHT to BEAM_MAX_HEIGHT tiles high, kept apart.
const BEAMS = 3;
const BEAM_TRIES = 2500;
const BEAM_MIN_HEIGHT = 2;
const BEAM_MAX_HEIGHT = 4;
const BEAM_SPACING_X = 5;
const BEAM_SPACING_Y = 3;
function placeSupportBeams(gen) {
  const { layer, shaftBottom } = gen;
  const ceilH = (x, y) => {
    for (let h = 1; h <= BEAM_MAX_HEIGHT; h++) {
      if (isSolid(x, y - h)) return h;
      if (protectedTiles[tileIndex(x, y - h)]) return 0;
    }
    return 0;
  };
  placeAtRandomTiles(
    gen,
    {
      count: BEAMS + (layer % 3),
      attempts: BEAM_TRIES,
      columns: [2, MAP_WIDTH - 5],
      rows: [shaftBottom, MAP_HEIGHT - 3],
    },
    (x, y) => {
      if (
        ![0, 1, 2].every(
          dx =>
            grid[tileIndex(x + dx, y)] === AIR &&
            !protectedTiles[tileIndex(x + dx, y)] &&
            isSolid(x + dx, y + 1)
        )
      )
        return false;
      const leftHeight = ceilH(x, y),
        rightHeight = ceilH(x + 2, y),
        middleHeight = ceilH(x + 1, y);
      if (
        leftHeight < BEAM_MIN_HEIGHT ||
        leftHeight !== rightHeight ||
        middleHeight < leftHeight ||
        leftHeight > BEAM_MAX_HEIGHT
      )
        return false;
      if (
        decos.some(
          deco =>
            deco.k === 'beam' &&
            Math.abs(deco.tx - x) < BEAM_SPACING_X &&
            Math.abs(deco.ty - y) < BEAM_SPACING_Y
        )
      )
        return false;
      decos.push({ tx: x, ty: y, k: 'beam', sx: 0, sy: 1, v: leftHeight });
      return true;
    }
  );
}
// Things left behind by earlier expeditions: picks, bedrolls, lamps, flags and marks.
function placeRemnants(gen) {
  const { randomInt, shaftBottom, isAirOverFloor } = gen;
  const REM = ['oldpick', 'bedroll', 'tripod', 'oldlamp', 'flag', 'mark', 'mark'];
  let placed = 0;
  for (let attempt = 0; attempt < 800 && placed < 4 + randomInt(0, 3); attempt++) {
    const x = randomInt(2, MAP_WIDTH - 3),
      y = randomInt(shaftBottom, MAP_HEIGHT - 3),
      kind = REM[randomInt(0, REM.length - 1)];
    if (kind === 'mark') {
      if (
        grid[tileIndex(x, y)] === AIR &&
        !protectedTiles[tileIndex(x, y)] &&
        isSolid(x, y + 1) === false &&
        !decos.some(deco => deco.tx === x && deco.ty === y)
      ) {
        decos.push({ tx: x, ty: y, k: kind, sx: 0, sy: 0, v: randomInt(0, 4) });
        placed++;
      }
      continue;
    }
    if (!isAirOverFloor(x, y) || isWater(x, y) || decos.some(deco => deco.tx === x && deco.ty === y))
      continue;
    decos.push({ tx: x, ty: y, k: kind, sx: 0, sy: 1, v: randomInt(0, 1) });
    placed++;
  }
}
// Initials and messages scratched into the walls by earlier expeditions (mostly the same kind), and
// sometimes much older paintings on the ceilings. Like the gnats, the wanted counts are drawn again
// on every try.
const WALL_MARKS = 3;
const EXTRA_WALL_MARKS = 4;
const WALL_MARK_TRIES = 900;
const COMMON_MARK_CHANCE = 0.7;
const COMMON_MARK = 2;
const CAVE_PAINTING_CHANCE = 0.45;
const EXTRA_CAVE_PAINTINGS = 2;
function placeWallMarkings(gen) {
  const { random, randomInt, shaftBottom } = gen;
  if (!inVoid) {
    let placed = 0;
    for (
      let attempt = 0;
      attempt < WALL_MARK_TRIES && placed < WALL_MARKS + randomInt(0, EXTRA_WALL_MARKS);
      attempt++
    ) {
      const x = randomInt(2, MAP_WIDTH - 3),
        y = randomInt(shaftBottom, MAP_HEIGHT - 3);
      if (
        grid[tileIndex(x, y)] !== AIR ||
        protectedTiles[tileIndex(x, y)] ||
        isWater(x, y) ||
        !(isSolid(x - 1, y) || isSolid(x + 1, y)) ||
        decos.some(deco => deco.tx === x && deco.ty === y)
      )
        continue;
      decos.push({
        tx: x,
        ty: y,
        k: 'mark',
        sx: 0,
        sy: 0,
        v: random() < COMMON_MARK_CHANCE ? COMMON_MARK : randomInt(0, 4),
      });
      placed++;
    }
    if (random() < CAVE_PAINTING_CHANCE) {
      let placed = 0;
      for (
        let attempt = 0;
        attempt < WALL_MARK_TRIES && placed < 1 + randomInt(0, EXTRA_CAVE_PAINTINGS);
        attempt++
      ) {
        const x = randomInt(2, MAP_WIDTH - 3),
          y = randomInt(shaftBottom + 2, MAP_HEIGHT - 3);
        if (
          grid[tileIndex(x, y)] !== AIR ||
          protectedTiles[tileIndex(x, y)] ||
          isWater(x, y) ||
          !isSolid(x, y - 1) ||
          isSolid(x, y + 1) ||
          decos.some(deco => deco.tx === x && deco.ty === y)
        )
          continue;
        decos.push({ tx: x, ty: y, k: 'cavepaint', sx: 0, sy: 0, v: randomInt(0, 5) });
        placed++;
      }
    }
  }
  gnats = [];
}
// Swarms of gnats: GNAT_SWARMS plus up to EXTRA_GNAT_SWARMS. The wanted count is drawn again on
// every try, which keeps the random numbers (and so the layers) as they always were.
const GNAT_SWARMS = 3;
const EXTRA_GNAT_SWARMS = 2;
const GNAT_TRIES = 400;
function placeGnats(gen) {
  const { random, randomInt, shaftBottom, isAirOverFloor } = gen;
  for (
    let attempt = 0;
    attempt < GNAT_TRIES && gnats.length < GNAT_SWARMS + randomInt(0, EXTRA_GNAT_SWARMS);
    attempt++
  ) {
    const x = randomInt(2, MAP_WIDTH - 3),
      y = randomInt(shaftBottom, MAP_HEIGHT - 3);
    if (!isAirOverFloor(x, y) || grid[tileIndex(x, y - 1)] !== AIR) continue;
    gnats.push({
      x: x * TILE_SIZE + 8,
      y: y * TILE_SIZE + 4,
      d: Array.from({ length: 5 + randomInt(0, 4) }, () => ({
        a: random() * 7,
        r: 2 + random() * 5,
        s: 0.08 + random() * 0.12,
      })),
    });
  }
}
// Torches on walls.
function placeWallTorches(gen) {
  const { layer, shaftBottom } = gen;
  placeAtRandomTiles(
    gen,
    {
      count: 3 + (layer >> 1),
      attempts: 400,
      columns: [2, MAP_WIDTH - 3],
      rows: [shaftBottom, MAP_HEIGHT - 3],
    },
    (x, y) => {
      if (grid[tileIndex(x, y)] !== AIR || protectedTiles[tileIndex(x, y)]) return false;
      const wallSide = isSolid(x - 1, y) ? -1 : isSolid(x + 1, y) ? 1 : 0;
      if (!wallSide || !isSolid(x, y + 2)) return false;
      decos.push({ tx: x, ty: y, k: 'torch', sx: wallSide, sy: 0 });
      return true;
    }
  );
}
// Abandoned camps below the surface: one or two campfires that still work as a workbench, far apart,
// clearing the small plants around them.
const SECOND_CAMP_CHANCE = 0.45;
const CAMP_TRIES = 4000;
const CAMP_MIN_START_DISTANCE = 6;
const CAMP_SPACING_X = 14;
const CAMP_SPACING_Y = 10;
function placeAbandonedCamps(gen) {
  const { layer, random, shaftBottom, farFromStart, isAirOverFloor } = gen;
  if (layer > 1) {
    const campCount = 1 + (random() < SECOND_CAMP_CHANCE ? 1 : 0);
    placeAtRandomTiles(
      gen,
      {
        count: campCount,
        attempts: CAMP_TRIES,
        columns: [4, MAP_WIDTH - 5],
        rows: [shaftBottom + 2, MAP_HEIGHT - 3],
      },
      (x, y) => {
        if (
          ![-1, 0, 1].every(dx => isAirOverFloor(x + dx, y)) ||
          grid[tileIndex(x, y - 1)] !== AIR ||
          !farFromStart(x, y, CAMP_MIN_START_DISTANCE) ||
          isWater(x, y)
        )
          return false;
        if (
          decos.some(
            deco =>
              deco.tx === x && deco.ty === y && !['grass', 'mosscarpet', 'fern', 'sprout'].includes(deco.k)
          )
        )
          return false;
        decos = decos.filter(
          deco =>
            !(
              Math.abs(deco.tx - x) <= 1 &&
              deco.ty === y &&
              ['grass', 'mosscarpet', 'fern', 'sprout', 'mush'].includes(deco.k)
            )
        );
        if (
          decos.some(
            deco =>
              deco.k === 'campfire' &&
              Math.abs(deco.tx - x) < CAMP_SPACING_X &&
              Math.abs(deco.ty - y) < CAMP_SPACING_Y
          )
        )
          return false;
        decos.push({ tx: x, ty: y, k: 'campfire', sx: 0, sy: 1 });
        if (isAirOverFloor(x + 2, y)) decos.push({ tx: x + 2, ty: y, k: 'bedroll', sx: 0, sy: 1, v: 0 });
        return true;
      }
    );
  }
}
// Sometimes a note that teaches a recipe the player does not know yet.
const RECIPE_NOTE_CHANCE = 0.6;
const RECIPE_NOTE_MIN_START_DISTANCE = 9;
function placeRecipeNote(gen) {
  const { random, randomInt, shaftBottom, farFromStart, isAirOverFloor } = gen;
  const locked = lockedRecipes();
  if (locked.length && random() < RECIPE_NOTE_CHANCE)
    placeAtRandomTiles(
      gen,
      { count: 1, attempts: NOTE_TRIES, columns: [2, MAP_WIDTH - 3], rows: [shaftBottom, MAP_HEIGHT - 3] },
      (x, y) => {
        if (!isAirOverFloor(x, y) || !farFromStart(x, y, RECIPE_NOTE_MIN_START_DISTANCE) || isWater(x, y))
          return false;
        addPickup('recipe', x * TILE_SIZE + 4, (y + 1) * TILE_SIZE - 6.001, {
          rid: locked[randomInt(0, locked.length - 1)].id,
          value: 0,
          t: 99,
        });
        return true;
      }
    );
}
// Late-layer content (deep.js) and the creatures of an era (beasts.js).
function spawnDeepAndEraContent(gen) {
  const { layer } = gen;
  spawnDeep(layer, gen);
  spawnEraFoes(layer, gen);
}
// A few old ropes hang at drops of OLD_ROPE_MIN_DROP to OLD_ROPE_MAX_DROP tiles beside a ledge, kept
// apart. One with wall along most of its length (LADDER_WALL_SHARE) is often a ladder instead.
const OLD_ROPES = 3;
const EXTRA_OLD_ROPES = 2;
const OLD_ROPE_TRIES = 3000;
const OLD_ROPE_MIN_DROP = 5;
const OLD_ROPE_MAX_DROP = 12;
const OLD_ROPE_SPACING_X = 7;
const OLD_ROPE_SPACING_Y = 10;
const LADDER_WALL_SHARE = 0.7;
const LADDER_CHANCE = 0.75;
// Old ropes and ladders at natural drops, the exit door, sand that must not hang in the air, and
// waking the liquids. Returns the start position for buildLevel().
function finishLevel(gen) {
  const { layer, random, randomInt, shaftX, groundLevel, shaftBottom, exitX, exitY } = gen;
  // ---- old ropes and ladders left by earlier expeditions at natural drops
  const natRopes = [];
  ropes = [];
  // like the gnats, the wanted count is drawn again on every try
  for (
    let attempt = 0;
    attempt < OLD_ROPE_TRIES && natRopes.length < OLD_ROPES + randomInt(0, EXTRA_OLD_ROPES);
    attempt++
  ) {
    const x = randomInt(3, MAP_WIDTH - 4),
      y = randomInt(shaftBottom + 1, MAP_HEIGHT - 8);
    if (grid[tileIndex(x, y)] !== AIR || protectedTiles[tileIndex(x, y)] || isWater(x, y)) continue;
    const side =
      isSolid(x - 1, y + 1) && !isSolid(x - 1, y) ? -1 : isSolid(x + 1, y + 1) && !isSolid(x + 1, y) ? 1 : 0;
    if (!side) continue; // a ledge to stand on beside the drop
    let len = 0;
    while (len <= OLD_ROPE_MAX_DROP && !isSolid(x, y + len) && !isWater(x, y + len)) len++;
    if (len < OLD_ROPE_MIN_DROP || len > OLD_ROPE_MAX_DROP || !isSolid(x, y + len)) continue;
    if (
      natRopes.some(
        rope => Math.abs(rope.tx - x) < OLD_ROPE_SPACING_X && Math.abs(rope.top - y) < OLD_ROPE_SPACING_Y
      )
    )
      continue;
    let wall = 0;
    for (let k = 1; k < len; k++) if (isSolid(x - side, y + k) || isSolid(x + side, y + k)) wall++;
    const isLadder = wall >= len * LADDER_WALL_SHARE && random() < LADDER_CHANCE;
    natRopes.push({ tx: x, top: y, len, cur: len, head: y * TILE_SIZE, nat: !isLadder, lad: isLadder, side });
  }
  door = { x: exitX * TILE_SIZE, y: (exitY + 1) * TILE_SIZE - 24, w: 16, h: 24 };
  if (layer === 1) {
    let len = 0;
    while (len < shaftBottom && !isSolid(shaftX, groundLevel - 1 + len)) len++;
    if (len > 2)
      natRopes.push({
        tx: shaftX,
        top: groundLevel - 1,
        len,
        cur: len,
        head: (groundLevel - 1) * TILE_SIZE,
        lad: true,
      });
  }
  pendingRopes = natRopes;
  for (let y = 1; y < MAP_HEIGHT - 1; y++)
    for (let x = 1; x < MAP_WIDTH - 1; x++) {
      const i = tileIndex(x, y);
      if (grid[i] === SAND) {
        const tile = grid[tileIndex(x, y + 1)];
        if (tile === AIR || IS_LIQUID[tile]) grid[i] = DIRT;
      }
    }
  waterAwake = true;
  sandAwake = true;
  clearFriendsArea();
  return { sx: shaftX, sy: shaftBottom };
}
const CHAPTERS = {
  en: [
    'To the Depths',
    'The Whispering Dark',
    'Halls of the Forgotten',
    'Where the Radios Fell Silent',
    'The Merchant’s Road',
    'Bones and Embers',
    'The Sleeping Pharaoh',
    'Beneath the Beneath',
    'The Last Lantern',
    'No Bottom, Only Deeper',
  ],
  fi: [
    'Syvyyksiin',
    'Kuiskaava pimeys',
    'Unohdettujen salit',
    'Missä radiot vaikenivat',
    'Kauppiaan tie',
    'Luita ja hiillosta',
    'Nukkuva farao',
    'Pohjan alla',
    'Viimeinen lyhty',
    'Ei pohjaa, vain syvemmälle',
  ],
};
function chapterName(layer) {
  const names = CHAPTERS[LANG] || CHAPTERS.en;
  return (
    names[(layer - 1) % names.length] +
    (layer > names.length
      ? ' ' + 'II III IV V'.split(' ')[Math.min(3, Math.floor((layer - 1) / names.length) - 1)]
      : '')
  );
}
// Every creature starts at rest and unhurt; the fields each kind adds come in `fields`.
function newFoe(type, x, y, width, height, fields) {
  return { type, x, y, w: width, h: height, vx: 0, vy: 0, hurt: 0, dead: false, ...fields };
}
function mkSnake(x, y) {
  return newFoe('snake', x, y, 14, 7, {
    face: Math.random() < 0.5 ? -1 : 1,
    hp: 2,
    st: 'slither',
    t: 0,
    cd: 0,
    anim: Math.random() * 99,
    turn: 120,
  });
}
function mkMummy(x, y) {
  return newFoe('mummy', x, y, 10, 16, {
    face: Math.random() < 0.5 ? -1 : 1,
    hp: 4,
    st: 'patrol',
    cd: 0,
    lost: 0,
    anim: Math.random() * 99,
    pause: 0,
    groan: 0,
  });
}
function mkSpider(x, y, startState) {
  return newFoe('spider', x, y, 12, 9, {
    st: startState,
    hp: 2,
    cd: 60 + Math.random() * 120,
    hop: 30,
    anim: Math.random() * 99,
    face: 1,
    charge: 0,
  });
}
function chooseRelic(randomSource) {
  const random = randomSource || Math.random;
  const unfound = RELICS.filter(relic => !store.relics[relic.id]);
  const pool = unfound.length && random() < 0.8 ? unfound : RELICS;
  return pool[Math.floor(random() * pool.length)];
}
let placedLore = new Set();
function chooseLore() {
  const pool = [];
  PAPERS.forEach((paper, i) => {
    const key = 'p' + i;
    if (!store.lore[key] && !placedLore.has(key) && (paper.minLv || 0) <= level)
      pool.push({ cat: 'paper', id: i, k: key });
  });
  PHOTOS.forEach((photo, i) => {
    const key = 'f' + i;
    if (!store.lore[key] && !placedLore.has(key) && (photo.minLv || 0) <= level)
      pool.push({ cat: 'photo', id: i, k: key });
  });
  if (!pool.length) return null;
  const item = pickRandom(pool);
  placedLore.add(item.k);
  return item;
}
function buildLevel() {
  resetAtmosphere();
  const { sx: startX } = genLevel(level);
  domain = null;
  bottom = null;
  {
    const domainKind = pickDomain(level);
    if (domainKind) buildDomain(domainKind);
    else if (level === LAST_LAYER && !inVoid) buildBottom();
  }
  clearMovingThings();
  fishSpots = {};
  ropes = pendingRopes.slice();
  levelKills = 0;
  // drop in from above
  player.x = startX * TILE_SIZE + TILE_SIZE - player.w / 2;
  player.y = (level === 1 ? 1 : 0) * TILE_SIZE + 2;
  player.vx = 0;
  player.vy = 0.5;
  player.peak = player.y;
  player.climb = null;
  player.inv = 30;
  player.breath = player.maxBreath;
  player.safeFall = true;
  player.line = null;
  cam.x = player.x - viewWidth / 2;
  cam.y = player.y - viewHeight / 2;
  clampCam();
  if (shop) shop.stock = makeStock();
  levelTime = 0;
  nextAmbient = frame + 400;
  showToast(
    chapterName(level),
    level === 1
      ? skyLabel()
      : t('lvl', level, t('b_' + biome), !!shop, !!junk) + (era ? ' · ' + t('era_' + era) : ''),
    t('chapterN', level)
  );
  pickLevelMusic();
  if (state === 'play' || state === 'trans') Music.play(levelTrack());
  if (domain) domainArrive();
  else if (bottom)
    showToast(
      inLanguage('The bottom of the world', 'Maailman pohja'),
      inLanguage('There is no door here.', 'Täällä ei ole ovea.'),
      inLanguage('Layer ', 'Kerros ') + level
    );
}
function newGame() {
  ensureAudio();
  closePanel(true);
  rollSky();
  level = 1;
  gemsTotal = 0;
  relicsRun = 0;
  runFinds = 0;
  runKills = {
    spider: 0,
    wolf: 0,
    mummy: 0,
    snake: 0,
    frog: 0,
    dragon: 0,
    bat: 0,
    mimic: 0,
    worm: 0,
    wisp: 0,
    ant: 0,
    scorpion: 0,
    raptor: 0,
    rex: 0,
    knight: 0,
    mammoth: 0,
  };
  placedLore = new Set();
  store.runs = (store.runs || 0) + 1;
  save();
  inDebug = false;
  debugOptions = null;
  inTent = false;
  tentSnap = null;
  player = newPlayer();
  state = 'play';
  buildLevel();
  for (const elementId of [
    'menu',
    'over',
    'pause',
    'modal',
    'shop',
    'howto',
    'settings',
    'credits',
    'license',
  ])
    $(elementId).hidden = true;
  releaseAll();
  renderHotbar();
  Music.hero(levelTrack());
  if (level === 1) startAtTent();
  startTutorial();
}
