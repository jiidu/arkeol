/*
  Arkeol v0.3.5 · Copyright (C) 2026 JP Hakoluoto
  Free software under the GNU GPL v3 or later, with an attribution term (see LICENSE and NOTICE).
  foes2.js – bats, mimic chests, burrowing worms and will-o'-the-wisps
*/
'use strict';
// The last loud noise (a broken tile, an explosion): where and in which frame.
let lastNoise = { x: 0, y: 0, f: -999 };
// Sleeping creatures wake to a noise up to this many frames old.
const SLEEPER_NOISE_STEPS = 4;
// Whether a noise no older than `freshSteps` frames was made within `range` pixels of (x, y).
function heardNoise(x, y, range, freshSteps) {
  return frame - lastNoise.f < freshSteps && Math.hypot(lastNoise.x - x, lastNoise.y - y) < range;
}
Object.assign(sfx, {
  batScreech: () => {
    tone(3400, 0.05, 'square', 0.012, 1800);
    setTimeout(() => tone(3900, 0.04, 'square', 0.01, 1500), 60);
  },
  chomp: () => {
    noise(0.08, 0.12, 900);
    tone(140, 0.1, 'square', 0.05, -60);
    setTimeout(() => {
      noise(0.06, 0.1, 1100);
      tone(170, 0.08, 'square', 0.04, -60);
    }, 110);
  },
  rumble: () => {
    noise(1.1, 0.16, 140);
    noise(0.9, 0.06, 320, 'bandpass');
  },
  wormRoar: () => {
    tone(80, 0.7, 'sawtooth', 0.07, -30);
    noise(0.6, 0.12, 500, 'bandpass');
  },
  wispSteal: () => {
    tone(1300, 0.5, 'sine', 0.035, -900);
    setTimeout(() => tone(980, 0.6, 'sine', 0.03, -700), 120);
    setTimeout(() => tone(700, 0.7, 'triangle', 0.02, -400), 260);
  },
  croak: () => {
    tone(150, 0.09, 'square', 0.03, -50);
    setTimeout(() => tone(120, 0.12, 'square', 0.03, -40), 110);
  },
  wispPop: () => {
    tone(1800, 0.15, 'sine', 0.04, 600);
    noise(0.15, 0.05, 4000, 'highpass');
  },
});
const isSoftRock = (tx, ty) => {
  const tile = tileAt(tx, ty);
  return (tile === DIRT || tile === SAND || tile === STONE) && !protectedTiles[tileIndex(tx, ty)];
};
const cellSolid = (x, y) => isSolid(Math.floor(x / TILE_SIZE), Math.floor(y / TILE_SIZE));

/* ------------------------------------------------ factories */
function mkBat(x, y) {
  return newFoe('bat', x - 2, y, 12, 8, {
    hx: x - 2,
    hy: y,
    st: 'sleep',
    hp: 1,
    t: 0,
    lost: 0,
    anim: Math.random() * 99,
    face: 1,
  });
}
function mkMimic(x, y) {
  return newFoe('mimic', x, y, 12, 11, {
    st: 'disguise',
    hp: 4,
    t: 0,
    hop: 20,
    lost: 0,
    anim: Math.random() * 999,
    face: 1,
  });
}
function mkWorm(x, y) {
  return newFoe('worm', x, y, 12, 12, {
    hx: x + 6,
    hy: y + 6,
    st: 'lurk',
    hp: 5,
    cd: 240,
    t: 0,
    trail: [],
    anim: 0,
    face: 1,
  });
}
function mkFrog(x, y, poisonous) {
  return newFoe('frog', x, y, 10, 7, {
    st: 'idle',
    hp: poisonous ? 1 : 2,
    hop: 30 + Math.random() * 90,
    croak: 0,
    anim: Math.random() * 99,
    face: Math.random() < 0.5 ? -1 : 1,
    pz: poisonous,
  });
}
function mkWisp(x, y) {
  return newFoe('wisp', x, y, 8, 8, {
    hx: x,
    hy: y,
    st: 'drift',
    hp: 1,
    t: 0,
    anim: Math.random() * 99,
    face: 1,
    fade: 1,
  });
}

function spawnExtraFoes(layer, gen) {
  spawnBatRoosts(layer, gen);
  if (layer >= 3) spawnMimics(layer, gen);
  if (layer >= 3 && biome !== 'cold' && (layer >= 5 || gen.random() < 0.55)) spawnWorm(gen);
  spawnFrogs(layer, gen);
  if (layer >= 4) spawnWisps(gen);
}
// Bats roost in little groups of two to four under ceilings with room below.
function spawnBatRoosts(layer, gen) {
  const { randomInt, farFromStart, shaftBottom } = gen;
  const roostCount = layer === 1 ? 1 : Math.min(1 + Math.floor(layer / 3), 3);
  const isRoostSpot = (x, y) =>
    grid[tileIndex(x, y)] === AIR && !protectedTiles[tileIndex(x, y)] && isSolid(x, y - 1);
  placeAtRandomTiles(
    gen,
    {
      count: roostCount,
      attempts: 2000,
      columns: [3, MAP_WIDTH - 4],
      rows: [shaftBottom + 2, MAP_HEIGHT - 5],
    },
    (x, y) => {
      if (
        !isRoostSpot(x, y) ||
        isSolid(x, y + 1) ||
        isSolid(x, y + 2) ||
        isWater(x, y) ||
        !farFromStart(x, y, 10)
      )
        return false;
      let bats = 0;
      for (let dx = -2; dx <= 2 && bats < 2 + randomInt(0, 2); dx++) {
        if (isRoostSpot(x + dx, y)) {
          foes.push(mkBat((x + dx) * TILE_SIZE + 4, y * TILE_SIZE + 0.5));
          bats++;
        }
      }
      return true;
    }
  );
}
// A mimic sits where a chest would be.
function spawnMimics(layer, gen) {
  const { random, isAirOverFloor, farFromStart, shaftBottom } = gen;
  const mimicCount = (random() < 0.55 ? 1 : 0) + (layer >= 6 && random() < 0.35 ? 1 : 0);
  placeAtRandomTiles(
    gen,
    {
      count: mimicCount,
      attempts: 1500,
      columns: [2, MAP_WIDTH - 3],
      rows: [shaftBottom + 2, MAP_HEIGHT - 3],
    },
    (x, y) => {
      if (!isAirOverFloor(x, y) || !farFromStart(x, y, 10) || isWater(x, y)) return false;
      foes.push(mkMimic(x * TILE_SIZE + 2, (y + 1) * TILE_SIZE - 11.001));
      return true;
    }
  );
}
// One burrowing worm in soft ground, in the lower part of the layer.
function spawnWorm(gen) {
  const { farFromStart, shaftBottom } = gen;
  const lowerPart = Math.max(shaftBottom + 6, (MAP_HEIGHT * 0.35) | 0);
  placeAtRandomTiles(
    gen,
    { count: 1, attempts: 1500, columns: [4, MAP_WIDTH - 5], rows: [lowerPart, MAP_HEIGHT - 4] },
    (x, y) => {
      if (!isSoftRock(x, y) || !isSoftRock(x, y + 1) || !farFromStart(x, y, 16)) return false;
      foes.push(mkWorm(x * TILE_SIZE + 2, y * TILE_SIZE + 2));
      return true;
    }
  );
}
// Leaping frogs in damp, green places; in moss some are bright and poisonous.
function spawnFrogs(layer, gen) {
  const { random, isAirOverFloor, farFromStart, shaftBottom } = gen;
  const frogCount =
    biome === 'moss'
      ? 3 + Math.floor(layer / 3)
      : biome === 'normal'
        ? 1 + (layer > 2 ? 1 : 0)
        : biome === 'shroom'
          ? 1
          : 0;
  placeAtRandomTiles(
    gen,
    {
      count: frogCount,
      attempts: 1500,
      columns: [2, MAP_WIDTH - 3],
      rows: [shaftBottom + 2, MAP_HEIGHT - 3],
    },
    (x, y) => {
      if (!isAirOverFloor(x, y) || grid[tileIndex(x, y - 1)] !== AIR || !farFromStart(x, y, 10)) return false;
      foes.push(mkFrog(x * TILE_SIZE + 3, (y + 1) * TILE_SIZE - 7.001, biome === 'moss' && random() < 0.4));
      return true;
    }
  );
}
// One or two will-o'-the-wisps floating in the open, deep in the layer.
function spawnWisps(gen) {
  const { random, farFromStart, shaftBottom } = gen;
  const wispCount = 1 + (random() < 0.4 ? 1 : 0);
  const lowerPart = Math.max(shaftBottom + 4, (MAP_HEIGHT * 0.35) | 0);
  placeAtRandomTiles(
    gen,
    { count: wispCount, attempts: 1500, columns: [3, MAP_WIDTH - 4], rows: [lowerPart, MAP_HEIGHT - 4] },
    (x, y) => {
      if (
        grid[tileIndex(x, y)] !== AIR ||
        protectedTiles[tileIndex(x, y)] ||
        isWater(x, y) ||
        !farFromStart(x, y, 14)
      )
        return false;
      foes.push(mkWisp(x * TILE_SIZE + 4, y * TILE_SIZE + 4));
      return true;
    }
  );
}

/* ------------------------------------------------ behaviour (each returns how much it adds to the music's tension) */
function wakeBat(bat) {
  if (bat.st !== 'sleep') return;
  bat.st = 'fly';
  bat.t = 0;
  bat.vy = 1;
  sfx.batScreech();
  for (const foe of foes)
    if (
      foe.type === 'bat' &&
      foe.st === 'sleep' &&
      Math.hypot(foe.x - bat.x, foe.y - bat.y) < 3 * TILE_SIZE
    ) {
      foe.st = 'fly';
      foe.t = Math.random() * 40;
      foe.vy = 1;
    }
}
/* Bats sleep under ceilings until they see the player close by or hear a noise, then circle the
   player, flee after a bite or when they near the shop, and fly home when they lose the player. */
const BAT_WAKE_SIGHT = 3.6 * TILE_SIZE;
const BAT_WAKE_HEARING = 6 * TILE_SIZE;
const BAT_GIVE_UP_STEPS = 300;
const BAT_MAX_SPEED = 1.35;
const BAT_FLEE_MAX_SPEED = 1.3;

function updateBat(foe, dx, dy, dist, sees, foeCenterX, foeCenterY) {
  if (foe.st === 'sleep') {
    foe.vx = foe.vy = 0;
    if (
      (sees && dist < BAT_WAKE_SIGHT) ||
      heardNoise(foeCenterX, foeCenterY, BAT_WAKE_HEARING, SLEEPER_NOISE_STEPS)
    )
      wakeBat(foe);
    return 0;
  }
  foe.t++;
  if (foe.st === 'fly') batCirclePlayer(foe, foeCenterX + dx, foeCenterY + dy, sees, foeCenterX, foeCenterY);
  else if (foe.st === 'flee') {
    foe.vx += -Math.sign(dx) * 0.06;
    foe.vy -= 0.05;
    if (foe.t > 110) {
      foe.st = 'fly';
      foe.t = 0;
    }
  } else if (batFlyHome(foe, sees, dist, foeCenterX, foeCenterY)) return 0;
  limitBatSpeed(foe);
  if (shop) keepBatOutOfShop(foe);
  move(foe);
  if (foe.hitX) foe.vx *= -0.6;
  if (foe.hitY) foe.vy *= -0.6;
  if (Math.abs(foe.vx) > 0.1) foe.face = Math.sign(foe.vx);
  if (foe.st === 'fly' && state === 'play' && overlap(player, foe)) {
    hurt(1, 'cBat', foeCenterX);
    foe.st = 'flee';
    foe.t = 0;
  }
  return foe.st === 'fly' ? 0.3 : 0;
}
// Swoops around a point above the player, pausing now and then; goes home after losing the player.
function batCirclePlayer(foe, playerCenterX, playerCenterY, sees, foeCenterX, foeCenterY) {
  const targetX = playerCenterX + Math.sin(foe.t * 0.045 + foe.anim) * 26,
    targetY = playerCenterY - 8 + Math.cos(foe.t * 0.07 + foe.anim) * 12;
  if (foe.t % 150 > 100) {
    foe.vx *= 0.86;
    foe.vy *= 0.86;
  } else {
    foe.vx += (targetX - foeCenterX) * 0.0035 + (Math.random() - 0.5) * 0.06;
    foe.vy += (targetY - foeCenterY) * 0.0035 + (Math.random() - 0.5) * 0.06;
  }
  if (!sees) {
    if (++foe.lost > BAT_GIVE_UP_STEPS) foe.st = 'home';
  } else foe.lost = 0;
}
// Flies back to its roost and falls asleep there (returns true then), unless it sees the player again.
function batFlyHome(foe, sees, dist, foeCenterX, foeCenterY) {
  const toHomeX = foe.hx - foeCenterX,
    toHomeY = foe.hy - foeCenterY,
    distance = Math.hypot(toHomeX, toHomeY);
  foe.vx += (toHomeX / (distance || 1)) * 0.08;
  foe.vy += (toHomeY / (distance || 1)) * 0.08;
  if (distance < 3) {
    foe.x = foe.hx;
    foe.y = foe.hy;
    foe.st = 'sleep';
    foe.lost = 0;
    return true;
  }
  if (sees && dist < 5 * TILE_SIZE) foe.st = 'fly';
  return false;
}
function limitBatSpeed(foe) {
  const speed = Math.hypot(foe.vx, foe.vy),
    maxSpeed = foe.st === 'flee' ? BAT_FLEE_MAX_SPEED : BAT_MAX_SPEED;
  if (speed > maxSpeed) {
    foe.vx *= maxSpeed / speed;
    foe.vy *= maxSpeed / speed;
  }
}
// The shop is a safe place: a bat about to fly in turns back, and an attacking one flees.
function keepBatOutOfShop(foe) {
  const aheadX = foe.x + foe.w / 2 + foe.vx * 4,
    aheadY = foe.y + foe.h / 2 + foe.vy * 4;
  if (!isInShopArea(aheadX, aheadY)) return;
  foe.vx *= -1;
  foe.vy *= -1;
  if (foe.st === 'fly') {
    foe.st = 'flee';
    foe.t = 0;
  }
}
function updateMimic(foe, dx, dy, dist, sees, foeCenterX) {
  foe.vy = Math.min(foe.vy + 0.3, 7);
  if (foe.st === 'disguise') {
    foe.vx = 0;
    move(foe);
    if (foe.hitY) foe.vy = 0;
    if ((sees && dist < 1.7 * TILE_SIZE) || (state === 'play' && overlap(player, foe))) {
      foe.st = 'awake';
      foe.vy = -3.2;
      foe.hop = 30;
      sfx.chomp();
      floatText(foeCenterX, foe.y - 6, '!', '#ff8a6a');
      shake = Math.max(shake, 4);
    }
    return 0;
  }
  foe.face = Math.sign(dx) || foe.face;
  if (foe.onGround) {
    foe.vx *= 0.75;
    if (--foe.hop <= 0) {
      foe.vx = foe.face * 2.2;
      foe.vy = -3.6;
      foe.hop = 36 + Math.random() * 16;
      sfx.chomp();
    }
  }
  move(foe);
  if (foe.hitX) foe.vx *= -0.4;
  if (foe.hitY) foe.vy = 0;
  if (!sees && dist > 10 * TILE_SIZE) {
    if (++foe.lost > 420) {
      foe.st = 'disguise';
      foe.lost = 0;
    }
  } else foe.lost = 0;
  if (state === 'play' && overlap(player, foe)) {
    if (player.vy > 1 && player.y + player.h - foe.y < 7 && !player.climb) {
      damageFoe(foe, 1, player.x + player.w / 2, 'stomp');
      player.vy = -4.6;
      player.peak = player.y;
    } else hurt(1, 'cMimic', foeCenterX);
  }
  return 0.6;
}
/* The worm tunnels through rock towards a spot under the player, rumbles when close below a
   player standing on the ground, then bursts out in an arc and dives back in. */
const WORM_HUNT_RANGE = 13 * TILE_SIZE;
const WORM_TUNNEL_SPEED = 0.7;
// The worm aims this far below the player, so it comes up from beneath.
const WORM_AIM_BELOW = 4 * TILE_SIZE;
const WORM_RUMBLE_STEPS = 55;
const WORM_LUNGE_SPEED = 3.7;
const WORM_LUNGE_GRAVITY = 0.11;
const WORM_TRAIL_LENGTH = 44;

function updateWorm(foe, dx, dy, dist, sees, foeCenterX, foeCenterY) {
  const playerCenterX = foeCenterX + dx,
    playerCenterY = foeCenterY + dy;
  foe.anim++;
  if (foe.st === 'lurk') wormLurk(foe, dx, dy, dist, playerCenterX, playerCenterY);
  else if (foe.st === 'rumble') wormRumble(foe, playerCenterX, playerCenterY);
  else wormLunge(foe);
  foe.trail.unshift([foe.hx, foe.hy]);
  if (foe.trail.length > WORM_TRAIL_LENGTH) foe.trail.length = WORM_TRAIL_LENGTH;
  foe.x = foe.hx - 6;
  foe.y = foe.hy - 6;
  foe.face = foe.vx >= 0 ? 1 : -1;
  if (foe.st === 'lunge' && state === 'play') wormBitesPlayer(foe);
  return foe.st === 'lurk' ? (dist < 8 * TILE_SIZE ? 0.25 : 0) : 0.9;
}
function wormLurk(foe, dx, dy, dist, playerCenterX, playerCenterY) {
  foe.cd--;
  if (dist < WORM_HUNT_RANGE && (dx || dy)) tunnelTowards(foe, playerCenterX, playerCenterY + WORM_AIM_BELOW);
  if (
    foe.cd <= 0 &&
    Math.abs(foe.hx - playerCenterX) < 2.6 * TILE_SIZE &&
    foe.hy > playerCenterY &&
    foe.hy - playerCenterY < 7 * TILE_SIZE &&
    player.onGround &&
    !player.dead &&
    cellSolid(foe.hx, foe.hy)
  ) {
    foe.st = 'rumble';
    foe.t = WORM_RUMBLE_STEPS;
    sfx.rumble();
  }
}
// Moves the head one step towards the target while staying inside rock; when the straight way
// leaves the rock it tries a turn to one side instead.
function tunnelTowards(foe, targetX, targetY) {
  const angle = Math.atan2(targetY - foe.hy, targetX - foe.hx),
    nextX = foe.hx + Math.cos(angle) * WORM_TUNNEL_SPEED,
    nextY = foe.hy + Math.sin(angle) * WORM_TUNNEL_SPEED;
  if (cellSolid(nextX, nextY) || !cellSolid(foe.hx, foe.hy)) {
    foe.hx = nextX;
    foe.hy = nextY;
    return;
  }
  const turned = angle + (Math.random() < 0.5 ? 1.4 : -1.4),
    turnedX = foe.hx + Math.cos(turned) * WORM_TUNNEL_SPEED,
    turnedY = foe.hy + Math.sin(turned) * WORM_TUNNEL_SPEED;
  if (cellSolid(turnedX, turnedY)) {
    foe.hx = turnedX;
    foe.hy = turnedY;
  }
}
// The ground shakes and dust rises from the surface above; then the worm lunges at the player.
function wormRumble(foe, playerCenterX, playerCenterY) {
  shake = Math.max(shake, 2.2);
  if (foe.t % 6 === 0) {
    const tx = Math.floor(foe.hx / TILE_SIZE);
    let ty = Math.floor(foe.hy / TILE_SIZE);
    while (ty > 0 && isSolid(tx, ty)) ty--;
    particle(foe.hx + rand(-10, 10), (ty + 1) * TILE_SIZE, ['#8a7a66', '#6b5a4c'], 3, 1, 22, 0.15, 1);
  }
  if (--foe.t <= 0) {
    const angle = Math.atan2(playerCenterY - 10 - foe.hy, playerCenterX - foe.hx);
    foe.vx = Math.cos(angle) * WORM_LUNGE_SPEED;
    foe.vy = Math.sin(angle) * WORM_LUNGE_SPEED;
    foe.st = 'lunge';
    foe.t = 0;
    sfx.wormRoar();
    shake = Math.max(shake, 6);
  }
}
// Flies in an arc through soft rock until it is back inside rock, leaves the map or tires.
function wormLunge(foe) {
  foe.t++;
  foe.vy += WORM_LUNGE_GRAVITY;
  foe.hx += foe.vx;
  foe.hy += foe.vy;
  const tx = Math.floor(foe.hx / TILE_SIZE),
    ty = Math.floor(foe.hy / TILE_SIZE);
  if (isSoftRock(tx, ty)) breakTile(tx, ty, true);
  const outsideMap =
    foe.hx < TILE_SIZE ||
    foe.hx > (MAP_WIDTH - 1) * TILE_SIZE ||
    foe.hy < TILE_SIZE ||
    foe.hy > (MAP_HEIGHT - 1) * TILE_SIZE;
  if (outsideMap) {
    foe.hx = clamp(foe.hx, TILE_SIZE, (MAP_WIDTH - 1) * TILE_SIZE);
    foe.hy = clamp(foe.hy, TILE_SIZE, (MAP_HEIGHT - 1) * TILE_SIZE);
    foe.st = 'lurk';
    foe.cd = 240;
  } else if ((foe.t > 22 && cellSolid(foe.hx, foe.hy)) || foe.t > 110) {
    foe.st = 'lurk';
    foe.cd = 260 + Math.random() * 160;
  }
}
// Any part of the body (every fourth trail point) touching the player bites once.
function wormBitesPlayer(foe) {
  for (let k = 0; k < foe.trail.length; k += 4) {
    const [segmentX, segmentY] = foe.trail[k];
    if (
      segmentX > player.x - 3 &&
      segmentX < player.x + player.w + 3 &&
      segmentY > player.y - 3 &&
      segmentY < player.y + player.h + 3
    ) {
      hurt(1, 'cWorm', segmentX);
      return;
    }
  }
}
/* A wisp drifts around its home spot, follows the player it sees, steals the player's light on
   touch, then flees, fades out and reappears somewhere far away. */
const WISP_NOTICE_RANGE = 7 * TILE_SIZE;
const WISP_CHASE_STEPS = 90;
// How long the stolen light stays dimmed, in frames.
const WISP_DARKNESS_STEPS = 720;
const WISP_FADE_OUT_STEPS = 110;
const WISP_RESPAWN_DISTANCE = 14 * TILE_SIZE;
const WISP_TRAIL_LENGTH = 7;

function updateWisp(foe, dx, dy, dist, sees, foeCenterX, foeCenterY) {
  foe.t++;
  const playerCenterX = foeCenterX + dx,
    playerCenterY = foeCenterY + dy;
  foe.vx = foe.vx || 0;
  foe.vy = foe.vy || 0;
  if (foe.fade < 1) foe.fade = Math.min(1, foe.fade + 0.02);
  if (sees && dist < WISP_NOTICE_RANGE && !player.dead) foe.chase = WISP_CHASE_STEPS;
  else if (foe.chase > 0) foe.chase--;
  if (foe.st === 'drift') wispDrift(foe, playerCenterX, playerCenterY, foeCenterX, foeCenterY);
  else wispFlee(foe, dx, playerCenterX, playerCenterY);
  foe.trail = foe.trail || [];
  if (foe.t % 3 === 0) {
    foe.trail.unshift([foe.x + 4, foe.y + 4]);
    if (foe.trail.length > WISP_TRAIL_LENGTH) foe.trail.length = WISP_TRAIL_LENGTH;
  }
  if (frame % 14 === 0)
    parts.push({
      x: foe.x + 4 + rand(-1.5, 1.5),
      y: foe.y + 2,
      vx: foe.vx * 0.2,
      vy: -0.12,
      life: 40,
      max: 40,
      col: 'rgba(170,240,255,.55)',
      g: 0,
      sz: 1,
    });
  return 0;
}
function wispDrift(foe, playerCenterX, playerCenterY, foeCenterX, foeCenterY) {
  let targetX = foe.hx + Math.sin(foe.t * 0.011 + foe.anim) * 22,
    targetY = foe.hy + Math.cos(foe.t * 0.016 + foe.anim) * 12;
  if (foe.chase > 0) {
    targetX = playerCenterX;
    targetY = playerCenterY - 4;
  }
  // smooth steering: ease toward a desired velocity instead of stepping straight at the target
  const toTargetX = targetX - foeCenterX,
    toTargetY = targetY - foeCenterY,
    distance = Math.hypot(toTargetX, toTargetY) || 1,
    topSpeed = foe.chase > 0 ? 0.5 : 0.28,
    speed = topSpeed * Math.min(1, distance / 18);
  foe.vx += ((toTargetX / distance) * speed - foe.vx) * 0.035;
  foe.vy += ((toTargetY / distance) * speed - foe.vy) * 0.035;
  foe.x += foe.vx;
  foe.y += foe.vy;
  if (state === 'play' && overlap(player, foe) && foe.fade >= 1) {
    player.dark = WISP_DARKNESS_STEPS;
    sfx.wispSteal();
    floatText(foeCenterX, foe.y - 8, t('lightStolen'), '#9fe8ff');
    foe.st = 'flee';
    foe.t = 0;
    particle(foeCenterX, foeCenterY, ['#c8fbff', '#7fe8ff'], 16, 1.8, 40, 0, 1);
  }
}
// Rises away from the player while fading, then starts drifting again far away.
function wispFlee(foe, dx, playerCenterX, playerCenterY) {
  foe.vx += (-Math.sign(dx || 1) * 1.3 - foe.vx) * 0.05;
  foe.vy += (-0.45 - foe.vy) * 0.05;
  foe.x += foe.vx;
  foe.y += foe.vy;
  foe.fade = Math.max(0, 1 - foe.t / WISP_FADE_OUT_STEPS);
  if (foe.t <= WISP_FADE_OUT_STEPS) return;
  for (let attempt = 0; attempt < 200; attempt++) {
    const x = 1 + Math.floor(Math.random() * (MAP_WIDTH - 2)),
      y = 1 + Math.floor(Math.random() * (MAP_HEIGHT - 2));
    if (
      grid[tileIndex(x, y)] === AIR &&
      Math.hypot(x * TILE_SIZE - playerCenterX, y * TILE_SIZE - playerCenterY) > WISP_RESPAWN_DISTANCE
    ) {
      foe.x = foe.hx = x * TILE_SIZE + 4;
      foe.y = foe.hy = y * TILE_SIZE + 4;
      break;
    }
  }
  foe.st = 'drift';
  foe.t = 0;
  foe.fade = 0;
  foe.vx = foe.vy = 0;
  foe.chase = 0;
  foe.trail = [];
}

function updateFrog(foe, dx, dy, dist, sees, foeCenterX) {
  const wet = inWaterAt(foeCenterX, foe.y + foe.h / 2);
  foe.vy = Math.min(foe.vy + (wet ? 0.12 : 0.28), wet ? 1.6 : 7);
  if (foe.croak > 0) foe.croak--;
  else if (Math.random() < 0.004 && dist < 12 * TILE_SIZE) {
    foe.croak = 30;
    if (dist < 9 * TILE_SIZE) sfx.croak();
  }
  if (foe.onGround || wet) {
    foe.vx *= 0.6;
    if (--foe.hop <= 0) {
      if (sees && dist < 7 * TILE_SIZE) {
        foe.face = Math.sign(dx) || foe.face;
        foe.vx = foe.face * (1.8 + Math.random() * 0.8);
        foe.vy = -(3.8 + Math.random() * 1.2);
        foe.hop = 55 + Math.random() * 45;
        if (Math.random() < 0.5) sfx.croak();
      } else {
        foe.face = Math.random() < 0.5 ? -1 : 1;
        foe.vx = foe.face * 1.1;
        foe.vy = -2.6;
        foe.hop = 90 + Math.random() * 140;
      }
    }
  }
  move(foe);
  if (foe.hitX) {
    foe.vx *= -0.5;
    foe.face *= -1;
  }
  if (foe.hitY) foe.vy = 0;
  if (state === 'play' && overlap(player, foe)) {
    if (player.vy > 1 && player.y + player.h - foe.y < 6 && !player.climb) {
      killFoe(foe, 'stomp');
      player.vy = -4.6;
      player.peak = player.y;
    } else {
      if (foe.pz) poisonHit(1, 'cFrog', foeCenterX, 360);
      else hurt(1, 'cFrog', foeCenterX);
      foe.vx = -Math.sign(dx || 1) * 2;
      foe.vy = -3;
      foe.hop = 80;
    }
  }
  return sees && dist < 6 * TILE_SIZE ? 0.25 : 0;
}
function drawFrog(foe) {
  const x = Math.round(foe.x + foe.w / 2),
    y = Math.round(foe.y + foe.h),
    air = !foe.onGround,
    hurtFlash = foe.hurt > 0 && (foe.hurt >> 1) % 2;
  const body = hurtFlash ? '#fff' : foe.pz ? '#2a7ad8' : '#4a8a3a',
    belly = foe.pz ? '#f0a020' : '#a8c870',
    dark = foe.pz ? '#1a3a7a' : '#2e5a24';
  ctx.save();
  ctx.translate(x, y);
  if (foe.face < 0) ctx.scale(-1, 1);
  if (air) {
    fillRect(-7, -3, 4, 2, dark);
    fillRect(-9, -2, 3, 1, dark);
    fillRect(3, -4, 3, 2, dark);
  } else {
    fillRect(-6, -2, 4, 2, dark);
    fillRect(2, -2, 4, 2, dark);
    fillRect(-7, -1, 2, 1, dark);
    fillRect(5, -1, 2, 1, dark);
  }
  fillRect(-5, -6, 10, 5, body);
  fillRect(-4, -7, 8, 1, body);
  fillRect(-3, -3, 7, 2, belly);
  if (foe.pz) {
    fillRect(-3, -6, 2, 1, '#101820');
    fillRect(1, -5, 2, 1, '#101820');
  }
  fillRect(0, -9, 3, 3, body);
  fillRect(3, -9, 3, 3, body);
  fillRect(1, -8, 1, 1, '#fff');
  fillRect(4, -8, 1, 1, '#fff');
  fillRect(2, -8, 1, 1, '#101010');
  fillRect(5, -8, 1, 1, '#101010');
  fillRect(4, -4, 3, 1, dark);
  if (foe.croak > 0 && foe.croak % 10 < 7) {
    ctx.fillStyle = foe.pz ? '#f0c040' : '#d8e8a0';
    ctx.beginPath();
    ctx.arc(4, -3, 2.5, 0, 7);
    ctx.fill();
  }
  ctx.restore();
}
function onExtraHurt(foe) {
  if (foe.type === 'mimic' && foe.st === 'disguise') {
    foe.st = 'awake';
    foe.hop = 10;
    sfx.chomp();
  }
  if (foe.type === 'bat') wakeBat(foe);
  if (foe.type === 'worm' && foe.st === 'lurk') foe.cd = 0;
}
const EXTRA_UPD = {
  frog: updateFrog,
  bat: updateBat,
  mimic: updateMimic,
  worm: updateWorm,
  wisp: updateWisp,
};
const EXTRA_KILL = {
  frog: foe => {
    sfx.squish();
    particle(
      foe.x + 5,
      foe.y + 4,
      foe.pz ? ['#2a7ad8', '#f0a020'] : ['#4a8a3a', '#a8c870'],
      12,
      1.8,
      30,
      0.2,
      1
    );
    addMoney(20, foe.x + 5, foe.y - 4, '#c8e8a0');
  },
  bat: foe => {
    sfx.squish();
    particle(foe.x + 4, foe.y + 3, ['#4a3a42', '#2a2026', '#a02b24'], 10, 1.8, 30, 0.2, 1);
    store.stats.bats = (store.stats.bats || 0) + 1;
    addMoney(15, foe.x + 4, foe.y - 4, '#d9c8d0');
    if (store.stats.bats >= 10) unlock('bat10');
  },
  mimic: foe => {
    sfx.chomp();
    particle(foe.x + 6, foe.y + 5, ['#a06a34', '#8a5a2c', '#f2c84b'], 18, 2.2, 40, 0.2, 1.5);
    addMoney(80, foe.x + 6, foe.y - 6, '#ffe08a');
    for (let k = 0; k < 3; k++)
      addPickup('gold', foe.x + 3, foe.y, {
        vx: rand(-1.4, 1.4),
        vy: rand(-3, -1.5),
        value: 60 + ((Math.random() * 5) | 0) * 10,
      });
    dropMat('wood', foe.x + 6, foe.y + 2, 2);
    const locked = lockedRecipes();
    if (locked.length && Math.random() < 0.4)
      addPickup('recipe', foe.x + 2, foe.y, { vy: -2, rid: pickRandom(locked).id, value: 0 });
    unlock('mimic1');
  },
  worm: foe => {
    sfx.wormRoar();
    for (const [x, y] of foe.trail.filter((_, i) => i % 4 === 0))
      particle(x, y, ['#b8706a', '#8a4a46', '#e0a090'], 6, 2, 40, 0.2, 1.5);
    addMoney(300, foe.hx, foe.hy - 8, '#ffd0c0');
    dropMat('bone', foe.hx, foe.hy, 2);
    unlock('worm1');
    shake = Math.max(shake, 8);
  },
  wisp: foe => {
    sfx.wispPop();
    particle(foe.x + 4, foe.y + 4, ['#ffffff', '#c8fbff', '#7fe8ff'], 24, 2.4, 46, 0, 1);
    addMoney(120, foe.x + 4, foe.y - 6, '#c8fbff');
    dropMat('spores', foe.x + 4, foe.y + 4, 2);
    if (player) player.dark = 0;
    flashes.push({ x: foe.x + 4, y: foe.y + 4, life: 18, max: 18, r: 4 * TILE_SIZE });
  },
};

/* ------------------------------------------------ drawing */
function drawBat(foe) {
  const x = Math.round(foe.x + foe.w / 2),
    y = Math.round(foe.y),
    body = biome === 'cold' ? '#6a6a7a' : '#3a2a32',
    wing = biome === 'cold' ? '#8a8a9a' : '#4e3a44';
  if (foe.st === 'sleep') {
    fillRect(x - 1, y, 1, 1, '#2a2026');
    fillRect(x + 1, y, 1, 1, '#2a2026');
    fillRect(x - 2, y + 1, 5, 5, wing);
    fillRect(x - 1, y + 2, 3, 4, body);
    fillRect(x, y + 6, 1, 1, body);
    if (((frame + foe.anim * 10) | 0) % 200 < 30) fillRect(x - 2, y + 3, 1, 2, wing);
    return;
  }
  const flap = Math.sin(frame * 0.55 + foe.anim),
    wingY = Math.round(flap * 3);
  ctx.fillStyle = wing;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + side, y + 3);
    ctx.lineTo(x + side * 7, y + 1 - wingY);
    ctx.lineTo(x + side * 5, y + 4 - wingY * 0.3);
    ctx.lineTo(x + side * 3, y + 5);
    ctx.fill();
  }
  fillRect(x - 2, y + 2, 4, 4, body);
  fillRect(x - 2, y + 1, 1, 1, body);
  fillRect(x + 1, y + 1, 1, 1, body);
}
function drawMimic(foe) {
  const x = Math.round(foe.x),
    y = Math.round(foe.y),
    hurtC = foe.hurt > 0 && (foe.hurt >> 1) % 2;
  if (foe.st === 'disguise') {
    const tell = ((frame + foe.anim) | 0) % 260 < 14 ? 1 : 0;
    fillRect(x, y + 1, 12, 10, '#8a5a2c');
    fillRect(x, y - tell, 12, 4, '#a06a34');
    fillRect(x + 1, y - tell, 10, 1, '#c08a4c');
    fillRect(x, y + 4, 12, 1, '#5e3c1c');
    fillRect(x + 2, y - tell, 1, 11 + tell, '#b0b4bc');
    fillRect(x + 9, y - tell, 1, 11 + tell, '#b0b4bc');
    fillRect(x + 5, y + 3 - tell, 2, 3, '#f2c84b');
    if (tell) {
      fillRect(x + 3, y + 4, 6, 1, '#2a0a0a');
      fillRect(x + 4, y + 4, 1, 1, '#efe8dc');
      fillRect(x + 7, y + 4, 1, 1, '#efe8dc');
    }
    return;
  }
  const open = foe.onGround ? 0.35 + Math.abs(Math.sin(frame * 0.25)) * 0.35 : 0.9;
  fillRect(x, y + 4, 12, 7, hurtC ? '#fff' : '#8a5a2c');
  fillRect(x + 1, y + 4, 10, 3, '#5a0e14');
  fillRect(x + 2, y + 7, 1, 4, '#b0b4bc');
  fillRect(x + 9, y + 7, 1, 4, '#b0b4bc');
  for (let i = 0; i < 5; i++) fillRect(x + 1 + i * 2, y + 4, 1, 2, '#efe8dc');
  fillRect(x + 4, y + 6, 4, 1, '#e07a8a');
  ctx.save();
  ctx.translate(x + (foe.face > 0 ? 0 : 12), y + 4);
  ctx.scale(foe.face > 0 ? 1 : -1, 1);
  ctx.rotate(-open);
  fillRect(0, -4, 12, 4, hurtC ? '#fff' : '#a06a34');
  fillRect(1, -4, 10, 1, '#c08a4c');
  for (let i = 0; i < 5; i++) fillRect(1 + i * 2, 0, 1, 2, '#efe8dc');
  fillRect(8, -3, 2, 1, '#ff5a3a');
  ctx.restore();
}
function drawWorm(foe) {
  const segments = 11;
  for (let k = segments - 1; k >= 0; k--) {
    const point = foe.trail[Math.min(k * 4, foe.trail.length - 1)];
    if (!point) continue;
    const [segmentX, segmentY] = point;
    if (cellSolid(segmentX, segmentY)) continue;
    const radius = 6.5 - k * 0.38,
      color = foe.hurt > 0 ? '#fff' : k % 2 ? '#b8706a' : '#a8605c';
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(segmentX, segmentY, radius, 0, 7);
    ctx.fill();
    ctx.strokeStyle = '#5a2a2a';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,220,210,.35)';
    ctx.fillRect(segmentX - radius * 0.5, segmentY - radius * 0.7, radius * 0.8, 1);
    if (k === 0) {
      const angle = Math.atan2(foe.vy, foe.vx);
      ctx.save();
      ctx.translate(segmentX, segmentY);
      ctx.rotate(angle);
      ctx.fillStyle = '#3a0a10';
      ctx.beginPath();
      ctx.arc(3, 0, 4.2, 0, 7);
      ctx.fill();
      ctx.fillStyle = '#efe8dc';
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2;
        ctx.fillRect(3 + Math.cos(angle) * 3.6 - 0.5, Math.sin(angle) * 3.6 - 0.5, 1, 1);
      }
      ctx.restore();
    }
  }
}
function drawWisp(foe) {
  const alpha = foe.fade,
    bob = Math.sin(frame * 0.035 + foe.anim) * 1.2,
    x = foe.x + 4,
    y = foe.y + 4 + bob,
    pulse = 0.9 + Math.sin(frame * 0.05 + foe.anim) * 0.1;
  // a soft trail of fading light
  (foe.trail || []).forEach((point, i) => {
    const fade = 1 - i / 7;
    ctx.fillStyle = `rgba(140,225,255,${(0.16 * fade * alpha).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(point[0], point[1] + bob, 2.6 * fade + 0.6, 0, 7);
    ctx.fill();
  });
  // halo
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, 11 * pulse);
  gradient.addColorStop(0, `rgba(190,245,255,${0.45 * alpha})`);
  gradient.addColorStop(0.45, `rgba(110,210,255,${0.16 * alpha})`);
  gradient.addColorStop(1, 'rgba(80,180,255,0)');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, 11 * pulse, 0, 7);
  ctx.fill();
  // flame-like body: a teardrop that leans against its motion
  const lean = clamp(-foe.vx * 2.5, -2.5, 2.5);
  ctx.fillStyle = `rgba(200,248,255,${0.9 * alpha})`;
  ctx.beginPath();
  ctx.moveTo(x + lean, y - 7);
  ctx.quadraticCurveTo(x + 4.2, y - 1, x, y + 3.8);
  ctx.quadraticCurveTo(x - 4.2, y - 1, x + lean, y - 7);
  ctx.fill();
  const core = ctx.createRadialGradient(x, y, 0, x, y, 3);
  core.addColorStop(0, `rgba(255,255,255,${alpha})`);
  core.addColorStop(1, `rgba(150,230,255,${0.6 * alpha})`);
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(x, y, 2.8, 0, 7);
  ctx.fill();
  // eyes that watch you when you are near
  if (player && Math.hypot(player.x - foe.x, player.y - foe.y) < 4 * TILE_SIZE && foe.st === 'drift') {
    const lookX = clamp((player.x - foe.x) / 40, -0.8, 0.8),
      blink = ((frame + foe.anim * 7) | 0) % 200 < 6;
    ctx.fillStyle = `rgba(20,50,80,${0.85 * alpha})`;
    if (blink) {
      ctx.fillRect(x - 2.2 + lookX, y, 1.6, 0.6);
      ctx.fillRect(x + 0.8 + lookX, y, 1.6, 0.6);
    } else {
      ctx.fillRect(x - 2 + lookX, y - 0.8, 1.2, 1.6);
      ctx.fillRect(x + 1 + lookX, y - 0.8, 1.2, 1.6);
    }
  }
}
const EXTRA_DRAW = { frog: drawFrog, bat: drawBat, mimic: drawMimic, worm: drawWorm, wisp: drawWisp };
function extraLight(hole, glows) {
  for (const foe of foes) {
    if (foe.dead) continue;
    if (foe.type === 'wisp') {
      hole(foe.x + 4, foe.y + 4, 2.6 * TILE_SIZE * foe.fade, 0.8);
      glows.push([foe.x + 4, foe.y + 4, 2 * TILE_SIZE, `rgba(120,220,255,${0.25 * foe.fade})`]);
    }
  }
}
function extraEyes(foe) {
  if (foe.type === 'bat' && foe.st !== 'sleep') {
    const x = Math.round(foe.x + foe.w / 2),
      y = Math.round(foe.y) + 3;
    ctx.fillStyle = 'rgba(255,60,50,.9)';
    ctx.fillRect(x - 1, y, 1, 1);
    ctx.fillRect(x + 1, y, 1, 1);
  } else if (foe.type === 'mimic' && foe.st === 'awake') {
    ctx.fillStyle = 'rgba(255,90,58,.9)';
    ctx.fillRect(foe.x + (foe.face > 0 ? 8 : 3), foe.y + 1, 1, 1);
  }
}
