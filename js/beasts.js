/*
  Arkeol v0.3.5 · Copyright (C) 2026 JP Hakoluoto
  Free software under the GNU GPL v3 or later, with an attribution term (see LICENSE and NOTICE).
  beasts.js – creatures of the slipped-in-time layers: raptors and a great tyrant in the age of dinosaurs,
              knights, mammoths and a dragon in the medieval layer
*/
'use strict';
ERAS.push('dino');
ERADECO.dino = [
  ['fern', 'floor'],
  ['dinoegg', 'floor'],
  ['fossil', 'wall'],
  ['bigbone', 'floor'],
  ['fern', 'floor'],
];
Object.assign(STR.en, {
  era_dino: 'The age of dinosaurs',
  cRaptor: 'a raptor',
  cRex: 'a tyrant lizard',
  cKnight: 'a knight’s sword',
  cMammoth: 'a charging mammoth',
});
Object.assign(STR.fi, {
  era_dino: 'Dinosaurusten aikaa',
  cRaptor: 'raptori',
  cRex: 'tyrannolisko',
  cKnight: 'ritarin miekka',
  cMammoth: 'rynnäkköön lähtenyt mammutti',
});
Object.assign(sfx, {
  raptor: () => {
    tone(900, 0.12, 'sawtooth', 0.02, 500);
    setTimeout(() => tone(1200, 0.1, 'square', 0.012, -400), 90);
  },
  rexRoar: () => {
    tone(60, 1.2, 'sawtooth', 0.08, -20);
    tone(95, 1, 'square', 0.04, -40);
    noise(1.1, 0.12, 380, 'bandpass');
  },
  stomp: () => {
    tone(45, 0.25, 'sine', 0.08, -15);
    noise(0.2, 0.06, 200, 'lowpass');
  },
  clang: () => {
    tone(1400, 0.2, 'triangle', 0.03, -200);
    tone(2100, 0.15, 'square', 0.012, -500);
  },
  trumpet: () => {
    tone(220, 0.7, 'sawtooth', 0.05, 180);
    setTimeout(() => tone(330, 0.5, 'sawtooth', 0.04, -60), 250);
  },
});
const mkRaptor = (x, y) =>
  newFoe('raptor', x, y, 12, 10, {
    hp: 2,
    st: 'roam',
    t: 0,
    cd: 0,
    face: Math.random() < 0.5 ? -1 : 1,
    anim: Math.random() * 99,
  });
const mkRex = (x, y) =>
  newFoe('rex', x, y, 28, 26, {
    hp: 12,
    st: 'roam',
    t: 0,
    cd: 0,
    face: Math.random() < 0.5 ? -1 : 1,
    anim: 0,
    roared: false,
  });
const mkKnight = (x, y) =>
  newFoe('knight', x, y, 10, 18, {
    hp: 5,
    st: 'guard',
    t: 0,
    cd: 0,
    face: Math.random() < 0.5 ? -1 : 1,
    anim: Math.random() * 99,
  });
const mkMammoth = (x, y) =>
  newFoe('mammoth', x, y, 32, 24, {
    hp: 10,
    st: 'graze',
    t: 0,
    cd: 0,
    face: Math.random() < 0.5 ? -1 : 1,
    anim: Math.random() * 99,
  });

function placeOnFloor(gen, w, h, far, count, makeFoe) {
  placeAtRandomTiles(
    gen,
    {
      count: count,
      attempts: 2500,
      columns: [3, MAP_WIDTH - 5],
      rows: [gen.shaftBottom + 3, MAP_HEIGHT - 3],
    },
    (x, y) => {
      if (!gen.farFromStart(x, y, far)) return false;
      let fits = true;
      const widthTiles = Math.ceil(w / TILE_SIZE),
        heightTiles = Math.ceil(h / TILE_SIZE);
      for (let row = y - heightTiles + 1; row <= y && fits; row++)
        for (let column = x; column < x + widthTiles && fits; column++)
          if (grid[tileIndex(column, row)] !== AIR || isWater(column, row)) fits = false;
      for (let column = x; column < x + widthTiles && fits; column++)
        if (!isSolid(column, y + 1)) fits = false;
      if (!fits) return false;
      foes.push(makeFoe(x * TILE_SIZE + 1, (y + 1) * TILE_SIZE - h - 0.001));
      return true;
    }
  );
}
function spawnEraFoes(layer, gen) {
  if (inVoid || !era) return;
  const random = gen.random;
  if (era === 'dino') {
    placeOnFloor(gen, 12, 10, 9, 3 + Math.min(3, layer >> 2), mkRaptor);
    placeOnFloor(gen, 28, 26, 14, layer >= 6 || random() < 0.6 ? 1 : 0, mkRex);
  } else if (era === 'medieval') {
    placeOnFloor(gen, 10, 18, 9, 2 + (layer >= 6 ? 1 : 0), mkKnight);
    placeOnFloor(gen, 32, 24, 12, 1, mkMammoth);
    if (!foes.some(foe => foe.type === 'dragon') && (layer >= 5 || random() < 0.5))
      placeOnFloor(gen, 34, 20, 16, 1, mkDragon);
  }
}

/* ------------------------------------------------ behaviour */
const applyGravity = (foe, gravity = 0.32) => {
  foe.vy = Math.min(foe.vy + gravity, 7);
};
const edgeAhead = foe => {
  const aheadX = Math.floor((foe.x + (foe.face > 0 ? foe.w + 2 : -2)) / TILE_SIZE),
    aheadY = Math.floor((foe.y + foe.h + 2) / TILE_SIZE);
  return !isSolid(aheadX, aheadY);
};
function stompable(foe, stomper, foeCenterX, h, dmg) {
  if (stomper.vy > 1 && stomper.y + stomper.h - foe.y < h && !stomper.climb) {
    damageFoe(foe, dmg, stomper.x + stomper.w / 2, 'stomp');
    stomper.vy = -4.6;
    stomper.peak = stomper.y;
    return true;
  }
  return false;
}
function updateRaptor(foe, dx, dy, dist, sees, foeCenterX) {
  foe.t++;
  applyGravity(foe);
  if (foe.cd > 0) foe.cd--;
  const hunt = (sees && dist < 8 * TILE_SIZE) || (foe.mt !== undefined && frame - foe.mt < 150 && (dx || dy));
  if (foe.onGround) {
    if (hunt) {
      if (Math.abs(dx) > 3) foe.face = Math.sign(dx);
      foe.vx += (foe.face * 2.1 - foe.vx) * 0.15;
      if (foe.cd <= 0 && Math.abs(dx) < 3 * TILE_SIZE && Math.abs(dy) < 2 * TILE_SIZE) {
        foe.vy = -3.8;
        foe.vx = foe.face * 3.3;
        foe.cd = 70;
        sfx.raptor();
      }
    } else {
      if (foe.t % 120 === 0 && Math.random() < 0.5) foe.face *= -1;
      if (edgeAhead(foe)) foe.face *= -1;
      foe.vx += (foe.face * 0.6 - foe.vx) * 0.1;
    }
  }
  move(foe);
  if (foe.hitX) {
    if (foe.onGround && hunt) foe.vy = -3.6;
    else foe.face *= -1;
  }
  if (foe.hitY) foe.vy = 0;
  if (state === 'play' && overlap(player, foe) && !stompable(foe, player, foeCenterX, 6, 2))
    hurt(1, 'cRaptor', foeCenterX);
  return hunt ? 0.45 : 0;
}
function updateRex(foe, dx, dy, dist, sees, foeCenterX, foeCenterY) {
  foe.t++;
  applyGravity(foe, 0.35);
  if (foe.cd > 0) foe.cd--;
  const hunt =
    (sees && dist < 10 * TILE_SIZE) || (foe.mt !== undefined && frame - foe.mt < 240 && (dx || dy));
  if (hunt && !foe.roared) {
    foe.roared = true;
    foe.st = 'roar';
    foe.t = 0;
    sfx.rexRoar();
    shake = Math.max(shake, 8);
  }
  if (foe.st === 'roar') {
    foe.vx *= 0.8;
    if (foe.t > 60) foe.st = 'hunt';
  } else if (foe.st === 'bite') {
    foe.vx *= 0.7;
    if (foe.t === 26) {
      const box = { x: foe.face > 0 ? foe.x + foe.w - 4 : foe.x - 14, y: foe.y - 2, w: 18, h: 16 };
      if (state === 'play' && overlap(player, box)) hurt(2, 'cRex', foeCenterX);
    }
    if (foe.t > 40) {
      foe.st = 'hunt';
      foe.cd = 50;
    }
  } else {
    if (hunt) {
      if (Math.abs(dx) > 6) foe.face = Math.sign(dx);
      foe.vx += (foe.face * 1.05 - foe.vx) * 0.06;
      if (foe.cd <= 0 && Math.abs(dx) < 2.6 * TILE_SIZE && Math.abs(dy) < 2 * TILE_SIZE) {
        foe.st = 'bite';
        foe.t = 0;
      }
    } else {
      if (foe.t % 200 === 0 && Math.random() < 0.5) foe.face *= -1;
      if (edgeAhead(foe)) foe.face *= -1;
      foe.vx += (foe.face * 0.35 - foe.vx) * 0.05;
    }
    if (foe.onGround && Math.abs(foe.vx) > 0.3 && foe.t % 28 === 0 && dist < 12 * TILE_SIZE) {
      sfx.stomp();
      shake = Math.max(shake, dist < 6 * TILE_SIZE ? 3 : 1.5);
    }
  }
  move(foe);
  if (foe.hitX) {
    if (foe.onGround && hunt) foe.vy = -4;
    else foe.face *= -1;
  }
  if (foe.hitY) foe.vy = 0;
  if (state === 'play' && overlap(player, foe)) {
    if (player.vy > 1 && player.y + player.h - foe.y < 8) {
      damageFoe(foe, 1, player.x + player.w / 2, 'stomp');
      player.vy = -5;
      player.peak = player.y;
    } else hurt(1, 'cRex', foeCenterX);
  }
  return hunt ? 1 : 0;
}
function updateKnight(foe, dx, dy, dist, sees, foeCenterX) {
  foe.t++;
  applyGravity(foe);
  if (foe.cd > 0) foe.cd--;
  const hunt = (sees && dist < 7 * TILE_SIZE) || (foe.mt !== undefined && frame - foe.mt < 180 && (dx || dy));
  if (foe.st === 'swing') {
    foe.vx *= 0.6;
    if (foe.t === 22) {
      sfx.whip();
      const box = { x: foe.face > 0 ? foe.x + foe.w - 2 : foe.x - 16, y: foe.y - 4, w: 18, h: foe.h + 4 };
      if (state === 'play' && overlap(player, box)) hurt(1, 'cKnight', foeCenterX);
    }
    if (foe.t > 36) {
      foe.st = 'guard';
      foe.cd = 40;
    }
  } else {
    if (hunt) {
      if (Math.abs(dx) > 3) foe.face = Math.sign(dx);
      foe.vx += (foe.face * 0.9 - foe.vx) * 0.12;
      if (foe.cd <= 0 && Math.abs(dx) < 1.5 * TILE_SIZE && Math.abs(dy) < TILE_SIZE) {
        foe.st = 'swing';
        foe.t = 0;
      }
    } else {
      if (foe.t % 180 === 0) foe.face *= -1;
      if (edgeAhead(foe)) foe.face *= -1;
      foe.vx += (foe.face * 0.3 - foe.vx) * 0.08;
    }
  }
  move(foe);
  if (foe.hitX) {
    if (foe.onGround && hunt) foe.vy = -3.4;
    else foe.face *= -1;
  }
  if (foe.hitY) foe.vy = 0;
  if (state === 'play' && overlap(player, foe) && !stompable(foe, player, foeCenterX, 7, 1))
    hurt(1, 'cKnight', foeCenterX);
  return hunt ? 0.6 : 0;
}
function updateMammoth(foe, dx, dy, dist, sees, foeCenterX) {
  foe.t++;
  applyGravity(foe, 0.35);
  if (foe.cd > 0) foe.cd--;
  if (foe.st === 'graze') {
    if (foe.t % 240 === 0 && Math.random() < 0.5) foe.face *= -1;
    if (edgeAhead(foe)) foe.face *= -1;
    foe.vx += (foe.face * 0.25 - foe.vx) * 0.05;
    if (foe.cd <= 0 && ((sees && dist < 5 * TILE_SIZE && Math.abs(dy) < 2 * TILE_SIZE) || foe.hurt > 0)) {
      foe.st = 'warn';
      foe.t = 0;
      foe.face = Math.sign(dx) || foe.face;
      sfx.trumpet();
    }
  } else if (foe.st === 'warn') {
    foe.vx *= 0.8;
    if (foe.t > 40) {
      foe.st = 'charge';
      foe.t = 0;
    }
  } else {
    foe.vx += (foe.face * 2.6 - foe.vx) * 0.12;
    if (foe.onGround && foe.t % 16 === 0) {
      sfx.stomp();
      shake = Math.max(shake, 2.5);
    }
    if (foe.t > 80 || foe.hitX) {
      foe.st = 'graze';
      foe.cd = 140;
      foe.vx *= 0.3;
      if (foe.hitX) shake = Math.max(shake, 4);
    }
  }
  move(foe);
  if (foe.hitX && foe.st === 'graze') foe.face *= -1;
  if (foe.hitY) foe.vy = 0;
  if (state === 'play' && overlap(player, foe)) {
    if (player.vy > 1 && player.y + player.h - foe.y < 8) {
      player.vy = -5.5;
      player.peak = player.y;
    } else {
      hurt(foe.st === 'charge' ? 2 : 1, 'cMammoth', foeCenterX);
      if (foe.st === 'charge') {
        player.vx = foe.face * 5;
        player.vy = -3.5;
        player.launch = 20;
      }
    }
  }
  return foe.st === 'charge' ? 0.9 : 0;
}

/* ------------------------------------------------ drawing */
function drawRaptor(foe) {
  const x = Math.round(foe.x + foe.w / 2),
    y = Math.round(foe.y + foe.h),
    hurtFlash = foe.hurt > 0 && (foe.hurt >> 1) % 2,
    bodyColor = hurtFlash ? '#fff' : '#5a7a3a',
    darkColor = hurtFlash ? '#ddd' : '#3a5226',
    lightColor = '#9ab868',
    run = Math.abs(foe.vx) > 0.5 ? (foe.t >> 2) % 2 : 0;
  ctx.save();
  ctx.translate(x, y);
  if (foe.face < 0) ctx.scale(-1, 1);
  fillRect(-10, -8, 6, 2, bodyColor);
  fillRect(-13, -9, 4, 2, bodyColor);
  fillRect(-15, -10, 3, 1, darkColor); // tail
  fillRect(-5, -9, 9, 5, bodyColor);
  fillRect(-4, -5, 7, 1, lightColor);
  for (let k = 0; k < 3; k++) fillRect(-4 + k * 3, -9, 1, 1, darkColor); // body with stripes
  fillRect(3, -12, 3, 4, bodyColor);
  fillRect(4, -14, 6, 3, bodyColor);
  fillRect(9, -13, 2, 1, bodyColor);
  fillRect(5, -11, 5, 1, darkColor);
  fillRect(7, -13, 1, 1, '#ff3a1a');
  fillRect(9, -11, 1, 1, '#efe8dc'); // neck, head, eye, teeth
  fillRect(3, -6, 2, 1, darkColor);
  fillRect(4, -5, 1, 1, '#efe8dc'); // little arm and claw
  fillRect(-3 + run, -4, 2, 4, darkColor);
  fillRect(1 - run, -4, 2, 4, darkColor);
  fillRect(-3 + run, 0, 3, 1, darkColor);
  fillRect(1 - run, 0, 3, 1, darkColor);
  ctx.restore();
}
function drawRex(foe) {
  const x = Math.round(foe.x + foe.w / 2),
    y = Math.round(foe.y + foe.h),
    hurtFlash = foe.hurt > 0 && (foe.hurt >> 1) % 2,
    bodyColor = hurtFlash ? '#fff' : '#6a5a3a',
    darkColor = hurtFlash ? '#ddd' : '#4a3e26',
    lightColor = hurtFlash ? '#fff' : '#a89468',
    step = Math.abs(foe.vx) > 0.3 ? (foe.t >> 3) % 2 : 0,
    open = foe.st === 'bite' ? Math.min(1, foe.t / 20) * (foe.t < 28 ? 1 : 0) : foe.st === 'roar' ? 1 : 0;
  ctx.save();
  ctx.translate(x, y);
  if (foe.face < 0) ctx.scale(-1, 1);
  // tail
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.moveTo(-8, -20);
  ctx.lineTo(-26, -14 + Math.sin(frame * 0.05) * 1.5);
  ctx.lineTo(-8, -12);
  ctx.fill();
  // body and belly
  ctx.beginPath();
  ctx.ellipse(-2, -16, 12, 8, -0.15, 0, 7);
  ctx.fill();
  ctx.fillStyle = lightColor;
  ctx.beginPath();
  ctx.ellipse(0, -12, 8, 3, -0.1, 0, 7);
  ctx.fill();
  for (let k = 0; k < 4; k++) fillRect(-10 + k * 5, -23 + k, 2, 2, darkColor);
  // legs
  fillRect(-6 + step * 2, -10, 5, 10, darkColor);
  fillRect(-7 + step * 2, -1, 7, 1, darkColor);
  fillRect(1 - step * 2, -10, 5, 10, bodyColor);
  fillRect(0 - step * 2, -1, 7, 1, bodyColor);
  // tiny arms
  fillRect(8, -14, 3, 1, darkColor);
  fillRect(10, -13, 1, 2, darkColor);
  // head with jaw
  fillRect(6, -27, 13, 7, bodyColor);
  fillRect(16, -25, 4, 3, bodyColor);
  fillRect(10, -26, 2, 2, '#1a1410');
  fillRect(11, -26, 1, 1, '#ff5a1a');
  ctx.save();
  ctx.translate(8, -20);
  ctx.rotate(open * 0.5);
  fillRect(0, 0, 12, 3, darkColor);
  for (let k = 0; k < 5; k++) fillRect(2 + k * 2, -1, 1, 1, '#efe8dc');
  ctx.restore();
  for (let k = 0; k < 5; k++) fillRect(8 + k * 2, -20, 1, 1, '#efe8dc');
  ctx.restore();
}
function drawKnight(foe) {
  const x = Math.round(foe.x + foe.w / 2),
    y = Math.round(foe.y + foe.h),
    hurtFlash = foe.hurt > 0 && (foe.hurt >> 1) % 2,
    armorColor = hurtFlash ? '#fff' : '#9aa3ad',
    darkColor = hurtFlash ? '#ddd' : '#5e6670',
    walk = Math.abs(foe.vx) > 0.2 ? (foe.t >> 3) % 2 : 0;
  ctx.save();
  ctx.translate(x, y);
  if (foe.face < 0) ctx.scale(-1, 1);
  fillRect(-3 + walk, -6, 3, 6, darkColor);
  fillRect(1 - walk, -6, 3, 6, darkColor);
  fillRect(-4, -14, 8, 8, armorColor);
  fillRect(-4, -14, 8, 1, '#c8d0d8');
  fillRect(-1, -13, 2, 6, '#a02a2a'); // tabard stripe
  fillRect(-3, -19, 7, 5, armorColor);
  fillRect(-1, -17, 5, 1, '#1a1410');
  fillRect(0, -21, 2, 2, '#c03030');
  fillRect(1, -22, 3, 1, '#c03030'); // helmet, visor, plume
  fillRect(-7, -14, 4, 7, '#7a4a24');
  fillRect(-6, -13, 2, 5, '#c8a030'); // shield
  // sword: raised during the wind-up, swept down on the strike
  const swordAngle = foe.st === 'swing' ? (foe.t < 20 ? -1.6 : foe.t < 26 ? 0.6 : 0.2) : -0.3;
  ctx.save();
  ctx.translate(4, -11);
  ctx.rotate(swordAngle);
  fillRect(0, -1, 2, 2, '#5a3a20');
  fillRect(2, -1, 1, 3, '#c8a030');
  fillRect(3, 0, 10, 1, '#e8eef4');
  fillRect(3, -1, 10, 1, '#b9c3cc');
  ctx.restore();
  ctx.restore();
}
function drawMammoth(foe) {
  const x = Math.round(foe.x + foe.w / 2),
    y = Math.round(foe.y + foe.h),
    hurtFlash = foe.hurt > 0 && (foe.hurt >> 1) % 2,
    bodyColor = hurtFlash ? '#fff' : '#6a4a2e',
    darkColor = hurtFlash ? '#ddd' : '#4a321e',
    step = Math.abs(foe.vx) > 0.3 ? (foe.t >> 3) % 2 : 0,
    trunkSway = Math.sin(frame * 0.06 + foe.anim) * (foe.st === 'charge' ? 0.1 : 0.35);
  ctx.save();
  ctx.translate(x, y);
  if (foe.face < 0) ctx.scale(-1, 1);
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.ellipse(-2, -14, 15, 10, 0, 0, 7);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-8, -20, 8, 5, 0, 0, 7);
  ctx.fill(); // body and hump
  for (let k = 0; k < 12; k++) fillRect(-15 + k * 2.5, -6 - (k % 3), 1, 4, darkColor); // shaggy fur
  fillRect(-12 + step, -6, 5, 6, darkColor);
  fillRect(-4 - step, -6, 5, 6, darkColor);
  fillRect(4 + step, -6, 5, 6, darkColor);
  fillRect(-12 + step, -1, 5, 1, '#2a1e14');
  fillRect(4 + step, -1, 5, 1, '#2a1e14');
  ctx.beginPath();
  ctx.fillStyle = bodyColor;
  ctx.ellipse(11, -16, 6, 6, 0, 0, 7);
  ctx.fill();
  fillRect(13, -18, 1, 1, '#1a1410');
  fillRect(7, -19, 4, 6, darkColor); // head, eye, ear
  ctx.save();
  ctx.translate(15, -13);
  ctx.rotate(trunkSway);
  fillRect(-1, 0, 3, 9, bodyColor);
  fillRect(-1, 8, 3, 1, darkColor);
  ctx.restore(); // trunk
  ctx.strokeStyle = '#efe8d8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(13, -11);
  ctx.quadraticCurveTo(22, -6, 20, -16);
  ctx.stroke(); // tusk
  if (foe.st === 'warn' && (frame >> 2) % 2) {
    fillRect(12, -24, 1, 3, '#ffda6a');
    fillRect(12, -20, 1, 1, '#ffda6a');
  }
  ctx.restore();
}
function drawEraDeco(deco) {
  const x = deco.tx * TILE_SIZE,
    y = deco.ty * TILE_SIZE;
  if (deco.k === 'dinoegg') {
    for (let i = 0; i < 3; i++) {
      const eggX = x + 2 + i * 4,
        eggY = y + 9 + (i % 2);
      ctx.fillStyle = i === 1 ? '#d8d0a8' : '#c8c098';
      ctx.beginPath();
      ctx.ellipse(eggX + 1.5, eggY + 3, 2.2, 3, 0, 0, 7);
      ctx.fill();
      fillRect(eggX, eggY + 2, 1, 1, '#8a8a6a');
    }
    fillRect(x, y + 14, 16, 2, '#6a5a3a');
    return true;
  }
  if (deco.k === 'fossil') {
    const wallX = deco.sx < 0 ? x + 1 : x + 5;
    ctx.globalAlpha = 0.75;
    fillRect(wallX, y + 8, 10, 1, '#d8d0c0');
    for (let k = 0; k < 4; k++) fillRect(wallX + 1 + k * 2, y + 5, 1, 6, '#d8d0c0');
    fillRect(wallX + 9, y + 6, 3, 3, '#d8d0c0');
    ctx.globalAlpha = 1;
    return true;
  }
  if (deco.k === 'bigbone') {
    fillRect(x - 4, y + 12, 24, 2, '#e8e0cc');
    fillRect(x - 6, y + 10, 4, 6, '#e8e0cc');
    fillRect(x + 18, y + 10, 4, 6, '#e8e0cc');
    fillRect(x + 2, y + 6, 2, 6, '#d8d0bc');
    fillRect(x + 8, y + 5, 2, 7, '#d8d0bc');
    fillRect(x + 14, y + 6, 2, 6, '#d8d0bc');
    return true;
  }
  return false;
}

Object.assign(EXTRA_UPD, {
  raptor: updateRaptor,
  rex: updateRex,
  knight: updateKnight,
  mammoth: updateMammoth,
});
Object.assign(EXTRA_DRAW, { raptor: drawRaptor, rex: drawRex, knight: drawKnight, mammoth: drawMammoth });
Object.assign(EXTRA_KILL, {
  raptor: foe => {
    sfx.squish();
    particle(foe.x + 6, foe.y + 5, ['#5a7a3a', '#9ab868', '#a02b24'], 12, 1.8, 30, 0.2, 1);
    addMoney(40, foe.x + 6, foe.y - 6, '#c8e8a0');
  },
  rex: foe => {
    sfx.rexRoar();
    shake = Math.max(shake, 10);
    particle(foe.x + 14, foe.y + 12, ['#6a5a3a', '#a89468', '#a02b24'], 40, 2.6, 50, 0.2, 2);
    addMoney(600, foe.x + 14, foe.y - 8, '#ffd27a');
    dropMat('bone', foe.x + 14, foe.y + 10, 3);
  },
  knight: foe => {
    sfx.clang();
    particle(foe.x + 5, foe.y + 9, ['#9aa3ad', '#c8d0d8', '#a02a2a'], 16, 2, 34, 0.2, 1);
    addMoney(120, foe.x + 5, foe.y - 6, '#e8eef4');
    dropMat('scrap', foe.x + 5, foe.y + 8, 2);
  },
  mammoth: foe => {
    sfx.trumpet();
    shake = Math.max(shake, 6);
    particle(foe.x + 16, foe.y + 12, ['#6a4a2e', '#4a321e', '#efe8d8'], 30, 2.2, 44, 0.2, 2);
    addMoney(300, foe.x + 16, foe.y - 8, '#ffd27a');
    dropMat('bone', foe.x + 16, foe.y + 10, 2);
  },
});
