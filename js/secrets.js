/*
  Arkeol v0.3.5 · Copyright (C) 2026 JP Hakoluoto
  Free software under the GNU GPL v3 or later, with an attribution term (see LICENSE and NOTICE).
  secrets.js – old computers with number puzzles (each one burns a useful disc),
               and sealed vaults that only open with a lever or a button somewhere in the layer
*/
'use strict';
let terms = [],
  vaults = [],
  curTerm = null,
  termBusy = false;
store.dbs = store.dbs || {};
(function () {
  const saved = readSavedStore();
  if (saved && saved.dbs) store.dbs = saved.dbs;
})();

/* ------------------------------------------------ puzzles: always an integer answer */
// Puzzle makers by kind. Each gets the difficulty (the layer, at most 9) and returns the question
// `q` and its whole-number answer `a`.
const PUZZLES = {
  arith(difficulty) {
    const x = randInt(3, 6 + difficulty),
      y = randInt(3, 6 + difficulty),
      term = randInt(2, Math.min(10 + difficulty * 2, x * y - 1)),
      add = Math.random() < 0.5;
    return { q: `${x} * ${y} ${add ? '+' : '-'} ${term}`, a: x * y + (add ? term : -term) };
  },
  // geometric, arithmetic, squares or triangular numbers
  seq(difficulty) {
    const pattern = randInt(0, 3);
    const askNext = (terms, next) => ({ q: terms.join(', ') + ', ?', a: next });
    if (pattern === 0) {
      const start = randInt(1, 5),
        ratio = randInt(2, 4);
      return askNext([start, start * ratio, start * ratio * ratio, start * ratio ** 3], start * ratio ** 4);
    }
    if (pattern === 1) {
      const start = randInt(1, 20),
        step = randInt(3, 9 + difficulty);
      return askNext(
        [0, 1, 2, 3].map(i => start + i * step),
        start + 4 * step
      );
    }
    if (pattern === 2) {
      const offset = randInt(0, 3);
      return askNext(
        [1, 2, 3, 4, 5].map(position => position * position + offset),
        36 + offset
      );
    }
    return askNext(
      [1, 2, 3, 4].map(position => (position * (position + 1)) / 2),
      15
    );
  },
  fib() {
    const terms = [randInt(1, 3), randInt(2, 5)];
    for (let i = 0; i < 4; i++) terms.push(terms[terms.length - 1] + terms[terms.length - 2]);
    return { q: terms.join(', ') + ', ?', a: terms[terms.length - 1] + terms[terms.length - 2] };
  },
  bin(difficulty) {
    const number = randInt(5, 16 + difficulty * 6);
    return { q: `0b${number.toString(2)} = ? (decimal)`, a: number };
  },
  hex() {
    const number = randInt(20, 200);
    return { q: `0x${number.toString(16).toUpperCase()} = ? (decimal)`, a: number };
  },
  mod() {
    const number = randInt(40, 400),
      divisor = randInt(3, 9);
    return { q: `${number} mod ${divisor} = ?`, a: number % divisor };
  },
  // a linear equation: m·x + c = result
  eq(difficulty) {
    const x = randInt(2, 9 + difficulty),
      coefficient = randInt(2, 6),
      constant = randInt(1, 20);
    return { q: `${coefficient}x + ${constant} = ${coefficient * x + constant}   x = ?`, a: x };
  },
};
const ANSWER_CHOICES = 4;

function makePuzzle(layer) {
  const difficulty = Math.min(layer, 9);
  // later layers add harder kinds, and a second chance of a sequence
  const kinds = ['arith', 'seq', 'bin', 'eq'];
  if (difficulty >= 4) kinds.push('mod', 'seq');
  if (difficulty >= 5) kinds.push('hex', 'fib');
  const { q, a } = PUZZLES[pickRandom(kinds)](difficulty);
  return { q, a, opts: answerChoices(a) };
}
// The answer and three plausible wrong ones near it, shuffled.
function answerChoices(answer) {
  const choices = new Set([answer]);
  for (let tries = 0; choices.size < ANSWER_CHOICES && tries < 200; tries++) {
    const wrong =
      answer + pickRandom([-1, 1]) * randInt(1, Math.max(3, Math.round(Math.abs(answer) * 0.25) + 2));
    if (wrong >= 0 || answer < 0) choices.add(wrong);
  }
  for (let wrong = answer + 1; choices.size < ANSWER_CHOICES; wrong++) choices.add(wrong);
  return [...choices].sort(() => Math.random() - 0.5);
}

/* ------------------------------------------------ what the databases hold */
/* a solved computer burns one useful disc: a recipe, a map, door controls, a wardrobe unlock or old bitcoins */
const DISCS = {
  recipe: 'RECIPES.ISO',
  map: 'SURVEY_MAP.ISO',
  vault: 'DOOR_CONTROL.ISO',
  cash: 'WALLET.DAT',
  unlock: 'WARDROBE.ISO',
};
function pickDb() {
  const lockedVault = vaults.find(vault => !vault.open),
    weights = [];
  if (lockedRecipes().length) weights.push(['recipe', 3]);
  if (lockedVault) weights.push(['vault', 2]);
  weights.push(['map', 1], ['cash', 3]);
  if (randomCosmetic()) weights.push(['unlock', 1.5]);
  let roll = Math.random() * weights.reduce((sum, entry) => sum + entry[1], 0),
    kind = 'cash';
  for (const [entryKind, weight] of weights) {
    roll -= weight;
    if (roll <= 0) {
      kind = entryKind;
      break;
    }
  }
  return { id: kind, kind: kind, f: DISCS[kind] };
}

/* ------------------------------------------------ generation */
const VAULT_WIDTH = 9;
const VAULT_HEIGHT = 5;
// Treasure placed with the level can be taken at once and does not fall (see addPickup()).
const PLACED_PICKUP = { t: 99, still: true };

// From the second layer a sealed vault appears this often.
const VAULT_FIRST_LAYER = 2;
const VAULT_CHANCE = 0.5;
function spawnSecrets(layer, gen) {
  terms = [];
  vaults = [];
  if (layer >= VAULT_FIRST_LAYER && gen.random() < VAULT_CHANCE) placeSealedVault(gen);
  placeOldComputers(layer, gen);
}
// A walled room with a door on one side that only a lever or button elsewhere in the layer opens.
const VAULT_TRIES = 400;
function placeSealedVault(gen) {
  const { random, shaftBottom, isFreeRect, protectRect } = gen;
  const w = VAULT_WIDTH,
    h = VAULT_HEIGHT;
  placeAtRandomTiles(
    gen,
    {
      count: 1,
      attempts: VAULT_TRIES,
      columns: [4, MAP_WIDTH - w - 4],
      rows: [Math.max(shaftBottom + 3, 9), MAP_HEIGHT - h - 4],
    },
    (x0, y0) => {
      if (!isFreeRect(x0, y0, w, h)) return false;
      const side = random() < 0.5 ? -1 : 1,
        doorX = side < 0 ? x0 : x0 + w - 1;
      const door = buildVaultWalls(x0, y0, side, doorX);
      protectRect(x0 - 1, y0 - 1, x0 + w, y0 + h);
      const vault = { x0, y0, w, h, side, door, open: false, opening: 0, lever: null };
      vaults.push(vault);
      fillVault(vault, gen);
      vault.lever = placeVaultLever(vault, doorX, gen);
      if (!vault.lever) vaults.pop();
      return true;
    }
  );
}
// Carves the room and its two-tile door, clears a short path outside the door and gives it a floor.
// Returns the door tiles.
function buildVaultWalls(x0, y0, side, doorX) {
  const w = VAULT_WIDTH,
    h = VAULT_HEIGHT;
  for (let y = y0; y < y0 + h; y++)
    for (let x = x0; x < x0 + w; x++) {
      const wall = y === y0 || y === y0 + h - 1 || x === x0 || x === x0 + w - 1;
      grid[tileIndex(x, y)] = wall ? VAULT : AIR;
    }
  const door = [];
  for (const dy of [h - 3, h - 2]) {
    grid[tileIndex(doorX, y0 + dy)] = VAULT_DOOR;
    door.push([doorX, y0 + dy]);
  }
  for (let step = 1; step <= 3; step++) {
    const pathX = doorX + side * step;
    for (const dy of [h - 3, h - 2])
      if (grid[tileIndex(pathX, y0 + dy)] !== BEDROCK) grid[tileIndex(pathX, y0 + dy)] = AIR;
    if (!isSolid(pathX, y0 + h - 1)) grid[tileIndex(pathX, y0 + h - 1)] = STONE;
  }
  return door;
}
// A crate, gold, and maybe a relic, a diamond and a recipe on the vault floor.
// Inside: a crate, three gold piles worth 120 to 240 in steps of 20, maybe a relic and a gem, and a
// recipe the player has not learned yet.
const VAULT_GOLD_PILES = 3;
const VAULT_GOLD = 120;
const VAULT_GOLD_STEP = 20;
const VAULT_GOLD_STEPS = 6;
const VAULT_RELIC_CHANCE = 0.6;
const VAULT_GEM_CHANCE = 0.5;
const VAULT_GEM_VALUE = 500;
function fillVault(vault, gen) {
  const { randomInt, random } = gen;
  const { x0, y0, w, h } = vault;
  const floorRow = y0 + h - 2,
    centerX = x0 + Math.floor(w / 2),
    floorY = (floorRow + 1) * TILE_SIZE;
  crates.push({ x: centerX * TILE_SIZE + 2, y: floorY - 11.001, w: 12, h: 11 });
  for (let k = 0; k < VAULT_GOLD_PILES; k++)
    addPickup('gold', (x0 + 2 + k * 2) * TILE_SIZE + 5, floorY - 5.001, {
      value: VAULT_GOLD + randomInt(0, VAULT_GOLD_STEPS) * VAULT_GOLD_STEP,
      ...PLACED_PICKUP,
    });
  if (random() < VAULT_RELIC_CHANCE) {
    const relic = chooseRelic();
    addPickup('relic', (centerX + 2) * TILE_SIZE + 4, floorY - 8.001, {
      rid: relic.id,
      value: relic.value,
      ...PLACED_PICKUP,
    });
  }
  if (random() < VAULT_GEM_CHANCE)
    addPickup('gem', (centerX - 2) * TILE_SIZE + 4, floorY - 6.001, {
      value: VAULT_GEM_VALUE,
      ...PLACED_PICKUP,
    });
  const locked = lockedRecipes();
  if (locked.length)
    addPickup('recipe', (x0 + 1) * TILE_SIZE + 4, floorY - 6.001, {
      rid: pickRandom(locked).id,
      value: 0,
      ...PLACED_PICKUP,
    });
}
// The lever (on a floor) or wall button that opens the vault: at least LEVER_MIN_DISTANCE tiles from
// the door and within LEVER_NEAR tiles if possible, then within LEVER_FAR, and as a last resort
// LEVER_BESIDE_DOOR tiles outside the door. A floor spot gets a lever with LEVER_CHANCE. Null if
// none fits.
const LEVER_TRIES = 3000;
const LEVER_NEAR_TRIES = 2000;
const LEVER_MIN_DISTANCE = 3;
const LEVER_NEAR = 8;
const LEVER_FAR = 12;
const LEVER_BESIDE_DOOR = 3;
const LEVER_CHANCE = 0.6;
function placeVaultLever(vault, doorX, gen) {
  const { randomInt, random, isAirOverFloor, shaftBottom } = gen;
  const { y0, h, side } = vault;
  const floorRow = y0 + h - 2;
  const addSwitch = (x, y, kind, supportX, supportY) => {
    decos.push({ tx: x, ty: y, k: kind, sx: supportX, sy: supportY, on: 0 });
    return { tx: x, ty: y, k: kind };
  };
  for (let attempt = 0; attempt < LEVER_TRIES; attempt++) {
    const x = randomInt(2, MAP_WIDTH - 3),
      y = randomInt(shaftBottom, MAP_HEIGHT - 3);
    const distance = Math.hypot(x - doorX, y - floorRow);
    if (distance < LEVER_MIN_DISTANCE || distance > (attempt < LEVER_NEAR_TRIES ? LEVER_NEAR : LEVER_FAR))
      continue;
    if (grid[tileIndex(x, y)] !== AIR || protectedTiles[tileIndex(x, y)] || isWater(x, y)) continue;
    if (isAirOverFloor(x, y) && grid[tileIndex(x, y - 1)] === AIR && random() < LEVER_CHANCE)
      return addSwitch(x, y, 'lever', 0, 1);
    const wallSide = isSolid(x - 1, y) ? -1 : isSolid(x + 1, y) ? 1 : 0;
    if (wallSide && isSolid(x, y + 1)) return addSwitch(x, y, 'wbutton', wallSide, 0);
  }
  const besideDoorX = doorX + side * LEVER_BESIDE_DOOR;
  if (grid[tileIndex(besideDoorX, floorRow)] === AIR && isSolid(besideDoorX, floorRow + 1))
    return addSwitch(besideDoorX, floorRow, 'lever', 0, 1);
  return null;
}
// Often one old computer from layer 2, sometimes a second from layer 5, on a two-tile floor away
// from the start. Each allows a few wrong answers before it locks.
const COMPUTER_FIRST_LAYER = 2;
const SECOND_COMPUTER_FIRST_LAYER = 5;
const COMPUTER_CHANCE = 0.65;
const SECOND_COMPUTER_CHANCE = 0.35;
const COMPUTER_TRIES = 1500;
const COMPUTER_MIN_START_DISTANCE = 8;
const COMPUTER_TRIES_TO_ANSWER = 3;
function placeOldComputers(layer, gen) {
  const { random, isAirOverFloor, farFromStart, shaftBottom } = gen;
  const computerCount =
    layer >= COMPUTER_FIRST_LAYER
      ? (random() < COMPUTER_CHANCE ? 1 : 0) +
        (layer >= SECOND_COMPUTER_FIRST_LAYER && random() < SECOND_COMPUTER_CHANCE ? 1 : 0)
      : 0;
  placeAtRandomTiles(
    gen,
    {
      count: computerCount,
      attempts: COMPUTER_TRIES,
      columns: [3, MAP_WIDTH - 4],
      rows: [shaftBottom + 2, MAP_HEIGHT - 3],
    },
    (x, y) => {
      if (
        !isAirOverFloor(x, y) ||
        !isAirOverFloor(x + 1, y) ||
        grid[tileIndex(x, y - 1)] !== AIR ||
        grid[tileIndex(x + 1, y - 1)] !== AIR ||
        !farFromStart(x, y, COMPUTER_MIN_START_DISTANCE) ||
        isWater(x, y)
      )
        return false;
      if (decos.some(deco => Math.abs(deco.tx - x) < 2 && deco.ty === y)) return false;
      terms.push({ tx: x, ty: y, solved: false, tries: COMPUTER_TRIES_TO_ANSWER, locked: false, puz: null });
      decos.push({ tx: x, ty: y, k: 'terminal', sx: 0, sy: 1 });
      return true;
    }
  );
}

/* ------------------------------------------------ interaction */
// Reach for using a (two-tile-wide) computer or a lever, and for the "locked" note at the vault door.
const COMPUTER_REACH_X = 1.6 * TILE_SIZE;
const COMPUTER_REACH_Y = 1.3 * TILE_SIZE;
const LEVER_REACH = 1.3 * TILE_SIZE;
const VAULT_DOOR_REACH_X = 2 * TILE_SIZE;
const VAULT_DOOR_REACH_Y = 1.5 * TILE_SIZE;
function secretsHint(figure, cx) {
  const cy = figure.y + figure.h / 2;
  for (const terminal of terms) {
    if (isNearDeco(terminal, 16, 8, cx, cy, COMPUTER_REACH_X, COMPUTER_REACH_Y)) {
      if (hit.act) openTerm(terminal);
      return terminal.locked
        ? t('termDead')
        : terminal.solved
          ? t('termDone')
          : isCoarsePointer
            ? t('hintTermT')
            : t('hintTerm');
    }
  }
  for (const vault of vaults) {
    const lever = vault.lever;
    if (lever && isNearDeco(lever, 8, 8, cx, cy, LEVER_REACH, LEVER_REACH)) {
      if (hit.act) pullLever(vault);
      return vault.open ? t('leverDone') : lever.k === 'lever' ? t('hintLever') : t('hintButton');
    }
    if (!vault.open) {
      for (const [x, y] of vault.door)
        if (
          Math.abs(x * TILE_SIZE + 8 - cx) < VAULT_DOOR_REACH_X &&
          Math.abs(y * TILE_SIZE + 8 - cy) < VAULT_DOOR_REACH_Y
        )
          return t('vaultLocked');
    }
  }
  return '';
}
function secretsClick(point, cx) {
  for (const terminal of terms)
    if (
      point.x > terminal.tx * TILE_SIZE &&
      point.x < terminal.tx * TILE_SIZE + 2 * TILE_SIZE &&
      point.y > terminal.ty * TILE_SIZE - 4 &&
      point.y < terminal.ty * TILE_SIZE + TILE_SIZE &&
      Math.hypot(terminal.tx * TILE_SIZE + 16 - cx, terminal.ty * TILE_SIZE - player.y) < 4 * TILE_SIZE
    ) {
      openTerm(terminal);
      return true;
    }
  for (const vault of vaults) {
    const lever = vault.lever;
    if (
      lever &&
      Math.abs(point.x - (lever.tx * TILE_SIZE + 8)) < 10 &&
      Math.abs(point.y - (lever.ty * TILE_SIZE + 8)) < 10 &&
      Math.hypot(lever.tx * TILE_SIZE + 8 - cx, lever.ty * TILE_SIZE - player.y) < 3 * TILE_SIZE
    ) {
      pullLever(vault);
      return true;
    }
  }
  return false;
}
// A pulled lever rumbles after a moment; the door then crumbles one tile every
// VAULT_DOOR_TILE_STEPS. The note says whether the door is near or far away.
const LEVER_RUMBLE_DELAY_MS = 250;
const LEVER_RUMBLE_SHAKE = 5;
const VAULT_DOOR_FAR = 8 * TILE_SIZE;
const VAULT_DOOR_TILE_STEPS = 14;
const VAULT_DOOR_TILE_SHAKE = 2;
function pullLever(vault) {
  if (vault.open || vault.opening) return;
  const leverDeco = decos.find(
    deco =>
      deco.tx === vault.lever.tx && deco.ty === vault.lever.ty && (deco.k === 'lever' || deco.k === 'wbutton')
  );
  if (leverDeco) leverDeco.on = 1;
  sfx.knock();
  setTimeout(() => {
    sfx.rumble();
    shake = Math.max(shake, LEVER_RUMBLE_SHAKE);
  }, LEVER_RUMBLE_DELAY_MS);
  vault.opening = 1;
  const [x, y] = vault.door[0],
    doorIsFar = Math.hypot(x * TILE_SIZE - player.x, y * TILE_SIZE - player.y) > VAULT_DOOR_FAR;
  floatText(player.x + 5, player.y - 10, doorIsFar ? t('doorFar') : t('doorNear'), '#ffe7a8');
  unlock('vault1');
}
function updateSecrets() {
  for (const vault of vaults) {
    if (!vault.opening || vault.open) continue;
    vault.opening++;
    if (vault.opening % VAULT_DOOR_TILE_STEPS === 0) {
      const doorTile = vault.door.find(([x, y]) => grid[tileIndex(x, y)] === VAULT_DOOR);
      if (doorTile) {
        grid[tileIndex(doorTile[0], doorTile[1])] = AIR;
        particle(
          doorTile[0] * TILE_SIZE + 8,
          doorTile[1] * TILE_SIZE + 8,
          ['#5e6670', '#3a3236', '#c8a030'],
          10,
          1.6,
          30,
          0.15,
          1.5
        );
        sfx.knock();
        shake = Math.max(shake, VAULT_DOOR_TILE_SHAKE);
      } else {
        vault.open = true;
        sfx.relic();
      }
    }
  }
}

/* ------------------------------------------------ the console */
function openTerm(terminal) {
  if (state !== 'play') return;
  curTerm = terminal;
  state = 'term';
  releaseAll();
  $('term').hidden = false;
  $('termOut').textContent = '';
  $('termOpts').innerHTML = '';
  $('termInput').value = '';
  if (terminal.locked) {
    termPrint(
      [
        `arkeol-os login: guest`,
        ``,
        `Kernel panic - not syncing: too many wrong answers`,
        `[ the screen flickers and goes dark ]`,
      ],
      () => {}
    );
  } else if (terminal.solved) {
    termPrint(
      [
        `arkeol-os login: guest`,
        `$ eject /dev/cdrom`,
        LANG === 'fi' ? 'Asema on tyhjä.' : 'The drive is empty.',
      ],
      () => {}
    );
  } else {
    if (!terminal.puz) terminal.puz = makePuzzle(level);
    termPrint(
      [
        `ARKEOL-OS 2.6.18 (tty1)`,
        ``,
        `arkeol-os login: guest`,
        `Last login: ${pickRandom(['Mon Mar 14 04:12', 'Fri Jun 12 07:40', 'Tue Apr  2 23:59'])} 2009 on tty1`,
        `$ ./decrypt /var/archive/*.db`,
        ``,
        t('termLocked'),
        t('termSolve', terminal.tries),
        ``,
        `    ${terminal.puz.q}`,
        ``,
      ],
      () => showAnswer(terminal)
    );
  }
}
function showAnswer(terminal) {
  const element = $('termOpts');
  element.innerHTML = '';
  terminal.puz.opts.forEach((choice, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'termBtn';
    button.textContent = `[${i + 1}] ${choice}`;
    button.addEventListener('click', () => answerTerm(choice));
    element.append(button);
  });
  const input = $('termInput');
  input.disabled = false;
  setTimeout(() => input.focus(), 20);
}
// Solving this many computers unlocks the hacker achievement.
const HACKER_SOLVES = 5;
function answerTerm(answer) {
  const terminal = curTerm;
  if (!terminal || termBusy || terminal.solved || terminal.locked) return;
  $('termOpts').innerHTML = '';
  $('termInput').value = '';
  if (+answer === terminal.puz.a) {
    terminal.solved = true;
    terminal.db = pickDb();
    store.stats.hacks = (store.stats.hacks || 0) + 1;
    save();
    if (store.stats.hacks >= HACKER_SOLVES) unlock('hacker');
    sfx.relic();
    termPrint(
      [
        `> ${answer}`,
        ``,
        'ACCESS GRANTED',
        `burning ${terminal.db.f} to CD-ROM ... OK`,
        ``,
        LANG === 'fi'
          ? '[ asema avautuu ja romppu liukuu ulos ]'
          : '[ the drive tray slides out with a disc ]',
      ],
      () => {}
    );
    addPickup('disc', terminal.tx * TILE_SIZE + 12, terminal.ty * TILE_SIZE - 2, {
      vx: rand(-0.6, 0.6),
      vy: -2.2,
      db: terminal.db,
      value: 0,
    });
  } else {
    terminal.tries--;
    sfx.nope();
    if (terminal.tries <= 0) {
      terminal.locked = true;
      termPrint(
        [`> ${answer}`, 'ACCESS DENIED', '', `Kernel panic - not syncing: too many wrong answers`],
        () => {}
      );
      particle(
        terminal.tx * TILE_SIZE + 16,
        terminal.ty * TILE_SIZE + 4,
        ['#fff1b0', '#ffb347'],
        14,
        2,
        24,
        0.15,
        1
      );
    } else {
      terminal.puz = makePuzzle(level);
      termPrint(
        [`> ${answer}`, 'ACCESS DENIED', t('termSolve', terminal.tries), ``, `    ${terminal.puz.q}`, ``],
        () => showAnswer(terminal)
      );
    }
  }
}
/* run the reward (once) and describe it */
function dbLines(disc, first) {
  const lines = [];
  if (disc.kind === 'recipe') {
    if (first) {
      const locked = lockedRecipes();
      if (locked.length) {
        const recipe = pickRandom(locked);
        learnRecipe(recipe.id);
        disc.got = tr(recipe.n);
      }
    }
    lines.push(t('dbRecipe', disc.got || '—'));
  } else if (disc.kind === 'map') {
    if (first) {
      seen.fill(1);
      if (!mapOn) toggleMap();
      else drawMini();
    }
    lines.push(t('dbMap'));
  } else if (disc.kind === 'vault') {
    const vault = vaults.find(vault => !vault.open) || vaults[0];
    if (vault && vault.lever) {
      if (first) {
        const { tx, ty } = vault.lever;
        for (let y = ty - 2; y <= ty + 2; y++)
          for (let x = tx - 2; x <= tx + 2; x++)
            if (x >= 0 && y >= 0 && x < MAP_WIDTH && y < MAP_HEIGHT) seen[tileIndex(x, y)] = 1;
        for (const [x, y] of vault.door) seen[tileIndex(x, y)] = 1;
        if (!mapOn) toggleMap();
        else drawMini();
      }
      const dx = vault.lever.tx - Math.floor((player.x + 5) / TILE_SIZE),
        dy = vault.lever.ty - Math.floor((player.y + 8) / TILE_SIZE);
      lines.push(
        t('dbVault', Math.abs(dx), dx < 0 ? t('west') : t('east'), Math.abs(dy), dy < 0 ? t('up') : t('down'))
      );
    } else lines.push(t('dbVaultNone'));
  } else if (disc.kind === 'cash') {
    const cash = 300 + level * 60;
    if (first) addMoney(cash, player.x + 5, player.y - 6, '#9ff0a0');
    lines.push(t('dbCash', formatMoney(cash)));
  } else if (disc.kind === 'unlock') {
    if (first) {
      const cosmetic = randomCosmetic();
      if (cosmetic) {
        disc.got = cosmetic;
        setTimeout(() => gainCosmetic(cosmetic, player.x + 5, player.y - 20), 300);
      } else {
        addMoney(400, player.x + 5, player.y - 6, '#9ff0a0');
      }
    }
    lines.push(t('dbUnlock'));
  }
  return lines;
}
function termPrint(lines, done) {
  termBusy = true;
  $('termInput').disabled = true;
  const out = $('termOut'),
    base = out.textContent.replace(/█$/, ''),
    text = lines.join('\n') + '\n';
  let i = 0;
  const step = () => {
    if (state !== 'term') {
      termBusy = false;
      return;
    }
    i = Math.min(text.length, i + 3);
    out.textContent = base + text.slice(0, i) + (i < text.length ? '█' : '');
    out.scrollTop = out.scrollHeight;
    if (i < text.length) setTimeout(step, 14);
    else {
      termBusy = false;
      done && done();
    }
  };
  step();
}
function closeTerm() {
  $('term').hidden = true;
  if (state === 'term') state = 'play';
  curTerm = null;
  releaseAll();
}
$('termClose').addEventListener('click', closeTerm);
$('termInput').addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    e.preventDefault();
    const typed = e.target.value.trim();
    if (typed !== '' && !isNaN(+typed)) answerTerm(+typed);
  }
});

/* ------------------------------------------------ drawing */
function drawTerminal(deco) {
  const x = deco.tx * TILE_SIZE,
    y = deco.ty * TILE_SIZE,
    terminal = terms.find(terminal => terminal.tx === deco.tx && terminal.ty === deco.ty);
  fillRect(x, y + 9, 30, 2, '#6b4426');
  fillRect(x + 1, y + 11, 2, 5, '#4b2e18');
  fillRect(x + 27, y + 11, 2, 5, '#4b2e18');
  fillRect(x, y + 9, 30, 1, '#8a5a32');
  fillRect(x + 4, y - 6, 18, 15, '#c8bea0');
  fillRect(x + 4, y - 6, 18, 1, '#e0d8bc');
  fillRect(x + 21, y - 6, 1, 15, '#9a9078');
  fillRect(x + 6, y - 4, 14, 10, '#0a140c');
  const lit = terminal && !terminal.locked,
    flicker = (frame >> 2) % 9 === 0 ? 0.7 : 1;
  if (lit) {
    ctx.globalAlpha = flicker;
    fillRect(x + 7, y - 3, 8, 1, '#33ff66');
    fillRect(x + 7, y - 1, 5, 1, '#33ff66');
    fillRect(x + 7, y + 1, terminal.solved ? 3 : 9, 1, '#33ff66');
    if (!terminal.solved && (frame >> 4) % 2) fillRect(x + 7, y + 3, 2, 1, '#33ff66');
    if (terminal.solved) fillRect(x + 7, y + 3, 6, 1, '#9ff0a0');
    ctx.globalAlpha = 1;
  } else {
    fillRect(x + 12, y, 2, 1, '#2a3a2a');
  }
  fillRect(x + 23, y + 5, 6, 4, '#d8d0b4');
  fillRect(x + 23, y + 5, 6, 1, '#efe8d0');
  fillRect(x + 5, y + 8, 14, 1, '#a89c80');
}
function drawLever(deco) {
  const x = deco.tx * TILE_SIZE,
    y = deco.ty * TILE_SIZE;
  fillRect(x + 4, y + 13, 8, 3, '#5e6670');
  fillRect(x + 4, y + 13, 8, 1, '#8f99a3');
  ctx.save();
  ctx.translate(x + 8, y + 14);
  ctx.rotate(deco.on ? 0.7 : -0.7);
  fillRect(-1, -10, 2, 10, '#3a3236');
  fillRect(-2, -12, 4, 3, '#c0392b');
  fillRect(-1, -12, 1, 1, '#ff8a7a');
  ctx.restore();
}
function drawWButton(deco) {
  const x = deco.tx * TILE_SIZE + (deco.sx < 0 ? 0 : 12),
    y = deco.ty * TILE_SIZE + 5;
  fillRect(x, y, 4, 7, '#5e6670');
  fillRect(x + (deco.sx < 0 ? 1 : 0), y + 2, 3, 3, deco.on ? '#5a8a3a' : '#c0392b');
  if (!deco.on && (frame >> 5) % 2) fillRect(x + (deco.sx < 0 ? 2 : 1), y + 3, 1, 1, '#ff8a7a');
}
Object.assign(DECO_DRAWERS, { terminal: drawTerminal, lever: drawLever, wbutton: drawWButton });
function secretsLight(hole, glows) {
  for (const terminal of terms) {
    if (terminal.locked) continue;
    const x = terminal.tx * TILE_SIZE + 13,
      y = terminal.ty * TILE_SIZE + 1;
    hole(x, y, 2.4 * TILE_SIZE, 0.75);
    glows.push([x, y, 1.6 * TILE_SIZE, 'rgba(60,255,120,.14)']);
  }
}

function applyDisc(disc, x, y) {
  if (!disc) return;
  sfx.relic();
  const lines = dbLines(disc, true);
  const element = document.createElement('div');
  element.className = 'achT';
  element.innerHTML = `<small>CD-ROM · ${escapeHtml(disc.f)}</small><b>${escapeHtml(t('discT'))}</b>${escapeHtml(lines.join(' '))}`;
  $('achs').appendChild(element);
  setTimeout(() => element.remove(), 5200);
}
