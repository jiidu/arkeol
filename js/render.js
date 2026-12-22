/*
  Arkeol v0.3.5 · Copyright (C) 2026 JP Hakoluoto
  Free software under the GNU GPL v3 or later, with an attribution term (see LICENSE and NOTICE).
*/
'use strict';
/* =========================================================== render */
function fillRect(x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}
function stepDust(walker) {
  const footTileX = Math.floor((walker.x + walker.w / 2) / TILE_SIZE),
    footTileY = Math.floor((walker.y + walker.h + 2) / TILE_SIZE),
    tile = tileAt(footTileX, footTileY);
  const colors =
    tile === SAND
      ? ['#e4d0a0', '#d0b886']
      : tile === ICE || biome === 'cold'
        ? ['#ffffff', '#cfe8f8']
        : tile === DIRT
          ? biome === 'moss'
            ? ['#6a9a3e', '#7a5a3a']
            : ['#8c6a4a', '#6b5038']
          : tile === BRICK || tile === SHOP_WALL || tile === GLYPH
            ? ['#c08a5a', '#9a6a40']
            : tile === WATER
              ? ['#cfeaff', '#9fd3f5']
              : ['#a8a8b0', '#8a8a94'];
  const puffCount = tile === SAND ? 4 : Math.abs(walker.vx) > 1.6 ? 3 : 2;
  for (let i = 0; i < puffCount; i++)
    parts.push({
      x: walker.x + walker.w / 2 - walker.face * rand(2, 5),
      y: walker.y + walker.h - 1,
      vx: -walker.face * rand(0.1, 0.5),
      vy: -rand(0.15, 0.5),
      life: (14 + Math.random() * 8) | 0,
      max: 22,
      col: pickRandom(colors),
      g: 0.02,
      sz: 1,
    });
}
// Leg positions while running, one row per animation frame: back leg x shift, back leg lift,
// front leg x shift, front leg lift, body bob.
const RUN_FRAMES = [
  [-2, 0, 2, 0, 0],
  [-1, 1, 1, 0, 0],
  [0, 2, 0, 0, -1],
  [2, 0, -2, 0, 0],
  [1, 0, -1, 1, 0],
  [0, 0, 0, 2, -1],
];
// A landing faster than this squashes the player for a moment and kicks up dust.
const HARD_LANDING_SPEED = 3.2;
const BREATH_BUBBLES = 5;

function drawPlayer(figure = player) {
  const look = currentLook(),
    moving = figure.onGround && Math.abs(figure.vx) > 0.3;
  // blink while invulnerable after a hit
  if (figure.inv > 0 && !figure.dead && (frame >> 2) % 2) return;
  ctx.save();
  ctx.translate(Math.round(figure.x + figure.w / 2), Math.round(figure.y + figure.h));
  if (figure.face < 0) ctx.scale(-1, 1);
  if (figure.dead) {
    ctx.rotate(Math.PI / 2);
    ctx.translate(-6, -4);
  }
  const climbing = !!figure.climb;
  const running = updatePlayerPose(figure, climbing);
  const { bob, lean } = drawPlayerLegs(figure, look, climbing, running);
  ctx.save();
  ctx.translate(lean, bob);
  drawPlayerBodyAndHead(figure, look, moving);
  drawPlayerHand(figure, sleeveC(look));
  ctx.restore();
  ctx.restore();
  if (figure.breath < figure.maxBreath && !figure.dead) drawBreathBubbles(figure);
}
// Advances the run phase, the idle timer and the squash after a hard landing; returns whether running.
function updatePlayerPose(figure, climbing) {
  const running = figure.onGround && Math.abs(figure.vx) > 0.3 && !climbing && !figure.dead;
  if (running) figure.runPh = (figure.runPh || 0) + Math.min(0.2, 0.07 + Math.abs(figure.vx) * 0.07);
  else figure.runPh = 0;
  if (figure.onGround && !running && !figure.swing && !figure.drilling)
    figure.idleT = (figure.idleT || 0) + 1;
  else figure.idleT = 0;
  // only the real player lands; the wardrobe preview is drawn with a stand-in
  if (figure === player) {
    if (!figure.onGround && !climbing) {
      figure._air = 1;
      figure._lvy = figure.vy;
    } else if (figure._air) {
      figure._air = 0;
      if (figure._lvy > HARD_LANDING_SPEED) {
        figure.squash = 8;
        particle(figure.x + figure.w / 2, figure.y + figure.h, ['#8a7a66', '#6b5a4c'], 6, 1.2, 18, 0.05, 1);
      }
    }
  }
  if (figure.squash > 0) figure.squash--;
  return running;
}
// Draws both legs for the current pose; returns how much the body above them bobs and leans.
function drawPlayerLegs(figure, look, climbing, running) {
  const bootColor = figure.softBoots ? '#efe8dc' : '#1e1610',
    farLegColor = shade(look.pc, -0.32);
  const leg = (x, lift, color) => {
    fillRect(x, -5, 3, 5 - lift, color);
    fillRect(x, -1 - lift, 4, 1, bootColor);
    // spring boots show a steel sole
    if (figure.jumpV > 6 && !lift) fillRect(x, 0, 2, 1, '#b9c3cc');
  };
  let bob = 0,
    lean = 0;
  if (figure.dead) {
    leg(-4, 0, farLegColor);
    leg(1, 0, look.pc);
  } else if (climbing) {
    const step = Math.floor(figure.y / 5) % 2;
    fillRect(-4, -5 - step, 3, 5, '#4b3628');
    fillRect(1, -6 + step, 3, 5, '#4b3628');
    fillRect(-4, -1 - step, 3, 1, '#2a1e16');
    fillRect(1, -2 + step, 3, 1, '#2a1e16');
  } else if (!figure.onGround) {
    if (figure.vy < -0.5) {
      leg(-5, 2, farLegColor);
      leg(2, 3, look.pc);
      bob = -1;
    } else if (figure.vy > 1.5) {
      leg(-5, 0, farLegColor);
      leg(2, 1, look.pc);
    } else {
      leg(-4, 1, farLegColor);
      leg(1, 2, look.pc);
    }
  } else if (figure.squash > 0) {
    leg(-5, 1, farLegColor);
    leg(2, 1, look.pc);
    bob = figure.squash > 3 ? 2 : 1;
  } else if (running) {
    const frameIndex = Math.floor(figure.runPh) % RUN_FRAMES.length,
      [backShift, backLift, frontShift, frontLift, runBob] = RUN_FRAMES[frameIndex];
    leg(-3 + backShift, backLift, farLegColor);
    leg(0 + frontShift, frontLift, look.pc);
    bob = runBob;
    lean = Math.abs(figure.vx) > 1.7 ? 1 : 0;
    // dust when a foot comes down
    if (figure === player && frameIndex !== figure._rk && (frameIndex === 0 || frameIndex === 3))
      stepDust(figure);
    figure._rk = frameIndex;
  } else {
    // a long idle starts a foot tapping
    const tap = figure.idleT > 300 && frame % 34 < 5;
    leg(-4, 0, farLegColor);
    leg(1, tap ? 1 : 0, look.pc);
    bob = Math.floor(frame / 38) % 2;
  }
  return { bob, lean };
}
// Torso, backpack, face and what the wardrobe puts on them.
function drawPlayerBodyAndHead(figure, look, moving) {
  drawTop(look, moving);
  fillRect(-7, -10, 3, 5, '#7a4f2a');
  fillRect(-7, -10, 3, 1, '#9a6a3a');
  drawHairBack(look);
  fillRect(-4, -15, 8, 4, look.sk);
  const blink = !figure.dead && (frame + (figure === player ? 0 : 50)) % 210 < 5,
    glanceBack = figure.idleT > 200 && frame % 300 < 90 ? -1 : 0;
  if (figure.dead) fillRect(1, -13, 3, 1, '#1a1410');
  else if (blink) fillRect(2 + glanceBack, -13, 1, 1, '#1a1410');
  else fillRect(2 + glanceBack, -14, 1, 2, '#1a1410');
  fillRect(3, -12, 1, 1, look.body === 'f' ? '#c8706a' : shade(look.sk, -0.15));
  if (look.body === 'f' && !figure.dead) fillRect(3, -15, 1, 1, '#1a1410');
  drawNeck(look, moving);
  drawHat(look);
}
// The arm and whatever it holds, turned towards the aim.
function drawPlayerHand(figure, sleeveColor) {
  ctx.save();
  ctx.translate(1, -9);
  const facingAim = figure.face > 0 ? figure.aimAng : Math.PI - figure.aimAng;
  const aimAngle = clamp(Math.atan2(Math.sin(facingAim), Math.cos(facingAim)), -1.55, 1.55);
  if (figure.drilling) {
    ctx.rotate(aimAngle + Math.sin(frame * 1.3) * 0.05);
    drawHeldDrill(figure, sleeveColor);
  } else if (figure.whip > 0) {
    drawWhipCrack(figure, sleeveColor);
  } else if (figure.swing > 0) {
    const swingProgress = (12 - figure.swing) / 12;
    // the swing sweeps from 1.7 rad behind the aim to 0.4 rad past it
    const swingAngle = -1.7 + swingProgress * 2.1;
    ctx.rotate(aimAngle + swingAngle);
    drawPickaxe(figure, sleeveColor);
  } else if (figure.slot === 1 && currentWeapon() && currentWeapon() !== 'whip') {
    ctx.rotate(aimAngle);
    fillRect(0, -1, 3, 3, sleeveColor);
    drawHeldWeapon(figure, currentWeapon());
  } else if (figure.slot === 2 && figure.rod) {
    drawFishingRod(sleeveColor);
  } else {
    // the pickaxe rests on the shoulder, following the aim a little
    ctx.rotate(clamp(aimAngle * 0.85 + 0.45, -1.2, 1.6));
    drawPickaxe(figure, sleeveColor);
  }
  ctx.restore();
}
function drawHeldDrill(figure, sleeveColor) {
  const body = figure.drill > 2 ? '#c8d0dc' : figure.drill > 1 ? '#7a5a20' : '#5e6670',
    tip = figure.drill > 2 ? '#7ff0ff' : figure.drill > 1 ? '#f2c84b' : '#b9c3cc';
  fillRect(0, -2, 3, 3, sleeveColor);
  fillRect(3, -2, 6, 4, body);
  fillRect(3, -2, 6, 1, '#c8d0d8');
  ctx.fillStyle = tip;
  ctx.beginPath();
  ctx.moveTo(9, -2.5);
  ctx.lineTo(14, 0);
  ctx.lineTo(9, 2.5);
  ctx.fill();
  // the grooves on the bit turn
  ctx.fillStyle = '#6b747d';
  const spin = frame % 3;
  for (let groove = 0; groove < 2; groove++) ctx.fillRect(10 + groove * 2 + spin * 0.6, -1, 1, 2);
  fillRect(4, 1, 2, 1, '#d24a2e');
}
function drawWhipCrack(figure, sleeveColor) {
  const progress = (10 - figure.whip) / 10;
  fillRect(0, -1, 3, 3, sleeveColor);
  fillRect(2, -1, 3, 2, '#4b3628');
  ctx.strokeStyle = '#8a5f34';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(4, 0);
  ctx.quadraticCurveTo(12, -10 + progress * 14, 6 + progress * 22, -4 + progress * 6);
  ctx.stroke();
}
function drawPickaxe(figure, sleeveColor) {
  const head = figure.pick > 1 ? '#43c9e6' : '#9aa3ad';
  fillRect(0, -1, 3, 3, sleeveColor);
  fillRect(2, -0.5, 8, 1.6, '#8a5f34');
  fillRect(8, -4, 2, 8, head);
  fillRect(7, -4, 1, 1, '#e3f6ff');
  fillRect(7, 3, 1, 1, '#e3f6ff');
}
function drawFishingRod(sleeveColor) {
  fillRect(0, -1, 3, 3, sleeveColor);
  ctx.strokeStyle = '#8a5f34';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(2, 0);
  ctx.lineTo(13, -13);
  ctx.stroke();
  fillRect(3, -2, 2, 2, '#5e6670');
}
// A ranged weapon in the hand; a loaded arrow or the muzzle flash shows from its cooldown.
function drawHeldWeapon(figure, weapon) {
  if (DEMON_DRAW[weapon]) DEMON_DRAW[weapon](figure);
  else if (weapon === 'bow') {
    ctx.strokeStyle = '#8a5f34';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(3, 0, 6, -1.25, 1.25);
    ctx.stroke();
    ctx.strokeStyle = '#d8d0bc';
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(4.9, -5.7);
    ctx.lineTo(figure.wcd > 20 ? 4.9 : 2, 0);
    ctx.lineTo(4.9, 5.7);
    ctx.stroke();
    if (figure.wcd <= 20 && figure.arrows > 0) fillRect(2, -0.5, 8, 1, '#b58b4c');
  } else if (weapon === 'xbow') {
    fillRect(1, -1, 10, 2, '#7a4a24');
    fillRect(9, -5, 2, 10, '#5e6670');
    fillRect(2, 1, 2, 2, '#5e3618');
    if (figure.wcd <= 30 && figure.arrows > 0) fillRect(4, -2, 7, 1, '#b58b4c');
  } else if (weapon === 'pistol') {
    fillRect(2, -1, 7, 2, '#3d3f48');
    fillRect(2, 0, 2, 3, '#5e3618');
    fillRect(8, -1, 1, 1, '#7a7e8a');
    if (figure.wcd > 12) fillRect(9, -2, 3, 3, '#ffd27a');
  } else {
    fillRect(2, -1, 11, 2, '#3d3f48');
    fillRect(1, 0, 4, 3, '#7a4a24');
    if (figure.wcd > 40) fillRect(13, -2, 3, 4, '#ffd27a');
  }
}
// Air left under water, shown as a row of bubbles above the head.
function drawBreathBubbles(figure) {
  const bubblesLeft = Math.ceil((figure.breath / figure.maxBreath) * BREATH_BUBBLES);
  for (let i = 0; i < BREATH_BUBBLES; i++) {
    ctx.fillStyle = i < bubblesLeft ? 'rgba(190,230,255,.9)' : 'rgba(190,230,255,.2)';
    ctx.beginPath();
    ctx.arc(figure.x - 3 + i * 4, figure.y - 12, 1.5, 0, 7);
    ctx.fill();
  }
}
/* spider: eight jointed legs around a small head and a big striped abdomen */
// A spider: legs behind the body, then the abdomen and the head, in a frame centred on the
// spider and flipped when it hangs upside down or faces left; a hanging spider also shows its thread.
function drawSpider(spider) {
  const jitter = spider.st === 'hang' && spider.dropT > 8 ? (Math.random() - 0.5) * 1.4 : 0;
  ctx.save();
  ctx.translate(Math.round(spider.x + spider.w / 2) + jitter, Math.round(spider.y + spider.h / 2) + 1);
  if (spider.st === 'hang') ctx.scale(1, -1);
  if (spider.face < 0) ctx.scale(-1, 1);
  drawSpiderLegs(spider);
  drawSpiderAbdomen(spider);
  drawSpiderHead(spider);
  ctx.restore();
  if (spider.st === 'hang') drawSpiderThread(spider);
}
// Each leg as [hip x, knee x, knee y, foot x, foot y], front to back.
const SPIDER_LEG_SPANS = [
  [-1, -7, -5, -10, 4],
  [0, -3, -7, -5, 4],
  [2, 3, -7, 4, 4],
  [3, 7, -5, 10, 4],
];
// Four legs on the far side (darker, thinner, a pixel behind) and four on the near side, swinging
// quickly while the spider moves and slowly while it waits.
function drawSpiderLegs(spider) {
  const moving = Math.abs(spider.vx) > 0.2 || (!spider.onGround && spider.st !== 'hang');
  const gaitPhase = spider.anim * (moving ? 0.5 : 0.12);
  for (let side = 0; side < 2; side++) {
    const far = side === 0;
    const offsetX = far ? 1 : 0;
    ctx.strokeStyle = far ? '#14120c' : '#262116';
    ctx.lineWidth = far ? 0.8 : 1.1;
    SPIDER_LEG_SPANS.forEach(([hipX, kneeX, kneeY, footX, footY], i) => {
      const legSwing = Math.sin(gaitPhase + i * 1.7 + side * Math.PI) * (moving ? 1.6 : 0.5);
      ctx.beginPath();
      ctx.moveTo(hipX + offsetX, -1);
      ctx.lineTo(kneeX + offsetX + legSwing * 0.6, kneeY - Math.abs(legSwing) * 0.6 + (far ? 1 : 0));
      ctx.lineTo(footX + offsetX + legSwing, footY + (far ? -0.5 : 0));
      ctx.stroke();
    });
  }
}
// The abdomen with its green markings; it swells and the markings glow while the spider winds up.
function drawSpiderAbdomen(spider) {
  const glow = spider.wind > 0 ? 0.5 + 0.5 * Math.sin(frame * 0.8) : 0,
    windStretch = spider.wind > 0 ? 1 + 0.38 * (1 - spider.wind / 50) + Math.sin(frame * 0.7) * 0.05 : 1;
  ctx.fillStyle = spider.hurt ? '#5a4a3a' : '#2c2a1a';
  ctx.beginPath();
  ctx.ellipse(-4 - (windStretch - 1) * 3, -1, 5.2 * windStretch, 4.2 * windStretch, -0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.08)';
  ctx.beginPath();
  ctx.ellipse(-5, -3, 2.5, 1.3, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = glow ? `rgba(200,255,100,${0.6 + glow * 0.4})` : '#86c42c';
  ctx.fillRect(-7, -2, 1, 2);
  ctx.fillRect(-5, -3, 2, 1);
  ctx.fillRect(-5, 0, 2, 1);
  ctx.fillRect(-3, -2, 1, 2);
  ctx.fillRect(-8, -1, 1, 1);
  ctx.fillStyle = '#3a3420';
  ctx.fillRect(-9, -2, 1, 1);
  ctx.fillRect(-8, 1, 1, 1);
  ctx.fillRect(-1, -4, 1, 1);
}
// The head with red eyes and fangs, dripping venom while the spider charges.
function drawSpiderHead(spider) {
  ctx.fillStyle = '#1d1b12';
  ctx.beginPath();
  ctx.ellipse(2.4, 0, 2.8, 2.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff4a3a';
  ctx.fillRect(3, -1.5, 1, 1);
  ctx.fillRect(4.2, -1.2, 1, 1);
  ctx.fillStyle = '#b8261a';
  ctx.fillRect(3.6, -0.3, 1, 1);
  ctx.fillStyle = '#0e0d08';
  ctx.fillRect(4.6, 0.8, 1, 1.6);
  ctx.fillRect(3.8, 1.4, 1, 1.4);
  if (spider.charge) {
    ctx.fillStyle = '#b6f05a';
    ctx.fillRect(5, 2.6, 1, 1 + ((frame >> 2) % 2));
  }
}
// The thread from the ceiling tile above down to a hanging spider.
function drawSpiderThread(spider) {
  const ceilingY = Math.floor(spider.y / TILE_SIZE) * TILE_SIZE;
  ctx.fillStyle = 'rgba(220,220,230,.35)';
  ctx.fillRect(Math.round(spider.x + spider.w / 2), ceilingY - 1, 1, Math.round(spider.y - ceilingY) + 2);
}
function drawMummy(mummy) {
  ctx.save();
  ctx.translate(Math.round(mummy.x + mummy.w / 2), Math.round(mummy.y + mummy.h));
  if (mummy.face < 0) ctx.scale(-1, 1);
  const chasing = mummy.st === 'chase',
    walk = mummy.onGround && Math.abs(mummy.vx) > 0.1 ? Math.floor(mummy.anim / (chasing ? 6 : 11)) % 2 : 0,
    sway = chasing ? 0 : Math.sin(mummy.anim * 0.05) * 0.6;
  const wrapLight = mummy.hurt ? '#f4e0d8' : '#cfc3a0',
    wrapMid = '#a89878',
    wrapDark = '#8a7a5c';
  fillRect(-4, -5, 3, 5 - walk, wrapMid);
  fillRect(1, -5, 3, 4 + walk, wrapMid);
  fillRect(-4, -2, 3, 1, wrapDark);
  ctx.rotate(sway * 0.05);
  fillRect(-5, -12, 10, 8, wrapLight);
  for (let i = 0; i < 4; i++) fillRect(-5, -11 + i * 2, 10, 1, i % 2 ? wrapMid : wrapDark);
  fillRect(-5, -9, 3, 1, '#e6dcc0');
  fillRect(-4, -17, 8, 5, wrapLight);
  fillRect(-4, -16, 8, 1, wrapDark);
  fillRect(-4, -13, 8, 1, wrapMid);
  fillRect(0, -15, 4, 1, '#1a1410');
  fillRect(-6, -9 + ((mummy.anim >> 3) % 2), 1, 5, wrapMid);
  fillRect(-7, -5 + ((mummy.anim >> 3) % 2), 1, 2, wrapDark);
  if (chasing) {
    fillRect(2, -11, 8, 2, wrapLight);
    fillRect(2, -10, 8, 1, wrapDark);
    fillRect(9, -12, 1, 1, wrapMid);
  } else {
    fillRect(1, -11, 2, 6, wrapLight);
    fillRect(1, -8, 2, 1, wrapDark);
  }
  ctx.restore();
}
function drawWolf(w) {
  ctx.save();
  ctx.translate(Math.round(w.x + w.w / 2), Math.round(w.y + w.h));
  if (w.face < 0) ctx.scale(-1, 1);
  const run = Math.abs(w.vx) > 0.3 && w.onGround;
  const runFrame = run ? Math.floor(w.anim / (w.st === 'chase' ? 3 : 6)) % 4 : 0;
  const leg = [0, 1, 2, 1][runFrame];
  const fur = w.hurt ? '#b0a0a0' : '#6f717a',
    dark = w.hurt ? '#806868' : '#4c4e56',
    light = '#9a9ca6';
  fillRect(-7, -3 - (leg % 2), 2, 3 + (leg % 2), dark);
  fillRect(-4, -3 - ((leg + 1) % 2), 2, 3, dark);
  fillRect(2, -3 - ((leg + 2) % 2), 2, 3, dark);
  fillRect(5, -3 - ((leg + 3) % 2), 2, 3, dark);
  fillRect(-7, -8, 13, 5, fur);
  fillRect(-7, -8, 13, 1, light);
  fillRect(-6, -4, 10, 1, dark);
  fillRect(-10, -9 + (w.st === 'chase' ? -1 : 1), 4, 2, fur);
  fillRect(-11, -10 + (w.st === 'chase' ? -1 : 1), 2, 2, light);
  fillRect(4, -11, 5, 5, fur);
  fillRect(8, -9, 3, 2, fur);
  fillRect(10, -9, 1, 1, '#1b1b22');
  fillRect(5, -13, 2, 2, dark);
  fillRect(7, -13, 1, 2, dark);
  fillRect(6, -6, 4, 1, dark);
  if (w.st === 'chase' && w.cd > 55) fillRect(8, -7, 3, 1, '#efe4d2');
  ctx.restore();
}
function drawMerchant(merchant) {
  const x = Math.round(merchant.x),
    y = Math.round(merchant.y),
    bob = Math.sin(frame * 0.05) > 0.9 ? 1 : 0;
  fillRect(x - 3, y + 12, 20, 6, '#6b3a1e');
  fillRect(x - 3, y + 12, 20, 1, '#8a5228');
  fillRect(x - 2, y + 14, 2, 4, '#4b2814');
  fillRect(x + 13, y + 14, 2, 4, '#4b2814');
  fillRect(x + 1, y + 4, 12, 10, '#efe8dc');
  fillRect(x + 1, y + 4, 12, 1, '#fff');
  fillRect(x + 5, y + 6, 4, 1, '#d6b04a');
  fillRect(x + 2, y - 4 + bob, 10, 8, '#9c6a3e');
  fillRect(x, y - 6 + bob, 14, 3, '#d6b04a');
  for (let i = 0; i < 4; i++) fillRect(x + i * 4, y - 6 + bob, 2, 3, '#3d5fb8');
  fillRect(x, y - 3 + bob, 2, 8, '#d6b04a');
  fillRect(x + 12, y - 3 + bob, 2, 8, '#d6b04a');
  fillRect(x, y - 1 + bob, 2, 1, '#3d5fb8');
  fillRect(x + 12, y - 1 + bob, 2, 1, '#3d5fb8');
  fillRect(x, y + 2 + bob, 2, 1, '#3d5fb8');
  fillRect(x + 12, y + 2 + bob, 2, 1, '#3d5fb8');
  fillRect(x + 4, y - 2 + bob, 2, 1, '#1b120a');
  fillRect(x + 8, y - 2 + bob, 2, 1, '#1b120a');
  fillRect(x + 6, y + 2 + bob, 2, 2, '#2a1e16');
  fillRect(x - 2, y + 9, 3, 3, '#d9a826');
  fillRect(x + 14, y + 8, 3, 4, '#3d9fbf');
  fillRect(x + 15, y + 7, 1, 1, '#bff3ff');
}
// The clothes of the cave dwellers drawn here: shirt, trousers, skin and hat colours.
const DWELLER_OUTFITS = {
  coffee: { shirt: '#4a6a3a', pants: '#3a3a48', skin: '#e2b48a', hat: '#b03a2e' },
  fisher: { shirt: '#c9a043', pants: '#3a4a68', skin: '#d8a47a', hat: '#4a6a3a' },
  harmonica: { shirt: '#3d5fb8', pants: '#4b3628', skin: '#c98f68', hat: '#2a2a32' },
  knitter: { shirt: '#8a3a5a', pants: '#5a4a5a', skin: '#ecc49a', hat: '#c8c8cc' },
  reader: { shirt: '#6a6a72', pants: '#3a3a48', skin: '#e2b48a', hat: '#5a4a3a' },
};
// A dweller sits at x, y (the feet) facing face (1 right, -1 left). Characters with their own
// drawing in FOLK_DRAW use that instead.
function drawNpc(npc) {
  if (FOLK_DRAW[npc.type]) {
    FOLK_DRAW[npc.type](npc);
    return;
  }
  const x = Math.round(npc.x),
    y = Math.round(npc.y),
    face = npc.face,
    bob = Math.sin(npc.anim * 0.05) > 0.92 ? 1 : 0;
  (DWELLER_SEATS[npc.type] || drawStoneSeat)(x, y, face);
  const outfit = DWELLER_OUTFITS[npc.type];
  ctx.save();
  ctx.translate(x, y - 4);
  if (face < 0) ctx.scale(-1, 1);
  drawSittingDweller(outfit, bob);
  DWELLER_DETAILS[npc.type](outfit, bob);
  ctx.restore();
  if (npc.type === 'fisher') drawFisherRodAndLine(npc, x, y, face);
}
// What a dweller sits on and keeps beside them; the others sit on a stone.
const DWELLER_SEATS = {
  coffee: drawCoffeeFireAndLog,
  knitter: drawKnitterChair,
  reader: drawReaderBench,
};
function drawStoneSeat(x, y) {
  fillRect(x - 5, y - 4, 10, 4, '#6a6c77');
  fillRect(x - 5, y - 4, 10, 1, '#8a8c96');
}
// A small fire with a coffee pot hanging over it, in front of the log the drinker sits on.
function drawCoffeeFireAndLog(x, y, face) {
  const cupX = x + face * 13;
  fillRect(cupX - 6, y - 2, 12, 2, '#5a3a20');
  fillRect(cupX - 5, y - 3, 10, 1, '#6b4426');
  fillRect(cupX - 7, y - 3, 3, 3, '#6a6c77');
  fillRect(cupX + 4, y - 3, 3, 3, '#6a6c77');
  const flicker = Math.sin(frame * 0.4) * 1;
  fillRect(cupX - 2, y - 6 + flicker * 0.5, 4, 3, '#ffb347');
  fillRect(cupX - 1, y - 8 + flicker, 2, 2, '#fff1b0');
  fillRect(cupX - 1, y - 13, 9, 1, '#3a3236');
  fillRect(cupX - 1, y - 15, 1, 2, '#3a3236');
  fillRect(cupX + 7, y - 15, 1, 2, '#3a3236');
  fillRect(cupX + 1, y - 14, 5, 4, '#1d1d24');
  fillRect(cupX + 2, y - 15, 3, 1, '#2a2a32');
  fillRect(cupX + 6, y - 13, 2, 1, '#1d1d24');
  fillRect(x - 8, y - 4, 16, 4, '#6b4426');
  fillRect(x - 8, y - 4, 16, 1, '#8a5a32');
}
function drawKnitterChair(x, y, face) {
  fillRect(x - 7, y - 12, 2, 12, '#6b4426');
  fillRect(x - 7, y - 1, 12, 1, '#5a3a20');
  fillRect(x - 5, y - 4, 10, 2, '#6b4426');
  drawDwellerLantern(x, y, face);
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.arc(x + face * 9, y - 2, 2.5, 0, 7);
  ctx.fill();
}
function drawReaderBench(x, y, face) {
  fillRect(x - 6, y - 5, 12, 5, '#8a5a2c');
  fillRect(x - 6, y - 5, 12, 1, '#b07a40');
  drawDwellerLantern(x, y, face);
}
// A lantern on the floor behind the dweller.
function drawDwellerLantern(x, y, face) {
  const lanternX = x - face * 12;
  fillRect(lanternX - 2, y - 8, 5, 7, '#ffcf7a');
  fillRect(lanternX - 2, y - 9, 5, 1, '#3a3236');
  fillRect(lanternX - 2, y - 1, 5, 1, '#3a3236');
}
// The sitting figure, facing right with the origin at the seat; bob lifts the upper body.
function drawSittingDweller(outfit, bob) {
  fillRect(-3, -3, 8, 3, outfit.pants);
  fillRect(4, -3, 2, 6, outfit.pants);
  fillRect(4, 2, 4, 1, '#2a1e16');
  fillRect(-4, -10 - bob, 7, 7, outfit.shirt);
  fillRect(-4, -10 - bob, 7, 1, 'rgba(255,255,255,.15)');
  fillRect(-3, -14 - bob, 6, 4, outfit.skin);
  fillRect(1, -13 - bob, 1, 1, '#1a1410');
}
// Each dweller's hat and what they hold, in the figure's frame.
const DWELLER_DETAILS = {
  coffee: (outfit, bob) => {
    fillRect(-4, -16 - bob, 7, 3, outfit.hat);
    fillRect(-2, -17 - bob, 3, 1, outfit.hat);
    fillRect(-3, -11 - bob, 6, 2, '#d8d0c4');
    fillRect(3, -8, 3, 3, '#efe8dc');
    fillRect(6, -7, 1, 1, '#efe8dc');
  },
  fisher: (outfit, bob) => {
    fillRect(-5, -15 - bob, 9, 1, outfit.hat);
    fillRect(-3, -17 - bob, 6, 2, outfit.hat);
    fillRect(2, -8, 4, 2, outfit.skin);
  },
  harmonica: (outfit, bob) => {
    fillRect(-4, -16 - bob, 7, 2, outfit.hat);
    fillRect(2, -16 - bob, 3, 1, outfit.hat);
    const smokeStep = (frame >> 4) % 2;
    fillRect(3, -12 - bob + smokeStep, 3, 1, '#c8ccd2');
    fillRect(2, -11, 3, 2, outfit.skin);
  },
  knitter: (outfit, bob) => {
    fillRect(-4, -16 - bob, 6, 3, outfit.hat);
    fillRect(-5, -15 - bob, 2, 2, outfit.hat);
    fillRect(-4, -9, 8, 3, '#b03a2e');
    fillRect(3, -7, 3, 2, '#c0392b');
    fillRect(2, -10, 1, 4, '#c8ccd2');
    fillRect(5, -10, 1, 4, '#c8ccd2');
  },
  reader: (outfit, bob) => {
    fillRect(-4, -16 - bob, 7, 2, outfit.hat);
    fillRect(1, -13 - bob, 3, 1, '#c8ccd2');
    fillRect(3, -12, 6, 7, '#efe8dc');
    fillRect(4, -10, 4, 1, '#8a8478');
    fillRect(4, -8, 3, 1, '#8a8478');
  },
};
// The fisher's rod and, when there is water to fish in, the line and the float bobbing on it.
function drawFisherRodAndLine(npc, x, y, face) {
  const tipX = x + face * 16,
    tipY = y - 20;
  ctx.strokeStyle = '#8a5f34';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + face * 4, y - 11);
  ctx.lineTo(tipX, tipY);
  ctx.stroke();
  if (!npc.wy) return;
  ctx.strokeStyle = 'rgba(225,225,215,.5)';
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.lineTo(npc.wx, npc.wy);
  ctx.stroke();
  fillRect(npc.wx - 1, npc.wy - 1 + Math.sin(frame * 0.07 + npc.anim) * 0.6, 3, 2, '#e2483d');
}
function drawDoor(doorway) {
  fillRect(doorway.x - 4, doorway.y - 4, 24, 28, '#3f3a44');
  fillRect(doorway.x - 4, doorway.y - 4, 24, 1, '#5d5763');
  fillRect(doorway.x - 3, doorway.y - 3, 22, 2, '#4b4550');
  for (let k = 0; k < 3; k++) {
    fillRect(doorway.x - 4, doorway.y + 4 + k * 8, 4, 1, '#2c2830');
    fillRect(doorway.x + 16, doorway.y + 4 + k * 8, 4, 1, '#2c2830');
  }
  const pulse = 0.75 + 0.25 * Math.sin(frame * 0.06);
  fillRect(doorway.x, doorway.y, 16, 24, '#1a0d06');
  ctx.fillStyle = `rgba(255,170,70,${0.55 * pulse})`;
  ctx.fillRect(doorway.x + 2, doorway.y + 2, 12, 22);
  ctx.fillStyle = `rgba(255,230,160,${0.5 * pulse})`;
  ctx.fillRect(doorway.x + 5, doorway.y + 6, 6, 18);
  fillRect(doorway.x, doorway.y, 3, 24, '#6b4426');
  fillRect(doorway.x, doorway.y, 3, 1, '#8a5a32');
}

/* ------------------------------------------------ surface trees, wind, leaves, campfire */
const leaves = [];
function windAt(tx) {
  return (
    Math.sin(frame * 0.011 + tx * 0.35) * 0.55 +
    Math.sin(frame * 0.031 + tx * 0.9) * 0.25 +
    Math.sin(frame * 0.004) * 0.35
  );
}
// Tree heights in pixels for the four variants: two oaks, a pine and a birch.
const TREE_HEIGHTS = [44, 54, 48, 58];
// Leaf colours by season: dark, middle and light crown layers, then the speckle colour. Oaks come in
// two colourings (variant 0 and 1); winter has no leaves.
const LEAF_PALETTES = {
  autumn: {
    birch: ['#8a6a10', '#c8a020', '#f0c840', '#fff080'],
    oak: [
      ['#6a2a10', '#a84a18', '#d87a28', '#f0b040'],
      ['#5a3a10', '#9a6a1a', '#c89a2a', '#f0d060'],
    ],
  },
  spring: {
    birch: ['#4a7a2a', '#6aa03a', '#9ac858', '#d8f0a0'],
    oak: [
      ['#2e5a24', '#4a7a32', '#6aa046', '#ffc8e0'],
      ['#2e5a24', '#4a7a32', '#6aa046', '#fff0f4'],
    ],
  },
  summer: {
    birch: ['#3f5a26', '#5a7a30', '#86a648', '#b0c868'],
    oak: [
      ['#22381c', '#2f4a26', '#44662f', '#6a8a3e'],
      ['#263c1e', '#36522a', '#4c6e32', '#76963f'],
    ],
  },
};
// The crown is made of these blobs: x and y offset from its centre, and radius.
const CROWN_BLOBS = [
  [0, -2, 10],
  [-8, 4, 8],
  [8, 5, 8],
  [-4, -9, 8],
  [5, -8, 7],
  [0, 8, 8],
  [-11, -2, 6],
  [11, -1, 6],
];
// Bare branches drawn in winter: start x, y and end x, y relative to where they leave the trunk.
const WINTER_BRANCHES = [
  [0, 0, -10, -16],
  [0, -4, 9, -18],
  [-6, -8, -12, -20],
  [5, -10, 10, -22],
  [0, -12, 1, -26],
];

function drawTree(x, y, variant, tx) {
  const height = TREE_HEIGHTS[variant],
    base = y + 16,
    centerX = x + 8;
  const kind = variant === 2 ? 'pine' : variant === 3 ? 'birch' : 'oak';
  const tree = {
    tx,
    variant,
    kind,
    height,
    base,
    centerX,
    topY: base - height,
    bend: windAt(tx) * (kind === 'pine' ? 2 : 3),
    barkColor: kind === 'birch' ? '#d9d2c2' : '#4a3220',
    season: surface ? skyState.season : 'summer',
  };
  drawTreeTrunk(tree);
  if (tree.season === 'winter' && kind !== 'pine') drawWinterBranches(tree);
  else if (kind === 'pine') drawPineTiers(tree);
  else drawLeafyCrown(tree);
}
// Tapered and bent slightly by the wind; oaks and birches fork into two branches.
function drawTreeTrunk(tree) {
  const { kind, height, base, centerX, bend, barkColor, tx } = tree;
  const highlight = kind === 'birch' ? '#f0ead8' : '#654330';
  for (let row = 0; row < height - 8; row++) {
    const heightShare = row / (height - 8),
      width = Math.max(2, Math.round(6 - heightShare * 3)),
      offsetX = Math.round(bend * heightShare * heightShare);
    fillRect(centerX - Math.floor(width / 2) + offsetX, base - row - 1, width, 1, barkColor);
    fillRect(centerX - Math.floor(width / 2) + offsetX, base - row - 1, 1, 1, highlight);
    if (kind === 'birch' && (row * 7 + tx) % 9 === 0)
      fillRect(centerX - 1 + offsetX, base - row - 1, 2, 1, '#2a2420');
  }
  if (kind !== 'pine') {
    ctx.strokeStyle = barkColor;
    ctx.lineWidth = 2;
    const forkY = base - height * 0.55;
    ctx.beginPath();
    ctx.moveTo(centerX + bend * 0.3, forkY);
    ctx.lineTo(centerX - 7 + bend * 0.6, forkY - 9);
    ctx.moveTo(centerX + 1 + bend * 0.35, forkY + 3);
    ctx.lineTo(centerX + 8 + bend * 0.6, forkY - 6);
    ctx.stroke();
  }
  fillRect(centerX - 4, base - 2, 9, 2, barkColor);
  fillRect(centerX - 5, base - 1, 11, 1, kind === 'birch' ? '#bdb5a3' : '#3a2618'); // root flare
}
// Leafless twigs with snow on their tips.
function drawWinterBranches(tree) {
  const { height, base, centerX, bend, barkColor } = tree;
  ctx.strokeStyle = barkColor;
  ctx.lineWidth = 1;
  const forkY = base - height * 0.55;
  for (const [startX, startY, endX, endY] of WINTER_BRANCHES) {
    ctx.beginPath();
    ctx.moveTo(centerX + startX + bend * 0.5, forkY + startY);
    ctx.lineTo(centerX + endX + bend * 0.8, forkY + endY);
    ctx.stroke();
    fillRect(Math.round(centerX + endX + bend * 0.8) - 1, Math.round(forkY + endY), 3, 1, '#eef2fa');
  }
}
// Five triangular tiers, white with snow in winter.
function drawPineTiers(tree) {
  const { height, centerX, topY, bend, season, tx } = tree;
  const tiers = 5,
    colors = season === 'winter' ? ['#1f3a2c', '#e8eef8', '#ffffff'] : ['#1f3a24', '#28482c', '#305634'];
  for (let i = 0; i < tiers; i++) {
    const tierShare = i / (tiers - 1),
      tierY = topY + 6 + (i * (height - 14)) / tiers,
      halfWidth = 4 + tierShare * 10,
      offsetX = bend * (1 - tierShare * 0.6) + Math.sin(frame * 0.05 + i + tx) * 0.4 * (1 - tierShare);
    ctx.fillStyle = colors[0];
    ctx.beginPath();
    ctx.moveTo(centerX + offsetX, tierY - 6);
    ctx.lineTo(centerX + offsetX + halfWidth, tierY + 8);
    ctx.lineTo(centerX + offsetX - halfWidth, tierY + 8);
    ctx.fill();
    ctx.fillStyle = colors[1];
    ctx.beginPath();
    ctx.moveTo(centerX + offsetX, tierY - 6);
    ctx.lineTo(centerX + offsetX - 1, tierY + 8);
    ctx.lineTo(centerX + offsetX - halfWidth, tierY + 8);
    ctx.fill();
    ctx.fillStyle = colors[2];
    ctx.fillRect(
      Math.round(centerX + offsetX - halfWidth * 0.6),
      Math.round(tierY + 6),
      Math.round(halfWidth * 0.5),
      1
    );
  }
}
// Clusters of blobs in three tones, each swaying a little on its own, with speckled highlights.
function drawLeafyCrown(tree) {
  const { kind, variant, centerX, topY, bend, season, tx } = tree;
  const seasonPalettes = LEAF_PALETTES[season] || LEAF_PALETTES.summer;
  const palette = kind === 'birch' ? seasonPalettes.birch : seasonPalettes.oak[variant & 1];
  const crownY = topY + 12;
  for (let layer = 0; layer < 3; layer++) {
    for (let i = 0; i < CROWN_BLOBS.length; i++) {
      const [blobX, blobY, blobRadius] = CROWN_BLOBS[i],
        sway = bend * (1 - blobY / 40) + Math.sin(frame * 0.06 + i * 1.7 + tx) * 0.6;
      // the dark layer sits low and right, the light one high and left, each smaller than the last
      const layerX = layer === 0 ? 1.5 : layer === 2 ? -1.5 : 0,
        layerY = layer === 0 ? 2 : layer === 2 ? -2 : 0,
        radius = blobRadius - (layer === 2 ? 3 : layer === 1 ? 1 : 0);
      if (radius <= 0) continue;
      ctx.fillStyle = palette[layer];
      ctx.beginPath();
      ctx.arc(Math.round(centerX + blobX + sway + layerX), Math.round(crownY + blobY + layerY), radius, 0, 7);
      ctx.fill();
    }
  }
  for (let i = 0; i < 14; i++) {
    const hashed = hash(tx * 31 + i, variant + 5) >>> 0,
      speckleX = (hashed % 22) - 11,
      speckleY = ((hashed >>> 5) % 20) - 12,
      sway = bend * (1 - speckleY / 40) + Math.sin(frame * 0.07 + i) * 0.7;
    fillRect(
      Math.round(centerX + speckleX + sway),
      Math.round(crownY + speckleY),
      ((hashed >> 9) & 1) + 1,
      1,
      palette[3]
    );
  }
  maybeDropLeaf(tree, crownY, palette);
}
// Now and then a leaf comes loose; many more in autumn.
function maybeDropLeaf(tree, crownY, palette) {
  const { centerX, bend, season, tx } = tree;
  if (
    state !== 'over' &&
    Math.random() < (season === 'autumn' ? 0.03 : 0.006) &&
    leaves.length < (season === 'autumn' ? 90 : 40)
  ) {
    const angle = Math.random() * Math.PI * 2,
      distance = Math.random() * 12;
    leaves.push({
      x: centerX + Math.cos(angle) * distance + bend,
      y: crownY + Math.sin(angle) * distance * 0.7,
      vy: 0.15,
      ph: Math.random() * 6,
      t: 0,
      rest: 0,
      col: palette[2 + (Math.random() < 0.5 ? 0 : 1)],
      tx,
    });
  }
}
function drawLeaves() {
  if (!surface) {
    leaves.length = 0;
    return;
  }
  for (let i = leaves.length - 1; i >= 0; i--) {
    const leaf = leaves[i];
    leaf.t++;
    if (!leaf.rest) {
      applyGravity(leaf, 0.004, 0.32);
      const wind = windAt(leaf.tx);
      leaf.x += wind * 0.35 + Math.sin(leaf.t * 0.07 + leaf.ph) * 0.38;
      leaf.y += leaf.vy + Math.cos(leaf.t * 0.07 + leaf.ph) * 0.08;
      if (isSolid(Math.floor(leaf.x / TILE_SIZE), Math.floor((leaf.y + 1) / TILE_SIZE))) {
        leaf.rest = 1;
        leaf.y = Math.floor((leaf.y + 1) / TILE_SIZE) * TILE_SIZE - 1;
      }
    } else leaf.rest++;
    if (leaf.rest > 360 || leaf.t > 2000) {
      leaves.splice(i, 1);
      continue;
    }
    ctx.globalAlpha = leaf.rest > 240 ? 1 - (leaf.rest - 240) / 120 : 1;
    const flip = !leaf.rest && Math.sin(leaf.t * 0.14 + leaf.ph) > 0;
    fillRect(Math.round(leaf.x), Math.round(leaf.y), flip ? 1 : 2, flip ? 2 : 1, leaf.col);
  }
  ctx.globalAlpha = 1;
}
// A campfire in the tile at x, y (tile column tx, for the wind): stones, logs, flames, sparks, smoke.
function drawCampfire(x, y, tx) {
  const centerX = x + 8,
    base = y + 16;
  drawCampfireStonesAndLogs(centerX, base);
  drawCampfireFlames(centerX, base);
  emitCampfireSparksAndSmoke(centerX, base, tx);
}
// The stone ring, two crossed logs and glowing embers that shift every few frames.
function drawCampfireStonesAndLogs(centerX, base) {
  for (const [offsetX, color] of [
    [-5, '#6a6c77'],
    [-2, '#7e808a'],
    [1, '#5e606a'],
    [4, '#6a6c77'],
  ])
    fillRect(centerX + offsetX - 1, base - 2, 3, 2, color);
  ctx.save();
  ctx.translate(centerX, base - 3);
  ctx.rotate(-0.35);
  fillRect(-5, 0, 10, 2, '#4a2e18');
  ctx.rotate(0.7);
  fillRect(-5, 0, 10, 2, '#5e3a1e');
  ctx.restore();
  for (let i = 0; i < 3; i++) {
    const hashed = hash(i, frame >> 3);
    fillRect(centerX - 3 + i * 2 + (hashed & 1), base - 3, 1, 1, hashed & 2 ? '#ff7a1a' : '#ffcf5a');
  }
}
// The flames as tongues [offset x, height, half width, colour], drawn from the outer red to the
// pale core.
const CAMPFIRE_TONGUES = [
  [-2, 5, 2, '#e2451a'],
  [2, 6, 2, '#e2451a'],
  [0, 8, 3, '#f07a1e'],
  [0, 5, 2, '#ffb63a'],
  [0, 3, 1, '#fff0a0'],
];
function drawCampfireFlames(centerX, base) {
  for (const [offsetX, flameHeight, w, color] of CAMPFIRE_TONGUES) {
    const flicker = Math.sin(frame * 0.3 + offsetX * 2) * 1.2 + Math.sin(frame * 0.53 + offsetX) * 0.8,
      height = flameHeight + flicker * 1.5;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(centerX + offsetX - w, base - 4);
    ctx.quadraticCurveTo(
      centerX + offsetX - w * 0.6,
      base - 4 - height * 0.6,
      centerX + offsetX + flicker * 0.6,
      base - 4 - height
    );
    ctx.quadraticCurveTo(
      centerX + offsetX + w * 0.6,
      base - 4 - height * 0.5,
      centerX + offsetX + w,
      base - 4
    );
    ctx.fill();
  }
}
// Sparks fly up now and then, and a puff of smoke rises every ninth frame, both bent by the wind.
function emitCampfireSparksAndSmoke(centerX, base, tx) {
  if (Math.random() < 0.18)
    parts.push({
      x: centerX + (Math.random() * 6 - 3),
      y: base - 8,
      vx: (Math.random() - 0.5) * 0.4 + windAt(tx) * 0.2,
      vy: -0.6 - Math.random() * 0.6,
      life: 40,
      max: 40,
      col: Math.random() < 0.5 ? '#ffcf5a' : '#ff7a1a',
      g: -0.004,
      sz: 1,
    });
  if (frame % 9 === 0)
    parts.push({
      x: centerX + (Math.random() * 4 - 2),
      y: base - 12,
      vx: windAt(tx) * 0.25,
      vy: -0.25,
      life: 90,
      max: 90,
      col: 'rgba(150,140,130,.35)',
      g: -0.002,
      sz: 2,
    });
}
// How to draw each kind of decoration: kind → function (deco, x, y, variant), where x and y are the
// tile's top-left corner in world pixels and variant is deco.v (0 when unset). Each group of kinds
// below adds itself, and later files add theirs the same way.
const DECO_DRAWERS = {};
// Stalactites, roots, mushrooms, sprouts, bones and crystals.
function drawStalactite(deco, x, y, variant) {
  ctx.fillStyle = biome === 'cold' ? '#bfe4fa' : '#6a6c77';
  ctx.beginPath();
  const w = [6, 4, 8, 5][variant],
    length = [7, 5, 10, 6][variant],
    offsetX = [5, 9, 3, 7][variant];
  ctx.moveTo(x + offsetX, y);
  ctx.lineTo(x + offsetX + w, y);
  ctx.lineTo(x + offsetX + w / 2, y + length);
  ctx.fill();
  fillRect(x + offsetX + 1, y, 1, length - 3, '#8a8c96');
  if ((frame + deco.tx * 13) % 160 < 2)
    parts.push({
      x: x + offsetX + w / 2,
      y: y + length,
      vx: 0,
      vy: 0.5,
      life: 40,
      max: 40,
      col: '#8fc8f0',
      g: 0.15,
      sz: 1,
    });
}
function drawRoots(deco, x, y, variant) {
  ctx.strokeStyle = '#5a3b22';
  ctx.lineWidth = 1;
  for (let i = 0; i < 2 + (variant % 2); i++) {
    const rootX = x + 3 + i * 5 + variant;
    ctx.beginPath();
    ctx.moveTo(rootX, y);
    ctx.quadraticCurveTo(rootX + (i % 2 ? 3 : -3), y + 5, rootX + 1, y + 8 + variant * 2);
    ctx.stroke();
  }
}
function drawSmallMushrooms(deco, x, y, variant) {
  const color = ['#58e0d0', '#9be86a', '#c58cff', '#58e0d0'][variant];
  fillRect(x + 5, y + 12, 2, 4, '#d8d2c4');
  fillRect(x + 3, y + 10, 6, 2, color);
  fillRect(x + 4, y + 9, 4, 1, color);
  fillRect(x + 10, y + 13, 1, 3, '#d8d2c4');
  fillRect(x + 9, y + 12, 3, 1, color);
}
function drawSprouts(deco, x, y, variant) {
  for (let i = 0; i < 4; i++) {
    const stalkX = x + 2 + i * 3 + (variant & 1);
    fillRect(
      stalkX,
      y + 16 - (2 + ((i + variant) % 3)),
      1,
      2 + ((i + variant) % 3),
      i % 2 ? '#5f7a44' : '#7b9a52'
    );
  }
}
function drawBones(deco, x, y, variant) {
  const boneColor = '#e8e0cc',
    boneShade = '#b8ad94',
    boneDark = '#2a2420';
  if (variant === 0) {
    fillRect(x + 4, y + 14, 8, 1, boneColor);
    fillRect(x + 4, y + 15, 8, 1, boneShade);
    fillRect(x + 2, y + 13, 2, 2, boneColor);
    fillRect(x + 1, y + 14, 1, 1, boneColor);
    fillRect(x + 2, y + 15, 2, 1, boneShade);
    fillRect(x + 12, y + 13, 2, 2, boneColor);
    fillRect(x + 14, y + 14, 1, 1, boneColor);
    fillRect(x + 12, y + 15, 2, 1, boneShade);
  } else if (variant === 1) {
    fillRect(x + 2, y + 15, 12, 1, boneShade);
    for (let i = 0; i < 5; i++) {
      fillRect(
        x + 3 + i * 2,
        y + 11 + (i === 0 || i === 4 ? 1 : 0),
        1,
        4 - (i === 0 || i === 4 ? 1 : 0),
        boneColor
      );
      fillRect(x + 3 + i * 2, y + 11 + (i === 0 || i === 4 ? 1 : 0), 2, 1, boneColor);
    }
    fillRect(x + 13, y + 14, 2, 1, boneColor);
  } else {
    const startX = variant === 3 ? x - 1 : x;
    fillRect(startX + 5, y + 8, 6, 1, boneColor);
    fillRect(startX + 4, y + 9, 8, 4, boneColor);
    fillRect(startX + 4, y + 13, 8, 1, boneShade);
    fillRect(startX + 5, y + 14, 6, 2, boneShade);
    fillRect(startX + 5, y + 10, 2, 2, boneDark);
    fillRect(startX + 9, y + 10, 2, 2, boneDark);
    fillRect(startX + 8, y + 13, 1, 1, boneDark);
    fillRect(startX + 6, y + 15, 1, 1, boneDark);
    fillRect(startX + 8, y + 15, 1, 1, boneDark);
    fillRect(startX + 10, y + 15, 1, 1, boneDark);
    fillRect(startX + 5, y + 8, 2, 1, '#fff8e8');
    if (variant === 3) {
      ctx.fillStyle = boneColor;
      for (let k = 0; k < 7; k++) {
        fillRect(x + 9 + k, y + 15 - ((k / 2) | 0), 1, 1, boneColor);
      }
      fillRect(x + 15, y + 11, 1, 2, boneColor);
    }
  }
}
function drawCrystals(deco, x, y, variant) {
  const hanging = deco.sy < 0;
  ctx.fillStyle = ['#b48cff', '#7fe8ff', '#ff8cc8', '#b48cff'][variant];
  for (let i = 0; i < 3; i++) {
    const cx = x + 4 + i * 4,
      h = 4 + ((i + variant) % 3) * 2;
    ctx.beginPath();
    if (hanging) {
      ctx.moveTo(cx - 1.5, y);
      ctx.lineTo(cx + 1.5, y);
      ctx.lineTo(cx, y + h);
    } else {
      ctx.moveTo(cx - 1.5, y + 16);
      ctx.lineTo(cx + 1.5, y + 16);
      ctx.lineTo(cx, y + 16 - h);
    }
    ctx.fill();
  }
}
Object.assign(DECO_DRAWERS, {
  stal: drawStalactite,
  roots: drawRoots,
  mush: drawSmallMushrooms,
  sprout: drawSprouts,
  bones: drawBones,
  crys: drawCrystals,
});
// Vines, big mushrooms, glow-worms, ferns, glowing flowers, moss and grass.
function drawVine(deco, x, y, variant) {
  for (let k = 0; k < variant; k++) {
    const segmentY = y + k * TILE_SIZE;
    ctx.strokeStyle = '#3a6224';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 8, segmentY);
    ctx.quadraticCurveTo(
      x + 8 + Math.sin(frame * 0.02 + deco.tx + k) * 2,
      segmentY + 8,
      x + 8,
      segmentY + 16
    );
    ctx.stroke();
    fillRect(x + 6, segmentY + 4, 2, 2, '#5e9238');
    fillRect(x + 9, segmentY + 10, 2, 2, '#4a7a2e');
    if (k === variant - 1) fillRect(x + 7, segmentY + 14, 2, 2, '#6aa63c');
  }
}
function drawBigMushroom(deco, x, y, variant) {
  const capColor = ['#5ae0d0', '#b07aff', '#ff7ab8'][variant],
    stemBase = y + 16,
    stemHeight = 26;
  fillRect(x + 6, stemBase - stemHeight + 6, 4, stemHeight - 6, '#e8e0d0');
  fillRect(x + 7, stemBase - stemHeight + 6, 1, stemHeight - 6, '#fff');
  ctx.fillStyle = capColor;
  ctx.beginPath();
  ctx.ellipse(x + 8, stemBase - stemHeight + 5, 11, 6, 0, Math.PI, 0);
  ctx.fill();
  fillRect(x - 3, stemBase - stemHeight + 5, 22, 2, capColor);
  ctx.fillStyle = 'rgba(255,255,255,.75)';
  ctx.fillRect(x + 2, stemBase - stemHeight + 1, 2, 2);
  ctx.fillRect(x + 10, stemBase - stemHeight - 1, 2, 2);
  ctx.fillRect(x + 14, stemBase - stemHeight + 3, 1, 1);
}
function drawGlowWorms(deco, x, y) {
  for (let i = 0; i < 3; i++) {
    const hashed = hash(deco.tx * 3 + i, deco.ty),
      cx = x + 3 + i * 5 + (hashed & 1),
      len = 4 + ((hashed >>> 3) % 9),
      sway = Math.sin(frame * 0.025 + i + deco.tx) * 0.6;
    ctx.fillStyle = 'rgba(200,240,255,.35)';
    ctx.fillRect(Math.round(cx + sway * 0.5), y, 1, len);
    const pulse = 0.6 + 0.4 * Math.sin(frame * 0.05 + hashed);
    ctx.fillStyle = `rgba(120,230,255,${pulse.toFixed(2)})`;
    ctx.fillRect(Math.round(cx + sway), y + len, 1, 2);
  }
}
function drawFern(deco, x, y, variant) {
  const sway = Math.sin(frame * 0.03 + deco.tx * 1.7) * 0.8;
  ctx.strokeStyle = variant & 1 ? '#4f7a34' : '#3f6a2c';
  ctx.lineWidth = 1;
  for (const [angle, length] of [
    [-1.1, 8],
    [-0.5, 10],
    [0, 9],
    [0.5, 10],
    [1.1, 7],
  ]) {
    const endX = x + 8 + Math.sin(angle) * length + sway,
      endY = y + 16 - Math.cos(angle) * length * 0.9;
    ctx.beginPath();
    ctx.moveTo(x + 8, y + 16);
    ctx.quadraticCurveTo(x + 8 + Math.sin(angle) * length * 0.4, y + 16 - length * 0.8, endX, endY);
    ctx.stroke();
    for (let k = 2; k < length; k += 2) {
      const share = k / length,
        pointX = x + 8 + (endX - x - 8) * share,
        pointY = y + 16 + (endY - y - 16) * share;
      fillRect(Math.round(pointX) - 1, Math.round(pointY), 1, 1, '#6a9a44');
      fillRect(Math.round(pointX) + 1, Math.round(pointY), 1, 1, '#5a8a3a');
    }
  }
}
function drawGlowFlower(deco, x, y, variant) {
  const color = ['#7fe8ff', '#ff9ad8', '#b9ff7a'][variant % 3],
    sway = Math.sin(frame * 0.035 + deco.tx) * 0.7;
  for (let i = 0; i < 3; i++) {
    const stemX = x + 3 + i * 5,
      h = 6 + ((i * 7 + variant) % 4) * 2,
      tipX = Math.round(stemX + sway * (i - 1));
    fillRect(stemX, y + 16 - h + 2, 1, h - 2, '#3f6a3a');
    fillRect(tipX - 1, y + 16 - h, 3, 2, color);
    fillRect(tipX, y + 16 - h + 2, 1, 1, color);
    fillRect(stemX + 1, y + 12, 2, 1, '#4f7a40');
  }
  if ((frame + deco.tx * 17) % 140 === 0)
    parts.push({
      x: x + 8,
      y: y + 8,
      vx: (Math.random() - 0.5) * 0.2,
      vy: -0.15,
      life: 80,
      max: 80,
      col: color,
      g: -0.001,
      sz: 1,
    });
}
function drawHangingVine(deco, x, y, variant) {
  const segments = variant,
    swayBase = frame * 0.02 + deco.tx * 0.9;
  ctx.strokeStyle = '#3a6224';
  ctx.lineWidth = 1;
  let pointX = x + 8,
    pointY = y;
  for (let k = 0; k < segments * 4; k++) {
    const nextX = x + 8 + Math.sin(swayBase + k * 0.35) * (k * 0.25),
      nextY = y + k * 4 + 4;
    ctx.beginPath();
    ctx.moveTo(pointX, pointY);
    ctx.lineTo(nextX, nextY);
    ctx.stroke();
    if (k % 2 === 0) {
      fillRect(Math.round(nextX) + (k % 4 ? 1 : -2), nextY - 1, 2, 2, k % 3 ? '#5e9238' : '#4a7a2e');
    }
    pointX = nextX;
    pointY = nextY;
  }
  if (biome === 'moss' || variant > 2) fillRect(Math.round(pointX) - 1, pointY, 2, 2, '#c8e86a');
}
function drawMossCarpet(deco, x, y) {
  const greens = biome === 'shroom' ? ['#3f6a6a', '#5a8a86', '#7ab0a8'] : ['#3f6a2a', '#5a8a36', '#7aac48'],
    bottom = y + 16;
  fillRect(x, bottom - 2, 16, 2, greens[0]);
  for (let i = 0; i < 16; i += 2) {
    const hashed = hash(deco.tx * 16 + i, deco.ty) >>> 0;
    const shade = hashed % 3;
    fillRect(x + i, bottom - 2 - shade, 2, shade, greens[1]);
    if (hashed % 5 === 0) fillRect(x + i, bottom - 3 - shade, 1, 1, greens[2]);
  }
  if (deco.v === 3 && biome === 'moss' && (frame + deco.tx * 7) % 120 < 60)
    fillRect(x + 7, bottom - 4, 1, 1, '#e0ff9a');
}
function drawCeilingMoss(deco, x, y) {
  const greens = biome === 'shroom' ? ['#3f6a6a', '#5a8a86'] : ['#3f6a2a', '#5a8a36'];
  fillRect(x, y, 16, 2, greens[0]);
  for (let i = 0; i < 16; i += 2) {
    const hashed = hash(deco.tx * 16 + i, deco.ty * 3) >>> 0,
      shade = hashed % 4;
    fillRect(x + i, y + 2, 2, shade >> 1, greens[1]);
    if (shade === 3) fillRect(x + i, y + 2, 1, 3 + (deco.v & 1), greens[0]);
  }
}
function drawGrass(deco, x, y, variant) {
  for (let i = 0; i < 6; i++) {
    const bladeX = x + 1 + i * 2.5,
      h = 2 + ((i * 5 + variant) % 4),
      sway = Math.round(Math.sin(frame * 0.04 + deco.tx + i) * 0.6);
    fillRect(Math.round(bladeX) + sway * (h > 3 ? 1 : 0), y + 16 - h, 1, h, i % 2 ? '#5f8a40' : '#7aa652');
  }
}
function drawWallMoss(deco, x, y) {
  const side = deco.sx > 0 ? 14 : 0;
  for (let i = 0; i < 6; i++) {
    const hashed = hash(deco.tx + i, deco.ty * 5);
    fillRect(
      x + side + (deco.sx > 0 ? -((hashed >>> 4) % 3) : (hashed >>> 4) % 3),
      y + 2 + i * 2,
      2,
      2,
      hashed & 3 ? '#4e7a32' : '#6a9a3e'
    );
  }
  if (biome === 'moss' && (frame + deco.ty * 31) % 90 < 45)
    fillRect(x + side + (deco.sx > 0 ? -2 : 2), y + 6, 1, 1, '#d8ff9a');
}
Object.assign(DECO_DRAWERS, {
  vine: drawVine,
  bigmush: drawBigMushroom,
  glowworm: drawGlowWorms,
  fern: drawFern,
  glowflower: drawGlowFlower,
  hangvine: drawHangingVine,
  mosscarpet: drawMossCarpet,
  mossceil: drawCeilingMoss,
  grass: drawGrass,
  wallmoss: drawWallMoss,
});
// What earlier expeditions left: beams, tools, bedrolls, lamps, flags, marks and cave paintings.
function drawSupportBeam(deco, x, y, variant) {
  const height = (variant || 2) * TILE_SIZE,
    topY = y + TILE_SIZE - height;
  fillRect(x + 2, topY, 3, height, '#6b4426');
  fillRect(x + 3, topY, 1, height, '#8a5a32');
  fillRect(x + 2 * TILE_SIZE + 11, topY, 3, height, '#6b4426');
  fillRect(x + 2 * TILE_SIZE + 12, topY, 1, height, '#8a5a32');
  fillRect(x, topY, 3 * TILE_SIZE, 3, '#5a3a20');
  fillRect(x, topY, 3 * TILE_SIZE, 1, '#8a5a32');
  fillRect(x + 3, topY + 1, 1, 1, '#b0b4bc');
  fillRect(x + 3 * TILE_SIZE - 4, topY + 1, 1, 1, '#b0b4bc');
  ctx.strokeStyle = '#4a3020';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 5, topY + 3);
  ctx.lineTo(x + 12, topY + 10);
  ctx.moveTo(x + 3 * TILE_SIZE - 5, topY + 3);
  ctx.lineTo(x + 3 * TILE_SIZE - 12, topY + 10);
  ctx.stroke();
}
function drawOldPickaxe(deco, x, y) {
  ctx.strokeStyle = '#6b4426';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x + 5, y + 16);
  ctx.lineTo(x + 11, y + 6);
  ctx.stroke();
  fillRect(x + 7, y + 4, 8, 2, '#7a7c84');
  fillRect(x + 6, y + 5, 2, 2, '#5a5c64');
  fillRect(x + 14, y + 5, 1, 2, '#5a5c64');
}
function drawBedroll(deco, x, y) {
  fillRect(x + 1, y + 11, 14, 5, '#4a5a34');
  fillRect(x + 1, y + 12, 14, 1, '#a3261c');
  fillRect(x + 1, y + 14, 14, 1, '#a3261c');
  fillRect(x + 1, y + 11, 2, 5, '#3a4628');
  fillRect(x + 13, y + 11, 2, 5, '#3a4628');
}
function drawTripod(deco, x, y) {
  ctx.strokeStyle = '#8a6a40';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 8, y + 5);
  ctx.lineTo(x + 3, y + 16);
  ctx.moveTo(x + 8, y + 5);
  ctx.lineTo(x + 13, y + 16);
  ctx.moveTo(x + 8, y + 5);
  ctx.lineTo(x + 8, y + 16);
  ctx.stroke();
  fillRect(x + 5, y + 2, 6, 3, '#c9a043');
  fillRect(x + 10, y + 3, 2, 1, '#3a3236');
}
function drawOldLamp(deco, x, y, variant) {
  fillRect(x + 5, y + 9, 6, 7, variant ? '#ffcf7a' : '#3a3a40');
  fillRect(x + 5, y + 8, 6, 1, '#2a2a30');
  fillRect(x + 7, y + 6, 2, 2, '#2a2a30');
  fillRect(x + 5, y + 15, 6, 1, '#2a2a30');
  fillRect(x + 5, y + 9, 1, 6, '#2a2a30');
  fillRect(x + 10, y + 9, 1, 6, '#2a2a30');
}
function drawFlag(deco, x, y) {
  fillRect(x + 7, y + 3, 1, 13, '#c4b090');
  fillRect(x + 8, y + 3, 5, 3, '#e2483d');
  fillRect(x + 8, y + 4, 5, 1, '#efe8dc');
}
function drawCavePainting(deco, x, y, variant) {
  ctx.globalAlpha = 0.5;
  const color = variant & 1 ? '#a83a1e' : '#8a4a1e';
  if (variant % 3 === 0) {
    fillRect(x + 2, y + 6, 9, 4, color);
    fillRect(x + 10, y + 4, 3, 3, color);
    fillRect(x + 12, y + 2, 1, 2, color);
    fillRect(x + 13, y + 1, 2, 1, color);
    fillRect(x + 3, y + 10, 1, 4, color);
    fillRect(x + 9, y + 10, 1, 4, color);
    fillRect(x + 1, y + 6, 1, 2, color);
  } else if (variant % 3 === 1) {
    for (let i = 0; i < 3; i++) {
      const hookX = x + 2 + i * 5;
      fillRect(hookX, y + 3, 1, 4, color);
      fillRect(hookX - 1, y + 5, 3, 1, color);
      fillRect(hookX - 1, y + 7, 1, 3, color);
      fillRect(hookX + 1, y + 7, 1, 3, color);
      fillRect(hookX, y + 1, 1, 1, color);
    }
    fillRect(x + 1, y + 12, 14, 1, color);
    fillRect(x + 3, y + 13, 10, 1, color);
  } else {
    fillRect(x + 4, y + 4, 6, 6, color);
    fillRect(x + 5, y + 3, 1, 1, color);
    fillRect(x + 7, y + 2, 1, 2, color);
    fillRect(x + 9, y + 3, 1, 1, color);
    fillRect(x + 3, y + 5, 1, 1, color);
    for (let i = 0; i < 3; i++) fillRect(x + 11, y + 3 + i * 3, 3, 1, color);
  }
  ctx.globalAlpha = 1;
}
function drawWallMark(deco, x, y, variant) {
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = '#e8e2d0';
  if (variant === 0) {
    fillRect(x + 3, y + 8, 9, 1, '#e8e2d0');
    fillRect(x + 10, y + 6, 1, 5, '#e8e2d0');
    fillRect(x + 11, y + 7, 1, 3, '#e8e2d0');
  } else if (variant === 1) {
    fillRect(x + 7, y + 3, 1, 9, '#e8e2d0');
    fillRect(x + 5, y + 9, 5, 1, '#e8e2d0');
    fillRect(x + 6, y + 10, 3, 1, '#e8e2d0');
  } else if (variant === 2) {
    const carvedInitials = [
        'E.V.|09',
        'J.H.|06',
        'N.F.|CAIRO',
        'A.T.|ICI AUSSI',
        'T.M.|HARARE',
        'I.Q.|11',
        'Z.M.|LAMU',
        'B.G.|3 NOTES',
        'K.|TITAN?',
        'Z.B.|120 m',
        'I.S.|4112',
        'M.D.|ICI',
        'A.L.F.|07',
        'R.O.|ÄRA',
        'E.L.|08',
        'H-P.K.|HIER',
        'K.T.|7',
        'A.N.|09',
        'LINDQ.|9',
        'J+E|',
        'SOS|',
        'E.V.|→ 3',
        'I.S.|NED',
        'M.D.|NON',
        'A.L.F.|NÃO',
        'H-P.K.|NEIN',
        'R.O.|TAGASI',
      ],
      initials = carvedInitials[hash(deco.tx * 3, deco.ty * 7) % carvedInitials.length].split('|');
    ctx.font = '5px "Pixelify Sans", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(initials[0], x + 8, y + 7);
    if (initials[1]) ctx.fillText(initials[1], x + 8, y + 13);
    ctx.textAlign = 'left';
  } else if (variant === 3) {
    for (let k = 0; k < 4; k++) fillRect(x + 3 + k * 2, y + 5, 1, 6, '#e8e2d0');
    fillRect(x + 2, y + 8, 10, 1, '#e8e2d0');
  } else {
    fillRect(x + 4, y + 4, 1, 1, '#e8e2d0');
    for (let k = 0; k < 6; k++) {
      fillRect(x + 4 + k, y + 4 + k, 1, 1, '#e8e2d0');
      fillRect(x + 10 - k, y + 4 + k, 1, 1, '#e8e2d0');
    }
  }
  ctx.globalAlpha = 1;
}
Object.assign(DECO_DRAWERS, {
  beam: drawSupportBeam,
  oldpick: drawOldPickaxe,
  bedroll: drawBedroll,
  tripod: drawTripod,
  oldlamp: drawOldLamp,
  flag: drawFlag,
  cavepaint: drawCavePainting,
  mark: drawWallMark,
});
// Torches and lanterns.
function drawFloorTorch(deco, x, y) {
  fillRect(x + 7, y + 6, 2, 10, '#5a3a20');
  fillRect(x + 6, y + 15, 4, 1, '#3a2614');
  const flicker = Math.sin(frame * 0.3 + deco.tx);
  fillRect(x + 6, y + 3 + flicker * 0.5, 4, 3, '#ffb347');
  fillRect(x + 7, y + 2 + flicker, 2, 2, '#fff1b0');
  if (frame % 8 === 0)
    parts.push({
      x: x + 8,
      y: y + 2,
      vx: rand(-0.2, 0.2),
      vy: -0.5,
      life: 18,
      max: 18,
      col: '#ffcf7a',
      g: -0.01,
      sz: 1,
    });
}
function drawWallTorch(deco, x, y) {
  const stickX = deco.sx < 0 ? x + 2 : x + 10;
  fillRect(stickX, y + 8, 3, 6, '#5a3a20');
  const flicker = Math.sin(frame * 0.3 + deco.tx);
  fillRect(stickX, y + 5 + flicker * 0.5, 3, 3, '#ffb347');
  fillRect(stickX + 1, y + 4 + flicker, 1, 2, '#fff1b0');
  if (frame % 8 === 0)
    parts.push({
      x: stickX + 1.5,
      y: y + 4,
      vx: rand(-0.2, 0.2),
      vy: -0.5,
      life: 18,
      max: 18,
      col: '#ffcf7a',
      g: -0.01,
      sz: 1,
    });
}
function drawHangingLantern(deco, x, y) {
  fillRect(x + 7, y, 1, 4, '#3a3236');
  fillRect(x + 5, y + 4, 5, 1, '#3a3236');
  fillRect(x + 5, y + 5, 5, 6, '#ffcf7a');
  fillRect(x + 5, y + 5, 1, 6, '#6b3a1e');
  fillRect(x + 9, y + 5, 1, 6, '#6b3a1e');
  fillRect(x + 5, y + 11, 5, 1, '#3a3236');
}
Object.assign(DECO_DRAWERS, {
  ftorch: drawFloorTorch,
  torch: drawWallTorch,
  lantern: drawHangingLantern,
});
// Furnishing of special rooms: banners, jars, coffins, webs, junk and murals. The terminals, levers
// and wall buttons are drawn in secrets.js.
function drawBanners(deco, x, y) {
  for (let i = -2; i <= 2; i++) {
    fillRect(x + i * 16 + 2, y, 12, 10, i % 2 ? '#3d5fb8' : '#c0392b');
    fillRect(x + i * 16 + 2, y + 10, 12, 2, '#d6b04a');
    ctx.fillStyle = i % 2 ? '#c0392b' : '#3d5fb8';
    ctx.beginPath();
    ctx.moveTo(x + i * 16 + 2, y + 12);
    ctx.lineTo(x + i * 16 + 8, y + 16);
    ctx.lineTo(x + i * 16 + 14, y + 12);
    ctx.fill();
  }
  ctx.font = '600 6px "Pixelify Sans", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f3dfb0';
  ctx.fillText('SABU', x + 8, y + 8);
}
function drawJar(deco, x, y) {
  fillRect(x + 4, y + 8, 8, 8, '#b0643a');
  fillRect(x + 5, y + 6, 6, 2, '#c97a4a');
  fillRect(x + 4, y + 11, 8, 1, '#3d5fb8');
  fillRect(x + 10, y + 4, 3, 12, '#d9a826');
  fillRect(x + 10, y + 3, 3, 1, '#fff3aa');
}
function drawRugPile(deco, x, y) {
  fillRect(x + 1, y + 12, 14, 4, '#8a2b2b');
  fillRect(x + 1, y + 13, 14, 1, '#d6b04a');
  fillRect(x + 3, y + 9, 10, 3, '#2b4a8a');
  fillRect(x + 3, y + 10, 10, 1, '#d6b04a');
}
function drawSarcophagus(deco, x, y) {
  fillRect(x + 2, y - 14, 12, 30, '#6a5530');
  fillRect(x + 3, y - 13, 10, 28, '#c49a3a');
  fillRect(x + 5, y - 11, 6, 6, '#e0c48a');
  fillRect(x + 6, y - 9, 1, 1, '#1a1410');
  fillRect(x + 9, y - 9, 1, 1, '#1a1410');
  fillRect(x + 4, y - 4, 8, 1, '#3d5fb8');
  fillRect(x + 4, y - 1, 8, 1, '#3d5fb8');
  fillRect(x + 4, y + 2, 8, 1, '#3d5fb8');
  for (let k = 0; k < 4; k++) fillRect(x + 5 + k * 2, y + 6, 1, 7, '#8a6a2a');
  if ((frame + deco.tx * 11) % 400 < 20) {
    ctx.fillStyle = 'rgba(200,255,110,.9)';
    ctx.fillRect(x + 6, y - 9, 1, 1);
    ctx.fillRect(x + 9, y - 9, 1, 1);
  }
}
function drawSkullPile(deco, x, y) {
  for (const [offsetX, offsetY] of [
    [2, 11],
    [8, 11],
    [5, 7],
  ]) {
    fillRect(x + offsetX, y + offsetY, 5, 4, '#d8d0c0');
    fillRect(x + offsetX + 1, y + offsetY + 1, 1, 1, '#1a1410');
    fillRect(x + offsetX + 3, y + offsetY + 1, 1, 1, '#1a1410');
    fillRect(x + offsetX + 1, y + offsetY + 4, 3, 1, '#b8b0a0');
  }
}
function drawCornerWeb(deco, x, y) {
  ctx.strokeStyle = 'rgba(220,224,232,.45)';
  ctx.lineWidth = 0.6;
  const cornerX = deco.sx < 0 ? x : x + 16,
    dir = deco.sx < 0 ? 1 : -1;
  ctx.beginPath();
  for (let k = 0; k < 5; k++) {
    const angle = ((k / 4) * Math.PI) / 2;
    ctx.moveTo(cornerX, y);
    ctx.lineTo(cornerX + Math.cos(angle) * 14 * dir, y + Math.sin(angle) * 14);
  }
  for (const radius of [5, 9, 13]) {
    ctx.moveTo(cornerX + radius * dir, y);
    for (let k = 1; k <= 4; k++) {
      const angle = ((k / 4) * Math.PI) / 2;
      ctx.lineTo(cornerX + Math.cos(angle) * radius * dir, y + Math.sin(angle) * radius);
    }
  }
  ctx.stroke();
}
function drawJunkPile(deco, x, y, variant) {
  const colors = ['#5e6670', '#8f99a3', '#a0522d', '#6b4426', '#3a5a8a'];
  for (let i = 0; i < 7; i++) {
    const hashed = hash(deco.tx * 7 + i, variant);
    fillRect(
      x + 1 + (hashed % 11),
      y + 8 + ((hashed >> 3) % 6),
      3 + ((hashed >> 6) % 4),
      2 + ((hashed >> 9) % 3),
      colors[(hashed >> 12) % 5]
    );
  }
  if (variant === 1) {
    fillRect(x + 3, y + 4, 8, 5, '#3a3236');
    fillRect(x + 4, y + 5, 6, 3, '#6a8a7a');
  }
  if (variant === 2) {
    ctx.strokeStyle = '#2a2a2a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x + 8, y + 12, 4, 0, 7);
    ctx.stroke();
  }
}
function drawTarp(deco, x, y) {
  ctx.fillStyle = '#4a6a4a';
  ctx.beginPath();
  ctx.moveTo(x - 8, y);
  ctx.lineTo(x + 40, y);
  ctx.lineTo(x + 36, y + 5 + Math.sin(frame * 0.03) * 0.6);
  ctx.lineTo(x - 4, y + 4);
  ctx.fill();
  fillRect(x - 8, y, 48, 1, '#5a7a5a');
}
function drawBarrel(deco, x, y) {
  fillRect(x + 3, y + 5, 10, 11, '#7a4a24');
  fillRect(x + 3, y + 7, 10, 1, '#3a3236');
  fillRect(x + 3, y + 13, 10, 1, '#3a3236');
  fillRect(x + 4, y + 5, 2, 11, '#8a5a32');
}
function drawPedestal(deco, x, y) {
  fillRect(x + 2, y + 10, 12, 6, '#c4a46a');
  fillRect(x + 1, y + 10, 14, 1, '#e0c48a');
  fillRect(x + 4, y + 12, 8, 1, '#8a6a40');
}
function drawMural(deco, x, y, variant) {
  const pick = (variant + level) % 6;
  ctx.globalAlpha = 0.55;
  if (pick === 0) {
    fillRect(x + 6, y + 4, 3, 8, '#c0392b');
    fillRect(x + 6, y + 2, 3, 2, '#e8b32c');
    fillRect(x + 9, y + 6, 4, 1, '#c4c4c4');
  } else if (pick === 1) {
    fillRect(x + 4, y + 8, 9, 2, '#3d5fb8');
    ctx.fillStyle = '#d9a826';
    ctx.beginPath();
    ctx.arc(x + 8, y + 5, 3, 0, 7);
    ctx.fill();
  } else if (pick === 2) {
    fillRect(x + 7, y + 2, 2, 10, '#2a1e16');
    fillRect(x + 5, y + 4, 6, 1, '#2a1e16');
    fillRect(x + 5, y + 12, 6, 1, '#2a1e16');
  } else if (pick === 3) {
    ctx.fillStyle = '#3d9fbf';
    ctx.beginPath();
    ctx.moveTo(x + 3, y + 12);
    ctx.lineTo(x + 8, y + 3);
    ctx.lineTo(x + 13, y + 12);
    ctx.fill();
  } else if (pick === 4) {
    fillRect(x + 3, y + 6, 10, 2, '#2a1e16');
    fillRect(x + 5, y + 5, 6, 1, '#2a1e16');
    fillRect(x + 7, y + 7, 2, 1, '#e8e0cf');
  } else {
    fillRect(x + 5, y + 3, 6, 9, '#a37b3a');
    fillRect(x + 6, y + 5, 1, 1, '#2a1e16');
    fillRect(x + 9, y + 5, 1, 1, '#2a1e16');
  }
  ctx.globalAlpha = 1;
}
Object.assign(DECO_DRAWERS, {
  banner: drawBanners,
  jar: drawJar,
  rugpile: drawRugPile,
  sarcoph: drawSarcophagus,
  skulls: drawSkullPile,
  cweb: drawCornerWeb,
  junkpile: drawJunkPile,
  tarp: drawTarp,
  barrel: drawBarrel,
  pedestal: drawPedestal,
  mural: drawMural,
});
// The surface camp: chair, kettle, trees, campfire, tent and derrick.
function drawCampChair(deco, x, y) {
  fillRect(x + 3, y + 9, 10, 2, '#3a5a7a');
  fillRect(x + 11, y + 3, 2, 8, '#3a5a7a');
  fillRect(x + 3, y + 9, 10, 1, '#4a6a8a');
  ctx.strokeStyle = '#8f99a3';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 4, y + 11);
  ctx.lineTo(x + 12, y + 16);
  ctx.moveTo(x + 12, y + 11);
  ctx.lineTo(x + 4, y + 16);
  ctx.moveTo(x + 13, y + 3);
  ctx.lineTo(x + 12, y + 11);
  ctx.stroke();
}
function drawKettle(deco, x, y) {
  const centerX = x + 8;
  ctx.strokeStyle = '#4a3220';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(centerX - 6, y + 16);
  ctx.lineTo(centerX, y - 1);
  ctx.lineTo(centerX + 6, y + 16);
  ctx.stroke();
  fillRect(centerX, y - 1, 1, 3, '#3a3236');
  fillRect(centerX - 2, y + 2, 5, 4, '#8f99a3');
  fillRect(centerX - 2, y + 2, 5, 1, '#6a6c77');
  fillRect(centerX - 2, y + 3, 1, 3, '#b0b8c0');
  if (frame % 12 === 0)
    parts.push({
      x: centerX,
      y: y + 1,
      vx: windAt(deco.tx) * 0.1,
      vy: -0.3,
      life: 45,
      max: 45,
      col: 'rgba(230,230,230,.4)',
      g: -0.002,
      sz: 1,
    });
}
function drawTreeDeco(deco, x, y, variant) {
  drawTree(x, y, variant, deco.tx);
}
function drawCampfireDeco(deco, x, y) {
  drawCampfire(x, y, deco.tx);
}
function drawTent(deco, x, y) {
  ctx.fillStyle = '#b8a070';
  ctx.beginPath();
  ctx.moveTo(x - 10, y + 16);
  ctx.lineTo(x + 8, y - 4);
  ctx.lineTo(x + 26, y + 16);
  ctx.fill();
  ctx.fillStyle = '#8a7448';
  ctx.beginPath();
  ctx.moveTo(x + 8, y - 4);
  ctx.lineTo(x + 26, y + 16);
  ctx.lineTo(x + 16, y + 16);
  ctx.fill();
  ctx.fillStyle = '#24180e';
  ctx.beginPath();
  ctx.moveTo(x + 3, y + 16);
  ctx.lineTo(x + 8, y + 3);
  ctx.lineTo(x + 13, y + 16);
  ctx.fill();
  ctx.fillStyle = '#d8c890';
  ctx.beginPath();
  ctx.moveTo(x + 3, y + 16);
  ctx.lineTo(x + 8, y + 3);
  ctx.lineTo(x + 1, y + 12);
  ctx.fill();
  const night = surface && skyNow().dl < 0.6;
  fillRect(x + 8, y - 1, 1, 3, '#3a3236');
  fillRect(x + 7, y + 2, 3, 4, night ? '#ffd27a' : '#8a7a5a');
  fillRect(x + 7, y + 2, 3, 1, '#3a3236');
  fillRect(x + 7, y - 7, 2, 4, '#5a3a20');
  fillRect(x + 9, y - 7 + (Math.sin(frame * 0.08) > 0 ? 0 : 1), 5, 3, '#a3261c');
}
function drawDerrick(deco, x, y) {
  ctx.strokeStyle = '#6b4426';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 6, y + 16);
  ctx.lineTo(x + 16, y - 26);
  ctx.lineTo(x + 38, y + 16);
  ctx.moveTo(x + 2, y);
  ctx.lineTo(x + 30, y);
  ctx.stroke();
  fillRect(x + 12, y - 30, 8, 6, '#5a3a20');
  ctx.fillStyle = '#8f99a3';
  ctx.beginPath();
  ctx.arc(x + 16, y - 24, 3, 0, 7);
  ctx.fill();
  fillRect(x + 15.5, y - 21, 1, 30, '#b58b4c');
  fillRect(x + 13, y + 8, 7, 5, '#6b4426');
  fillRect(x + 13, y + 8, 7, 1, '#8a5a32');
}
Object.assign(DECO_DRAWERS, {
  campchair: drawCampChair,
  kettle: drawKettle,
  tree: drawTreeDeco,
  campfire: drawCampfireDeco,
  tent: drawTent,
  derrick: drawDerrick,
});
function drawDeco(deco) {
  const draw = DECO_DRAWERS[deco.k];
  if (draw) draw(deco, deco.tx * TILE_SIZE, deco.ty * TILE_SIZE, deco.v || 0);
}
// Share of the remaining distance the camera moves each frame: slow on the title screen, quick in play.
const MENU_CAMERA_EASE = 0.02;
const PLAY_CAMERA_EASE = 0.12;
// With the mouse, the camera leans a little towards the cursor (share of the distance, max pixels).
const MOUSE_LOOK_SHARE = 0.15;
const MOUSE_LOOK_MAX = 30;
// The title screen looks at the top of the shaft; play keeps the player centred.
function followCamera(playerCenterX, playerCenterY) {
  let lookX = 0;
  if (mouse.seen && mouse.inside && state === 'play' && !isCoarsePointer) {
    const cursor = mouseWorld();
    lookX = clamp((cursor.x - playerCenterX) * MOUSE_LOOK_SHARE, -MOUSE_LOOK_MAX, MOUSE_LOOK_MAX);
  }
  if (state === 'menu') {
    const targetY = (surface ? surface.ground * TILE_SIZE : shaft.y1 * TILE_SIZE) - viewHeight * 0.45;
    cam.x += (shaft.x * TILE_SIZE - viewWidth / 2 - cam.x) * MENU_CAMERA_EASE;
    cam.y += (targetY - cam.y) * MENU_CAMERA_EASE;
  } else if (state !== 'trans') {
    cam.x += (playerCenterX + lookX - viewWidth / 2 - cam.x) * PLAY_CAMERA_EASE;
    cam.y += (playerCenterY - viewHeight / 2 - cam.y) * PLAY_CAMERA_EASE;
  }
  clampCam();
}
// Moves and shakes the camera, clears the screen and sets the world transform. Returns the view
// every drawing step uses: the player's centre, the camera offset, the visible tile range and an
// inView(x, y, margin) test.
function setUpView() {
  const playerCenterX = player.x + player.w / 2,
    playerCenterY = player.y + player.h / 2;
  followCamera(playerCenterX, playerCenterY);
  const shakeX = shakeOn && shake > 0.3 ? rand(-shake, shake) : 0,
    shakeY = shakeOn && shake > 0.3 ? rand(-shake, shake) : 0;
  shake *= 0.86;
  const cameraPixelX = Math.round((cam.x + shakeX) * pixelScale),
    cameraPixelY = Math.round((cam.y + shakeY) * pixelScale);
  lastCameraOffsetX = cameraPixelX;
  lastCameraOffsetY = cameraPixelY;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0c0a0f';
  ctx.fillRect(0, 0, gameCanvas.width, gameCanvas.height);
  ctx.setTransform(pixelScale, 0, 0, pixelScale, -cameraPixelX, -cameraPixelY);
  ctx.imageSmoothingEnabled = false;
  return {
    playerCenterX,
    playerCenterY,
    cameraPixelX,
    cameraPixelY,
    firstColumn: Math.max(0, Math.floor(cam.x / TILE_SIZE) - 1),
    lastColumn: Math.min(MAP_WIDTH - 1, Math.ceil((cam.x + viewWidth) / TILE_SIZE) + 1),
    firstRow: Math.max(0, Math.floor(cam.y / TILE_SIZE) - 1),
    lastRow: Math.min(MAP_HEIGHT - 1, Math.ceil((cam.y + viewHeight) / TILE_SIZE) + 1),
    inView: (x, y, margin) =>
      x > cam.x - margin &&
      x < cam.x + viewWidth + margin &&
      y > cam.y - margin &&
      y < cam.y + viewHeight + margin,
  };
}
// Draws one frame: the world in layers from back to front, then the lighting, then screen effects.
// playerCenterX/Y are the player's centre; the visible tile range and inView() let each step skip what is off screen.
function render() {
  const view = setUpView();
  drawBackground(view);
  drawShopShade(view);
  drawDecorations(view);
  drawDoorAndRopes(view);
  drawTiles(view);
  drawWebsAndProps(view);
  drawPeople(view);
  drawPickups(view);
  drawSmallLife(view);
  drawCreatures(view);
  drawFishingLine(view);
  drawProjectiles(view);
  drawLiquids(view);
  drawSpringsAndParticles(view);
  beginLighting(view);
  lightFromSurface(view);
  lightAroundPlayer(view);
  collectLightSources(view);
  compositeLighting(view);
  drawGlows(view);
  drawGemSparkles(view);
  drawFoeEyes(view);
  drawGlints(view);
  drawAimMarker(view);
  drawScreenTints(view);
  drawFloatingTexts(view);
}
// The sky on the surface layer, then the background tiles behind the cave.
function drawBackground(view) {
  const { firstColumn, lastColumn, firstRow, lastRow } = view;
  // sky, sun or moon, hills, clouds and weather (layer 1) – surface.js
  if (surface) drawSky();
  for (let y = firstRow; y <= lastRow; y++)
    for (let x = firstColumn; x <= lastColumn; x++) {
      const i = tileIndex(x, y),
        tile = grid[i];
      if (IS_SOLID[tile] || openSkyTiles[i]) continue;
      ctx.drawImage(
        protectedTiles[i] &&
          shop &&
          x >= shop.x0 &&
          x < shop.x0 + shop.w &&
          y >= shop.y0 &&
          y < shop.y0 + shop.h
          ? BRICK_BACKGROUNDS[hash(x, y) & 1]
          : BIOME_BACKGROUNDS[horrorOn() || corruptAt(i) ? 'void' : biome][hash(x, y) & 3],
        x * TILE_SIZE,
        y * TILE_SIZE
      );
      if (isSolid(x, y - 1)) {
        ctx.fillStyle = 'rgba(0,0,0,.35)';
        ctx.fillRect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, 3);
      }
      if (isSolid(x - 1, y)) {
        ctx.fillStyle = 'rgba(0,0,0,.22)';
        ctx.fillRect(x * TILE_SIZE, y * TILE_SIZE, 2, TILE_SIZE);
      }
      if (isSolid(x + 1, y)) {
        ctx.fillStyle = 'rgba(0,0,0,.22)';
        ctx.fillRect(x * TILE_SIZE + TILE_SIZE - 2, y * TILE_SIZE, 2, TILE_SIZE);
      }
    }
}
// A darker backdrop inside the trader's shop.
function drawShopShade(view) {
  if (shop) {
    ctx.fillStyle = 'rgba(10,4,16,.32)';
    ctx.fillRect(
      (shop.x0 + 1) * TILE_SIZE,
      (shop.y0 + 1) * TILE_SIZE,
      (shop.w - 2) * TILE_SIZE,
      (shop.h - 2) * TILE_SIZE
    );
    const gradient = ctx.createLinearGradient(
      0,
      (shop.y0 + 1) * TILE_SIZE,
      0,
      (shop.y0 + shop.h - 1) * TILE_SIZE
    );
    gradient.addColorStop(0, 'rgba(60,0,10,.25)');
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(
      (shop.x0 + 1) * TILE_SIZE,
      (shop.y0 + 1) * TILE_SIZE,
      (shop.w - 2) * TILE_SIZE,
      (shop.h - 2) * TILE_SIZE
    );
  }
}
// Decorations, falling leaves and dust motes.
function drawDecorations(view) {
  const { firstColumn, lastColumn, firstRow, lastRow } = view;
  for (const deco of decos) {
    if (
      deco.dead ||
      deco.tx < firstColumn - 3 ||
      deco.tx > lastColumn + 3 ||
      deco.ty < firstRow - 4 ||
      deco.ty > lastRow + 1
    )
      continue;
    if (deco.sx || deco.sy) {
      if (!isSolid(deco.tx + deco.sx, deco.ty + deco.sy)) {
        deco.dead = true;
        continue;
      }
    }
    if (IS_SOLID[tileAt(deco.tx, deco.ty)]) {
      deco.dead = true;
      continue;
    }
    drawDeco(deco);
  }
  drawLeaves();
  for (const mote of motes) {
    const moteX = mote.x + Math.sin(frame * mote.s + mote.p) * mote.r,
      moteY = mote.y + Math.cos(frame * mote.s * 1.3 + mote.p) * mote.r * 0.6;
    if ((frame * mote.s * 3 + mote.p) % 6 < 4.5)
      fillRect(Math.round(moteX), Math.round(moteY), 1, 1, '#e8ff9a');
  }
}
// The exit door, then ropes and ladders.
function drawDoorAndRopes(view) {
  drawDoor(door);
  for (const rope of ropes) {
    const x = rope.tx * TILE_SIZE + 7;
    if (rope.lad) {
      const y0 = rope.top * TILE_SIZE - 4,
        y1 = (rope.top + rope.len) * TILE_SIZE;
      fillRect(x - 5, y0, 2, y1 - y0, '#6b4426');
      fillRect(x + 5, y0, 2, y1 - y0, '#6b4426');
      fillRect(x - 5, y0, 1, y1 - y0, '#8a5a32');
      fillRect(x + 5, y0, 1, y1 - y0, '#8a5a32');
      for (let rungY = y0 + 3; rungY < y1; rungY += 5) {
        fillRect(x - 4, rungY, 10, 2, (rungY >> 2) % 3 ? '#7a5230' : '#5e3e22');
        fillRect(x - 4, rungY, 10, 1, '#9a6a3a');
      }
      continue;
    }
    if (rope.nat) {
      const groundY = (rope.top + 1) * TILE_SIZE,
        stakeX = x + rope.side * 9;
      fillRect(stakeX, groundY - 7, 3, 7, '#5a3a20');
      fillRect(stakeX, groundY - 7, 3, 1, '#8a6a44');
      ctx.strokeStyle = '#94805a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(stakeX + 1, groundY - 5);
      ctx.quadraticCurveTo((stakeX + x) / 2 + 1, groundY - 1, x + 1, groundY - 3);
      ctx.stroke();
      fillRect(stakeX - 1, groundY - 5, 5, 1, '#7a6a4c');
      const len = rope.len * TILE_SIZE;
      for (let segmentY = 0; segmentY < len - 2; segmentY += 4) {
        const sway = Math.round((Math.sin(frame * 0.03 + segmentY * 0.08 + rope.tx) * 0.6 * segmentY) / len);
        if (segmentY < 12) continue;
        fillRect(
          x + sway,
          rope.top * TILE_SIZE + 2 + segmentY,
          2,
          4,
          (segmentY / 4) % 2 ? '#7a6a4c' : '#94805a'
        );
      }
      fillRect(x, rope.top * TILE_SIZE + len - 3, 2, 3, '#6a5a3c');
      fillRect(x - 1, rope.top * TILE_SIZE + len - 1, 1, 2, '#6a5a3c');
      fillRect(x + 2, rope.top * TILE_SIZE + len - 1, 1, 2, '#6a5a3c');
      continue;
    }
    if (rope.head > rope.top * TILE_SIZE) {
      fillRect(x, rope.head, 2, 4, '#b58b4c');
      fillRect(x - 1, rope.head - 2, 4, 2, '#8f99a3');
    } else {
      fillRect(x - 2, rope.top * TILE_SIZE, 6, 2, '#8f99a3');
      const len = rope.cur * TILE_SIZE;
      for (let segmentY = 0; segmentY < len; segmentY += 4) {
        fillRect(x, rope.top * TILE_SIZE + 2 + segmentY, 2, 4, (segmentY / 4) % 2 ? '#9c7440' : '#b58b4c');
      }
    }
  }
}
// The solid tiles with their damage cracks and edges.
function drawTiles(view) {
  const { firstColumn, lastColumn, firstRow, lastRow } = view;
  for (let y = firstRow; y <= lastRow; y++)
    for (let x = firstColumn; x <= lastColumn; x++) {
      const i = tileIndex(x, y),
        tile = grid[i];
      if (!IS_SOLID[tile]) continue;
      const tileHash = hash(x, y);
      drawTileTexture(x, y, i, tile, tileHash);
      if (tile === DIRT || tile === STONE || tile === GRANITE || tile === SAND)
        shadeEarthTile(x, y, tileHash);
      if (!isSolid(x, y - 1) && !IS_LIQUID[tileAt(x, y - 1)]) drawTileCover(x, y, tile);
      drawTileEdges(x, y);
      drawTrapState(x, y, tile);
      drawTileCracks(x, y, i, tile);
    }
}
// The tile's texture: the biome's own (or the other side's, where it seeps in) when it has one,
// a texture variant picked by the tile's hash, and a diamond in its gem type's colour.
function drawTileTexture(x, y, i, tile, tileHash) {
  const textures =
    BIOME_TILE_TEXTURES[horrorOn() || corruptAt(i) ? 'void' : biome][tile] || TILE_TEXTURES[tile];
  ctx.drawImage(
    tile === DIAMOND ? TILE_TEXTURES[DIAMOND][gemTypeAt(x, y)] : textures[tileHash % textures.length],
    x * TILE_SIZE,
    y * TILE_SIZE
  );
}
// Earth is lightened or darkened a little, in patches of 4×4 tiles plus a touch per tile, so
// large areas do not look tiled.
function shadeEarthTile(x, y, tileHash) {
  const shade = (((hash(x >> 2, y >> 2) >>> 3) % 7) - 3) * 0.024 + (((tileHash >>> 20) % 5) - 2) * 0.012;
  if (!shade) return;
  ctx.fillStyle = shade > 0 ? `rgba(255,240,220,${shade.toFixed(3)})` : `rgba(0,0,0,${(-shade).toFixed(3)})`;
  ctx.fillRect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE);
}
// What grows or lies on a tile open to the air above: moss, mycelium, snow or ash by biome,
// otherwise grass under the sky or moss in the caves on dirt.
function drawTileCover(x, y, tile) {
  const soil = tile === DIRT || tile === STONE || tile === GRANITE,
    variant = hash(y, x) & 3;
  let cover = null;
  if (biome === 'moss' && soil) cover = MOSSB[variant];
  else if (biome === 'shroom' && soil) cover = MYCELIUM_TEXTURES[variant];
  else if (biome === 'cold' && soil) cover = SNOW_TEXTURES[variant];
  else if (biome === 'hot' && tile === DIRT) cover = ASH_TEXTURES[variant];
  else if (tile === DIRT) cover = isSky(x, y - 1) ? GRASS[variant] : MOSS_TEXTURES[variant];
  if (cover) ctx.drawImage(cover, x * TILE_SIZE, y * TILE_SIZE);
}
// A light top edge where the tile is open above and a shadow where it is open below.
function drawTileEdges(x, y) {
  if (!isSolid(x, y - 1)) {
    ctx.fillStyle = 'rgba(255,255,255,.07)';
    ctx.fillRect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, 1);
  }
  if (!isSolid(x, y + 1)) {
    ctx.fillStyle = 'rgba(0,0,0,.32)';
    ctx.fillRect(x * TILE_SIZE, y * TILE_SIZE + TILE_SIZE - 2, TILE_SIZE, 2);
  }
}
// A spent arrow trap shows its empty hole, and a pressure plate sinks while pressed.
function drawTrapState(x, y, tile) {
  if (tile === TRAP_LEFT || tile === TRAP_RIGHT) {
    const link = links.find(link => link.tx === x && link.ty === y);
    if (link && link.spent) {
      ctx.fillStyle = 'rgba(0,0,0,.45)';
      ctx.fillRect(x * TILE_SIZE + (tile === TRAP_LEFT ? 0 : 12), y * TILE_SIZE + 6, 4, 4);
    }
  }
  if (tile === PRESSURE_PLATE) {
    const link = links.find(link => link.px === x && link.py === y);
    if (link && (link.pressed || link.anim > 0)) {
      ctx.fillStyle = 'rgba(0,0,0,.35)';
      ctx.fillRect(x * TILE_SIZE + 2, y * TILE_SIZE, 12, 2);
    }
  }
}
// Cracks in three stages as digging damage builds up on a breakable tile.
function drawTileCracks(x, y, i, tile) {
  const damage = tileDamage[i];
  if (damage > 0 && isFinite(TILE_HP[tile])) {
    const crackStage = Math.min(2, Math.floor((damage / TILE_HP[tile]) * 3));
    ctx.drawImage(CRACK[crackStage], x * TILE_SIZE, y * TILE_SIZE);
  }
}
// Spider webs, acid puddles, crates and pots.
function drawWebsAndProps(view) {
  const { firstColumn, lastColumn, firstRow, lastRow, inView } = view;
  for (let y = firstRow; y <= lastRow; y++)
    for (let x = firstColumn; x <= lastColumn; x++) {
      const web = tileWebs[tileIndex(x, y)];
      if (web) ctx.drawImage(WEB_TEXTURES[web], x * TILE_SIZE, y * TILE_SIZE);
    }
  for (const puddle of puddles) {
    const alpha = Math.min(1, puddle.life / 60);
    ctx.fillStyle = `rgba(140,220,40,${0.75 * alpha})`;
    ctx.fillRect(puddle.tx * TILE_SIZE + 1, puddle.ty * TILE_SIZE - 2, 14, 3);
    ctx.fillStyle = `rgba(210,255,140,${0.8 * alpha})`;
    const bubbleX = ((puddle.bub * 0.37) | 0) % 12;
    ctx.fillRect(
      puddle.tx * TILE_SIZE + 2 + bubbleX,
      puddle.ty * TILE_SIZE - 3 - ((puddle.bub >> 3) % 2),
      1,
      1
    );
    ctx.fillRect(puddle.tx * TILE_SIZE + 3, puddle.ty * TILE_SIZE - 2, 3, 1);
  }
  for (const crate of crates) {
    if (!inView(crate.x, crate.y, 20)) continue;
    if (crate.open) {
      fillRect(crate.x, crate.y + 4, 12, 7, '#6a4220');
      fillRect(crate.x + 1, crate.y + 5, 10, 2, '#2a1a0c');
      fillRect(crate.x, crate.y - 1, 12, 3, '#8a5a2c');
      fillRect(crate.x, crate.y + 7, 12, 1, '#b0b4bc');
      continue;
    }
    fillRect(crate.x, crate.y + 1, 12, 10, '#8a5a2c');
    fillRect(crate.x, crate.y, 12, 4, '#a06a34');
    fillRect(crate.x + 1, crate.y, 10, 1, '#c08a4c');
    fillRect(crate.x, crate.y + 4, 12, 1, '#5e3c1c');
    fillRect(crate.x + 2, crate.y, 1, 11, '#b0b4bc');
    fillRect(crate.x + 9, crate.y, 1, 11, '#b0b4bc');
    fillRect(crate.x + 5, crate.y + 3, 2, 3, '#f2c84b');
    fillRect(crate.x + 5, crate.y + 5, 2, 1, '#7a5a1a');
    if ((frame + (crate.x | 0)) % 160 < 5) {
      fillRect(crate.x + 3, crate.y - 1, 1, 1, '#fff6c0');
    }
  }
  for (const pot of pots) {
    if (pot.broken || !inView(pot.x, pot.y, 20)) continue;
    fillRect(pot.x + 1, pot.y + 3, 8, 7, '#9a5a34');
    fillRect(pot.x + 2, pot.y + 1, 6, 2, '#b06a3e');
    fillRect(pot.x + 3, pot.y, 4, 1, '#7a4428');
    fillRect(pot.x + 1, pot.y + 5, 8, 1, '#d6b04a');
    fillRect(pot.x + 2, pot.y + 3, 1, 5, '#b87a50');
  }
}
// Traders, the people of the layer and the dogs.
function drawPeople(view) {
  const { inView } = view;
  if (shop) drawMerchant(shop.merchant);
  if (junk) drawJunkMerchant(junk.merchant);
  for (const npc of npcs) if (inView(npc.x, npc.y, 40)) drawNpc(npc);
  drawDogs();
}
// Gold, gems, relics, notes and other things to collect.
// How to draw each kind of pickup lying in the world: kind → function (pickup).
const PICKUP_DRAWERS = {
  gold: drawGoldPickup,
  gem: drawGemPickup,
  relic: drawRelicPickup,
  fish: drawFishPickup,
  parrow: drawArrowPickup,
  mat: drawMaterialPickup,
  disc: drawDiscPickup,
  recipe: drawRecipePickup,
  lore: drawLorePickup,
};
function drawPickups(view) {
  const { inView } = view;
  for (const pickup of pickups) {
    if (!inView(pickup.x, pickup.y, 20)) continue;
    const draw = PICKUP_DRAWERS[pickup.kind];
    if (draw) draw(pickup);
  }
}
// A gold nugget, or a gold tooth when it has a fang.
function drawGoldPickup(pickup) {
  fillRect(pickup.x, pickup.y + 1, 6, 4, '#b07c20');
  fillRect(pickup.x + 1, pickup.y, 4, 4, '#f2c84b');
  fillRect(pickup.x + 1, pickup.y, 2, 1, '#fff3aa');
  if (pickup.fang) fillRect(pickup.x + 2, pickup.y - 2, 2, 3, '#efe8dc');
}
// A cut gem in its kind's colour.
function drawGemPickup(pickup) {
  const gem = GEMS[pickup.gid || 4];
  ctx.fillStyle = hexOf(gem.c[1]);
  ctx.beginPath();
  ctx.moveTo(pickup.x, pickup.y + 2);
  ctx.lineTo(pickup.x + 2, pickup.y);
  ctx.lineTo(pickup.x + 5, pickup.y);
  ctx.lineTo(pickup.x + 7, pickup.y + 2);
  ctx.lineTo(pickup.x + 3.5, pickup.y + 6);
  ctx.fill();
  fillRect(pickup.x + 2, pickup.y + 1, 3, 1, '#e8ffff');
  fillRect(pickup.x + 1, pickup.y + 2, 2, 1, '#9af4ff');
}
// A golden relic box, bobbing.
function drawRelicPickup(pickup) {
  const bob = Math.sin(frame * 0.08);
  fillRect(pickup.x, pickup.y + bob, 8, 8, '#d9a826');
  fillRect(pickup.x + 1, pickup.y + 1 + bob, 6, 6, '#f2c84b');
  fillRect(pickup.x + 2, pickup.y + 2 + bob, 2, 2, '#fff3c0');
  fillRect(pickup.x + 3, pickup.y + 5 + bob, 2, 1, '#3d5fb8');
}
// A caught fish with a flicking tail.
function drawFishPickup(pickup) {
  const flicker = Math.sin(frame * 0.4);
  ctx.fillStyle = pickup.col;
  ctx.beginPath();
  ctx.ellipse(pickup.x + 4, pickup.y + 2.5, 4, 2.2, 0, 0, 7);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(pickup.x, pickup.y + 2.5);
  ctx.lineTo(pickup.x - 3, pickup.y + flicker);
  ctx.lineTo(pickup.x - 3, pickup.y + 5 - flicker);
  ctx.fill();
  fillRect(pickup.x + 6, pickup.y + 1.5, 1, 1, '#111');
}
// An arrow lying at its angle.
function drawArrowPickup(pickup) {
  ctx.save();
  ctx.translate(pickup.x + 4, pickup.y + 2);
  ctx.rotate(pickup.ang || 0);
  fillRect(-6, -0.5, 8, 1, '#8a6132');
  fillRect(2, -1, 2, 2, '#b8c0c8');
  fillRect(-7, -1.5, 2, 1, '#e6e0d0');
  fillRect(-7, 0.5, 2, 1, '#e6e0d0');
  ctx.restore();
}
// A crafting material in its colour, bobbing.
function drawMaterialPickup(pickup) {
  const color = MATS[pickup.mat].c,
    bob = Math.sin(frame * 0.09 + pickup.x) * 0.6;
  fillRect(pickup.x, pickup.y + 1 + bob, 6, 4, shade(color, -0.35));
  fillRect(pickup.x + 1, pickup.y + bob, 4, 4, color);
  fillRect(pickup.x + 1, pickup.y + bob, 2, 1, shade(color, 0.4));
}
// A CD-ROM with a rainbow glint.
function drawDiscPickup(pickup) {
  const bob = Math.sin(frame * 0.1 + pickup.x) * 0.8;
  ctx.fillStyle = '#c8ccd8';
  ctx.beginPath();
  ctx.arc(pickup.x + 4, pickup.y + 3 + bob, 4, 0, 7);
  ctx.fill();
  ctx.fillStyle = `hsl(${(frame * 4) % 360},70%,70%)`;
  ctx.fillRect(pickup.x + 1, pickup.y + 1 + bob, 3, 1);
  ctx.fillStyle = '#2a2630';
  ctx.beginPath();
  ctx.arc(pickup.x + 4, pickup.y + 3 + bob, 1, 0, 7);
  ctx.fill();
}
// A blueprint page.
function drawRecipePickup(pickup) {
  const flicker = Math.sin(frame * 0.1 + pickup.x) * 0.8;
  fillRect(pickup.x, pickup.y + flicker, 8, 6, '#cfdcf0');
  fillRect(pickup.x + 1, pickup.y + 1 + flicker, 6, 1, '#3d5fb8');
  fillRect(pickup.x + 1, pickup.y + 3 + flicker, 3, 1, '#3d5fb8');
  fillRect(pickup.x + 5, pickup.y + 3 + flicker, 2, 2, '#3d5fb8');
}
// A paper note or a photograph.
function drawLorePickup(pickup) {
  const flicker = Math.sin(frame * 0.1 + pickup.x) * 0.8;
  if (pickup.cat === 'paper') {
    fillRect(pickup.x, pickup.y + flicker, 8, 6, '#e8dcc0');
    fillRect(pickup.x + 1, pickup.y + 2 + flicker, 5, 1, '#8a7a5a');
    fillRect(pickup.x + 1, pickup.y + 4 + flicker, 4, 1, '#8a7a5a');
    fillRect(pickup.x + 6, pickup.y + flicker, 2, 2, '#c9b890');
  } else {
    fillRect(pickup.x, pickup.y + flicker, 8, 6, '#f1ead8');
    fillRect(pickup.x + 1, pickup.y + 1 + flicker, 6, 3, '#7a6a52');
    fillRect(pickup.x + 2, pickup.y + 2 + flicker, 2, 1, '#c9b890');
  }
}
// Food, gnats, loose rocks and ceiling drips.
// Food on the ground, gnat swarms, thrown stones and stalactites about to fall.
function drawSmallLife(view) {
  const { inView } = view;
  for (const food of foods) if (inView(food.x, food.y, 20)) drawFood(food);
  for (const gnat of gnats) if (inView(gnat.x, gnat.y, 20)) drawGnatSwarm(gnat);
  for (const rock of rocks) if (inView(rock.x, rock.y, 20)) drawStone(rock);
  for (const drip of drips) if (inView(drip.x, drip.y, 30)) drawLooseStalactite(drip);
}
// Each gnat circles its own way around the swarm's centre.
function drawGnatSwarm(gnat) {
  for (const dot of gnat.d) {
    const angle = frame * dot.s + dot.a;
    ctx.fillStyle = 'rgba(20,18,16,.85)';
    ctx.fillRect(
      gnat.x + Math.cos(angle) * dot.r + Math.sin(angle * 2.3) * 1.5,
      gnat.y + Math.sin(angle * 1.3) * dot.r * 0.6,
      1,
      1
    );
  }
}
function drawStone(rock) {
  ctx.fillStyle = '#7a7c87';
  ctx.beginPath();
  ctx.ellipse(rock.x + 3, rock.y + 2.8, 3.2, 2.4, 0, 0, 7);
  ctx.fill();
  fillRect(rock.x + 1, rock.y + 1, 2, 1, '#a8aab4');
  fillRect(rock.x + 3, rock.y + 4, 3, 1, '#5a5c66');
}
// A stalactite that will fall (of ice in the cold); it shakes and sheds grit just before it drops.
function drawLooseStalactite(drip) {
  const jitter = drip.st === 'shake' ? (Math.random() - 0.5) * 1.6 : 0;
  const dripLight = drip.ice ? '#cfeeff' : '#7a7c87',
    dripDark = drip.ice ? '#8cc4ea' : '#5a5c66',
    dripShine = drip.ice ? '#ffffff' : '#9a9ca6';
  ctx.fillStyle = dripLight;
  ctx.beginPath();
  ctx.moveTo(drip.x + jitter, drip.y);
  ctx.lineTo(drip.x + 8 + jitter, drip.y);
  ctx.lineTo(drip.x + 4 + jitter, drip.y + 12);
  ctx.fill();
  ctx.fillStyle = dripDark;
  ctx.beginPath();
  ctx.moveTo(drip.x + 5 + jitter, drip.y);
  ctx.lineTo(drip.x + 8 + jitter, drip.y);
  ctx.lineTo(drip.x + 4 + jitter, drip.y + 12);
  ctx.fill();
  fillRect(drip.x + 2 + jitter, drip.y, 1, 6, dripShine);
  if (drip.st === 'shake' && frame % 4 === 0)
    parts.push({
      x: drip.x + 4,
      y: drip.y + 1,
      vx: rand(-0.3, 0.3),
      vy: 0.4,
      life: 20,
      max: 20,
      col: drip.ice ? '#e8f8ff' : '#8a8c96',
      g: 0.15,
      sz: 1,
    });
}
// Enemies, the player and things the player has thrown.
function drawCreatures(view) {
  const { inView } = view;
  for (const foe of foes) {
    if (foe.dead || !inView(foe.x, foe.y, 24)) continue;
    if (EXTRA_DRAW[foe.type]) EXTRA_DRAW[foe.type](foe);
    else if (foe.type === 'spider') drawSpider(foe);
    else if (foe.type === 'mummy') drawMummy(foe);
    else if (foe.type === 'snake') drawSnake(foe);
    else drawWolf(foe);
  }
  if (state !== 'trans' && state !== 'menu') drawPlayer();
  drawTossed();
}
// The fishing line from the rod tip to the float.
function drawFishingLine(view) {
  if (player.line && state !== 'trans') {
    const line = player.line,
      tip = rodTip();
    ctx.strokeStyle = 'rgba(225,225,215,.6)';
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(
      (tip.x + line.x) / 2,
      Math.max(tip.y, line.y) + (line.st === 'fly' ? 0 : 10),
      line.x,
      line.y
    );
    ctx.stroke();
    const dip = line.st === 'bite' ? 2 + Math.sin(frame * 0.9) : Math.sin(frame * 0.08) * 0.6;
    fillRect(line.x - 1.5, line.y - 2 + dip, 3, 2, '#e2483d');
    fillRect(line.x - 1.5, line.y + dip, 3, 1, '#f3ead6');
    if (line.st === 'bite') {
      ctx.font = '700 9px "Pixelify Sans", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#000';
      ctx.fillText('!', line.x + 0.5, line.y - 6.5);
      ctx.fillStyle = '#ffe08a';
      ctx.fillText('!', line.x, line.y - 7);
    }
  }
}
// Bombs, shots, arrows, acid drops and fireballs.
function drawProjectiles(view) {
  for (const bomb of bombs) {
    ctx.fillStyle = bomb.fuse < 40 && (bomb.fuse >> 2) % 2 ? '#7a1c14' : '#1d1d24';
    ctx.beginPath();
    ctx.arc(bomb.x + 3, bomb.y + 3.5, 3.5, 0, Math.PI * 2);
    ctx.fill();
    fillRect(bomb.x + 1, bomb.y + 1, 1, 1, '#6b6b78');
    fillRect(bomb.x + 4, bomb.y - 1, 1, 2, '#b58b4c');
  }
  for (const shot of shots) {
    if (drawDemonShot(shot)) continue;
    if (shot.k === 'arrow' || shot.k === 'bolt') {
      const angle = Math.atan2(shot.vy, shot.vx);
      ctx.save();
      ctx.translate(shot.x, shot.y);
      ctx.rotate(angle);
      fillRect(-9, -0.5, 9, shot.k === 'bolt' ? 1.5 : 1, '#8a6132');
      fillRect(0, -1, 2, shot.k === 'bolt' ? 3 : 2, '#b8c0c8');
      if (shot.k === 'arrow') {
        fillRect(-10, -1.5, 2, 1, '#e6e0d0');
        fillRect(-10, 0.5, 2, 1, '#e6e0d0');
      }
      ctx.restore();
    } else
      fillRect(shot.x - 1, shot.y - 0.5, shot.k === 'bullet' ? 3 : 2, shot.k === 'bullet' ? 1 : 2, '#ffe7a0');
  }
  for (const arrow of arrows) {
    const direction = Math.sign(arrow.vx) || 1;
    const x = arrow.stuck ? arrow.sx : arrow.x;
    ctx.globalAlpha = arrow.stuck ? Math.min(1, arrow.life / 40) : 1;
    fillRect(x - (direction > 0 ? 10 : 0), arrow.y, 10, 1, '#8a6132');
    if (direction > 0) {
      fillRect(x, arrow.y - 1, 2, 3, '#b8c0c8');
      fillRect(x - 11, arrow.y - 1, 2, 1, '#e6e0d0');
      fillRect(x - 11, arrow.y + 1, 2, 1, '#e6e0d0');
    } else {
      fillRect(x - 2, arrow.y - 1, 2, 3, '#b8c0c8');
      fillRect(x + 9, arrow.y - 1, 2, 1, '#e6e0d0');
      fillRect(x + 9, arrow.y + 1, 2, 1, '#e6e0d0');
    }
    ctx.globalAlpha = 1;
  }
  for (const acidDrop of acids) {
    fillRect(acidDrop.x - 2, acidDrop.y - 2, 4, 4, '#8fdc2c');
    fillRect(acidDrop.x - 1, acidDrop.y - 2, 2, 1, '#e0ff9e');
  }
  for (const fireball of fireballs) {
    ctx.fillStyle = '#ff6a1a';
    ctx.beginPath();
    ctx.arc(fireball.x + 3, fireball.y + 3, 3.4, 0, 7);
    ctx.fill();
    ctx.fillStyle = '#ffd27a';
    ctx.beginPath();
    ctx.arc(fireball.x + 3, fireball.y + 2.5, 1.8, 0, 7);
    ctx.fill();
  }
}
// Fish, then lava and water drawn over the tiles behind them.
function drawLiquids(view) {
  const { firstColumn, lastColumn, firstRow, lastRow } = view;
  drawFish();
  for (let y = firstRow; y <= lastRow; y++)
    for (let x = firstColumn; x <= lastColumn; x++) {
      if (grid[tileIndex(x, y)] !== LAVA) continue;
      const top = !IS_LIQUID[tileAt(x, y - 1)] && !isSolid(x, y - 1);
      fillRect(x * TILE_SIZE, y * TILE_SIZE + (top ? 3 : 0), TILE_SIZE, TILE_SIZE - (top ? 3 : 0), '#c8401a');
      fillRect(x * TILE_SIZE, y * TILE_SIZE + (top ? 6 : 3), TILE_SIZE, 3, '#e2601e');
      if (top) {
        const wave = Math.sin(frame * 0.04 + x * 1.1);
        fillRect(x * TILE_SIZE, y * TILE_SIZE + 3 + (wave > 0 ? 0 : 1), TILE_SIZE, 2, '#ffb347');
        fillRect(x * TILE_SIZE + (((frame >> 3) + x * 5) % 14), y * TILE_SIZE + 3, 2, 1, '#fff1b0');
      }
      if (((frame >> 4) + x * 3 + y * 7) % 11 === 0)
        fillRect(x * TILE_SIZE + (hash(x, y) % 12), y * TILE_SIZE + 9, 3, 2, '#ff8a3a');
    }
  for (let y = firstRow; y <= lastRow; y++)
    for (let x = firstColumn; x <= lastColumn; x++) {
      if (grid[tileIndex(x, y)] !== WATER) continue;
      const top = !isWater(x, y - 1) && !isSolid(x, y - 1);
      ctx.fillStyle = 'rgba(38,104,180,.58)';
      ctx.fillRect(x * TILE_SIZE, y * TILE_SIZE + (top ? 3 : 0), TILE_SIZE, TILE_SIZE - (top ? 3 : 0));
      if (top) {
        const wave = Math.sin(frame * 0.05 + x * 1.3) * 0.5;
        ctx.fillStyle = 'rgba(150,210,255,.5)';
        ctx.fillRect(x * TILE_SIZE, y * TILE_SIZE + 3 + (wave > 0 ? 0 : 1), TILE_SIZE, 1);
      }
      if (((frame >> 3) + x * 7 + y * 3) % 29 === 0) {
        ctx.fillStyle = 'rgba(190,230,255,.3)';
        ctx.fillRect(x * TILE_SIZE + (hash(x, y) % 12), y * TILE_SIZE + 8, 3, 1);
      }
    }
}
// Falling spring water, particles, surface weather effects and fog.
function drawSpringsAndParticles(view) {
  const { firstColumn, lastColumn, firstRow, lastRow } = view;
  for (const spring of springs) {
    if (spring.tx < firstColumn - 1 || spring.tx > lastColumn + 1) continue;
    const top = (spring.ty + 1) * TILE_SIZE,
      bottom = fallBottom(spring),
      x = spring.tx * TILE_SIZE + 4;
    ctx.fillStyle = 'rgba(120,185,240,.55)';
    ctx.fillRect(x, top, 8, bottom - top);
    ctx.fillStyle = 'rgba(225,245,255,.6)';
    for (let streakY = top - 12 + ((frame * 2) % 12); streakY < bottom; streakY += 12) {
      ctx.fillRect(x + 1, streakY, 1, 6);
      ctx.fillRect(x + 5, streakY + 5, 1, 5);
    }
    ctx.fillStyle = 'rgba(210,235,255,.4)';
    ctx.fillRect(x - 2, bottom - 3, 12, 3);
    fillRect(x - 1, top, 10, 2, '#5a6070');
  }
  for (const particle of parts) {
    ctx.globalAlpha = Math.min(1, (particle.life / particle.max) * 1.5);
    ctx.fillStyle = particle.col;
    ctx.fillRect(particle.x, particle.y, particle.sz, particle.sz);
  }
  ctx.globalAlpha = 1;

  drawSurfaceFx(firstColumn, lastColumn, firstRow, lastRow);
  drawAtmos(firstColumn, lastColumn, firstRow, lastRow);
}
// Lighting is drawn on a small canvas: it starts dark, and every light source cuts a soft hole
// (hole()) into the darkness. The canvas is drawn over the scene in compositeLighting().
function beginLighting(view) {
  const { cameraPixelX, cameraPixelY, inView } = view;
  /* ---- lighting ---- */
  const lightScale = (lightCanvas.width / gameCanvas.width) * pixelScale;
  lightCtx.setTransform(1, 0, 0, 1, 0, 0);
  lightCtx.globalCompositeOperation = 'source-over';
  const darkness = inVoid
    ? 0.99
    : inTent
      ? 0.5
      : inDebug
        ? 0.45
        : Math.min(0.97, 0.87 + level * 0.012 + poisonStrength() * 0.04);
  lightCtx.fillStyle = `rgba(5,4,9,${darkness})`;
  lightCtx.fillRect(0, 0, lightCanvas.width, lightCanvas.height);
  lightCtx.setTransform(
    lightScale,
    0,
    0,
    lightScale,
    (-cameraPixelX * lightScale) / pixelScale,
    (-cameraPixelY * lightScale) / pixelScale
  );
  lightCtx.globalCompositeOperation = 'destination-out';
  const hole = (x, y, radius, alpha) => {
    if (!inView(x, y, radius)) return;
    const gradient = lightCtx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, `rgba(0,0,0,${alpha})`);
    gradient.addColorStop(0.55, `rgba(0,0,0,${alpha * 0.75})`);
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    lightCtx.fillStyle = gradient;
    lightCtx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  };
  Object.assign(view, { hole });
}
// Daylight from the surface, and the light falling down the shaft.
function lightFromSurface(view) {
  const { hole } = view;
  // daylight from the surface and the glow falling down the shaft
  const shaftLeft = shaft.x * TILE_SIZE,
    shaftRight = (shaft.x + 2) * TILE_SIZE;
  if (surface) {
    const daylight = skyDL(),
      groundY = (surface.ground + 4) * TILE_SIZE;
    const gradient = lightCtx.createLinearGradient(0, 0, 0, groundY);
    gradient.addColorStop(0, `rgba(0,0,0,${daylight})`);
    gradient.addColorStop(((surface.ground - 2) * TILE_SIZE) / groundY, `rgba(0,0,0,${daylight})`);
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    lightCtx.fillStyle = gradient;
    lightCtx.fillRect(0, 0, MAP_WIDTH * TILE_SIZE, groundY);
  }
  if (!inVoid) {
    const shaftTopY = shaft.y0 * TILE_SIZE,
      shaftBottomY = (shaft.y1 + 4) * TILE_SIZE;
    const gradient = lightCtx.createLinearGradient(0, shaftTopY, 0, shaftBottomY);
    const topAlpha = surface ? skyDL() : 0.75;
    gradient.addColorStop(0, `rgba(0,0,0,${topAlpha})`);
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    lightCtx.fillStyle = gradient;
    lightCtx.beginPath();
    lightCtx.moveTo(shaftLeft, shaftTopY);
    lightCtx.lineTo(shaftRight, shaftTopY);
    lightCtx.lineTo(shaftRight + 1.2 * TILE_SIZE, shaftBottomY);
    lightCtx.lineTo(shaftLeft - 1.2 * TILE_SIZE, shaftBottomY);
    lightCtx.fill();
    hole((shaftLeft + shaftRight) / 2, (shaft.y1 + 1) * TILE_SIZE, 4.5 * TILE_SIZE, surface ? 0.8 : 0.55);
  }
  Object.assign(view, { shaftLeft, shaftRight });
}
// How strongly poison and a mushroom trip show, from 0 to 1: fully until their last
// POISON_FADE_STEPS or TRIP_FADE_STEPS, then fading out as they wear off.
const POISON_FADE_STEPS = 120;
const TRIP_FADE_STEPS = 90;
const poisonStrength = () => clamp((player.poison || 0) / POISON_FADE_STEPS, 0, 1);
const tripStrength = () => clamp((player.trip || 0) / TRIP_FADE_STEPS, 0, 1);
// The lamp shrinks with poison, in the shop (which has its own lamps), on deep layers, on the other
// side, and while a wisp's darkness lasts, growing back over its last WISP_DARKNESS_FADE_STEPS.
// LAMP_IN_WISP_DARKNESS and WISP_DARKNESS_REGROWTH add up to the full lamp.
const LAMP_POISON_DIMMING = 0.45;
const LAMP_IN_SHOP = 0.55;
const LAMP_IN_WISP_DARKNESS = 0.42;
const WISP_DARKNESS_REGROWTH = 0.58;
const WISP_DARKNESS_FADE_STEPS = 60;
const DIM_LAMP_LAYER = 8;
const LAMP_ON_DEEP_LAYERS = 0.9;
const LAMP_IN_VOID = 0.62;
// The exit door's own light.
const DOOR_LIGHT_RADIUS = 3.4 * TILE_SIZE;
function wispDarknessLamp() {
  if (!(player.dark > 0)) return 1;
  if (player.dark >= WISP_DARKNESS_FADE_STEPS) return LAMP_IN_WISP_DARKNESS;
  return LAMP_IN_WISP_DARKNESS + WISP_DARKNESS_REGROWTH * (1 - player.dark / WISP_DARKNESS_FADE_STEPS);
}
// The player's lamp and the light at the exit door.
function lightAroundPlayer(view) {
  const { playerCenterX, playerCenterY, hole } = view;
  const poisonLevel = poisonStrength();
  if (state !== 'menu') {
    const flick =
      1 +
      Math.sin(frame * 0.13) * 0.015 +
      Math.sin(frame * 0.37) * 0.01 +
      (poisonLevel ? Math.sin(frame * 0.07) * 0.06 * poisonLevel : 0);
    hole(
      playerCenterX + player.face * 3,
      playerCenterY - 4,
      player.lampR *
        TILE_SIZE *
        flick *
        (1 - LAMP_POISON_DIMMING * poisonLevel) *
        (isInShopArea(playerCenterX, playerCenterY) ? LAMP_IN_SHOP : 1) *
        wispDarknessLamp() *
        (level >= DIM_LAMP_LAYER ? LAMP_ON_DEEP_LAYERS : 1) *
        (inVoid ? LAMP_IN_VOID : 1),
      1
    );
  }
  if (!inVoid) hole(door.x + 8, door.y + 12, DOOR_LIGHT_RADIUS, 0.9);
}
// Light from people, decorations, motes, acid, fires, flashes, pickups, springs and lava.
// Each source cuts a hole; warm or coloured ones are also listed in glows for drawGlows().
// Mushroom glow colours by variant.
const MUSHROOM_GLOWS = [
  'rgba(80,230,210,.2)',
  'rgba(150,240,100,.2)',
  'rgba(190,130,255,.2)',
  'rgba(80,230,210,.2)',
];
const BIG_MUSHROOM_GLOWS = ['rgba(90,224,208,.22)', 'rgba(176,122,255,.22)', 'rgba(255,122,184,.22)'];
const GLOWFLOWER_GLOWS = ['rgba(120,230,255,.2)', 'rgba(255,150,220,.2)', 'rgba(180,255,120,.18)'];

// Every light in view: a hole cut into the darkness and, for most, a coloured glow drawn on top.
function collectLightSources(view) {
  const { hole } = view;
  const glows = [];
  // A light at (x, y) whose glow may sit a little lower (glowY) than the hole.
  const light = (x, y, holeRadius, holeStrength, glowRadius, glowColor, glowY = y) => {
    hole(x, y, holeRadius, holeStrength);
    glows.push([x, glowY, glowRadius, glowColor]);
  };
  addNpcLights(light, hole);
  for (const deco of decos) if (!deco.dead) addDecoLight(deco, light);
  addMoteLights(light);
  for (const acidDrop of acids) hole(acidDrop.x, acidDrop.y, TILE_SIZE * 1.1, 0.6);
  extraLight(hole, glows);
  deepLight(hole, glows);
  voidLight(hole, glows);
  secretsLight(hole, glows);
  folkLight(hole, glows);
  if (junk) {
    const merchant = junk.merchant,
      flicker = 1 + Math.sin(frame * 0.27) * 0.07;
    light(
      merchant.x + 21,
      merchant.y + 4,
      4.2 * TILE_SIZE * flicker,
      0.92,
      3 * TILE_SIZE,
      'rgba(255,140,50,.22)'
    );
  }
  for (const fireball of fireballs)
    light(fireball.x + 3, fireball.y + 3, 1.8 * TILE_SIZE, 0.85, 1.4 * TILE_SIZE, 'rgba(255,140,40,.3)');
  addSmallLights(hole);
  addLavaLights(view, light);
  Object.assign(view, { glows });
}
// The coffee drinker's fire and the reading lamps; everyone else carries a faint light.
function addNpcLights(light, hole) {
  for (const npc of npcs) {
    if (npc.type === 'coffee') {
      const flicker = 1 + Math.sin(frame * 0.25 + npc.anim) * 0.07;
      light(
        npc.x + npc.face * 13,
        npc.y - 6,
        4.2 * TILE_SIZE * flicker,
        0.95,
        3 * TILE_SIZE,
        'rgba(255,140,50,.2)'
      );
    } else if (npc.type === 'knitter' || npc.type === 'reader') {
      light(npc.x - npc.face * 12, npc.y - 5, 3.2 * TILE_SIZE, 0.85, 2.2 * TILE_SIZE, 'rgba(255,180,90,.16)');
    } else hole(npc.x, npc.y - 8, 2 * TILE_SIZE, 0.5);
  }
}
// Torches, fires, lanterns, candles and glowing growths.
function addDecoLight(deco, light) {
  const x = deco.tx * TILE_SIZE + 8,
    y = deco.ty * TILE_SIZE + 8;
  if (deco.k === 'ftorch') {
    const flicker = 1 + Math.sin(frame * 0.2 + deco.tx) * 0.06;
    light(x, y - 4, 3.6 * TILE_SIZE * flicker, 0.85, 2.6 * TILE_SIZE, 'rgba(255,150,60,.16)');
  } else if (deco.k === 'torch') {
    const flicker = 1 + Math.sin(frame * 0.2 + deco.tx) * 0.06;
    light(x, y, 3.6 * TILE_SIZE * flicker, 0.85, 2.6 * TILE_SIZE, 'rgba(255,150,60,.16)');
  } else if (deco.k === 'campfire') {
    const flicker = 1 + Math.sin(frame * 0.23) * 0.05 + Math.sin(frame * 0.61) * 0.03;
    light(x, y - 2, 5.5 * TILE_SIZE * flicker, 0.95, 4 * TILE_SIZE * flicker, 'rgba(255,130,40,.22)');
  } else if (deco.k === 'tent' && surface && skyNow().dl < 0.6) {
    light(x + 1, y + 3, 2.6 * TILE_SIZE, 0.8, 1.8 * TILE_SIZE, 'rgba(255,190,90,.22)');
  } else if (deco.k === 'lantern') {
    if (isInsideShop(deco)) {
      // the trader's lanterns burn low and sometimes nearly go out
      const flicker = 0.75 + Math.sin(frame * 0.23 + deco.tx) * 0.12 + (Math.random() < 0.03 ? -0.3 : 0);
      light(x, y + 2, 2.3 * TILE_SIZE * flicker, 0.75, 1.8 * TILE_SIZE, 'rgba(255,120,40,.16)');
    } else {
      light(x, y + 2, 4.5 * TILE_SIZE, 0.9, 3 * TILE_SIZE, 'rgba(255,170,80,.18)');
    }
  } else if (deco.k === 'candle') {
    const flicker = 1 + Math.sin(frame * 0.31 + deco.tx) * 0.1;
    light(x, y, 1.6 * TILE_SIZE * flicker, 0.7, 1.2 * TILE_SIZE, 'rgba(255,150,60,.2)');
  } else if (deco.k === 'mush') {
    light(x, y + 4, 1.6 * TILE_SIZE, 0.55, TILE_SIZE, MUSHROOM_GLOWS[deco.v]);
  } else if (deco.k === 'oldlamp' && deco.v) {
    light(x, y + 4, 2.2 * TILE_SIZE, 0.6, 1.4 * TILE_SIZE, 'rgba(255,180,90,.14)');
  } else if (deco.k === 'bigmush') {
    light(x, y - 14, 3.4 * TILE_SIZE, 0.8, 2.4 * TILE_SIZE, BIG_MUSHROOM_GLOWS[deco.v]);
  } else if (deco.k === 'glowworm') {
    light(x, y + 2, 2 * TILE_SIZE, 0.5, 1.5 * TILE_SIZE, 'rgba(90,210,255,.16)', y + 6);
  } else if (deco.k === 'glowflower') {
    light(x, y + 2, 1.9 * TILE_SIZE, 0.55, 1.3 * TILE_SIZE, GLOWFLOWER_GLOWS[deco.v % 3], y + 3);
  } else if (deco.k === 'crys') {
    light(x, y, 1.8 * TILE_SIZE, 0.5, 1.3 * TILE_SIZE, 'rgba(180,140,255,.18)');
  }
}
function isInsideShop(deco) {
  return (
    shop &&
    deco.tx >= shop.x0 &&
    deco.tx < shop.x0 + shop.w &&
    deco.ty >= shop.y0 &&
    deco.ty < shop.y0 + shop.h
  );
}
// Fireflies blink: each is lit for three quarters of its cycle.
function addMoteLights(light) {
  for (const mote of motes) {
    const moteX = mote.x + Math.sin(frame * mote.s + mote.p) * mote.r,
      moteY = mote.y + Math.cos(frame * mote.s * 1.3 + mote.p) * mote.r * 0.6;
    if ((frame * mote.s * 3 + mote.p) % 6 < 4.5)
      light(moteX, moteY, TILE_SIZE * 0.7, 0.45, TILE_SIZE * 0.6, 'rgba(210,255,140,.22)');
  }
}
// Things that only lift the darkness a little: acid, bombs, flashes, gems and relics, springs.
function addSmallLights(hole) {
  for (const puddle of puddles)
    hole(puddle.tx * TILE_SIZE + 8, puddle.ty * TILE_SIZE - 2, TILE_SIZE * 1.3, 0.55);
  for (const bomb of bombs) hole(bomb.x + 4, bomb.y, TILE_SIZE * 1.2, 0.6);
  for (const flash of flashes) hole(flash.x, flash.y, flash.r * (flash.life / flash.max), 1);
  for (const pickup of pickups)
    if (pickup.kind === 'gem' || pickup.kind === 'relic')
      hole(pickup.x + 3, pickup.y + 3, TILE_SIZE * (pickup.kind === 'relic' ? 1.6 : 0.9), 0.55);
  for (const spring of springs)
    hole(spring.tx * TILE_SIZE + 8, (spring.ty * TILE_SIZE + fallBottom(spring)) / 2, 2 * TILE_SIZE, 0.25);
}
// Open lava in view glows; every second column is enough for an even glow.
function addLavaLights(view, light) {
  const { firstColumn, lastColumn, firstRow, lastRow } = view;
  for (let y = firstRow; y <= lastRow; y++)
    for (let x = firstColumn; x <= lastColumn; x += 2)
      if (grid[tileIndex(x, y)] === LAVA && !IS_LIQUID[tileAt(x, y - 1)])
        light(
          x * TILE_SIZE + 8,
          y * TILE_SIZE + 4,
          2.6 * TILE_SIZE,
          0.75,
          2 * TILE_SIZE,
          'rgba(255,110,30,.22)'
        );
}
// Draws the darkness over the scene, then the full-screen overlays that sit under the glows.
function compositeLighting(view) {
  const { cameraPixelX, cameraPixelY } = view;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(lightCanvas, 0, 0, gameCanvas.width, gameCanvas.height);
  ctx.imageSmoothingEnabled = false;
  drawFlash();
  voidOverlay();
  folkOverlay();
  drawHorror(cameraPixelX, cameraPixelY);
  ctx.setTransform(pixelScale, 0, 0, pixelScale, -cameraPixelX, -cameraPixelY);
  ctx.globalCompositeOperation = 'lighter';
}
// Additive coloured glows, then fireflies.
function drawGlows(view) {
  const { playerCenterX, playerCenterY, inView, shaftLeft, shaftRight, glows } = view;
  const glow = (x, y, radius, color) => {
    if (!inView(x, y, radius)) return;
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  };
  // warm light spilling down the shaft
  if (!inVoid) {
    const shaftTopY = shaft.y0 * TILE_SIZE,
      shaftBottomY = (shaft.y1 + 3) * TILE_SIZE;
    const gradient = ctx.createLinearGradient(0, shaftTopY, 0, shaftBottomY);
    gradient.addColorStop(0, surface ? 'rgba(255,214,150,.22)' : 'rgba(255,200,130,.16)');
    gradient.addColorStop(1, 'rgba(255,190,120,0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(shaftLeft, shaftTopY);
    ctx.lineTo(shaftRight, shaftTopY);
    ctx.lineTo(shaftRight + 1 * TILE_SIZE, shaftBottomY);
    ctx.lineTo(shaftLeft - 1 * TILE_SIZE, shaftBottomY);
    ctx.fill();
    if (!surface) glow((shaftLeft + shaftRight) / 2, shaftTopY + 4, 3 * TILE_SIZE, 'rgba(255,214,150,.25)');
  }
  if (state !== 'menu')
    glow(playerCenterX + player.face * 3, playerCenterY - 6, 4 * TILE_SIZE, 'rgba(255,190,100,.10)');
  glow(door.x + 8, door.y + 12, 2.5 * TILE_SIZE, 'rgba(255,150,60,.16)');
  for (const glowSpot of glows) glow(glowSpot[0], glowSpot[1], glowSpot[2], glowSpot[3]);
  for (const acidDrop of acids) glow(acidDrop.x, acidDrop.y, 10, 'rgba(150,255,60,.35)');
  for (const puddle of puddles)
    glow(puddle.tx * TILE_SIZE + 8, puddle.ty * TILE_SIZE - 1, 13, 'rgba(150,255,60,.22)');
  for (const flash of flashes)
    glow(flash.x, flash.y, flash.r * 0.7 * (flash.life / flash.max), 'rgba(255,170,80,.45)');
  for (const pickup of pickups)
    if (pickup.kind === 'relic') glow(pickup.x + 4, pickup.y + 4, 14, 'rgba(255,200,90,.3)');
  ctx.globalCompositeOperation = 'source-over';
  for (const fly of flies) {
    if (!inView(fly.x, fly.y, 4)) continue;
    const alpha = 0.5 + 0.5 * Math.sin(fly.ph * 3);
    ctx.fillStyle = `rgba(216,255,106,${alpha})`;
    ctx.fillRect(fly.x, fly.y, 1, 1);
    ctx.fillStyle = `rgba(216,255,106,${alpha * 0.25})`;
    ctx.fillRect(fly.x - 1, fly.y - 1, 3, 3);
  }
}
// Diamonds in the walls sparkle now and then, even in the dark.
function drawGemSparkles(view) {
  const { firstColumn, lastColumn, firstRow, lastRow } = view;
  for (let y = firstRow; y <= lastRow; y++)
    for (let x = firstColumn; x <= lastColumn; x++) {
      if (grid[tileIndex(x, y)] !== DIAMOND) continue;
      const hashed = hash(x, y),
        phase = (frame + hashed) % 110;
      if (phase < 10) {
        const alpha = 1 - Math.abs(phase - 5) / 5,
          sparkleX = x * TILE_SIZE + 3 + ((hashed >> 4) % 10),
          sparkleY = y * TILE_SIZE + 3 + ((hashed >> 8) % 10);
        ctx.fillStyle = `rgba(220,255,255,${alpha})`;
        ctx.fillRect(sparkleX, sparkleY, 1, 1);
        ctx.fillStyle = `rgba(140,240,255,${alpha * 0.7})`;
        ctx.fillRect(sparkleX - 1, sparkleY, 1, 1);
        ctx.fillRect(sparkleX + 1, sparkleY, 1, 1);
        ctx.fillRect(sparkleX, sparkleY - 1, 1, 1);
        ctx.fillRect(sparkleX, sparkleY + 1, 1, 1);
      }
    }
}
// Enemy eyes, drawn after the darkness so they shine in it.
function drawFoeEyes(view) {
  const { inView } = view;
  for (const foe of foes) {
    if (foe.dead || !inView(foe.x, foe.y, 20)) continue;
    if (EXTRA_DRAW[foe.type]) {
      extraEyes(foe);
    } else if (foe.type === 'wolf') {
      const eyeX = foe.face > 0 ? foe.x + foe.w / 2 + 9 : foe.x + foe.w / 2 - 10,
        eyeY = foe.y + foe.h - 10;
      if (((frame + foe.anim * 7) | 0) % 200 >= 6) {
        ctx.fillStyle = foe.st === 'chase' ? '#ff6a3a' : '#ffc24a';
        ctx.fillRect(eyeX, eyeY, 1, 1);
        ctx.fillStyle = 'rgba(255,170,60,.35)';
        ctx.fillRect(eyeX - 1, eyeY - 1, 3, 3);
      }
    } else if (foe.type === 'snake') {
      const raise = foe.st === 'coil' ? 5 : foe.st === 'strike' ? 2 : 0,
        eyeX = foe.x + foe.w / 2 + (foe.face > 0 ? 8 : -9),
        eyeY = foe.y + foe.h - 3 - raise;
      ctx.fillStyle = 'rgba(255,220,80,.9)';
      ctx.fillRect(eyeX, eyeY, 1, 1);
    } else if (foe.type === 'mummy') {
      const eyeX = foe.x + foe.w / 2 + (foe.face > 0 ? 2 : -3),
        eyeY = foe.y + foe.h - 15;
      ctx.fillStyle = foe.st === 'chase' ? 'rgba(200,255,110,.95)' : 'rgba(150,180,100,.7)';
      ctx.fillRect(eyeX, eyeY, 1, 1);
      ctx.fillRect(eyeX + (foe.face > 0 ? 2 : -2), eyeY, 1, 1);
      if (foe.st === 'chase') {
        ctx.fillStyle = 'rgba(200,255,110,.25)';
        ctx.fillRect(eyeX - 1, eyeY - 1, 5, 3);
      }
    } else {
      const hang = foe.st === 'hang',
        eyeX = foe.x + foe.w / 2 + (foe.face > 0 ? 3 : -4),
        eyeY = hang ? foe.y + foe.h / 2 - 0.5 : foe.y + foe.h / 2;
      ctx.fillStyle = 'rgba(255,70,50,.85)';
      ctx.fillRect(eyeX, eyeY, 1, 1);
      ctx.fillRect(eyeX + (foe.face > 0 ? 1 : -1), eyeY, 1, 1);
    }
  }
}
// Small glints: the trader's eye, recipe and lore pickups.
function drawGlints(view) {
  if (shop && frame % 260 > 6) {
    const merchant = shop.merchant;
    ctx.fillStyle = 'rgba(255,210,90,.95)';
    ctx.fillRect(merchant.x + 5, merchant.y + 6, 1, 1);
    ctx.fillRect(merchant.x + 9, merchant.y + 6, 1, 1);
    ctx.fillStyle = 'rgba(255,200,90,.25)';
    ctx.fillRect(merchant.x + 4, merchant.y + 5, 7, 3);
  }
  for (const pickup of pickups)
    if (pickup.kind === 'recipe' && (frame + (pickup.x | 0)) % 120 < 6) {
      ctx.fillStyle = 'rgba(220,235,255,.9)';
      ctx.fillRect(pickup.x + 6, pickup.y - 1, 1, 1);
      ctx.fillRect(pickup.x + 5, pickup.y, 3, 1);
    }
  for (const pickup of pickups)
    if (pickup.kind === 'lore' && (frame + (pickup.x | 0)) % 140 < 6) {
      ctx.fillStyle = 'rgba(255,250,230,.9)';
      ctx.fillRect(pickup.x + 6, pickup.y - 1, 1, 1);
      ctx.fillRect(pickup.x + 5, pickup.y, 3, 1);
    }
}
// The aim marker: the tile under the cursor or the tile the keys aim at.
function drawAimMarker(view) {
  const { playerCenterX, playerCenterY } = view;
  if (state === 'play' && !player.dead) {
    if (mouse.seen && mouse.inside && !isCoarsePointer) {
      const aim = mouseAim();
      if (aim.tx !== null) {
        ctx.strokeStyle = 'rgba(255,236,170,.75)';
        ctx.lineWidth = 2 / pixelScale;
        ctx.strokeRect(aim.tx * TILE_SIZE + 0.5, aim.ty * TILE_SIZE + 0.5, TILE_SIZE - 1, TILE_SIZE - 1);
      }
      const cursor = mouseWorld();
      ctx.fillStyle = 'rgba(255,236,170,.9)';
      ctx.fillRect(cursor.x - 3, cursor.y, 2, 1);
      ctx.fillRect(cursor.x + 2, cursor.y, 2, 1);
      ctx.fillRect(cursor.x, cursor.y - 3, 1, 2);
      ctx.fillRect(cursor.x, cursor.y + 2, 1, 2);
    }
    if (player.compass) {
      const dx = door.x + 8 - playerCenterX,
        dy = door.y + 12 - playerCenterY,
        distance = Math.hypot(dx, dy);
      if (distance > 5 * TILE_SIZE) {
        const angle = Math.atan2(dy, dx);
        ctx.save();
        ctx.translate(playerCenterX + Math.cos(angle) * 22, playerCenterY + Math.sin(angle) * 22);
        ctx.rotate(angle);
        ctx.fillStyle = 'rgba(242,200,75,.85)';
        ctx.beginPath();
        ctx.moveTo(5, 0);
        ctx.lineTo(-3, -3);
        ctx.lineTo(-1, 0);
        ctx.lineTo(-3, 3);
        ctx.fill();
        ctx.restore();
      }
    }
  }
}
// Full-screen effects: a red tint deep down, the spore trip and heat shimmer.
function drawScreenTints(view) {
  const { cameraPixelX, cameraPixelY } = view;
  if (level >= 7 && !domain && state === 'play') {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = `rgba(${level >= 9 ? 60 : 40},0,6,${Math.min(0.16, 0.05 + (level - 7) * 0.035)})`;
    ctx.fillRect(0, 0, gameCanvas.width, gameCanvas.height);
    ctx.setTransform(pixelScale, 0, 0, pixelScale, -cameraPixelX, -cameraPixelY);
  }
  if (player.trip > 0 && state === 'play') {
    const trip = tripStrength();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (!shimC || shimC.width !== gameCanvas.width || shimC.height !== gameCanvas.height)
      shimC = makeCanvas(gameCanvas.width, gameCanvas.height);
    const context = shimC.getContext('2d');
    context.clearRect(0, 0, gameCanvas.width, gameCanvas.height);
    context.drawImage(gameCanvas, 0, 0);
    const band = Math.max(3, Math.round(5 * pixelRatio));
    for (let row = 0; row < gameCanvas.height; row += band) {
      const offset = Math.sin(frame * 0.05 + (row * 0.012) / pixelRatio) * pixelScale * 2.2 * trip;
      ctx.drawImage(shimC, 0, row, gameCanvas.width, band, offset, row, gameCanvas.width, band);
    }
    ctx.setTransform(pixelScale, 0, 0, pixelScale, -cameraPixelX, -cameraPixelY);
  }
  if (biome === 'hot') {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (!shimC || shimC.width !== gameCanvas.width || shimC.height !== gameCanvas.height)
      shimC = makeCanvas(gameCanvas.width, gameCanvas.height);
    const context = shimC.getContext('2d');
    context.clearRect(0, 0, gameCanvas.width, gameCanvas.height);
    context.drawImage(gameCanvas, 0, 0);
    const band = Math.max(2, Math.round(3 * pixelRatio));
    for (let row = 0; row < gameCanvas.height; row += band) {
      const offset = Math.sin(frame * 0.09 + (row * 0.045) / pixelRatio) * Math.max(1, pixelScale * 0.45);
      ctx.drawImage(shimC, 0, row, gameCanvas.width, band, offset, row, gameCanvas.width, band);
    }
    ctx.fillStyle = 'rgba(255,110,40,.07)';
    ctx.fillRect(0, 0, gameCanvas.width, gameCanvas.height);
    ctx.setTransform(pixelScale, 0, 0, pixelScale, -cameraPixelX, -cameraPixelY);
  } else {
    const tint = {
      cold: 'rgba(120,170,255,.07)',
      moss: 'rgba(90,170,60,.06)',
      shroom: 'rgba(170,90,230,.07)',
      void: 'rgba(50,0,16,.1)',
      desert: 'rgba(255,200,120,.06)',
    }[biome];
    if (tint) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = tint;
      ctx.fillRect(0, 0, gameCanvas.width, gameCanvas.height);
      ctx.setTransform(pixelScale, 0, 0, pixelScale, -cameraPixelX, -cameraPixelY);
    }
  }
  ctx.setTransform(pixelScale, 0, 0, pixelScale, -cameraPixelX, -cameraPixelY);
  ctx.font = '600 7px "Pixelify Sans", monospace';
  ctx.textAlign = 'center';
}
// Floating texts such as money and item names.
function drawFloatingTexts(view) {
  for (const floatingText of texts) {
    ctx.globalAlpha = Math.min(1, floatingText.life / 20);
    ctx.fillStyle = '#000';
    ctx.fillText(floatingText.txt, floatingText.x + 0.5, floatingText.y + 0.5);
    ctx.fillStyle = floatingText.col;
    ctx.fillText(floatingText.txt, floatingText.x, floatingText.y);
  }
  ctx.globalAlpha = 1;
}
// Minimap pixels per tile.
const MINIMAP_SCALE = 3;
// Minimap colour of each seen tile kind; other solid tiles are grey, and dirt is green in the moss biome.
const MINIMAP_TILE_COLORS = {
  [SAND]: '#b8a070',
  [AIR]: '#2a2226',
  [WATER]: '#2a6ab0',
  [LAVA]: '#e2601e',
  [ICE]: '#a8d8f0',
  [GOLD]: '#c9a23a',
  [DIAMOND]: '#4ad6ee',
  [SHOP_WALL]: '#c4744a',
  [BRICK]: '#a8865a',
  [GLYPH]: '#a8865a',
  [BEDROCK]: '#141216',
  [VAULT]: '#3a3e4a',
  [VAULT_DOOR]: '#c8a030',
};
const MINIMAP_SKY_COLOR = '#5a6a8a';
const MINIMAP_OTHER_COLOR = '#5a5058';
const MINIMAP_MOSS_DIRT_COLOR = '#3e5a2a';
// The map: the open sky and every tile seen so far, the door and the traders once seen, and a
// blinking dot for the player.
function drawMini() {
  const element = $('mini'),
    context = element.getContext('2d');
  element.width = MAP_WIDTH * MINIMAP_SCALE;
  element.height = MAP_HEIGHT * MINIMAP_SCALE;
  context.fillStyle = '#08060a';
  context.fillRect(0, 0, element.width, element.height);
  drawMiniTiles(context);
  drawMiniLandmarks(context);
  context.fillStyle = (frame >> 4) % 2 ? '#fff' : '#f2c84b';
  context.fillRect(
    ((player.x + player.w / 2) / TILE_SIZE) * MINIMAP_SCALE - 2,
    ((player.y + player.h / 2) / TILE_SIZE) * MINIMAP_SCALE - 2,
    4,
    4
  );
}
function drawMiniTiles(context) {
  for (let y = 0; y < MAP_HEIGHT; y++)
    for (let x = 0; x < MAP_WIDTH; x++) {
      const i = tileIndex(x, y);
      if (openSkyTiles[i]) context.fillStyle = MINIMAP_SKY_COLOR;
      else if (seen[i]) context.fillStyle = minimapTileColor(grid[i]);
      else continue;
      context.fillRect(x * MINIMAP_SCALE, y * MINIMAP_SCALE, MINIMAP_SCALE, MINIMAP_SCALE);
    }
}
function minimapTileColor(tile) {
  if (tile === DIRT && biome === 'moss') return MINIMAP_MOSS_DIRT_COLOR;
  return MINIMAP_TILE_COLORS[tile] || MINIMAP_OTHER_COLOR;
}
// The door to the next layer, Reijo's scrap stall and Sabu's shop, each once its spot has been seen.
function drawMiniLandmarks(context) {
  const scale = MINIMAP_SCALE;
  if (seen[tileIndex(Math.floor(door.x / TILE_SIZE), Math.floor((door.y + 16) / TILE_SIZE))]) {
    context.fillStyle = '#ffb347';
    context.fillRect((door.x / TILE_SIZE) * scale - 1, (door.y / TILE_SIZE) * scale, scale + 2, scale * 2);
  }
  if (junk && seen[tileIndex(junk.x0 + 3, junk.y0 + 3)]) {
    context.fillStyle = '#c8a030';
    context.fillRect((junk.x0 + 3) * scale - 2, (junk.y0 + 2) * scale, 6, 6);
  }
  if (shop && seen[tileIndex(shop.x0 + 6, shop.y0 + 3)]) {
    context.fillStyle = '#3d5fb8';
    context.fillRect((shop.x0 + 6) * scale - 2, (shop.y0 + 2) * scale, 6, 6);
  }
}
function toggleMap() {
  mapOn = !mapOn;
  $('mini').hidden = !mapOn;
  $('mapBtn').setAttribute('aria-pressed', String(mapOn));
  if (mapOn) drawMini();
}

/* =========================================================== HUD */
const heartSVG = (full, poisoned) =>
  `<svg viewBox="0 0 16 15"><path d="M8 14 1.5 7.5A3.6 3.6 0 0 1 8 3a3.6 3.6 0 0 1 6.5 4.5Z" fill="${full ? (poisoned ? '#6fbf2a' : '#e2483d') : 'none'}" stroke="${full ? (poisoned ? '#b8f07a' : '#ff8a7a') : '#6a4a4e'}" stroke-width="1.4"/></svg>`;
let hudCache = '',
  hbCache = '';
// Timed effects shown as chips under the health bar: the player field that counts down (in steps),
// the chip colour and its text key.
const STATUS_CHIPS = [
  ['haste', '#ffb347', 'stHaste'],
  ['trip', '#d8a0ff', 'stTrip'],
  ['poison', '#9be86a', 'stPoison'],
];
// The status chips and the minimap are refreshed every 15 steps, four times a second.
const HUD_SLOW_REFRESH_STEPS = 15;

// Updates the heads-up display. Parts that rarely change are rebuilt only when their inputs change.
function hud() {
  $('lvlNum').textContent = inVoid ? '???' : inDebug ? 'DBG' : inTent ? '⌂' : level;
  updateHudCounters();
  if (frame % HUD_SLOW_REFRESH_STEPS === 0) updateStatusChips();
  const filter = screenEffectFilter();
  if (gameCanvas.style.filter !== filter) gameCanvas.style.filter = filter;
  const hotbarKey = [
    player.stones,
    player.bombs,
    player.ropes,
    player.ammo,
    player.arrows,
    player.slot,
    player.wi,
    player.weapons.length,
    player.rod,
    player.pick,
    player.drill,
    Math.round(player.fuel),
    LANG,
    player.fires,
    player.planks,
    player.torches,
    player.souls,
  ].join('|');
  if (hotbarKey !== hbCache) {
    hbCache = hotbarKey;
    renderHotbar();
  }
  const hurtFlash = $('hurt');
  const hurtOpacity = +hurtFlash.style.opacity || 0;
  if (hurtOpacity > 0) hurtFlash.style.opacity = Math.max(0, hurtOpacity - 0.03).toFixed(2);
  // poison darkens the edges of the screen, pulsing
  $('vign').style.opacity =
    player.poison > 0
      ? (Math.min(1, player.poison / 90) * (0.75 + 0.25 * Math.sin(frame * 0.12))).toFixed(2)
      : 0;
  if (mapOn && frame % HUD_SLOW_REFRESH_STEPS === 0) drawMini();
}
// Hearts, money, drill fuel and depth.
function updateHudCounters() {
  const depth = curDepth(),
    poisoned = player.poison > 0;
  const key = [
    player.hp,
    player.money,
    Math.round(player.fuel),
    depth,
    player.maxHp,
    LANG,
    poisoned,
    level,
    inVoid,
  ].join('|');
  if (key === hudCache) return;
  hudCache = key;
  let hearts = '';
  for (let i = 0; i < Math.max(4, player.maxHp, player.hp); i++) hearts += heartSVG(i < player.hp, poisoned);
  $('hp').innerHTML = hearts;
  $('money').textContent = formatMoney(player.money);
  $('fuel').style.width = player.fuel + '%';
  $('depth').textContent = depth + ' m';
}
// A chip with the seconds left for each timed effect.
function updateStatusChips() {
  const chips = STATUS_CHIPS.filter(([field]) => player[field] > 0).map(
    ([field, color, textKey]) =>
      `<span class="chip" style="background:${color}">${escapeHtml(t(textKey))} ${Math.ceil(player[field] / 60)}</span>`
  );
  const element = $('status'),
    html = chips.join('');
  if (element.innerHTML !== html) element.innerHTML = html;
  element.hidden = !chips.length;
}
// Poison blurs and greys the view; a trip shifts its colours back and forth.
function screenEffectFilter() {
  const poison = poisonStrength(),
    trip = tripStrength();
  let filter =
    poison > 0
      ? `blur(${(0.5 + poison * 1.3).toFixed(1)}px) saturate(${(1 - poison * 0.35).toFixed(2)})`
      : '';
  if (trip > 0)
    filter += ` hue-rotate(${Math.round(Math.sin(frame * 0.02) * 160 * trip)}deg) saturate(${(1 + trip * 0.6).toFixed(2)})`;
  return filter;
}
let toastTimer = 0;
function showToast(big, small, kick) {
  $('toastKick').textContent = kick || '';
  $('toastBig').textContent = big;
  $('toastSmall').textContent = small;
  $('toast').classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').classList.remove('on'), 3600);
}
