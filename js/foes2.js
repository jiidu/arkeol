/*
  Arkeol v0.3.5 · Copyright (C) 2026 JP Hakoluoto
  Free software under the GNU GPL v3 or later, with an attribution term (see LICENSE and NOTICE).
  foes2.js – bats, mimic chests, burrowing worms and will-o'-the-wisps
*/
'use strict';
let lastNoise = { x: 0, y: 0, f: -999 };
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
const soft = (tx, ty) => {
  const tt = tileAt(tx, ty);
  return (tt === DIRT || tt === SAND || tt === STONE) && !prot[idx(tx, ty)];
};
const cellSolid = (x, y) => isSolid(Math.floor(x / TILE_SIZE), Math.floor(y / TILE_SIZE));

/* ------------------------------------------------ factories */
function mkBat(x, y) {
  return {
    type: 'bat',
    x: x - 2,
    y,
    w: 12,
    h: 8,
    vx: 0,
    vy: 0,
    hx: x - 2,
    hy: y,
    st: 'sleep',
    hp: 1,
    t: 0,
    lost: 0,
    anim: Math.random() * 99,
    hurt: 0,
    dead: false,
    face: 1,
  };
}
function mkMimic(x, y) {
  return {
    type: 'mimic',
    x,
    y,
    w: 12,
    h: 11,
    vx: 0,
    vy: 0,
    st: 'disguise',
    hp: 4,
    t: 0,
    hop: 20,
    lost: 0,
    anim: Math.random() * 999,
    hurt: 0,
    dead: false,
    face: 1,
  };
}
function mkWorm(x, y) {
  return {
    type: 'worm',
    x,
    y,
    w: 12,
    h: 12,
    hx: x + 6,
    hy: y + 6,
    vx: 0,
    vy: 0,
    st: 'lurk',
    hp: 5,
    cd: 240,
    t: 0,
    trail: [],
    anim: 0,
    hurt: 0,
    dead: false,
    face: 1,
  };
}
function mkFrog(x, y, pz) {
  return {
    type: 'frog',
    x,
    y,
    w: 10,
    h: 7,
    vx: 0,
    vy: 0,
    st: 'idle',
    hp: pz ? 1 : 2,
    hop: 30 + Math.random() * 90,
    croak: 0,
    anim: Math.random() * 99,
    hurt: 0,
    dead: false,
    face: Math.random() < 0.5 ? -1 : 1,
    pz,
  };
}
function mkWisp(x, y) {
  return {
    type: 'wisp',
    x,
    y,
    w: 8,
    h: 8,
    hx: x,
    hy: y,
    vx: 0,
    vy: 0,
    st: 'drift',
    hp: 1,
    t: 0,
    anim: Math.random() * 99,
    hurt: 0,
    dead: false,
    face: 1,
    fade: 1,
  };
}

function spawnExtraFoes(lv, H) {
  const { ri, r, airFloor, far, sy } = H;
  // bats roost in little groups under ceilings
  const nG = lv === 1 ? 1 : Math.min(1 + Math.floor(lv / 3), 3);
  let g = 0;
  for (let a = 0; a < 2000 && g < nG; a++) {
    const x = ri(3, MAP_WIDTH - 4),
      y = ri(sy + 2, MAP_HEIGHT - 5);
    if (
      grid[idx(x, y)] !== AIR ||
      prot[idx(x, y)] ||
      !isSolid(x, y - 1) ||
      isSolid(x, y + 1) ||
      isSolid(x, y + 2) ||
      isWater(x, y) ||
      !far(x, y, 10)
    )
      continue;
    let n = 0;
    for (let dx = -2; dx <= 2 && n < 2 + ri(0, 2); dx++) {
      if (grid[idx(x + dx, y)] === AIR && !prot[idx(x + dx, y)] && isSolid(x + dx, y - 1)) {
        foes.push(mkBat((x + dx) * TILE_SIZE + 4, y * TILE_SIZE + 0.5));
        n++;
      }
    }
    g++;
  }
  // a mimic sits where a chest would be
  if (lv >= 3) {
    const nM = (r() < 0.55 ? 1 : 0) + (lv >= 6 && r() < 0.35 ? 1 : 0);
    let m = 0;
    for (let a = 0; a < 1500 && m < nM; a++) {
      const x = ri(2, MAP_WIDTH - 3),
        y = ri(sy + 2, MAP_HEIGHT - 3);
      if (!airFloor(x, y) || !far(x, y, 10) || isWater(x, y)) continue;
      foes.push(mkMimic(x * TILE_SIZE + 2, (y + 1) * TILE_SIZE - 11.001));
      m++;
    }
  }
  // one burrowing worm in soft ground
  if (lv >= 3 && biome !== 'cold' && (lv >= 5 || r() < 0.55)) {
    for (let a = 0; a < 1500; a++) {
      const x = ri(4, MAP_WIDTH - 5),
        y = ri(Math.max(sy + 6, (MAP_HEIGHT * 0.35) | 0), MAP_HEIGHT - 4);
      if (!soft(x, y) || !soft(x, y + 1) || !far(x, y, 16)) continue;
      foes.push(mkWorm(x * TILE_SIZE + 2, y * TILE_SIZE + 2));
      break;
    }
  }
  // leaping frogs in damp, green places (the bright ones are poisonous)
  {
    const nF =
      biome === 'moss'
        ? 3 + Math.floor(lv / 3)
        : biome === 'normal'
          ? 1 + (lv > 2 ? 1 : 0)
          : biome === 'shroom'
            ? 1
            : 0;
    let fc = 0;
    for (let a = 0; a < 1500 && fc < nF; a++) {
      const x = ri(2, MAP_WIDTH - 3),
        y = ri(sy + 2, MAP_HEIGHT - 3);
      if (!airFloor(x, y) || grid[idx(x, y - 1)] !== AIR || !far(x, y, 10)) continue;
      foes.push(mkFrog(x * TILE_SIZE + 3, (y + 1) * TILE_SIZE - 7.001, biome === 'moss' && r() < 0.4));
      fc++;
    }
  }
  // will-o'-the-wisps in the deep
  if (lv >= 4) {
    const nW = 1 + (r() < 0.4 ? 1 : 0);
    let w = 0;
    for (let a = 0; a < 1500 && w < nW; a++) {
      const x = ri(3, MAP_WIDTH - 4),
        y = ri(Math.max(sy + 4, (MAP_HEIGHT * 0.35) | 0), MAP_HEIGHT - 4);
      if (grid[idx(x, y)] !== AIR || prot[idx(x, y)] || isWater(x, y) || !far(x, y, 14)) continue;
      foes.push(mkWisp(x * TILE_SIZE + 4, y * TILE_SIZE + 4));
      w++;
    }
  }
}

/* ------------------------------------------------ behaviour (each returns how much it adds to the music's tension) */
function wakeBat(f) {
  if (f.st !== 'sleep') return;
  f.st = 'fly';
  f.t = 0;
  f.vy = 1;
  sfx.batScreech();
  for (const foe of foes)
    if (foe.type === 'bat' && foe.st === 'sleep' && Math.hypot(foe.x - f.x, foe.y - f.y) < 3 * TILE_SIZE) {
      foe.st = 'fly';
      foe.t = Math.random() * 40;
      foe.vy = 1;
    }
}
function updBat(f, dx, dy, dist, sees, fcx, fcy) {
  const pcx = fcx + dx,
    pcy = fcy + dy;
  if (f.st === 'sleep') {
    f.vx = f.vy = 0;
    if (
      (sees && dist < 3.6 * TILE_SIZE) ||
      (frame - lastNoise.f < 4 && Math.hypot(lastNoise.x - fcx, lastNoise.y - fcy) < 6 * TILE_SIZE)
    )
      wakeBat(f);
    return 0;
  }
  f.t++;
  if (f.st === 'fly') {
    const tx = pcx + Math.sin(f.t * 0.045 + f.anim) * 26,
      ty = pcy - 8 + Math.cos(f.t * 0.07 + f.anim) * 12;
    if (f.t % 150 > 100) {
      f.vx *= 0.86;
      f.vy *= 0.86;
    } else {
      f.vx += (tx - fcx) * 0.0035 + (Math.random() - 0.5) * 0.06;
      f.vy += (ty - fcy) * 0.0035 + (Math.random() - 0.5) * 0.06;
    }
    if (!sees) {
      if (++f.lost > 300) f.st = 'home';
    } else f.lost = 0;
  } else if (f.st === 'flee') {
    f.vx += -Math.sign(dx) * 0.06;
    f.vy -= 0.05;
    if (f.t > 110) {
      f.st = 'fly';
      f.t = 0;
    }
  } else {
    const hx = f.hx - fcx,
      hy = f.hy - fcy,
      d = Math.hypot(hx, hy);
    f.vx += (hx / (d || 1)) * 0.08;
    f.vy += (hy / (d || 1)) * 0.08;
    if (d < 3) {
      f.x = f.hx;
      f.y = f.hy;
      f.st = 'sleep';
      f.lost = 0;
      return 0;
    }
    if (sees && dist < 5 * TILE_SIZE) f.st = 'fly';
  }
  const sp = Math.hypot(f.vx, f.vy),
    mx = f.st === 'flee' ? 1.3 : 1.35;
  if (sp > mx) {
    f.vx *= mx / sp;
    f.vy *= mx / sp;
  }
  if (shop) {
    const nx = f.x + f.w / 2 + f.vx * 4,
      ny = f.y + f.h / 2 + f.vy * 4;
    if (
      nx > shop.x0 * TILE_SIZE &&
      nx < (shop.x0 + shop.w) * TILE_SIZE &&
      ny > shop.y0 * TILE_SIZE &&
      ny < (shop.y0 + shop.h) * TILE_SIZE
    ) {
      f.vx *= -1;
      f.vy *= -1;
      if (f.st === 'fly') {
        f.st = 'flee';
        f.t = 0;
      }
    }
  }
  move(f);
  if (f.hitX) f.vx *= -0.6;
  if (f.hitY) f.vy *= -0.6;
  if (Math.abs(f.vx) > 0.1) f.face = Math.sign(f.vx);
  if (f.st === 'fly' && state === 'play' && overlap(player, f)) {
    hurt(1, 'cBat', fcx);
    f.st = 'flee';
    f.t = 0;
  }
  return f.st === 'fly' ? 0.3 : 0;
}
function updMimic(f, dx, dy, dist, sees, fcx) {
  f.vy = Math.min(f.vy + 0.3, 7);
  if (f.st === 'disguise') {
    f.vx = 0;
    move(f);
    if (f.hitY) f.vy = 0;
    if ((sees && dist < 1.7 * TILE_SIZE) || (state === 'play' && overlap(player, f))) {
      f.st = 'awake';
      f.vy = -3.2;
      f.hop = 30;
      sfx.chomp();
      floatText(fcx, f.y - 6, '!', '#ff8a6a');
      shake = Math.max(shake, 4);
    }
    return 0;
  }
  f.face = Math.sign(dx) || f.face;
  if (f.onGround) {
    f.vx *= 0.75;
    if (--f.hop <= 0) {
      f.vx = f.face * 2.2;
      f.vy = -3.6;
      f.hop = 36 + Math.random() * 16;
      sfx.chomp();
    }
  }
  move(f);
  if (f.hitX) f.vx *= -0.4;
  if (f.hitY) f.vy = 0;
  if (!sees && dist > 10 * TILE_SIZE) {
    if (++f.lost > 420) {
      f.st = 'disguise';
      f.lost = 0;
    }
  } else f.lost = 0;
  if (state === 'play' && overlap(player, f)) {
    if (player.vy > 1 && player.y + player.h - f.y < 7 && !player.climb) {
      damageFoe(f, 1, player.x + player.w / 2, 'stomp');
      player.vy = -4.6;
      player.peak = player.y;
    } else hurt(1, 'cMimic', fcx);
  }
  return 0.6;
}
function updWorm(f, dx, dy, dist, sees, fcx, fcy) {
  const pcx = fcx + dx,
    pcy = fcy + dy;
  f.anim++;
  if (f.st === 'lurk') {
    f.cd--;
    if (dist < 13 * TILE_SIZE && (dx || dy)) {
      const tx = pcx,
        ty = pcy + 4 * TILE_SIZE,
        a = Math.atan2(ty - f.hy, tx - f.hx),
        nx = f.hx + Math.cos(a) * 0.7,
        ny = f.hy + Math.sin(a) * 0.7;
      if (cellSolid(nx, ny) || !cellSolid(f.hx, f.hy)) {
        f.hx = nx;
        f.hy = ny;
      } else {
        const b = a + (Math.random() < 0.5 ? 1.4 : -1.4),
          bx = f.hx + Math.cos(b) * 0.7,
          by = f.hy + Math.sin(b) * 0.7;
        if (cellSolid(bx, by)) {
          f.hx = bx;
          f.hy = by;
        }
      }
    }
    if (
      f.cd <= 0 &&
      Math.abs(f.hx - pcx) < 2.6 * TILE_SIZE &&
      f.hy > pcy &&
      f.hy - pcy < 7 * TILE_SIZE &&
      player.onGround &&
      !player.dead &&
      cellSolid(f.hx, f.hy)
    ) {
      f.st = 'rumble';
      f.t = 55;
      sfx.rumble();
    }
  } else if (f.st === 'rumble') {
    shake = Math.max(shake, 2.2);
    if (f.t % 6 === 0) {
      const tx = Math.floor(f.hx / TILE_SIZE);
      let ty = Math.floor(f.hy / TILE_SIZE);
      while (ty > 0 && isSolid(tx, ty)) ty--;
      particle(f.hx + rand(-10, 10), (ty + 1) * TILE_SIZE, ['#8a7a66', '#6b5a4c'], 3, 1, 22, 0.15, 1);
    }
    if (--f.t <= 0) {
      const a = Math.atan2(pcy - 10 - f.hy, pcx - f.hx);
      f.vx = Math.cos(a) * 3.7;
      f.vy = Math.sin(a) * 3.7;
      f.st = 'lunge';
      f.t = 0;
      sfx.wormRoar();
      shake = Math.max(shake, 6);
    }
  } else {
    f.t++;
    f.vy += 0.11;
    f.hx += f.vx;
    f.hy += f.vy;
    const tx = Math.floor(f.hx / TILE_SIZE),
      ty = Math.floor(f.hy / TILE_SIZE);
    if (soft(tx, ty)) breakTile(tx, ty, true);
    if (
      f.hx < TILE_SIZE ||
      f.hx > (MAP_WIDTH - 1) * TILE_SIZE ||
      f.hy < TILE_SIZE ||
      f.hy > (MAP_HEIGHT - 1) * TILE_SIZE
    ) {
      f.hx = clamp(f.hx, TILE_SIZE, (MAP_WIDTH - 1) * TILE_SIZE);
      f.hy = clamp(f.hy, TILE_SIZE, (MAP_HEIGHT - 1) * TILE_SIZE);
      f.st = 'lurk';
      f.cd = 240;
    } else if ((f.t > 22 && cellSolid(f.hx, f.hy)) || f.t > 110) {
      f.st = 'lurk';
      f.cd = 260 + Math.random() * 160;
    }
  }
  f.trail.unshift([f.hx, f.hy]);
  if (f.trail.length > 44) f.trail.length = 44;
  f.x = f.hx - 6;
  f.y = f.hy - 6;
  f.face = f.vx >= 0 ? 1 : -1;
  if (f.st === 'lunge' && state === 'play') {
    for (let k = 0; k < f.trail.length; k += 4) {
      const [sx, sy] = f.trail[k];
      if (
        sx > player.x - 3 &&
        sx < player.x + player.w + 3 &&
        sy > player.y - 3 &&
        sy < player.y + player.h + 3
      ) {
        hurt(1, 'cWorm', sx);
        break;
      }
    }
  }
  return f.st === 'lurk' ? (dist < 8 * TILE_SIZE ? 0.25 : 0) : 0.9;
}
function updWisp(f, dx, dy, dist, sees, fcx, fcy) {
  f.t++;
  const pcx = fcx + dx,
    pcy = fcy + dy;
  f.vx = f.vx || 0;
  f.vy = f.vy || 0;
  if (f.fade < 1) f.fade = Math.min(1, f.fade + 0.02);
  if (sees && dist < 7 * TILE_SIZE && !player.dead) f.chase = 90;
  else if (f.chase > 0) f.chase--;
  if (f.st === 'drift') {
    let tx = f.hx + Math.sin(f.t * 0.011 + f.anim) * 22,
      ty = f.hy + Math.cos(f.t * 0.016 + f.anim) * 12;
    if (f.chase > 0) {
      tx = pcx;
      ty = pcy - 4;
    }
    // smooth steering: ease toward a desired velocity instead of stepping straight at the target
    const ax = tx - fcx,
      ay = ty - fcy,
      d = Math.hypot(ax, ay) || 1,
      top = f.chase > 0 ? 0.5 : 0.28,
      sp = top * Math.min(1, d / 18);
    f.vx += ((ax / d) * sp - f.vx) * 0.035;
    f.vy += ((ay / d) * sp - f.vy) * 0.035;
    f.x += f.vx;
    f.y += f.vy;
    if (state === 'play' && overlap(player, f) && f.fade >= 1) {
      player.dark = 720;
      sfx.wispSteal();
      floatText(fcx, f.y - 8, t('lightStolen'), '#9fe8ff');
      f.st = 'flee';
      f.t = 0;
      particle(fcx, fcy, ['#c8fbff', '#7fe8ff'], 16, 1.8, 40, 0, 1);
    }
  } else {
    f.vx += (-Math.sign(dx || 1) * 1.3 - f.vx) * 0.05;
    f.vy += (-0.45 - f.vy) * 0.05;
    f.x += f.vx;
    f.y += f.vy;
    f.fade = Math.max(0, 1 - f.t / 110);
    if (f.t > 110) {
      for (let a = 0; a < 200; a++) {
        const x = 1 + Math.floor(Math.random() * (MAP_WIDTH - 2)),
          y = 1 + Math.floor(Math.random() * (MAP_HEIGHT - 2));
        if (
          grid[idx(x, y)] === AIR &&
          Math.hypot(x * TILE_SIZE - pcx, y * TILE_SIZE - pcy) > 14 * TILE_SIZE
        ) {
          f.x = f.hx = x * TILE_SIZE + 4;
          f.y = f.hy = y * TILE_SIZE + 4;
          break;
        }
      }
      f.st = 'drift';
      f.t = 0;
      f.fade = 0;
      f.vx = f.vy = 0;
      f.chase = 0;
      f.trail = [];
    }
  }
  f.trail = f.trail || [];
  if (f.t % 3 === 0) {
    f.trail.unshift([f.x + 4, f.y + 4]);
    if (f.trail.length > 7) f.trail.length = 7;
  }
  if (frame % 14 === 0)
    parts.push({
      x: f.x + 4 + rand(-1.5, 1.5),
      y: f.y + 2,
      vx: f.vx * 0.2,
      vy: -0.12,
      life: 40,
      max: 40,
      col: 'rgba(170,240,255,.55)',
      g: 0,
      sz: 1,
    });
  return 0;
}

function updFrog(f, dx, dy, dist, sees, fcx) {
  const wet = inWaterAt(fcx, f.y + f.h / 2);
  f.vy = Math.min(f.vy + (wet ? 0.12 : 0.28), wet ? 1.6 : 7);
  if (f.croak > 0) f.croak--;
  else if (Math.random() < 0.004 && dist < 12 * TILE_SIZE) {
    f.croak = 30;
    if (dist < 9 * TILE_SIZE) sfx.croak();
  }
  if (f.onGround || wet) {
    f.vx *= 0.6;
    if (--f.hop <= 0) {
      if (sees && dist < 7 * TILE_SIZE) {
        f.face = Math.sign(dx) || f.face;
        f.vx = f.face * (1.8 + Math.random() * 0.8);
        f.vy = -(3.8 + Math.random() * 1.2);
        f.hop = 55 + Math.random() * 45;
        if (Math.random() < 0.5) sfx.croak();
      } else {
        f.face = Math.random() < 0.5 ? -1 : 1;
        f.vx = f.face * 1.1;
        f.vy = -2.6;
        f.hop = 90 + Math.random() * 140;
      }
    }
  }
  move(f);
  if (f.hitX) {
    f.vx *= -0.5;
    f.face *= -1;
  }
  if (f.hitY) f.vy = 0;
  if (state === 'play' && overlap(player, f)) {
    if (player.vy > 1 && player.y + player.h - f.y < 6 && !player.climb) {
      killFoe(f, 'stomp');
      player.vy = -4.6;
      player.peak = player.y;
    } else {
      if (f.pz) poisonHit(1, 'cFrog', fcx, 360);
      else hurt(1, 'cFrog', fcx);
      f.vx = -Math.sign(dx || 1) * 2;
      f.vy = -3;
      f.hop = 80;
    }
  }
  return sees && dist < 6 * TILE_SIZE ? 0.25 : 0;
}
function drawFrog(f) {
  const x = Math.round(f.x + f.w / 2),
    y = Math.round(f.y + f.h),
    air = !f.onGround,
    hc = f.hurt > 0 && (f.hurt >> 1) % 2;
  const body = hc ? '#fff' : f.pz ? '#2a7ad8' : '#4a8a3a',
    belly = f.pz ? '#f0a020' : '#a8c870',
    dark = f.pz ? '#1a3a7a' : '#2e5a24';
  ctx.save();
  ctx.translate(x, y);
  if (f.face < 0) ctx.scale(-1, 1);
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
  if (f.pz) {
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
  if (f.croak > 0 && f.croak % 10 < 7) {
    ctx.fillStyle = f.pz ? '#f0c040' : '#d8e8a0';
    ctx.beginPath();
    ctx.arc(4, -3, 2.5, 0, 7);
    ctx.fill();
  }
  ctx.restore();
}
function onExtraHurt(f) {
  if (f.type === 'mimic' && f.st === 'disguise') {
    f.st = 'awake';
    f.hop = 10;
    sfx.chomp();
  }
  if (f.type === 'bat') wakeBat(f);
  if (f.type === 'worm' && f.st === 'lurk') f.cd = 0;
}
const EXTRA_UPD = { frog: updFrog, bat: updBat, mimic: updMimic, worm: updWorm, wisp: updWisp };
const EXTRA_KILL = {
  frog: f => {
    sfx.squish();
    particle(f.x + 5, f.y + 4, f.pz ? ['#2a7ad8', '#f0a020'] : ['#4a8a3a', '#a8c870'], 12, 1.8, 30, 0.2, 1);
    addMoney(20, f.x + 5, f.y - 4, '#c8e8a0');
  },
  bat: f => {
    sfx.squish();
    particle(f.x + 4, f.y + 3, ['#4a3a42', '#2a2026', '#a02b24'], 10, 1.8, 30, 0.2, 1);
    store.stats.bats = (store.stats.bats || 0) + 1;
    addMoney(15, f.x + 4, f.y - 4, '#d9c8d0');
    if (store.stats.bats >= 10) unlock('bat10');
  },
  mimic: f => {
    sfx.chomp();
    particle(f.x + 6, f.y + 5, ['#a06a34', '#8a5a2c', '#f2c84b'], 18, 2.2, 40, 0.2, 1.5);
    addMoney(80, f.x + 6, f.y - 6, '#ffe08a');
    for (let k = 0; k < 3; k++)
      pickups.push({
        x: f.x + 3,
        y: f.y,
        w: 6,
        h: 5,
        vx: rand(-1.4, 1.4),
        vy: rand(-3, -1.5),
        kind: 'gold',
        value: 60 + ((Math.random() * 5) | 0) * 10,
        t: 0,
      });
    dropMat('wood', f.x + 6, f.y + 2, 2);
    const lk = lockedRecipes();
    if (lk.length && Math.random() < 0.4)
      pickups.push({
        x: f.x + 2,
        y: f.y,
        w: 8,
        h: 6,
        vx: 0,
        vy: -2,
        kind: 'recipe',
        rid: pickRandom(lk).id,
        value: 0,
        t: 0,
      });
    unlock('mimic1');
  },
  worm: f => {
    sfx.wormRoar();
    for (const [x, y] of f.trail.filter((_, i) => i % 4 === 0))
      particle(x, y, ['#b8706a', '#8a4a46', '#e0a090'], 6, 2, 40, 0.2, 1.5);
    addMoney(300, f.hx, f.hy - 8, '#ffd0c0');
    dropMat('bone', f.hx, f.hy, 2);
    unlock('worm1');
    shake = Math.max(shake, 8);
  },
  wisp: f => {
    sfx.wispPop();
    particle(f.x + 4, f.y + 4, ['#ffffff', '#c8fbff', '#7fe8ff'], 24, 2.4, 46, 0, 1);
    addMoney(120, f.x + 4, f.y - 6, '#c8fbff');
    dropMat('spores', f.x + 4, f.y + 4, 2);
    if (player) player.dark = 0;
    flashes.push({ x: f.x + 4, y: f.y + 4, life: 18, max: 18, r: 4 * TILE_SIZE });
  },
};

/* ------------------------------------------------ drawing */
function drawBat(f) {
  const x = Math.round(f.x + f.w / 2),
    y = Math.round(f.y),
    body = biome === 'cold' ? '#6a6a7a' : '#3a2a32',
    wing = biome === 'cold' ? '#8a8a9a' : '#4e3a44';
  if (f.st === 'sleep') {
    fillRect(x - 1, y, 1, 1, '#2a2026');
    fillRect(x + 1, y, 1, 1, '#2a2026');
    fillRect(x - 2, y + 1, 5, 5, wing);
    fillRect(x - 1, y + 2, 3, 4, body);
    fillRect(x, y + 6, 1, 1, body);
    if (((frame + f.anim * 10) | 0) % 200 < 30) fillRect(x - 2, y + 3, 1, 2, wing);
    return;
  }
  const fl = Math.sin(frame * 0.55 + f.anim),
    wy = Math.round(fl * 3);
  ctx.fillStyle = wing;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + s, y + 3);
    ctx.lineTo(x + s * 7, y + 1 - wy);
    ctx.lineTo(x + s * 5, y + 4 - wy * 0.3);
    ctx.lineTo(x + s * 3, y + 5);
    ctx.fill();
  }
  fillRect(x - 2, y + 2, 4, 4, body);
  fillRect(x - 2, y + 1, 1, 1, body);
  fillRect(x + 1, y + 1, 1, 1, body);
}
function drawMimic(f) {
  const x = Math.round(f.x),
    y = Math.round(f.y),
    hurtC = f.hurt > 0 && (f.hurt >> 1) % 2;
  if (f.st === 'disguise') {
    const tell = ((frame + f.anim) | 0) % 260 < 14 ? 1 : 0;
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
  const open = f.onGround ? 0.35 + Math.abs(Math.sin(frame * 0.25)) * 0.35 : 0.9;
  fillRect(x, y + 4, 12, 7, hurtC ? '#fff' : '#8a5a2c');
  fillRect(x + 1, y + 4, 10, 3, '#5a0e14');
  fillRect(x + 2, y + 7, 1, 4, '#b0b4bc');
  fillRect(x + 9, y + 7, 1, 4, '#b0b4bc');
  for (let i = 0; i < 5; i++) fillRect(x + 1 + i * 2, y + 4, 1, 2, '#efe8dc');
  fillRect(x + 4, y + 6, 4, 1, '#e07a8a');
  ctx.save();
  ctx.translate(x + (f.face > 0 ? 0 : 12), y + 4);
  ctx.scale(f.face > 0 ? 1 : -1, 1);
  ctx.rotate(-open);
  fillRect(0, -4, 12, 4, hurtC ? '#fff' : '#a06a34');
  fillRect(1, -4, 10, 1, '#c08a4c');
  for (let i = 0; i < 5; i++) fillRect(1 + i * 2, 0, 1, 2, '#efe8dc');
  fillRect(8, -3, 2, 1, '#ff5a3a');
  ctx.restore();
}
function drawWorm(f) {
  const N = 11;
  for (let k = N - 1; k >= 0; k--) {
    const p = f.trail[Math.min(k * 4, f.trail.length - 1)];
    if (!p) continue;
    const [sx, sy] = p;
    if (cellSolid(sx, sy)) continue;
    const r = 6.5 - k * 0.38,
      c = f.hurt > 0 ? '#fff' : k % 2 ? '#b8706a' : '#a8605c';
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, 7);
    ctx.fill();
    ctx.strokeStyle = '#5a2a2a';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,220,210,.35)';
    ctx.fillRect(sx - r * 0.5, sy - r * 0.7, r * 0.8, 1);
    if (k === 0) {
      const a = Math.atan2(f.vy, f.vx);
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(a);
      ctx.fillStyle = '#3a0a10';
      ctx.beginPath();
      ctx.arc(3, 0, 4.2, 0, 7);
      ctx.fill();
      ctx.fillStyle = '#efe8dc';
      for (let i = 0; i < 8; i++) {
        const b = (i / 8) * Math.PI * 2;
        ctx.fillRect(3 + Math.cos(b) * 3.6 - 0.5, Math.sin(b) * 3.6 - 0.5, 1, 1);
      }
      ctx.restore();
    }
  }
}
function drawWisp(f) {
  const a = f.fade,
    bob = Math.sin(frame * 0.035 + f.anim) * 1.2,
    x = f.x + 4,
    y = f.y + 4 + bob,
    pul = 0.9 + Math.sin(frame * 0.05 + f.anim) * 0.1;
  // a soft trail of fading light
  (f.trail || []).forEach((q, i) => {
    const k = 1 - i / 7;
    ctx.fillStyle = `rgba(140,225,255,${(0.16 * k * a).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(q[0], q[1] + bob, 2.6 * k + 0.6, 0, 7);
    ctx.fill();
  });
  // halo
  const h = ctx.createRadialGradient(x, y, 0, x, y, 11 * pul);
  h.addColorStop(0, `rgba(190,245,255,${0.45 * a})`);
  h.addColorStop(0.45, `rgba(110,210,255,${0.16 * a})`);
  h.addColorStop(1, 'rgba(80,180,255,0)');
  ctx.fillStyle = h;
  ctx.beginPath();
  ctx.arc(x, y, 11 * pul, 0, 7);
  ctx.fill();
  // flame-like body: a teardrop that leans against its motion
  const lean = clamp(-f.vx * 2.5, -2.5, 2.5);
  ctx.fillStyle = `rgba(200,248,255,${0.9 * a})`;
  ctx.beginPath();
  ctx.moveTo(x + lean, y - 7);
  ctx.quadraticCurveTo(x + 4.2, y - 1, x, y + 3.8);
  ctx.quadraticCurveTo(x - 4.2, y - 1, x + lean, y - 7);
  ctx.fill();
  const c = ctx.createRadialGradient(x, y, 0, x, y, 3);
  c.addColorStop(0, `rgba(255,255,255,${a})`);
  c.addColorStop(1, `rgba(150,230,255,${0.6 * a})`);
  ctx.fillStyle = c;
  ctx.beginPath();
  ctx.arc(x, y, 2.8, 0, 7);
  ctx.fill();
  // eyes that watch you when you are near
  if (player && Math.hypot(player.x - f.x, player.y - f.y) < 4 * TILE_SIZE && f.st === 'drift') {
    const lx = clamp((player.x - f.x) / 40, -0.8, 0.8),
      blink = ((frame + f.anim * 7) | 0) % 200 < 6;
    ctx.fillStyle = `rgba(20,50,80,${0.85 * a})`;
    if (blink) {
      ctx.fillRect(x - 2.2 + lx, y, 1.6, 0.6);
      ctx.fillRect(x + 0.8 + lx, y, 1.6, 0.6);
    } else {
      ctx.fillRect(x - 2 + lx, y - 0.8, 1.2, 1.6);
      ctx.fillRect(x + 1 + lx, y - 0.8, 1.2, 1.6);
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
function extraEyes(f) {
  if (f.type === 'bat' && f.st !== 'sleep') {
    const x = Math.round(f.x + f.w / 2),
      y = Math.round(f.y) + 3;
    ctx.fillStyle = 'rgba(255,60,50,.9)';
    ctx.fillRect(x - 1, y, 1, 1);
    ctx.fillRect(x + 1, y, 1, 1);
  } else if (f.type === 'mimic' && f.st === 'awake') {
    ctx.fillStyle = 'rgba(255,90,58,.9)';
    ctx.fillRect(f.x + (f.face > 0 ? 8 : 3), f.y + 1, 1, 1);
  }
}
