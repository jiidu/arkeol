/*
  Arkeol v0.3.5 · Copyright (C) 2026 JP Hakoluoto
  Free software under the GNU GPL v3 or later, with an attribution term (see LICENSE and NOTICE).
*/
'use strict';
/* =========================================================== constants */
// TILE_SIZE is in world pixels; MAP_WIDTH and MAP_HEIGHT are in tiles.
const TILE_SIZE = 16,
  MAP_WIDTH = 58,
  MAP_HEIGHT = 54;
// Tile ids. They are stored in the level grid, so an existing id must never change.
const AIR = 0,
  DIRT = 1,
  STONE = 2,
  BEDROCK = 3,
  GOLD = 4,
  DIAMOND = 5,
  PRESSURE_PLATE = 6,
  TRAP_LEFT = 7,
  TRAP_RIGHT = 8,
  WATER = 9,
  BRICK = 10,
  GLYPH = 11,
  SHOP_WALL = 12,
  GRANITE = 13,
  LAVA = 14,
  ICE = 15,
  SAND = 16,
  VAULT = 17,
  VAULT_DOOR = 18,
  PLANK = 19;
// hp: digging damage needed to break the tile (Infinity = unbreakable).
// solid and liquid are 0/1 flags, kept as numbers because the rest of the code reads them that way.
const TILE_PROPERTIES = {
  [AIR]: { hp: 0, solid: 0, liquid: 0 },
  [DIRT]: { hp: 2, solid: 1, liquid: 0 },
  [STONE]: { hp: 4, solid: 1, liquid: 0 },
  [BEDROCK]: { hp: Infinity, solid: 1, liquid: 0 },
  [GOLD]: { hp: 5, solid: 1, liquid: 0 },
  [DIAMOND]: { hp: 7, solid: 1, liquid: 0 },
  [PRESSURE_PLATE]: { hp: 4, solid: 1, liquid: 0 },
  [TRAP_LEFT]: { hp: 6, solid: 1, liquid: 0 },
  [TRAP_RIGHT]: { hp: 6, solid: 1, liquid: 0 },
  [WATER]: { hp: 0, solid: 0, liquid: 1 },
  [BRICK]: { hp: 9, solid: 1, liquid: 0 },
  [GLYPH]: { hp: 9, solid: 1, liquid: 0 },
  [SHOP_WALL]: { hp: Infinity, solid: 1, liquid: 0 },
  [GRANITE]: { hp: 7, solid: 1, liquid: 0 },
  [LAVA]: { hp: 0, solid: 0, liquid: 1 },
  [ICE]: { hp: 3, solid: 1, liquid: 0 },
  [SAND]: { hp: 1, solid: 1, liquid: 0 },
  [VAULT]: { hp: Infinity, solid: 1, liquid: 0 },
  [VAULT_DOOR]: { hp: Infinity, solid: 1, liquid: 0 },
  [PLANK]: { hp: 2, solid: 1, liquid: 0 },
};

// Flat arrays indexed by tile id: these are read for every tile in the hot loops.
function tileTable(property) {
  const tileCount = Object.keys(TILE_PROPERTIES).length;
  const table = [];
  for (let tileId = 0; tileId < tileCount; tileId++) table.push(TILE_PROPERTIES[tileId][property]);
  return table;
}
const TILE_HP = tileTable('hp');
const IS_SOLID = tileTable('solid');
const IS_LIQUID = tileTable('liquid');

/* =========================================================== canvas and view */
// Higher device pixel ratios cost a lot of fill rate without a visible gain for pixel art.
const MAX_PIXEL_RATIO = 3;
// The lighting layer is drawn at a quarter of the screen resolution and scaled up, which softens it.
const LIGHT_CANVAS_DOWNSCALE = 4;
// The zoom is chosen so that about this many tiles fit across the shorter side of the screen.
const TILES_ACROSS_SHORT_SIDE = 14;
const MIN_PIXEL_SCALE = 2;

const $ = id => document.getElementById(id);
const gameCanvas = $('game');
let ctx = gameCanvas.getContext('2d');
const lightCanvas = document.createElement('canvas'),
  lightCtx = lightCanvas.getContext('2d');
// pixelScale: screen pixels per world pixel. viewWidth/viewHeight: visible area in world pixels.
let pixelScale = 3,
  viewWidth = 320,
  viewHeight = 200,
  pixelRatio = 1,
  lastCameraOffsetX = 0,
  lastCameraOffsetY = 0;
const isCoarsePointer = matchMedia('(pointer:coarse)').matches;
function resize() {
  pixelRatio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
  const cssWidth = innerWidth,
    cssHeight = innerHeight;
  gameCanvas.width = Math.round(cssWidth * pixelRatio);
  gameCanvas.height = Math.round(cssHeight * pixelRatio);
  gameCanvas.style.width = cssWidth + 'px';
  gameCanvas.style.height = cssHeight + 'px';
  lightCanvas.width = Math.ceil(gameCanvas.width / LIGHT_CANVAS_DOWNSCALE);
  lightCanvas.height = Math.ceil(gameCanvas.height / LIGHT_CANVAS_DOWNSCALE);
  const shortSide = Math.min(gameCanvas.width, gameCanvas.height);
  pixelScale = Math.max(MIN_PIXEL_SCALE, Math.round(shortSide / (TILE_SIZE * TILES_ACROSS_SHORT_SIDE)));
  viewWidth = gameCanvas.width / pixelScale;
  viewHeight = gameCanvas.height / pixelScale;
}
addEventListener('resize', resize);
resize();

/* =========================================================== utils */
// Small seeded random number generator (Mulberry32 by Tommy Ettinger). The constants come from the
// published algorithm. Returns a function that gives numbers in [0, 1).
function mulberry32(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let mixed = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}
// Deterministic hash of two integers to an unsigned 32-bit integer. The multipliers are large primes
// that spread neighbouring coordinates far apart.
const hash = (x, y) => {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
};
const clamp = (value, min, max) => (value < min ? min : value > max ? max : value);
const rand = (min, max) => min + Math.random() * (max - min);
// A whole number from min to max, both included.
const randInt = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
const pickRandom = list => list[Math.floor(Math.random() * list.length)];
// The first [choice, share] entry whose share the roll (0 to 1) is below, else `otherwise`. The shares
// grow along the list, so each choice gets the part of the range between its share and the one before.
function pickByShare(entries, roll, otherwise) {
  const entry = entries.find(([, below]) => roll < below);
  return entry ? entry[0] : otherwise;
}
const formatMoney = amount => '$' + Math.round(amount).toLocaleString(LANG === 'fi' ? 'fi-FI' : 'en-US');

// 2D value noise: random values on a grid, smoothly interpolated in between. The grid repeats every
// NOISE_GRID_SIZE cells, so the noise is endless. `random` is a seeded generator such as mulberry32().
const NOISE_GRID_SIZE = 64; // must be a power of two: wrapping uses a bit mask
function makeNoise(random) {
  const wrapMask = NOISE_GRID_SIZE - 1;
  const gridValues = new Float32Array(NOISE_GRID_SIZE * NOISE_GRID_SIZE);
  for (let i = 0; i < gridValues.length; i++) gridValues[i] = random();
  const smoothstep = t => t * t * (3 - 2 * t);
  const valueAt = (gridX, gridY) => gridValues[(gridY & wrapMask) * NOISE_GRID_SIZE + (gridX & wrapMask)];
  return (x, y) => {
    const cellX = Math.floor(x),
      cellY = Math.floor(y);
    const blendX = smoothstep(x - cellX),
      blendY = smoothstep(y - cellY);
    const topLeft = valueAt(cellX, cellY),
      topRight = valueAt(cellX + 1, cellY),
      bottomLeft = valueAt(cellX, cellY + 1),
      bottomRight = valueAt(cellX + 1, cellY + 1);
    const top = topLeft + (topRight - topLeft) * blendX,
      bottom = bottomLeft + (bottomRight - bottomLeft) * blendX;
    return top + (bottom - top) * blendY;
  };
}
function makeCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}
const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const escapeHtml = text => String(text).replace(/[&<>"]/g, char => HTML_ESCAPES[char]);

/* =========================================================== persistent store */
const STORAGE_KEY = 'arkeol-v1';
let store = {
  best: 0,
  bestDepth: 0,
  runs: 0,
  ach: {},
  lore: {},
  relics: {},
  stats: { spiders: 0, wolves: 0, bombs: 0, blocks: 0, buys: 0, fish: 0, talks: 0, mummies: 0 },
};

// Returns the saved store, or null if there is none. Storage can be blocked (private browsing,
// file:// in some browsers) or hold damaged data; the game then starts fresh instead of failing.
function readSavedStore() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
  } catch (error) {
    console.warn('Arkeol: could not read saved progress, starting fresh.', error);
    return null;
  }
}

const savedStore = readSavedStore();
if (savedStore) {
  store.best = savedStore.best || 0;
  store.bestDepth = savedStore.bestDepth || 0;
  store.runs = savedStore.runs || 0;
  store.ach = savedStore.ach || {};
  store.lore = savedStore.lore || {};
  store.relics = savedStore.relics || {};
  Object.assign(store.stats, savedStore.stats || {});
}

// Writing can fail when storage is blocked or full. Progress then lasts only for this session,
// so warn once instead of on every save.
let saveWarningShown = false;
function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch (error) {
    if (!saveWarningShown) console.warn('Arkeol: could not save progress.', error);
    saveWarningShown = true;
  }
}
