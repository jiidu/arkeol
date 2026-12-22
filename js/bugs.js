/*
  Arkeol v0.3.5 · Copyright (C) 2026 JP Hakoluoto
  Free software under the GNU GPL v3 or later, with an attribution term (see LICENSE and NOTICE).
  bugs.js – ant columns and scorpions
*/
'use strict';
Object.assign(sfx, {
  antClick: () => {
    for (let i = 0; i < 3; i++)
      setTimeout(() => tone(2400 + Math.random() * 600, 0.015, 'square', 0.008), i * 35);
  },
  scorpRattle: () => {
    for (let i = 0; i < 5; i++) setTimeout(() => noise(0.025, 0.05, 3200, 'bandpass'), i * 45);
  },
  sting: () => {
    tone(900, 0.08, 'sawtooth', 0.03, -500);
    noise(0.05, 0.06, 2600, 'highpass');
  },
});

function mkAnt(x, y, fire) {
  return newFoe('ant', x, y, 7, 4, {
    st: 'walk',
    hp: 1,
    face: Math.random() < 0.5 ? -1 : 1,
    bite: 0,
    t: Math.random() * 99,
    anim: Math.random() * 99,
    fire,
  });
}
function mkScorpion(x, y) {
  return newFoe('scorpion', x, y, 14, 8, {
    st: 'walk',
    hp: 3,
    face: Math.random() < 0.5 ? -1 : 1,
    t: 0,
    cd: 0,
    anim: Math.random() * 99,
  });
}

function spawnBugs(layer, gen) {
  const { randomInt, random, isAirOverFloor, farFromStart, shaftBottom } = gen;
  if (inVoid || layer < 2) return;
  // ants march in little columns along the floor
  const nCol = biome === 'cold' ? 0 : biome === 'hot' ? 2 : 1 + (layer >= 5 && random() < 0.5 ? 1 : 0);
  placeAtRandomTiles(
    gen,
    { count: nCol, attempts: 1500, columns: [4, MAP_WIDTH - 6], rows: [shaftBottom + 2, MAP_HEIGHT - 3] },
    (x, y) => {
      if (
        !isAirOverFloor(x, y) ||
        !isAirOverFloor(x + 1, y) ||
        !isAirOverFloor(x + 2, y) ||
        !farFromStart(x, y, 11) ||
        isWater(x, y)
      )
        return false;
      const antCount = 3 + randomInt(0, 2 + Math.min(2, layer >> 2)),
        fire = biome === 'hot' || (layer >= 7 && random() < 0.4);
      for (let k = 0; k < antCount; k++)
        foes.push(mkAnt(x * TILE_SIZE + 2 + k * 6, (y + 1) * TILE_SIZE - 4.001, fire));
      return true;
    }
  );
  // scorpions like it hot and dry
  if (layer >= 3 && biome !== 'cold' && biome !== 'moss') {
    const scorpionCount =
      (biome === 'hot' || biome === 'desert' ? 2 : random() < 0.6 ? 1 : 0) +
      (layer >= 8 && random() < 0.4 ? 1 : 0);
    placeAtRandomTiles(
      gen,
      {
        count: scorpionCount,
        attempts: 1500,
        columns: [3, MAP_WIDTH - 4],
        rows: [shaftBottom + 3, MAP_HEIGHT - 3],
      },
      (x, y) => {
        if (!isAirOverFloor(x, y) || !isAirOverFloor(x + 1, y) || !farFromStart(x, y, 12) || isWater(x, y))
          return false;
        foes.push(mkScorpion(x * TILE_SIZE + 1, (y + 1) * TILE_SIZE - 8.001));
        return true;
      }
    );
  }
}

// Both kinds of bug fall the same way.
const BUG_GRAVITY = 0.3;
const BUG_MAX_FALL_SPEED = 6;

/* ants: wander, then swarm toward you and nip; easy to squash */
const ANT_CHASE_RANGE = 6 * TILE_SIZE;
// Steps an ant keeps chasing after it last saw the player.
const ANT_MEMORY = 120;
// The player must be this many pixels to one side before an ant turns to face them.
const ANT_TURN_DEAD_ZONE = 3;
const ANT_CHASE_SPEED = 1.15;
// After a bite the ant backs off at this speed until it can bite again.
const ANT_BACK_OFF_SPEED = 0.6;
const ANT_WANDER_SPEED = 0.45;
// Chance per step that a wandering ant turns round.
const ANT_TURN_CHANCE = 0.008;
// How far past its centre an ant looks for the edge of a ledge.
const ANT_LEDGE_LOOK_AHEAD = 5;
const ANT_HOP_SPEED = 3.2;
const ANT_CLICK_INTERVAL = 40;
const ANT_CLICK_RANGE = 5 * TILE_SIZE;
const ANT_BITE_COOLDOWN = 70;
const FIRE_ANT_POISON_STEPS = 200;
// A stomp needs the player falling at least this fast, with their feet at most this deep in the ant.
const ANT_STOMP_MIN_FALL_SPEED = 0.8;
const ANT_STOMP_DEPTH = 6;
const ANT_STOMP_BOUNCE = 3.6;
const ANT_THREAT = 0.15;
function updateAnt(foe, dx, dy, dist, sees, foeCenterX) {
  foe.t++;
  applyGravity(foe, BUG_GRAVITY, BUG_MAX_FALL_SPEED);
  if (foe.bite > 0) foe.bite--;
  const chase = isHuntingPlayer(foe, sees, dist, dx, dy, ANT_CHASE_RANGE, ANT_MEMORY);
  if (foe.onGround) {
    if (chase && foe.bite <= 0) {
      if (Math.abs(dx) > ANT_TURN_DEAD_ZONE) foe.face = Math.sign(dx);
      foe.vx = foe.face * ANT_CHASE_SPEED;
    } else if (foe.bite > 0) {
      foe.vx = -foe.face * ANT_BACK_OFF_SPEED;
    } else {
      if (Math.random() < ANT_TURN_CHANCE) foe.face *= -1;
      foe.vx = foe.face * ANT_WANDER_SPEED;
    }
    // turn round at ledges unless chasing
    const aheadX = Math.floor((foeCenterX + foe.face * ANT_LEDGE_LOOK_AHEAD) / TILE_SIZE),
      aheadY = Math.floor((foe.y + foe.h + 2) / TILE_SIZE);
    if (!chase && !isSolid(aheadX, aheadY)) foe.face *= -1;
  }
  move(foe);
  if (foe.hitX) {
    if (foe.onGround && chase) foe.vy = -ANT_HOP_SPEED;
    else foe.face *= -1;
  }
  if (foe.hitY) foe.vy = 0;
  if (chase && foe.t % ANT_CLICK_INTERVAL === 0 && dist < ANT_CLICK_RANGE) sfx.antClick();
  if (state === 'play' && overlap(player, foe)) {
    if (
      player.vy > ANT_STOMP_MIN_FALL_SPEED &&
      player.y + player.h - foe.y < ANT_STOMP_DEPTH &&
      !player.climb
    ) {
      killFoe(foe, 'stomp');
      bounceOffEnemy(ANT_STOMP_BOUNCE);
    } else if (foe.bite <= 0) {
      if (foe.fire) poisonHit(1, 'cAnt', foeCenterX, FIRE_ANT_POISON_STEPS);
      else hurt(1, 'cAnt', foeCenterX);
      foe.bite = ANT_BITE_COOLDOWN;
    }
  }
  return chase ? ANT_THREAT : 0;
}

/* scorpions: creep closer, raise the tail (that is your warning), then sting */
const SCORPION_SIGHT_RANGE = 7 * TILE_SIZE;
// The scorpion starts its sting when the player is within this distance sideways and up or down.
const SCORPION_STING_RANGE_X = 1.9 * TILE_SIZE;
const SCORPION_STING_RANGE_Y = 14;
const SCORPION_TURN_DEAD_ZONE = 4;
const SCORPION_CREEP_SPEED = 0.7;
const SCORPION_WANDER_SPEED = 0.3;
const SCORPION_TURN_CHANCE = 0.006;
const SCORPION_LEDGE_LOOK_AHEAD = 9;
// While the tail is raised the scorpion keeps this share of its speed each step.
const SCORPION_RAISE_SLOWDOWN = 0.6;
// Steps with the tail raised (the warning), steps the sting lasts, then steps before the next one.
const SCORPION_RAISE_STEPS = 30;
const SCORPION_STRIKE_STEPS = 14;
const SCORPION_STING_COOLDOWN = 80;
const SCORPION_POISON_STEPS = 360;
const SCORPION_HOP_SPEED = 3;
const SCORPION_STOMP_DEPTH = 6;
const SCORPION_STOMP_BOUNCE = 4.4;
const SCORPION_THREAT = 0.45;
// The tail reaches 16 px past the front claws and 12 px above the back.
function scorpionStingBox(foe) {
  return { x: foe.face > 0 ? foe.x + foe.w - 2 : foe.x - 16, y: foe.y - 12, w: 18, h: 22 };
}
function updateScorpion(foe, dx, dy, dist, sees, foeCenterX, foeCenterY) {
  foe.t++;
  applyGravity(foe, BUG_GRAVITY, BUG_MAX_FALL_SPEED);
  if (foe.cd > 0) foe.cd--;
  const near = Math.abs(dx) < SCORPION_STING_RANGE_X && Math.abs(dy) < SCORPION_STING_RANGE_Y;
  if (foe.st === 'walk') {
    if (sees && dist < SCORPION_SIGHT_RANGE) {
      if (Math.abs(dx) > SCORPION_TURN_DEAD_ZONE) foe.face = Math.sign(dx);
      foe.vx = foe.face * SCORPION_CREEP_SPEED;
      if (near && foe.cd <= 0 && foe.onGround) {
        foe.st = 'raise';
        foe.t = 0;
        foe.vx = 0;
        sfx.scorpRattle();
      }
    } else {
      if (foe.onGround) {
        if (Math.random() < SCORPION_TURN_CHANCE) foe.face *= -1;
        foe.vx = foe.face * SCORPION_WANDER_SPEED;
        const aheadX = Math.floor((foeCenterX + foe.face * SCORPION_LEDGE_LOOK_AHEAD) / TILE_SIZE),
          aheadY = Math.floor((foe.y + foe.h + 2) / TILE_SIZE);
        if (!isSolid(aheadX, aheadY)) foe.face *= -1;
      }
    }
  } else if (foe.st === 'raise') {
    foe.vx *= SCORPION_RAISE_SLOWDOWN;
    if (foe.t > SCORPION_RAISE_STEPS) {
      foe.st = 'strike';
      foe.t = 0;
      sfx.sting();
      if (state === 'play' && overlap(player, scorpionStingBox(foe)))
        poisonHit(1, 'cSting', foeCenterX, SCORPION_POISON_STEPS);
    }
  } else {
    if (foe.t > SCORPION_STRIKE_STEPS) {
      foe.st = 'walk';
      foe.cd = SCORPION_STING_COOLDOWN;
    }
  }
  move(foe);
  if (foe.hitX) {
    if (foe.st === 'walk' && foe.onGround && sees) foe.vy = -SCORPION_HOP_SPEED;
    else foe.face *= -1;
  }
  if (foe.hitY) foe.vy = 0;
  if (state === 'play' && overlap(player, foe)) {
    if (!stompEnemy(foe, SCORPION_STOMP_DEPTH, 1, SCORPION_STOMP_BOUNCE) && foe.st !== 'strike')
      hurt(1, 'cSting', foeCenterX);
  }
  return sees && dist < SCORPION_SIGHT_RANGE ? SCORPION_THREAT : 0;
}

/* ------------------------------------------------ drawing */
function drawAnt(foe) {
  const x = Math.round(foe.x + foe.w / 2),
    y = Math.round(foe.y + foe.h),
    hurtFlash = foe.hurt > 0,
    bodyColor = hurtFlash ? '#fff' : foe.fire ? '#b0301c' : '#2a1a14',
    legColor = foe.fire ? '#d8502a' : '#4a3024',
    step = (foe.t >> 2) % 2;
  ctx.save();
  ctx.translate(x, y);
  if (foe.face < 0) ctx.scale(-1, 1);
  // legs
  for (let i = 0; i < 3; i++) {
    const legX = -2 + i * 2,
      legLift = (i + step) % 2;
    fillRect(legX - 1 + legLift, -1, 1, 1, bodyColor);
    fillRect(legX + legLift, 0, 1, 1, bodyColor);
  }
  fillRect(-4, -3, 3, 2, bodyColor);
  fillRect(-1, -3, 2, 2, bodyColor);
  fillRect(1, -4, 3, 3, bodyColor);
  fillRect(-4, -3, 1, 1, legColor);
  fillRect(2, -4, 1, 1, legColor);
  fillRect(4, -5, 1, 1, bodyColor);
  fillRect(5, -6, 1, 1, bodyColor);
  fillRect(3, -5, 1, 1, bodyColor);
  fillRect(4, -1, 1, 1, '#e8d8b0');
  ctx.restore();
}
function drawScorpion(foe) {
  const hurtFlash = foe.hurt > 0 && (foe.hurt >> 1) % 2,
    deep = biome === 'hot';
  const colors = {
    body: hurtFlash ? '#fff' : deep ? '#2e1210' : '#a8783a',
    dark: hurtFlash ? '#ddd' : deep ? '#140604' : '#6a4a22',
    light: deep ? '#d0602a' : '#d0a058',
  };
  ctx.save();
  ctx.translate(Math.round(foe.x + foe.w / 2), Math.round(foe.y + foe.h));
  if (foe.face < 0) ctx.scale(-1, 1);
  drawScorpionLegs(colors);
  drawScorpionBody(colors);
  drawScorpionPincers(colors);
  drawScorpionTail(foe, colors);
  ctx.restore();
}
// four legs that step in turn
function drawScorpionLegs(colors) {
  const step = (frame >> 3) % 2;
  for (let i = 0; i < 4; i++) {
    const legX = -4 + i * 3,
      legLift = (i + step) % 2;
    fillRect(legX, -2, 1, 1, colors.dark);
    fillRect(legX - 1 + legLift, -1, 1, 1, colors.dark);
    fillRect(legX - 1 + legLift, 0, 1, 1, colors.dark);
  }
}
// the body with a lit back and two spots
function drawScorpionBody(colors) {
  fillRect(-5, -4, 10, 3, colors.body);
  fillRect(-5, -4, 10, 1, colors.light);
  fillRect(-3, -3, 1, 1, colors.dark);
  fillRect(0, -3, 1, 1, colors.dark);
}
// the claws in front and the eye
function drawScorpionPincers(colors) {
  fillRect(5, -4, 3, 1, colors.body);
  fillRect(7, -5, 2, 1, colors.body);
  fillRect(7, -3, 2, 1, colors.body);
  fillRect(9, -5, 1, 1, colors.dark);
  fillRect(9, -3, 1, 1, colors.dark);
  fillRect(6, -4, 1, 1, '#101010');
}
// the tail's joints from the rear: at rest it curls forward over the back, on a strike it whips forward
const SCORPION_TAIL_REST = [
  [-6, -4],
  [-8, -5],
  [-9, -7],
  [-9, -9],
  [-8, -11],
  [-6, -12],
  [-4, -12],
  [-2, -11],
];
const SCORPION_TAIL_STRIKE = [
  [-6, -4],
  [-7, -6],
  [-7, -9],
  [-5, -11],
  [-2, -12],
  [1, -11],
  [4, -9],
  [6, -6],
];
// the tail segments, raised higher and leaning forward as the sting is readied, then the sting
function drawScorpionTail(foe, colors) {
  const raise = foe.st === 'raise' ? Math.min(1, foe.t / 14) : 0,
    reach = foe.st === 'strike' ? 1 : raise * 0.25,
    lift = raise * 2;
  let tx = 0,
    ty = 0;
  SCORPION_TAIL_REST.forEach((rest, i) => {
    const hitPose = SCORPION_TAIL_STRIKE[i],
      jointX = rest[0] + (hitPose[0] - rest[0]) * reach,
      jointY = rest[1] + (hitPose[1] - rest[1]) * reach - (i > 2 ? lift : 0);
    fillRect(Math.round(jointX), Math.round(jointY), i < 3 ? 3 : 2, 2, i % 2 ? colors.dark : colors.body);
    tx = jointX;
    ty = jointY;
  });
  drawScorpionSting(foe, Math.round(tx), Math.round(ty));
}
// the sting at the tail's tip, glowing while the tail is raised
function drawScorpionSting(foe, tipX, tipY) {
  fillRect(tipX + 1, tipY + 2, 1, 2, '#e8e0c0');
  fillRect(tipX + 2, tipY + 3, 1, 1, '#e8e0c0');
  if (foe.st === 'raise' && (frame >> 2) % 2) fillRect(tipX + 1, tipY + 2, 2, 2, '#ffda6a');
}

Object.assign(EXTRA_UPD, { ant: updateAnt, scorpion: updateScorpion });
Object.assign(EXTRA_DRAW, { ant: drawAnt, scorpion: drawScorpion });
Object.assign(EXTRA_KILL, {
  ant: foe => {
    sfx.squish();
    particle(
      foe.x + 3,
      foe.y + 2,
      foe.fire ? ['#b0301c', '#d8502a'] : ['#2a1a14', '#4a3024'],
      5,
      1.2,
      20,
      0.2,
      1
    );
    addMoney(8, foe.x + 3, foe.y - 4, '#e8d8b0');
  },
  scorpion: foe => {
    sfx.squish();
    particle(foe.x + 7, foe.y + 4, ['#a8783a', '#6a4a22', '#e8e0c0'], 14, 1.8, 34, 0.2, 1);
    addMoney(90, foe.x + 7, foe.y - 6, '#ffe08a');
    dropMat('bone', foe.x + 7, foe.y + 2, 1);
  },
});
