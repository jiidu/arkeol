/*
  Arkeol v0.3.5 · Copyright (C) 2026 JP Hakoluoto
  Free software under the GNU GPL v3 or later, with an attribution term (see LICENSE and NOTICE).
  vents.js – steam vents in floors, walls and ceilings; the strong ones throw you through the air
*/
'use strict';
Object.assign(sfx, {
  ventHiss: () => {
    noise(0.5, 0.035, 5200, 'highpass');
  },
  ventBlast: () => {
    noise(0.9, 0.07, 2600, 'highpass');
    noise(0.6, 0.05, 700, 'bandpass');
  },
  ventBoom: () => {
    noise(1.1, 0.11, 1800, 'highpass');
    tone(70, 0.5, 'sawtooth', 0.05, -30);
    noise(0.7, 0.08, 300, 'lowpass');
  },
});

/* direction the steam blows: away from the surface the vent sits in */
const ventDir = vent => (vent.sx < 0 ? [1, 0] : vent.sx > 0 ? [-1, 0] : vent.sy < 0 ? [0, 1] : [0, -1]);
function ventMouth(vent) {
  const x = vent.tx * TILE_SIZE,
    y = vent.ty * TILE_SIZE;
  return vent.sx < 0
    ? [x, y + 8]
    : vent.sx > 0
      ? [x + 16, y + 8]
      : vent.sy < 0
        ? [x + 8, y]
        : [x + 8, y + 16];
}

// A vent waits, hisses a warning, then blows steam for a while.
const VENT_WARNING_STEPS = 50;
const WEAK_BLAST_STEPS = 70;
const STRONG_BLAST_STEPS = 46;
// A strong vent launches the player this fast; weak ones only push.
const STRONG_LAUNCH_SIDEWAYS = 6.5;
const STRONG_LAUNCH_VERTICAL = 9.5;

function spawnVents(layer, gen) {
  const { randomInt, random, shaftBottom } = gen;
  if (layer < 2 && !inVoid) return;
  const ventCount = biome === 'hot' ? 6 + randomInt(0, 2) : biome === 'cold' ? 2 : 3 + randomInt(0, 2);
  placeAtRandomTiles(
    gen,
    {
      count: ventCount,
      attempts: 2500,
      columns: [2, MAP_WIDTH - 3],
      rows: [Math.max(3, shaftBottom), MAP_HEIGHT - 3],
    },
    (x, y) => {
      if (grid[tileIndex(x, y)] !== AIR || protectedTiles[tileIndex(x, y)] || isWater(x, y)) return false;
      const vent = ventOnNearbySurface(x, y, random());
      if (!vent || !hasRoomToBlow(vent)) return false;
      if (decos.some(deco => deco.k === 'vent' && Math.abs(deco.tx - x) + Math.abs(deco.ty - y) < 6))
        return false;
      vent.strong = random() < 0.35;
      vent.t = randomInt(60, 400);
      vent.st = 'rest';
      vent.len = (vent.strong ? 6 : 3.5) * TILE_SIZE;
      decos.push(vent);
      return true;
    }
  );
}
// A vent set into the floor, a wall or the ceiling next to (x, y): floors are the most common, then
// walls, then ceilings. `pick` is a random number from 0 to 1. Null if there is no surface to use.
function ventOnNearbySurface(x, y, pick) {
  let supportX = 0,
    supportY = 0;
  if (pick < 0.55 && isSolid(x, y + 1)) supportY = 1;
  else if (pick < 0.85 && (isSolid(x - 1, y) || isSolid(x + 1, y))) supportX = isSolid(x - 1, y) ? -1 : 1;
  else if (isSolid(x, y - 1)) supportY = -1;
  else return null;
  return { tx: x, ty: y, k: 'vent', sx: supportX, sy: supportY };
}
// At least three open tiles in the direction the steam blows.
function hasRoomToBlow(vent) {
  const [dx, dy] = ventDir(vent);
  let room = 0;
  for (let k = 0; k < 4; k++) {
    if (grid[tileIndex(vent.tx + dx * k, vent.ty + dy * k)] !== AIR) break;
    room++;
  }
  return room >= 3;
}
// The area the steam covers: from the mouth out to the vent's reach, 12 px wide.
function ventBox(vent) {
  const [mouthX, mouthY] = ventMouth(vent),
    [dx, dy] = ventDir(vent),
    reach = vent.len,
    width = 12;
  return dx
    ? { x: dx > 0 ? mouthX : mouthX - reach, y: mouthY - width / 2, w: reach, h: width }
    : { x: mouthX - width / 2, y: dy > 0 ? mouthY : mouthY - reach, w: width, h: reach };
}
function updateVents() {
  if (!player) return;
  for (const deco of decos) {
    if (deco.k !== 'vent' || deco.dead) continue;
    deco.t--;
    if (deco.st === 'rest') {
      if (deco.t <= 0) {
        deco.st = 'warn';
        deco.t = VENT_WARNING_STEPS;
        if (isNearPlayer(deco)) sfx.ventHiss();
      }
    } else if (deco.st === 'warn') ventWarn(deco);
    else ventBlast(deco);
  }
}
// Whether a vent is within about a screen of the player, close enough to be heard.
function isNearPlayer(vent) {
  return (
    Math.abs(vent.tx * TILE_SIZE - player.x) < viewWidth &&
    Math.abs(vent.ty * TILE_SIZE - player.y) < viewHeight
  );
}
// Wisps of steam, then the blast starts.
function ventWarn(vent) {
  const [mouthX, mouthY] = ventMouth(vent),
    [dx, dy] = ventDir(vent);
  if (frame % 5 === 0)
    parts.push({
      x: mouthX + rand(-2, 2),
      y: mouthY + rand(-2, 2),
      vx: dx * 0.4 + rand(-0.15, 0.15),
      vy: dy * 0.4 - 0.15,
      life: 30,
      max: 30,
      col: 'rgba(235,240,245,.5)',
      g: -0.003,
      sz: 1,
    });
  if (vent.t > 0) return;
  vent.st = 'blast';
  vent.t = vent.strong ? STRONG_BLAST_STEPS : WEAK_BLAST_STEPS;
  vent.hit = false;
  if (isNearPlayer(vent)) {
    vent.strong ? sfx.ventBoom() : sfx.ventBlast();
    if (vent.strong) shake = Math.max(shake, 3);
  }
}
// Steam pours out, pushing or launching the player and blowing loose rocks about.
function ventBlast(vent) {
  const [mouthX, mouthY] = ventMouth(vent),
    [dx, dy] = ventDir(vent);
  for (let i = 0; i < (vent.strong ? 4 : 2); i++) {
    const speed = (vent.strong ? 3.2 : 2) * (0.7 + Math.random() * 0.5);
    parts.push({
      x: mouthX + rand(-3, 3) * (dy ? 1 : 0.3),
      y: mouthY + rand(-3, 3) * (dx ? 1 : 0.3),
      vx: dx * speed + rand(-0.35, 0.35),
      vy: dy * speed + rand(-0.35, 0.35) - 0.05,
      life: 22 + Math.random() * 16,
      max: 38,
      col: pickRandom(['rgba(240,244,248,.75)', 'rgba(220,228,236,.6)', 'rgba(255,255,255,.85)']),
      g: -0.004,
      sz: 2,
    });
  }
  const box = ventBox(vent);
  if (state === 'play' && !player.dead && overlap(player, box)) {
    if (!vent.strong) pushPlayerWithSteam(dx, dy);
    else if (!vent.hit) {
      vent.hit = true;
      launchPlayerWithSteam(dx, dy);
    }
  }
  for (const rock of rocks)
    if (overlap(rock, box)) {
      rock.vx = (rock.vx || 0) + dx * 0.3;
      rock.vy = (rock.vy || 0) + dy * 0.3;
    }
  if (vent.t <= 0) {
    vent.st = 'rest';
    vent.t = vent.strong ? 260 + Math.random() * 260 : 180 + Math.random() * 240;
  }
}
// A strong vent throws the player once per blast; the fall that follows does no harm.
function launchPlayerWithSteam(dx, dy) {
  player.climb = null;
  player.vx = dx * STRONG_LAUNCH_SIDEWAYS + (dy ? player.vx * 0.3 : 0);
  player.vy = dy ? dy * STRONG_LAUNCH_VERTICAL : -3.4;
  player.safeFall = true;
  player.peak = player.y;
  player.launch = dy ? 40 : 34;
  sfx.jump && sfx.jump();
  floatText(player.x + player.w / 2, player.y - 8, inLanguage('Whoosh!', 'Fiuuh!'), '#e8f0f8');
}
// A weak vent pushes the player along while they stand in the steam.
function pushPlayerWithSteam(dx, dy) {
  player.vx = clamp(player.vx + dx * 0.45, -3.2, 3.2);
  if (dy < 0) player.vy = Math.max(Math.min(player.vy - 0.55, -0.4), -3.8);
  else if (dy > 0) player.vy = Math.min(player.vy + 0.4, 5);
}

function drawVent(vent) {
  const x = vent.tx * TILE_SIZE,
    y = vent.ty * TILE_SIZE,
    hot = biome === 'hot',
    rim = hot ? '#c8a83a' : '#8a8c96',
    dark = '#120c0e',
    [dx, dy] = ventDir(vent),
    warn = vent.st === 'warn' ? (frame >> 2) % 2 : 0;
  if (dy) {
    const yy = dy < 0 ? y + 13 : y;
    fillRect(x + 3, yy, 10, 3, rim);
    fillRect(x + 5, yy + (dy < 0 ? 1 : 0), 6, 2, dark);
    if (vent.strong) {
      fillRect(x + 2, yy + (dy < 0 ? 2 : 0), 1, 1, rim);
      fillRect(x + 13, yy + (dy < 0 ? 2 : 0), 1, 1, rim);
    }
    if (warn) fillRect(x + 6, yy + (dy < 0 ? 0 : 2), 4, 1, 'rgba(255,255,255,.6)');
  } else {
    const xx = dx > 0 ? x : x + 13;
    fillRect(xx, y + 3, 3, 10, rim);
    fillRect(xx + (dx > 0 ? 0 : 1), y + 5, 2, 6, dark);
    if (vent.strong) {
      fillRect(xx, y + 2, 1, 1, rim);
      fillRect(xx, y + 13, 1, 1, rim);
    }
    if (warn) fillRect(xx + (dx > 0 ? 2 : 0), y + 6, 1, 4, 'rgba(255,255,255,.6)');
  }
  if (vent.st === 'blast') {
    const b = ventBox(vent),
      k = Math.min(1, vent.t / 12),
      g = dx
        ? ctx.createLinearGradient(dx > 0 ? b.x : b.x + b.w, 0, dx > 0 ? b.x + b.w : b.x, 0)
        : ctx.createLinearGradient(0, dy > 0 ? b.y : b.y + b.h, 0, dy > 0 ? b.y + b.h : b.y);
    g.addColorStop(0, `rgba(245,248,252,${0.55 * k})`);
    g.addColorStop(1, 'rgba(245,248,252,0)');
    ctx.fillStyle = g;
    const wob = Math.sin(frame * 0.4) * 1.5;
    ctx.beginPath();
    if (dx) {
      ctx.moveTo(b.x + (dx > 0 ? 0 : b.w), b.y + b.h / 2 - 3);
      ctx.lineTo(b.x + (dx > 0 ? b.w : 0), b.y - 3 + wob);
      ctx.lineTo(b.x + (dx > 0 ? b.w : 0), b.y + b.h + 3 - wob);
      ctx.lineTo(b.x + (dx > 0 ? 0 : b.w), b.y + b.h / 2 + 3);
    } else {
      ctx.moveTo(b.x + b.w / 2 - 3, b.y + (dy > 0 ? 0 : b.h));
      ctx.lineTo(b.x - 3 + wob, b.y + (dy > 0 ? b.h : 0));
      ctx.lineTo(b.x + b.w + 3 - wob, b.y + (dy > 0 ? b.h : 0));
      ctx.lineTo(b.x + b.w / 2 + 3, b.y + (dy > 0 ? 0 : b.h));
    }
    ctx.fill();
  }
}
