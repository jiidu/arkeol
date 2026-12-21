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
// A fleeing bat pushes away from the player and upward each step, for this many steps.
const BAT_FLEE_PUSH = 0.06;
const BAT_FLEE_LIFT = 0.05;
const BAT_FLEE_STEPS = 110;
// Bouncing off a wall reverses the bat's speed and keeps this share of it.
const BAT_BOUNCE_KEEP = 0.6;
const BAT_THREAT = 0.3;
// The circling point swings this far around a spot a little above the player.
const BAT_CIRCLE_WIDTH = 26;
const BAT_CIRCLE_HEIGHT = 12;
const BAT_CIRCLE_ABOVE = 8;
// Every 150 steps the bat hovers (slowing down) for the last 50.
const BAT_SWOOP_CYCLE = 150;
const BAT_SWOOP_STEPS = 100;
const BAT_HOVER_SLOWDOWN = 0.86;
// Steering toward the circling point, plus a little flutter.
const BAT_STEER = 0.0035;
const BAT_FLUTTER = 0.06;
const BAT_HOME_PULL = 0.08;
// Close enough to the roost to land; sees the player again within this range.
const BAT_ROOST_REACH = 3;
const BAT_REWAKE_RANGE = 5 * TILE_SIZE;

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
    foe.vx += -Math.sign(dx) * BAT_FLEE_PUSH;
    foe.vy -= BAT_FLEE_LIFT;
    if (foe.t > BAT_FLEE_STEPS) {
      foe.st = 'fly';
      foe.t = 0;
    }
  } else if (batFlyHome(foe, sees, dist, foeCenterX, foeCenterY)) return 0;
  limitBatSpeed(foe);
  if (shop) keepBatOutOfShop(foe);
  move(foe);
  if (foe.hitX) foe.vx *= -BAT_BOUNCE_KEEP;
  if (foe.hitY) foe.vy *= -BAT_BOUNCE_KEEP;
  if (Math.abs(foe.vx) > 0.1) foe.face = Math.sign(foe.vx);
  if (foe.st === 'fly' && state === 'play' && overlap(player, foe)) {
    hurt(1, 'cBat', foeCenterX);
    foe.st = 'flee';
    foe.t = 0;
  }
  return foe.st === 'fly' ? BAT_THREAT : 0;
}
// Swoops around a point above the player, pausing now and then; goes home after losing the player.
function batCirclePlayer(foe, playerCenterX, playerCenterY, sees, foeCenterX, foeCenterY) {
  const targetX = playerCenterX + Math.sin(foe.t * 0.045 + foe.anim) * BAT_CIRCLE_WIDTH,
    targetY = playerCenterY - BAT_CIRCLE_ABOVE + Math.cos(foe.t * 0.07 + foe.anim) * BAT_CIRCLE_HEIGHT;
  if (foe.t % BAT_SWOOP_CYCLE > BAT_SWOOP_STEPS) {
    foe.vx *= BAT_HOVER_SLOWDOWN;
    foe.vy *= BAT_HOVER_SLOWDOWN;
  } else {
    foe.vx += (targetX - foeCenterX) * BAT_STEER + (Math.random() - 0.5) * BAT_FLUTTER;
    foe.vy += (targetY - foeCenterY) * BAT_STEER + (Math.random() - 0.5) * BAT_FLUTTER;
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
  foe.vx += (toHomeX / (distance || 1)) * BAT_HOME_PULL;
  foe.vy += (toHomeY / (distance || 1)) * BAT_HOME_PULL;
  if (distance < BAT_ROOST_REACH) {
    foe.x = foe.hx;
    foe.y = foe.hy;
    foe.st = 'sleep';
    foe.lost = 0;
    return true;
  }
  if (sees && dist < BAT_REWAKE_RANGE) foe.st = 'fly';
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
// A mimic sits still as a chest until the player comes close or touches it, then hops after them,
// and settles down as a chest again once it has lost them for a while.
const MIMIC_GRAVITY = 0.3;
const MIMIC_MAX_FALL_SPEED = 7;
const MIMIC_WAKE_RANGE = 1.7 * TILE_SIZE;
const MIMIC_WAKE_HOP_SPEED = 3.2;
const MIMIC_FIRST_HOP_DELAY = 30;
const MIMIC_WAKE_SHAKE = 4;
// On the ground it keeps this share of its speed each step.
const MIMIC_GROUND_SLOWDOWN = 0.75;
const MIMIC_HOP_SPEED = 2.2;
const MIMIC_HOP_UP_SPEED = 3.6;
// Steps between hops: the first value plus up to the second.
const MIMIC_HOP_DELAY = 36;
const MIMIC_HOP_DELAY_SPREAD = 16;
const MIMIC_WALL_BOUNCE_KEEP = 0.4;
// Out of sight and this far away for this many steps, it turns back into a chest.
const MIMIC_LOSE_RANGE = 10 * TILE_SIZE;
const MIMIC_LOSE_STEPS = 420;
const MIMIC_STOMP_DEPTH = 7;
const MIMIC_THREAT = 0.6;
function updateMimic(foe, dx, dy, dist, sees, foeCenterX) {
  applyGravity(foe, MIMIC_GRAVITY, MIMIC_MAX_FALL_SPEED);
  if (foe.st === 'disguise') {
    foe.vx = 0;
    move(foe);
    if (foe.hitY) foe.vy = 0;
    if ((sees && dist < MIMIC_WAKE_RANGE) || (state === 'play' && overlap(player, foe))) {
      foe.st = 'awake';
      foe.vy = -MIMIC_WAKE_HOP_SPEED;
      foe.hop = MIMIC_FIRST_HOP_DELAY;
      sfx.chomp();
      floatText(foeCenterX, foe.y - 6, '!', '#ff8a6a');
      shake = Math.max(shake, MIMIC_WAKE_SHAKE);
    }
    return 0;
  }
  foe.face = Math.sign(dx) || foe.face;
  if (foe.onGround) {
    foe.vx *= MIMIC_GROUND_SLOWDOWN;
    if (--foe.hop <= 0) {
      foe.vx = foe.face * MIMIC_HOP_SPEED;
      foe.vy = -MIMIC_HOP_UP_SPEED;
      foe.hop = MIMIC_HOP_DELAY + Math.random() * MIMIC_HOP_DELAY_SPREAD;
      sfx.chomp();
    }
  }
  move(foe);
  if (foe.hitX) foe.vx *= -MIMIC_WALL_BOUNCE_KEEP;
  if (foe.hitY) foe.vy = 0;
  if (!sees && dist > MIMIC_LOSE_RANGE) {
    if (++foe.lost > MIMIC_LOSE_STEPS) {
      foe.st = 'disguise';
      foe.lost = 0;
    }
  } else foe.lost = 0;
  if (state === 'play' && overlap(player, foe)) {
    if (!stompEnemy(foe, MIMIC_STOMP_DEPTH, 1, STOMP_BOUNCE)) hurt(1, 'cMimic', foeCenterX);
  }
  return MIMIC_THREAT;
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
// The head sits at the centre of the worm's 12 px hit box.
const WORM_HEAD_OFFSET = 6;
// Threat: a little while it lurks close by, a lot while it rumbles or lunges.
const WORM_LURK_THREAT_RANGE = 8 * TILE_SIZE;
const WORM_LURK_THREAT = 0.25;
const WORM_ATTACK_THREAT = 0.9;
// It starts to rumble when right under the player: this close sideways and at most this deep.
const WORM_STRIKE_RANGE_X = 2.6 * TILE_SIZE;
const WORM_STRIKE_DEPTH = 7 * TILE_SIZE;
// When the straight way leaves the rock, it tries a turn this many radians to one side.
const WORM_TUNNEL_TURN = 1.4;
const WORM_RUMBLE_SHAKE = 2.2;
const WORM_DUST_INTERVAL = 6;
const WORM_DUST_SPREAD = 10;
// The lunge aims a little above the player's centre.
const WORM_LUNGE_AIM_ABOVE = 10;
const WORM_LUNGE_SHAKE = 6;
// A lunge ends when the head is back in rock after this many steps, or after the longest time.
const WORM_LUNGE_MIN_STEPS = 22;
const WORM_LUNGE_MAX_STEPS = 110;
// Steps before the next attack: after leaving the map, and after a normal lunge (plus up to the spread).
const WORM_REST_AFTER_EDGE = 240;
const WORM_REST = 260;
const WORM_REST_SPREAD = 160;
// Every fourth trail point is a body segment that can bite; it reaches this far past the player.
const WORM_SEGMENT_STEP = 4;
const WORM_BITE_REACH = 3;

function updateWorm(foe, dx, dy, dist, sees, foeCenterX, foeCenterY) {
  const playerCenterX = foeCenterX + dx,
    playerCenterY = foeCenterY + dy;
  foe.anim++;
  if (foe.st === 'lurk') wormLurk(foe, dx, dy, dist, playerCenterX, playerCenterY);
  else if (foe.st === 'rumble') wormRumble(foe, playerCenterX, playerCenterY);
  else wormLunge(foe);
  foe.trail.unshift([foe.hx, foe.hy]);
  if (foe.trail.length > WORM_TRAIL_LENGTH) foe.trail.length = WORM_TRAIL_LENGTH;
  foe.x = foe.hx - WORM_HEAD_OFFSET;
  foe.y = foe.hy - WORM_HEAD_OFFSET;
  foe.face = foe.vx >= 0 ? 1 : -1;
  if (foe.st === 'lunge' && state === 'play') wormBitesPlayer(foe);
  if (foe.st !== 'lurk') return WORM_ATTACK_THREAT;
  return dist < WORM_LURK_THREAT_RANGE ? WORM_LURK_THREAT : 0;
}
function wormLurk(foe, dx, dy, dist, playerCenterX, playerCenterY) {
  foe.cd--;
  if (dist < WORM_HUNT_RANGE && (dx || dy)) tunnelTowards(foe, playerCenterX, playerCenterY + WORM_AIM_BELOW);
  if (
    foe.cd <= 0 &&
    Math.abs(foe.hx - playerCenterX) < WORM_STRIKE_RANGE_X &&
    foe.hy > playerCenterY &&
    foe.hy - playerCenterY < WORM_STRIKE_DEPTH &&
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
  const turned = angle + (Math.random() < 0.5 ? WORM_TUNNEL_TURN : -WORM_TUNNEL_TURN),
    turnedX = foe.hx + Math.cos(turned) * WORM_TUNNEL_SPEED,
    turnedY = foe.hy + Math.sin(turned) * WORM_TUNNEL_SPEED;
  if (cellSolid(turnedX, turnedY)) {
    foe.hx = turnedX;
    foe.hy = turnedY;
  }
}
// The ground shakes and dust rises from the surface above; then the worm lunges at the player.
function wormRumble(foe, playerCenterX, playerCenterY) {
  shake = Math.max(shake, WORM_RUMBLE_SHAKE);
  if (foe.t % WORM_DUST_INTERVAL === 0) {
    const tx = Math.floor(foe.hx / TILE_SIZE);
    let ty = Math.floor(foe.hy / TILE_SIZE);
    while (ty > 0 && isSolid(tx, ty)) ty--;
    particle(
      foe.hx + rand(-WORM_DUST_SPREAD, WORM_DUST_SPREAD),
      (ty + 1) * TILE_SIZE,
      ['#8a7a66', '#6b5a4c'],
      3,
      1,
      22,
      0.15,
      1
    );
  }
  if (--foe.t <= 0) {
    const angle = Math.atan2(playerCenterY - WORM_LUNGE_AIM_ABOVE - foe.hy, playerCenterX - foe.hx);
    foe.vx = Math.cos(angle) * WORM_LUNGE_SPEED;
    foe.vy = Math.sin(angle) * WORM_LUNGE_SPEED;
    foe.st = 'lunge';
    foe.t = 0;
    sfx.wormRoar();
    shake = Math.max(shake, WORM_LUNGE_SHAKE);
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
    foe.cd = WORM_REST_AFTER_EDGE;
  } else if ((foe.t > WORM_LUNGE_MIN_STEPS && cellSolid(foe.hx, foe.hy)) || foe.t > WORM_LUNGE_MAX_STEPS) {
    foe.st = 'lurk';
    foe.cd = WORM_REST + Math.random() * WORM_REST_SPREAD;
  }
}
// Any part of the body (every fourth trail point) touching the player bites once.
function wormBitesPlayer(foe) {
  for (let k = 0; k < foe.trail.length; k += WORM_SEGMENT_STEP) {
    const [segmentX, segmentY] = foe.trail[k];
    if (
      segmentX > player.x - WORM_BITE_REACH &&
      segmentX < player.x + player.w + WORM_BITE_REACH &&
      segmentY > player.y - WORM_BITE_REACH &&
      segmentY < player.y + player.h + WORM_BITE_REACH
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
const WISP_FADE_IN_SPEED = 0.02;
// A trail point every 3 steps, and a rising spark every 14 frames.
const WISP_TRAIL_INTERVAL = 3;
const WISP_SPARK_INTERVAL = 14;
// Drifting: the wisp swings this far around its home spot.
const WISP_DRIFT_WIDTH = 22;
const WISP_DRIFT_HEIGHT = 12;
// Following the player it aims a little above their centre.
const WISP_FOLLOW_ABOVE = 4;
const WISP_CHASE_SPEED = 0.5;
const WISP_DRIFT_SPEED = 0.28;
// It slows down within this distance of its target, and steers this share of the way each step.
const WISP_SLOW_DOWN_WITHIN = 18;
const WISP_STEER = 0.035;
// Fleeing: away from the player and upward, steering this share of the way each step.
const WISP_FLEE_SPEED = 1.3;
const WISP_FLEE_RISE_SPEED = 0.45;
const WISP_FLEE_STEER = 0.05;
const WISP_RESPAWN_ATTEMPTS = 200;

function updateWisp(foe, dx, dy, dist, sees, foeCenterX, foeCenterY) {
  foe.t++;
  const playerCenterX = foeCenterX + dx,
    playerCenterY = foeCenterY + dy;
  foe.vx = foe.vx || 0;
  foe.vy = foe.vy || 0;
  if (foe.fade < 1) foe.fade = Math.min(1, foe.fade + WISP_FADE_IN_SPEED);
  if (sees && dist < WISP_NOTICE_RANGE && !player.dead) foe.chase = WISP_CHASE_STEPS;
  else if (foe.chase > 0) foe.chase--;
  if (foe.st === 'drift') wispDrift(foe, playerCenterX, playerCenterY, foeCenterX, foeCenterY);
  else wispFlee(foe, dx, playerCenterX, playerCenterY);
  foe.trail = foe.trail || [];
  if (foe.t % WISP_TRAIL_INTERVAL === 0) {
    foe.trail.unshift([foe.x + 4, foe.y + 4]);
    if (foe.trail.length > WISP_TRAIL_LENGTH) foe.trail.length = WISP_TRAIL_LENGTH;
  }
  if (frame % WISP_SPARK_INTERVAL === 0)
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
  let targetX = foe.hx + Math.sin(foe.t * 0.011 + foe.anim) * WISP_DRIFT_WIDTH,
    targetY = foe.hy + Math.cos(foe.t * 0.016 + foe.anim) * WISP_DRIFT_HEIGHT;
  if (foe.chase > 0) {
    targetX = playerCenterX;
    targetY = playerCenterY - WISP_FOLLOW_ABOVE;
  }
  // smooth steering: ease toward a desired velocity instead of stepping straight at the target
  const toTargetX = targetX - foeCenterX,
    toTargetY = targetY - foeCenterY,
    distance = Math.hypot(toTargetX, toTargetY) || 1,
    topSpeed = foe.chase > 0 ? WISP_CHASE_SPEED : WISP_DRIFT_SPEED,
    speed = topSpeed * Math.min(1, distance / WISP_SLOW_DOWN_WITHIN);
  foe.vx += ((toTargetX / distance) * speed - foe.vx) * WISP_STEER;
  foe.vy += ((toTargetY / distance) * speed - foe.vy) * WISP_STEER;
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
  foe.vx += (-Math.sign(dx || 1) * WISP_FLEE_SPEED - foe.vx) * WISP_FLEE_STEER;
  foe.vy += (-WISP_FLEE_RISE_SPEED - foe.vy) * WISP_FLEE_STEER;
  foe.x += foe.vx;
  foe.y += foe.vy;
  foe.fade = Math.max(0, 1 - foe.t / WISP_FADE_OUT_STEPS);
  if (foe.t <= WISP_FADE_OUT_STEPS) return;
  for (let attempt = 0; attempt < WISP_RESPAWN_ATTEMPTS; attempt++) {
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

// Frogs hop about, croak now and then, and leap at a player they see; poison frogs are blue.
const FROG_GRAVITY = 0.28;
const FROG_MAX_FALL_SPEED = 7;
const FROG_WATER_GRAVITY = 0.12;
const FROG_WATER_MAX_FALL_SPEED = 1.6;
// Chance per step to croak, heard within the second range; the croak face lasts this many steps.
const FROG_CROAK_CHANCE = 0.004;
const FROG_CROAK_RANGE = 12 * TILE_SIZE;
const FROG_CROAK_HEARD = 9 * TILE_SIZE;
const FROG_CROAK_STEPS = 30;
const FROG_GROUND_SLOWDOWN = 0.6;
const FROG_LEAP_RANGE = 7 * TILE_SIZE;
// A leap at the player: speeds from the first value up to first plus spread; then a pause.
const FROG_LEAP_SPEED = 1.8;
const FROG_LEAP_SPEED_SPREAD = 0.8;
const FROG_LEAP_UP_SPEED = 3.8;
const FROG_LEAP_UP_SPREAD = 1.2;
const FROG_LEAP_PAUSE = 55;
const FROG_LEAP_PAUSE_SPREAD = 45;
// An idle hop in a random direction, then a longer pause.
const FROG_HOP_SPEED = 1.1;
const FROG_HOP_UP_SPEED = 2.6;
const FROG_HOP_PAUSE = 90;
const FROG_HOP_PAUSE_SPREAD = 140;
const FROG_WALL_BOUNCE_KEEP = 0.5;
const FROG_STOMP_DEPTH = 6;
const FROG_POISON_STEPS = 360;
// After touching the player the frog jumps back and waits before the next hop.
const FROG_RECOIL_SPEED = 2;
const FROG_RECOIL_UP_SPEED = 3;
const FROG_RECOIL_PAUSE = 80;
const FROG_THREAT_RANGE = 6 * TILE_SIZE;
const FROG_THREAT = 0.25;
function updateFrog(foe, dx, dy, dist, sees, foeCenterX) {
  const wet = inWaterAt(foeCenterX, foe.y + foe.h / 2);
  applyGravity(
    foe,
    wet ? FROG_WATER_GRAVITY : FROG_GRAVITY,
    wet ? FROG_WATER_MAX_FALL_SPEED : FROG_MAX_FALL_SPEED
  );
  if (foe.croak > 0) foe.croak--;
  else if (Math.random() < FROG_CROAK_CHANCE && dist < FROG_CROAK_RANGE) {
    foe.croak = FROG_CROAK_STEPS;
    if (dist < FROG_CROAK_HEARD) sfx.croak();
  }
  if (foe.onGround || wet) {
    foe.vx *= FROG_GROUND_SLOWDOWN;
    if (--foe.hop <= 0) {
      if (sees && dist < FROG_LEAP_RANGE) {
        foe.face = Math.sign(dx) || foe.face;
        foe.vx = foe.face * (FROG_LEAP_SPEED + Math.random() * FROG_LEAP_SPEED_SPREAD);
        foe.vy = -(FROG_LEAP_UP_SPEED + Math.random() * FROG_LEAP_UP_SPREAD);
        foe.hop = FROG_LEAP_PAUSE + Math.random() * FROG_LEAP_PAUSE_SPREAD;
        if (Math.random() < 0.5) sfx.croak();
      } else {
        foe.face = Math.random() < 0.5 ? -1 : 1;
        foe.vx = foe.face * FROG_HOP_SPEED;
        foe.vy = -FROG_HOP_UP_SPEED;
        foe.hop = FROG_HOP_PAUSE + Math.random() * FROG_HOP_PAUSE_SPREAD;
      }
    }
  }
  move(foe);
  if (foe.hitX) {
    foe.vx *= -FROG_WALL_BOUNCE_KEEP;
    foe.face *= -1;
  }
  if (foe.hitY) foe.vy = 0;
  if (state === 'play' && overlap(player, foe)) {
    if (isStomping(foe, FROG_STOMP_DEPTH)) {
      killFoe(foe, 'stomp');
      bounceOffEnemy(STOMP_BOUNCE);
    } else {
      if (foe.pz) poisonHit(1, 'cFrog', foeCenterX, FROG_POISON_STEPS);
      else hurt(1, 'cFrog', foeCenterX);
      foe.vx = -Math.sign(dx || 1) * FROG_RECOIL_SPEED;
      foe.vy = -FROG_RECOIL_UP_SPEED;
      foe.hop = FROG_RECOIL_PAUSE;
    }
  }
  return sees && dist < FROG_THREAT_RANGE ? FROG_THREAT : 0;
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
