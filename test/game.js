// Loads the whole game into Node, with stand-ins for the browser. The game's scripts are classic
// scripts that share one scope, so they run here in the load order of index.html.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const readFile = name => fs.readFileSync(path.join(ROOT, name), 'utf8');
const SCREEN = { width: 1280, height: 800 };

// Stands for anything in the page: every property is another stand-in, and calls do nothing.
function createStandIn() {
  const properties = new Map();
  return new Proxy(function () {}, {
    get(target, key) {
      if (key === Symbol.toPrimitive) return () => 0;
      if (key === Symbol.iterator) return () => [][Symbol.iterator]();
      if (key === 'then') return undefined;
      if (key === 'length') return 0;
      if (!properties.has(key)) properties.set(key, createStandIn());
      return properties.get(key);
    },
    set(target, key, value) {
      properties.set(key, value);
      return true;
    },
    has: () => true,
    apply: () => createStandIn(),
    construct: () => createStandIn(),
  });
}

function createStorage() {
  const items = new Map();
  return {
    getItem: key => items.get(key) ?? null,
    setItem: (key, value) => items.set(key, String(value)),
    removeItem: key => items.delete(key),
  };
}

// A seeded Math.random (Mulberry32, the same generator as in core.js), so a failure can be repeated.
function createRandom(seed) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/** Starts the game. Returns run(code), which evaluates code inside the scope of the game. */
function loadGame({ seed = 1, language = 'en' } = {}) {
  const noTimer = () => 0;
  const page = {
    document: createStandIn(),
    localStorage: createStorage(),
    navigator: {
      language,
      languages: [language],
      getGamepads: () => [],
      userAgent: 'test',
      maxTouchPoints: 0,
    },
    location: { hash: '', search: '', href: 'http://localhost/', protocol: 'http:' },
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    innerWidth: SCREEN.width,
    innerHeight: SCREEN.height,
    devicePixelRatio: 1,
    performance: { now: () => 0 },
    Image: function () {
      return createStandIn();
    },
    requestAnimationFrame: noTimer,
    setTimeout: noTimer,
    setInterval: noTimer,
    clearTimeout() {},
    clearInterval() {},
    addEventListener() {},
    removeEventListener() {},
    console,
  };
  page.window = page;
  page.self = page;
  const context = vm.createContext(page);
  const run = code => vm.runInContext(code, context);
  context.seededRandom = createRandom(seed);
  run('Math.random = seededRandom');
  const scripts = [...readFile('index.html').matchAll(/<script src="([^"]+)"/g)].map(match => match[1]);
  for (const name of scripts) vm.runInContext(readFile(name), context, { filename: name });
  return run;
}

module.exports = { loadGame };
