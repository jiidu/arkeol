/*
  Arkeol v0.3.5 · Copyright (C) 2026 JP Hakoluoto
  Free software under the GNU GPL v3 or later, with an attribution term (see LICENSE and NOTICE).
  junk.js – Reijo the scrap dealer, scrap weapons that wear out, fishing spots,
            the opening walk and the iris wipe between layers
*/
'use strict';
let junk = null,
  curShop = null,
  tossed = [],
  fishSpots = {},
  introT = 0,
  iris = null;

/* ------------------------------------------------ Reijo's scrap stall */
const JUNK_ITEMS = [
  {
    id: 'spistol',
    n: { en: 'Scrap pistol', fi: 'Romupistooli' },
    d: {
      en: 'Welded from a bicycle frame. Fires about ten times, then falls apart. Comes with 10 rounds.',
      fi: 'Hitsattu polkupyörän rungosta. Laukeaa kymmenisen kertaa ja hajoaa. Mukana 10 patruunaa.',
    },
    p: 450,
    ic: 'pistol',
    ok: () => !player.weapons.includes('pistol'),
    buy: () => {
      giveWeapon('pistol');
      player.wdur.pistol = 10;
      player.ammo += 10;
    },
  },
  {
    id: 'sgun',
    n: { en: 'Scrap shotgun', fi: 'Romuhaulikko' },
    d: {
      en: 'Two water pipes and a lot of hope. Six shots before it gives up. Comes with 6 rounds.',
      fi: 'Kaksi vesiputkea ja paljon toivoa. Kuusi laukausta ennen kuin se luovuttaa. Mukana 6 patruunaa.',
    },
    p: 700,
    ic: 'gun',
    ok: () => !player.weapons.includes('gun'),
    buy: () => {
      giveWeapon('gun');
      player.wdur.gun = 6;
      player.ammo += 6;
    },
  },
  {
    id: 'jammo',
    n: { en: 'Box of rounds', fi: 'Patruunarasia' },
    d: { en: '+8 rounds. Mostly the right calibre.', fi: '+8 patruunaa. Enimmäkseen oikeaa kaliiperia.' },
    p: 280,
    ic: 'ammo',
    ok: () => true,
    buy: () => {
      player.ammo += 8;
    },
  },
  {
    id: 'jscrap',
    n: { en: 'Bag of scrap', fi: 'Romusäkki' },
    d: { en: '3 scrap and 2 wood for crafting.', fi: '3 romua ja 2 puuta käsitöihin.' },
    p: 160,
    ic: 'm_scrap',
    ok: () => true,
    buy: () => {
      player.mats.scrap = (player.mats.scrap || 0) + 3;
      player.mats.wood = (player.mats.wood || 0) + 2;
    },
  },
  {
    id: 'jfuel',
    n: { en: 'Dented jerrycan', fi: 'Lommoinen kanisteri' },
    d: {
      en: 'Half a tank for the drill. Smells a bit odd.',
      fi: 'Puoli tankkia poraan. Haisee vähän oudolta.',
    },
    p: 180,
    ic: 'fuel',
    ok: () => player.hasDrill && player.fuel < FULL_TANK,
    buy: () => addFuel(FULL_TANK / 2),
  },
  {
    id: 'jdrill',
    n: { en: 'Drill', fi: 'Pora' },
    d: {
      en: 'Bores through rock fast. Runs on fuel; comes with a full tank.',
      fi: 'Poraa kiven läpi nopeasti. Kulkee bensalla, tankki täynnä.',
    },
    p: 900,
    ic: 'drill',
    once: true,
    ok: () => !player.hasDrill,
    buy: () => {
      player.hasDrill = true;
      player.fuel = FULL_TANK;
      renderHotbar();
    },
  },
  {
    id: 'jdrill2',
    n: { en: 'Golden drill', fi: 'Kultapora' },
    d: {
      en: 'Drills almost twice as fast and saves fuel.',
      fi: 'Poraa lähes kaksi kertaa nopeammin ja säästää bensaa.',
    },
    p: 2200,
    ic: 'drill2',
    once: true,
    ok: () => player.hasDrill && player.drill < 2,
    buy: () => {
      player.drill = 2;
    },
  },
  {
    id: 'jcoffee',
    n: { en: 'Tin of coffee', fi: 'Kahvipurkki' },
    d: { en: '3 portions of coffee beans for pan coffee.', fi: '3 annosta kahvipapuja pannukahveihin.' },
    p: 140,
    ic: 'm_beans',
    ok: () => true,
    buy: () => {
      player.mats.beans = (player.mats.beans || 0) + 3;
    },
  },
  {
    id: 'jplank',
    n: { en: 'Stack of planks', fi: 'Lautapino' },
    d: { en: '6 wooden blocks for bridges and steps.', fi: '6 puupalikkaa siltoihin ja portaisiin.' },
    p: 90,
    ic: 'plank',
    ok: () => true,
    buy: () => {
      player.planks = (player.planks || 0) + 6;
      renderHotbar();
    },
  },
  {
    id: 'jhat',
    n: { en: 'Hard hat', fi: 'Kypärä' },
    d: {
      en: 'From a building site by the big lake, 2008. For the wardrobe.',
      fi: 'Järvikaupungin työmaalta, 2008. Vaatekaappiin.',
    },
    p: 300,
    ic: 'm_scrap',
    once: true,
    ok: () => !ownsWardrobeItem('h:hardhat'),
    buy: () => gainCosmetic('h:hardhat'),
  },
];
const REIJO = {
  name: 'Reijo',
  hi: {
    en: [
      'Well hello there. Come and look, everything works. Mostly.',
      'Junk? This is quality scrap, friend. Hand-picked from the finest tunnels.',
      "They say I talk too much. I don't see it myself, but they do say it.",
    ],
    fi: [
      'No terve terve. Tule kahtomaan, kaikki toimii. Melekeen.',
      'Romua? Tämä on laaturomua, hyvä ystävä. Käsin valittua parhaista tunneleista.',
      'Sanovat että minä puhun liikoja. En minä sitä huomaa, mutta niin ne sanoo.',
    ],
  },
  buy: {
    en: [
      'There you go. If it breaks, it was already broken.',
      'Good choice. Throw it away when it gives up, I find them again anyway.',
      'Sold! No refunds, no returns, no questions.',
    ],
    fi: [
      'Kas niin. Jos se hajoaa, se oli jo valamiiks rikki.',
      'Hyvä valinta. Heitä pois ku se luovuttaa, minä löyvän ne kuitenni uuvestaan.',
      'Myyty! Ei palautuksia, ei vaihtoja, ei kyssymyksiä.',
    ],
  },
  no: {
    en: ['Money first, friend. Even down here.', "You're a bit short. Go and dig a bit more."],
    fi: ['Raha ensin, hyvä ystävä. Täälläi alhaalla.', 'Vähän jää vajjaaksi. Käy kaevamassa lissee.'],
  },
};
function drawJunkMerchant(merchant) {
  const x = Math.round(merchant.x),
    y = Math.round(merchant.y),
    bob = Math.sin(frame * 0.04) > 0.92 ? 1 : 0;
  // oil-drum fire beside him
  fillRect(x + 17, y + 8, 8, 10, '#5e3a24');
  fillRect(x + 17, y + 10, 8, 1, '#3a2618');
  fillRect(x + 17, y + 15, 8, 1, '#3a2618');
  const flicker = Math.sin(frame * 0.3);
  fillRect(x + 18, y + 5 + flicker * 0.5, 6, 3, '#ff8a2a');
  fillRect(x + 19, y + 3 + flicker, 4, 3, '#ffcf5a');
  fillRect(x + 20, y + 2 + flicker, 2, 2, '#fff1b0');
  if (frame % 7 === 0)
    parts.push({
      x: x + 21,
      y: y + 2,
      vx: rand(-0.2, 0.2),
      vy: -0.6,
      life: 22,
      max: 22,
      col: '#ffcf7a',
      g: -0.01,
      sz: 1,
    });
  // Reijo: overalls, flannel, cap, grey beard, wrench
  fillRect(x + 2, y + 14, 4, 4, '#2a3a5a');
  fillRect(x + 8, y + 14, 4, 4, '#2a3a5a');
  fillRect(x + 1, y + 17, 5, 1, '#1a1410');
  fillRect(x + 8, y + 17, 5, 1, '#1a1410');
  fillRect(x + 1, y + 6 + bob, 12, 9, '#3a5a8a');
  fillRect(x + 1, y + 6 + bob, 12, 1, '#4a6a9a');
  fillRect(x + 3, y + 6 + bob, 8, 3, '#a03a2a');
  fillRect(x + 5, y + 6 + bob, 1, 3, '#7a2a1e');
  fillRect(x + 8, y + 6 + bob, 1, 3, '#7a2a1e');
  fillRect(x + 3, y - 1 + bob, 8, 7, '#e0b090');
  fillRect(x + 3, y + 3 + bob, 8, 4, '#c8c4bc');
  fillRect(x + 4, y + 2 + bob, 6, 1, '#c8c4bc');
  fillRect(x + 8, y + 1 + bob, 1, 1, '#1a1410');
  fillRect(x + 5, y + 1 + bob, 1, 1, '#1a1410');
  fillRect(x + 6, y + 4 + bob, 2, 1, '#8a6a5a');
  fillRect(x + 2, y - 3 + bob, 10, 3, '#c8a030');
  fillRect(x + 9, y - 1 + bob, 5, 1, '#a08020');
  fillRect(x + 3, y - 3 + bob, 8, 1, '#e0c050');
  fillRect(x + 13, y + 8 + bob, 2, 5, '#e0b090');
  fillRect(x + 13, y + 5 + bob, 2, 4, '#8f99a3');
  fillRect(x + 12, y + 4 + bob, 4, 2, '#8f99a3');
}
function drawReijoPortrait(canvas) {
  const context = canvas.getContext('2d');
  canvas.width = 32;
  canvas.height = 32;
  const paint = (x, y, w, h, color) => {
    context.fillStyle = color;
    context.fillRect(x, y, w, h);
  };
  paint(0, 0, 32, 32, '#2a2026');
  paint(4, 26, 24, 6, '#3a5a8a');
  paint(10, 26, 12, 4, '#a03a2a');
  paint(8, 8, 16, 16, '#e0b090');
  paint(8, 17, 16, 8, '#c8c4bc');
  paint(10, 15, 12, 3, '#c8c4bc');
  paint(11, 12, 3, 2, '#1a1410');
  paint(18, 12, 3, 2, '#1a1410');
  paint(14, 19, 4, 2, '#8a6a5a');
  paint(6, 4, 20, 6, '#c8a030');
  paint(6, 4, 20, 2, '#e0c050');
  paint(20, 8, 9, 2, '#a08020');
}
function nearJunk(cx, cy) {
  return (
    junk &&
    Math.abs(junk.merchant.x + 7 - cx) < MERCHANT_REACH_X &&
    Math.abs(junk.merchant.y + 9 - cy) < MERCHANT_REACH_Y
  );
}

/* ------------------------------------------------ scrap weapons wear out and get tossed */
// A worn junk weapon creaks during its last few uses, then falls apart and is tossed away.
const WEAPON_CREAK_USES = 2;
const BROKEN_WEAPON_TOSS_SPEED = 2.2;
const BROKEN_WEAPON_TOSS_UP_SPEED = 3.2;
const BROKEN_WEAPON_SPIN = 0.3;
const BROKEN_WEAPON_LIFE = 120;
const BROKEN_WEAPON_SECOND_KNOCK_MS = 200;
function wearWeapon(weapon) {
  if (!player.wdur || player.wdur[weapon] === undefined) return;
  player.wdur[weapon]--;
  if (player.wdur[weapon] <= WEAPON_CREAK_USES && player.wdur[weapon] > 0)
    floatText(player.x + 5, player.y - 8, t('creaks'), '#c7d3d9');
  if (player.wdur[weapon] <= 0) {
    const position = player.weapons.indexOf(weapon);
    player.weapons = player.weapons.filter(other => other !== weapon);
    player.wi = Math.max(0, Math.min(position, player.weapons.length - 1));
    if (!player.weapons.length && player.slot === 1) player.slot = 5;
    tossed.push({
      x: player.x + 5,
      y: player.y + 4,
      vx: -player.face * BROKEN_WEAPON_TOSS_SPEED,
      vy: -BROKEN_WEAPON_TOSS_UP_SPEED,
      rot: 0,
      vr: -player.face * BROKEN_WEAPON_SPIN,
      life: BROKEN_WEAPON_LIFE,
      k: weapon,
    });
    sfx.knock();
    setTimeout(() => sfx.knock(), BROKEN_WEAPON_SECOND_KNOCK_MS);
    floatText(player.x + 5, player.y - 12, t('fellApart', tr(WEAPONS[weapon].n)), '#ffb0a0');
    renderHotbar();
    showSlotName();
  }
}
// A tossed broken weapon falls, and bounces off the floor losing speed and spin.
const TOSSED_GRAVITY = 0.25;
const TOSSED_MAX_FALL_SPEED = 6;
const TOSSED_BOUNCE = 0.35;
const TOSSED_FRICTION = 0.6;
const TOSSED_SPIN_LOSS = 0.5;
function updateTossed() {
  for (const thrown of tossed) {
    applyGravity(thrown, TOSSED_GRAVITY, TOSSED_MAX_FALL_SPEED);
    thrown.x += thrown.vx;
    thrown.y += thrown.vy;
    thrown.rot += thrown.vr;
    thrown.life--;
    if (isSolid(Math.floor(thrown.x / TILE_SIZE), Math.floor((thrown.y + 2) / TILE_SIZE))) {
      thrown.vy *= -TOSSED_BOUNCE;
      thrown.vx *= TOSSED_FRICTION;
      thrown.vr *= TOSSED_SPIN_LOSS;
      thrown.y -= 2;
    }
  }
  tossed = tossed.filter(thrown => thrown.life > 0);
}
function drawTossed() {
  for (const thrown of tossed) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, thrown.life / 30);
    ctx.translate(thrown.x, thrown.y);
    ctx.rotate(thrown.rot);
    if (thrown.k === 'pistol') {
      fillRect(-3, -1, 7, 2, '#5e6670');
      fillRect(-3, 0, 2, 3, '#6b4426');
    } else {
      fillRect(-6, -1, 11, 2, '#5e6670');
      fillRect(-6, 0, 4, 3, '#6b4426');
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

/* ------------------------------------------------ fishing spots run out after a few fish */
const spotKey = (x, y) => Math.floor(x / (4 * TILE_SIZE)) + ',' + Math.floor(y / (3 * TILE_SIZE));
function spotLeft(x, y) {
  const key = spotKey(x, y);
  if (!fishSpots[key]) fishSpots[key] = { n: 0, max: 2 + Math.floor(Math.random() * 3) };
  return fishSpots[key].max - fishSpots[key].n;
}
function spotCaught(x, y) {
  spotLeft(x, y);
  const spot = fishSpots[spotKey(x, y)];
  spot.n++;
  if (spot.n >= spot.max)
    setTimeout(() => floatText(player.x + 5, player.y - 10, t('fishGone'), '#c7d3d9'), 700);
}

/* ------------------------------------------------ opening walk: out of the tent and into the shaft */
function startAtTent() {
  if (!surface || !shaft) return;
  const tx = shaft.x - 4;
  player.x = tx * TILE_SIZE + 3;
  player.y = surface.top[tx] * TILE_SIZE - player.h - 0.01;
  player.vx = 0;
  player.vy = 0;
  player.face = 1;
  player.safeFall = true;
  player.safeShaft = true;
  introT = 0;
  cam.x = player.x - viewWidth / 2;
  cam.y = player.y - viewHeight / 2;
}
function introInput() {
  if (!introT) return false;
  introT++;
  for (const action in held) held[action] = false;
  for (const action in hit) hit[action] = false;
  const tx = (shaft.x + 1) * TILE_SIZE;
  if (introT === 30) floatText(player.x + 5, player.y - 8, t('introSay'), '#efe4d2');
  if (introT > 70 && player.x + player.w / 2 < tx) {
    held.right = true;
    if (player.onGround && Math.abs(player.vx) < 0.2 && introT > 80 && introT % 20 === 0)
      hit.jump = held.jump = true;
  }
  if (player.y > surface.ground * TILE_SIZE + 2 * TILE_SIZE || introT > 420) introT = 0;
  return true;
}
function skipIntro() {
  if (!introT) return;
  introT = 0;
  player.x = shaft.x * TILE_SIZE + TILE_SIZE - player.w / 2;
  player.y = surface.ground * TILE_SIZE + 2;
  player.vx = 0;
  player.vy = 0.5;
  releaseAll();
}

/* ------------------------------------------------ iris wipe (a shrinking/growing circle around the hero) */
function screenPos(worldX, worldY) {
  const canvasBox = gameCanvas.getBoundingClientRect(),
    scale = canvasBox.width / viewWidth;
  return { x: canvasBox.left + (worldX - cam.x) * scale, y: canvasBox.top + (worldY - cam.y) * scale };
}
function irisRun(from, to, frames, worldX, worldY, done) {
  iris = { from, to, frames, f: 0, wx: worldX, wy: worldY, done };
  const element = $('fade');
  element.classList.add('iris');
  const tick = () => {
    if (!iris) return;
    iris.f++;
    const progress = Math.min(1, iris.f / iris.frames),
      eased = progress < 0.5 ? 2 * progress * progress : 1 - Math.pow(-2 * progress + 2, 2) / 2,
      radius = iris.from + (iris.to - iris.from) * eased;
    const center = screenPos(iris.wx, iris.wy);
    element.style.background = `radial-gradient(circle at ${center.x}px ${center.y}px, transparent ${Math.max(0, radius)}px, #000 ${Math.max(0, radius) + 1.5}px)`;
    element.style.opacity = 1;
    if (progress < 1) requestAnimationFrame(tick);
    else {
      const whenDone = iris.done;
      iris = null;
      if (to > 0) {
        element.style.transition = 'none';
        element.style.opacity = '0';
        element.classList.remove('iris');
        element.style.background = 'transparent';
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            element.style.background = '';
            element.style.transition = '';
            element.style.opacity = '';
          })
        );
      }
      if (whenDone) whenDone();
    }
  };
  requestAnimationFrame(tick);
}
const irisMax = () => Math.hypot(innerWidth, innerHeight);
function irisClose(worldX, worldY, frames, done) {
  irisRun(irisMax(), 0, frames, worldX, worldY, done);
}
function irisOpen(worldX, worldY, frames, done) {
  irisRun(0, irisMax(), frames, worldX, worldY, done);
}
