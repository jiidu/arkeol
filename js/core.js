/*
  Arkeol v0.3.5 · Copyright (C) 2026 JP Hakoluoto
  Free software under the GNU GPL v3 or later, with an attribution term (see LICENSE and NOTICE).
*/
'use strict';
/* =========================================================== constants */
const TILE_SIZE = 16,
  MAP_WIDTH = 58,
  MAP_HEIGHT = 54;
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
const TILE_HP = [0, 2, 4, Infinity, 5, 7, 4, 6, 6, 0, 9, 9, Infinity, 7, 0, 3, 1, Infinity, Infinity, 2];
const IS_SOLID = [0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1];
const IS_LIQUID = [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0];
const $ = id => document.getElementById(id);
const gameCanvas = $('game');
let ctx = gameCanvas.getContext('2d');
const lightCanvas = document.createElement('canvas'),
  lightCtx = lightCanvas.getContext('2d');
let pixelScale = 3,
  viewWidth = 320,
  viewHeight = 200,
  pixelRatio = 1,
  lastCameraOffsetX = 0,
  lastCameraOffsetY = 0;
const isCoarsePointer = matchMedia('(pointer:coarse)').matches;
function resize() {
  pixelRatio = Math.min(window.devicePixelRatio || 1, 3);
  const w = innerWidth,
    h = innerHeight;
  gameCanvas.width = Math.round(w * pixelRatio);
  gameCanvas.height = Math.round(h * pixelRatio);
  gameCanvas.style.width = w + 'px';
  gameCanvas.style.height = h + 'px';
  lightCanvas.width = Math.ceil(gameCanvas.width / 4);
  lightCanvas.height = Math.ceil(gameCanvas.height / 4);
  pixelScale = Math.max(2, Math.round(Math.min(gameCanvas.width, gameCanvas.height) / (TILE_SIZE * 14)));
  viewWidth = gameCanvas.width / pixelScale;
  viewHeight = gameCanvas.height / pixelScale;
}
addEventListener('resize', resize);
resize();

/* =========================================================== utils */
function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (x, y) => {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
};
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const rand = (a, b) => a + Math.random() * (b - a);
const pickRandom = a => a[Math.floor(Math.random() * a.length)];
const formatMoney = n => '$' + Math.round(n).toLocaleString(LANG === 'fi' ? 'fi-FI' : 'en-US');
function makeNoise(r) {
  const N = 64,
    v = new Float32Array(N * N);
  for (let i = 0; i < v.length; i++) v[i] = r();
  const s = t => t * t * (3 - 2 * t);
  return (x, y) => {
    const xi = Math.floor(x),
      yi = Math.floor(y),
      u = s(x - xi),
      w = s(y - yi);
    const g = (a, b) => v[(b & 63) * N + (a & 63)];
    const a = g(xi, yi) + (g(xi + 1, yi) - g(xi, yi)) * u,
      b = g(xi, yi + 1) + (g(xi + 1, yi + 1) - g(xi, yi + 1)) * u;
    return a + (b - a) * w;
  };
}
function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}
const escapeHtml = s =>
  String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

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
try {
  const s = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
  if (s) {
    store.best = s.best || 0;
    store.bestDepth = s.bestDepth || 0;
    store.runs = s.runs || 0;
    store.ach = s.ach || {};
    store.lore = s.lore || {};
    store.relics = s.relics || {};
    Object.assign(store.stats, s.stats || {});
  }
} catch (e) {}
function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch (e) {}
}
