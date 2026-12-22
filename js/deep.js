/*
  Arkeol v0.3.5 · Copyright (C) 2026 JP Hakoluoto
  Free software under the GNU GPL v3 or later, with an attribution term (see LICENSE and NOTICE).
  deep.js – coloured gems, the dragon, layers out of time, the darkness that grows with depth,
            keepsakes found with letters (with rarities), campfires and pan coffee
*/
'use strict';
let era = null;
/* ================================================= gems of many colours */
const GEMS = [
  {
    id: 'amethyst',
    n: { en: 'Amethyst', fi: 'Ametisti' },
    c: [
      [200, 140, 255],
      [110, 60, 200],
      [240, 224, 255],
    ],
    v: 220,
    b: 30,
    k: -2,
  },
  {
    id: 'topaz',
    n: { en: 'Topaz', fi: 'Topaasi' },
    c: [
      [255, 210, 90],
      [200, 140, 30],
      [255, 246, 200],
    ],
    v: 320,
    b: 22,
    k: -1,
  },
  {
    id: 'emerald',
    n: { en: 'Emerald', fi: 'Smaragdi' },
    c: [
      [90, 230, 130],
      [30, 140, 70],
      [210, 255, 220],
    ],
    v: 520,
    b: 14,
    k: 0.5,
  },
  {
    id: 'sapphire',
    n: { en: 'Sapphire', fi: 'Safiiri' },
    c: [
      [90, 140, 255],
      [30, 60, 190],
      [210, 225, 255],
    ],
    v: 600,
    b: 12,
    k: 0.8,
  },
  {
    id: 'diamond',
    n: { en: 'Diamond', fi: 'Timantti' },
    c: [
      [150, 240, 255],
      [40, 160, 200],
      [245, 255, 255],
    ],
    v: 780,
    b: 10,
    k: 1,
  },
  {
    id: 'ruby',
    n: { en: 'Ruby', fi: 'Rubiini' },
    c: [
      [255, 80, 100],
      [170, 20, 40],
      [255, 210, 215],
    ],
    v: 950,
    b: 5,
    k: 1.2,
  },
  {
    id: 'opal',
    n: { en: 'Black opal', fi: 'Musta opaali' },
    c: [
      [40, 30, 60],
      [120, 255, 200],
      [255, 120, 240],
    ],
    v: 2400,
    b: 0.4,
    k: 0.35,
  },
];
const hexOf = color => '#' + color.map(variant => variant.toString(16).padStart(2, '0')).join('');
TILE_TEXTURES[DIAMOND] = GEMS.map((gem, i) =>
  makeTexture(
    (setPixel, random) => {
      stoneFill(setPixel, random, [92, 94, 106]);
      cluster(setPixel, random, gem.c, 3);
    },
    400 + i * 7
  )
);
function gemTypeAt(x, y) {
  const depth = Math.min(level, 12),
    weights = GEMS.map(gem => Math.max(0.2, gem.b + gem.k * depth)),
    sum = weights.reduce((total, weight) => total + weight, 0);
  let roll = ((hash(x * 7 + level * 131, y * 13 + level) % 10000) / 10000) * sum;
  for (let i = 0; i < weights.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return i;
  }
  return 0;
}

/* ================================================= keepsakes found with letters */
const RARITY = [
  { n: { en: 'Common', fi: 'Tavallinen' }, c: '#c8c4bc' },
  { n: { en: 'Uncommon', fi: 'Epätavallinen' }, c: '#7ae07a' },
  { n: { en: 'Rare', fi: 'Harvinainen' }, c: '#6aa8ff' },
  { n: { en: 'Epic', fi: 'Eeppinen' }, c: '#c87aff' },
  { n: { en: 'Legendary', fi: 'Legendaarinen' }, c: '#ffc84a' },
];
const ITEMS = [
  { id: 'button', r: 0, n: { en: 'Brass button', fi: 'Messinkinappi' }, v: 40 },
  { id: 'stamp', r: 0, n: { en: 'Postage stamp, 2003', fi: 'Postimerkki, 2003' }, v: 60 },
  {
    id: 'cofftin',
    r: 0,
    n: { en: 'Tin of coffee', fi: 'Kahvipurkki' },
    v: 0,
    fx: () => {
      player.mats.beans = (player.mats.beans || 0) + 2;
    },
  },
  { id: 'ring', r: 1, n: { en: 'Silver ring', fi: 'Hopeasormus' }, v: 180 },
  {
    id: 'dyn',
    r: 1,
    n: { en: 'Two sticks of dynamite', fi: 'Kaksi dynamiittipötkyä' },
    v: 0,
    fx: () => {
      player.bombs += 2;
      renderHotbar();
    },
  },
  { id: 'film', r: 1, n: { en: 'Undeveloped film', fi: 'Kehittämätön filmirulla' }, v: 160 },
  {
    id: 'watch',
    r: 2,
    n: { en: 'Pocket watch, stopped at 4:12', fi: 'Taskukello, pysähtynyt 4.12' },
    v: 450,
  },
  { id: 'locket', r: 2, n: { en: 'Locket with a photo', fi: 'Medaljonki ja valokuva' }, v: 520 },
  {
    id: 'hmap',
    r: 2,
    n: { en: 'Hand-drawn map of this layer', fi: 'Käsin piirretty kartta tästä kerroksesta' },
    v: 0,
    fx: () => {
      seen.fill(1);
      if (!mapOn) toggleMap();
      else drawMini();
    },
  },
  {
    id: 'compassI',
    r: 3,
    n: { en: 'Brass compass', fi: 'Messinkikompassi' },
    v: 900,
    fx: () => {
      if (!player.compass) {
        player.compass = true;
        return true;
      }
    },
  },
  { id: 'medal', r: 3, n: { en: 'Expedition medal, 1911', fi: 'Retkikuntamitali, 1911' }, v: 1100 },
  { id: 'hglass', r: 4, n: { en: "A time traveller's hourglass", fi: 'Aikamatkaajan tiimalasi' }, v: 2500 },
  {
    id: 'scarab',
    r: 4,
    n: { en: 'Golden scarab amulet', fi: 'Kultainen skarabeusamuletti' },
    v: 1500,
    fx: () => {
      player.maxHp = Math.min(MAX_HEARTS, player.maxHp + 1);
      player.hp = Math.min(MAX_HEARTS, player.hp + 1);
    },
  },
];
store.items = store.items || {};
(function () {
  const saved = readSavedStore();
  if (saved && saved.items) store.items = saved.items;
})();
// Chance that breaking something also gives a keepsake, and the pause before it shows up.
const KEEPSAKE_CHANCE = 0.4;
const KEEPSAKE_DELAY_MS = 450;
function rollKeepsake(x, y) {
  if (Math.random() > KEEPSAKE_CHANCE) return;
  const rarityWeights = [50, 27, 14, 7, 2];
  let roll = Math.random() * 100,
    rarity = 0;
  for (let i = 0; i < 5; i++) {
    roll -= rarityWeights[i];
    if (roll <= 0) {
      rarity = i;
      break;
    }
  }
  const pool = ITEMS.filter(item => item.r === rarity);
  const item = pickRandom(pool);
  setTimeout(() => giveKeepsake(item, x, y), KEEPSAKE_DELAY_MS);
}
function giveKeepsake(item, x, y) {
  store.items[item.id] = (store.items[item.id] || 0) + 1;
  save();
  const used = item.fx ? item.fx() : false;
  if (item.v && !used) addMoney(item.v, x, y - 8, RARITY[item.r].c);
  floatText(x, y - 16, tr(item.n), RARITY[item.r].c);
  particle(x, y, [RARITY[item.r].c, '#fff'], 10 + item.r * 8, 1.4 + item.r * 0.4, 30 + item.r * 6, 0, 1);
  if (item.r >= 2) rareFx(item);
  else sfx.pickup();
}
// A rare find plays one rising chime per rarity step (at these delays) and stays on screen this long.
const RARE_CHIME_DELAYS_MS = [0, 140, 280, 420];
const RARE_FX_SHOW_MS = 2900;
const RARE_FX_FADE_MS = 500;
// The rarest finds also shake the screen and flash.
const RARE_FX_BIG_RARITY = 4;
function rareFx(item) {
  const rarity = RARITY[item.r],
    element = $('rareFx');
  element.style.setProperty('--rc', rarity.c);
  element.className = 'rareFx r' + item.r;
  element.innerHTML = `<div class="rays"></div><div class="rcard"><small>${escapeHtml(t('rareFind', tr(rarity.n)))}</small><b>${escapeHtml(tr(item.n))}</b>${item.v ? `<span>${formatMoney(item.v)}</span>` : ''}</div>`;
  element.hidden = false;
  void element.offsetWidth;
  element.classList.add('on');
  sfx.relic();
  RARE_CHIME_DELAYS_MS.slice(0, item.r).forEach((delay, i) =>
    setTimeout(() => tone(660 + i * 220, 0.25, 'triangle', 0.04, 120), delay)
  );
  if (item.r >= RARE_FX_BIG_RARITY) {
    shake = Math.max(shake, 6);
    flashes.push({ x: player.x + 5, y: player.y + 5, life: 30, max: 30, r: 10 * TILE_SIZE });
  }
  clearTimeout(rareFx.t);
  rareFx.t = setTimeout(() => {
    element.classList.remove('on');
    setTimeout(() => (element.hidden = true), RARE_FX_FADE_MS);
  }, RARE_FX_SHOW_MS);
}

/* ================================================= campfires you build, and pan coffee */
function placeFire() {
  if (!(player.fires > 0)) return false;
  const tx = Math.floor((player.x + player.w / 2) / TILE_SIZE),
    floorRow = Math.floor((player.y + player.h - 1) / TILE_SIZE);
  if (
    !player.onGround ||
    IS_SOLID[tileAt(tx, floorRow)] ||
    !isSolid(tx, floorRow + 1) ||
    decos.some(
      deco =>
        !deco.dead &&
        deco.tx === tx &&
        deco.ty === floorRow &&
        (deco.k === 'campfire' || deco.k === 'torch' || deco.k === 'ftorch')
    )
  )
    return false;
  decos.push({ tx, ty: floorRow, k: 'campfire', sx: 0, sy: 1, own: 1 });
  player.fires--;
  sfx.crate();
  particle(tx * TILE_SIZE + 8, floorRow * TILE_SIZE + 12, ['#ffcf7a', '#ff8a2a'], 12, 1.2, 24, -0.02, 1);
  return true;
}
// While regenerating the player gets a heart back every this many steps.
const REGEN_STEPS_PER_HEART = 300;
function updateRegen() {
  if (!(player.regen > 0)) return;
  player.regen--;
  if (frame % 14 === 0)
    parts.push({
      x: player.x + player.w / 2 + rand(-2, 2),
      y: player.y - 2,
      vx: rand(-0.1, 0.1),
      vy: -0.35,
      life: 30,
      max: 30,
      col: 'rgba(230,230,230,.45)',
      g: 0,
      sz: 1,
    });
  if (player.regen % REGEN_STEPS_PER_HEART === 0 && player.hp < MAX_HEARTS && !player.dead) {
    healPlayer(1);
    floatText(player.x + 5, player.y - 8, '+1 ♥', '#ff9a8a');
  }
}

/* ================================================= layers out of time */
const ERAS = ['stone', 'roman', 'medieval', 'future'];
const ERADECO = {
  stone: [
    ['painting', 'wall'],
    ['tusk', 'floor'],
    ['painting', 'wall'],
    ['flint', 'floor'],
  ],
  roman: [
    ['column', 'floor'],
    ['amphora', 'floor'],
    ['mosaic', 'floor'],
    ['column', 'floor'],
  ],
  medieval: [
    ['armor', 'floor'],
    ['swordstone', 'floor'],
    ['shield', 'wall'],
    ['armor', 'floor'],
  ],
  future: [
    ['neon', 'wall'],
    ['robot', 'floor'],
    ['holo', 'floor'],
    ['neon', 'wall'],
  ],
};
const SCRAWL = {
  en: [
    'DONT DIG',
    'IT HEARS YOU',
    'DAY 17',
    'WHERE IS THE LIGHT',
    'THEY SING',
    'GO BACK UP',
    'HE SMILES',
    'NOT ALONE',
    'COUNT THE STEPS',
  ],
  fi: [
    'ÄLÄ KAIVA',
    'SE KUULEE',
    'PÄIVÄ 17',
    'MISSÄ VALO',
    'NE LAULAA',
    'PALAA YLÖS',
    'HÄN HYMYILEE',
    'ET OLE YKSIN',
    'LASKE ASKELEET',
  ],
};
// Decorations that stand on the floor and need head room above them.
const TALL_DEEP_DECOS = ['column', 'armor', 'holo'];

function spawnDeep(layer, gen) {
  era = null;
  if (inVoid) {
    spawnVoidDecor(gen);
    return;
  }
  const forcedEra = debugOptions && debugOptions.era;
  if (forcedEra || (layer >= 3 && gen.random() < 0.4)) placeLostEra(gen, forcedEra);
  if (layer >= 5) placeDreadMarks(layer, gen);
  const dragonChance = layer >= 10 ? 0.45 : 0.28;
  if ((debugOptions && debugOptions.dragon) || (layer >= 7 && gen.random() < dragonChance))
    placeSleepingDragon(gen);
}
// Puts one decoration of `kind` on a free floor tile, or on a wall when `where` is 'wall'.
function placeDeepDeco(gen, where, kind, extra) {
  placeAtRandomTiles(
    gen,
    { count: 1, attempts: 600, columns: [2, MAP_WIDTH - 3], rows: [gen.shaftBottom + 1, MAP_HEIGHT - 3] },
    (x, y) => {
      if (
        grid[tileIndex(x, y)] !== AIR ||
        protectedTiles[tileIndex(x, y)] ||
        isWater(x, y) ||
        decos.some(deco => deco.tx === x && deco.ty === y)
      )
        return false;
      if (where === 'floor') {
        if (!gen.isAirOverFloor(x, y)) return false;
        if (TALL_DEEP_DECOS.includes(kind) && grid[tileIndex(x, y - 1)] !== AIR) return false;
        decos.push({ tx: x, ty: y, k: kind, sx: 0, sy: 1, v: gen.randomInt(0, 3), ...extra });
        return true;
      }
      const wallSide = isSolid(x - 1, y) ? -1 : isSolid(x + 1, y) ? 1 : 0;
      if (!wallSide) return false;
      decos.push({ tx: x, ty: y, k: kind, sx: wallSide, sy: 0, v: gen.randomInt(0, 3), ...extra });
      return true;
    }
  );
}
// A layer that has slipped out of its own time: things from another era, and a rift or two.
function placeLostEra(gen, forcedEra) {
  era = forcedEra || pickRandom(ERAS);
  const decoCount = 8 + gen.randomInt(0, 6);
  for (let i = 0; i < decoCount; i++) {
    const [kind, where] = pickRandom(ERADECO[era]);
    placeDeepDeco(gen, where, kind);
  }
  // one rift, sometimes two; the limit is drawn again before every rift, which keeps the
  // generated layers the same as before
  for (let rifts = 0; rifts < 1 + (gen.random() < 0.5 ? 1 : 0); rifts++) placeDeepDeco(gen, 'floor', 'rift');
}
// The deeper you go, the worse it gets: blood, hand prints and scrawls on the walls.
function placeDreadMarks(layer, gen) {
  const markCount = layer === 5 ? 3 : layer === 6 ? 6 : 9 + gen.randomInt(0, 4);
  const marks =
    layer >= 7 ? ['blood', 'blood', 'hand', 'scrawl', 'scrawl', 'tally'] : ['blood', 'tally', 'scrawl'];
  for (let i = 0; i < markCount; i++)
    placeDeepDeco(gen, 'wall', pickRandom(marks), { txt: gen.randomInt(0, 8) });
}
// The dragon sleeps only far below, far from the start, in a hollow five tiles wide and four high.
function placeSleepingDragon(gen) {
  placeAtRandomTiles(
    gen,
    { count: 1, attempts: 2000, columns: [4, MAP_WIDTH - 8], rows: [gen.shaftBottom + 4, MAP_HEIGHT - 4] },
    (x, y) => {
      if (!gen.farFromStart(x, y, 18)) return false;
      for (let row = y - 3; row <= y; row++)
        for (let column = x - 1; column <= x + 3; column++)
          if (grid[tileIndex(column, row)] !== AIR || protectedTiles[tileIndex(column, row)]) return false;
      for (let column = x - 1; column <= x + 3; column++) if (!isSolid(column, y + 1)) return false;
      foes.push(mkDragon(x * TILE_SIZE, (y + 1) * TILE_SIZE - 20.001));
      return true;
    }
  );
}

/* ================================================= the dragon */
function mkDragon(x, y) {
  return newFoe('dragon', x, y, 34, 20, {
    st: 'sleep',
    hp: 14,
    t: 0,
    cd: 120,
    side: 1,
    anim: Math.random() * 99,
    face: 1,
  });
}
Object.assign(sfx, {
  roar: () => {
    tone(70, 1.4, 'sawtooth', 0.09, -30);
    tone(105, 1.2, 'square', 0.04, -50);
    noise(1.2, 0.16, 600, 'bandpass');
  },
  inhale: () => {
    noise(0.7, 0.08, 400, 'bandpass');
    tone(60, 0.7, 'sawtooth', 0.04, 30);
  },
  whisper: () => {
    noise(1.6, 0.03, 2600, 'bandpass');
    setTimeout(() => noise(1.1, 0.025, 3000, 'bandpass'), 500);
  },
  farScream: () => {
    if (!audioContext || muted) return;
    tone(900, 1.6, 'sine', 0.012, -500);
    tone(1200, 1.2, 'sine', 0.006, -700);
  },
  musicbox: () => {
    [76, 79, 75, 72, 71].forEach((note, i) =>
      setTimeout(
        () => tone(440 * Math.pow(2, (note - 69) / 12) * (i === 2 ? 0.97 : 1), 0.4, 'sine', 0.02, 0),
        i * 330
      )
    );
  },
});
/* The dragon sleeps on the floor, snoring smoke, until it sees or hears the player. Awake, it
   circles above the player and now and then breathes a fan of five fireballs. */
const DRAGON_WAKE_SIGHT = 8 * TILE_SIZE;
const DRAGON_WAKE_HEARING = 5 * TILE_SIZE;
const DRAGON_FIRE_RANGE = 11 * TILE_SIZE;
const DRAGON_MAX_SPEED = 1.6;
// Steps spent drawing breath before the fire comes out.
const DRAGON_INHALE_STEPS = 48;
const DRAGON_FIREBALL_SPEED = 4.2;
// Angle between the fireballs of one breath, in radians.
const DRAGON_FIRE_SPREAD = 0.16;
const DRAGON_GRAVITY = 0.3;
const DRAGON_MAX_FALL_SPEED = 6;
// The mouth is this far in front of the centre and below the top.
const DRAGON_MOUTH_AHEAD = 17;
const DRAGON_MOUTH_DOWN = 6;
const DRAGON_WALL_BOUNCE_KEEP = 0.5;
const DRAGON_THREAT = 1;
// A sleeping dragon puffs smoke every this many frames, and is a little threatening nearby.
const DRAGON_SMOKE_INTERVAL = 70;
const DRAGON_SLEEP_THREAT_RANGE = 10 * TILE_SIZE;
const DRAGON_SLEEP_THREAT = 0.2;
// Flying, it hovers this far to one side of the player and above them, bobbing up and down, and
// changes sides every this many steps.
const DRAGON_SIDE_SWITCH_INTERVAL = 420;
const DRAGON_HOVER_SIDE = 70;
const DRAGON_HOVER_ABOVE = 48;
const DRAGON_HOVER_BOB = 14;
// Steering: a share of the distance to the hover spot, at most this much per step.
const DRAGON_STEER = 0.004;
const DRAGON_MAX_STEER = 0.08;
const DRAGON_INHALE_SLOWDOWN = 0.9;
const DRAGON_FIREBALLS_EACH_SIDE = 2;
const DRAGON_FIREBALL_SIZE = 6;
const DRAGON_FIREBALL_BOUNCES = 2;
const DRAGON_FIREBALL_LIFE = 120;
const DRAGON_FIRE_SHAKE = 4;
// Steps until the next breath: the first value plus up to the spread.
const DRAGON_FIRE_COOLDOWN = 190;
const DRAGON_FIRE_COOLDOWN_SPREAD = 60;
const DRAGON_WAKE_UP_SPEED = 2;
const DRAGON_WAKE_COOLDOWN = 90;
const DRAGON_WAKE_SHAKE = 9;

function updateDragon(foe, dx, dy, dist, sees, foeCenterX, foeCenterY) {
  const playerCenterX = foeCenterX + dx,
    playerCenterY = foeCenterY + dy;
  foe.anim++;
  if (foe.st === 'sleep') return dragonSleep(foe, dist, sees, foeCenterX, foeCenterY);
  foe.cd--;
  if (foe.st === 'fly')
    dragonCircle(foe, dx, dist, sees, playerCenterX, playerCenterY, foeCenterX, foeCenterY);
  else if (foe.st === 'breath') dragonBreathe(foe, dx, playerCenterX, playerCenterY, foeCenterX);
  move(foe);
  if (foe.hitX) foe.vx *= -DRAGON_WALL_BOUNCE_KEEP;
  if (foe.hitY) foe.vy *= -DRAGON_WALL_BOUNCE_KEEP;
  if (state === 'play' && overlap(player, foe)) hurt(1, 'cDragon', foeCenterX);
  return DRAGON_THREAT;
}
function dragonSleep(foe, dist, sees, foeCenterX, foeCenterY) {
  foe.vx = 0;
  applyGravity(foe, DRAGON_GRAVITY, DRAGON_MAX_FALL_SPEED);
  move(foe);
  if (foe.hitY) foe.vy = 0;
  // a puff of smoke from the nostrils
  if (frame % DRAGON_SMOKE_INTERVAL === 0)
    parts.push({
      x: foeCenterX + foe.face * 14,
      y: foe.y + 4,
      vx: 0.1,
      vy: -0.3,
      life: 60,
      max: 60,
      col: 'rgba(160,160,160,.5)',
      g: -0.002,
      sz: 2,
    });
  if (
    (sees && dist < DRAGON_WAKE_SIGHT) ||
    heardNoise(foeCenterX, foeCenterY, DRAGON_WAKE_HEARING, SLEEPER_NOISE_STEPS)
  )
    wakeDragon(foe);
  return dist < DRAGON_SLEEP_THREAT_RANGE ? DRAGON_SLEEP_THREAT : 0;
}
// Hovers above and to one side of the player, switching sides now and then, and starts a breath
// when it is ready and the player is in sight.
function dragonCircle(foe, dx, dist, sees, playerCenterX, playerCenterY, foeCenterX, foeCenterY) {
  if (foe.anim % DRAGON_SIDE_SWITCH_INTERVAL === 0) foe.side *= -1;
  const targetX = playerCenterX + foe.side * DRAGON_HOVER_SIDE,
    targetY = playerCenterY - DRAGON_HOVER_ABOVE + Math.sin(foe.anim * 0.03) * DRAGON_HOVER_BOB;
  foe.vx += clamp((targetX - foeCenterX) * DRAGON_STEER, -DRAGON_MAX_STEER, DRAGON_MAX_STEER);
  foe.vy += clamp((targetY - foeCenterY) * DRAGON_STEER, -DRAGON_MAX_STEER, DRAGON_MAX_STEER);
  const speed = Math.hypot(foe.vx, foe.vy);
  if (speed > DRAGON_MAX_SPEED) {
    foe.vx *= DRAGON_MAX_SPEED / speed;
    foe.vy *= DRAGON_MAX_SPEED / speed;
  }
  foe.face = Math.sign(dx) || foe.face;
  if (foe.cd <= 0 && sees && dist < DRAGON_FIRE_RANGE) {
    foe.st = 'breath';
    foe.t = DRAGON_INHALE_STEPS;
    sfx.inhale();
  }
}
// Slows down with sparks at the mouth, then breathes five fireballs at the player.
function dragonBreathe(foe, dx, playerCenterX, playerCenterY, foeCenterX) {
  foe.vx *= DRAGON_INHALE_SLOWDOWN;
  foe.vy *= DRAGON_INHALE_SLOWDOWN;
  foe.face = Math.sign(dx) || foe.face;
  foe.t--;
  const mouthX = foeCenterX + foe.face * DRAGON_MOUTH_AHEAD,
    mouthY = foe.y + DRAGON_MOUTH_DOWN;
  if (frame % 3 === 0)
    parts.push({
      x: mouthX,
      y: mouthY,
      vx: foe.face * rand(0.2, 0.6),
      vy: rand(-0.3, 0.1),
      life: 20,
      max: 20,
      col: pickRandom(['#ffb347', '#ff6a1a', '#fff1b0']),
      g: -0.01,
      sz: 1,
    });
  if (foe.t > 0) return;
  const aim = Math.atan2(playerCenterY - mouthY, playerCenterX - mouthX);
  for (let k = -DRAGON_FIREBALLS_EACH_SIDE; k <= DRAGON_FIREBALLS_EACH_SIDE; k++) {
    const angle = aim + k * DRAGON_FIRE_SPREAD;
    fireballs.push({
      x: mouthX - DRAGON_FIREBALL_SIZE / 2,
      y: mouthY - DRAGON_FIREBALL_SIZE / 2,
      w: DRAGON_FIREBALL_SIZE,
      h: DRAGON_FIREBALL_SIZE,
      vx: Math.cos(angle) * DRAGON_FIREBALL_SPEED,
      vy: Math.sin(angle) * DRAGON_FIREBALL_SPEED,
      b: DRAGON_FIREBALL_BOUNCES,
      life: DRAGON_FIREBALL_LIFE,
    });
  }
  sfx.whoosh();
  shake = Math.max(shake, DRAGON_FIRE_SHAKE);
  foe.st = 'fly';
  foe.cd = DRAGON_FIRE_COOLDOWN + Math.random() * DRAGON_FIRE_COOLDOWN_SPREAD;
}
function wakeDragon(foe) {
  if (foe.st !== 'sleep') return;
  foe.st = 'fly';
  foe.vy = -DRAGON_WAKE_UP_SPEED;
  foe.cd = DRAGON_WAKE_COOLDOWN;
  sfx.roar();
  shake = Math.max(shake, DRAGON_WAKE_SHAKE);
  floatText(foe.x + foe.w / 2, foe.y - 8, t('dragonWakes'), '#ff8a5a');
}
function drawDragon(foe) {
  const hurtFlash = foe.hurt > 0 && (foe.hurt >> 1) % 2,
    colors = {
      body: hurtFlash ? '#fff' : '#8a1e22',
      dark: hurtFlash ? '#ddd' : '#5a1016',
      belly: hurtFlash ? '#fff' : '#d8a040',
    };
  ctx.save();
  ctx.translate(Math.round(foe.x + foe.w / 2), Math.round(foe.y + foe.h));
  if (foe.face < 0) ctx.scale(-1, 1);
  if (foe.st === 'sleep') {
    drawSleepingDragon(colors);
    ctx.restore();
    return;
  }
  // the wings and tail beat together
  const flicker = Math.sin(frame * 0.18 + foe.anim);
  drawDragonTail(colors, flicker);
  drawDragonFarWing(colors, flicker);
  drawDragonBody(colors);
  drawDragonHead(foe, colors);
  drawDragonNearWing(colors, flicker);
  ctx.restore();
}
// a filled ellipse in one colour
function fillEllipse(x, y, radiusX, radiusY, rotation, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, radiusX, radiusY, rotation, 0, 7);
  ctx.fill();
}
// a filled shape through the given [x, y] corners
function fillShape(corners, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(corners[0][0], corners[0][1]);
  for (let i = 1; i < corners.length; i++) ctx.lineTo(corners[i][0], corners[i][1]);
  ctx.fill();
}
// a thick curved line from (x0, y0) bending towards (bendX, bendY) to (x1, y1)
function strokeCurve(x0, y0, bendX, bendY, x1, y1, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(bendX, bendY, x1, y1);
  ctx.stroke();
}
// the dragon curled up asleep: body, folded wing, resting head with a shut eye, and tail
function drawSleepingDragon(colors) {
  fillEllipse(-2, -6, 16, 7, 0, colors.dark);
  fillEllipse(-2, -7, 14, 6, 0, colors.body);
  fillShape(
    [
      [-6, -12],
      [4, -16],
      [8, -10],
    ],
    colors.dark
  );
  fillEllipse(13, -4, 6, 3.5, 0, colors.body);
  fillRect(16, -6, 2, 1, '#1a0808');
  fillRect(9, -8, 1, 2, '#e8d8a0');
  strokeCurve(-16, -5, -24, 0, -14, 1, 3, colors.body);
}
// the swaying tail with its arrow tip
function drawDragonTail(colors, flicker) {
  strokeCurve(-10, -10, -22, -6 + flicker * 3, -30, -12 + flicker * 2, 4, colors.body);
  fillShape(
    [
      [-30, -12 + flicker * 2],
      [-35, -15 + flicker * 2],
      [-33, -9 + flicker * 2],
    ],
    colors.dark
  );
}
// the wing on the far side, in shadow behind the body
function drawDragonFarWing(colors, flicker) {
  fillShape(
    [
      [-2, -14],
      [-6, -30 - flicker * 10],
      [-18, -22 - flicker * 6],
      [-10, -14],
    ],
    colors.dark
  );
}
// body, scaled belly, and legs with claws
function drawDragonBody(colors) {
  fillEllipse(-2, -11, 13, 7, 0, colors.body);
  fillEllipse(-1, -8, 10, 3.5, 0, colors.belly);
  for (let i = -8; i < 6; i += 3) fillRect(i, -9, 1, 2, '#b88030');
  fillRect(-8, -5, 3, 5, colors.dark);
  fillRect(4, -5, 3, 5, colors.dark);
  fillRect(-9, -1, 4, 1, '#e8d8a0');
  fillRect(3, -1, 4, 1, '#e8d8a0');
}
// neck, horned head and eye; the jaw opens wider as the fire breath builds up
function drawDragonHead(foe, colors) {
  strokeCurve(8, -14, 13, -22, 16, -20, 5, colors.body);
  fillEllipse(18, -20, 6, 4, 0.15, colors.body);
  fillRect(14, -25, 2, 3, '#e8d8a0');
  fillRect(17, -26, 2, 3, '#e8d8a0');
  const open = foe.st === 'breath' ? 2 + Math.round((48 - foe.t) / 16) : 0;
  fillRect(19, -18, 6, 2 + open, colors.dark);
  if (open) {
    fillRect(20, -17, 4, open, '#ff6a1a');
    fillRect(21, -17, 2, 1, '#fff1b0');
  }
  fillRect(24, -20, 1, 1, '#1a0808');
}
// the wing on the near side, over the body, with one rib
function drawDragonNearWing(colors, flicker) {
  fillShape(
    [
      [0, -15],
      [2, -34 - flicker * 12],
      [-14, -26 - flicker * 8],
      [-4, -14],
    ],
    colors.body
  );
  ctx.strokeStyle = colors.dark;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, -15);
  ctx.lineTo(-8, -27 - flicker * 9);
  ctx.stroke();
}

/* ================================================= drawing the new decorations */
function drawWallPainting(deco, x, y) {
  const wallX = deco.sx < 0 ? x + 1 : x + 9;
  ctx.globalAlpha = 0.85;
  fillRect(wallX, y + 5, 1, 4, '#b85a2a');
  fillRect(wallX + 1, y + 5, 1, 1, '#b85a2a');
  fillRect(wallX + 3, y + 4, 1, 5, '#b85a2a');
  fillRect(wallX + 2, y + 6, 3, 1, '#b85a2a');
  fillRect(wallX, y + 11, 6, 3, '#8a3a1a');
  fillRect(wallX + 1, y + 10, 4, 1, '#8a3a1a');
  fillRect(wallX + 5, y + 12, 1, 3, '#8a3a1a');
  fillRect(wallX, y + 14, 1, 1, '#8a3a1a');
  ctx.globalAlpha = 1;
}
function drawTusk(deco, x, y) {
  ctx.strokeStyle = '#efe8d8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 2, y + 15);
  ctx.quadraticCurveTo(x + 4, y + 4, x + 13, y + 6);
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 5, y + 15);
  ctx.quadraticCurveTo(x + 7, y + 9, x + 12, y + 10);
  ctx.stroke();
}
function drawFlintTools(deco, x, y) {
  fillRect(x + 4, y + 13, 5, 3, '#5a5a66');
  fillRect(x + 5, y + 12, 3, 1, '#7a7a88');
  fillRect(x + 10, y + 14, 3, 2, '#4a4a56');
}
function drawColumn(deco, x, y) {
  fillRect(x + 3, y - 10, 10, 3, '#e8e2d4');
  fillRect(x + 4, y - 7, 8, 21, '#d8d2c4');
  for (let i = 0; i < 3; i++) fillRect(x + 5 + i * 2, y - 7, 1, 21, '#b8b2a4');
  fillRect(x + 2, y + 14, 12, 2, '#c8c2b4');
  ctx.fillStyle = '#d8d2c4';
  ctx.beginPath();
  ctx.moveTo(x + 3, y - 10);
  ctx.lineTo(x + 8, y - 14);
  ctx.lineTo(x + 13, y - 10);
  ctx.fill();
}
function drawAmphora(deco, x, y) {
  fillRect(x + 5, y + 4, 6, 10, '#b86a3a');
  fillRect(x + 4, y + 6, 8, 6, '#b86a3a');
  fillRect(x + 6, y + 2, 4, 2, '#a85a2a');
  fillRect(x + 3, y + 4, 1, 4, '#8a4a2a');
  fillRect(x + 12, y + 4, 1, 4, '#8a4a2a');
  fillRect(x + 5, y + 9, 6, 1, '#1a1410');
  fillRect(x + 7, y + 14, 2, 2, '#8a4a2a');
}
function drawMosaic(deco, x, y, variant) {
  const colors = ['#c8a040', '#3d5fb8', '#e8e2d4', '#a83a2a'];
  for (let i = 0; i < 8; i++) fillRect(x + i * 2, y + 15, 2, 1, colors[(i + variant) % 4]);
}
function drawArmorStand(deco, x, y) {
  fillRect(x + 5, y - 12, 6, 5, '#8f99a3');
  fillRect(x + 6, y - 10, 4, 1, '#1a1a20');
  fillRect(x + 4, y - 7, 8, 9, '#a8b0b8');
  fillRect(x + 4, y - 7, 8, 1, '#c8d0d8');
  fillRect(x + 3, y - 6, 1, 7, '#8f99a3');
  fillRect(x + 12, y - 6, 1, 7, '#8f99a3');
  fillRect(x + 5, y + 2, 2, 12, '#8f99a3');
  fillRect(x + 9, y + 2, 2, 12, '#8f99a3');
  fillRect(x + 13, y - 10, 1, 24, '#6b4426');
  fillRect(x + 12, y - 12, 3, 2, '#c8d0d8');
}
function drawSwordInStone(deco, x, y) {
  fillRect(x + 2, y + 10, 12, 6, '#6a6c77');
  fillRect(x + 3, y + 9, 10, 1, '#80828c');
  fillRect(x + 7, y - 1, 2, 11, '#c8d0d8');
  fillRect(x + 5, y + 1, 6, 1, '#c8a040');
  fillRect(x + 7, y - 3, 2, 2, '#6b4426');
  if ((frame + deco.tx * 9) % 150 < 5) fillRect(x + 8, y, 1, 1, '#fff');
}
function drawWallShield(deco, x, y) {
  const wallX = deco.sx < 0 ? x + 1 : x + 8;
  fillRect(wallX, y + 3, 7, 8, '#3d5fb8');
  fillRect(wallX + 1, y + 11, 5, 1, '#3d5fb8');
  fillRect(wallX + 2, y + 12, 3, 1, '#3d5fb8');
  fillRect(wallX + 3, y + 4, 1, 8, '#c8a040');
  fillRect(wallX + 1, y + 6, 5, 1, '#c8a040');
}
function drawNeonSign(deco, x, y, variant) {
  const wallX = deco.sx < 0 ? x : x + 11,
    lit = (frame + deco.tx * 13) % 97 > 3;
  fillRect(wallX, y + 2, 5, 12, '#1a1a24');
  if (lit) {
    fillRect(wallX + 1, y + 3, 3, 1, variant & 1 ? '#ff4ad8' : '#4af0ff');
    fillRect(wallX + 1, y + 6, 2, 1, '#4af0ff');
    fillRect(wallX + 1, y + 9, 3, 1, variant & 1 ? '#4af0ff' : '#ff4ad8');
    fillRect(wallX + 2, y + 12, 1, 1, '#fff');
  }
}
function drawBrokenRobot(deco, x, y) {
  fillRect(x + 2, y + 9, 12, 7, '#7a828c');
  fillRect(x + 3, y + 10, 10, 1, '#9aa2ac');
  fillRect(x + 4, y + 4, 7, 5, '#8f99a3');
  fillRect(x + 5, y + 5, 2, 2, (frame >> 4) % 2 ? '#ff3a3a' : '#5a1a1a');
  fillRect(x + 9, y + 5, 1, 2, '#3a3236');
  fillRect(x + 11, y + 2, 1, 3, '#5e6670');
  fillRect(x + 13, y + 13, 3, 2, '#5e6670');
}
function drawHologram(deco, x, y) {
  if ((frame + deco.tx * 7) % 60 < 3) return;
  ctx.globalAlpha = 0.45 + Math.sin(frame * 0.2) * 0.1;
  ctx.fillStyle = '#6af8ff';
  fillRect(x + 6, y - 10, 4, 4, '#6af8ff');
  fillRect(x + 5, y - 6, 6, 8, '#6af8ff');
  fillRect(x + 5, y + 2, 2, 8, '#6af8ff');
  fillRect(x + 9, y + 2, 2, 8, '#6af8ff');
  for (let k = 0; k < 4; k++)
    fillRect(x + 3, y - 10 + (((frame >> 1) + k * 6) % 22), 10, 1, 'rgba(255,255,255,.6)');
  fillRect(x + 3, y + 14, 10, 2, '#2a6a7a');
  ctx.globalAlpha = 1;
}
function drawRift(deco, x, y) {
  const pulse = Math.sin(frame * 0.07 + deco.tx);
  ctx.save();
  ctx.translate(x + 8, y + 4);
  for (let k = 3; k > 0; k--) {
    ctx.fillStyle = ['', 'rgba(255,255,255,.7)', 'rgba(200,120,255,.55)', 'rgba(110,60,220,.4)'][k];
    ctx.beginPath();
    ctx.ellipse(0, 0, 3 + k * 2 + pulse, 7 + k * 3 + pulse, 0, 0, 7);
    ctx.fill();
  }
  ctx.restore();
  if (frame % 5 === 0) {
    const angle = Math.random() * 7;
    parts.push({
      x: x + 8 + Math.cos(angle) * 12,
      y: y + 4 + Math.sin(angle) * 16,
      vx: -Math.cos(angle) * 0.5,
      vy: -Math.sin(angle) * 0.6,
      life: 22,
      max: 22,
      col: '#d8a0ff',
      g: 0,
      sz: 1,
    });
  }
}
function drawBloodStain(deco, x, y) {
  const wallX = deco.sx < 0 ? x : x + 10;
  ctx.globalAlpha = 0.8;
  fillRect(wallX, y + 2, 6, 5, '#5a0a0e');
  fillRect(wallX + 1, y + 7, 2, 6, '#6a0c12');
  fillRect(wallX + 4, y + 6, 1, 8, '#5a0a0e');
  fillRect(wallX + 2, y + 3, 2, 2, '#7a1218');
  ctx.globalAlpha = 1;
}
function drawHandPrint(deco, x, y) {
  const wallX = deco.sx < 0 ? x + 1 : x + 9;
  ctx.globalAlpha = 0.85;
  fillRect(wallX, y + 6, 5, 5, '#6a0c12');
  for (let i = 0; i < 4; i++)
    fillRect(wallX + i + (i > 2 ? 1 : 0), y + 2 + (i === 1 || i === 2 ? -1 : 0), 1, 4, '#6a0c12');
  fillRect(wallX + 5, y + 8, 2, 1, '#6a0c12');
  fillRect(wallX + 2, y + 11, 1, 3, '#5a0a0e');
  ctx.globalAlpha = 1;
}
function drawTallyMarks(deco, x, y) {
  const wallX = deco.sx < 0 ? x + 1 : x + 3;
  ctx.globalAlpha = 0.7;
  for (let i = 0; i < 4; i++) fillRect(wallX + i * 2, y + 4, 1, 7, '#8a7a6a');
  ctx.strokeStyle = '#8a7a6a';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(wallX - 1, y + 9);
  ctx.lineTo(wallX + 8, y + 5);
  ctx.stroke();
  ctx.globalAlpha = 1;
}
function drawScrawl(deco, x, y) {
  const text = (SCRAWL[LANG] || SCRAWL.en)[deco.txt % 9];
  ctx.save();
  ctx.font = '5px Silkscreen, monospace';
  ctx.fillStyle = 'rgba(120,10,16,.9)';
  ctx.textBaseline = 'top';
  const w = ctx.measureText(text).width;
  ctx.fillText(text, deco.sx < 0 ? x + 1 : x + 15 - w, y + 5);
  ctx.restore();
}
Object.assign(DECO_DRAWERS, {
  painting: drawWallPainting,
  tusk: drawTusk,
  flint: drawFlintTools,
  column: drawColumn,
  amphora: drawAmphora,
  mosaic: drawMosaic,
  armor: drawArmorStand,
  swordstone: drawSwordInStone,
  shield: drawWallShield,
  neon: drawNeonSign,
  robot: drawBrokenRobot,
  holo: drawHologram,
  rift: drawRift,
  blood: drawBloodStain,
  hand: drawHandPrint,
  tally: drawTallyMarks,
  scrawl: drawScrawl,
});
function deepLight(hole, glows) {
  for (const deco of decos) {
    if (deco.dead) continue;
    const x = deco.tx * TILE_SIZE + 8,
      y = deco.ty * TILE_SIZE + 8;
    if (deco.k === 'rift') {
      hole(x, y - 4, 2.6 * TILE_SIZE, 0.7);
      glows.push([x, y - 4, 2 * TILE_SIZE, 'rgba(180,110,255,.22)']);
    } else if (deco.k === 'neon' && (frame + deco.tx * 13) % 97 > 3) {
      hole(x, y, 1.8 * TILE_SIZE, 0.55);
      glows.push([x, y, 1.4 * TILE_SIZE, deco.v & 1 ? 'rgba(255,80,220,.16)' : 'rgba(80,240,255,.16)']);
    } else if (deco.k === 'holo') {
      hole(x, y - 2, 1.6 * TILE_SIZE, 0.5);
      glows.push([x, y - 2, 1.3 * TILE_SIZE, 'rgba(100,240,255,.15)']);
    }
  }
  for (const foe of foes)
    if (!foe.dead && foe.type === 'dragon' && foe.st === 'breath') {
      const mouthX = foe.x + foe.w / 2 + foe.face * DRAGON_MOUTH_AHEAD,
        mouthY = foe.y + DRAGON_MOUTH_DOWN;
      hole(mouthX, mouthY, 3 * TILE_SIZE, 0.85);
      glows.push([mouthX, mouthY, 2.4 * TILE_SIZE, 'rgba(255,120,40,.3)']);
    }
}
/* ambient dread in the deep */
let nextDread = 0;
// From this layer on, a far-off sound plays now and then: whispers, a scream or a music box.
const DREAD_FIRST_LAYER = 6;
const DREAD_FIRST_DELAY = 1800;
// The pause between sounds shrinks by DREAD_PAUSE_PER_LAYER each layer, down to the minimum,
// plus up to DREAD_PAUSE_SPREAD.
const DREAD_PAUSE = 3600;
const DREAD_MIN_PAUSE = 1200;
const DREAD_PAUSE_PER_LAYER = 200;
const DREAD_PAUSE_SPREAD = 1800;
const DREAD_WHISPER_SHARE = 0.45;
const DREAD_SCREAM_SHARE = 0.3;
function updateDeep() {
  updateRegen();
  if (level < DREAD_FIRST_LAYER || domain || state !== 'play') return;
  if (!nextDread) nextDread = frame + DREAD_FIRST_DELAY;
  if (frame < nextDread) return;
  nextDread =
    frame +
    Math.max(DREAD_MIN_PAUSE, DREAD_PAUSE - level * DREAD_PAUSE_PER_LAYER) +
    Math.random() * DREAD_PAUSE_SPREAD;
  const roll = Math.random();
  if (roll < DREAD_WHISPER_SHARE) sfx.whisper();
  else if (roll < DREAD_WHISPER_SHARE + DREAD_SCREAM_SHARE) sfx.farScream();
  else sfx.musicbox();
}

EXTRA_UPD.dragon = updateDragon;
EXTRA_DRAW.dragon = drawDragon;
EXTRA_KILL.dragon = dragon => {
  sfx.roar();
  shake = Math.max(shake, 12);
  particle(dragon.x + 17, dragon.y + 10, ['#8a1e22', '#d8a040', '#ff6a1a', '#fff1b0'], 50, 3, 60, 0.15, 2);
  addMoney(1500, dragon.x + 17, dragon.y - 10, '#ffd27a');
  for (let k = 0; k < 3; k++) {
    const gemIndex = 4 + ((Math.random() * 3) | 0);
    addPickup('gem', dragon.x + 10 + k * 5, dragon.y, {
      vx: rand(-1.5, 1.5),
      vy: rand(-3.5, -2),
      gid: Math.min(6, gemIndex),
      value: GEMS[Math.min(6, gemIndex)].v,
    });
  }
  const relic = chooseRelic();
  addPickup('relic', dragon.x + 16, dragon.y, { vy: -3, rid: relic.id, value: relic.value });
  unlock('dragon1');
};
