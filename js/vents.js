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
// The middle of the tile side that a vent or tentacle is set into (sx/sy point at the solid tile).
// For a vent this is its mouth, for a tentacle its root.
function surfaceAnchor(deco) {
  const x = deco.tx * TILE_SIZE,
    y = deco.ty * TILE_SIZE;
  return deco.sx < 0
    ? [x, y + 8]
    : deco.sx > 0
      ? [x + 16, y + 8]
      : deco.sy < 0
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

// Vents appear from the second layer (and in the void): more in hot places, fewer in cold ones,
// at least VENT_SPACING tiles apart counted along the grid. A share of them are strong. Each first
// rests for a random time; the steam reaches a few tiles.
const VENTS_FIRST_LAYER = 2;
const VENTS = 3;
const HOT_VENTS = 6;
const COLD_VENTS = 2;
const EXTRA_VENTS = 2;
const VENT_TRIES = 2500;
const VENT_SPACING = 6;
const STRONG_VENT_CHANCE = 0.35;
const VENT_FIRST_REST_MIN = 60;
const VENT_FIRST_REST_MAX = 400;
const WEAK_VENT_REACH = 3.5 * TILE_SIZE;
const STRONG_VENT_REACH = 6 * TILE_SIZE;
function spawnVents(layer, gen) {
  const { randomInt, random, shaftBottom } = gen;
  if (layer < VENTS_FIRST_LAYER && !inVoid) return;
  const ventCount =
    biome === 'hot'
      ? HOT_VENTS + randomInt(0, EXTRA_VENTS)
      : biome === 'cold'
        ? COLD_VENTS
        : VENTS + randomInt(0, EXTRA_VENTS);
  placeAtRandomTiles(
    gen,
    {
      count: ventCount,
      attempts: VENT_TRIES,
      columns: [2, MAP_WIDTH - 3],
      rows: [Math.max(3, shaftBottom), MAP_HEIGHT - 3],
    },
    (x, y) => {
      if (grid[tileIndex(x, y)] !== AIR || protectedTiles[tileIndex(x, y)] || isWater(x, y)) return false;
      const vent = ventOnNearbySurface(x, y, random());
      if (!vent || !hasRoomToBlow(vent)) return false;
      if (
        decos.some(deco => deco.k === 'vent' && Math.abs(deco.tx - x) + Math.abs(deco.ty - y) < VENT_SPACING)
      )
        return false;
      vent.strong = random() < STRONG_VENT_CHANCE;
      vent.t = randomInt(VENT_FIRST_REST_MIN, VENT_FIRST_REST_MAX);
      vent.st = 'rest';
      vent.len = vent.strong ? STRONG_VENT_REACH : WEAK_VENT_REACH;
      decos.push(vent);
      return true;
    }
  );
}
// A vent set into the floor, a wall or the ceiling next to (x, y): floors are the most common, then
// walls, then ceilings. `pick` is a random number from 0 to 1. Null if there is no surface to use.
const FLOOR_VENT_BELOW = 0.55;
const WALL_VENT_BELOW = 0.85;
function ventOnNearbySurface(x, y, pick) {
  let supportX = 0,
    supportY = 0;
  if (pick < FLOOR_VENT_BELOW && isSolid(x, y + 1)) supportY = 1;
  else if (pick < WALL_VENT_BELOW && (isSolid(x - 1, y) || isSolid(x + 1, y)))
    supportX = isSolid(x - 1, y) ? -1 : 1;
  else if (isSolid(x, y - 1)) supportY = -1;
  else return null;
  return { tx: x, ty: y, k: 'vent', sx: supportX, sy: supportY };
}
// At least VENT_MIN_ROOM open tiles in the direction the steam blows (counting the vent's own tile).
const VENT_MIN_ROOM = 3;
function hasRoomToBlow(vent) {
  const [dx, dy] = ventDir(vent);
  let room = 0;
  for (let k = 0; k <= VENT_MIN_ROOM; k++) {
    if (grid[tileIndex(vent.tx + dx * k, vent.ty + dy * k)] !== AIR) break;
    room++;
  }
  return room >= VENT_MIN_ROOM;
}
// The area the steam covers: from the mouth out to the vent's reach, VENT_STEAM_WIDTH px wide.
const VENT_STEAM_WIDTH = 12;
function ventBox(vent) {
  const [mouthX, mouthY] = surfaceAnchor(vent),
    [dx, dy] = ventDir(vent),
    reach = vent.len,
    width = VENT_STEAM_WIDTH;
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
const STRONG_VENT_SHAKE = 3;
function ventWarn(vent) {
  const [mouthX, mouthY] = surfaceAnchor(vent),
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
    if (vent.strong) shake = Math.max(shake, STRONG_VENT_SHAKE);
  }
}
// Steam pours out, pushing or launching the player and blowing loose rocks about.
// Steam pushes stones a little each step.
const VENT_STONE_PUSH = 0.3;
// After blowing a vent rests the first value plus up to the spread.
const WEAK_VENT_REST = 180;
const WEAK_VENT_REST_SPREAD = 240;
const STRONG_VENT_REST = 260;
const STRONG_VENT_REST_SPREAD = 260;
function ventBlast(vent) {
  const [mouthX, mouthY] = surfaceAnchor(vent),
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
      rock.vx = (rock.vx || 0) + dx * VENT_STONE_PUSH;
      rock.vy = (rock.vy || 0) + dy * VENT_STONE_PUSH;
    }
  if (vent.t <= 0) {
    vent.st = 'rest';
    vent.t = vent.strong
      ? STRONG_VENT_REST + Math.random() * STRONG_VENT_REST_SPREAD
      : WEAK_VENT_REST + Math.random() * WEAK_VENT_REST_SPREAD;
  }
}
// A strong vent throws the player once per blast; the fall that follows does no harm.
// A launch up or down keeps some of the player's own sideways speed; one from a wall also lifts
// them a little. The launch carries past the normal top speed for a while.
const LAUNCH_KEEP_SIDEWAYS = 0.3;
const WALL_LAUNCH_LIFT = 3.4;
const VERTICAL_LAUNCH_STEPS = 40;
const WALL_LAUNCH_STEPS = 34;
function launchPlayerWithSteam(dx, dy) {
  player.climb = null;
  player.vx = dx * STRONG_LAUNCH_SIDEWAYS + (dy ? player.vx * LAUNCH_KEEP_SIDEWAYS : 0);
  player.vy = dy ? dy * STRONG_LAUNCH_VERTICAL : -WALL_LAUNCH_LIFT;
  player.safeFall = true;
  player.peak = player.y;
  player.launch = dy ? VERTICAL_LAUNCH_STEPS : WALL_LAUNCH_STEPS;
  sfx.jump && sfx.jump();
  floatText(player.x + player.w / 2, player.y - 8, inLanguage('Whoosh!', 'Fiuuh!'), '#e8f0f8');
}
// A weak vent pushes the player along while they stand in the steam.
// A weak vent pushes sideways up to a top speed, lifts the player (at least a little, at most a
// lot) or presses them down.
const STEAM_SIDE_PUSH = 0.45;
const STEAM_MAX_SIDE_SPEED = 3.2;
const STEAM_LIFT = 0.55;
const STEAM_MIN_RISE_SPEED = 0.4;
const STEAM_MAX_RISE_SPEED = 3.8;
const STEAM_PRESS_DOWN = 0.4;
const STEAM_MAX_PRESS_SPEED = 5;
function pushPlayerWithSteam(dx, dy) {
  player.vx = clamp(player.vx + dx * STEAM_SIDE_PUSH, -STEAM_MAX_SIDE_SPEED, STEAM_MAX_SIDE_SPEED);
  if (dy < 0)
    player.vy = Math.max(Math.min(player.vy - STEAM_LIFT, -STEAM_MIN_RISE_SPEED), -STEAM_MAX_RISE_SPEED);
  else if (dy > 0) applyGravity(player, STEAM_PRESS_DOWN, STEAM_MAX_PRESS_SPEED);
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
    const mouthY = dy < 0 ? y + 13 : y;
    fillRect(x + 3, mouthY, 10, 3, rim);
    fillRect(x + 5, mouthY + (dy < 0 ? 1 : 0), 6, 2, dark);
    if (vent.strong) {
      fillRect(x + 2, mouthY + (dy < 0 ? 2 : 0), 1, 1, rim);
      fillRect(x + 13, mouthY + (dy < 0 ? 2 : 0), 1, 1, rim);
    }
    if (warn) fillRect(x + 6, mouthY + (dy < 0 ? 0 : 2), 4, 1, 'rgba(255,255,255,.6)');
  } else {
    const mouthX = dx > 0 ? x : x + 13;
    fillRect(mouthX, y + 3, 3, 10, rim);
    fillRect(mouthX + (dx > 0 ? 0 : 1), y + 5, 2, 6, dark);
    if (vent.strong) {
      fillRect(mouthX, y + 2, 1, 1, rim);
      fillRect(mouthX, y + 13, 1, 1, rim);
    }
    if (warn) fillRect(mouthX + (dx > 0 ? 2 : 0), y + 6, 1, 4, 'rgba(255,255,255,.6)');
  }
  if (vent.st === 'blast') {
    const box = ventBox(vent),
      strength = Math.min(1, vent.t / 12),
      gradient = dx
        ? ctx.createLinearGradient(dx > 0 ? box.x : box.x + box.w, 0, dx > 0 ? box.x + box.w : box.x, 0)
        : ctx.createLinearGradient(0, dy > 0 ? box.y : box.y + box.h, 0, dy > 0 ? box.y + box.h : box.y);
    gradient.addColorStop(0, `rgba(245,248,252,${0.55 * strength})`);
    gradient.addColorStop(1, 'rgba(245,248,252,0)');
    ctx.fillStyle = gradient;
    const wobble = Math.sin(frame * 0.4) * 1.5;
    ctx.beginPath();
    if (dx) {
      ctx.moveTo(box.x + (dx > 0 ? 0 : box.w), box.y + box.h / 2 - 3);
      ctx.lineTo(box.x + (dx > 0 ? box.w : 0), box.y - 3 + wobble);
      ctx.lineTo(box.x + (dx > 0 ? box.w : 0), box.y + box.h + 3 - wobble);
      ctx.lineTo(box.x + (dx > 0 ? 0 : box.w), box.y + box.h / 2 + 3);
    } else {
      ctx.moveTo(box.x + box.w / 2 - 3, box.y + (dy > 0 ? 0 : box.h));
      ctx.lineTo(box.x - 3 + wobble, box.y + (dy > 0 ? box.h : 0));
      ctx.lineTo(box.x + box.w + 3 - wobble, box.y + (dy > 0 ? box.h : 0));
      ctx.lineTo(box.x + box.w / 2 + 3, box.y + (dy > 0 ? 0 : box.h));
    }
    ctx.fill();
  }
}
Object.assign(DECO_DRAWERS, { vent: drawVent });
