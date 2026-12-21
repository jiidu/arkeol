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

/* ants: wander, then swarm toward you and nip; easy to squash */
function updateAnt(foe, dx, dy, dist, sees, foeCenterX) {
  foe.t++;
  foe.vy = Math.min(foe.vy + 0.3, 6);
  if (foe.bite > 0) foe.bite--;
  const chase =
    (sees && dist < 6 * TILE_SIZE) || (foe.mt !== undefined && frame - foe.mt < 120 && (dx || dy));
  if (foe.onGround) {
    if (chase && foe.bite <= 0) {
      if (Math.abs(dx) > 3) foe.face = Math.sign(dx);
      foe.vx = foe.face * 1.15;
    } else if (foe.bite > 0) {
      foe.vx = -foe.face * 0.6;
    } else {
      if (Math.random() < 0.008) foe.face *= -1;
      foe.vx = foe.face * 0.45;
    }
    // turn round at ledges unless chasing
    const aheadX = Math.floor((foeCenterX + foe.face * 5) / TILE_SIZE),
      aheadY = Math.floor((foe.y + foe.h + 2) / TILE_SIZE);
    if (!chase && !isSolid(aheadX, aheadY)) foe.face *= -1;
  }
  move(foe);
  if (foe.hitX) {
    if (foe.onGround && chase) foe.vy = -3.2;
    else foe.face *= -1;
  }
  if (foe.hitY) foe.vy = 0;
  if (chase && foe.t % 40 === 0 && dist < 5 * TILE_SIZE) sfx.antClick();
  if (state === 'play' && overlap(player, foe)) {
    if (player.vy > 0.8 && player.y + player.h - foe.y < 6 && !player.climb) {
      killFoe(foe, 'stomp');
      player.vy = -3.6;
      player.peak = player.y;
    } else if (foe.bite <= 0) {
      if (foe.fire) poisonHit(1, 'cAnt', foeCenterX, 200);
      else hurt(1, 'cAnt', foeCenterX);
      foe.bite = 70;
    }
  }
  return chase ? 0.15 : 0;
}

/* scorpions: creep closer, raise the tail (that is your warning), then sting */
function updateScorpion(foe, dx, dy, dist, sees, foeCenterX, foeCenterY) {
  foe.t++;
  foe.vy = Math.min(foe.vy + 0.3, 6);
  if (foe.cd > 0) foe.cd--;
  const near = Math.abs(dx) < 1.9 * TILE_SIZE && Math.abs(dy) < 14;
  if (foe.st === 'walk') {
    if (sees && dist < 7 * TILE_SIZE) {
      if (Math.abs(dx) > 4) foe.face = Math.sign(dx);
      foe.vx = foe.face * 0.7;
      if (near && foe.cd <= 0 && foe.onGround) {
        foe.st = 'raise';
        foe.t = 0;
        foe.vx = 0;
        sfx.scorpRattle();
      }
    } else {
      if (foe.onGround) {
        if (Math.random() < 0.006) foe.face *= -1;
        foe.vx = foe.face * 0.3;
        const aheadX = Math.floor((foeCenterX + foe.face * 9) / TILE_SIZE),
          aheadY = Math.floor((foe.y + foe.h + 2) / TILE_SIZE);
        if (!isSolid(aheadX, aheadY)) foe.face *= -1;
      }
    }
  } else if (foe.st === 'raise') {
    foe.vx *= 0.6;
    if (foe.t > 30) {
      foe.st = 'strike';
      foe.t = 0;
      sfx.sting();
      const box = { x: foe.face > 0 ? foe.x + foe.w - 2 : foe.x - 16, y: foe.y - 12, w: 18, h: 22 };
      if (state === 'play' && overlap(player, box)) poisonHit(1, 'cSting', foeCenterX, 360);
    }
  } else {
    if (foe.t > 14) {
      foe.st = 'walk';
      foe.cd = 80;
    }
  }
  move(foe);
  if (foe.hitX) {
    if (foe.st === 'walk' && foe.onGround && sees) foe.vy = -3;
    else foe.face *= -1;
  }
  if (foe.hitY) foe.vy = 0;
  if (state === 'play' && overlap(player, foe)) {
    if (player.vy > 1 && player.y + player.h - foe.y < 6 && !player.climb) {
      damageFoe(foe, 1, player.x + player.w / 2, 'stomp');
      player.vy = -4.4;
      player.peak = player.y;
    } else if (foe.st !== 'strike') hurt(1, 'cSting', foeCenterX);
  }
  return sees && dist < 7 * TILE_SIZE ? 0.45 : 0;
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
  const x = Math.round(foe.x + foe.w / 2),
    y = Math.round(foe.y + foe.h),
    hurtFlash = foe.hurt > 0 && (foe.hurt >> 1) % 2,
    deep = biome === 'hot';
  const bodyColor = hurtFlash ? '#fff' : deep ? '#2e1210' : '#a8783a',
    darkColor = hurtFlash ? '#ddd' : deep ? '#140604' : '#6a4a22',
    lightColor = deep ? '#d0602a' : '#d0a058',
    step = (frame >> 3) % 2;
  ctx.save();
  ctx.translate(x, y);
  if (foe.face < 0) ctx.scale(-1, 1);
  for (let i = 0; i < 4; i++) {
    const legX = -4 + i * 3,
      legLift = (i + step) % 2;
    fillRect(legX, -2, 1, 1, darkColor);
    fillRect(legX - 1 + legLift, -1, 1, 1, darkColor);
    fillRect(legX - 1 + legLift, 0, 1, 1, darkColor);
  }
  fillRect(-5, -4, 10, 3, bodyColor);
  fillRect(-5, -4, 10, 1, lightColor);
  fillRect(-3, -3, 1, 1, darkColor);
  fillRect(0, -3, 1, 1, darkColor);
  // pincers
  fillRect(5, -4, 3, 1, bodyColor);
  fillRect(7, -5, 2, 1, bodyColor);
  fillRect(7, -3, 2, 1, bodyColor);
  fillRect(9, -5, 1, 1, darkColor);
  fillRect(9, -3, 1, 1, darkColor);
  fillRect(6, -4, 1, 1, '#101010');
  // tail: segments curling over the back; higher when raised, forward on strike
  const raise = foe.st === 'raise' ? Math.min(1, foe.t / 14) : 0,
    striking = foe.st === 'strike';
  // tail: rises from the rear and curls forward over the back; on a strike it whips forward
  const REST = [
      [-6, -4],
      [-8, -5],
      [-9, -7],
      [-9, -9],
      [-8, -11],
      [-6, -12],
      [-4, -12],
      [-2, -11],
    ],
    HIT = [
      [-6, -4],
      [-7, -6],
      [-7, -9],
      [-5, -11],
      [-2, -12],
      [1, -11],
      [4, -9],
      [6, -6],
    ];
  const reach = striking ? 1 : raise * 0.25,
    lift = raise * 2;
  let tx = 0,
    ty = 0;
  REST.forEach((rest, i) => {
    const hitPose = HIT[i],
      jointX = rest[0] + (hitPose[0] - rest[0]) * reach,
      jointY = rest[1] + (hitPose[1] - rest[1]) * reach - (i > 2 ? lift : 0);
    fillRect(Math.round(jointX), Math.round(jointY), i < 3 ? 3 : 2, 2, i % 2 ? darkColor : bodyColor);
    tx = jointX;
    ty = jointY;
  });
  fillRect(Math.round(tx) + 1, Math.round(ty) + 2, 1, 2, '#e8e0c0');
  fillRect(Math.round(tx) + 2, Math.round(ty) + 3, 1, 1, '#e8e0c0');
  if (foe.st === 'raise' && (frame >> 2) % 2)
    fillRect(Math.round(tx) + 1, Math.round(ty) + 2, 2, 2, '#ffda6a');
  ctx.restore();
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
