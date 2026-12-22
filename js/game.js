/*
  Arkeol v0.3.5 · Copyright (C) 2026 JP Hakoluoto
  Free software under the GNU GPL v3 or later, with an attribution term (see LICENSE and NOTICE).
*/
'use strict';
/* =========================================================== helpers */
function particle(x, y, color, count, speed, life, gravity, size) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2,
      launchSpeed = Math.random() * speed;
    parts.push({
      x,
      y,
      vx: Math.cos(angle) * launchSpeed,
      vy: Math.sin(angle) * launchSpeed - (gravity > 0 ? speed * 0.4 : 0),
      life: life * (0.6 + Math.random() * 0.6),
      max: life,
      col: Array.isArray(color) ? color[i % color.length] : color,
      g: gravity,
      sz: size || 1,
    });
  }
}
function floatText(x, y, text, color) {
  texts.push({ x, y, txt: text, col: color, life: 80 });
}
const TILE_BREAK_COLORS = {
  [SAND]: ['#d0b886', '#b69e6e', '#e4d0a0'],
  [ICE]: ['#cfeeff', '#9ccaf0', '#ffffff'],
  [DIRT]: ['#76503a', '#5c3d26', '#8c6340'],
  [STONE]: ['#6c6e79', '#565863', '#80828c'],
  [GOLD]: ['#f2c84b', '#6c6e79', '#b07c20'],
  [DIAMOND]: ['#6ef2ff', '#5c5e6a', '#1c96c4'],
  [PRESSURE_PLATE]: ['#6c6e79', '#565863'],
  [TRAP_LEFT]: ['#565863', '#3e3f48'],
  [TRAP_RIGHT]: ['#565863', '#3e3f48'],
  [BRICK]: ['#be9862', '#8a6a40'],
  [GLYPH]: ['#be9862', '#5c4226'],
  [GRANITE]: ['#484450', '#96686f', '#2a2830'],
};
function wakeWater() {
  waterAwake = true;
}
// Tiles that digging, explosions and acid can never remove.
const UNBREAKABLE_TILES = new Set([BEDROCK, SHOP_WALL, VAULT, VAULT_DOOR]);
// Gold nuggets from a gold vein: 2–3 nuggets worth $50–$110 each, in steps of $10.
const GOLD_VEIN_MIN_NUGGETS = 2;
const GOLD_VEIN_EXTRA_NUGGETS = 2;
const GOLD_NUGGET_MIN_VALUE = 50;
const GOLD_NUGGET_VALUE_STEPS = 7;
const GOLD_NUGGET_VALUE_STEP = 10;
// A gem's value varies ±10 % around its type's value and is rounded to $5.
const GEM_VALUE_SPREAD = 0.2;
const GEM_VALUE_ROUNDING = 5;
// Chances that breaking a tile drops something extra.
const HOT_STONE_POWDER_CHANCE = 0.07;
const GRANITE_POWDER_CHANCE = 0.035;
const BRICK_COIN_CHANCE = 0.12;
const BRICK_COIN_VALUE = 120;
// Loose arrows lying within this distance of a broken tile start falling again.
const LOOSE_ARROW_RANGE = 12;

// Size in pixels of each kind of pickup.
const PICKUP_SIZES = {
  gold: [6, 5],
  gem: [7, 6],
  relic: [8, 8],
  recipe: [8, 6],
  lore: [8, 6],
  mat: [6, 5],
  disc: [8, 6],
  fish: [8, 5],
};
// Adds something to pick up at (x, y), at rest unless `fields` gives it a speed. `t` counts the
// frames since it appeared and must pass PICKUP_COLLECT_DELAY before the player can take it, so
// a dropped thing is not collected at once; things placed with the level start at 99.
function addPickup(kind, x, y, fields) {
  const [width, height] = PICKUP_SIZES[kind];
  pickups.push({ x, y, w: width, h: height, vx: 0, vy: 0, kind, t: 0, ...fields });
}
function spawnGoldPickup(x, y, vx, vy, value) {
  addPickup('gold', x - 3, y - 3, { vx, vy, value });
}
function dropGoldNuggets(cx, cy) {
  const count = GOLD_VEIN_MIN_NUGGETS + ((Math.random() * GOLD_VEIN_EXTRA_NUGGETS) | 0);
  for (let k = 0; k < count; k++) {
    const vx = rand(-1.2, 1.2),
      vy = rand(-2.5, -1);
    const value =
      GOLD_NUGGET_MIN_VALUE + ((Math.random() * GOLD_NUGGET_VALUE_STEPS) | 0) * GOLD_NUGGET_VALUE_STEP;
    spawnGoldPickup(cx, cy, vx, vy, value);
  }
}
function dropGem(tx, ty, cx, cy) {
  const gemId = gemTypeAt(tx, ty),
    gemType = GEMS[gemId];
  const vx = rand(-1, 1);
  const variedValue = gemType.v * (1 - GEM_VALUE_SPREAD / 2 + Math.random() * GEM_VALUE_SPREAD);
  addPickup('gem', cx - 3, cy - 3, {
    vx,
    vy: -2.4,
    gid: gemId,
    value: Math.round(variedValue / GEM_VALUE_ROUNDING) * GEM_VALUE_ROUNDING,
  });
}
// What a broken tile leaves behind: gold, gems, powder, coins or a plank back in the pack.
function dropTileLoot(tile, tx, ty, cx, cy) {
  if (tile === GOLD) dropGoldNuggets(cx, cy);
  if (tile === DIAMOND) dropGem(tx, ty, cx, cy);
  const hotStonePowder = tile === STONE && biome === 'hot' && Math.random() < HOT_STONE_POWDER_CHANCE;
  if (hotStonePowder || (tile === GRANITE && Math.random() < GRANITE_POWDER_CHANCE))
    dropMat('powder', cx, cy);
  if ((tile === BRICK || tile === GLYPH) && Math.random() < BRICK_COIN_CHANCE)
    spawnGoldPickup(cx, cy, rand(-1, 1), -2, BRICK_COIN_VALUE);
  if (tile === PLANK) {
    player.planks = (player.planks || 0) + 1;
    renderHotbar();
  }
}
// Things that were attached to or resting on the tile: trap links, acid puddles, stuck arrows, springs.
function releaseAttachedToTile(tile, tx, ty, cx, cy) {
  if (tile === TRAP_LEFT || tile === TRAP_RIGHT || tile === PRESSURE_PLATE)
    links = links.filter(link => !((link.tx === tx && link.ty === ty) || (link.px === tx && link.py === ty)));
  for (const puddle of puddles)
    if (puddle.tx === tx && puddle.ty === ty) {
      puddle.life = 0;
      acids.push({ x: cx, y: ty * TILE_SIZE, vx: 0, vy: 0.5, life: 0 });
    }
  for (const arrow of arrows)
    if (arrow.stuck && Math.floor(arrow.sx / TILE_SIZE) === tx && Math.floor(arrow.sy / TILE_SIZE) === ty)
      arrow.life = 0;
  for (const pickup of pickups) {
    const nearby =
      Math.abs(pickup.x + 4 - cx) < LOOSE_ARROW_RANGE && Math.abs(pickup.y - cy) < LOOSE_ARROW_RANGE;
    if (pickup.still && pickup.kind === 'parrow' && nearby) pickup.still = false;
  }
  springs = springs.filter(spring => !(spring.tx === tx && spring.ty === ty));
}
// Writing and marks on the walls of the deep layers: scrawls, tally marks, hand prints and blood.
const WALL_WRITING = new Set(['scrawl', 'tally', 'hand', 'blood']);
// The wall under writing stays, so the writing cannot be dug or blown away.
function holdsWallWriting(tx, ty) {
  return decos.some(
    deco => !deco.dead && WALL_WRITING.has(deco.k) && deco.tx + deco.sx === tx && deco.ty + deco.sy === ty
  );
}
function breakTile(tx, ty, quiet, byAcid) {
  const tile = tileAt(tx, ty);
  if (!IS_SOLID[tile] || UNBREAKABLE_TILES.has(tile) || holdsWallWriting(tx, ty)) return;
  const index = tileIndex(tx, ty);
  grid[index] = AIR;
  tileDamage[index] = 0;
  const cx = tx * TILE_SIZE + TILE_SIZE / 2,
    cy = ty * TILE_SIZE + TILE_SIZE / 2;
  lastNoise = { x: cx, y: cy, f: frame };
  particle(cx, cy, TILE_BREAK_COLORS[tile] || '#777', 10, 2.2, 30, 0.2, 2);
  dropTileLoot(tile, tx, ty, cx, cy);
  releaseAttachedToTile(tile, tx, ty, cx, cy);
  wakeWater();
  sandAwake = true;
  if (!byAcid) store.stats.blocks++;
  if (!quiet) sfx.brk();
}
// Chance per hit that digging at bedrock, a shop wall or a written wall throws a few sparks.
const UNDIGGABLE_SPARK_CHANCE = 0.3;
// Adds digging damage to a tile and breaks it when the damage reaches its hp.
// Returns true when the tile was solid, so the caller knows the hit landed.
function damageTile(tx, ty, amount) {
  const tile = tileAt(tx, ty);
  if (!IS_SOLID[tile]) return false;
  if (tile === BEDROCK || tile === SHOP_WALL || holdsWallWriting(tx, ty)) {
    if (Math.random() < UNDIGGABLE_SPARK_CHANCE) {
      const cx = tx * TILE_SIZE + TILE_SIZE / 2,
        cy = ty * TILE_SIZE + TILE_SIZE / 2;
      particle(cx, cy, '#888', 2, 1.5, 10, 0.1, 1);
    }
    return true;
  }
  const index = tileIndex(tx, ty);
  tileDamage[index] += amount;
  if (tileDamage[index] >= TILE_HP[tile]) breakTile(tx, ty);
  return true;
}
// The player can never have more hearts than this.
const MAX_HEARTS = 8;
// Gives back hearts, up to MAX_HEARTS; the best health reached is remembered for the run recap.
function healPlayer(hearts) {
  player.hp = Math.min(MAX_HEARTS, player.hp + hearts);
  player.maxHp = Math.max(player.maxHp, player.hp);
}
// After a hit the player cannot be hurt again for this many steps, and is knocked away from
// what hit them. On death the body hops up and the game-over screen follows after a pause.
const HURT_INVULNERABLE_STEPS = 80;
const HURT_SHAKE = 7;
const HURT_KNOCK_BACK_SPEED = 2.6;
const HURT_KNOCK_UP_SPEED = 3;
const DEATH_HOP_SPEED = 4;
const GAME_OVER_DELAY_MS = 1400;
function hurt(damage, why, fromX) {
  if (player.inv > 0 || player.dead || state !== 'play') return;
  player.hp -= damage;
  player.inv = HURT_INVULNERABLE_STEPS;
  shake = Math.max(shake, HURT_SHAKE);
  sfx.hurt();
  player.climb = null;
  if (fromX !== undefined) {
    player.vx = (player.x + player.w / 2 < fromX ? -1 : 1) * HURT_KNOCK_BACK_SPEED;
    player.vy = -HURT_KNOCK_UP_SPEED;
  }
  particle(player.x + player.w / 2, player.y + player.h / 2, ['#e2483d', '#a02b24'], 10, 2.5, 30, 0.2, 1.5);
  $('hurt').style.opacity = 1;
  if (player.hp <= 0) {
    player.hp = 0;
    player.dead = true;
    player.cause = why;
    state = 'dead';
    player.vy = -DEATH_HOP_SPEED;
    player.line = null;
    setTimeout(gameOver, GAME_OVER_DELAY_MS);
  }
}
// A hit creature flashes for this many steps and is knocked away from the hit and a little up;
// wolves fly farther. A hit wolf or mummy starts hunting the player.
const FOE_HURT_FLASH_STEPS = 10;
const FOE_KNOCK_BACK_SPEED = 1.8;
const WOLF_KNOCK_BACK_SPEED = 2.4;
const FOE_KNOCK_UP_SPEED = 1.8;
const MUMMY_HURT_GROAN = 200;
function damageFoe(foe, dmg, fromX, how) {
  if (foe.dead) return;
  foe.hp -= dmg;
  foe.hurt = FOE_HURT_FLASH_STEPS;
  if (player) {
    foe.mx = player.x + player.w / 2;
    foe.my = player.y + player.h / 2;
    foe.mt = frame;
  }
  if (fromX !== undefined) {
    const pushDirection = Math.sign(foe.x + foe.w / 2 - fromX) || 1;
    foe.vx = pushDirection * (foe.type === 'wolf' ? WOLF_KNOCK_BACK_SPEED : FOE_KNOCK_BACK_SPEED);
    if (foe.st === 'hang') foe.st = 'fall';
    else foe.vy = Math.min(foe.vy, -FOE_KNOCK_UP_SPEED);
  }
  if (foe.type === 'wolf' && foe.st !== 'chase') foe.st = 'chase';
  if (foe.type === 'mummy' && foe.st !== 'chase') {
    foe.st = 'chase';
    foe.groan = MUMMY_HURT_GROAN;
    sfx.groan();
  }
  onExtraHurt(foe);
  if (foe.type === 'dragon') wakeDragon(foe);
  if (foe.hp <= 0) killFoe(foe, how);
  else sfx.squish();
}
// Money for killing the game.js creatures; wolves and mummies may also drop something.
const SPIDER_REWARD = 25;
const MUMMY_REWARD = 200;
const MUMMY_RELIC_CHANCE = 0.15;
const WOLF_REWARD = 60;
const WOLF_FANG_CHANCE = 0.5;
const WOLF_FANG_VALUE = 150;
// A ranged kill from farther than this counts for the sniper achievement.
const SNIPER_DISTANCE = 6 * TILE_SIZE;
function killFoe(foe, how) {
  if (foe.dead) return;
  foe.dead = true;
  levelKills++;
  if (runKills[foe.type] !== undefined) runKills[foe.type]++;
  if (EXTRA_KILL[foe.type]) EXTRA_KILL[foe.type](foe);
  else if (foe.type === 'spider') {
    sfx.squish();
    particle(foe.x + 6, foe.y + 5, ['#a6f03a', '#2b3320', '#6fb42a'], 16, 2.4, 40, 0.2, 1.5);
    store.stats.spiders++;
    addMoney(SPIDER_REWARD, foe.x + 6, foe.y - 4, '#c9f58a');
  } else if (foe.type === 'mummy') {
    sfx.groan(0.5);
    particle(foe.x + 5, foe.y + 8, ['#d8cca8', '#a89878', '#6a5a48'], 22, 2.4, 50, 0.15, 1.5);
    store.stats.mummies = (store.stats.mummies || 0) + 1;
    addMoney(MUMMY_REWARD, foe.x + 5, foe.y - 4, '#efe4c0');
    if (Math.random() < MUMMY_RELIC_CHANCE) {
      const relic = chooseRelic();
      addPickup('relic', foe.x, foe.y, { vy: -2, rid: relic.id, value: relic.value });
    }
  } else {
    sfx.growl();
    particle(foe.x + 7, foe.y + 5, ['#7d7f88', '#4a4b52', '#a02b24'], 18, 2.4, 40, 0.2, 1.5);
    store.stats.wolves++;
    addMoney(WOLF_REWARD, foe.x + 7, foe.y - 4, '#d9dbe2');
    if (Math.random() < WOLF_FANG_CHANCE)
      addPickup('gold', foe.x + 4, foe.y, { vx: rand(-1, 1), vy: -2, value: WOLF_FANG_VALUE, fang: true });
  }
  if (how === 'stomp') unlock('stomp');
  if (how === 'ranged' && player && Math.hypot(foe.x - player.x, foe.y - player.y) > SNIPER_DISTANCE)
    unlock('sniper');
  save();
}
function addMoney(amount, x, y, color) {
  if (x !== undefined && amount > 0 && player.goldK) amount = Math.round(amount * player.goldK);
  player.money += amount;
  player.earned += amount;
  if (x !== undefined) floatText(x, y, `+${formatMoney(amount)}`, color || '#ffe08a');
}
function recordRun() {
  let newRecord = false;
  if (player.earned > store.best && player.earned > 0) {
    store.best = player.earned;
    newRecord = true;
  }
  if ((player.maxDepth || 0) > store.bestDepth) {
    store.bestDepth = player.maxDepth;
    newRecord = true;
  }
  save();
  return newRecord;
}
function gameOver() {
  const newRecord = recordRun();
  $('newRec').hidden = !newRecord;
  $('newRec').textContent = t('newRecord');
  state = 'over';
  const epitaphs = STR[LANG].epitaphs;
  $('epitaph').textContent = epitaphs[Math.floor(Math.random() * epitaphs.length)];
  $('cause').textContent = t('recap', {
    ch: level,
    chName: chapterName(level),
    depth: player.maxDepth || 0,
    money: formatMoney(player.earned),
    earned: player.earned,
    gems: gemsTotal,
    relics: relicsRun,
    lore: runFinds,
    k: runKills,
    cause: player.cause ? t(player.cause) : '?',
  });
  $('oDepth').textContent = `${player.maxDepth || 0} m`;
  $('oMoney').textContent = formatMoney(player.earned);
  $('oGems').textContent = gemsTotal;
  $('oRelics').textContent = relicsRun;
  $('oBest').textContent = formatMoney(store.best);
  $('over').hidden = false;
  setTimeout(() => $('againBtn').focus(), 50);
}
const MOUSE_DIG_REACH = 2.1 * TILE_SIZE;
function keyAim() {
  const holdingUp = held.up,
    holdingDown = held.down,
    cx = player.x + player.w / 2,
    cy = player.y + player.h / 2;
  if (typeof gamepad !== 'undefined' && gamepad.aim !== null) {
    const angle = gamepad.aim,
      hx = cx + Math.cos(angle) * 14,
      hy = cy + Math.sin(angle) * 14;
    return { tx: Math.floor(hx / TILE_SIZE), ty: Math.floor(hy / TILE_SIZE), ang: angle, hx, hy };
  }
  if (holdingUp && !player.climb)
    return {
      tx: Math.floor(cx / TILE_SIZE),
      ty: Math.floor((player.y - 3) / TILE_SIZE),
      ang: -Math.PI / 2,
      hx: cx,
      hy: player.y - 6,
    };
  if (holdingDown && !player.climb)
    return {
      tx: Math.floor(cx / TILE_SIZE),
      ty: Math.floor((player.y + player.h + 3) / TILE_SIZE),
      ang: Math.PI / 2,
      hx: cx,
      hy: player.y + player.h + 6,
    };
  return {
    tx: Math.floor((cx + player.face * (player.w / 2 + 4)) / TILE_SIZE),
    ty: Math.floor(cy / TILE_SIZE),
    ang: player.face > 0 ? 0 : Math.PI,
    hx: cx + player.face * 12,
    hy: cy,
  };
}
function mouseAim() {
  if (!mouse.seen) return keyAim();
  const cursor = mouseWorld(),
    cx = player.x + player.w / 2,
    cy = player.y + player.h / 2 - 2;
  let dx = cursor.x - cx,
    dy = cursor.y - cy;
  const distance = Math.hypot(dx, dy) || 1;
  dx /= distance;
  dy /= distance;
  const ang = Math.atan2(dy, dx);
  let tx = null,
    ty = null;
  for (let reach = 3; reach <= Math.min(MOUSE_DIG_REACH, distance + 2); reach += 2) {
    const x = Math.floor((cx + dx * reach) / TILE_SIZE),
      y = Math.floor((cy + dy * reach) / TILE_SIZE);
    if (isSolid(x, y)) {
      tx = x;
      ty = y;
      break;
    }
  }
  return { tx, ty, ang, hx: cx + dx * 12, hy: cy + dy * 12 };
}
const aimFor = src => (src === 'mouse' ? mouseAim() : keyAim());
function setFaceFromAim(aim) {
  const horizontal = Math.cos(aim.ang);
  if (Math.abs(horizontal) > 0.2) player.face = horizontal > 0 ? 1 : -1;
  player.ang = aim.ang;
  let turn = aim.ang - player.aimAng;
  turn = Math.atan2(Math.sin(turn), Math.cos(turn));
  player.aimAng += turn * 0.7;
}
/* forgiving melee: a swing hits any enemy roughly on that side, and keeps hitting for a few frames */
let melee = null;
function meleeBox(side, reach) {
  const attacker = player;
  return {
    x: side > 0 ? attacker.x + attacker.w - 3 : attacker.x + 3 - reach,
    y: attacker.y - 12,
    w: reach,
    h: attacker.h + 16,
  };
}
function startMelee(side, reach, dmg, how) {
  melee = { t: 7, side, reach, dmg, how, done: new Set() };
  return meleeTick();
}
function meleeTick() {
  if (!melee || !player) return false;
  const box = meleeBox(melee.side, melee.reach),
    cx = player.x + player.w / 2;
  let any = false;
  for (const foe of foes)
    if (!foe.dead && !melee.done.has(foe) && overlap(box, foe)) {
      melee.done.add(foe);
      damageFoe(foe, melee.dmg, cx, melee.how);
      any = true;
    }
  return any;
}
function updateMelee() {
  if (!melee) return;
  if (--melee.t <= 0) {
    melee = null;
    return;
  }
  meleeTick();
}
// Cutting a web gives silk this often.
const WEB_SILK_CHANCE = 0.6;
function hitStuff(box, dmg, fromX, how) {
  let any = false;
  for (const foe of foes)
    if (!foe.dead && overlap(box, foe) && !(melee && melee.done.has(foe))) {
      if (melee && how !== 'ranged') melee.done.add(foe);
      damageFoe(foe, dmg, fromX, how);
      any = true;
    }
  for (const pot of pots)
    if (!pot.broken && overlap(box, pot)) {
      breakPot(pot);
      any = true;
    }
  if (how !== 'ranged' && harvestBox(box)) any = true;
  const x0 = Math.floor(box.x / TILE_SIZE),
    x1 = Math.floor((box.x + box.w) / TILE_SIZE),
    y0 = Math.floor(box.y / TILE_SIZE),
    y1 = Math.floor((box.y + box.h) / TILE_SIZE);
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      if (x < 0 || y < 0 || x >= MAP_WIDTH || y >= MAP_HEIGHT) continue;
      const i = tileIndex(x, y);
      if (tileWebs[i]) {
        tileWebs[i] = 0;
        any = true;
        sfx.cut();
        particle(x * TILE_SIZE + 8, y * TILE_SIZE + 6, 'rgba(230,232,240,.8)', 8, 1.2, 24, 0.03, 1);
        if (Math.random() < WEB_SILK_CHANCE) dropMat('silk', x * TILE_SIZE + 8, y * TILE_SIZE + 8);
      }
    }
  return any;
}
// What a broken pot gives. Rarely a cosmetic; otherwise one roll picks the first entry whose
// share it is below: gold shards (two kinds of value), a coin, a bomb, a lore page or a relic.
// The rest of the time the pot is empty.
const POT_COSMETIC_CHANCE = 0.04;
const POT_SHARDS_BELOW = 0.4;
const POT_COIN_BELOW = 0.62;
const POT_BOMB_BELOW = 0.73;
const POT_LORE_BELOW = 0.77;
const POT_RELIC_BELOW = 0.8;
// One or two shards worth 40 to 80 in steps of 10; a coin is worth 30.
const POT_MAX_SHARDS = 2;
const POT_SHARD_VALUE = 40;
const POT_SHARD_VALUE_STEP = 10;
const POT_SHARD_VALUE_STEPS = 5;
const POT_COIN_VALUE = 30;
function breakPot(pot) {
  if (pot.broken) return;
  pot.broken = true;
  sfx.pot();
  particle(pot.x + 5, pot.y + 5, ['#a8643a', '#7a4428', '#c98a5a'], 12, 2, 30, 0.2, 2);
  if (Math.random() < POT_COSMETIC_CHANCE && gainCosmetic(randomCosmetic(), pot.x + 5, pot.y - 6)) return;
  const roll = Math.random(),
    cx = pot.x + 2,
    cy = pot.y;
  if (roll < POT_SHARDS_BELOW) {
    const shardCount = 1 + ((Math.random() * POT_MAX_SHARDS) | 0);
    for (let k = 0; k < shardCount; k++)
      addPickup('gold', cx, cy, {
        vx: rand(-1.2, 1.2),
        vy: rand(-2.5, -1),
        value: POT_SHARD_VALUE + ((Math.random() * POT_SHARD_VALUE_STEPS) | 0) * POT_SHARD_VALUE_STEP,
      });
  } else if (roll < POT_COIN_BELOW) {
    addPickup('gold', cx, cy, { vx: rand(-1, 1), vy: -2, value: POT_COIN_VALUE });
  } else if (roll < POT_BOMB_BELOW) {
    player.bombs++;
    floatText(pot.x + 5, pot.y - 6, t('plus1Bomb'), '#ffe7a8');
  } else if (roll < POT_LORE_BELOW) {
    const lore = chooseLore();
    if (lore) addPickup('lore', cx, cy, { vy: -2, cat: lore.cat, lid: lore.id, value: 0 });
  } else if (roll < POT_RELIC_BELOW) {
    const relic = chooseRelic();
    addPickup('relic', cx, cy, { vy: -2.5, rid: relic.id, value: relic.value });
  }
}
function throwRope(down) {
  const cx = player.x + player.w / 2;
  let tx = Math.floor(cx / TILE_SIZE),
    ty = Math.floor((player.y + player.h / 2) / TILE_SIZE);
  if (down && player.onGround) {
    const frontX = tx + player.face;
    if (isSolid(frontX, ty)) return false;
    let len = 0;
    while (len < 10 && !isSolid(frontX, ty + len)) len++;
    ropes.push({ tx: frontX, top: ty, len, cur: 0, head: ty * TILE_SIZE });
    sfx.rope();
    return true;
  }
  let top = ty;
  for (let k = 0; k < 8; k++) {
    if (isSolid(tx, top - 1)) break;
    top--;
  }
  let len = 0;
  while (len < 11 && !isSolid(tx, top + len)) len++;
  if (len < 1) return false;
  ropes.push({ tx, top, len, cur: 0, head: player.y });
  sfx.rope();
  return true;
}
function ropeAt() {
  const cx = player.x + player.w / 2;
  for (const rope of ropes) {
    if (rope.cur < 1) continue;
    if (
      cx >= rope.tx * TILE_SIZE + 1 &&
      cx < rope.tx * TILE_SIZE + TILE_SIZE - 1 &&
      player.y < (rope.top + rope.cur) * TILE_SIZE &&
      player.y + player.h > rope.top * TILE_SIZE
    )
      return rope;
  }
  return null;
}
// A blast breaks every tile within the radius. Its reach is longer for the player, creatures,
// other bombs and loose pickups (shares of the radius below).
const BLAST_RADIUS = 2.6 * TILE_SIZE;
const BLAST_SHAKE = 16;
const BLAST_FLASH_TILES = 7;
const BLAST_PLAYER_REACH = 1.35;
const BLAST_DAMAGE = 2;
const BLAST_KNOCK_UP_SPEED = 5;
const BLAST_FOE_REACH = 1.4;
// Nearby bombs go off this many steps later.
const BLAST_CHAIN_REACH = 1.3;
const BLAST_CHAIN_FUSE = 6;
// Pickups are pushed away from the blast and a little upward.
const BLAST_PICKUP_REACH = 1.5;
const BLAST_PICKUP_PUSH = 3;
const BLAST_PICKUP_LIFT = 2;
function explode(x, y) {
  const radius = BLAST_RADIUS;
  sfx.boom();
  shake = BLAST_SHAKE;
  flashes.push({ x, y, life: 26, max: 26, r: BLAST_FLASH_TILES * TILE_SIZE });
  store.stats.bombs++;
  for (let ty = Math.floor((y - radius) / TILE_SIZE); ty <= Math.floor((y + radius) / TILE_SIZE); ty++)
    for (let tx = Math.floor((x - radius) / TILE_SIZE); tx <= Math.floor((x + radius) / TILE_SIZE); tx++) {
      if (Math.hypot(tx * TILE_SIZE + 8 - x, ty * TILE_SIZE + 8 - y) >= radius) continue;
      if (IS_SOLID[tileAt(tx, ty)]) breakTile(tx, ty, true);
      if (tx >= 0 && ty >= 0 && tx < MAP_WIDTH && ty < MAP_HEIGHT) tileWebs[tileIndex(tx, ty)] = 0;
    }
  particle(x, y, ['#fff1b0', '#ffb347', '#ff7a2e', '#d63c1e'], 40, 4, 28, 0.04, 2);
  particle(x, y, ['#3a3438', '#55494c'], 20, 2, 70, -0.02, 3);
  const distance = Math.hypot(player.x + player.w / 2 - x, player.y + player.h / 2 - y);
  if (distance < radius * BLAST_PLAYER_REACH) {
    player.inv = 0;
    hurt(BLAST_DAMAGE, 'cBomb', x);
    player.vy = -BLAST_KNOCK_UP_SPEED;
  }
  for (const foe of foes)
    if (!foe.dead && Math.hypot(foe.x + foe.w / 2 - x, foe.y + foe.h / 2 - y) < radius * BLAST_FOE_REACH)
      killFoe(foe, 'bomb');
  for (const bomb of bombs)
    if (bomb.fuse > BLAST_CHAIN_FUSE && Math.hypot(bomb.x - x, bomb.y - y) < radius * BLAST_CHAIN_REACH)
      bomb.fuse = BLAST_CHAIN_FUSE;
  for (const pickup of pickups) {
    if (pickup.still && Math.hypot(pickup.x - x, pickup.y - y) < radius) pickup.still = false;
    if (pickup.still) continue;
    const dx = pickup.x - x,
      dy = pickup.y - y,
      distance = Math.hypot(dx, dy) || 1;
    if (distance < radius * BLAST_PICKUP_REACH) {
      pickup.vx += (dx / distance) * BLAST_PICKUP_PUSH;
      pickup.vy += (dy / distance) * BLAST_PICKUP_PUSH - BLAST_PICKUP_LIFT;
    }
  }
  for (const crate of crates)
    if (!crate.open && Math.hypot(crate.x + 6 - x, crate.y + 5 - y) < radius) openCrate(crate);
  for (const pot of pots) if (!pot.broken && Math.hypot(pot.x + 5 - x, pot.y + 5 - y) < radius) breakPot(pot);
  save();
}
// The drill tank holds this much fuel; the gauge shows it as a percentage.
const FULL_TANK = 100;
function addFuel(amount) {
  player.fuel = Math.min(FULL_TANK, player.fuel + amount);
}
// What a crate gives: always some wood, maybe beans, scrap, a recipe or a cosmetic. Otherwise one
// roll picks the first entry whose share it is below: the drill (if the player has none), the bow
// (if they have no weapon), bombs, ropes, fuel, ammunition; else a heart. The amounts match the
// texts shown ('plus2Bombs', 'fuel50', ...).
const CRATE_EXTRA_WOOD_CHANCE = 0.5;
const CRATE_BEANS_CHANCE = 0.18;
const CRATE_SCRAP_CHANCE = 0.25;
const CRATE_RECIPE_CHANCE = 0.12;
const CRATE_COSMETIC_CHANCE = 0.16;
const CRATE_DRILL_BELOW = 0.3;
const CRATE_BOW_BELOW = 0.42;
const CRATE_BOMBS_BELOW = 0.48;
const CRATE_ROPES_BELOW = 0.72;
const CRATE_FUEL_BELOW = 0.84;
const CRATE_AMMO_BELOW = 0.92;
const CRATE_DRILL_FUEL = 60;
const CRATE_BOW_ARROWS = 6;
const CRATE_BOMBS = 2;
const CRATE_ROPES = 2;
const CRATE_FUEL = 50;
const CRATE_ARROWS = 5;
const CRATE_AMMO = 4;
// The heart can fill up to the best health of the run, and always to at least this.
const CRATE_HEART_LIMIT = 4;
function openCrate(crate) {
  crate.open = true;
  sfx.crate();
  particle(crate.x + 6, crate.y + 5, ['#a8743c', '#7a5228'], 10, 2, 30, 0.2, 2);
  dropMat('wood', crate.x + 6, crate.y + 4, 1 + (Math.random() < CRATE_EXTRA_WOOD_CHANCE ? 1 : 0));
  if (Math.random() < CRATE_BEANS_CHANCE) dropMat('beans', crate.x + 6, crate.y + 4);
  if (Math.random() < CRATE_SCRAP_CHANCE) dropMat('scrap', crate.x + 6, crate.y + 4);
  if (Math.random() < CRATE_RECIPE_CHANCE) {
    const locked = lockedRecipes();
    if (locked.length) {
      addPickup('recipe', crate.x + 2, crate.y, { vy: -2, rid: pickRandom(locked).id, value: 0 });
      return;
    }
  }
  if (Math.random() < CRATE_COSMETIC_CHANCE && gainCosmetic(randomCosmetic(), crate.x + 6, crate.y - 6)) {
    renderHotbar();
    return;
  }
  const roll = Math.random();
  let text;
  if (!player.hasDrill && roll < CRATE_DRILL_BELOW) {
    player.hasDrill = true;
    player.fuel = CRATE_DRILL_FUEL;
    text = t('foundDrill');
    sfx.relic();
  } else if (!player.weapons.length && roll < CRATE_BOW_BELOW) {
    giveWeapon('bow');
    player.slot = 1;
    player.arrows += CRATE_BOW_ARROWS;
    text = t('foundBow');
    sfx.relic();
  } else if (roll < CRATE_BOMBS_BELOW) {
    player.bombs += CRATE_BOMBS;
    text = t('plus2Bombs');
  } else if (roll < CRATE_ROPES_BELOW) {
    player.ropes += CRATE_ROPES;
    text = t('plus2Ropes');
  } else if (roll < CRATE_FUEL_BELOW && player.hasDrill) {
    addFuel(CRATE_FUEL);
    text = t('fuel50');
  } else if (roll < CRATE_AMMO_BELOW && ammoKind()) {
    const ammoField = ammoKind();
    player[ammoField] += ammoField === 'arrows' ? CRATE_ARROWS : CRATE_AMMO;
    text = ammoField === 'arrows' ? t('plus5Arrows') : t('plus4Ammo');
  } else {
    player.hp = Math.min(player.hp + 1, Math.max(player.maxHp, CRATE_HEART_LIMIT));
    text = t('plusHeart');
  }
  floatText(crate.x + 6, crate.y - 6, text, '#ffe7a8');
  renderHotbar();
}

/* =========================================================== toolbar: left mouse = pickaxe, right mouse = selected */
const SLOTS = ['drill', 'weapon', 'rod', 'bomb', 'rope', 'stone', 'plank', 'fire', 'torch'];
const WEAPONS = {
  whip: { n: { en: 'Whip', fi: 'Ruoska' }, ic: 'whip', cd: 22 },
  bow: { n: { en: 'Bow', fi: 'Jousipyssy' }, ic: 'bow', cd: 30, am: 'arrows' },
  xbow: { n: { en: 'Crossbow', fi: 'Varsijousi' }, ic: 'xbow', cd: 58, am: 'arrows' },
  pistol: { n: { en: 'Scrap pistol', fi: 'Romupistooli' }, ic: 'pistol', cd: 16, am: 'ammo' },
  gun: { n: { en: 'Scrap shotgun', fi: 'Romuhaulikko' }, ic: 'gun', cd: 46, am: 'ammo' },
};
const currentWeapon = () => player.weapons[player.wi] || null;
function ammoKind() {
  if (player.weapons.some(w => WEAPONS[w].am === 'arrows')) return 'arrows';
  if (player.weapons.some(w => WEAPONS[w].am === 'ammo')) return 'ammo';
  return null;
}
function giveWeapon(w) {
  if (!player.weapons.includes(w)) player.weapons.push(w);
  player.wi = player.weapons.indexOf(w);
  player.slot = 1;
}
function slotNames() {
  const weapon = currentWeapon();
  return [
    player.hasDrill ? t(player.drill > 2 ? 'drill3' : player.drill > 1 ? 'drill2' : 'drill') : t('noDrillS'),
    weapon
      ? tr(WEAPONS[weapon].n) +
        (WEAPONS[weapon].am
          ? ` · ${player[WEAPONS[weapon].am]} ${t(WEAPONS[weapon].am === 'arrows' ? 'arrowsW' : WEAPONS[weapon].am === 'souls' ? 'soulsW' : 'ammoW')}`
          : '') +
        (player.wdur && player.wdur[weapon] !== undefined ? ` · ${t('usesLeft', player.wdur[weapon])}` : '')
      : t('noWeapon'),
    player.rod ? t('rod') : t('noRodS'),
    t('bomb'),
    t('rope'),
    t('stone'),
    t('plankS'),
    t('fireS'),
    t('torchS'),
  ];
}
function slotIcon(slot) {
  const weapon = currentWeapon();
  return [
    !player.hasDrill
      ? ICON.none
      : player.drill > 2
        ? ICON.drill3
        : player.drill > 1
          ? ICON.drill2
          : ICON.drill,
    weapon ? ICON[WEAPONS[weapon].ic] : ICON.none,
    player.rod ? ICON.rod : ICON.none,
    ICON.bomb,
    ICON.rope,
    ICON.stone,
    ICON.plank,
    ICON.campfireI,
    ICON.torch,
  ][slot];
}
function slotHas(slot) {
  return [
    player.hasDrill,
    player.weapons.length > 0,
    player.rod,
    player.gotBomb || player.bombs > 0,
    player.gotRope || player.ropes > 0,
    player.gotStone || player.stones > 0,
    player.gotPlank || player.planks > 0,
    player.gotFire || player.fires > 0,
    player.gotTorch || player.torches > 0,
  ][slot];
}
// Hotbar slots that hold a counted item: the slot, the player field with the count, and the flag
// that remembers the item was ever carried (a slot stays in the hotbar order once it has been used).
const COUNTED_SLOTS = [
  { slot: 3, field: 'bombs', gotFlag: 'gotBomb' },
  { slot: 4, field: 'ropes', gotFlag: 'gotRope' },
  { slot: 5, field: 'stones', gotFlag: 'gotStone' },
  { slot: 6, field: 'planks', gotFlag: 'gotPlank' },
  { slot: 7, field: 'fires', gotFlag: 'gotFire' },
  { slot: 8, field: 'torches', gotFlag: 'gotTorch' },
];
const HOTBAR_SLOTS = 9;
// New slots join the hotbar order in this order: weapon, drill, rod, then the items.
const HOTBAR_JOIN_ORDER = [1, 0, 2, 3, 4, 5, 6, 7, 8];
const DRILL_SLOT = 0;
const WEAPON_SLOT = 1;
const ROD_SLOT = 2;

function renderHotbar() {
  if (!player) return;
  const element = $('hotbar');
  if (!element.children.length) createHotbarButtons(element);
  for (const { field, gotFlag } of COUNTED_SLOTS) if (player[field] > 0) player[gotFlag] = true;
  player.order = player.order || [];
  for (const i of HOTBAR_JOIN_ORDER) if (slotHas(i) && !player.order.includes(i)) player.order.push(i);
  if (!slotHas(player.slot)) {
    const firstAvailable = player.order.find(slotHas);
    if (firstAvailable !== undefined) player.slot = firstAvailable;
  }
  const names = slotNames(),
    weapon = currentWeapon();
  [...element.children].forEach((button, i) => updateHotbarButton(button, i, names[i], weapon));
  $('fuelGrp').hidden = !player.hasDrill;
}
function createHotbarButtons(element) {
  for (let i = 0; i < HOTBAR_SLOTS; i++) {
    const button = document.createElement('button');
    button.className = 'slot';
    button.type = 'button';
    button.innerHTML = `<img alt=""><span class="k">${i + 1}</span><span class="n"></span>`;
    button.addEventListener('pointerdown', e => {
      e.stopPropagation();
      e.preventDefault();
      ensureAudio();
      pickSlot(i);
    });
    element.appendChild(button);
  }
}
// Shows the slot in its place in the hotbar order with its key number, icon, name, and count, and
// greys it out when it cannot be used.
function updateHotbarButton(button, i, name, weapon) {
  button.hidden = !slotHas(i);
  const position = player.order.indexOf(i);
  button.style.order = position < 0 ? HOTBAR_SLOTS : position;
  button.querySelector('.k').textContent = position < 0 ? '' : position + 1;
  const img = button.querySelector('img');
  const src = slotIcon(i);
  if (img.getAttribute('src') !== src) img.setAttribute('src', src);
  button.classList.toggle('sel', player.slot === i);
  button.title = name;
  button.setAttribute('aria-label', name);
  button.dataset.btn = t('rmb');
  const counted = COUNTED_SLOTS.find(entry => entry.slot === i);
  const unusable = counted
    ? !player[counted.field]
    : (i === WEAPON_SLOT && !weapon) ||
      (i === ROD_SLOT && !player.rod) ||
      (i === DRILL_SLOT && (!player.hasDrill || player.fuel <= 0));
  button.classList.toggle('off', unusable);
  button.querySelector('.n').textContent = hotbarCount(i, counted, weapon);
}
// The number shown on a slot: how many items, the weapon's ammunition, or the drill's fuel.
function hotbarCount(i, counted, weapon) {
  // fires and torches show 0 before the player has had any; the other items show their field as is
  if (counted)
    return counted.field === 'fires' || counted.field === 'torches'
      ? player[counted.field] || 0
      : player[counted.field];
  if (i === WEAPON_SLOT && weapon && WEAPONS[weapon].am) return player[WEAPONS[weapon].am];
  if (i === DRILL_SLOT && player.hasDrill) return Math.round(player.fuel) + '%';
  return '';
}
let slotNameTimer = 0;
function showSlotName() {
  const element = $('slotName');
  element.textContent = slotNames()[player.slot];
  element.classList.add('on');
  clearTimeout(slotNameTimer);
  slotNameTimer = setTimeout(() => element.classList.remove('on'), 1300);
}
function selectSlot(slot) {
  if (!player || !slotHas(slot)) return;
  player.slot = slot;
  if (slot !== 2) player.line = null;
  renderHotbar();
  showSlotName();
}
function slotAtPos(position) {
  return player && player.order && player.order[position] !== undefined ? player.order[position] : position;
}
function stepSlot(direction) {
  if (!player || !player.order || !player.order.length) return;
  let orderIndex = player.order.indexOf(player.slot);
  for (let j = 0; j < 9; j++) {
    orderIndex = (orderIndex + direction + player.order.length) % player.order.length;
    if (slotHas(player.order[orderIndex])) break;
  }
  selectSlot(player.order[orderIndex]);
}
function pickSlot(slot) {
  if (slot === 1 && player.slot === 1 && player.weapons.length > 1) cycleWeapon();
  else selectSlot(slot);
}
function cycleWeapon() {
  if (!player.weapons.length) return;
  player.wi = (player.wi + 1) % player.weapons.length;
  player.slot = 1;
  player.line = null;
  sfx.click();
  renderHotbar();
  showSlotName();
}

/* =========================================================== update */
let drillSoundCounter = 0;
/* =========================================================== player update */
// One simulation step for the player: timers, aim, movement, breathing, tools and interactions, in
// this order. cx is the player's centre before this step's movement; the later phases keep using it.
function updatePlayer() {
  tickPlayerTimers();
  const holdingUp = held.up,
    down = held.down;
  const dir = (held.right ? 1 : 0) - (held.left ? 1 : 0);
  if (dir) player.face = dir;
  const cx = player.x + player.w / 2;
  player.maxDepth = Math.max(player.maxDepth || 0, curDepth());
  updateAim(cx, holdingUp, down);
  player.inWater = inWaterAt(cx, player.y + player.h * 0.6);
  const headUnderwater = inWaterAt(cx, player.y + 2);
  const webbed = isTouchingWeb();
  if (webbed && !player.wasWebbed) unlock('web');
  player.wasWebbed = webbed;
  grabOrLeaveRope(holdingUp, down);
  if (player.climb) climbRope(dir, holdingUp, down);
  else walkSwimAndJump(dir, holdingUp, cx, headUnderwater, webbed);
  updateBreath(cx, headUnderwater);
  burnInLava(cx);
  if (biome === 'cold' && frame % COLD_BREATH_INTERVAL === 0) breatheColdAir(cx);
  if (player.inWater && !player.wasWater) {
    sfx.splash();
    particle(cx, player.y + player.h, '#9fd3f5', 8, 1.6, 20, 0.15, 1);
  }
  player.wasWater = player.inWater;
  // pickaxe: X on the keyboard, left mouse button, touch "Pick"
  if ((held.dig || held.mdig) && player.swingCd <= 0) swingPickaxe(cx);
  updateMelee();
  useSelectedItem(cx);
  showHint(interactWithSurroundings(cx));
  for (const crate of crates) if (!crate.open && overlap(player, crate)) openCrate(crate);
  updatePressurePlates();
  fallOutOfMap();
  showerUnderSprings(cx);
}

// Player fields that count down by one every step while above zero.
const PLAYER_COUNTDOWNS = [
  'scy',
  'inv',
  'acid',
  'poison',
  'haste',
  'trip',
  'swing',
  'swingCd',
  'wcd',
  'whip',
];
const HASTE_SPARKLE_INTERVAL = 8;
function tickPlayerTimers() {
  player.anim++;
  const hasted = player.haste > 0;
  for (const countdown of PLAYER_COUNTDOWNS) if (player[countdown] > 0) player[countdown]--;
  if (hasted && frame % HASTE_SPARKLE_INTERVAL === 0)
    parts.push({
      x: player.x + rand(0, player.w),
      y: player.y + rand(0, player.h),
      vx: 0,
      vy: -0.4,
      life: 20,
      max: 20,
      col: '#ffd27a',
      g: 0,
      sz: 1,
    });
}

/* ----------------------------------------------------------- aim */
// The mouse counts as in use until it has been still for this long.
const MOUSE_IDLE_MS = 6000;
// Share of the remaining angle the aim turns each step, so it swings smoothly.
const AIM_TURN_RATE = 0.3;
// Aiming forward points slightly down (radians), towards the tiles in front of the feet.
const AIM_FORWARD_TILT = 0.15;
function updateAim(cx, holdingUp, down) {
  const target = aimTargetAngle(cx, holdingUp, down);
  let turn = target - player.aimAng;
  turn = Math.atan2(Math.sin(turn), Math.cos(turn));
  player.aimAng += turn * AIM_TURN_RATE;
}
// The cursor while the mouse is in use, otherwise up, down or the facing direction.
function aimTargetAngle(cx, holdingUp, down) {
  const mouseInUse =
    inputMode === 'mouse' &&
    mouse.seen &&
    !isCoarsePointer &&
    (mouse.inside || held.mdig || held.use) &&
    performance.now() - (mouse.t || 0) < MOUSE_IDLE_MS;
  if (mouseInUse && !player.climb) {
    const cursor = mouseWorld();
    const dx = cursor.x - cx;
    const angle = Math.atan2(cursor.y - (player.y + 6), dx);
    if (Math.abs(dx) > 3) player.face = dx > 0 ? 1 : -1;
    return angle;
  }
  if (holdingUp && !player.climb) return -Math.PI / 2;
  if (down && !player.climb) return Math.PI / 2;
  return player.face > 0 ? AIM_FORWARD_TILT : Math.PI - AIM_FORWARD_TILT;
}

/* ----------------------------------------------------------- movement */
function isTouchingWeb() {
  const firstColumn = Math.floor(player.x / TILE_SIZE),
    lastColumn = Math.floor((player.x + player.w) / TILE_SIZE),
    firstRow = Math.floor(player.y / TILE_SIZE),
    lastRow = Math.floor((player.y + player.h) / TILE_SIZE);
  for (let y = firstRow; y <= lastRow; y++)
    for (let x = firstColumn; x <= lastColumn; x++)
      if (x >= 0 && y >= 0 && x < MAP_WIDTH && y < MAP_HEIGHT && tileWebs[tileIndex(x, y)]) return true;
  return false;
}
// Up grabs a rope; so does down while in the air. Moving off the rope lets go.
function grabOrLeaveRope(holdingUp, down) {
  if (!player.climb) {
    const rope = ropeAt();
    if (rope && (holdingUp || (down && !player.onGround))) player.climb = rope;
  }
  if (player.climb && ropeAt() !== player.climb) player.climb = null;
}
const ROPE_CLIMB_SPEED = 1.6;
const ROPE_SLIDE_SPEED = 1.9;
const ROPE_JUMP_SPEED = 4.2;
const ROPE_JUMP_SIDE_SPEED = 2;
function climbRope(dir, holdingUp, down) {
  const rope = player.climb;
  player.x = rope.tx * TILE_SIZE + TILE_SIZE / 2 - player.w / 2;
  player.vx = 0;
  player.vy = holdingUp ? -ROPE_CLIMB_SPEED : down ? ROPE_SLIDE_SPEED : 0;
  // stop just below the top of the rope
  if (player.y + player.vy < rope.top * TILE_SIZE - 4) player.vy = 0;
  player.peak = player.y;
  if (hit.jump) {
    player.climb = null;
    player.vy = -ROPE_JUMP_SPEED;
    player.vx = dir * ROPE_JUMP_SIDE_SPEED;
    sfx.jump();
  } else {
    move(player);
    if (player.hitY) player.vy = 0;
    if (player.onGround && down) player.climb = null;
  }
}
// A jump still works this many steps after walking off a ledge.
const COYOTE_STEPS = 6;
// A jump pressed this many steps before landing still happens on landing.
const JUMP_BUFFER_STEPS = 7;
// In a spider web the player keeps this share of their speed, and moves at most this fast up or down.
const WEB_SIDE_SLOWDOWN = 0.45;
const WEB_FALL_SLOWDOWN = 0.5;
const WEB_MAX_FALL_SPEED = 0.8;
const WEB_MAX_RISE_SPEED = 1;
function walkSwimAndJump(dir, holdingUp, cx, headUnderwater, webbed) {
  accelerateSideways(dir);
  player.coy = player.onGround ? COYOTE_STEPS : player.coy - 1;
  player.jbuf = hit.jump ? JUMP_BUFFER_STEPS : player.jbuf - 1;
  if (player.inWater) swim(holdingUp, cx, headUnderwater);
  else jumpAndFall();
  if (webbed) {
    player.vx *= WEB_SIDE_SLOWDOWN;
    player.vy = Math.min(player.vy * WEB_FALL_SLOWDOWN, WEB_MAX_FALL_SPEED);
    if (player.vy < -WEB_MAX_RISE_SPEED) player.vy = -WEB_MAX_RISE_SPEED;
  }
  const wasOnGround = player.onGround;
  move(player);
  if (player.hitX) player.vx = 0;
  if (player.hitY) player.vy = 0;
  if (!player.onGround) player.peak = Math.min(player.peak, player.y);
  if (player.onGround && !wasOnGround) land(cx);
  if (player.onGround) player.peak = player.y;
  playFootsteps(cx);
}
// Acceleration, friction and top speed differ on ice, on the ground, in the air and in water.
const ICE_ACCELERATION = 0.13;
const GROUND_ACCELERATION = 0.45;
const AIR_ACCELERATION = 0.28;
const WATER_TOP_SPEED = 1.4;
const ICE_TOP_SPEED = 2.5;
const TOP_SPEED = 2.1;
// Share of the speed kept each step with no direction held.
const ICE_FRICTION_KEEP = 0.975;
const GROUND_FRICTION_KEEP = 0.68;
const AIR_FRICTION_KEEP = 0.93;
const VENT_LAUNCH_SLOWDOWN = 0.985;
// Speed above the top speed is allowed up to this margin and bleeds off by this share per step.
const TOP_SPEED_MARGIN = 0.6;
const OVER_TOP_SPEED_SLOWDOWN = 0.9;
// Slower than this counts as standing still.
const MIN_WALK_SPEED = 0.05;
function accelerateSideways(dir) {
  const footRow = Math.floor((player.y + player.h + 1) / TILE_SIZE);
  const onIce =
    player.onGround &&
    (tileAt(Math.floor((player.x + 1) / TILE_SIZE), footRow) === ICE ||
      tileAt(Math.floor((player.x + player.w - 1) / TILE_SIZE), footRow) === ICE);
  const acceleration = onIce ? ICE_ACCELERATION : player.onGround ? GROUND_ACCELERATION : AIR_ACCELERATION,
    topSpeed = player.inWater ? WATER_TOP_SPEED : onIce ? ICE_TOP_SPEED : TOP_SPEED;
  if (dir) player.vx += dir * acceleration;
  else player.vx *= onIce ? ICE_FRICTION_KEEP : player.onGround ? GROUND_FRICTION_KEEP : AIR_FRICTION_KEEP;
  if (player.launch > 0) {
    // a steam vent launch carries the player past the normal top speed
    player.launch--;
    player.vx *= VENT_LAUNCH_SLOWDOWN;
  } else {
    player.vx = clamp(player.vx, -topSpeed - TOP_SPEED_MARGIN, topSpeed + TOP_SPEED_MARGIN);
    if (Math.abs(player.vx) > topSpeed) player.vx *= OVER_TOP_SPEED_SLOWDOWN;
  }
  if (Math.abs(player.vx) < MIN_WALK_SPEED) player.vx = 0;
}
// A swim stroke underwater; at the surface the player jumps out a little lower than on land.
const SWIM_STROKE_SPEED = 2.7;
const JUMP_OUT_OF_WATER_SHARE = 0.85;
// Holding up pushes against the slow sinking.
const SWIM_UP_PUSH = 0.12;
const WATER_GRAVITY = 0.12;
const WATER_MAX_FALL_SPEED = 1.5;
function swim(holdingUp, cx, headUnderwater) {
  if (hit.jump) {
    player.vy = headUnderwater ? -SWIM_STROKE_SPEED : -player.jumpV * JUMP_OUT_OF_WATER_SHARE;
    sfx.splash();
    particle(cx, player.y, '#8fc8f0', 4, 1, 16, 0.1, 1);
  }
  if (holdingUp) player.vy -= SWIM_UP_PUSH;
  applyGravity(player, WATER_GRAVITY, WATER_MAX_FALL_SPEED);
  player.peak = player.y;
}
const GRAVITY = 0.33;
const MAX_FALL_SPEED = 7.5;
// Letting go of jump while still rising faster than this keeps only this share of the speed each step.
const SHORT_JUMP_MIN_SPEED = 2;
const SHORT_JUMP_SLOWDOWN = 0.84;
function jumpAndFall() {
  if (player.jbuf > 0 && player.coy > 0) {
    player.vy = -player.jumpV;
    player.jbuf = 0;
    player.coy = 0;
    sfx.jump();
  }
  // letting go of jump early makes a lower jump (a vent launch is not cut short)
  if (!held.jump && player.vy < -SHORT_JUMP_MIN_SPEED && !(player.launch > 0))
    player.vy *= SHORT_JUMP_SLOWDOWN;
  applyGravity(player, GRAVITY, MAX_FALL_SPEED);
}
// Fall heights in tiles, measured from the highest point of the jump or fall.
const HARD_LANDING_TILES = 3;
const FALL_HURT_TILES = 7.5;
const FALL_HURT_BADLY_TILES = 11;
const HARD_LANDING_SHAKE = 4;
function land(cx) {
  const fallTiles = (player.y - player.peak) / TILE_SIZE;
  particle(cx, player.y + player.h, '#6b5a4c', fallTiles > HARD_LANDING_TILES ? 8 : 2, 1.2, 16, 0.05, 1);
  const shaftLand = landedInStartShaft(cx);
  if (shaftLand) player.safeShaft = false;
  if (player.safeFall || shaftLand) {
    // a safe fall from the surface stays safe until the player is below the ground line
    if (!(level === 1 && player.y / TILE_SIZE <= surface.ground)) player.safeFall = false;
    if (fallTiles > HARD_LANDING_TILES) {
      sfx.land();
      shake = Math.max(shake, HARD_LANDING_SHAKE);
    }
  } else if (fallTiles >= FALL_HURT_TILES + (player.fallPlus || 0) && !player.softBoots)
    hurt(fallTiles >= FALL_HURT_BADLY_TILES + (player.fallPlus || 0) ? 2 : 1, 'cFall');
}
// The first drop down the starting shaft on layer 1 never hurts.
function landedInStartShaft(cx) {
  return (
    player.safeShaft &&
    level === 1 &&
    shaft &&
    Math.abs(cx / TILE_SIZE - shaft.x - 1) < 3 &&
    player.y / TILE_SIZE > surface.ground
  );
}
// Pixels walked between two footstep sounds.
const FOOTSTEP_DISTANCE = 15;
function playFootsteps(cx) {
  if (!player.onGround || Math.abs(player.vx) <= 0.4 || player.inWater) return;
  player.stepAcc = (player.stepAcc || 0) + Math.abs(player.vx);
  if (player.stepAcc > FOOTSTEP_DISTANCE) {
    player.stepAcc = 0;
    sfx.step(tileAt(Math.floor(cx / TILE_SIZE), Math.floor((player.y + player.h + 1) / TILE_SIZE)));
  }
}

/* ----------------------------------------------------------- breath and hazards */
const BREATH_LOSS_UNDERWATER = 0.28;
const BREATH_RECOVERY = 1.4;
const DIVER_ACHIEVEMENT_STEPS = 300;
const DROWNING_DAMAGE_INTERVAL = 50;
function updateBreath(cx, headUnderwater) {
  if (!headUnderwater) {
    underwaterT = 0;
    player.breath = Math.min(player.maxBreath, player.breath + BREATH_RECOVERY);
    return;
  }
  player.breath -= BREATH_LOSS_UNDERWATER;
  underwaterT++;
  if (underwaterT > DIVER_ACHIEVEMENT_STEPS) unlock('diver');
  if (frame % 40 === 0) sfx.bubble();
  if (frame % 12 === 0)
    parts.push({
      x: cx + player.face * 3,
      y: player.y + 2,
      vx: rand(-0.2, 0.2),
      vy: -0.6,
      life: 40,
      max: 40,
      col: '#bfe6ff',
      g: -0.01,
      sz: 1,
    });
  if (player.breath <= 0) {
    player.breath = 0;
    if (frame % DROWNING_DAMAGE_INTERVAL === 0) {
      // drowning hurts through the usual invulnerability after a hit
      player.inv = 0;
      hurt(1, 'cDrown');
    }
  }
}
const LAVA_DAMAGE = 2;
const LAVA_BOUNCE_SPEED = 5.5;
function burnInLava(cx) {
  if (player.dead) return;
  const column = Math.floor(cx / TILE_SIZE);
  const feetInLava = tileAt(column, Math.floor((player.y + player.h - 2) / TILE_SIZE)) === LAVA;
  const headInLava = tileAt(column, Math.floor((player.y + 4) / TILE_SIZE)) === LAVA;
  if (!feetInLava && !headInLava) return;
  if (player.inv <= 0) {
    sfx.sizzle();
    particle(cx, player.y + player.h, ['#ffb347', '#ff6a1a', '#fff1b0'], 14, 2.4, 24, -0.02, 1.5);
  }
  hurt(LAVA_DAMAGE, 'cLava');
  if (!player.dead) player.vy = -LAVA_BOUNCE_SPEED;
}
// Visible breath in the cold biome, a small puff every so often.
const COLD_BREATH_INTERVAL = 70;
function breatheColdAir(cx) {
  for (let k = 0; k < 3; k++)
    parts.push({
      x: cx + player.face * 5,
      y: player.y + 3,
      vx: player.face * rand(0.2, 0.5),
      vy: rand(-0.25, -0.05),
      life: 40,
      max: 40,
      col: 'rgba(230,240,255,.55)',
      g: -0.002,
      sz: 2,
    });
}

/* ----------------------------------------------------------- tools */
// Dust in the colours of the tile at (tx, ty), from its centre.
function tileDust(tx, ty, fallbackColor, count, speed, life, gravity) {
  const color = TILE_BREAK_COLORS[tileAt(tx, ty)] || fallbackColor;
  particle(
    tx * TILE_SIZE + TILE_SIZE / 2,
    ty * TILE_SIZE + TILE_SIZE / 2,
    color,
    count,
    speed,
    life,
    gravity,
    1
  );
}
const PICK_SWING_STEPS = 12;
const PICK_MELEE_REACH = 24;
// Steps between swings with the first pickaxe and the better one, and the damage each does.
const PICK_COOLDOWN = 14;
const BETTER_PICK_COOLDOWN = 11;
const PICK_DAMAGE = 1;
const BETTER_PICK_DAMAGE = 1.5;
// Haste makes swings this much shorter and the drill this much stronger.
const HASTE_SWING_SHARE = 0.55;
const HASTE_DRILL_BOOST = 1.7;
// The aimed spot hits things within this box around it.
const PICK_HIT_BOX = 16;
function swingPickaxe(cx) {
  const aim = aimFor(held.mdig ? 'mouse' : 'key');
  setFaceFromAim(aim);
  player.swing = PICK_SWING_STEPS;
  const baseCooldown = player.pick > 1 ? BETTER_PICK_COOLDOWN : PICK_COOLDOWN;
  player.swingCd = Math.round(baseCooldown * (player.haste > 0 ? HASTE_SWING_SHARE : 1) * (player.digK || 1));
  const side = Math.abs(aim.hx - cx) > 3 ? Math.sign(aim.hx - cx) : player.face,
    damage = player.pick > 1 ? BETTER_PICK_DAMAGE : PICK_DAMAGE;
  // a swing hits creatures first, then things at the aimed spot, and only then digs
  if (startMelee(side, PICK_MELEE_REACH, damage, 'pick')) return;
  const half = PICK_HIT_BOX / 2;
  if (hitStuff({ x: aim.hx - half, y: aim.hy - half, w: PICK_HIT_BOX, h: PICK_HIT_BOX }, damage, cx, 'pick'))
    return;
  if (aim.tx !== null && damageTile(aim.tx, aim.ty, player.pick)) {
    sfx.dig();
    tileDust(aim.tx, aim.ty, '#888', 4, 1.6, 16, 0.15);
  }
}
// The selected hotbar item is used with right mouse, V or touch "Use"; most items also have their own key.
function useSelectedItem(cx) {
  const kind = SLOTS[player.slot];
  const holdingUseOn = item => held.use && kind === item;
  const pressedUseOn = item => hit.use && kind === item;
  // the Use button aims the way it was pressed (mouse or keys); an item's own key aims with the keys
  const aimSourceFor = item => (holdingUseOn(item) && !held[item] ? useSrc : 'key');
  player.drilling = false;
  if (held.drill || holdingUseOn('drill')) runDrill(aimSourceFor('drill'), cx);
  if (hit.cycle) cycleWeapon();
  if ((held.weapon || holdingUseOn('weapon')) && player.wcd <= 0 && player.weapons.length) {
    const aim = aimFor(aimSourceFor('weapon'));
    setFaceFromAim(aim);
    fireWeapon(aim, cx);
  }
  if (hit.fish || pressedUseOn('rod')) useRod(hit.fish ? 'key' : useSrc, cx);
  updateLine(cx);
  if ((hit.bomb || pressedUseOn('bomb')) && player.bombs > 0)
    throwBomb(pressedUseOn('bomb') && useSrc === 'mouse' && !hit.bomb, cx);
  if (pressedUseOn('plank') && player.planks > 0) placePlank(useSrc, cx);
  if (pressedUseOn('torch') && player.torches > 0) placeOrRefuse(placeTorch(), cx);
  if (pressedUseOn('fire') && player.fires > 0) placeOrRefuse(placeFire(), cx);
  if ((hit.throw || pressedUseOn('stone')) && player.stones > 0)
    throwStone(pressedUseOn('stone') && !hit.throw ? useSrc : 'key', cx);
  if ((hit.rope || pressedUseOn('rope')) && player.ropes > 0)
    throwRopeFromPack(pressedUseOn('rope') && useSrc === 'mouse', cx);
}
// Fuel used and damage dealt per step for each drill level (1–3).
const DRILL_FUEL_USE = [0.16, 0.11, 0.015];
const DRILL_DAMAGE = [0.24, 0.42, 0.85];
const DRILL_SOUND_INTERVAL = 5;
const DRILL_SHAKE = 1.2;
// Every DRILL_HIT_INTERVAL steps the drill bit also hits what is in a box around it.
const DRILL_HIT_INTERVAL = 6;
const DRILL_HIT_BOX = 14;
const DRILL_HIT_DAMAGE = 0.35;
// The fuel gauge in the hotbar is redrawn this often while drilling.
const DRILL_HOTBAR_INTERVAL = 20;
function runDrill(aimSource, cx) {
  if (!player.hasDrill) {
    if (!player.noDrillWarn) {
      player.noDrillWarn = true;
      floatText(cx, player.y - 8, t('noDrill'), '#c7d3d9');
    }
    return;
  }
  if (!(player.fuel > 0)) {
    if (!player.fuelWarn) {
      player.fuelWarn = true;
      floatText(cx, player.y - 8, t('noFuel'), '#c7d3d9');
    }
    return;
  }
  const aim = aimFor(aimSource);
  setFaceFromAim(aim);
  player.drilling = true;
  const drillLevel = player.drill > 2 ? 2 : player.drill > 1 ? 1 : 0;
  player.fuel = Math.max(0, player.fuel - DRILL_FUEL_USE[drillLevel]);
  const damage = DRILL_DAMAGE[drillLevel] * (player.haste > 0 ? HASTE_DRILL_BOOST : 1);
  if (aim.tx !== null && damageTile(aim.tx, aim.ty, damage)) {
    if (frame % 3 === 0) tileDust(aim.tx, aim.ty, '#999', 2, 2, 12, 0.1);
    shake = Math.max(shake, DRILL_SHAKE);
  }
  if (frame % DRILL_HIT_INTERVAL === 0) {
    const half = DRILL_HIT_BOX / 2;
    hitStuff(
      { x: aim.hx - half, y: aim.hy - half, w: DRILL_HIT_BOX, h: DRILL_HIT_BOX },
      DRILL_HIT_DAMAGE,
      cx,
      'drill'
    );
  }
  if (++drillSoundCounter % DRILL_SOUND_INTERVAL === 0) sfx.drill();
  if (frame % DRILL_HOTBAR_INTERVAL === 0) renderHotbar();
}
const BOMB_FUSE_STEPS = 150;
function throwBomb(towardsCursor, cx) {
  player.bombs--;
  if (towardsCursor && mouse.seen) bombs.push(bombTowardsCursor(cx));
  else bombs.push(bombFromHand(cx));
  renderHotbar();
}
// Thrown towards the cursor: the further away the cursor, the harder the throw (one more speed for
// every this many pixels, between the minimum and the maximum), and a little upward.
const BOMB_PIXELS_PER_SPEED = 22;
const BOMB_MIN_SPEED = 2;
const BOMB_MAX_SPEED = 6;
const BOMB_LIFT = 1.6;
function bombTowardsCursor(cx) {
  const cursor = mouseWorld();
  const dx = cursor.x - cx,
    dy = cursor.y - (player.y + 4),
    distance = Math.hypot(dx, dy) || 1;
  const power = clamp(distance / BOMB_PIXELS_PER_SPEED, BOMB_MIN_SPEED, BOMB_MAX_SPEED);
  player.face = dx > 0 ? 1 : -1;
  return {
    x: cx - 3,
    y: player.y + 4,
    w: 6,
    h: 6,
    vx: (dx / distance) * power,
    vy: (dy / distance) * power - BOMB_LIFT,
    fuse: BOMB_FUSE_STEPS,
  };
}
// With the keys a bomb is tossed forward, higher when holding up, or dropped at the feet when holding down.
// Some of the player's own speed carries over.
const BOMB_TOSS_SPEED = 3.6;
const BOMB_CARRY_SPEED = 0.5;
const BOMB_HIGH_TOSS_SPEED = 5.2;
const BOMB_TOSS_UP_SPEED = 3.2;
function bombFromHand(cx) {
  const drop = held.down;
  return {
    x: cx - 3 + (drop ? 0 : player.face * 4),
    y: player.y + 4,
    w: 6,
    h: 6,
    vx: drop ? 0 : player.face * BOMB_TOSS_SPEED + player.vx * BOMB_CARRY_SPEED,
    vy: drop ? 0 : held.up ? -BOMB_HIGH_TOSS_SPEED : -BOMB_TOSS_UP_SPEED,
    fuse: BOMB_FUSE_STEPS,
  };
}
function placeOrRefuse(placed, cx) {
  if (placed) renderHotbar();
  else {
    sfx.nope();
    floatText(cx, player.y - 8, t('cantPlace'), '#ffb0a0');
  }
}
// A rope is thrown down when holding down (or when the cursor is below the feet), otherwise up.
function throwRopeFromPack(towardsCursor, cx) {
  let down = held.down;
  if (towardsCursor && mouse.seen) {
    const cursor = mouseWorld();
    down = cursor.y > player.y + player.h + 4;
    if (down) player.face = cursor.x > cx ? 1 : -1;
  }
  if (throwRope(down)) {
    player.ropes--;
    renderHotbar();
  }
}

/* ----------------------------------------------------------- interactions */
// Most hints have a touch-screen version under the same key with a T at the end.
const hintFor = (key, ...args) => t(isCoarsePointer ? key + 'T' : key, ...args);
const MAX_CARRIED_STONES = 8;
// Returns the hint for what the player can do here, and does it when the action key was pressed.
function interactWithSurroundings(cx) {
  let hintText = interactWithDoorTradersAndPeople(cx);
  for (const extraHint of [debugHint, tentHint, secretsHint, voidHint])
    if (!hintText) hintText = extraHint(player, cx) || '';
  puffNearbySporeMushrooms(cx);
  if (!hintText) hintText = interactWithFood(cx);
  if (!hintText && player.stones < MAX_CARRIED_STONES) hintText = interactWithRocks(cx);
  return hintText;
}
// The player can trade with the merchant and talk to people within this reach.
const MERCHANT_REACH_X = 3 * TILE_SIZE;
const MERCHANT_REACH_Y = 2 * TILE_SIZE;
const TALK_REACH_X = 1.8 * TILE_SIZE;
const TALK_REACH_Y = 1.2 * TILE_SIZE;
// The door, the traders and the people; when several are close, the last one's hint is shown.
function interactWithDoorTradersAndPeople(cx) {
  let hintText = '';
  if (overlap(player, door)) {
    hintText = hintFor('hintDoor');
    if (hit.up || hit.act) enterDoor();
  }
  if (
    shop &&
    Math.abs(shop.merchant.x + 7 - cx) < MERCHANT_REACH_X &&
    Math.abs(shop.merchant.y + 9 - (player.y + player.h / 2)) < MERCHANT_REACH_Y
  ) {
    hintText = hintFor('hintShop');
    if (!shop.greeted) {
      shop.greeted = true;
      floatText(shop.merchant.x + 7, shop.merchant.y - 6, t('welcome'), '#f3dfb0');
    }
    if (hit.act) openShop();
  }
  if (nearJunk(cx, player.y + player.h / 2)) {
    hintText = hintFor('hintJunk');
    if (!junk.greeted) {
      junk.greeted = true;
      floatText(junk.merchant.x + 7, junk.merchant.y - 6, t('junkHi'), '#f3dfb0');
    }
    if (hit.act) openShop(junk);
  }
  const nearbyNpc = npcs.find(
    npc => Math.abs(npc.x - cx) < TALK_REACH_X && Math.abs(npc.y - (player.y + player.h)) < TALK_REACH_Y
  );
  if (nearbyNpc) {
    hintText = hintFor('hintTalk', npcTitle(nearbyNpc));
    if (hit.act) talkTo(nearbyNpc);
  }
  return hintText;
}
// Puffball mushrooms burst when the player comes near, then wait for their cooldown.
function puffNearbySporeMushrooms(cx) {
  for (const food of foods)
    if (food.kind === 'mushP') {
      if (food.cd > 0) food.cd--;
      else if (
        Math.hypot(food.x + 5 - cx, food.y + 5 - (player.y + player.h / 2)) < 1.7 * TILE_SIZE &&
        !player.dead
      )
        puffSpores(food);
    }
}
// Food within this reach of the player's middle and feet can be eaten.
const EAT_REACH_X = 12;
const EAT_REACH_Y = 14;
function interactWithFood(cx) {
  const food = foods.find(
    food =>
      food.kind !== 'mushP' &&
      Math.abs(food.x + 5 - cx) < EAT_REACH_X &&
      Math.abs(food.y + 5 - (player.y + player.h - 4)) < EAT_REACH_Y
  );
  if (!food) return '';
  const hintText = hintFor('hintEat', tr(FOOD[food.kind]));
  if (hit.act) {
    eatFood(food);
    hit.act = false;
  }
  return hintText;
}
function interactWithRocks(cx) {
  const rock = rocks.find(
    rock =>
      !rock.thrown && Math.abs(rock.x + 3 - cx) < 12 && Math.abs(rock.y - (player.y + player.h - 3)) < 14
  );
  if (!rock) return '';
  if (hit.act) pickRock(rock);
  return hintFor('hintRock');
}
function showHint(text) {
  const hint = $('hint');
  if (text) {
    hint.hidden = false;
    if (hint.textContent !== text) hint.textContent = text;
  } else hint.hidden = true;
}

/* ----------------------------------------------------------- pressure plates, falling out, springs */
// Who stands on a tile: 'p' the player, 'r' a rock the player threw, 'o' anything else.
function tilesStoodOn() {
  const pressedAt = new Set();
  const addFeet = (entity, who) => {
    if (!entity.onGround) return;
    const footRow = Math.floor((entity.y + entity.h + 1.5) / TILE_SIZE);
    for (const column of [
      Math.floor((entity.x + 1) / TILE_SIZE),
      Math.floor((entity.x + entity.w - 1) / TILE_SIZE),
    ])
      pressedAt.add(column + ',' + footRow + ',' + who);
  };
  addFeet(player, 'p');
  for (const rock of rocks) addFeet(rock, rock.byPlayer ? 'r' : 'o');
  for (const foe of foes) if (!foe.dead && foe.type !== 'spider') addFeet(foe, 'o');
  return pressedAt;
}
// A pressure plate fires its linked arrow trap once, whoever steps on it.
function updatePressurePlates() {
  const pressedAt = tilesStoodOn();
  for (const link of links) {
    const plate = link.px + ',' + link.py,
      byPlayer = pressedAt.has(plate + ',p'),
      byRock = pressedAt.has(plate + ',r'),
      pressed = byPlayer || byRock || pressedAt.has(plate + ',o');
    if (pressed && !link.pressed) {
      link.anim = 20;
      sfx.click();
      const trap = tileAt(link.tx, link.ty);
      if ((trap === TRAP_LEFT || trap === TRAP_RIGHT) && !link.spent) fireTrapArrow(link, byPlayer, byRock);
    }
    link.pressed = pressed;
    if (link.anim > 0) link.anim--;
  }
}
const TRAP_ARROW_SPEED = 7;
const TRAP_ARROW_LIFE = 240;
function fireTrapArrow(link, byPlayer, byRock) {
  link.spent = true;
  arrows.push({
    x: link.dir < 0 ? link.tx * TILE_SIZE - 1 : link.tx * TILE_SIZE + TILE_SIZE + 1,
    y: link.ty * TILE_SIZE + 8,
    vx: link.dir * TRAP_ARROW_SPEED,
    stuck: false,
    life: TRAP_ARROW_LIFE,
    sx: 0,
    sy: 0,
    trap: byPlayer,
    hp0: player.hp,
  });
  setTimeout(sfx.arrow, 40);
  if (byRock && !byPlayer) unlock('rockplate');
}
// Below the map is a deadly fall, except through the golden hole on the last layer, where the
// ending starts once the player has fallen this far below the map.
const ENDING_FALL_DEPTH = 3 * TILE_SIZE;
// More than any player can have, so the fall always kills.
const FALL_OUT_DAMAGE = MAX_HEARTS + 1;
function fallOutOfMap() {
  if (player.y <= MAP_HEIGHT * TILE_SIZE) return;
  if (bottom) {
    if (player.y > MAP_HEIGHT * TILE_SIZE + ENDING_FALL_DEPTH) startEnding();
  } else hurt(FALL_OUT_DAMAGE, 'cFall');
}
// Standing under a spring's falling water.
function showerUnderSprings(cx) {
  for (const spring of springs) {
    const springX = spring.tx * TILE_SIZE + 5;
    if (cx > springX - 2 && cx < springX + 8 && player.y > spring.ty * TILE_SIZE) {
      if (player.y < fallBottom(spring)) {
        unlock('shower');
        if (frame % 30 === 0) particle(cx, player.y, '#cfeaff', 3, 1, 14, 0.1, 1);
      }
    }
  }
}
// Each new layer tops up the drill tank a little.
const FUEL_PER_LAYER = 25;
function enterDoor() {
  if (state !== 'play') return;
  state = 'trans';
  sfx.door();
  player.vx = 0;
  $('hint').hidden = true;
  $('talk').hidden = true;
  if (player.hp === 1) unlock('lastheart');
  if (levelKills === 0 && level >= 2) unlock('pacifist');
  recordLayerShot();
  irisClose(player.x + player.w / 2, player.y + player.h / 2, 34, () => {
    level++;
    addFuel(FUEL_PER_LAYER);
    player.fuelWarn = false;
    buildLevel();
    state = 'play';
    cam.x = player.x + 5 - viewWidth / 2;
    cam.y = player.y + 20 - viewHeight / 2;
    checkAch();
    renderHotbar();
    irisOpen(player.x + 5, player.y + 30, 46);
  });
}
const FOOD = {
  mushR: { en: 'the red mushroom', fi: 'punainen sieni' },
  mushP: { en: 'the purple mushroom', fi: 'violetti sieni' },
  berryR: { en: 'the red berries', fi: 'punaiset marjat' },
  berryB: { en: 'the blue berries', fi: 'siniset marjat' },
};
// Purple mushrooms make the world swim for TRIP_STEPS; one that puffs spores rests for a while
// before it can puff again. Red mushrooms give HASTE_STEPS of speed; blue berries ease poison.
const SPORE_PUFF_REST_STEPS = 720;
const TRIP_STEPS = 900;
const HASTE_STEPS = 1200;
const BLUE_BERRY_POISON_CURE = 200;
function puffSpores(food) {
  food.cd = SPORE_PUFF_REST_STEPS;
  const x = food.x + 5,
    y = food.y + 3;
  noise(0.6, 0.07, 700, 'bandpass');
  setTimeout(() => tone(520, 0.6, 'sine', 0.02, -260), 60);
  for (let k = 0; k < 34; k++)
    parts.push({
      x: x + rand(-3, 3),
      y: y + rand(-2, 2),
      vx: rand(-0.7, 0.7),
      vy: rand(-0.9, -0.1),
      life: (70 + Math.random() * 50) | 0,
      max: 120,
      col: pickRandom(['rgba(200,150,255,.7)', 'rgba(150,240,220,.6)', 'rgba(255,170,230,.6)']),
      g: -0.004,
      sz: 2,
    });
  player.trip = Math.max(player.trip || 0, TRIP_STEPS);
  floatText(x, y - 10, t('fxTrip'), '#d8a0ff');
}
function eatFood(food) {
  foods = foods.filter(other => other !== food);
  const cx = player.x + player.w / 2;
  sfx.eat();
  if (food.kind === 'mushR') {
    player.haste = HASTE_STEPS;
    floatText(cx, player.y - 10, t('fxHaste'), '#ffb347');
    particle(cx, player.y + 4, ['#ffb347', '#fff1b0'], 12, 1.8, 24, 0, 1);
  } else if (food.kind === 'mushP') {
    player.trip = TRIP_STEPS;
    floatText(cx, player.y - 10, t('fxTrip'), '#d8a0ff');
    particle(cx, player.y + 4, ['#d8a0ff', '#7ff0d8', '#ffb0e0'], 16, 2, 30, 0, 1);
  } else if (food.kind === 'berryR') {
    if (player.hp < MAX_HEARTS) healPlayer(1);
    floatText(cx, player.y - 10, t('plusHeart'), '#ff8a7a');
  } else {
    if (player.hp < MAX_HEARTS) healPlayer(1);
    player.poison = Math.max(0, (player.poison || 0) - BLUE_BERRY_POISON_CURE);
    floatText(cx, player.y - 10, t('fxBlue'), '#8ab0ff');
  }
}
function drawFood(food) {
  const x = Math.round(food.x),
    y = Math.round(food.y);
  if (food.kind === 'mushP') {
    const spent = food.cd > 0,
      capColor = spent ? '#6a4a8a' : '#9a5ad8',
      sway = spent ? 0 : Math.round(Math.sin(frame * 0.05 + food.ph));
    fillRect(x + 4, y + 5, 2, 4, '#efe8dc');
    fillRect(x + 1, y + 3 + (spent ? 1 : 0), 8, 2, capColor);
    fillRect(x + 2, y + 2 + (spent ? 1 : 0) + sway * 0, 6, 1, capColor);
    if (!spent) {
      fillRect(x + 3, y + 1, 4, 1, capColor);
      fillRect(x + 3, y + 3, 1, 1, '#e8c8ff');
      fillRect(x + 6, y + 2, 1, 1, '#e8c8ff');
      if (((frame + food.ph * 40) | 0) % 50 === 0)
        parts.push({
          x: x + 5,
          y: y + 1,
          vx: rand(-0.15, 0.15),
          vy: -0.25,
          life: 40,
          max: 40,
          col: 'rgba(200,150,255,.7)',
          g: 0,
          sz: 1,
        });
    }
  } else if (food.kind === 'mushR') {
    const capColor = '#d83a2a';
    fillRect(x + 4, y + 5, 2, 4, '#efe8dc');
    fillRect(x + 1, y + 3, 8, 2, capColor);
    fillRect(x + 2, y + 2, 6, 1, capColor);
    fillRect(x + 3, y + 1, 4, 1, capColor);
    fillRect(x + 3, y + 3, 1, 1, '#fff');
    fillRect(x + 6, y + 2, 1, 1, '#fff');
  } else {
    const berryColor = food.kind === 'berryR' ? '#e2483d' : '#3a5ad8';
    fillRect(x, y + 5, 10, 4, '#3e6a2a');
    fillRect(x + 1, y + 4, 8, 2, '#4f7a32');
    fillRect(x + 4, y + 3, 2, 2, '#5e9238');
    for (const [berryX, berryY] of [
      [1, 5],
      [4, 6],
      [7, 5],
      [3, 4],
      [8, 7],
    ])
      fillRect(x + berryX, y + berryY, 1, 1, berryColor);
  }
}
// How close, in tiles, the player must stand to click a merchant, or food, a rock or a person.
const MERCHANT_CLICK_REACH = 4;
const CLICK_REACH = 3;

// A click in the world talks, trades, eats, picks up or goes through the door, if the player is
// close enough to the thing under the cursor. Returns whether the click was used.
function clickInteract() {
  const cursor = mouseWorld(),
    playerCenterX = player.x + player.w / 2;
  if (secretsClick(cursor, playerCenterX)) return true;
  if (junk && isMerchantClicked(junk.merchant, cursor, playerCenterX)) {
    openShop(junk);
    return true;
  }
  if (shop && isMerchantClicked(shop.merchant, cursor, playerCenterX)) {
    openShop();
    return true;
  }
  if (overlap(player, door) && isPointInBox(cursor, door.x - 4, door.y - 4, door.x + 20, door.y + 28)) {
    enterDoor();
    return true;
  }
  const withinReach = (x, y) => Math.hypot(x - playerCenterX, y - player.y) < CLICK_REACH * TILE_SIZE;
  const food = foods.find(
    food =>
      food.kind !== 'mushP' &&
      Math.abs(cursor.x - (food.x + 5)) < 9 &&
      Math.abs(cursor.y - (food.y + 5)) < 9 &&
      withinReach(food.x, food.y)
  );
  if (food) {
    eatFood(food);
    return true;
  }
  const rock = rocks.find(
    rock =>
      !rock.thrown &&
      player.stones < MAX_CARRIED_STONES &&
      Math.abs(cursor.x - (rock.x + 3)) < 8 &&
      Math.abs(cursor.y - (rock.y + 2)) < 8 &&
      withinReach(rock.x, rock.y)
  );
  if (rock) {
    pickRock(rock);
    return true;
  }
  // people are measured from the player's feet, since they stand on the ground
  const npc = npcs.find(
    npc =>
      Math.abs(cursor.x - npc.x) < 10 &&
      cursor.y > npc.y - 24 &&
      cursor.y < npc.y + 2 &&
      Math.hypot(npc.x - playerCenterX, npc.y - (player.y + player.h)) < CLICK_REACH * TILE_SIZE
  );
  if (npc) {
    talkTo(npc);
    return true;
  }
  return false;
}
// Whether a point lies strictly inside the box from (left, top) to (right, bottom).
function isPointInBox(point, left, top, right, bottom) {
  return point.x > left && point.x < right && point.y > top && point.y < bottom;
}
function isMerchantClicked(merchant, cursor, playerCenterX) {
  return (
    isPointInBox(
      cursor,
      merchant.x - 4,
      merchant.y - 6,
      merchant.x + merchant.w + 4,
      merchant.y + merchant.h
    ) &&
    Math.hypot(merchant.x + 7 - playerCenterX, merchant.y + 9 - player.y) < MERCHANT_CLICK_REACH * TILE_SIZE
  );
}
function fallBottom(spring) {
  const x = spring.tx;
  let y = spring.ty + 1;
  while (y < MAP_HEIGHT && !isSolid(x, y) && !isWater(x, y)) y++;
  return y * TILE_SIZE;
}

// Updates every enemy and sets the music's danger level from how threatening they are right now.
function updateFoes() {
  const playerCenterX = player.x + player.w / 2,
    playerCenterY = player.y + player.h / 2;
  let threat = 0;
  if (player.dark > 0) player.dark--;
  for (const foe of foes) {
    if (foe.dead) continue;
    threat += updateFoe(foe, playerCenterX, playerCenterY);
  }
  Music.target = clamp(threat, 0, 1);
}

/* ----------------------------------------------------------- what an enemy knows */
// An enemy sees the player within this distance when nothing blocks the view.
const FOE_SIGHT_RANGE = 9 * TILE_SIZE;
// A noise (a broken tile, an explosion) is heard this far, for this many steps after it was made.
const FOE_HEARING_RANGE = 5 * TILE_SIZE;
const NOISE_FRESH_STEPS = 3;
// How long an enemy keeps going for the place where it last noticed the player.
const FOE_MEMORY_STEPS = 240;
// Worms feel footsteps through the ground.
const WORM_FEEL_RANGE = 7 * TILE_SIZE;

// Updates one enemy and returns how much it adds to the music's danger level.
// The centre points: playerCenterX/Y is the player's, foeCenterX/Y the enemy's at the start of the step.
function updateFoe(foe, playerCenterX, playerCenterY) {
  foe.anim++;
  foe.cd--;
  if (foe.hurt > 0) foe.hurt--;
  const foeCenterX = foe.x + foe.w / 2,
    foeCenterY = foe.y + foe.h / 2,
    realDx = playerCenterX - foeCenterX,
    realDy = playerCenterY - foeCenterY,
    dist = Math.hypot(realDx, realDy);
  const sees = foeSeesPlayer(foeCenterX, foeCenterY, playerCenterX, playerCenterY, dist);
  rememberPlayer(foe, sees, playerCenterX, playerCenterY, foeCenterX, foeCenterY);
  const { dx, dy } = directionToPlayer(foe, sees, realDx, realDy, dist, foeCenterX, foeCenterY);
  let threat = 0;
  if (foe.type === 'spider') threat = updateSpider(foe, dx, dy, dist, sees, foeCenterX, foeCenterY);
  else if (EXTRA_UPD[foe.type])
    threat = EXTRA_UPD[foe.type](foe, dx, dy, dist, sees, foeCenterX, foeCenterY) || 0;
  else if (foe.type === 'snake') {
    updateSnake(foe, dx, dy, dist, sees, foeCenterX);
    if (foe.st !== 'slither') threat = 0.4;
  } else if (foe.type === 'mummy') {
    updateMummy(foe, dx, dy, dist, sees, foeCenterX);
    if (foe.st === 'chase') threat = 0.7;
  } else threat = updateWolf(foe, dx, dy, dist, sees, foeCenterX, foeCenterY, playerCenterX);
  if (foe.y > MAP_HEIGHT * TILE_SIZE) foe.dead = true;
  if (
    !foe.dead &&
    tileAt(Math.floor(foeCenterX / TILE_SIZE), Math.floor((foe.y + foe.h - 3) / TILE_SIZE)) === LAVA
  ) {
    sfx.sizzle();
    killFoe(foe, 'lava');
  }
  return threat;
}
// Two sight lines, slightly above and below the centres, so a thin ledge does not hide the player.
function foeSeesPlayer(foeCenterX, foeCenterY, playerCenterX, playerCenterY, dist) {
  return (
    !player.dead &&
    dist < FOE_SIGHT_RANGE &&
    hasLineOfSight(foeCenterX, foeCenterY - 2, playerCenterX, playerCenterY - 2) &&
    hasLineOfSight(foeCenterX, foeCenterY + 2, playerCenterX, playerCenterY + 2)
  );
}
// Enemies only know what they have seen or heard: a remembered position, never the live one.
function rememberPlayer(foe, sees, playerCenterX, playerCenterY, foeCenterX, foeCenterY) {
  if (sees) {
    foe.mx = playerCenterX;
    foe.my = playerCenterY;
    foe.mt = frame;
  } else if (heardNoise(foeCenterX, foeCenterY, FOE_HEARING_RANGE, NOISE_FRESH_STEPS)) {
    foe.mx = lastNoise.x;
    foe.my = lastNoise.y;
    foe.mt = frame;
  }
}
// The live direction when the enemy sees (or feels) the player, else towards the remembered spot, else none.
function directionToPlayer(foe, sees, realDx, realDy, dist, foeCenterX, foeCenterY) {
  const feels = foe.type === 'worm' && dist < WORM_FEEL_RANGE && player.onGround,
    remembers = foe.mt !== undefined && frame - foe.mt < FOE_MEMORY_STEPS;
  if (sees || feels) return { dx: realDx, dy: realDy };
  if (remembers) return { dx: foe.mx - foeCenterX, dy: foe.my - foeCenterY };
  return { dx: 0, dy: 0 };
}
// The enemy hunts while it sees the player within `sightRange`, and keeps going for `memorySteps`
// after it last saw or heard them, as long as it still has somewhere to go.
function isHuntingPlayer(foe, sees, dist, dx, dy, sightRange, memorySteps) {
  return (sees && dist < sightRange) || (foe.mt !== undefined && frame - foe.mt < memorySteps && (dx || dy));
}
// The player lands on the enemy from above (falling, feet near its top) rather than walking into it.
function isStomping(foe, maxDepth) {
  return player.vy > 1 && player.y + player.h - foe.y < maxDepth && !player.climb;
}
// The usual upward speed the player bounces off an enemy with; big enemies throw them higher.
const STOMP_BOUNCE = 4.6;
function bounceOffEnemy(bounceSpeed) {
  player.vy = -bounceSpeed;
  player.peak = player.y;
}
// The player lands on the enemy: it takes `damage` and the player bounces off. Returns whether it
// was a stomp, so the caller can hurt the player otherwise.
function stompEnemy(foe, maxDepth, damage, bounceSpeed) {
  if (!isStomping(foe, maxDepth)) return false;
  damageFoe(foe, damage, player.x + player.w / 2, 'stomp');
  bounceOffEnemy(bounceSpeed);
  return true;
}

// Walks along the floor and turns round at a wall, at the edge of a ledge, or when its turn timer
// runs out; the next turn comes after `turnDelay` plus up to `turnDelaySpread` steps.
function patrolBackAndForth(foe, speed, turnDelay, turnDelaySpread) {
  foe.vx = foe.face * speed;
  foe.turn--;
  const ahead = Math.floor((foe.face > 0 ? foe.x + foe.w + 1 : foe.x - 1) / TILE_SIZE),
    row = Math.floor((foe.y + foe.h - 2) / TILE_SIZE);
  if (isSolid(ahead, row) || !isSolid(ahead, row + 1) || foe.turn <= 0) {
    foe.face *= -1;
    foe.turn = turnDelay + Math.random() * turnDelaySpread;
  }
}
// Counts the steps the player has been out of sight; true (and the count starts over) once there
// have been more than `giveUpSteps`.
function hasLostPlayer(foe, sees, giveUpSteps) {
  if (sees) {
    foe.lost = 0;
    return false;
  }
  foe.lost++;
  if (foe.lost <= giveUpSteps) return false;
  foe.lost = 0;
  return true;
}

/* ----------------------------------------------------------- spider */
// A spider hangs from the ceiling until the player is right below it, then drops and hops around.
// It can wind up and spit venom; only one enemy shot is started per ENEMY_SHOT_GAP steps.
const ENEMY_SHOT_GAP = 120;
const SPIDER_SPIT_WINDUP = 80;
const SPIDER_SPIT_RANGE = 5 * TILE_SIZE;
const SPIDER_MIN_SPIT_RANGE = 2.5 * TILE_SIZE;
// Steps the spider must have watched the player before it spits or hops at them.
const SPIDER_AWARE_BEFORE_SPIT = 45;
const SPIDER_AWARE_BEFORE_HOP = 30;
// Steps the player must stand below a hanging spider before it drops.
const SPIDER_DROP_DELAY = 55;
const SPIDER_THREAT = 0.35;
const SPIDER_THREAT_RANGE = 7 * TILE_SIZE;
// While winding up a spit the spider keeps this share of its speed each step.
const SPIDER_WINDUP_SLOWDOWN = 0.7;
const SPIDER_STOMP_DEPTH = 9;
const SPIDER_POISON_STEPS = 420;
// A hanging spider drops when the player is below it: within this distance sideways and this deep.
const SPIDER_DROP_RANGE_X = 16;
const SPIDER_DROP_RANGE_Y = 7 * TILE_SIZE;
const SPIDER_GRAVITY = 0.3;
const SPIDER_MAX_FALL_SPEED = 7;
const SPIDER_WATER_GRAVITY = 0.1;
const SPIDER_WATER_MAX_FALL_SPEED = 1.5;
const SPIDER_GROUND_SLOWDOWN = 0.8;
// A hop at the player, then a pause of the first value plus up to the spread.
const SPIDER_HOP_SPEED = 1.5;
const SPIDER_HOP_UP_SPEED = 3.6;
const SPIDER_HOP_PAUSE = 95;
const SPIDER_HOP_PAUSE_SPREAD = 70;
// With nothing in sight it hops somewhere at random once its pause is this far below zero.
const SPIDER_WANDER_AFTER = 120;
const SPIDER_WANDER_HOP_SPEED = 1.4;
const SPIDER_WANDER_HOP_UP_SPEED = 3;
const SPIDER_WANDER_PAUSE = 60;
const SPIDER_WALL_BOUNCE_KEEP = 0.5;
function updateSpider(spider, dx, dy, dist, sees, foeCenterX, foeCenterY) {
  if (dx) spider.face = Math.sign(dx);
  if (spider.st === 'hang') updateHangingSpider(spider, dx, dy, dist, sees, foeCenterX, foeCenterY);
  else updateCrawlingSpider(spider, dx, dist, sees, foeCenterX, foeCenterY);
  if (spider.wind > 0) {
    spider.wind--;
    spider.vx *= SPIDER_WINDUP_SLOWDOWN;
    if (spider.wind === 0) {
      // the player got out of sight during the wind-up: try again a little later
      if (sees && onScreen(foeCenterX, foeCenterY)) spit(spider);
      else spider.cd = SPIDER_SPIT_WINDUP;
    }
  }
  spider.charge = spider.wind > 0 ? 1 : 0;
  if (state === 'play' && overlap(player, spider)) {
    if (isStomping(spider, SPIDER_STOMP_DEPTH)) {
      killFoe(spider, 'stomp');
      bounceOffEnemy(STOMP_BOUNCE);
    } else poisonHit(1, 'cBite', foeCenterX, SPIDER_POISON_STEPS);
  }
  return sees && dist < SPIDER_THREAT_RANGE ? SPIDER_THREAT : 0;
}
function updateHangingSpider(spider, dx, dy, dist, sees, foeCenterX, foeCenterY) {
  if (!isSolid(Math.floor(foeCenterX / TILE_SIZE), Math.floor((spider.y - 2) / TILE_SIZE))) {
    // the ceiling it hung from is gone
    spider.st = 'fall';
    return;
  }
  if (sees && Math.abs(dx) < SPIDER_DROP_RANGE_X && dy > 0 && dy < SPIDER_DROP_RANGE_Y) {
    spider.dropT = (spider.dropT || 0) + 1;
    if (spider.dropT > SPIDER_DROP_DELAY) spider.st = 'fall';
    return;
  }
  if (spider.dropT > 0) spider.dropT--;
  watchPlayer(spider, sees);
  if (spiderCanSpit(spider, sees, foeCenterX, foeCenterY) && dist < SPIDER_SPIT_RANGE)
    startSpiderSpit(spider);
}
function updateCrawlingSpider(spider, dx, dist, sees, foeCenterX, foeCenterY) {
  const wet = inWaterAt(foeCenterX, foeCenterY);
  applyGravity(
    spider,
    wet ? SPIDER_WATER_GRAVITY : SPIDER_GRAVITY,
    wet ? SPIDER_WATER_MAX_FALL_SPEED : SPIDER_MAX_FALL_SPEED
  );
  if (spider.onGround) {
    spider.vx *= SPIDER_GROUND_SLOWDOWN;
    spider.hop--;
    watchPlayer(spider, sees);
    const inSpitRange = dist > SPIDER_MIN_SPIT_RANGE && dist < SPIDER_SPIT_RANGE;
    if (spiderCanSpit(spider, sees, foeCenterX, foeCenterY) && inSpitRange) startSpiderSpit(spider);
    else if (!spider.wind && sees && spider.aware > SPIDER_AWARE_BEFORE_HOP && spider.hop <= 0) {
      // hop towards the player
      spider.vx = Math.sign(dx) * SPIDER_HOP_SPEED;
      spider.vy = -SPIDER_HOP_UP_SPEED;
      spider.hop = SPIDER_HOP_PAUSE + Math.random() * SPIDER_HOP_PAUSE_SPREAD;
    } else if (!sees && spider.hop <= -SPIDER_WANDER_AFTER) {
      // wander with a random hop when nothing is in sight
      spider.vx = (Math.random() < 0.5 ? -1 : 1) * SPIDER_WANDER_HOP_SPEED;
      spider.vy = -SPIDER_WANDER_HOP_UP_SPEED;
      spider.hop = SPIDER_WANDER_PAUSE;
    }
  }
  move(spider);
  if (spider.hitX) spider.vx *= -SPIDER_WALL_BOUNCE_KEEP;
  if (spider.hitY) spider.vy = 0;
}
// Counts the steps the spider has had the player in sight without a break.
function watchPlayer(spider, sees) {
  if (sees) spider.aware = (spider.aware || 0) + 1;
  else spider.aware = 0;
}
function spiderCanSpit(spider, sees, foeCenterX, foeCenterY) {
  return (
    !spider.wind &&
    sees &&
    spider.aware > SPIDER_AWARE_BEFORE_SPIT &&
    spider.cd <= 0 &&
    onScreen(foeCenterX, foeCenterY) &&
    frame - lastEnemyShot > ENEMY_SHOT_GAP
  );
}
function startSpiderSpit(spider) {
  spider.wind = SPIDER_SPIT_WINDUP;
  lastEnemyShot = frame;
  sfx.spiderCharge();
}

/* ----------------------------------------------------------- wolf */
// A wolf wanders ('idle'), stops to growl when it sees the player ('watch'), then hunts ('chase').
const WOLF_GRAVITY = 0.33;
const WOLF_MAX_FALL_SPEED = 7.5;
const WOLF_WATER_GRAVITY = 0.1;
const WOLF_WATER_MAX_FALL_SPEED = 1.6;
const WOLF_STOMP_DEPTH = 8;
const WOLF_STOMP_DAMAGE = 1.5;
const WOLF_STOMP_BOUNCE = 5;
// After a bite the wolf jumps back and waits at least this many steps before the next lunge.
const WOLF_BITE_COOLDOWN = 170;
const WOLF_BITE_RECOIL_SPEED = 1.6;
function updateWolf(wolf, dx, dy, dist, sees, foeCenterX, foeCenterY, playerCenterX) {
  const wet = inWaterAt(foeCenterX, foeCenterY);
  applyGravity(
    wolf,
    wet ? WOLF_WATER_GRAVITY : WOLF_GRAVITY,
    wet ? WOLF_WATER_MAX_FALL_SPEED : WOLF_MAX_FALL_SPEED
  );
  wolf.jcd--;
  let threat = 0;
  if (wolf.st === 'watch') wolfWatch(wolf, dx, dist, sees, foeCenterX);
  else if (wolf.st === 'idle') wolfWander(wolf, dist, sees, foeCenterX);
  else threat = wolfChase(wolf, dx, dy, sees);
  move(wolf);
  if (wolf.hitX) {
    wolf.vx = 0;
    if (wolf.st === 'idle') wolf.face *= -1;
  }
  if (wolf.hitY) wolf.vy = 0;
  if (state === 'play' && overlap(player, wolf)) {
    if (isStomping(wolf, WOLF_STOMP_DEPTH)) {
      damageFoe(wolf, WOLF_STOMP_DAMAGE, playerCenterX, 'stomp');
      bounceOffEnemy(WOLF_STOMP_BOUNCE);
    } else {
      // bite, then back off for a while
      hurt(1, 'cWolf', foeCenterX);
      wolf.cd = Math.max(wolf.cd, WOLF_BITE_COOLDOWN);
      wolf.vx = -Math.sign(dx || 1) * WOLF_BITE_RECOIL_SPEED;
    }
  }
  return threat;
}
function wolfGrowl(wolf, foeCenterX) {
  sfx.growl();
  floatText(foeCenterX, wolf.y - 6, t('growl'), '#d9dbe2');
}
const WOLF_GROWL_INTERVAL = 60;
// Steps out of sight before a wolf gives up: while watching, and while chasing.
const WOLF_WATCH_GIVE_UP = 120;
const WOLF_CHASE_GIVE_UP = 180;
const WOLF_WATCH_SLOWDOWN = 0.8;
// The player must be this many pixels to one side before the wolf turns to face them.
const WOLF_WATCH_TURN_DEAD_ZONE = 2;
const WOLF_CHASE_TURN_DEAD_ZONE = 4;
// A watching wolf attacks when the player comes this close.
const WOLF_ATTACK_RANGE = 3 * TILE_SIZE;
const WOLF_NOTICE_RANGE = 8 * TILE_SIZE;
// It watches for the first value plus up to the spread before it attacks anyway.
const WOLF_WATCH_STEPS = 150;
const WOLF_WATCH_STEPS_SPREAD = 90;
const WOLF_WANDER_SPEED = 0.55;
const WOLF_WANDER_TURN_DELAY = 90;
const WOLF_WANDER_TURN_SPREAD = 120;
// A wolf stands its ground and growls, and attacks when the player comes close or waits too long.
function wolfWatch(wolf, dx, dist, sees, foeCenterX) {
  wolf.vx *= WOLF_WATCH_SLOWDOWN;
  if (Math.abs(dx) > WOLF_WATCH_TURN_DEAD_ZONE) wolf.face = Math.sign(dx);
  wolf.watch--;
  if (!sees) wolf.lost++;
  else wolf.lost = 0;
  if (wolf.watch % WOLF_GROWL_INTERVAL === 0) wolfGrowl(wolf, foeCenterX);
  if (wolf.lost > WOLF_WATCH_GIVE_UP) {
    wolf.st = 'idle';
    wolf.lost = 0;
  } else if (dist < WOLF_ATTACK_RANGE || wolf.watch <= 0) {
    wolf.st = 'chase';
    if (!wolf.howled) {
      wolf.howled = true;
      sfx.howl();
      floatText(foeCenterX, wolf.y - 10, t('howl'), '#d9dbe2');
    }
  }
}
// Walks back and forth, turning at walls, ledges and now and then; starts watching on seeing the player.
function wolfWander(wolf, dist, sees, foeCenterX) {
  if (sees && dist < WOLF_NOTICE_RANGE) {
    wolf.st = 'watch';
    wolf.watch = WOLF_WATCH_STEPS + Math.floor(Math.random() * WOLF_WATCH_STEPS_SPREAD);
    wolf.lost = 0;
    wolf.vx = 0;
    wolfGrowl(wolf, foeCenterX);
  } else if (wolf.onGround)
    patrolBackAndForth(wolf, WOLF_WANDER_SPEED, WOLF_WANDER_TURN_DELAY, WOLF_WANDER_TURN_SPREAD);
}
const WOLF_LUNGE_COOLDOWN = 160;
// After a lunge the wolf backs off while its cooldown is above this.
const WOLF_BACK_OFF_UNTIL = 100;
const WOLF_THREAT_SEEN = 0.6;
const WOLF_THREAT_UNSEEN = 0.25;
// The lunge starts within this distance sideways and up or down.
const WOLF_LUNGE_RANGE_X = 2.2 * TILE_SIZE;
const WOLF_LUNGE_RANGE_Y = 1.2 * TILE_SIZE;
const WOLF_LUNGE_SPEED = 2.4;
const WOLF_LUNGE_UP_SPEED = 1.5;
// Running: speed changes by these amounts each step, toward or away from the player, up to the top speed.
const WOLF_RUN_ACCELERATION = 0.14;
const WOLF_BACK_OFF_ACCELERATION = 0.12;
const WOLF_RUN_SPEED = 1.2;
// Jumping up a one-tile step, or up to a ledge the player stands on, with a pause before the next jump.
const WOLF_STEP_JUMP_SPEED = 4.4;
const WOLF_STEP_JUMP_PAUSE = 40;
const WOLF_LEDGE_JUMP_SPEED = 4.8;
const WOLF_LEDGE_JUMP_PAUSE = 70;
// The ledge counts when it is this far above the wolf and at most this far to the side.
const WOLF_LEDGE_MIN_HEIGHT = 1.2 * TILE_SIZE;
const WOLF_LEDGE_MAX_HEIGHT = 2.2 * TILE_SIZE;
const WOLF_LEDGE_RANGE_X = 2.5 * TILE_SIZE;
// Runs at the player, lunges when close, and jumps up steps and ledges. Returns the threat level.
function wolfChase(wolf, dx, dy, sees) {
  if (hasLostPlayer(wolf, sees, WOLF_CHASE_GIVE_UP)) wolf.st = 'idle';
  const towards = Math.abs(dx) > WOLF_CHASE_TURN_DEAD_ZONE ? Math.sign(dx) : wolf.face;
  wolf.face = towards;
  const threat = sees ? WOLF_THREAT_SEEN : WOLF_THREAT_UNSEEN;
  if (!wolf.onGround) return threat;
  if (wolf.cd <= 0 && sees && Math.abs(dx) < WOLF_LUNGE_RANGE_X && Math.abs(dy) < WOLF_LUNGE_RANGE_Y) {
    wolf.vx = towards * WOLF_LUNGE_SPEED;
    wolf.vy = -WOLF_LUNGE_UP_SPEED;
    wolf.cd = WOLF_LUNGE_COOLDOWN;
    sfx.growl();
    return threat;
  }
  const backOff = wolf.cd > WOLF_BACK_OFF_UNTIL;
  wolf.vx = clamp(
    wolf.vx + (backOff ? -towards * WOLF_BACK_OFF_ACCELERATION : towards * WOLF_RUN_ACCELERATION),
    -WOLF_RUN_SPEED,
    WOLF_RUN_SPEED
  );
  const ahead = Math.floor((towards > 0 ? wolf.x + wolf.w + 2 : wolf.x - 2) / TILE_SIZE),
    row = Math.floor((wolf.y + wolf.h - 2) / TILE_SIZE);
  if (isSolid(ahead, row) && wolf.jcd <= 0 && !isSolid(ahead, row - 1)) {
    // a one-tile step in the way
    wolf.vy = -WOLF_STEP_JUMP_SPEED;
    wolf.jcd = WOLF_STEP_JUMP_PAUSE;
  } else if (
    dy < -WOLF_LEDGE_MIN_HEIGHT &&
    dy > -WOLF_LEDGE_MAX_HEIGHT &&
    Math.abs(dx) < WOLF_LEDGE_RANGE_X &&
    wolf.jcd <= 0
  ) {
    // the player is on a ledge just above
    wolf.vy = -WOLF_LEDGE_JUMP_SPEED;
    wolf.jcd = WOLF_LEDGE_JUMP_PAUSE;
  }
  return threat;
}
/* ----------------------------------------------------------- snake */
// Snakes and mummies are heavy and fall alike.
const SNAKE_AND_MUMMY_GRAVITY = 0.33;
const SNAKE_AND_MUMMY_MAX_FALL_SPEED = 7.5;
// A snake slithers about; when the player is close and level with it, it coils (the warning) and strikes.
const SNAKE_STRIKE_RANGE = 4.5 * TILE_SIZE;
const SNAKE_STRIKE_RANGE_Y = 1.2 * TILE_SIZE;
const SNAKE_COIL_STEPS = 42;
const SNAKE_COIL_SLOWDOWN = 0.6;
const SNAKE_STRIKE_STEPS = 22;
const SNAKE_STRIKE_SPEED = 3.1;
const SNAKE_STRIKE_UP_SPEED = 1.6;
const SNAKE_STRIKE_COOLDOWN = 100;
const SNAKE_SLITHER_SPEED = 0.35;
const SNAKE_TURN_DELAY = 120;
const SNAKE_TURN_SPREAD = 120;
const SNAKE_STOMP_DEPTH = 6;
const SNAKE_STOMP_DAMAGE = 2;
const SNAKE_POISON_STEPS = 540;
function updateSnake(foe, dx, dy, dist, sees, foeCenterX) {
  applyGravity(foe, SNAKE_AND_MUMMY_GRAVITY, SNAKE_AND_MUMMY_MAX_FALL_SPEED);
  if (foe.cd > 0) foe.cd--;
  if (foe.st === 'slither') {
    if (
      sees &&
      dist < SNAKE_STRIKE_RANGE &&
      Math.abs(dy) < SNAKE_STRIKE_RANGE_Y &&
      foe.cd <= 0 &&
      onScreen(foeCenterX, foe.y)
    ) {
      foe.st = 'coil';
      foe.t = SNAKE_COIL_STEPS;
      foe.face = Math.sign(dx) || foe.face;
      foe.vx = 0;
      sfx.snakeHiss();
    } else if (foe.onGround)
      patrolBackAndForth(foe, SNAKE_SLITHER_SPEED, SNAKE_TURN_DELAY, SNAKE_TURN_SPREAD);
  } else if (foe.st === 'coil') {
    foe.vx *= SNAKE_COIL_SLOWDOWN;
    foe.face = Math.sign(dx) || foe.face;
    if (--foe.t <= 0) {
      foe.st = 'strike';
      foe.t = SNAKE_STRIKE_STEPS;
      foe.vx = foe.face * SNAKE_STRIKE_SPEED;
      foe.vy = -SNAKE_STRIKE_UP_SPEED;
    }
  } else {
    if (--foe.t <= 0) {
      foe.st = 'slither';
      foe.cd = SNAKE_STRIKE_COOLDOWN;
    }
  }
  move(foe);
  if (foe.hitX) {
    foe.face *= -1;
    foe.vx = 0;
  }
  if (foe.hitY) foe.vy = 0;
  if (state === 'play' && overlap(player, foe)) {
    if (!stompEnemy(foe, SNAKE_STOMP_DEPTH, SNAKE_STOMP_DAMAGE, STOMP_BOUNCE))
      poisonHit(1, 'cSnake', foeCenterX, SNAKE_POISON_STEPS);
  }
}
function drawSnake(snake) {
  ctx.save();
  ctx.translate(Math.round(snake.x + snake.w / 2), Math.round(snake.y + snake.h));
  if (snake.face < 0) ctx.scale(-1, 1);
  const scaleLight = snake.hurt ? '#c8e0a0' : '#5a8a3a',
    scaleDark = '#3e6a26',
    bellyColor = '#d8c04a',
    raise = snake.st === 'coil' ? 5 : snake.st === 'strike' ? 2 : 0;
  for (let i = 0; i < 7; i++) {
    const x = -8 + i * 2,
      wiggle = Math.sin(snake.anim * 0.25 - i * 0.9) * (snake.st === 'slither' ? 1 : 0.4);
    fillRect(x, -3 + wiggle, 2, 3, i % 2 ? scaleLight : scaleDark);
    if (i % 3 === 1) fillRect(x, -3 + wiggle, 1, 1, bellyColor);
  }
  fillRect(5, -4 - raise, 4, 3, scaleLight);
  fillRect(6, -4 - raise, 3, 1, scaleDark);
  fillRect(8, -3 - raise, 1, 1, '#1a1410');
  if ((snake.anim >> 3) % 3 === 0 || snake.st !== 'slither') {
    fillRect(9, -2 - raise, 2, 1, '#e2483d');
    fillRect(11, -3 - raise, 1, 1, '#e2483d');
    fillRect(11, -1 - raise, 1, 1, '#e2483d');
  }
  if (raise) {
    fillRect(4, -2 - raise, 2, raise, scaleDark);
  }
  ctx.restore();
}
function poisonHit(damage, cause, fromX, dur) {
  if (player.inv > 0 || player.dead || state !== 'play') return;
  hurt(damage, cause, fromX);
  applyPoison(dur);
}
function applyPoison(dur) {
  if (player.dead) return;
  if (player.poison <= 0) floatText(player.x + player.w / 2, player.y - 10, t('poisoned'), '#9be86a');
  player.poison = Math.max(player.poison || 0, Math.round(dur * (player.poisonK || 1)));
}
let lastEnemyShot = -999;
function onScreen(x, y) {
  return x > cam.x + 6 && x < cam.x + viewWidth - 6 && y > cam.y + 6 && y < cam.y + viewHeight - 6;
}
/* fireballs leap from lava and bounce along the floor in the scorching layers */
let fireballs = [],
  flies = [],
  firstGround = 8,
  levelTime = 0,
  nextAmbient = 600,
  inputMode = 'mouse';
let runKills = {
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
  },
  runFinds = 0;
function curDepth() {
  return player
    ? Math.max(0, Math.floor((level - 1) * MAP_HEIGHT - firstGround + (player.y + player.h) / TILE_SIZE))
    : 0;
}
// In hot places, lava near the player spits a fireball now and then, a few at a time at most.
const LAVA_SPIT_STEPS = 75;
const MAX_FIREBALLS = 4;
// Lava stays calm for the first 8 seconds on a layer.
const LAVA_CALM_STEPS = 480;
// A fireball dies after this many bounces or steps.
const FIREBALL_MAX_BOUNCES = 4;
const FIREBALL_MAX_LIFE = 420;
// Lava is looked for this many times at random spots within the reach (in tiles; the lower reach is one
// more because the random pick is rounded down), but not closer than the minimum to the side.
const LAVA_SPIT_TRIES = 30;
const LAVA_SPIT_REACH_X = 14;
const LAVA_SPIT_REACH_UP = 8;
const LAVA_SPIT_REACH_DOWN = 9;
const LAVA_SPIT_MIN_DISTANCE = 4;
const FIREBALL_MAX_SIDE_SPEED = 1.5;
const FIREBALL_MIN_UP_SPEED = 5.5;
const FIREBALL_MAX_UP_SPEED = 7.5;
const FIREBALL_GRAVITY = 0.22;
const FIREBALL_MAX_FALL_SPEED = 7;
// Share of the falling speed kept on bouncing off a floor.
const FIREBALL_BOUNCE = 0.72;
// A fireball just spat from the lava does not die in it straight away.
const FIREBALL_LAVA_GRACE_STEPS = 10;

function updateFireballs() {
  if (
    (biome === 'hot' || biome === 'void') &&
    state === 'play' &&
    levelTime > LAVA_CALM_STEPS &&
    frame % LAVA_SPIT_STEPS === 0 &&
    fireballs.length < MAX_FIREBALLS
  )
    spitFireballFromLava();
  for (const fireball of fireballs) updateFireball(fireball);
  fireballs = fireballs.filter(fireball => !fireball.dead);
}
// Looks for open lava near the player, but not right next to them, and throws a fireball up from it.
function spitFireballFromLava() {
  const playerTileX = Math.floor((player.x + player.w / 2) / TILE_SIZE),
    playerTileY = Math.floor(player.y / TILE_SIZE);
  for (let attempt = 0; attempt < LAVA_SPIT_TRIES; attempt++) {
    const x = playerTileX + Math.floor(rand(-LAVA_SPIT_REACH_X, LAVA_SPIT_REACH_X)),
      y = playerTileY + Math.floor(rand(-LAVA_SPIT_REACH_UP, LAVA_SPIT_REACH_DOWN));
    if (
      Math.abs(x - playerTileX) >= LAVA_SPIT_MIN_DISTANCE &&
      tileAt(x, y) === LAVA &&
      !IS_LIQUID[tileAt(x, y - 1)] &&
      !isSolid(x, y - 1)
    ) {
      fireballs.push({
        x: x * TILE_SIZE + 5,
        y: y * TILE_SIZE - 6,
        w: 6,
        h: 6,
        vx: rand(-FIREBALL_MAX_SIDE_SPEED, FIREBALL_MAX_SIDE_SPEED),
        vy: -rand(FIREBALL_MIN_UP_SPEED, FIREBALL_MAX_UP_SPEED),
        b: 0,
        life: 0,
      });
      sfx.whoosh();
      return;
    }
  }
}
// A fireball falls, bounces off floors and walls, trails sparks, and dies back in the lava, after
// too many bounces, or when it hits the player.
function updateFireball(fireball) {
  fireball.life++;
  applyGravity(fireball, FIREBALL_GRAVITY, FIREBALL_MAX_FALL_SPEED);
  const speedYBeforeMove = fireball.vy,
    speedXBeforeMove = fireball.vx;
  move(fireball);
  if (fireball.hitY > 0) {
    fireball.vy = -Math.abs(speedYBeforeMove) * FIREBALL_BOUNCE;
    fireball.b++;
    particle(fireball.x + 3, fireball.y + 6, ['#ffb347', '#ff6a1a'], 4, 1.2, 14, 0.1, 1);
  } else if (fireball.hitY < 0) fireball.vy = 0;
  if (fireball.hitX) fireball.vx = -speedXBeforeMove;
  if (frame % 2 === 0)
    parts.push({
      x: fireball.x + 3 + rand(-1, 1),
      y: fireball.y + 3,
      vx: rand(-0.2, 0.2),
      vy: -0.2,
      life: 16,
      max: 16,
      col: pickRandom(['#ffd27a', '#ff8a3a', '#ff5a1a']),
      g: -0.01,
      sz: 1,
    });
  const fallingIntoLava =
    tileAt(Math.floor((fireball.x + 3) / TILE_SIZE), Math.floor((fireball.y + 3) / TILE_SIZE)) === LAVA &&
    fireball.vy > 0 &&
    fireball.life > FIREBALL_LAVA_GRACE_STEPS;
  if (fallingIntoLava || fireball.b > FIREBALL_MAX_BOUNCES || fireball.life > FIREBALL_MAX_LIFE)
    fireball.dead = true;
  if (state === 'play' && !player.dead && overlap(player, fireball)) {
    hurt(1, 'cFire', fireball.x + 3);
    fireball.dead = true;
  }
}
// A mummy shuffles along with pauses; once it sees the player it groans and follows them for a
// long time, climbing one-tile steps.
const MUMMY_NOTICE_RANGE = 7 * TILE_SIZE;
const MUMMY_NOTICE_SHAKE = 3;
const MUMMY_SHUFFLE_SPEED = 0.42;
// Chance per step to stop, for the first value plus up to the spread.
const MUMMY_PAUSE_CHANCE = 0.004;
const MUMMY_PAUSE = 60;
const MUMMY_PAUSE_SPREAD = 90;
const MUMMY_GIVE_UP = 420;
const MUMMY_TURN_DEAD_ZONE = 3;
const MUMMY_CHASE_SPEED = 1.25;
const MUMMY_STEP_JUMP_SPEED = 4.4;
// Steps between groans while chasing (the first one comes sooner), and how loud the later ones are.
const MUMMY_FIRST_GROAN = 220;
const MUMMY_GROAN_INTERVAL = 220;
const MUMMY_GROAN_SPREAD = 160;
const MUMMY_GROAN_VOLUME = 0.7;
const MUMMY_STOMP_DEPTH = 8;
const MUMMY_STOMP_BOUNCE = 5;
function updateMummy(foe, dx, dy, dist, sees, foeCenterX) {
  applyGravity(foe, SNAKE_AND_MUMMY_GRAVITY, SNAKE_AND_MUMMY_MAX_FALL_SPEED);
  if (foe.st === 'patrol') {
    if (sees && dist < MUMMY_NOTICE_RANGE) {
      foe.st = 'chase';
      foe.groan = MUMMY_FIRST_GROAN;
      sfx.groan();
      shake = Math.max(shake, MUMMY_NOTICE_SHAKE);
    } else if (foe.onGround) {
      if (foe.pause > 0) {
        foe.pause--;
        foe.vx = 0;
      } else {
        foe.vx = foe.face * MUMMY_SHUFFLE_SPEED;
        if (Math.random() < MUMMY_PAUSE_CHANCE) foe.pause = MUMMY_PAUSE + Math.random() * MUMMY_PAUSE_SPREAD;
      }
    }
  } else {
    if (hasLostPlayer(foe, sees, MUMMY_GIVE_UP)) foe.st = 'patrol';
    const heading = Math.abs(dx) > MUMMY_TURN_DEAD_ZONE ? Math.sign(dx) : foe.face;
    foe.face = heading;
    if (foe.onGround) {
      foe.vx = heading * MUMMY_CHASE_SPEED;
      const ahead = Math.floor((heading > 0 ? foe.x + foe.w + 2 : foe.x - 2) / TILE_SIZE),
        row = Math.floor((foe.y + foe.h - 2) / TILE_SIZE);
      if (isSolid(ahead, row) && !isSolid(ahead, row - 1)) foe.vy = -MUMMY_STEP_JUMP_SPEED;
    }
    if (--foe.groan <= 0) {
      foe.groan = MUMMY_GROAN_INTERVAL + Math.random() * MUMMY_GROAN_SPREAD;
      sfx.groan(MUMMY_GROAN_VOLUME);
    }
  }
  move(foe);
  if (foe.hitX) {
    if (foe.st === 'patrol') foe.face *= -1;
    else foe.vx = 0;
  }
  if (foe.hitY) foe.vy = 0;
  if (state === 'play' && overlap(player, foe)) {
    if (!stompEnemy(foe, MUMMY_STOMP_DEPTH, 1, MUMMY_STOMP_BOUNCE)) hurt(1, 'cMummy', foeCenterX);
  }
}
/* stalactites and icicles: they shiver when you walk underneath, then drop */
// A drip notices a player below it within this many pixels to the left and right of its own left
// edge, and at most this deep.
const DRIP_TRIGGER_LEFT = 8;
const DRIP_TRIGGER_RIGHT = 16;
const DRIP_TRIGGER_DEPTH = 9 * TILE_SIZE;
const DRIP_SHAKE_STEPS = 26;
const DRIP_START_SPEED = 1;
const DRIP_GRAVITY = 0.42;
const DRIP_MAX_FALL_SPEED = 9;
const DRIP_PLAYER_DAMAGE = 2;
const DRIP_FOE_DAMAGE = 3;
function updateDrips() {
  const playerCenterX = player.x + player.w / 2;
  for (const drip of drips) {
    if (drip.dead) continue;
    const tx = Math.floor((drip.x + 4) / TILE_SIZE);
    if (drip.st === 'hang') {
      if (!isSolid(tx, Math.floor((drip.y - 2) / TILE_SIZE))) drip.st = 'fall';
      else if (
        state === 'play' &&
        !player.dead &&
        playerCenterX > drip.x - DRIP_TRIGGER_LEFT &&
        playerCenterX < drip.x + DRIP_TRIGGER_RIGHT &&
        player.y > drip.y &&
        player.y - drip.y < DRIP_TRIGGER_DEPTH &&
        onScreen(drip.x + 4, drip.y + 4) &&
        hasLineOfSight(drip.x + 4, drip.y + 12, playerCenterX, player.y + 4)
      ) {
        drip.st = 'shake';
        drip.t = DRIP_SHAKE_STEPS;
        sfx.creak();
      }
    } else if (drip.st === 'shake') {
      if (--drip.t <= 0) {
        drip.st = 'fall';
        drip.vy = DRIP_START_SPEED;
      }
    } else {
      applyGravity(drip, DRIP_GRAVITY, DRIP_MAX_FALL_SPEED);
      drip.y += drip.vy;
      const box = { x: drip.x + 1, y: drip.y, w: 6, h: 12 };
      if (state === 'play' && !player.dead && overlap(player, box)) {
        hurt(DRIP_PLAYER_DAMAGE, 'cStal', drip.x + 4);
        shatter(drip);
        continue;
      }
      for (const foe of foes)
        if (!foe.dead && overlap(foe, box)) {
          damageFoe(foe, DRIP_FOE_DAMAGE, drip.x + 4, 'drip');
          shatter(drip);
          break;
        }
      if (!drip.dead && isSolid(tx, Math.floor((drip.y + 12) / TILE_SIZE))) shatter(drip);
    }
  }
  drips = drips.filter(drip => !drip.dead);
}
function shatter(pot) {
  pot.dead = true;
  sfx.crash();
  particle(
    pot.x + 4,
    pot.y + 10,
    pot.ice ? ['#d8f0ff', '#9ccaf0', '#ffffff'] : ['#8a8c96', '#6a6c77', '#a8aab4'],
    14,
    2.2,
    30,
    0.25,
    1.5
  );
  shake = Math.max(shake, 3);
}
/* stones: pick them up, throw them; a thrown stone can set off a pressure plate */
function pickRock(rock) {
  rocks = rocks.filter(other => other !== rock);
  player.stones++;
  sfx.pickup();
  floatText(rock.x + 3, rock.y - 4, t('plusStone'), '#d8d0c4');
  renderHotbar();
}
// Thrown with the mouse, a stone flies faster the farther the cursor is, from the minimum to the
// maximum speed, and a little upward. Thrown with the keys it flies forward, high when up is held,
// or is dropped when down is held; some of the player's own speed carries over.
// Every this many pixels to the cursor add one to the speed.
const STONE_PIXELS_PER_SPEED = 16;
const STONE_MIN_SPEED = 3;
const STONE_MAX_SPEED = 7.5;
const STONE_LIFT = 1.4;
const STONE_FORWARD_SPEED = 5.5;
const STONE_CARRY_SPEED = 0.4;
const STONE_HIGH_SPEED = 6;
const STONE_DROP_SPEED = 1;
const STONE_LOB_SPEED = 2.6;
const STONE_THROW_STEPS = 8;
function throwStone(src, cx) {
  const thrower = player;
  if (thrower.stones <= 0) return;
  thrower.stones--;
  let vx, vy;
  if (src === 'mouse' && mouse.seen) {
    const cursor = mouseWorld(),
      dx = cursor.x - cx,
      dy = cursor.y - (thrower.y + 4),
      distance = Math.hypot(dx, dy) || 1,
      power = clamp(distance / STONE_PIXELS_PER_SPEED, STONE_MIN_SPEED, STONE_MAX_SPEED);
    vx = (dx / distance) * power;
    vy = (dy / distance) * power - STONE_LIFT;
    thrower.face = dx > 0 ? 1 : -1;
  } else {
    vx = thrower.face * STONE_FORWARD_SPEED + thrower.vx * STONE_CARRY_SPEED;
    vy = held.up ? -STONE_HIGH_SPEED : held.down ? STONE_DROP_SPEED : -STONE_LOB_SPEED;
  }
  rocks.push({ x: cx - 3, y: thrower.y + 3, w: 6, h: 5, vx, vy, thrown: true, byPlayer: true, t: 0 });
  thrower.swing = STONE_THROW_STEPS;
  sfx.throwS();
  renderHotbar();
}
// Stones fall and bounce; one thrown hard enough hurts creatures and breaks pots, and stops counting
// as thrown once it lies still on the ground.
const STONE_GRAVITY = 0.3;
const STONE_MAX_FALL_SPEED = 7;
const STONE_WATER_GRAVITY = 0.12;
const STONE_WATER_MAX_FALL_SPEED = 1.4;
// Share of the speed kept on bouncing off a wall or the floor, and floor and ground friction.
const STONE_WALL_BOUNCE = 0.4;
const STONE_FLOOR_BOUNCE = 0.3;
const STONE_MIN_FLOOR_BOUNCE_SPEED = 1.5;
const STONE_FLOOR_FRICTION = 0.7;
const STONE_GROUND_FRICTION = 0.85;
const STONE_MIN_ROLL_SPEED = 0.03;
// Hits faster than these make a knock.
const STONE_KNOCK_WALL_SPEED = 2;
const STONE_KNOCK_FLOOR_SPEED = 2;
const STONE_HIT_MIN_SPEED = 2.5;
const STONE_DAMAGE = 1.2;
const STONE_HIT_REBOUND = 0.3;
const STONE_HIT_POP_UP_SPEED = 1.5;
const STONE_REST_SPEED = 0.4;
const STONE_MIN_FLIGHT_STEPS = 10;
function updateRocks() {
  for (const rock of rocks) {
    rock.t++;
    const wet = inWaterAt(rock.x + 3, rock.y + 3);
    applyGravity(
      rock,
      wet ? STONE_WATER_GRAVITY : STONE_GRAVITY,
      wet ? STONE_WATER_MAX_FALL_SPEED : STONE_MAX_FALL_SPEED
    );
    const startVx = rock.vx,
      startVy = rock.vy,
      distance = Math.hypot(startVx, startVy);
    move(rock);
    if (rock.hitX) {
      rock.vx = -startVx * STONE_WALL_BOUNCE;
      if (distance > STONE_KNOCK_WALL_SPEED) sfx.knock();
    }
    if (rock.hitY > 0) {
      rock.vy = Math.abs(startVy) > STONE_MIN_FLOOR_BOUNCE_SPEED ? -startVy * STONE_FLOOR_BOUNCE : 0;
      rock.vx *= STONE_FLOOR_FRICTION;
      if (Math.abs(startVy) > STONE_KNOCK_FLOOR_SPEED) sfx.knock();
    } else if (rock.hitY < 0) rock.vy = 0;
    if (rock.onGround) rock.vx *= STONE_GROUND_FRICTION;
    if (Math.abs(rock.vx) < STONE_MIN_ROLL_SPEED) rock.vx = 0;
    if (rock.thrown) {
      if (distance > STONE_HIT_MIN_SPEED) {
        const box = { x: rock.x - 1, y: rock.y - 1, w: rock.w + 2, h: rock.h + 2 };
        for (const foe of foes)
          if (!foe.dead && overlap(foe, box)) {
            damageFoe(foe, STONE_DAMAGE, rock.x - rock.vx, 'ranged');
            rock.vx *= -STONE_HIT_REBOUND;
            rock.vy = -STONE_HIT_POP_UP_SPEED;
            sfx.knock();
            break;
          }
        for (const pot of pots) if (!pot.broken && overlap(pot, box)) breakPot(pot);
      }
      if (rock.onGround && distance < STONE_REST_SPEED && rock.t > STONE_MIN_FLIGHT_STEPS)
        rock.thrown = false;
    }
    if (tileAt(Math.floor((rock.x + 3) / TILE_SIZE), Math.floor((rock.y + 3) / TILE_SIZE)) === LAVA)
      rock.gone = true;
  }
  rocks = rocks.filter(rock => !rock.gone && rock.y < MAP_HEIGHT * TILE_SIZE);
}
// A spider aims its venom near the player, not at them: it lands up to this far to either side,
// and this far above or below. The flight takes longer the farther it goes (one step per
// SPIT_PIXELS_PER_STEP, within the limits), varied by the random share.
const SPIT_MISS_X = 26;
const SPIT_MISS_UP = 10;
const SPIT_MISS_DOWN = 8;
const SPIT_PIXELS_PER_STEP = 2.6;
const SPIT_MIN_FLIGHT_STEPS = 18;
const SPIT_MAX_FLIGHT_STEPS = 40;
const SPIT_FLIGHT_MIN_SHARE = 0.8;
const SPIT_FLIGHT_MAX_SHARE = 1.25;
// Steps before the spider can spit again: the first value plus up to the spread.
const SPIT_COOLDOWN = 230;
const SPIT_COOLDOWN_SPREAD = 160;
function spit(foe) {
  const spitX = foe.x + foe.w / 2,
    spitY = foe.y + (foe.st === 'hang' ? foe.h : 2);
  const dx = player.x + player.w / 2 - spitX + rand(-SPIT_MISS_X, SPIT_MISS_X),
    dy = player.y + player.h / 2 - spitY + rand(-SPIT_MISS_UP, SPIT_MISS_DOWN);
  const dist = Math.hypot(dx, dy);
  const flightSteps =
    clamp(dist / SPIT_PIXELS_PER_STEP, SPIT_MIN_FLIGHT_STEPS, SPIT_MAX_FLIGHT_STEPS) *
    rand(SPIT_FLIGHT_MIN_SHARE, SPIT_FLIGHT_MAX_SHARE);
  // the drop must arc under the same gravity that updateAcidDrops() applies
  acids.push({
    x: spitX,
    y: spitY,
    vx: dx / flightSteps,
    vy: dy / flightSteps - 0.5 * ACID_GRAVITY * flightSteps,
    life: 0,
  });
  foe.cd = SPIT_COOLDOWN + Math.random() * SPIT_COOLDOWN_SPREAD;
  lastEnemyShot = frame;
  sfx.spit();
}
/* Water: a cell falls if it can; otherwise it moves one step toward the nearest reachable drop on its row
   (an air cell with air below), travelling only across air that is supported. With no drop in reach it
   stays put, so settled pools never jitter. The whole pass sleeps until something nearby changes. */
/* sand settles: a sand tile with air (or water) under it drops one tile at a time, never into the player */
let sandAwake = true;
function sandStep() {
  if (!sandAwake) return;
  let moved = false;
  const occupied = new Set();
  const mark = e => {
    for (let row = Math.floor(e.y / TILE_SIZE); row <= Math.floor((e.y + e.h - 0.01) / TILE_SIZE); row++)
      for (
        let column = Math.floor(e.x / TILE_SIZE);
        column <= Math.floor((e.x + e.w - 0.01) / TILE_SIZE);
        column++
      )
        occupied.add(column + row * MAP_WIDTH);
  };
  for (const npc of npcs) mark({ x: npc.x - 6, y: npc.y - 16, w: 12, h: 16 });
  for (const foe of foes)
    if (!foe.dead && foe.type !== 'bat' && foe.type !== 'wisp' && foe.type !== 'worm') mark(foe);
  for (const crate of crates) mark(crate);
  for (const pot of pots) if (!pot.broken) mark(pot);
  const playerLeft = Math.floor(player.x / TILE_SIZE),
    playerRight = Math.floor((player.x + player.w - 0.01) / TILE_SIZE),
    playerTop = Math.floor(player.y / TILE_SIZE),
    playerBottom = Math.floor((player.y + player.h - 0.01) / TILE_SIZE);
  for (let y = MAP_HEIGHT - 2; y >= 1; y--)
    for (let x = 1; x < MAP_WIDTH - 1; x++) {
      const i = tileIndex(x, y);
      if (grid[i] !== SAND) continue;
      const below = tileIndex(x, y + 1),
        tile = grid[below];
      if (
        (tile === AIR || tile === WATER) &&
        !(x >= playerLeft && x <= playerRight && y + 1 >= playerTop && y + 1 <= playerBottom) &&
        !occupied.has(below)
      ) {
        grid[below] = SAND;
        grid[i] = tile;
        tileDamage[below] = 0;
        tileDamage[i] = 0;
        moved = true;
        if (!isSolid(x, y + 2) && Math.random() < 0.3)
          particle(x * TILE_SIZE + 8, (y + 1) * TILE_SIZE, ['#d0b886', '#e4d0a0'], 2, 0.6, 14, 0.1, 1);
        if (isSolid(x, y + 2) && Math.random() < 0.5) sfx.sandLand();
      }
    }
  if (!moved) sandAwake = false;
}
function waterStep() {
  if (!waterAwake) return;
  let moved = false;
  const stamp = new Uint8Array(MAP_WIDTH * MAP_HEIGHT);
  const flip = (frame >> 2) & 1;
  for (let y = MAP_HEIGHT - 2; y >= 1; y--)
    for (let step = 1; step < MAP_WIDTH - 1; step++) {
      const x = flip ? step : MAP_WIDTH - 1 - step,
        i = tileIndex(x, y);
      const tile = grid[i];
      if (!IS_LIQUID[tile] || stamp[i]) continue;
      const below = tileIndex(x, y + 1);
      if (grid[below] === AIR) {
        grid[below] = tile;
        grid[i] = AIR;
        stamp[below] = 1;
        moved = true;
        continue;
      }
      let flowSide = 0;
      const open = [true, true];
      for (let distance = 1; distance <= 16 && !flowSide && (open[0] || open[1]); distance++) {
        for (let sideIndex = 0; sideIndex < 2; sideIndex++) {
          if (!open[sideIndex]) continue;
          const side = sideIndex ^ flip ? 1 : -1;
          const column = x + side * distance;
          if (column < 1 || column > MAP_WIDTH - 2 || grid[tileIndex(column, y)] !== AIR) {
            open[sideIndex] = false;
            continue;
          }
          if (grid[tileIndex(column, y + 1)] === AIR) {
            flowSide = side;
            break;
          }
        }
      }
      if (flowSide) {
        const target = tileIndex(x + flowSide, y);
        grid[target] = tile;
        grid[i] = AIR;
        stamp[target] = 1;
        moved = true;
      }
    }
  if (!moved) waterAwake = false;
}
// One simulation step for everything except the player, in a fixed order (the order matters for
// particles and for which effect sees the world first).
function updateWorld() {
  updateFoes();
  updateAcidDrops();
  updateAcidPuddles();
  updateArrows();
  updateShots();
  updateNpcs();
  updateDrips();
  updateRocks();
  updateFireballs();
  if (state === 'play') {
    levelTime++;
    playAmbientSounds();
  }
  if (state === 'play' && frame % GNAT_BUZZ_INTERVAL === 0 && gnatsNearPlayer()) sfx.buzz();
  updateBiomeAmbience();
  if (frame % MUSIC_CHECK_INTERVAL === 0 && state === 'play') Music.play(chooseMusicTrack());
  updateBombs();
  updatePickups();
  updateRopes();
  sprayFromSprings();
  driftShaftDust();
  updateParticlesAndTexts();
  if (clouds.length)
    for (const cloud of clouds) {
      cloud.x += cloud.s;
      if (cloud.x > MAP_WIDTH * TILE_SIZE + 60) cloud.x = -80;
    }
  if (frame % WATER_STEP_INTERVAL === 0) waterStep();
  if (frame % SAND_STEP_INTERVAL === 0) sandStep();
  settlePots();
  settleCrates();
  if (frame % 6 === 0 && player) markSeen();
}
// How often (in steps) slower world processes run.
const GNAT_BUZZ_INTERVAL = 90;
const MUSIC_CHECK_INTERVAL = 30;
const WATER_STEP_INTERVAL = 8;
const SAND_STEP_INTERVAL = 5;

/* ----------------------------------------------------------- acid */
const ACID_GRAVITY = 0.18;
// An acid drop is removed by setting its life past this limit.
const ACID_DROP_DONE = 999;
const ACID_DROP_MAX_LIFE = 300;
const ACID_POISON_STEPS = 480;
function updateAcidDrops() {
  for (const drop of acids) {
    drop.life++;
    drop.vy += ACID_GRAVITY;
    drop.x += drop.vx;
    drop.y += drop.vy;
    if (frame % 2 === 0)
      parts.push({ x: drop.x, y: drop.y, vx: 0, vy: 0, life: 10, max: 10, col: '#7fd12a', g: 0, sz: 1 });
    if (inWaterAt(drop.x, drop.y)) {
      // water dilutes the drop
      drop.life = ACID_DROP_DONE;
      particle(drop.x, drop.y, '#b7e88a', 5, 1, 14, -0.02, 1);
      continue;
    }
    if (acidDropHitsPlayer(drop)) {
      poisonHit(1, 'cAcid', drop.x, ACID_POISON_STEPS);
      drop.life = ACID_DROP_DONE;
      particle(drop.x, drop.y, ['#a6f03a', '#d8ff8a'], 10, 2, 24, 0.15, 1);
      sfx.hiss();
      continue;
    }
    const tx = Math.floor(drop.x / TILE_SIZE),
      ty = Math.floor(drop.y / TILE_SIZE);
    if (isSolid(tx, ty)) splashAcidDrop(drop, tx, ty);
  }
  acids = acids.filter(drop => drop.life < ACID_DROP_MAX_LIFE);
}
function acidDropHitsPlayer(drop) {
  return (
    state === 'play' &&
    !player.dead &&
    drop.x > player.x - 2 &&
    drop.x < player.x + player.w + 2 &&
    drop.y > player.y - 2 &&
    drop.y < player.y + player.h + 2
  );
}
const ACID_PUDDLE_LIFE = 420;
// How far down a drop that hit a wall can run to find a floor for its puddle.
const ACID_RUN_DOWN_TILES = 6;
// A drop that lands on a floor leaves a puddle on it (or refreshes the one already there).
function splashAcidDrop(drop, tx, ty) {
  drop.life = ACID_DROP_DONE;
  particle(drop.x, drop.y, ['#a6f03a', '#6fb42a'], 8, 1.6, 20, 0.15, 1);
  let floorX = tx,
    floorY = ty;
  if (isSolid(floorX, floorY - 1)) {
    // it hit a wall: run down along the wall to the floor
    floorX = Math.floor((drop.x - drop.vx) / TILE_SIZE);
    floorY = Math.floor(drop.y / TILE_SIZE) + 1;
    let steps = 0;
    while (steps < ACID_RUN_DOWN_TILES && !isSolid(floorX, floorY)) {
      floorY++;
      steps++;
    }
  }
  const floorTile = tileAt(floorX, floorY);
  if (
    IS_SOLID[floorTile] &&
    !isSolid(floorX, floorY - 1) &&
    !isWater(floorX, floorY - 1) &&
    floorTile !== BEDROCK &&
    floorTile !== SHOP_WALL
  ) {
    const existing = puddles.find(puddle => puddle.tx === floorX && puddle.ty === floorY);
    if (existing) existing.life = ACID_PUDDLE_LIFE;
    else puddles.push({ tx: floorX, ty: floorY, life: ACID_PUDDLE_LIFE, bub: 0 });
  }
  sfx.hiss();
}
// Damage an acid puddle does to the tile under it each step: dirt goes fast, stone slowly.
function acidEatRate(tile) {
  if (tile === DIRT) return 0.011;
  if (tile === STONE) return 0.0035;
  return 0.002;
}
function updateAcidPuddles() {
  for (const puddle of puddles) {
    puddle.life--;
    puddle.bub++;
    const tile = tileAt(puddle.tx, puddle.ty);
    if (!IS_SOLID[tile] || isWater(puddle.tx, puddle.ty - 1)) {
      puddle.life = 0;
      continue;
    }
    const index = tileIndex(puddle.tx, puddle.ty);
    tileDamage[index] += acidEatRate(tile);
    if (tileDamage[index] >= TILE_HP[tile]) {
      breakTile(puddle.tx, puddle.ty, true, true);
      sfx.hiss();
      continue;
    }
    if (playerStandsInPuddle(puddle)) hurt(1, 'cAcid');
  }
  puddles = puddles.filter(puddle => puddle.life > 0);
}
function playerStandsInPuddle(puddle) {
  return (
    player.onGround &&
    player.x + player.w > puddle.tx * TILE_SIZE + 2 &&
    player.x < puddle.tx * TILE_SIZE + TILE_SIZE - 2 &&
    Math.abs(player.y + player.h - puddle.ty * TILE_SIZE) < 2
  );
}

/* ----------------------------------------------------------- trap arrows */
const TRAP_ARROW_DAMAGE = 2;
// Trap arrows fly straight; they hurt the player, kill enemies, break pots and stick in walls.
function updateArrows() {
  for (const arrow of arrows) {
    if (arrow.stuck) {
      arrow.life--;
      continue;
    }
    arrow.x += arrow.vx;
    if (arrowHitsPlayer(arrow)) {
      hurt(TRAP_ARROW_DAMAGE, 'cTrap', arrow.x - arrow.vx * 3);
      arrow.life = 0;
      continue;
    }
    for (const foe of foes)
      if (
        !foe.dead &&
        arrow.x > foe.x &&
        arrow.x < foe.x + foe.w &&
        arrow.y > foe.y - 2 &&
        arrow.y < foe.y + foe.h + 2
      ) {
        killFoe(foe, 'arrow');
        arrow.life = 0;
      }
    for (const pot of pots)
      if (
        !pot.broken &&
        arrow.x > pot.x &&
        arrow.x < pot.x + pot.w &&
        arrow.y > pot.y &&
        arrow.y < pot.y + pot.h
      )
        breakPot(pot);
    const tipX = arrow.x + Math.sign(arrow.vx) * 5;
    if (isSolid(Math.floor(tipX / TILE_SIZE), Math.floor(arrow.y / TILE_SIZE))) stickArrowInWall(arrow, tipX);
  }
  arrows = arrows.filter(arrow => arrow.life > 0);
}
function arrowHitsPlayer(arrow) {
  return (
    state === 'play' &&
    !player.dead &&
    arrow.y > player.y &&
    arrow.y < player.y + player.h &&
    arrow.x > player.x - 3 &&
    arrow.x < player.x + player.w + 3
  );
}
function stickArrowInWall(arrow, tipX) {
  arrow.stuck = true;
  arrow.sx = tipX;
  arrow.sy = arrow.y;
  sfx.thunk();
  particle(arrow.x, arrow.y, '#999', 3, 1, 10, 0.1, 1);
  // a trap the player set off and got through without losing health
  if (arrow.trap && state === 'play' && !player.dead && player.hp >= arrow.hp0) unlock('dodge');
}

/* ----------------------------------------------------------- ambience */
// Ambient sounds come every 8–20 seconds (60 steps a second).
const AMBIENT_MIN_GAP = 480;
const AMBIENT_GAP_SPREAD = 720;
const HEARTBEAT_INTERVAL = 55;
// Echo amount: little under the open sky, a lot in the caves.
const ECHO_UNDER_SKY = 0.08;
const ECHO_IN_CAVES = 0.4;
function playAmbientSounds() {
  if (frame >= nextAmbient) {
    nextAmbient = frame + AMBIENT_MIN_GAP + Math.floor(Math.random() * AMBIENT_GAP_SPREAD);
    playAmbientSound(pickRandom(ambientSoundChoices()));
  }
  if (player.hp === 1 && !player.dead && frame % HEARTBEAT_INTERVAL === 0) sfx.heartbeat();
  if (frame % 30 === 0) {
    const underSky = isSky(
      Math.floor((player.x + player.w / 2) / TILE_SIZE),
      Math.floor(player.y / TILE_SIZE)
    );
    Echo.wet(underSky ? ECHO_UNDER_SKY : ECHO_IN_CAVES);
  }
}
// Every layer rumbles; the biome and the enemies present add their own sounds (listed twice = twice as likely).
function ambientSoundChoices() {
  const choices = ['ambRumble', 'ambPebbles', 'ambGust'];
  if (biome !== 'hot') choices.push('ambDrip', 'ambDrip');
  if (biome === 'hot') choices.push('ambLava', 'ambLava');
  if (biome === 'cold') choices.push('ambIce', 'ambIce');
  if (biome === 'shroom') choices.push('ambWhisper');
  if (level >= 3 && Math.random() < 0.4) choices.push('ambWhisper');
  if (foes.some(foe => foe.type === 'wolf' && !foe.dead)) choices.push('distHowl');
  if (foes.some(foe => foe.type === 'mummy' && !foe.dead)) choices.push('distGroan');
  return choices;
}
// A wolf howl or a mummy groan heard from far away is played quietly.
const DISTANT_HOWL_VOLUME = 0.35;
const DISTANT_GROAN_VOLUME = 0.28;
function playAmbientSound(name) {
  if (name === 'distHowl') {
    const normalVolume = sfxVol;
    sfxVol = normalVolume * DISTANT_HOWL_VOLUME;
    sfx.howl();
    sfxVol = normalVolume;
  } else if (name === 'distGroan') sfx.groan(DISTANT_GROAN_VOLUME);
  else sfx[name]();
}
function gnatsNearPlayer() {
  return gnats.some(
    gnat => Math.hypot(gnat.x - (player.x + player.w / 2), gnat.y - (player.y + player.h / 2)) < 3 * TILE_SIZE
  );
}
// Fireflies in moss caves, drifting spores in mushroom caves, embers and lava sparks in hot caves.
const MAX_FIREFLIES = 26;
function updateBiomeAmbience() {
  if (biome === 'moss' && frame % 14 === 0 && flies.length < MAX_FIREFLIES)
    flies.push({
      x: cam.x + Math.random() * viewWidth,
      y: cam.y + Math.random() * viewHeight,
      ph: Math.random() * 7,
      life: 600,
    });
  for (const fly of flies) {
    fly.life--;
    fly.ph += 0.05;
    fly.x += Math.cos(fly.ph * 0.7) * 0.3;
    fly.y += Math.sin(fly.ph) * 0.25;
  }
  flies = flies.filter(
    fly => fly.life > 0 && !isSolid(Math.floor(fly.x / TILE_SIZE), Math.floor(fly.y / TILE_SIZE))
  );
  if (biome === 'shroom' && frame % 6 === 0)
    parts.push({
      x: cam.x + Math.random() * viewWidth,
      y: cam.y + viewHeight * Math.random(),
      vx: rand(-0.15, 0.15),
      vy: -rand(0.05, 0.2),
      life: 180,
      max: 180,
      col: pickRandom(['rgba(200,150,255,.6)', 'rgba(120,230,220,.5)', 'rgba(255,170,220,.5)']),
      g: 0,
      sz: 1,
    });
  if (biome === 'hot' && frame % 5 === 0)
    parts.push({
      x: cam.x + Math.random() * viewWidth,
      y: cam.y + viewHeight + 4,
      vx: rand(-0.2, 0.2),
      vy: -rand(0.3, 0.8),
      life: 200,
      max: 200,
      col: pickRandom(['#ff8a3a', '#ffb347', '#ff6a1a']),
      g: -0.001,
      sz: 1,
    });
  if (biome === 'hot' && frame % 7 === 0) sparkFromRandomLava();
}
// Picks a random tile on screen; if it is a lava surface, it throws a few sparks.
function sparkFromRandomLava() {
  const x = Math.floor((cam.x + Math.random() * viewWidth) / TILE_SIZE),
    y = Math.floor((cam.y + Math.random() * viewHeight) / TILE_SIZE);
  if (tileAt(x, y) === LAVA && !IS_LIQUID[tileAt(x, y - 1)])
    particle(x * TILE_SIZE + 8, y * TILE_SIZE + 2, ['#ffd27a', '#ff8a3a'], 3, 1.2, 20, 0.08, 1);
}
// The first matching place decides the music; otherwise the layer's own track plays.
function chooseMusicTrack() {
  const nearPeople = npcs.some(
    npc => Math.hypot(npc.x - (player.x + player.w / 2), npc.y - (player.y + player.h)) < 7 * TILE_SIZE
  );
  const inShop = isInShopArea(player.x, player.y);
  if (inTent) return 'tent';
  if (inVoid) return 'void';
  if (nearPeace()) return 'peace';
  if (domain) return 'camp';
  if (inShop) return 'crypt';
  if (nearPeople || nearJunk(player.x + 5, player.y + 8)) return 'campfire';
  return levelTrack();
}

/* ----------------------------------------------------------- bombs, pickups, ropes */
// How loose things fall and bounce. Water slows the fall and caps the sinking speed.
const BOMB_PHYSICS = {
  gravity: 0.3,
  gravityInWater: 0.1,
  maxFallSpeed: 7,
  maxSinkSpeed: 1.2,
  waterDrag: 0.92,
  wallBounce: 0.45,
  minFloorBounceSpeed: 1.2,
  floorBounce: 0.35,
  floorFriction: 0.75,
  groundFriction: 0.9,
};
const PICKUP_PHYSICS = {
  gravity: 0.3,
  gravityInWater: 0.08,
  maxFallSpeed: 7,
  maxSinkSpeed: 1,
  waterDrag: 1,
  wallBounce: 0.4,
  minFloorBounceSpeed: 1.5,
  floorBounce: 0.3,
  floorFriction: 0.6,
  groundFriction: 0.85,
};
function fallAndBounce(thing, physics) {
  const wet = inWaterAt(thing.x + 3, thing.y + 3);
  thing.vy = Math.min(
    thing.vy + (wet ? physics.gravityInWater : physics.gravity),
    wet ? physics.maxSinkSpeed : physics.maxFallSpeed
  );
  if (wet) thing.vx *= physics.waterDrag;
  const vxBefore = thing.vx,
    vyBefore = thing.vy;
  move(thing);
  if (thing.hitX) thing.vx = -vxBefore * physics.wallBounce;
  if (thing.hitY > 0) {
    thing.vy = Math.abs(vyBefore) > physics.minFloorBounceSpeed ? -vyBefore * physics.floorBounce : 0;
    thing.vx *= physics.floorFriction;
  } else if (thing.hitY < 0) thing.vy = 0;
  if (thing.onGround) thing.vx *= physics.groundFriction;
}
// The fuse spark turns red in the last steps before the bang.
const BOMB_FUSE_WARNING = 40;
const BOMB_FUSE_TICK_INTERVAL = 20;
function updateBombs() {
  for (const bomb of bombs) {
    bomb.fuse--;
    fallAndBounce(bomb, BOMB_PHYSICS);
    if (frame % 3 === 0)
      parts.push({
        x: bomb.x + 5,
        y: bomb.y - 1,
        vx: rand(-0.3, 0.3),
        vy: -0.5,
        life: 12,
        max: 12,
        col: bomb.fuse < BOMB_FUSE_WARNING ? '#ff6b4a' : '#ffd27a',
        g: 0,
        sz: 1,
      });
    if (bomb.fuse % BOMB_FUSE_TICK_INTERVAL === 0) sfx.fuse();
    if (bomb.fuse <= 0) {
      bomb.dead = true;
      explode(bomb.x + 3, bomb.y + 3);
    }
  }
  bombs = bombs.filter(bomb => !bomb.dead);
}
// A fresh pickup can't be collected at once, so it is seen flying out first.
const PICKUP_COLLECT_DELAY = 12;
function updatePickups() {
  for (const pickup of pickups) {
    pickup.t++;
    if (!pickup.still) fallAndBounce(pickup, PICKUP_PHYSICS);
    const reach = { x: pickup.x - 2, y: pickup.y - 2, w: pickup.w + 4, h: pickup.h + 4 };
    if (state === 'play' && pickup.t > PICKUP_COLLECT_DELAY && overlap(player, reach)) collect(pickup);
  }
  pickups = pickups.filter(pickup => !pickup.got && pickup.y < MAP_HEIGHT * TILE_SIZE);
}
// A thrown rope first flies up to its anchor, then unrolls downwards.
const ROPE_RISE_SPEED = 12;
const ROPE_UNROLL_SPEED = 0.5;
function updateRopes() {
  for (const rope of ropes) {
    const topY = rope.top * TILE_SIZE;
    if (rope.head > topY) rope.head = Math.max(topY, rope.head - ROPE_RISE_SPEED);
    else if (rope.cur < rope.len) rope.cur = Math.min(rope.len, rope.cur + ROPE_UNROLL_SPEED);
  }
}

/* ----------------------------------------------------------- particles */
function sprayFromSprings() {
  if (frame % 3 !== 0) return;
  for (const spring of springs) {
    const splashY = fallBottom(spring);
    parts.push({
      x: spring.tx * TILE_SIZE + 5 + Math.random() * 6,
      y: splashY - 1,
      vx: rand(-0.8, 0.8),
      vy: rand(-1.4, -0.4),
      life: 20,
      max: 20,
      col: Math.random() < 0.5 ? '#d8efff' : '#8fc8f0',
      g: 0.08,
      sz: 1,
    });
  }
}
// Dust floating in the light of the drop shaft: sunlit on the surface layer, dimmer below.
function driftShaftDust() {
  if (surface && frame % 5 === 0)
    parts.push({
      x: shaft.x * TILE_SIZE + rand(0, 32),
      y: shaft.y0 * TILE_SIZE + rand(0, (shaft.y1 - shaft.y0) * TILE_SIZE),
      vx: rand(-0.1, 0.1),
      vy: rand(-0.05, 0.12),
      life: 120,
      max: 120,
      col: 'rgba(255,236,190,.55)',
      g: 0,
      sz: 1,
    });
  else if (!surface && frame % 9 === 0)
    parts.push({
      x: shaft.x * TILE_SIZE + rand(0, 32),
      y: rand(0, shaft.y1 * TILE_SIZE),
      vx: rand(-0.1, 0.1),
      vy: rand(0.05, 0.2),
      life: 120,
      max: 120,
      col: 'rgba(255,230,180,.4)',
      g: 0,
      sz: 1,
    });
}
// Oldest particles are dropped beyond this many, to keep heavy scenes fast.
const MAX_PARTICLES = 1000;
const FLOATING_TEXT_RISE = 0.32;
function updateParticlesAndTexts() {
  for (const part of parts) {
    part.life--;
    part.vy += part.g;
    part.x += part.vx;
    part.y += part.vy;
    part.vx *= 0.97;
    // particles with gravity bounce softly off the ground
    if (part.g > 0 && isSolid(Math.floor(part.x / TILE_SIZE), Math.floor(part.y / TILE_SIZE))) {
      part.vy *= -0.3;
      part.vx *= 0.5;
      part.y -= part.vy * 2;
    }
  }
  parts = parts.filter(part => part.life > 0);
  if (parts.length > MAX_PARTICLES) parts.splice(0, parts.length - MAX_PARTICLES);
  for (const text of texts) {
    text.life--;
    text.y -= FLOATING_TEXT_RISE;
  }
  texts = texts.filter(text => text.life > 0);
  for (const flash of flashes) flash.life--;
  flashes = flashes.filter(flash => flash.life > 0);
}

/* ----------------------------------------------------------- pots and crates */
const FALLING_GRAVITY = 0.3;
const FALLING_MAX_SPEED = 7;
// Falls straight down; returns the speed it had just before it landed, or 0 if still in the air.
function fallStraightDown(thing) {
  thing.vx = 0;
  thing.vy = Math.min((thing.vy || 0) + FALLING_GRAVITY, FALLING_MAX_SPEED);
  const speedBefore = thing.vy;
  move(thing);
  if (thing.hitY > 0 || thing.onGround) {
    thing.vy = 0;
    return speedBefore;
  }
  return 0;
}
// A pot breaks if it falls hard; a crate only thumps.
const POT_BREAK_SPEED = 2.2;
const CRATE_THUMP_SPEED = 2.5;
function settlePots() {
  for (const pot of pots) {
    if (pot.broken) continue;
    if (fallStraightDown(pot) > POT_BREAK_SPEED) breakPot(pot);
  }
}
function settleCrates() {
  for (const crate of crates)
    if (fallStraightDown(crate) > CRATE_THUMP_SPEED) {
      sfx.knock();
      particle(crate.x + 6, crate.y + 11, '#6b5a4c', 6, 1, 16, 0.05, 1);
    }
}
// What picking up each kind of pickup does. (x, y) is where its text and sparkles appear. Treasure
// can complete an achievement, so those handlers check achievements when they are done.
const PICKUP_COLLECTORS = {
  mat: (pickup, x, y) => gainMat(pickup.mat, 1, x, y),
  disc: (pickup, x, y) => applyDisc(pickup.db, x, y),
  // a recipe already known is sold on the spot
  recipe: (pickup, x, y) => {
    if (!learnRecipe(pickup.rid, x, y - 4)) addMoney(150, x, y, '#efe4d2');
  },
  // an arrow picked back up after it was shot
  parrow: (pickup, x, y) => {
    player.arrows++;
    floatText(x, y, t('plusArrow'), '#e6e0d0');
    sfx.click();
    renderHotbar();
  },
  fish: collectFish,
  gem: collectGem,
  gold: (pickup, x, y) => {
    sfx.gold();
    particle(x, y + 6, '#ffe28a', 5, 1.2, 18, 0, 1);
    addMoney(pickup.value, x, y);
    unlock('first_gold');
    checkAch();
  },
  relic: collectRelic,
  lore: collectLore,
};
// The black opal, the rarest gem, gets extra sparkle and its own announcement.
const RAREST_GEM = 6;
// The gem in a sealed vault is made without an id; it counts as a diamond.
const DEFAULT_GEM = 4;

function collect(pickup) {
  pickup.got = true;
  PICKUP_COLLECTORS[pickup.kind](pickup, pickup.x + 3, pickup.y - 4);
}
function collectFish(pickup, x, y) {
  player.mats.fish = (player.mats.fish || 0) + 1;
  store.stats.fish++;
  save();
  unlock('fish1');
  sfx.gold();
  addMoney(pickup.value, x, y - 6, '#cfeaff');
  floatText(x, y + 4, tr(pickup.fname), pickup.col);
  checkAch();
}
function collectGem(pickup, x, y) {
  const gem = GEMS[pickup.gid ?? DEFAULT_GEM],
    rarest = pickup.gid === RAREST_GEM;
  gemsTotal++;
  sfx.gem();
  particle(x, y + 6, [hexOf(gem.c[2]), hexOf(gem.c[0])], 10 + (rarest ? 20 : 0), 1.6, 26, 0, 1);
  addMoney(pickup.value, x, y, hexOf(gem.c[0]));
  floatText(x, y + 6, tr(gem.n), hexOf(gem.c[0]));
  unlock('first_gem');
  if (rarest) rareFx({ r: RARE_FX_BIG_RARITY, n: gem.n, v: pickup.value });
  checkAch();
}
// A relic is sold at once and stays in the collection for good.
function collectRelic(pickup, x, y) {
  const relic = RELICS.find(candidate => candidate.id === pickup.rid);
  sfx.relic();
  addMoney(relic.value, x, y, '#ffd27a');
  relicsRun++;
  const isNew = !store.relics[relic.id];
  store.relics[relic.id] = true;
  save();
  particle(x, y + 6, ['#ffd27a', '#fff3c0', '#d9a826'], 24, 2.2, 40, 0, 1.5);
  showRelic(relic, isNew, true);
  checkAch();
}
// A paper or a photo goes into the archive; a paper may hold a keepsake or teach a recipe.
function collectLore(pickup, x, y) {
  const isPaper = pickup.cat === 'paper';
  if (isPaper) rollKeepsake(x, y);
  if (isPaper && PAPERS[pickup.lid] && PAPERS[pickup.lid].unlock)
    setTimeout(() => learnRecipe(PAPERS[pickup.lid].unlock), 600);
  sfx.page();
  runFinds++;
  store.lore[(isPaper ? 'p' : 'f') + pickup.lid] = true;
  save();
  addMoney(100, x, y, '#efe4d2');
  if (isPaper) showPaper(pickup.lid, true);
  else showPhoto(pickup.lid, true);
  checkAch();
}
function markSeen() {
  const radius = Math.ceil(player.lampR) + 1,
    cx = Math.floor((player.x + player.w / 2) / TILE_SIZE),
    cy = Math.floor((player.y + player.h / 2) / TILE_SIZE);
  for (let y = cy - radius; y <= cy + radius; y++)
    for (let x = cx - radius; x <= cx + radius; x++)
      if (
        x >= 0 &&
        y >= 0 &&
        x < MAP_WIDTH &&
        y < MAP_HEIGHT &&
        (x - cx) ** 2 + (y - cy) ** 2 <= radius * radius
      )
        seen[tileIndex(x, y)] = 1;
}
function clampCam() {
  const mapWidthPx = MAP_WIDTH * TILE_SIZE,
    mapHeightPx = MAP_HEIGHT * TILE_SIZE;
  cam.x = viewWidth >= mapWidthPx ? (mapWidthPx - viewWidth) / 2 : clamp(cam.x, 0, mapWidthPx - viewWidth);
  cam.y =
    viewHeight >= mapHeightPx ? (mapHeightPx - viewHeight) / 2 : clamp(cam.y, 0, mapHeightPx - viewHeight);
}

/* =========================================================== ranged weapons */
// Weapons that fire a single projectile. Speeds are in pixels per step; the muzzle flash radius is
// in tiles.
const SINGLE_SHOT_WEAPONS = {
  bow: { speed: 7, gravity: 0.13, damage: 2, kind: 'arrow', life: 240, sound: 'bow' },
  xbow: { speed: 11, gravity: 0.03, damage: 3.5, kind: 'bolt', life: 240, sound: 'xbow', shake: 2 },
  pistol: {
    speed: 10,
    gravity: 0,
    damage: 1.6,
    kind: 'bullet',
    life: 70,
    sound: 'pistol',
    shake: 2,
    flash: 3,
  },
};
// How far in front of the player a shot starts, in pixels.
const MUZZLE_DISTANCE = 9;
// The shotgun fires a spread of short-lived pellets (angle spread in radians either way) and
// kicks the player back.
const SHOTGUN_PELLETS = 6;
const SHOTGUN_SPREAD = 0.2;
const SHOTGUN_MIN_SPEED = 7;
const SHOTGUN_MAX_SPEED = 9;
const SHOTGUN_PELLET_GRAVITY = 0.05;
const SHOTGUN_PELLET_DAMAGE = 1.4;
const SHOTGUN_PELLET_LIFE = 22;
const SHOTGUN_SHAKE = 5;
const SHOTGUN_FLASH_TILES = 4;
const SHOTGUN_KICK = 2.2;
// Waiting time before trying again after a dry fire, in steps.
const DRY_FIRE_WAIT = 30;

function fireWeapon(aim, cx) {
  const weapon = currentWeapon(),
    weaponInfo = WEAPONS[weapon],
    ammoKind = weaponInfo.am;
  if (DEMON_FIRE[weapon]) {
    if (ammoKind && !(player[ammoKind] > 0)) return dryFire(cx, t('noSouls'));
    if (ammoKind) player[ammoKind]--;
    DEMON_FIRE[weapon](aim, cx);
    renderHotbar();
    return;
  }
  if (weapon === 'whip') return crackWhip(weaponInfo, cx);
  if (ammoKind && player[ammoKind] <= 0)
    return dryFire(cx, ammoKind === 'arrows' ? t('noArrows') : t('noAmmo'));
  if (ammoKind) player[ammoKind]--;
  player.wcd = weaponInfo.cd;
  setTimeout(() => wearWeapon(weapon), 0);
  const muzzleX = cx + Math.cos(aim.ang) * MUZZLE_DISTANCE,
    muzzleY = player.y + 6 + Math.sin(aim.ang) * MUZZLE_DISTANCE;
  if (SINGLE_SHOT_WEAPONS[weapon]) fireSingleShot(SINGLE_SHOT_WEAPONS[weapon], aim.ang, muzzleX, muzzleY);
  else fireShotgun(aim.ang, muzzleX, muzzleY);
  renderHotbar();
}
// Out of ammunition: a click, a short wait and a note above the player.
function dryFire(cx, message) {
  player.wcd = DRY_FIRE_WAIT;
  sfx.click();
  floatText(cx, player.y - 8, message, '#c7d3d9');
}
// The whip hits everything in a short reach in front of the player.
function crackWhip(weaponInfo, cx) {
  player.wcd = weaponInfo.cd;
  player.whip = 10;
  sfx.whip();
  const reachX = player.face > 0 ? player.x + player.w - 2 : player.x - 30;
  startMelee(player.face, 32, 2, 'whip');
  hitStuff({ x: reachX, y: player.y - 4, w: 32, h: player.h + 4 }, 2, cx, 'whip');
}
function fireSingleShot(shot, angle, muzzleX, muzzleY) {
  shots.push({
    x: muzzleX,
    y: muzzleY,
    vx: Math.cos(angle) * shot.speed,
    vy: Math.sin(angle) * shot.speed,
    g: shot.gravity,
    dmg: shot.damage,
    k: shot.kind,
    life: shot.life,
  });
  sfx[shot.sound]();
  if (shot.flash) flashes.push({ x: muzzleX, y: muzzleY, life: 5, max: 5, r: shot.flash * TILE_SIZE });
  if (shot.shake) shake = Math.max(shake, shot.shake);
}
// A spread of short-lived pellets, a big flash and a kick back.
function fireShotgun(angle, muzzleX, muzzleY) {
  for (let i = 0; i < SHOTGUN_PELLETS; i++) {
    const pelletAngle = angle + rand(-SHOTGUN_SPREAD, SHOTGUN_SPREAD),
      speed = rand(SHOTGUN_MIN_SPEED, SHOTGUN_MAX_SPEED);
    shots.push({
      x: muzzleX,
      y: muzzleY,
      vx: Math.cos(pelletAngle) * speed,
      vy: Math.sin(pelletAngle) * speed,
      g: SHOTGUN_PELLET_GRAVITY,
      dmg: SHOTGUN_PELLET_DAMAGE,
      k: 'pellet',
      life: SHOTGUN_PELLET_LIFE,
    });
  }
  sfx.shot();
  shake = Math.max(shake, SHOTGUN_SHAKE);
  flashes.push({ x: muzzleX, y: muzzleY, life: 6, max: 6, r: SHOTGUN_FLASH_TILES * TILE_SIZE });
  particle(muzzleX, muzzleY, ['#fff1b0', '#ffb347'], 8, 2, 10, 0, 1);
  player.vx -= Math.cos(angle) * SHOTGUN_KICK;
}
// Shots keep this share of their speed each step in water.
const SHOT_WATER_SLOWDOWN = 0.9;
// Shots hit what is in this box around their tip.
const SHOT_HIT_BOX = 4;
// An arrow or bolt that hits something can be picked up again this often; one stuck in a wall always.
const ARROW_RECOVER_CHANCE = 0.5;
function updateShots() {
  for (const shot of shots) {
    shot.life--;
    shot.vy += shot.g;
    shot.x += shot.vx;
    shot.y += shot.vy;
    if (inWaterAt(shot.x, shot.y)) {
      shot.vx *= SHOT_WATER_SLOWDOWN;
      shot.vy *= SHOT_WATER_SLOWDOWN;
    }
    const half = SHOT_HIT_BOX / 2;
    const hitBox = { x: shot.x - half, y: shot.y - half, w: SHOT_HIT_BOX, h: SHOT_HIT_BOX };
    if (hitStuff(hitBox, shot.dmg, shot.x - shot.vx, 'ranged')) {
      shot.life = 0;
      if (shot.k === 'hell') hellBurst(shot.x, shot.y);
      if ((shot.k === 'arrow' || shot.k === 'bolt') && Math.random() < ARROW_RECOVER_CHANCE)
        pickups.push({
          x: shot.x - 4,
          y: shot.y - 2,
          w: 8,
          h: 3,
          vx: 0,
          vy: -1,
          kind: 'parrow',
          ang: 0,
          t: 0,
        });
      continue;
    }
    if (isSolid(Math.floor(shot.x / TILE_SIZE), Math.floor(shot.y / TILE_SIZE))) {
      shot.life = 0;
      if (shot.k === 'hell') hellBurst(shot.x, shot.y);
      if (shot.k === 'arrow' || shot.k === 'bolt') {
        sfx.thunk();
        pickups.push({
          x: shot.x - shot.vx * 0.35 - 4,
          y: shot.y - shot.vy * 0.35 - 2,
          w: 8,
          h: 4,
          vx: 0,
          vy: 0,
          kind: 'parrow',
          ang: Math.atan2(shot.vy, shot.vx),
          still: true,
          t: 0,
        });
      } else particle(shot.x, shot.y, '#ffd27a', 2, 1, 8, 0, 1);
    }
  }
  shots = shots.filter(shot => shot.life > 0);
}

/* =========================================================== fishing */
const FISH = [
  { n: { en: 'Blind fish', fi: 'Sokeakala' }, v: 80, w: 34, c: '#d8d0e0' },
  { n: { en: 'Cave perch', fi: 'Luola-ahven' }, v: 150, w: 25, c: '#8aa86a' },
  { n: { en: 'Shaft herring', fi: 'Kuilusilakka' }, v: 60, w: 20, c: '#b8c8d8' },
  { n: { en: 'Glow eel', fi: 'Hehkuankerias' }, v: 400, w: 8, c: '#7ff0d8' },
  { n: { en: 'Old rubber boot', fi: 'Vanha kumisaapas' }, v: 5, w: 7, c: '#3a3a3a' },
  { n: { en: 'Goldfish', fi: 'Kultakala' }, v: 900, w: 3, c: '#f2c84b' },
  { n: 'relic', w: 3 },
];
// The cast aims at the cursor, or at the nearest open water surface in front of the player: within
// this many tiles ahead, up and down (a tile up or down counts half as far as one ahead).
const CAST_SEARCH_AHEAD = 8;
const CAST_SEARCH_UP = 3;
const CAST_SEARCH_DOWN = 5;
const CAST_HEIGHT_WEIGHT = 0.5;
// The float flies one step per CAST_PIXELS_PER_STEP, within the limits; with nowhere to aim it is
// just tossed forward.
const CAST_PIXELS_PER_STEP = 4;
const CAST_MIN_FLIGHT_STEPS = 14;
const CAST_MAX_FLIGHT_STEPS = 40;
const CAST_TOSS_SPEED = 2.2;
const CAST_TOSS_UP_SPEED = 2;
const LINE_GRAVITY = 0.2;
function useRod(src, cx) {
  const angler = player;
  if (!angler.rod) {
    floatText(cx, angler.y - 8, t('noRod'), '#c7d3d9');
    return;
  }
  if (!angler.line) {
    let vx, vy;
    const rodTipX = cx + angler.face * 12,
      rodTipY = angler.y - 4;
    let tx = null,
      ty = null;
    if (src === 'mouse' && mouse.seen) {
      const cursor = mouseWorld();
      tx = cursor.x;
      ty = cursor.y;
      angler.face = cursor.x > cx ? 1 : -1;
    } else {
      let best = 1e9;
      const anglerTileX = Math.floor(cx / TILE_SIZE),
        anglerTileY = Math.floor(angler.y / TILE_SIZE);
      for (let dy = -CAST_SEARCH_UP; dy <= CAST_SEARCH_DOWN; dy++)
        for (let distance = 1; distance <= CAST_SEARCH_AHEAD; distance++) {
          const x = anglerTileX + angler.face * distance,
            y = anglerTileY + dy;
          if (isWater(x, y) && !isWater(x, y - 1) && !isSolid(x, y - 1)) {
            const score = distance + Math.abs(dy) * CAST_HEIGHT_WEIGHT;
            if (score < best) {
              best = score;
              tx = x * TILE_SIZE + 8;
              ty = y * TILE_SIZE + 4;
            }
          }
        }
    }
    if (tx !== null) {
      const dx = tx - (cx + angler.face * 12),
        dy = ty - (angler.y - 4),
        flightSteps = clamp(
          Math.hypot(dx, dy) / CAST_PIXELS_PER_STEP,
          CAST_MIN_FLIGHT_STEPS,
          CAST_MAX_FLIGHT_STEPS
        );
      vx = dx / flightSteps;
      vy = dy / flightSteps - 0.5 * LINE_GRAVITY * flightSteps;
    } else {
      vx = angler.face * CAST_TOSS_SPEED;
      vy = -CAST_TOSS_UP_SPEED;
    }
    if (angler.slot !== 2) selectSlot(2);
    angler.line = { x: rodTipX, y: rodTipY, vx, vy, st: 'fly', t: 0, wait: 0 };
    sfx.cast();
    return;
  }
  if (angler.line.st === 'bite') catchFish(angler.line);
  else sfx.reel();
  angler.line = null;
}
// The line snaps when the float is farther than this; a cast that finds no water gives up after
// LINE_MAX_FLIGHT_STEPS.
const LINE_MAX_LENGTH = 12 * TILE_SIZE;
const LINE_MAX_FLIGHT_STEPS = 200;
// Steps the float waits for a bite (the first wait can be longer), and how long a bite lasts.
const BITE_MIN_WAIT = 150;
const BITE_MAX_FIRST_WAIT = 460;
const BITE_MAX_WAIT = 420;
const BITE_STEPS = 50;
// A fished-out spot says so after this pause.
const NO_BITES_NOTE_DELAY_MS = 2600;
// A wait so long that a fished-out spot never bites.
const NEVER_BITES = 1e9;
function updateLine(cx) {
  const line = player.line;
  if (!line) return;
  if (player.dead || player.climb || Math.hypot(line.x - cx, line.y - player.y) > LINE_MAX_LENGTH) {
    player.line = null;
    return;
  }
  if (line.st === 'fly') {
    line.vy += LINE_GRAVITY;
    line.x += line.vx;
    line.y += line.vy;
    const tx = Math.floor(line.x / TILE_SIZE),
      ty = Math.floor(line.y / TILE_SIZE);
    if (isWater(tx, ty)) {
      let surfaceRow = ty;
      while (isWater(tx, surfaceRow - 1)) surfaceRow--;
      line.y = surfaceRow * TILE_SIZE + 3;
      line.st = 'float';
      line.wait = rand(BITE_MIN_WAIT, BITE_MAX_FIRST_WAIT);
      if (spotLeft(line.x, line.y) <= 0) {
        line.wait = NEVER_BITES;
        setTimeout(() => {
          if (player.line === line) floatText(line.x, line.y - 10, t('noBites'), '#c7d3d9');
        }, NO_BITES_NOTE_DELAY_MS);
      }
      sfx.splash();
      particle(line.x, line.y, '#9fd3f5', 5, 1.2, 16, 0.12, 1);
    } else if (isSolid(tx, ty) || ++line.t > LINE_MAX_FLIGHT_STEPS) {
      player.line = null;
      floatText(cx, player.y - 8, t('noWater'), '#c7d3d9');
    }
  } else {
    if (!isWater(Math.floor(line.x / TILE_SIZE), Math.floor((line.y + 2) / TILE_SIZE))) {
      player.line = null;
      return;
    }
    if (line.st === 'float') {
      line.wait--;
      if (line.wait <= 0) {
        line.st = 'bite';
        line.t = BITE_STEPS;
        sfx.plop();
        particle(line.x, line.y, '#cfeaff', 5, 1, 12, 0.1, 1);
      }
    } else if (line.st === 'bite') {
      line.t--;
      if (line.t <= 0) {
        line.st = 'float';
        line.wait = rand(BITE_MIN_WAIT, BITE_MAX_WAIT);
        floatText(line.x, line.y - 8, t('bait'), '#c7d3d9');
      }
    }
  }
}
// The catch is thrown towards the player, reaching them in about this many steps, with a hop.
const CATCH_FLIGHT_STEPS = 40;
const CATCH_HOP_SPEED = 6;
function catchFish(line) {
  spotCaught(line.x, line.y);
  const total = FISH.reduce((sum, fishKind) => sum + fishKind.w, 0);
  let roll = Math.random() * total,
    fish = FISH[0];
  for (const fishKind of FISH) {
    roll -= fishKind.w;
    if (roll <= 0) {
      fish = fishKind;
      break;
    }
  }
  const dx = player.x + player.w / 2 - line.x,
    dy = player.y - line.y;
  if (fish.n === 'relic') {
    const relic = chooseRelic();
    addPickup('relic', line.x - 4, line.y - 6, {
      vx: dx / CATCH_FLIGHT_STEPS,
      vy: dy / CATCH_FLIGHT_STEPS - CATCH_HOP_SPEED,
      rid: relic.id,
      value: relic.value,
    });
    floatText(line.x, line.y - 10, t('heavy'), '#ffd27a');
  } else
    addPickup('fish', line.x - 4, line.y - 6, {
      vx: dx / CATCH_FLIGHT_STEPS,
      vy: dy / CATCH_FLIGHT_STEPS - CATCH_HOP_SPEED,
      fname: fish.n,
      value: fish.v,
      col: fish.c,
    });
  sfx.splash();
  particle(line.x, line.y, '#cfeaff', 10, 2, 20, 0.15, 1);
}
function rodTip() {
  return { x: player.x + player.w / 2 + player.face * 14, y: player.y + player.h - 22 };
}

/* =========================================================== underground dwellers */
const NPC_TYPES = {
  coffee: {
    names: ['Erkki', 'Toivo', 'Veikko'],
    lines: {
      en: [
        "Coffee has to boil up three times, or it's just brown water.",
        'You used to buy coffee in a shop. Now you can only get it from me.',
        'When the pot is bubbling, even the wolves stay away. I think.',
        "Sabu once asked for the recipe. I didn't tell him.",
      ],
      fi: [
        'Kahvi pitää antaa kuohahtaa kolmesti, muuten se on pelkkää ruskeaa vettä.',
        'Ennen kahvia sai kaupasta. Nyt sitä saa vain minulta.',
        'Kun pannu porisee, sudetkin pysyvät poissa. Luulisin.',
        'Sabu kysyi kerran reseptiä. En kertonut.',
      ],
    },
    gift() {
      player.poison = 0;
      if (player.hp < MAX_HEARTS) healPlayer(1);
      unlock('coffee');
      return LANG === 'fi'
        ? 'Pannukahvi on just kiehahtanut. Ota kuppi, se lämmittää. (+1 sydän)'
        : "The coffee has just come to the boil. Have a cup, it'll warm you up. (+1 heart)";
    },
  },
  fisher: {
    names: ['Raili', 'Sirkka', 'Pertti'],
    lines: {
      en: [
        "Shh. The fish can hear a digger's boots.",
        'Blind fish eat anything. Almost like people.',
        'Once I caught a golden fish here. I let it go.',
        'Glow eels only bite when it is completely quiet.',
      ],
      fi: [
        'Hys. Kalat kuulevat kaivajan saappaat.',
        'Sokeakalat syövät mitä tahansa. Melkein kuin ihmiset.',
        'Kerran sain täältä kultaisen kalan. Päästin sen menemään.',
        'Hehkuankeriaat syövät vasta, kun on ihan hiljaista.',
      ],
    },
    gift() {
      if (!player.rod) {
        player.rod = true;
        renderHotbar();
        // the hotbar is in the order things were first carried, so the rod's place varies
        const rodPlace = player.order.indexOf(ROD_SLOT) + 1;
        return LANG === 'fi'
          ? `Ota tämä onki, minulla on toinen. Heitä se veteen ja vedä, kun koho nykäisee. (Onki: paikka ${rodPlace})`
          : `Take this rod, I have another. Cast it into the water and reel in when the float bobs. (Rod: slot ${rodPlace})`;
      }
      addMoney(150);
      return LANG === 'fi'
        ? 'Tässä, ota pari sokeakalaa evääksi. (+$150)'
        : 'Here, have a couple of blind fish for the road. (+$150)';
    },
  },
  harmonica: {
    names: ['Pentti', 'Kalevi', 'Eino'],
    lines: {
      en: [
        'This tune was on the radio the summer everything still played.',
        "A harmonica needs no batteries. That's why it still works.",
        'The echo down here beats any concert hall.',
      ],
      fi: [
        'Tämä kappale soi radiossa sinä kesänä, kun kaikki vielä soi.',
        'Huuliharppu ei tarvitse paristoja. Siksi se on vielä käytössä.',
        'Kaiku täällä alhaalla on parempi kuin missään konserttisalissa.',
      ],
    },
    gift() {
      if (!player.weapons.length) {
        giveWeapon('bow');
        player.arrows += 8;
        renderHotbar();
        return LANG === 'fi'
          ? 'Tämä jousi on roikkunut seinälläni vuosia. Minä soitan, sinä ammut. (+ jousipyssy ja 8 nuolta)'
          : 'This bow has hung on my wall for years. I play, you shoot. (+ bow and 8 arrows)';
      }
      if (ammoKind() === 'arrows') {
        player.arrows += 6;
        return LANG === 'fi'
          ? 'Löysin nämä nuolet kolosta. En osaa ampua, osaan vain soittaa. (+6 nuolta)'
          : "Found these arrows in a crevice. I can't shoot, I can only play. (+6 arrows)";
      }
      player.bombs++;
      return LANG === 'fi'
        ? 'Löysin tämän kolosta. Pidä se kaukana minusta. (+1 pommi)'
        : 'Found this in a crevice. Keep it away from me. (+1 bomb)';
    },
  },
  knitter: {
    names: ['Aune', 'Hilkka', 'Martta'],
    lines: {
      en: [
        'I knit socks for everyone who comes by. You are the fourteenth.',
        'The spiders and I understand each other. We both make yarn.',
        'Keep your toes warm and your head stays cool.',
      ],
      fi: [
        'Neulon sukat jokaiselle, joka käy. Olet neljästoista.',
        'Hämähäkit ja minä ymmärrämme toisiamme. Molemmat teemme lankaa.',
        'Pidä varpaat lämpiminä, niin pää pysyy kylmänä.',
      ],
    },
    gift() {
      player.ropes += 2;
      renderHotbar();
      return LANG === 'fi'
        ? 'Lankakerä on köyttä vahvempi, kun sen osaa punoa. Ota nämä. (+2 köyttä)'
        : 'Yarn is stronger than rope if you know how to braid it. Take these. (+2 ropes)';
    },
  },
  reader: {
    names: ['Ilmari', 'Sointu', 'Veli'],
    lines: {
      en: [
        'This paper is years old, but I read it again every day.',
        'It has the weather forecast. Do you remember what rain is like?',
        'The horoscope promises surprises. It has always been right.',
      ],
      fi: [
        'Tämä lehti on vuosien takaa, mutta luen sen joka päivä uudestaan.',
        'Täällä kerrotaan säästä. Muistatko, millaista on sade?',
        'Horoskooppi lupaa yllätyksiä. Se on aina ollut oikeassa.',
      ],
    },
    gift() {
      const lore = chooseLore();
      if (lore) {
        addPickup('lore', player.x, player.y, { vy: -1, cat: lore.cat, lid: lore.id, value: 0, t: 6 });
        return LANG === 'fi'
          ? 'Lehden välissä oli tämä. Se ei kuulu minulle, ehkä se kuuluu sinulle.'
          : "This was tucked inside the paper. It isn't mine. Maybe it's yours.";
      }
      addMoney(200);
      return LANG === 'fi'
        ? 'Löysin lehden välistä vanhoja seteleitä. Ota ne, minulla ei ole niille käyttöä. (+$200)'
        : 'Found some old banknotes in the paper. Take them, I have no use for them. (+$200)';
    },
  },
};
let talkHideTimer = 0;
/* showTalk and talkTo live in folk.js (voices, tea, bakery) */
function updateNpcs() {
  updateFolk();
  for (const npc of npcs) {
    npc.anim++;
    if (Math.abs(npc.x - (player.x + player.w / 2)) > viewWidth) continue;
    const frontX = npc.x + npc.face * 13;
    if (npc.type === 'coffee') {
      if (frame % 4 === 0)
        parts.push({
          x: frontX + rand(-3, 3),
          y: npc.y - 5,
          vx: rand(-0.2, 0.2),
          vy: -rand(0.4, 0.9),
          life: 22,
          max: 22,
          col: pickRandom(['#ffb347', '#ff7a2e', '#fff1b0']),
          g: -0.01,
          sz: 1,
        });
      if (frame % 9 === 0)
        parts.push({
          x: frontX + 3,
          y: npc.y - 14,
          vx: rand(-0.1, 0.2),
          vy: -0.35,
          life: 60,
          max: 60,
          col: 'rgba(220,220,230,.45)',
          g: -0.002,
          sz: 2,
        });
    }
    if (npc.type === 'harmonica' && frame % 40 === 0)
      texts.push({
        x: npc.x + npc.face * 6,
        y: npc.y - 20,
        txt: pickRandom(['♪', '♫']),
        col: '#f3dfb0',
        life: 60,
      });
    if (npc.type === 'fisher' && npc.wy && ((frame + npc.anim) | 0) % 240 === 0)
      particle(npc.wx, npc.wy, '#cfeaff', 3, 0.8, 14, 0.1, 1);
  }
}
