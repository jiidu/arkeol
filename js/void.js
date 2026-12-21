/*
  Arkeol v0.3.5 · Copyright (C) 2026 JP Hakoluoto
  Free software under the GNU GPL v3 or later, with an attribution term (see LICENSE and NOTICE).
  void.js – the other side of the rifts (contains spoilers), demon weapons, wooden blocks,
            and the look of the main trader's shop
*/
'use strict';
let inVoid = false,
  voidSnap = null,
  voidBack = null,
  demon = null;

/* ================================================= world snapshot: the real layer waits while you are away */
function snapWorld() {
  return {
    grid,
    dmgA: tileDamage,
    tileWebs,
    seen,
    protectedTiles,
    openSkyTiles,
    decos,
    springs,
    foes,
    crates,
    pots,
    pickups,
    links,
    shop,
    junk,
    npcs,
    foods,
    gnats,
    drips,
    rocks,
    motes,
    surface,
    shaft,
    door,
    biome,
    lastBiome,
    era,
    terms,
    vaults,
    ropes,
    acids,
    puddles,
    arrows,
    bombs,
    shots,
    fireballs,
    flies,
    tossed,
    fishSpots,
    fishes,
    corruptedTiles,
    levelTime,
    clouds,
    levelKills,
    waterAwake,
    sandAwake,
  };
}
function restoreWorld(snapshot) {
  grid = snapshot.grid;
  tileDamage = snapshot.dmgA;
  tileWebs = snapshot.tileWebs;
  seen = snapshot.seen;
  protectedTiles = snapshot.protectedTiles;
  openSkyTiles = snapshot.openSkyTiles;
  decos = snapshot.decos;
  springs = snapshot.springs;
  foes = snapshot.foes;
  crates = snapshot.crates;
  pots = snapshot.pots;
  pickups = snapshot.pickups;
  links = snapshot.links;
  shop = snapshot.shop;
  junk = snapshot.junk;
  npcs = snapshot.npcs;
  foods = snapshot.foods;
  gnats = snapshot.gnats;
  drips = snapshot.drips;
  rocks = snapshot.rocks;
  motes = snapshot.motes;
  surface = snapshot.surface;
  shaft = snapshot.shaft;
  door = snapshot.door;
  biome = snapshot.biome;
  lastBiome = snapshot.lastBiome;
  era = snapshot.era;
  terms = snapshot.terms;
  vaults = snapshot.vaults;
  ropes = snapshot.ropes;
  acids = snapshot.acids;
  puddles = snapshot.puddles;
  arrows = snapshot.arrows;
  bombs = snapshot.bombs;
  shots = snapshot.shots;
  fireballs = snapshot.fireballs;
  flies = snapshot.flies;
  tossed = snapshot.tossed;
  fishSpots = snapshot.fishSpots;
  fishes = snapshot.fishes || [];
  corruptedTiles = snapshot.corruptedTiles || null;
  levelTime = snapshot.levelTime;
  clouds = snapshot.clouds;
  levelKills = snapshot.levelKills;
  waterAwake = true;
  sandAwake = true;
  parts = [];
  texts = [];
  flashes = [];
}

/* ================================================= look and sound of the other side */
BIOME_BACKGROUNDS.void = bgSet([12, 4, 8], 3300);
BIOME_TILE_TEXTURES.void = biomeSet([44, 14, 22], [36, 20, 30], [22, 10, 18], [120, 20, 34], 3500);
BIOME_TILE_TEXTURES.void[SAND] = [0, 1, 2, 3].map(variant =>
  makeTexture((setPixel, random) => {
    for (let y = 0; y < TILE_SIZE; y++)
      for (let x = 0; x < TILE_SIZE; x++) setPixel(x, y, varyColor([40, 22, 26], random, 5));
    for (let k = 0; k < 20; k++)
      setPixel(random() * TILE_SIZE, random() * TILE_SIZE, random() < 0.5 ? [26, 12, 16] : [70, 30, 36]);
  }, 3600 + variant)
);
BIOME_TILE_TEXTURES.void[BRICK] = [0, 1, 2, 3].map(variant =>
  makeTexture((setPixel, random) => brickFill(setPixel, random, [52, 24, 30], [22, 8, 12]), 3700 + variant)
);
BIOME_TILE_TEXTURES.void[GLYPH] = BIOME_TILE_TEXTURES.void[BRICK];
BIOME_TILE_TEXTURES.void[ICE] = [0, 1].map(variant =>
  makeTexture((setPixel, random) => {
    for (let y = 0; y < TILE_SIZE; y++)
      for (let x = 0; x < TILE_SIZE; x++) setPixel(x, y, varyColor([46, 30, 52], random, 5));
    for (let k = 0; k < 6; k++) setPixel(random() * TILE_SIZE, random() * TILE_SIZE, [110, 70, 120]);
  }, 3800 + variant)
);
TRACKSETS.void = ['void'];
TRACKS.void = {
  bpm: 44,
  step(time, beat, music) {
    const eighth = music.eighth;
    if (beat % 32 === 0) {
      music.pad(time, [38, 39, 45], eighth * 32, 'sawtooth', 0.007, 320);
      music.pad(time, [62, 63, 68], eighth * 32, 'sine', 0.008, 800);
      music.bassN(time, 26, eighth * 32, 0.06, true);
    }
    if (beat % 8 === 0 || beat % 8 === 3) music.thump(time, 0.55);
    if (beat % 16 === 10 && Math.random() < 0.6) music.bell(time, pickRandom([73, 74, 80]));
    if (Math.random() < 0.04) music.wind(time, eighth * 8);
    if (beat % 32 === 24 && Math.random() < 0.5) music.flute(time, pickRandom([63, 66, 69]), eighth * 6);
  },
  tension: false,
};
Object.assign(sfx, {
  voidIn: () => {
    tone(220, 1.2, 'sawtooth', 0.05, -180);
    noise(1.2, 0.12, 300, 'bandpass');
  },
  voidOut: () => {
    tone(180, 1, 'sine', 0.05, 400);
    noise(0.8, 0.08, 1200, 'bandpass');
  },
  demonOpen: () => {
    tone(60, 1.6, 'sawtooth', 0.08, -20);
    noise(1.4, 0.14, 500);
    setTimeout(() => tone(440, 0.6, 'triangle', 0.04, -200), 400);
  },
  scythe: () => {
    noise(0.18, 0.1, 2400, 'bandpass');
    tone(300, 0.15, 'sine', 0.03, -200);
  },
  hellShot: () => {
    noise(0.25, 0.1, 600);
    tone(120, 0.3, 'sawtooth', 0.05, -60);
  },
  boneShot: () => {
    noise(0.08, 0.06, 3200, 'highpass');
    tone(700, 0.08, 'triangle', 0.03, -300);
  },
});

/* ================================================= going through a rift and coming back */
// Arriving in or leaving the void, the player cannot be hurt for this many steps.
const VOID_ARRIVAL_INVULNERABLE_STEPS = 60;
const VOID_ENTER_SHAKE = 5;
// Share of the layer's spiders and wolves that follow into the void.
const VOID_FOE_KEEP_CHANCE = 0.4;
function enterVoid(returnDirection) {
  if (inVoid || state !== 'play') return;
  state = 'trans';
  player.vx = 0;
  player.vy = 0;
  sfx.voidIn();
  shake = Math.max(shake, VOID_ENTER_SHAKE);
  irisClose(player.x + player.w / 2, player.y + player.h / 2, 40, () => {
    resetAtmosphere();
    voidSnap = snapWorld();
    voidBack = { x: player.x, y: player.y, d: returnDirection };
    inVoid = true;
    genLevel(level);
    const { sx, fy } = buildVoidTunnel();
    clearMovingThings();
    fishSpots = {};
    ropes = pendingRopes.slice();
    levelTime = 0;
    player.x = sx * TILE_SIZE + TILE_SIZE - player.w / 2;
    player.y = fy * TILE_SIZE - player.h - 0.01;
    player.vx = 0;
    player.vy = 0;
    player.peak = player.y;
    player.climb = null;
    player.inv = VOID_ARRIVAL_INVULNERABLE_STEPS;
    player.safeFall = true;
    player.line = null;
    door = { x: -999, y: -999, w: 0, h: 0 };
    placeDemonChest(sx);
    foes = foes.filter(
      foe => !(foe.type === 'spider' || foe.type === 'wolf') || Math.random() < VOID_FOE_KEEP_CHANCE
    );
    cam.x = player.x - viewWidth / 2;
    cam.y = player.y - viewHeight / 2;
    clampCam();
    state = 'play';
    showToast(t('voidTitle'), t('voidSub'), t('voidKick'));
    Music.play('void');
    irisOpen(player.x + 5, player.y + 20, 50);
  });
}
function exitVoid() {
  if (!inVoid || state !== 'play') return;
  state = 'trans';
  sfx.voidOut();
  irisClose(player.x + player.w / 2, player.y + player.h / 2, 40, () => {
    resetAtmosphere();
    restoreWorld(voidSnap);
    inVoid = false;
    demon = null;
    player.x = voidBack.x;
    player.y = voidBack.y;
    player.vx = 0;
    player.vy = 0;
    player.climb = null;
    player.inv = VOID_ARRIVAL_INVULNERABLE_STEPS;
    player.peak = player.y;
    if (voidBack.d) voidBack.d.dead = true;
    voidSnap = null;
    cam.x = player.x - viewWidth / 2;
    cam.y = player.y - viewHeight / 2;
    clampCam();
    state = 'play';
    floatText(player.x + 5, player.y - 10, t('voidBack'), '#d8a0ff');
    Music.play(levelTrack());
    irisOpen(player.x + 5, player.y + 8, 46);
  });
}
// The chest goes on the free floor spot farthest from the tunnel start, of this many random tries.
const DEMON_CHEST_TRIES = 2500;
function placeDemonChest(tunnelStartX) {
  let best = null,
    bestDistance = 0;
  for (let attempt = 0; attempt < DEMON_CHEST_TRIES; attempt++) {
    const x = 2 + Math.floor(Math.random() * (MAP_WIDTH - 5)),
      y = 6 + Math.floor(Math.random() * (MAP_HEIGHT - 9));
    if (
      grid[tileIndex(x, y)] !== AIR ||
      grid[tileIndex(x + 1, y)] !== AIR ||
      !isSolid(x, y + 1) ||
      !isSolid(x + 1, y + 1) ||
      grid[tileIndex(x, y - 1)] !== AIR ||
      isWater(x, y)
    )
      continue;
    const distance = Math.hypot(x - tunnelStartX, y - 6);
    if (distance > bestDistance) {
      bestDistance = distance;
      best = { x, y };
    }
  }
  if (!best) best = { x: tunnelStartX + 3, y: 8 };
  demon = { tx: best.x, ty: best.y, open: false };
  decos.push({ tx: best.x, ty: best.y, k: 'demonchest', sx: 0, sy: 1 });
  protectedTiles[tileIndex(best.x, best.y)] = 1;
  protectedTiles[tileIndex(best.x + 1, best.y)] = 1;
}
// The demon chest gives one of the demon weapons the player does not have yet, with souls to fire
// it; once they have all three it gives cursed gold. The way back opens after a moment.
const DEMON_WEAPONS = ['scythe', 'hellgun', 'bonebow'];
const DEMON_CHEST_SOULS = 12;
const CURSED_GOLD = 3000;
const CURSED_GOLD_RARITY = 3;
const DEMON_CHEST_SHAKE = 10;
const DEMON_CHEST_FLASH_TILES = 8;
const PORTAL_NOTE_DELAY_MS = 900;
function openDemon() {
  if (!demon || demon.open) return;
  demon.open = true;
  sfx.demonOpen();
  shake = Math.max(shake, DEMON_CHEST_SHAKE);
  const x = demon.tx * TILE_SIZE + 16,
    y = demon.ty * TILE_SIZE + 8;
  particle(x, y, ['#ff2a3a', '#2a0008', '#ff8a3a', '#fff1b0'], 50, 3, 60, -0.02, 2);
  flashes.push({ x, y, life: 30, max: 30, r: DEMON_CHEST_FLASH_TILES * TILE_SIZE });
  const left = DEMON_WEAPONS.filter(weapon => !player.weapons.includes(weapon));
  if (left.length) {
    const weapon = pickRandom(left);
    giveWeapon(weapon);
    if (player.wdur) delete player.wdur[weapon];
    player.souls = (player.souls || 0) + DEMON_CHEST_SOULS;
    renderHotbar();
    showSlotName();
    rareFx({ r: RARE_FX_BIG_RARITY, n: WEAPONS[weapon].n, v: 0 });
  } else {
    addMoney(CURSED_GOLD, x, y - 10, '#ff8a8a');
    rareFx({
      r: CURSED_GOLD_RARITY,
      n: { en: 'A heap of cursed gold', fi: 'Kasa kirottua kultaa' },
      v: CURSED_GOLD,
    });
  }
  // the way back opens beside the chest
  let portalX = demon.tx + 3;
  if (!(grid[tileIndex(portalX, demon.ty)] === AIR && isSolid(portalX, demon.ty + 1))) portalX = demon.tx - 2;
  if (!(grid[tileIndex(portalX, demon.ty)] === AIR)) portalX = demon.tx;
  decos.push({ tx: portalX, ty: demon.ty, k: 'vportal', sx: 0, sy: 0, born: frame });
  setTimeout(
    () => floatText(portalX * TILE_SIZE + 8, demon.ty * TILE_SIZE - 14, t('voidOpen'), '#d8a0ff'),
    PORTAL_NOTE_DELAY_MS
  );
}
// The player can step into a rift or portal, or open the two-tile-wide demon chest, within this reach.
const PORTAL_REACH_X = TILE_SIZE;
const PORTAL_REACH_Y = 1.4 * TILE_SIZE;
const DEMON_CHEST_REACH_X = 1.6 * TILE_SIZE;
const DEMON_CHEST_REACH_Y = 1.3 * TILE_SIZE;
// Whether (x, y) is within reach of a point given in pixels from the decoration's tile corner.
function isNearDeco(deco, offsetX, offsetY, x, y, reachX, reachY) {
  return (
    Math.abs(deco.tx * TILE_SIZE + offsetX - x) < reachX &&
    Math.abs(deco.ty * TILE_SIZE + offsetY - y) < reachY
  );
}
function voidHint(figure, cx) {
  const cy = figure.y + figure.h / 2;
  for (const deco of decos) {
    if (deco.dead) continue;
    if (deco.k === 'rift' && !inVoid && isNearDeco(deco, 8, 4, cx, cy, PORTAL_REACH_X, PORTAL_REACH_Y)) {
      if (hit.act || hit.up) enterVoid(deco);
      return isCoarsePointer ? t('hintRiftT') : t('hintRift');
    }
    if (deco.k === 'vportal' && isNearDeco(deco, 8, 4, cx, cy, PORTAL_REACH_X, PORTAL_REACH_Y)) {
      if (hit.act || hit.up) exitVoid();
      return isCoarsePointer ? t('hintBackT') : t('hintBack');
    }
    if (
      deco.k === 'demonchest' &&
      demon &&
      !demon.open &&
      isNearDeco(deco, 16, 8, cx, cy, DEMON_CHEST_REACH_X, DEMON_CHEST_REACH_Y)
    ) {
      if (hit.act) openDemon();
      return isCoarsePointer ? t('hintDemonT') : t('hintDemon');
    }
  }
  return '';
}
// Every VOID_SOUND_INTERVAL steps a far-off sound may play.
const VOID_SOUND_INTERVAL = 600;
const VOID_SOUND_CHANCE = 0.6;
function updateVoid() {
  if (!inVoid) return;
  updateTentacles();
  if (frame % 3 === 0)
    parts.push({
      x: cam.x + Math.random() * viewWidth,
      y: cam.y + viewHeight + 4,
      vx: rand(-0.2, 0.2),
      vy: -rand(0.3, 0.8),
      life: 180,
      max: 180,
      col: pickRandom(['rgba(255,80,60,.5)', 'rgba(120,110,110,.5)', 'rgba(40,30,30,.6)']),
      g: -0.001,
      sz: 1,
    });
  if (frame % VOID_SOUND_INTERVAL === 0 && Math.random() < VOID_SOUND_CHANCE)
    pickRandom([sfx.whisper, sfx.farScream, sfx.musicbox])();
}
function voidOverlay() {
  if (!inVoid) return;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const gradient = ctx.createRadialGradient(
    gameCanvas.width / 2,
    gameCanvas.height / 2,
    gameCanvas.height * 0.12,
    gameCanvas.width / 2,
    gameCanvas.height / 2,
    gameCanvas.width * 0.62
  );
  const pulse = 0.06 * Math.sin(frame * 0.03);
  gradient.addColorStop(0, `rgba(40,0,8,${0.22 + pulse})`);
  gradient.addColorStop(0.6, 'rgba(16,0,4,.7)');
  gradient.addColorStop(1, 'rgba(0,0,0,.92)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, gameCanvas.width, gameCanvas.height);
}
/* decorations of the other side, filled in by spawnDeep when inVoid */
function spawnVoidDecor(gen) {
  const { randomInt, isAirOverFloor } = gen;
  const put = (kind, wall, count) => {
    let placed = 0;
    for (let attempt = 0; attempt < 900 && placed < count; attempt++) {
      const x = randomInt(2, MAP_WIDTH - 3),
        y = randomInt(3, MAP_HEIGHT - 3);
      if (grid[tileIndex(x, y)] !== AIR || protectedTiles[tileIndex(x, y)] || isWater(x, y)) continue;
      if (wall === 'floor') {
        if (!isAirOverFloor(x, y)) continue;
        decos.push({ tx: x, ty: y, k: kind, sx: 0, sy: 1, v: randomInt(0, 3), txt: randomInt(0, 8) });
        placed++;
      } else if (wall === 'ceil') {
        if (!isSolid(x, y - 1)) continue;
        decos.push({ tx: x, ty: y, k: kind, sx: 0, sy: -1, v: 1 + randomInt(0, 2), txt: 0 });
        placed++;
      } else {
        const wallSide = isSolid(x - 1, y) ? -1 : isSolid(x + 1, y) ? 1 : 0;
        if (!wallSide) continue;
        decos.push({ tx: x, ty: y, k: kind, sx: wallSide, sy: 0, v: randomInt(0, 3), txt: randomInt(0, 8) });
        placed++;
      }
    }
  };
  put('blood', 'wall', 14);
  put('hand', 'wall', 8);
  put('scrawl', 'wall', 8);
  put('eyes', 'wall', 34);
  put('bigeye', 'wall', 8);
  put('vein', 'wall', 22);
  put('chain', 'ceil', 8);
  put('skulls', 'floor', 10);
  put('bones', 'floor', 8);
  put('tally', 'wall', 4);
  spawnTentacles(randomInt);
}

/* ================================================= demon weapons */
Object.assign(WEAPONS, {
  scythe: { n: { en: 'Soul scythe', fi: 'Sieluviikate' }, ic: 'scythe', cd: 26 },
  hellgun: { n: { en: 'Hellfire revolver', fi: 'Helvetinliekki' }, ic: 'hellgun', cd: 30, am: 'souls' },
  bonebow: { n: { en: 'Bone bow', fi: 'Luujousi' }, ic: 'bonebow', cd: 18, am: 'souls' },
});
ICON.souls = pixIcon(paint => {
  paint(3, 7, 3, 6, '#8a3aff');
  paint(4, 5, 1, 2, '#c87aff');
  paint(7, 4, 3, 9, '#b05aff');
  paint(8, 2, 1, 2, '#e8b0ff');
  paint(11, 8, 2, 5, '#7a2ad8');
  paint(8, 5, 1, 3, '#fff');
  paint(3, 13, 10, 1, '#3a1a4a');
});
Object.assign(STR.en, { soulsW: 'soul shards', noSouls: 'No soul shards' });
Object.assign(STR.fi, { soulsW: 'sielusirpaletta', noSouls: 'Ei sielusirpaleita' });
ICON.scythe = pixIcon(paint => {
  paint(3, 3, 2, 12, '#3a2a2a');
  paint(4, 2, 8, 2, '#c8c8d8');
  paint(10, 3, 3, 2, '#c8c8d8');
  paint(12, 5, 2, 2, '#e8e8f8');
  paint(3, 12, 2, 2, '#a02a3a');
});
ICON.hellgun = pixIcon(paint => {
  paint(2, 6, 10, 3, '#2a1a1a');
  paint(10, 6, 3, 2, '#5a1010');
  paint(3, 8, 3, 5, '#4a1a10');
  paint(6, 8, 3, 2, '#ff3a2a');
  paint(12, 5, 2, 1, '#ff8a3a');
});
ICON.bonebow = pixIcon((paint, context) => {
  context.strokeStyle = '#e8e0d0';
  context.lineWidth = 2;
  context.beginPath();
  context.arc(5, 8, 6, -1.2, 1.2);
  context.stroke();
  paint(10, 2, 1, 12, 'rgba(200,40,60,.8)');
  paint(4, 7, 3, 2, '#a02a3a');
});
const DEMON_FIRE = {
  scythe: (aim, cx) => {
    const wielder = player;
    wielder.wcd = WEAPONS.scythe.cd;
    wielder.scy = 14;
    sfx.scythe();
    hitStuff(
      {
        x: wielder.face > 0 ? wielder.x + wielder.w - 4 : wielder.x - 38,
        y: wielder.y - 12,
        w: 42,
        h: wielder.h + 16,
      },
      6,
      cx,
      'whip'
    );
    startMelee(wielder.face, 40, 6, 'whip');
    for (let k = 0; k < 10; k++)
      parts.push({
        x: cx + wielder.face * rand(6, 26),
        y: wielder.y + rand(-8, 10),
        vx: wielder.face * rand(0.5, 1.5),
        vy: rand(-0.5, 0.5),
        life: 16,
        max: 16,
        col: pickRandom(['#c87aff', '#ff3a6a', '#2a0018']),
        g: 0,
        sz: 1,
      });
  },
  hellgun: (aim, cx) => {
    const shooter = player,
      aimCos = Math.cos(aim.ang),
      aimSin = Math.sin(aim.ang);
    shooter.wcd = WEAPONS.hellgun.cd;
    shots.push({
      x: cx + aimCos * 9,
      y: shooter.y + 6 + aimSin * 9,
      vx: aimCos * 6.5,
      vy: aimSin * 6.5,
      g: 0,
      dmg: 6,
      k: 'hell',
      life: 90,
    });
    sfx.hellShot();
    shake = Math.max(shake, 3);
    flashes.push({ x: cx + aimCos * 9, y: shooter.y + 6 + aimSin * 9, life: 6, max: 6, r: 3 * TILE_SIZE });
  },
  bonebow: (aim, cx) => {
    const shooter = player,
      aimCos = Math.cos(aim.ang),
      aimSin = Math.sin(aim.ang);
    shooter.wcd = WEAPONS.bonebow.cd;
    shots.push({
      x: cx + aimCos * 9,
      y: shooter.y + 6 + aimSin * 9,
      vx: aimCos * 11,
      vy: aimSin * 11,
      g: 0.01,
      dmg: 5,
      k: 'bone',
      life: 150,
    });
    sfx.boneShot();
  },
};
function hellBurst(x, y) {
  particle(x, y, ['#ff3a2a', '#ff8a3a', '#2a0008'], 18, 2.4, 30, 0.05, 1.5);
  sfx.knock();
  for (const foe of foes)
    if (!foe.dead && Math.hypot(foe.x + foe.w / 2 - x, foe.y + foe.h / 2 - y) < 2.3 * TILE_SIZE)
      damageFoe(foe, 3, x, 'ranged');
}
const DEMON_DRAW = {
  scythe: wielder => {
    const swingShare = wielder.scy > 0 ? (14 - wielder.scy) / 14 : 0;
    ctx.rotate(-1.2 + swingShare * 2.4);
    fillRect(0, -1, 3, 3, '#e2b48a');
    fillRect(2, -0.5, 14, 1.6, '#3a2a2a');
    ctx.fillStyle = '#d8d8e8';
    ctx.beginPath();
    ctx.moveTo(15, -1);
    ctx.quadraticCurveTo(12, -10, 4, -11);
    ctx.quadraticCurveTo(10, -6, 13, 0);
    ctx.fill();
    if (wielder.scy > 0) {
      ctx.strokeStyle = 'rgba(200,120,255,.6)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 15, -0.6, 0.6);
      ctx.stroke();
    }
  },
  hellgun: wielder => {
    fillRect(2, -1, 8, 2, '#2a1a1a');
    fillRect(2, 0, 2, 3, '#4a1a10');
    fillRect(9, -1, 2, 1, '#5a1010');
    fillRect(5, -1, 2, 1, '#ff3a2a');
    if (wielder.wcd > 28) fillRect(11, -2, 3, 3, '#ff6a2a');
  },
  bonebow: wielder => {
    ctx.strokeStyle = '#e8e0d0';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(3, 0, 6, -1.25, 1.25);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(220,60,80,.8)';
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(4.9, -5.7);
    ctx.lineTo(wielder.wcd > 14 ? 4.9 : 2, 0);
    ctx.lineTo(4.9, 5.7);
    ctx.stroke();
  },
};
function drawDemonShot(shot) {
  if (shot.k === 'hell') {
    ctx.fillStyle = '#ff3a2a';
    ctx.beginPath();
    ctx.arc(shot.x, shot.y, 2.5, 0, 7);
    ctx.fill();
    fillRect(shot.x - 1, shot.y - 1, 2, 2, '#fff1b0');
    if (frame % 2 === 0)
      parts.push({
        x: shot.x,
        y: shot.y,
        vx: rand(-0.2, 0.2),
        vy: -0.2,
        life: 12,
        max: 12,
        col: '#ff6a2a',
        g: -0.01,
        sz: 1,
      });
    return true;
  }
  if (shot.k === 'bone') {
    const angle = Math.atan2(shot.vy, shot.vx);
    ctx.save();
    ctx.translate(shot.x, shot.y);
    ctx.rotate(angle);
    fillRect(-9, -0.5, 9, 1, '#e8e0d0');
    fillRect(0, -1, 2, 2, '#c8c0b0');
    fillRect(-10, -1.5, 2, 1, '#a02a3a');
    fillRect(-10, 0.5, 2, 1, '#a02a3a');
    ctx.restore();
    return true;
  }
  return false;
}

/* ================================================= wooden blocks */
TILE_TEXTURES[PLANK] = [0, 1, 2, 3].map(variant =>
  makeTexture((setPixel, random) => {
    for (let y = 0; y < TILE_SIZE; y++)
      for (let x = 0; x < TILE_SIZE; x++) {
        const row = Math.floor(y / 4),
          baseColor = [142, 98, 56];
        setPixel(x, y, varyColor(baseColor, random, 6));
        if (y % 4 === 3) setPixel(x, y, [84, 56, 30]);
        if ((x + row * 5 + variant * 3) % 11 === 0) setPixel(x, y, [96, 64, 34]);
      }
    setPixel(2, 1, [60, 44, 30]);
    setPixel(13, 9, [60, 44, 30]);
  }, 1900 + variant)
);
TILE_BREAK_COLORS[PLANK] = ['#9a6a3a', '#6b4426', '#c49a62'];
function placePlank(src, cx) {
  const builder = player;
  if (!(builder.planks > 0)) return false;
  let tx, ty;
  if (src === 'mouse' && mouse.seen) {
    const cursor = mouseWorld();
    if (Math.hypot(cursor.x - cx, cursor.y - (builder.y + builder.h / 2)) > 4.5 * TILE_SIZE) return false;
    tx = Math.floor(cursor.x / TILE_SIZE);
    ty = Math.floor(cursor.y / TILE_SIZE);
  } else if (held.up || held.down || (typeof gamepad !== 'undefined' && gamepad.aim !== null)) {
    const aim = keyAim();
    tx = aim.tx;
    ty = aim.ty;
  } else {
    tx = Math.floor((cx + builder.face * 12) / TILE_SIZE);
    ty = Math.floor((builder.y + builder.h + 2) / TILE_SIZE);
    if (isSolid(tx, ty)) ty = Math.floor((builder.y + builder.h - 3) / TILE_SIZE);
  }
  if (
    tx < 1 ||
    ty < 1 ||
    tx >= MAP_WIDTH - 1 ||
    ty >= MAP_HEIGHT - 1 ||
    grid[tileIndex(tx, ty)] !== AIR ||
    protectedTiles[tileIndex(tx, ty)]
  )
    return false;
  const box = { x: tx * TILE_SIZE, y: ty * TILE_SIZE, w: TILE_SIZE, h: TILE_SIZE };
  if (overlap(box, builder) || foes.some(foe => !foe.dead && overlap(box, foe))) return false;
  grid[tileIndex(tx, ty)] = PLANK;
  tileDamage[tileIndex(tx, ty)] = 0;
  builder.planks--;
  sfx.knock();
  particle(tx * TILE_SIZE + 8, ty * TILE_SIZE + 8, ['#9a6a3a', '#c49a62'], 6, 1, 14, 0.1, 1);
  renderHotbar();
  return true;
}
ICON.plank = pixIcon(paint => {
  for (let y = 3; y < 13; y += 4) {
    paint(2, y, 12, 3, '#9a6a3a');
    paint(2, y, 12, 1, '#c49a62');
    paint(2, y + 3, 12, 1, '#5a3a20');
  }
  paint(4, 4, 1, 1, '#3a2614');
  paint(11, 8, 1, 1, '#3a2614');
});

/* ================================================= the main trader's shop: candles, herbs, bones and smoke */
TILE_TEXTURES[SHOP_WALL] = [0, 1, 2, 3].map(variant =>
  makeTexture((setPixel, random) => {
    for (let y = 0; y < TILE_SIZE; y++)
      for (let x = 0; x < TILE_SIZE; x++) {
        const log = Math.floor(y / 5),
          edge = y % 5 === 4;
        setPixel(x, y, edge ? [30, 20, 14] : varyColor([74 + log * 6, 50 + log * 3, 32], random, 6));
      }
    if (variant === 1) for (let k = 0; k < 5; k++) setPixel(3 + k * 2, 7, [150, 40, 30]);
    if (variant === 2) {
      setPixel(6, 2, [200, 180, 140]);
      setPixel(7, 2, [200, 180, 140]);
      setPixel(6, 3, [40, 30, 20]);
    }
  }, 2100 + variant)
);
BRICK_BACKGROUNDS[0] = makeTexture((setPixel, random) => {
  for (let y = 0; y < TILE_SIZE; y++)
    for (let x = 0; x < TILE_SIZE; x++)
      setPixel(x, y, varyColor(x % 8 === 0 ? [34, 24, 18] : [52, 36, 26], random, 5));
  for (let k = 0; k < 3; k++) setPixel(4 + k * 3, 5 + k, [120, 40, 30]);
}, 2200);
BRICK_BACKGROUNDS[1] = makeTexture((setPixel, random) => {
  for (let y = 0; y < TILE_SIZE; y++)
    for (let x = 0; x < TILE_SIZE; x++)
      setPixel(x, y, varyColor(x % 8 === 0 ? [34, 24, 18] : [48, 34, 24], random, 5));
  setPixel(9, 9, [150, 130, 90]);
  setPixel(10, 9, [150, 130, 90]);
}, 2201);
function drawShamanDeco(deco) {
  const x = deco.tx * TILE_SIZE,
    y = deco.ty * TILE_SIZE,
    variant = deco.v || 0,
    sway = Math.sin(frame * 0.03 + deco.tx);
  switch (deco.k) {
    case 'herbs': {
      for (let i = 0; i < 3; i++) {
        const hookX = x + 3 + i * 5,
          len = 6 + ((i + variant) % 3) * 2,
          swingOffset = Math.round(sway * (i - 1) * 0.5);
        fillRect(hookX, y, 1, 3, '#6a5030');
        fillRect(
          hookX - 1 + swingOffset,
          y + 3,
          3,
          len,
          ['#5a6a30', '#7a6a3a', '#4a5a2a'][(i + variant) % 3]
        );
        fillRect(hookX + swingOffset, y + 3 + len, 1, 2, '#8a7a40');
      }
      break;
    }
    case 'chimes': {
      for (let i = 0; i < 4; i++) {
        const cx = x + 3 + i * 3,
          len = 5 + (i % 2) * 3,
          swingOffset = Math.round(Math.sin(frame * 0.05 + i) * 0.8);
        fillRect(cx, y, 1, len, '#5a4a3a');
        fillRect(cx - 1 + swingOffset, y + len, 2, 3, '#e8e0d0');
      }
      break;
    }
    case 'mask': {
      fillRect(x + 3, y + 1, 10, 13, '#7a4a24');
      fillRect(x + 4, y + 2, 8, 11, '#a86a34');
      fillRect(x + 5, y + 5, 2, 2, '#1a0a04');
      fillRect(x + 9, y + 5, 2, 2, '#1a0a04');
      fillRect(x + 7, y + 8, 2, 2, '#5a2a14');
      fillRect(x + 5, y + 11, 6, 1, '#e8e0d0');
      fillRect(x + 2, y + 3, 1, 6, '#c84a2a');
      fillRect(x + 13, y + 3, 1, 6, '#2a6ac8');
      fillRect(x + 7, y, 2, 2, '#e8c050');
      break;
    }
    case 'potions': {
      fillRect(x, y + 12, 16, 2, '#5a3a20');
      for (let i = 0; i < 4; i++) {
        const color = ['#4ad06a', '#c84ad8', '#3a8ae8', '#e8a83a'][(i + variant) % 4];
        fillRect(x + 1 + i * 4, y + 7 + (i % 2), 3, 5 - (i % 2), color);
        fillRect(x + 2 + i * 4, y + 5 + (i % 2), 1, 2, '#d8d0c0');
      }
      break;
    }
    case 'bigplant': {
      for (let k = 0; k < 7; k++) {
        const angle = -1.3 + k * 0.43 + sway * 0.08,
          length = 10 + (k % 3) * 3;
        ctx.strokeStyle = k % 2 ? '#3a7a3a' : '#4a9a42';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + 8, y + 12);
        ctx.quadraticCurveTo(
          x + 8 + Math.sin(angle) * length * 0.5,
          y + 12 - length * 0.7,
          x + 8 + Math.sin(angle) * length,
          y + 12 - Math.cos(angle) * length
        );
        ctx.stroke();
      }
      fillRect(x + 4, y + 11, 8, 5, '#8a4a2a');
      fillRect(x + 4, y + 11, 8, 1, '#a86a3a');
      break;
    }
    case 'skullcandle': {
      fillRect(x + 4, y + 9, 8, 6, '#d8d0c0');
      fillRect(x + 5, y + 11, 2, 2, '#1a1410');
      fillRect(x + 9, y + 11, 2, 2, '#1a1410');
      fillRect(x + 6, y + 14, 4, 1, '#b8b0a0');
      fillRect(x + 7, y + 5, 2, 4, '#e8e0c8');
      const flicker = Math.sin(frame * 0.3 + deco.tx);
      fillRect(x + 7, y + 2 + (flicker > 0 ? 1 : 0), 2, 3, '#ffb347');
      fillRect(x + 7, y + 2, 1, 1, '#fff1b0');
      break;
    }
    case 'drum': {
      fillRect(x + 3, y + 8, 10, 8, '#8a4a2a');
      fillRect(x + 2, y + 7, 12, 2, '#e0d0b0');
      for (let i = 0; i < 4; i++) fillRect(x + 3 + i * 3, y + 10, 1, 5, '#3a2614');
      break;
    }
    case 'incense': {
      fillRect(x + 6, y + 13, 4, 3, '#5a3a20');
      fillRect(x + 7, y + 8, 1, 5, '#3a2a1a');
      fillRect(x + 7, y + 7, 1, 1, '#ff6a2a');
      if (frame % 6 === 0)
        parts.push({
          x: x + 7.5,
          y: y + 6,
          vx: Math.sin(frame * 0.05) * 0.15,
          vy: -0.35,
          life: 80,
          max: 80,
          col: 'rgba(200,190,210,.35)',
          g: -0.002,
          sz: 2,
        });
      break;
    }
    case 'crystals': {
      for (let i = 0; i < 3; i++) {
        const cx = x + 4 + i * 4,
          h = 5 + ((i * 3 + variant) % 4);
        ctx.fillStyle = ['#c88aff', '#7ae8ff', '#ff8ad8'][(i + variant) % 3];
        ctx.beginPath();
        ctx.moveTo(cx - 1.5, y + 16);
        ctx.lineTo(cx + 1.5, y + 16);
        ctx.lineTo(cx, y + 16 - h);
        ctx.fill();
      }
      break;
    }
    default:
      return false;
  }
  return true;
}
function drawVoidDeco(deco) {
  const x = deco.tx * TILE_SIZE,
    y = deco.ty * TILE_SIZE;
  switch (deco.k) {
    case 'eyes': {
      drawStareEye(deco, x, y, false);
      break;
    }
    case 'bigeye': {
      drawStareEye(deco, x, y, true);
      break;
    }
    case 'vein': {
      drawVein(deco, x, y);
      break;
    }
    case 'tentacle': {
      drawTentacle(deco);
      break;
    }
    case 'chain': {
      const linkCount = (deco.v || 1) * 4 + 2,
        swayOffset = Math.sin(frame * 0.02 + deco.tx) * 1.5;
      for (let k = 0; k < linkCount; k++)
        fillRect(
          Math.round(x + 7 + (swayOffset * k) / linkCount),
          y + k * 4,
          2,
          3,
          k % 2 ? '#4a4a52' : '#6a6a74'
        );
      fillRect(Math.round(x + 6 + swayOffset), y + linkCount * 4, 4, 3, '#5a5a64');
      break;
    }
    case 'demonchest': {
      const opened = demon && demon.open,
        glow = 0.6 + 0.4 * Math.sin(frame * 0.08);
      fillRect(x + 1, y + 5, 30, 11, '#1a0a0c');
      fillRect(x + 2, y + 6, 28, 9, '#2a1014');
      fillRect(x, y + 15, 32, 1, '#0a0406');
      for (let i = 0; i < 4; i++)
        fillRect(x + 4 + i * 7, y + 9, 3, 3, `rgba(255,${40 + i * 10},40,${glow.toFixed(2)})`);
      fillRect(x - 2, y + 1, 4, 4, '#d8d0c0');
      fillRect(x + 30, y + 1, 4, 4, '#d8d0c0');
      fillRect(x - 3, y - 1, 2, 3, '#d8d0c0');
      fillRect(x + 33, y - 1, 2, 3, '#d8d0c0');
      if (opened) {
        fillRect(x + 2, y - 4, 28, 4, '#2a1014');
        fillRect(x + 4, y - 2, 24, 2, '#ff3a2a');
      } else {
        fillRect(x + 1, y + 2, 30, 4, '#3a141a');
        fillRect(x + 1, y + 2, 30, 1, '#5a1a22');
        fillRect(x + 14, y + 4, 4, 4, '#c8a030');
        fillRect(x + 15, y + 5, 2, 2, '#ff3a2a');
      }
      break;
    }
    case 'vportal': {
      const pulse = Math.sin(frame * 0.09),
        age = Math.min(1, (frame - (deco.born || 0)) / 40);
      ctx.save();
      ctx.translate(x + 8, y + 2);
      ctx.scale(age, age);
      for (let k = 3; k > 0; k--) {
        ctx.fillStyle = ['', 'rgba(255,255,255,.8)', 'rgba(220,140,255,.6)', 'rgba(120,60,220,.45)'][k];
        ctx.beginPath();
        ctx.ellipse(0, 0, 3 + k * 2.5 + pulse, 8 + k * 3.5 + pulse, 0, 0, 7);
        ctx.fill();
      }
      ctx.restore();
      if (frame % 4 === 0) {
        const angle = Math.random() * 7;
        parts.push({
          x: x + 8 + Math.cos(angle) * 14,
          y: y + 2 + Math.sin(angle) * 18,
          vx: -Math.cos(angle) * 0.6,
          vy: -Math.sin(angle) * 0.7,
          life: 22,
          max: 22,
          col: '#e8b0ff',
          g: 0,
          sz: 1,
        });
      }
      break;
    }
    default:
      return false;
  }
  return true;
}
function voidLight(hole, glows) {
  for (const deco of decos) {
    if (deco.dead) continue;
    const x = deco.tx * TILE_SIZE + 8,
      y = deco.ty * TILE_SIZE + 8;
    if (deco.k === 'skullcandle') {
      const flicker = 1 + Math.sin(frame * 0.3 + deco.tx) * 0.08;
      hole(x, y - 4, 2 * TILE_SIZE * flicker, 0.8);
      glows.push([x, y - 4, 1.5 * TILE_SIZE, 'rgba(255,150,60,.22)']);
    } else if (deco.k === 'incense') {
      hole(x, y - 2, 0.9 * TILE_SIZE, 0.4);
    } else if (deco.k === 'crystals') {
      hole(x, y + 2, 1.4 * TILE_SIZE, 0.5);
      glows.push([x, y + 2, TILE_SIZE, 'rgba(200,130,255,.18)']);
    } else if (deco.k === 'mask' && (frame >> 5) % 5 !== 0) {
      glows.push([x, y - 2, 0.8 * TILE_SIZE, 'rgba(255,200,90,.2)']);
    } else if (deco.k === 'demonchest') {
      hole(x + 8, y, 3 * TILE_SIZE, 0.75);
      glows.push([x + 8, y, 2.4 * TILE_SIZE, 'rgba(255,40,60,.25)']);
    } else if (deco.k === 'vportal') {
      hole(x, y - 6, 3.2 * TILE_SIZE, 0.85);
      glows.push([x, y - 6, 2.4 * TILE_SIZE, 'rgba(200,120,255,.3)']);
    } else if (deco.k === 'eyes' || deco.k === 'bigeye') {
      glows.push([x, y - 2, (deco.k === 'bigeye' ? 1 : 0.5) * TILE_SIZE, 'rgba(255,60,40,.12)']);
    }
  }
}

/* ================================================= the walls of the other side: staring eyes, veins and reaching tentacles */
// Up to this many tentacles grow from walls, floors and ceilings, at least TENTACLE_SPACING tiles
// apart (counted along the grid), from this many random tries.
const TENTACLE_TRIES = 3000;
const MAX_TENTACLES = 34;
const TENTACLE_SPACING = 3;
// A tentacle is 16 to 32 pixels long at rest and waits up to this many steps before its first reach.
const TENTACLE_MIN_LENGTH = 16;
const TENTACLE_EXTRA_LENGTH = 16;
const TENTACLE_FIRST_REST = 200;
function spawnTentacles(randomInt) {
  let placed = 0;
  for (let attempt = 0; attempt < TENTACLE_TRIES && placed < MAX_TENTACLES; attempt++) {
    const x = randomInt(2, MAP_WIDTH - 3),
      y = randomInt(3, MAP_HEIGHT - 3);
    if (grid[tileIndex(x, y)] !== AIR || protectedTiles[tileIndex(x, y)] || isWater(x, y)) continue;
    let wallSideX = 0,
      wallSideY = 0;
    if (isSolid(x - 1, y)) wallSideX = -1;
    else if (isSolid(x + 1, y)) wallSideX = 1;
    else if (isSolid(x, y - 1)) wallSideY = -1;
    else if (isSolid(x, y + 1)) wallSideY = 1;
    else continue;
    if (
      decos.some(
        deco => deco.k === 'tentacle' && Math.abs(deco.tx - x) + Math.abs(deco.ty - y) < TENTACLE_SPACING
      )
    )
      continue;
    decos.push({
      tx: x,
      ty: y,
      k: 'tentacle',
      sx: wallSideX,
      sy: wallSideY,
      len: TENTACLE_MIN_LENGTH + randomInt(0, TENTACLE_EXTRA_LENGTH),
      ph: Math.random() * 99,
      reach: 0,
      cd: randomInt(0, TENTACLE_FIRST_REST),
      grab: 0,
    });
    placed++;
  }
}
function tentBase(tentacle) {
  const x = tentacle.tx * TILE_SIZE,
    y = tentacle.ty * TILE_SIZE;
  return tentacle.sx < 0
    ? [x, y + 8, 0]
    : tentacle.sx > 0
      ? [x + 16, y + 8, Math.PI]
      : tentacle.sy < 0
        ? [x + 8, y, Math.PI / 2]
        : [x + 8, y + 16, -Math.PI / 2];
}
// Fully reaching, a tentacle stretches to 1 + TENTACLE_STRETCH times its length.
const TENTACLE_STRETCH = 1.6;
function tentPts(tentacle) {
  const [baseX, baseY, ang] = tentBase(tentacle),
    segments = 12,
    time = frame * 0.035 + tentacle.ph,
    length = tentacle.len * (1 + tentacle.reach * TENTACLE_STRETCH),
    pts = [[baseX, baseY]];
  let x = baseX,
    y = baseY,
    angle = ang;
  const targetAngle = player
    ? Math.atan2(player.y + player.h / 2 - baseY, player.x + player.w / 2 - baseX)
    : ang;
  let turnToPlayer = targetAngle - ang;
  while (turnToPlayer > Math.PI) turnToPlayer -= 2 * Math.PI;
  while (turnToPlayer < -Math.PI) turnToPlayer += 2 * Math.PI;
  for (let i = 1; i <= segments; i++) {
    const share = i / segments;
    angle =
      ang +
      turnToPlayer * tentacle.reach * Math.min(1, share * 1.6) +
      Math.sin(time + i * 0.55) * 0.32 * share * (1 - tentacle.reach * 0.7) +
      Math.sin(time * 0.37 + tentacle.ph) * 0.25 * share;
    x += (Math.cos(angle) * length) / segments;
    y += (Math.sin(angle) * length) / segments;
    pts.push([x, y]);
  }
  return pts;
}
function drawTentacle(tentacle) {
  const pts = tentPts(tentacle),
    segments = pts.length - 1;
  tentacle.tip = pts[segments];
  for (let i = 0; i <= segments; i++) {
    const share = i / segments,
      w = Math.max(1, 4.2 * (1 - share) + 1),
      [x, y] = pts[i];
    ctx.fillStyle = '#24081a';
    ctx.beginPath();
    ctx.arc(x, y, w + 0.6, 0, 7);
    ctx.fill();
    ctx.fillStyle = tentacle.grab > 0 ? '#7a1a3a' : '#5a1a3e';
    ctx.beginPath();
    ctx.arc(x, y, w, 0, 7);
    ctx.fill();
    ctx.fillStyle = 'rgba(170,70,120,.6)';
    ctx.fillRect(x - w * 0.5, y - w * 0.7, w * 0.9, 1);
    if (i % 2 === 0 && i > 0 && i < segments) {
      ctx.fillStyle = 'rgba(240,170,190,.75)';
      ctx.fillRect(Math.round(x + w * 0.3), Math.round(y + w * 0.2), 1, 1);
    }
  }
  const [tx, ty] = pts[segments];
  if (tentacle.reach > 0.5) {
    ctx.fillStyle = 'rgba(255,90,90,.7)';
    ctx.fillRect(tx - 0.5, ty - 0.5, 1, 1);
  }
}
// A grabbed player is held this long unless they struggle free with this many presses.
const TENTACLE_HOLD_STEPS = 300;
const TENTACLE_STRUGGLES_TO_ESCAPE = 4;
// While held, the player is hurt once every this many steps.
const TENTACLE_SQUEEZE_STEPS = 120;
// After letting go or being hit, a tentacle rests this long before reaching again.
const TENTACLE_REST_AFTER_HOLD = 420;
const TENTACLE_REST_AFTER_HIT = 300;
// Each step a reaching tentacle stretches by this share, and curls back by the other.
const TENTACLE_GROW = 0.025;
const TENTACLE_SHRINK = 0.03;
const TENTACLE_HOLD_GROW = 0.05;
// It reaches for a player it can see within its full stretch plus this margin.
const TENTACLE_SIGHT_MARGIN = 12;
// The held player is pulled this share of the way to the tip each step; struggling free throws
// them off.
const TENTACLE_PULL = 0.25;
const TENTACLE_HOLD_SHAKE_INTERVAL = 20;
const TENTACLE_HOLD_SHAKE = 2;
const TENTACLE_GRAB_SHAKE = 3;
const TENTACLE_RELEASE_UP_SPEED = 2.5;
const TENTACLE_RELEASE_SIDE_SPEED = 2;
// It grabs when stretched past this share and the tip is within this margin of the player's body;
// a swing hurts it once it is stretched past the other share.
const TENTACLE_GRAB_REACH = 0.6;
const TENTACLE_GRAB_MARGIN = 3;
const TENTACLE_HITTABLE_REACH = 0.2;
// A reaching tentacle may whisper every so often.
const TENTACLE_WHISPER_REACH = 0.3;
const TENTACLE_WHISPER_INTERVAL = 90;
const TENTACLE_WHISPER_CHANCE = 0.15;

function updateTentacles() {
  if (!player) return;
  const playerCenterX = player.x + player.w / 2,
    playerCenterY = player.y + player.h / 2;
  for (const deco of decos) {
    if (deco.k !== 'tentacle' || deco.dead) continue;
    const [baseX, baseY] = tentBase(deco);
    if (deco.cd > 0) deco.cd--;
    if (deco.grab > 0) {
      tentacleHold(deco, baseX, baseY, playerCenterX, playerCenterY);
      continue;
    }
    tentacleReach(deco, baseX, baseY, playerCenterX, playerCenterY);
    if (deco.tip && tentacleCanGrab(deco, playerCenterX, playerCenterY)) tentacleGrab(deco, playerCenterX);
    if (melee && deco.tip && deco.reach > TENTACLE_HITTABLE_REACH) tentacleFlinchIfHit(deco);
  }
}
// Holding the player: pull them to the tip and squeeze now and then, until they struggle free or
// the hold runs out.
function tentacleHold(deco, baseX, baseY, playerCenterX, playerCenterY) {
  deco.grab--;
  deco.held = (deco.held || 0) + 1;
  if (deco.held % TENTACLE_SQUEEZE_STEPS === 0) {
    player.inv = 0;
    hurt(1, 'cTentacle');
    player.vx = 0;
    player.vy = 0;
  }
  deco.reach = Math.min(1, deco.reach + TENTACLE_HOLD_GROW);
  const [tipX, tipY] = deco.tip || [baseX, baseY];
  player.x += (tipX - player.w / 2 - player.x) * TENTACLE_PULL;
  player.y += (tipY - player.h / 2 - player.y) * TENTACLE_PULL;
  player.vx = 0;
  player.vy = 0;
  player.climb = null;
  if (frame % TENTACLE_HOLD_SHAKE_INTERVAL === 0) shake = Math.max(shake, TENTACLE_HOLD_SHAKE);
  if (hit.jump || hit.dig || hit.mdig || hit.weapon) {
    deco.struggle = (deco.struggle || 0) + 1;
    particle(playerCenterX, playerCenterY, ['#3a0a1a', '#7a1a3a'], 4, 1.2, 14, 0.1, 1);
  }
  if (deco.grab <= 0 || deco.struggle >= TENTACLE_STRUGGLES_TO_ESCAPE || player.dead) {
    deco.grab = 0;
    deco.struggle = 0;
    deco.cd = TENTACLE_REST_AFTER_HOLD;
    player.vy = -TENTACLE_RELEASE_UP_SPEED;
    player.vx = (playerCenterX < baseX ? -1 : 1) * TENTACLE_RELEASE_SIDE_SPEED;
    sfx.squish();
  }
}
// Stretch towards a player it can see within reach, or curl back; whisper now and then.
function tentacleReach(deco, baseX, baseY, playerCenterX, playerCenterY) {
  const distance = Math.hypot(playerCenterX - baseX, playerCenterY - baseY);
  const wantsPlayer =
    deco.cd <= 0 &&
    distance < deco.len * (1 + TENTACLE_STRETCH) + TENTACLE_SIGHT_MARGIN &&
    !player.dead &&
    state === 'play' &&
    hasLineOfSight(baseX, baseY, playerCenterX, playerCenterY);
  deco.reach = wantsPlayer
    ? Math.min(1, deco.reach + TENTACLE_GROW)
    : Math.max(0, deco.reach - TENTACLE_SHRINK);
  if (
    wantsPlayer &&
    deco.reach > TENTACLE_WHISPER_REACH &&
    frame % TENTACLE_WHISPER_INTERVAL === 0 &&
    Math.random() < TENTACLE_WHISPER_CHANCE &&
    sfx.whisper
  )
    sfx.whisper();
}
// A strong, stretched-out tentacle whose tip touches the player grabs them, unless the player is
// briefly invulnerable or another tentacle already holds them.
function tentacleCanGrab(deco, playerCenterX, playerCenterY) {
  const [tipX, tipY] = deco.tip;
  return (
    !deco.weak &&
    deco.reach > TENTACLE_GRAB_REACH &&
    !(player.inv > 0) &&
    Math.abs(tipX - playerCenterX) < player.w / 2 + TENTACLE_GRAB_MARGIN &&
    Math.abs(tipY - playerCenterY) < player.h / 2 + TENTACLE_GRAB_MARGIN &&
    !decos.some(other => other.k === 'tentacle' && other.grab > 0)
  );
}
function tentacleGrab(deco, playerCenterX) {
  deco.grab = TENTACLE_HOLD_STEPS;
  deco.held = 0;
  deco.struggle = 0;
  shake = Math.max(shake, TENTACLE_GRAB_SHAKE);
  sfx.chomp && sfx.chomp();
  floatText(playerCenterX, player.y - 10, inLanguage('Struggle free!', 'Rimpuile irti!'), '#ff8a9a');
}
// A swing that hits the tip makes the tentacle flinch back and rest.
function tentacleFlinchIfHit(deco) {
  const [tipX, tipY] = deco.tip,
    swing = meleeBox(melee.side, melee.reach);
  if (tipX <= swing.x || tipX >= swing.x + swing.w || tipY <= swing.y || tipY >= swing.y + swing.h) return;
  deco.reach = 0;
  deco.cd = TENTACLE_REST_AFTER_HIT;
  deco.grab = 0;
  particle(tipX, tipY, ['#3a0a1a', '#7a1a3a', '#c86a8a'], 10, 1.6, 20, 0.1, 1);
  sfx.squish();
}
function drawStareEye(eye, x, y, big) {
  const scale = big ? 2 : 1,
    eyeX = eye.sx < 0 ? x + 3 : eye.sx > 0 ? x + 13 - 6 * scale : x + 8 - 3 * scale,
    eyeY = eye.sy < 0 ? y + 1 : eye.sy > 0 ? y + 15 - 4 * scale : y + 6,
    blinkP = (frame + eye.tx * 53 + eye.ty * 29) % (big ? 340 : 220),
    blink = blinkP < 10 ? 1 - Math.abs(blinkP - 5) / 5 : 0;
  const playerCenterX = player ? player.x + player.w / 2 : eyeX,
    playerCenterY = player ? player.y + player.h / 2 : eyeY,
    angle = Math.atan2(playerCenterY - eyeY, playerCenterX - eyeX),
    near = player && Math.hypot(playerCenterX - eyeX, playerCenterY - eyeY) < 6 * TILE_SIZE;
  const w = 6 * scale,
    h = 4 * scale;
  ctx.fillStyle = '#1a0408';
  ctx.beginPath();
  ctx.ellipse(eyeX + w / 2, eyeY + h / 2, w / 2 + 1, h / 2 + 1, 0, 0, 7);
  ctx.fill();
  const lidHeight = h * blink;
  if (lidHeight < h - 0.5) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(eyeX - 1, eyeY + lidHeight / 2, w + 2, h - lidHeight);
    ctx.clip();
    ctx.fillStyle = '#e8d8c0';
    ctx.beginPath();
    ctx.ellipse(eyeX + w / 2, eyeY + h / 2, w / 2, h / 2, 0, 0, 7);
    ctx.fill();
    const pupilX = eyeX + w / 2 + Math.cos(angle) * w * 0.22,
      pupilY = eyeY + h / 2 + Math.sin(angle) * h * 0.18;
    ctx.fillStyle = near ? '#c01818' : '#7a1010';
    ctx.beginPath();
    ctx.arc(pupilX, pupilY, 1.3 * scale, 0, 7);
    ctx.fill();
    ctx.fillStyle = '#000';
    ctx.fillRect(Math.round(pupilX) - (big ? 1 : 0), Math.round(pupilY) - scale, scale, scale * 2);
    ctx.restore();
  }
  if (big) {
    ctx.strokeStyle = 'rgba(120,20,30,.6)';
    ctx.lineWidth = 0.6;
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      ctx.moveTo(eyeX + k * 5, eyeY - 1);
      ctx.lineTo(eyeX + k * 5 - 2, eyeY - 4);
      ctx.stroke();
    }
  }
}
function drawVein(vein, x, y) {
  const pulse = 0.5 + 0.5 * Math.sin(frame * 0.06 + vein.tx),
    wallX = vein.sx < 0 ? x : x + 16,
    dir = vein.sx < 0 ? 1 : -1;
  ctx.strokeStyle = `rgba(${(90 + pulse * 60) | 0},10,24,.8)`;
  ctx.lineWidth = 1;
  for (let k = 0; k < 3; k++) {
    ctx.beginPath();
    ctx.moveTo(wallX, y + 3 + k * 5);
    ctx.quadraticCurveTo(wallX + dir * (5 + k * 2), y + 1 + k * 6, wallX + dir * (3 + k * 3), y + 8 + k * 3);
    ctx.stroke();
  }
}

/* ================================================= horror moments: for a heartbeat the world shows its other side */
let horror = null,
  nextHorror = 0;
const horrorOn = () => !!horror && horror.t > 0 && !horror.blank;
// A horror moment opens this many eyes and up to half of this many tentacles.
const HORROR_EYES = 22;
const HORROR_TENTACLE_FACES = 14;

// For a moment the rock on screen opens its eyes and reaches for the player.
// A horror moment lasts the first value plus up to the spread, in steps.
const HORROR_STEPS = 70;
const HORROR_STEPS_SPREAD = 40;
const HORROR_BIG_EYE_CHANCE = 0.3;
const HORROR_SHAKE = 4;
const HORROR_WHISPER_DELAY_MS = 200;
// Its tentacles grow from rock faces no closer to the player than this, and are 18 to 34 pixels long.
const HORROR_TENTACLE_MIN_DISTANCE = 1.5 * TILE_SIZE;
const HORROR_TENTACLE_LENGTH = 18;
const HORROR_TENTACLE_EXTRA_LENGTH = 16;
// Its tentacles stretch out over this many steps and curl back over the last few.
const HORROR_TENTACLE_GROW_STEPS = 40;
const HORROR_TENTACLE_SHRINK_STEPS = 20;
// The screen goes blank in flickers at the start and at the end.
const HORROR_FLICKER_START_STEPS = 14;
const HORROR_FLICKER_END_STEPS = 10;
// Horror moments come from layer HORROR_FIRST_LAYER on, never in the first HORROR_CALM_STEPS of a
// layer. The first comes after HORROR_FIRST_DELAY plus up to the spread; later ones after a pause
// that shrinks by HORROR_PAUSE_PER_LAYER each layer, down to the minimum, plus up to the spread.
const HORROR_FIRST_LAYER = 3;
const HORROR_CALM_STEPS = 900;
const HORROR_FIRST_DELAY = 3600;
const HORROR_FIRST_DELAY_SPREAD = 5400;
const HORROR_PAUSE = 7200;
const HORROR_MIN_PAUSE = 2400;
const HORROR_PAUSE_PER_LAYER = 300;
const HORROR_PAUSE_SPREAD = 6000;
function startHorror() {
  if (!player) return;
  const faces = shuffledRockFacesInView();
  const eyes = faces.slice(0, HORROR_EYES).map(([x, y, side]) => ({
    tx: x,
    ty: y,
    sx: side === -1 ? 1 : -1,
    big: Math.random() < HORROR_BIG_EYE_CHANCE,
  }));
  const tents = tentaclesNearPlayer(faces);
  const duration = HORROR_STEPS + ((Math.random() * HORROR_STEPS_SPREAD) | 0);
  horror = { t: duration, dur: duration, eyes, tents, blank: false };
  shake = Math.max(shake, HORROR_SHAKE);
  (sfx.farScream || (() => {}))();
  if (sfx.whisper) setTimeout(() => sfx.whisper(), HORROR_WHISPER_DELAY_MS);
  tone(46, 1.2, 'sawtooth', 0.06, -12);
  noise(0.4, 0.06, 240, 'lowpass');
}
// Every solid tile on screen with open air beside it, as [x, y, side] in random order. The side is
// where the air is: -1 left, 1 right, 2 below, -2 above.
function shuffledRockFacesInView() {
  const firstColumn = Math.max(1, Math.floor(cam.x / TILE_SIZE)),
    lastColumn = Math.min(MAP_WIDTH - 2, Math.floor((cam.x + viewWidth) / TILE_SIZE)),
    firstRow = Math.max(1, Math.floor(cam.y / TILE_SIZE)),
    lastRow = Math.min(MAP_HEIGHT - 2, Math.floor((cam.y + viewHeight) / TILE_SIZE));
  const faces = [];
  for (let y = firstRow; y <= lastRow; y++)
    for (let x = firstColumn; x <= lastColumn; x++) {
      if (!isSolid(x, y)) continue;
      const side = !isSolid(x - 1, y)
        ? -1
        : !isSolid(x + 1, y)
          ? 1
          : !isSolid(x, y + 1)
            ? 2
            : !isSolid(x, y - 1)
              ? -2
              : 0;
      if (side) faces.push([x, y, side]);
    }
  // Fisher–Yates shuffle
  for (let i = faces.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [faces[i], faces[j]] = [faces[j], faces[i]];
  }
  return faces;
}
// Tentacles reach out of every other one of the rock faces nearest the player (but not right
// next to them), from the air side of the rock.
function tentaclesNearPlayer(faces) {
  const playerCenterX = player.x + player.w / 2,
    playerCenterY = player.y + player.h / 2;
  const nearest = faces
    .map(face => ({
      face,
      distance: Math.hypot(face[0] * TILE_SIZE + 8 - playerCenterX, face[1] * TILE_SIZE + 8 - playerCenterY),
    }))
    .filter(candidate => candidate.distance > HORROR_TENTACLE_MIN_DISTANCE)
    .sort((first, second) => first.distance - second.distance)
    .slice(0, HORROR_TENTACLE_FACES);
  return nearest
    .filter((_, i) => i % 2 === 0)
    .map(({ face: [x, y, side] }) => ({
      tx: side === -1 ? x - 1 : side === 1 ? x + 1 : x,
      ty: side === 2 ? y + 1 : side === -2 ? y - 1 : y,
      k: 'tentacle',
      sx: side === -1 ? 1 : side === 1 ? -1 : 0,
      sy: side === 2 ? -1 : side === -2 ? 1 : 0,
      len: HORROR_TENTACLE_LENGTH + Math.random() * HORROR_TENTACLE_EXTRA_LENGTH,
      ph: Math.random() * 99,
      reach: 0,
      cd: 0,
      grab: 0,
    }));
}
function updateHorror() {
  if (inTent || domain) {
    horror = null;
    return;
  }
  // a running horror moment always plays out and ends, wherever you are
  if (horror) {
    horror.t--;
    const age = horror.dur - horror.t;
    horror.blank =
      (age < HORROR_FLICKER_START_STEPS && (age >> 2) % 2 === 1) ||
      (horror.t < HORROR_FLICKER_END_STEPS && (horror.t >> 1) % 2 === 0);
    for (const tentacle of horror.tents)
      tentacle.reach =
        Math.min(1, age / HORROR_TENTACLE_GROW_STEPS) *
        (horror.t < HORROR_TENTACLE_SHRINK_STEPS ? horror.t / HORROR_TENTACLE_SHRINK_STEPS : 1);
    if (horror.t <= 0 || inVoid || inDebug) {
      horror = null;
      nextHorror =
        frame +
        Math.max(HORROR_MIN_PAUSE, HORROR_PAUSE - level * HORROR_PAUSE_PER_LAYER) +
        Math.random() * HORROR_PAUSE_SPREAD;
    }
    return;
  }
  if (inVoid || inDebug || !player || state !== 'play') return;
  // the corruption's tentacles live from the layer where it starts
  if (level >= CORRUPTION_FIRST_LAYER) updateTentacles();
  if (!nextHorror) nextHorror = frame + HORROR_FIRST_DELAY + Math.random() * HORROR_FIRST_DELAY_SPREAD;
  if (level >= HORROR_FIRST_LAYER && frame >= nextHorror && levelTime > HORROR_CALM_STEPS) startHorror();
}
/* call when a new layer is built or you change worlds: no theme carries over */
function resetAtmosphere() {
  horror = null;
  nextHorror = 0;
  if (typeof nextDread !== 'undefined') nextDread = 0;
}

/* ================================================= below the eighth layer the other side starts seeping through */
let corruptedTiles = null;
// From layer 9 down the other side seeps in, more on every layer until it is full at layer 13.
const CORRUPTION_FIRST_LAYER = 9;
const CORRUPTION_FULL_AFTER_LAYERS = 5;

function spawnCorruption(layer, gen) {
  corruptedTiles = new Uint8Array(MAP_WIDTH * MAP_HEIGHT);
  if (inVoid || layer < CORRUPTION_FIRST_LAYER) return;
  const strength = Math.min(1, (layer - (CORRUPTION_FIRST_LAYER - 1)) / CORRUPTION_FULL_AFTER_LAYERS);
  spreadCorruptedPatches(gen, strength);
  placeOnWalls(gen, 'eyes', 4 + Math.round(strength * 18));
  placeOnWalls(gen, 'bigeye', 1 + Math.round(strength * 5));
  placeOnWalls(gen, 'vein', 6 + Math.round(strength * 16));
  placeCorruptionTentacles(gen, Math.round(strength * 12) + 1, layer);
}
// Creeping, ragged round patches of the other side's rock.
// At full strength the corruption has CORRUPTION_PATCHES + CORRUPTION_PATCHES_AT_FULL patches,
// each 2 to 4 tiles in radius plus up to CORRUPTION_PATCH_RADIUS_AT_FULL more.
const CORRUPTION_PATCHES = 2;
const CORRUPTION_PATCHES_AT_FULL = 7;
const CORRUPTION_PATCH_RADIUS = 2;
const CORRUPTION_PATCH_EXTRA_RADIUS = 2;
const CORRUPTION_PATCH_RADIUS_AT_FULL = 3;
function spreadCorruptedPatches({ randomInt }, strength) {
  const patchCount = CORRUPTION_PATCHES + Math.round(strength * CORRUPTION_PATCHES_AT_FULL);
  for (let i = 0; i < patchCount; i++) {
    const centerX = randomInt(3, MAP_WIDTH - 4),
      centerY = randomInt(6, MAP_HEIGHT - 4),
      radius =
        CORRUPTION_PATCH_RADIUS +
        randomInt(0, CORRUPTION_PATCH_EXTRA_RADIUS) +
        Math.round(strength * CORRUPTION_PATCH_RADIUS_AT_FULL);
    for (let y = centerY - radius; y <= centerY + radius; y++)
      for (let x = centerX - radius; x <= centerX + radius; x++) {
        if (x < 1 || y < 1 || x >= MAP_WIDTH - 1 || y >= MAP_HEIGHT - 1) continue;
        // a fixed per-tile wobble of up to 1.65 tiles roughens the edge
        const distance = Math.hypot(x - centerX, y - centerY) + (hash(x, y) % 100) / 60;
        if (distance < radius) corruptedTiles[tileIndex(x, y)] = 1;
      }
  }
}
// Random tries for placing the wall decorations and the tentacles.
const CORRUPTION_WALL_TRIES = 1500;
const CORRUPTION_TENTACLE_TRIES = 2000;
// Up to `count` decorations of `kind` on free air tiles next to a wall.
function placeOnWalls(gen, kind, count) {
  placeAtRandomTiles(
    gen,
    { count, attempts: CORRUPTION_WALL_TRIES, columns: [2, MAP_WIDTH - 3], rows: [4, MAP_HEIGHT - 3] },
    (x, y) => {
      if (grid[tileIndex(x, y)] !== AIR || protectedTiles[tileIndex(x, y)] || isWater(x, y)) return false;
      const wallSide = isSolid(x - 1, y) ? -1 : isSolid(x + 1, y) ? 1 : 0;
      if (!wallSide) return false;
      decos.push({ tx: x, ty: y, k: kind, sx: wallSide, sy: 0, v: 0 });
      return true;
    }
  );
}
// Tentacles from walls or ceilings, 14 to 28 pixels long; they are weak (cannot grab) on the first
// corrupted layer, and wait up to CORRUPTION_TENTACLE_FIRST_REST steps before their first reach.
const CORRUPTION_TENTACLE_LENGTH = 14;
const CORRUPTION_TENTACLE_EXTRA_LENGTH = 14;
const CORRUPTION_TENTACLE_FIRST_REST = 300;
function placeCorruptionTentacles(gen, count, layer) {
  placeAtRandomTiles(
    gen,
    { count, attempts: CORRUPTION_TENTACLE_TRIES, columns: [2, MAP_WIDTH - 3], rows: [4, MAP_HEIGHT - 3] },
    (x, y) => {
      if (grid[tileIndex(x, y)] !== AIR || protectedTiles[tileIndex(x, y)] || isWater(x, y)) return false;
      let supportX = 0,
        supportY = 0;
      if (isSolid(x - 1, y)) supportX = -1;
      else if (isSolid(x + 1, y)) supportX = 1;
      else if (isSolid(x, y - 1)) supportY = -1;
      else return false;
      decos.push({
        tx: x,
        ty: y,
        k: 'tentacle',
        sx: supportX,
        sy: supportY,
        len: CORRUPTION_TENTACLE_LENGTH + gen.randomInt(0, CORRUPTION_TENTACLE_EXTRA_LENGTH),
        ph: Math.random() * 99,
        reach: 0,
        cd: gen.randomInt(0, CORRUPTION_TENTACLE_FIRST_REST),
        grab: 0,
        weak: layer <= CORRUPTION_FIRST_LAYER,
      });
      return true;
    }
  );
}
const corruptAt = i => !!(corruptedTiles && corruptedTiles[i]);
function drawSeep() {
  if (inVoid || inDebug || domain || level < 9 || horror) return;
  const strength = Math.min(1, (level - 8) / 5),
    pulse = 0.5 + 0.5 * Math.sin(frame * 0.02);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const gradient = ctx.createRadialGradient(
    gameCanvas.width / 2,
    gameCanvas.height / 2,
    gameCanvas.height * 0.3,
    gameCanvas.width / 2,
    gameCanvas.height / 2,
    gameCanvas.width * 0.7
  );
  gradient.addColorStop(0, 'rgba(0,0,0,0)');
  gradient.addColorStop(1, `rgba(40,0,10,${(0.25 + 0.2 * pulse) * strength})`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, gameCanvas.width, gameCanvas.height);
}
function drawHorror(cameraX, cameraY) {
  drawSeep();
  if (!horror || horror.blank || horror.t <= 0) return;
  const fade = Math.min(1, (horror.dur - horror.t) / 10, horror.t / 10);
  ctx.setTransform(pixelScale, 0, 0, pixelScale, -cameraX, -cameraY);
  for (const tentacle of horror.tents) drawTentacle(tentacle);
  for (const eye of horror.eyes) drawStareEye(eye, eye.tx * TILE_SIZE, eye.ty * TILE_SIZE, eye.big);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const gradient = ctx.createRadialGradient(
    gameCanvas.width / 2,
    gameCanvas.height / 2,
    gameCanvas.height * 0.1,
    gameCanvas.width / 2,
    gameCanvas.height / 2,
    gameCanvas.width * 0.6
  );
  gradient.addColorStop(0, `rgba(60,0,12,${0.25 * fade})`);
  gradient.addColorStop(0.6, `rgba(20,0,6,${0.65 * fade})`);
  gradient.addColorStop(1, `rgba(0,0,0,${0.92 * fade})`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, gameCanvas.width, gameCanvas.height);
}

/* ================================================= the other side is one long, low tunnel full of things that reach */
// The tunnel to the other side: a long, winding passage through bedrock, lined with eyes and
// tentacles that grow more common the further in you go. Returns where the player starts.
function buildVoidTunnel() {
  resetTilesForVoidTunnel();
  const { tops, bottoms } = carveVoidTunnel();
  const middleRow = Math.floor(MAP_HEIGHT / 2);
  shaft = { x: 4, y0: middleRow, y1: middleRow };
  addVoidEyes(tops, bottoms);
  addVoidTentacles(tops, bottoms);
  addVoidRemains(tops, bottoms);
  return { sx: 4, fy: bottoms[5] };
}
function resetTilesForVoidTunnel() {
  grid.fill(BEDROCK);
  tileDamage.fill(0);
  tileWebs.fill(0);
  protectedTiles.fill(0);
  seen.fill(0);
  if (openSkyTiles) openSkyTiles.fill(0);
  corruptedTiles = new Uint8Array(MAP_WIDTH * MAP_HEIGHT);
  clearPlacedThings();
  surface = null;
  door = { x: -999, y: -999, w: 0, h: 0 };
}
// A passage about four tiles high whose ceiling and floor wave along it, in a shell of stone, closed
// at both ends. Returns the first air row (top) and the floor row (bottom) of every column.
function carveVoidTunnel() {
  const middleRow = Math.floor(MAP_HEIGHT / 2),
    phase = Math.random() * 9,
    phase2 = Math.random() * 9,
    tops = [],
    bottoms = [];
  for (let x = 3; x < MAP_WIDTH - 3; x++) {
    const top =
        middleRow - 2 - Math.round(1.4 + Math.sin(x * 0.31 + phase) * 1.4 + Math.sin(x * 0.13 + phase2)),
      bottom = middleRow + 2 + Math.round(Math.sin(x * 0.27 + phase2) * 1.1);
    tops[x] = top;
    bottoms[x] = bottom;
    for (let y = top - 3; y <= bottom + 3; y++) grid[tileIndex(x, y)] = STONE;
    for (let y = top; y < bottom; y++) grid[tileIndex(x, y)] = AIR;
  }
  for (const x of [3, MAP_WIDTH - 4])
    for (let y = 0; y < MAP_HEIGHT; y++) if (grid[tileIndex(x, y)] === AIR) grid[tileIndex(x, y)] = STONE;
  return { tops, bottoms };
}
// Eyes in the rock all along the ceiling and the floor.
function addVoidEyes(tops, bottoms) {
  for (let x = 4; x < MAP_WIDTH - 4; x++) {
    if (Math.random() < 0.5)
      decos.push({ tx: x, ty: tops[x], k: Math.random() < 0.25 ? 'bigeye' : 'eyes', sx: 0, sy: -1 });
    if (Math.random() < 0.3) decos.push({ tx: x, ty: bottoms[x] - 1, k: 'eyes', sx: 0, sy: 1 });
  }
}
// Tentacles from the floor and the ceiling; the further in, the more and the longer they are.
function addVoidTentacles(tops, bottoms) {
  for (let x = 8; x < MAP_WIDTH - 6; x++) {
    const depth = (x - 8) / (MAP_WIDTH - 14);
    if (Math.random() > 0.5 + depth * 0.4) continue;
    const fromTop = Math.random() < 0.5;
    decos.push({
      tx: x,
      ty: fromTop ? tops[x] : bottoms[x] - 1,
      k: 'tentacle',
      sx: 0,
      sy: fromTop ? -1 : 1,
      len: 12 + Math.random() * 14 + depth * 10,
      ph: Math.random() * 99,
      reach: 0,
      cd: (Math.random() * 240) | 0,
      grab: 0,
      weak: Math.random() < 0.45,
    });
  }
}
// Skulls, bones and candles on the floor; chains and veins in the ceiling.
function addVoidRemains(tops, bottoms) {
  for (let x = 5; x < MAP_WIDTH - 5; x++) {
    const pick = Math.random(),
      floorRow = bottoms[x] - 1;
    if (grid[tileIndex(x, floorRow)] !== AIR) continue;
    if (pick < 0.06) decos.push({ tx: x, ty: floorRow, k: 'skulls', sx: 0, sy: 1, v: 0 });
    else if (pick < 0.12)
      decos.push({ tx: x, ty: floorRow, k: 'bones', sx: 0, sy: 1, v: (Math.random() * 4) | 0 });
    else if (pick < 0.15) decos.push({ tx: x, ty: floorRow, k: 'skullcandle', sx: 0, sy: 1 });
    if (Math.random() < 0.1)
      decos.push({ tx: x, ty: tops[x], k: 'chain', sx: 0, sy: -1, v: 1 + ((Math.random() * 2) | 0) });
    if (Math.random() < 0.18) decos.push({ tx: x, ty: tops[x] - 1, k: 'vein', sx: 0, sy: 0 });
  }
}
