/*
  Arkeol v0.3.5 · Copyright (C) 2026 JP Hakoluoto
  Free software under the GNU GPL v3 or later, with an attribution term (see LICENSE and NOTICE).
  people.js – generic titles for everyone underground, the lost soldier, the traveller, the visitor from
              elsewhere, the flower philosopher, a little nature around each of them, deep warnings and
              rumours about the bottom
*/
'use strict';
/* ================================================= everyone goes by what they are, not by a name */
const NPC_TITLE = {
  coffee: { en: 'The Hermit', fi: 'Erakko' },
  fisher: { en: 'The fisher', fi: 'Kalastaja' },
  harmonica: { en: 'The musician', fi: 'Soittaja' },
  knitter: { en: 'The knitter', fi: 'Neuloja' },
  reader: { en: 'The reader', fi: 'Lukija' },
  stoic: { en: 'The philosopher', fi: 'Filosofi' },
  hippie: { en: 'The flower philosopher', fi: 'Kukkafilosofi' },
  baker: { en: 'The baker', fi: 'Leipuri' },
  soldier: { en: 'The lost soldier', fi: 'Eksynyt sotilas' },
  traveler: { en: 'The traveller', fi: 'Matkailija' },
  alien: { en: 'The visitor', fi: 'Vierailija' },
};
const npcTitle = npc => tr(NPC_TITLE[npc.type] || { en: 'Someone', fi: 'Joku' });
Object.assign(STR.en, {
  shopTitle: "The merchant's bazaar",
  junkTitle: 'The junk dealer',
  hintJunk: 'E or click: the junk dealer',
  hintJunkT: 'Act: the junk dealer',
  hintShop: "E or click: the merchant's shop",
  hintShopT: "Act: the merchant's shop",
  bakeTitle: 'The bakery',
  lvl: (layer, biomeName, hasShop, hasJunk) =>
    `${biomeName}${hasShop ? ' · a merchant has a shop here' : ''}${hasJunk ? ' · a junk dealer is selling scrap' : ''}`,
  drill3: 'Laser drill',
});
Object.assign(STR.fi, {
  shopTitle: 'Kauppiaan basaari',
  junkTitle: 'Romukauppias',
  hintJunk: 'E tai klikkaa: romukauppias',
  hintJunkT: 'Toimi: romukauppias',
  hintShop: 'E tai klikkaa: kauppiaan kauppa',
  hintShopT: 'Toimi: kauppiaan kauppa',
  bakeTitle: 'Leipomo',
  lvl: (layer, biomeName, hasShop, hasJunk) =>
    `${biomeName}${hasShop ? ' · täällä on kauppias' : ''}${hasJunk ? ' · romukauppias myy romua' : ''}`,
  drill3: 'Laserpora',
});
TRADER_LINES.hi.en = TRADER_LINES.hi.en.map(line => line.replace('Hilda the baker', 'The baker'));
TRADER_LINES.hi.fi = TRADER_LINES.hi.fi.map(line => line.replace('Leipuri-Hilda', 'Leipuri'));
VOICE.soldier = { p: 128, w: 'triangle' };
VOICE.traveler = { p: 210, w: 'square' };
VOICE.alien = { p: 620, w: 'sine' };
VOICE.hippie = { p: 175, w: 'sine' };

/* ================================================= below the fifth layer, people start asking why you go on */
const DEEP_WARNINGS = {
  en: [
    'Below here, people stop coming back. What are you looking for down there?',
    'Is it gold you want? Or just the next door? There is always a next door.',
    'I went deeper once. I came back up. Not all of me.',
    'Whatever is down there has waited a long time. It can wait a little longer.',
    'You could stop here. Nobody would think less of you. Least of all me.',
    'Ask yourself: if you find it, what then?',
    'The deeper layers do not give anything back. They only take, slowly.',
    'Turn round while the way up still remembers you.',
  ],
  fi: [
    'Tämän alapuolelta ihmiset eivät enää palaa. Mitä sinä sieltä etsit?',
    'Kultaako sinä haluat? Vai vain seuraavan oven? Aina on seuraava ovi.',
    'Kävin kerran syvemmällä. Palasin ylös. En kokonaan.',
    'Mikä siellä alhaalla odottaakin, se on odottanut kauan. Se jaksaa odottaa vielä vähän.',
    'Voisit pysähtyä tähän. Kukaan ei ajattelisi sinusta huonommin. Minä vähiten.',
    'Kysy itseltäsi: jos löydät sen, mitä sitten?',
    'Syvemmät kerrokset eivät anna mitään takaisin. Ne vain ottavat, hitaasti.',
    'Käänny, kun tie ylös vielä muistaa sinut.',
  ],
};
/* ================================================= and everyone has heard something about the bottom */
const RUMOUR = {
  en: [
    'They say there is a light at the very bottom. Golden. Some say it is a way out. Some say it is a way in.',
    'My grandmother said the world has a floor, and under the floor it is always a summer afternoon.',
    'Fifteen layers. Everyone who counted agrees on fifteen. Nobody agrees on what is under them.',
    'Someone told me there is no door at the bottom. Just a hole full of light.',
    'If you ever reach the bottom, do not look for a door. Look for the glow.',
  ],
  fi: [
    'Sanotaan, että aivan pohjalla on valo. Kultainen. Jotkut sanovat, että se on tie ulos. Toiset, että tie sisään.',
    'Mummoni sanoi, että maailmalla on lattia, ja lattian alla on aina kesäinen iltapäivä.',
    'Viisitoista kerrosta. Kaikki laskeneet ovat samaa mieltä viidestätoista. Kukaan ei ole samaa mieltä siitä, mitä niiden alla on.',
    'Joku kertoi, että pohjalla ei ole ovea. Vain valoa täynnä oleva kuoppa.',
    'Jos joskus pääset pohjalle, älä etsi ovea. Etsi hehkua.',
  ],
};
function extraLine(npc) {
  if (npc.type === 'alien' || npc.type === 'stoic' || npc.type === 'hippie') return null;
  if (level >= 6 && Math.random() < 0.25) return pickRandom(tr(DEEP_WARNINGS));
  return null;
}

/* ================================================= the lost soldier: flowers and quiet music around him */
NPC_TYPES.soldier = {
  names: ['', '', ''],
  lines: {
    en: [
      'I was told to hold this tunnel. That was a long time ago. Nobody came to relieve me, so I planted flowers instead.',
      'I counted the days for a while. Then I started counting flowers. It is a better number.',
      'I saw too much up there. Down here it is quiet. The flowers do not ask what I did.',
      'If you meet anyone with a uniform, tell them the war is over. At least this one.',
      'I used to be afraid of the dark. Now I water it.',
      'Do not run so much. The tunnel will still be here when you get there.',
    ],
    fi: [
      'Minut käskettiin pitämään tämä tunneli. Siitä on kauan. Kukaan ei tullut vaihtamaan, joten istutin kukkia.',
      'Laskin päiviä jonkin aikaa. Sitten aloin laskea kukkia. Se on parempi luku.',
      'Näin liikaa tuolla ylhäällä. Täällä on hiljaista. Kukat eivät kysy, mitä tein.',
      'Jos tapaat jonkun univormussa, kerro että sota on ohi. Ainakin tämä.',
      'Pelkäsin ennen pimeää. Nyt kastelen sitä.',
      'Älä juokse niin paljon. Tunneli on yhä täällä, kun ehdit perille.',
    ],
  },
  gift() {
    player.bombs += 3;
    renderHotbar();
    return LANG === 'fi'
      ? 'Ota nämä. En halua niitä enää. Käytä niitä kiviin, älä ihmisiin. (+3 pommia)'
      : 'Take these. I do not want them any more. Use them on rocks, not on people. (+3 bombs)';
  },
};
/* ================================================= the traveller who has been everywhere */
const PLACES = {
  en: [
    'Reykjavík, Zanzibar, Samarkand, Valparaíso, and a petrol station outside Oulu that I still dream about.',
    'Timbuktu, Kyoto, Ushuaia, Lalibela, and the night train from Lviv to Odesa.',
    'Petra, Hoi An, Ulaanbaatar, the Faroe Islands, and a very small island whose name I promised not to tell.',
    'Marrakesh, La Paz, Tromsø, Luang Prabang, and the waiting room in Cairo where I learnt to play backgammon.',
    'Cappadocia, Hobart, Cusco, Tbilisi, and now here. Here is the strangest of all.',
  ],
  fi: [
    'Reykjavík, Sansibar, Samarkand, Valparaíso, ja Oulun ulkopuolella oleva huoltoasema, josta näen yhä unia.',
    'Timbuktu, Kioto, Ushuaia, Lalibela ja yöjuna Lvivistä Odessaan.',
    'Petra, Hoi An, Ulaanbaatar, Färsaaret ja hyvin pieni saari, jonka nimeä lupasin olla kertomatta.',
    'Marrakesh, La Paz, Tromssa, Luang Prabang ja Kairon odotushuone, jossa opin pelaamaan backgammonia.',
    'Kappadokia, Hobart, Cusco, Tbilisi, ja nyt tämä. Tämä on oudoin kaikista.',
  ],
};
const SOUVENIRS = [
  { en: 'a snow globe from Reykjavík', fi: 'lumisadepallo Reykjavíkista' },
  { en: 'a spice tin from Zanzibar', fi: 'maustepurkki Sansibarista' },
  { en: 'a carved bird from Masvingo', fi: 'veistetty lintu Masvingosta' },
  { en: 'a tin of tea from Kyoto', fi: 'teepurkki Kiotosta' },
  { en: 'a postcard from Valparaíso', fi: 'postikortti Valparaísosta' },
  { en: 'a lucky coin from Petra', fi: 'onnenkolikko Petrasta' },
];
NPC_TYPES.traveler = {
  names: ['', '', ''],
  lines: PLACES,
  gift() {
    return '';
  },
};
// The traveler gives a souvenir on the first talk and on every TRAVELER_GIFT_EVERY-th after, at
// most TRAVELER_MAX_GIFTS times: half the time a cosmetic, otherwise 150 to 400 coins in steps of 50.
const TRAVELER_GIFT_EVERY = 3;
const TRAVELER_MAX_GIFTS = 3;
const TRAVELER_COSMETIC_CHANCE = 0.5;
const TRAVELER_COINS = 150;
const TRAVELER_COIN_STEP = 50;
const TRAVELER_COIN_STEPS = 6;
const TRAVELER_COSMETIC_DELAY_MS = 700;
const TRAVELER_COINS_DELAY_MS = 600;
function travelerTalk(npc) {
  npc.talks = (npc.talks || 0) + 1;
  const place = tr(PLACES)[npc.li++ % PLACES.en.length];
  if (npc.talks === 1 || (npc.talks % TRAVELER_GIFT_EVERY === 0 && (npc.given || 0) < TRAVELER_MAX_GIFTS)) {
    npc.given = (npc.given || 0) + 1;
    if (npc.talks === 1) {
      store.stats.talks++;
      save();
    }
    const souvenir = tr(pickRandom(SOUVENIRS));
    const cosmetic = Math.random() < TRAVELER_COSMETIC_CHANCE ? randomCosmetic() : null;
    if (cosmetic) setTimeout(() => gainCosmetic(cosmetic, npc.x, npc.y - 24), TRAVELER_COSMETIC_DELAY_MS);
    else {
      const coins = TRAVELER_COINS + ((Math.random() * TRAVELER_COIN_STEPS) | 0) * TRAVELER_COIN_STEP;
      setTimeout(() => addMoney(coins, npc.x, npc.y - 24, '#ffe08a'), TRAVELER_COINS_DELAY_MS);
    }
    return (
      (LANG === 'fi' ? 'Olen käynyt: ' : 'I have been to ') +
      place +
      (LANG === 'fi' ? ` Tässä, ${souvenir} sinulle tuliaiseksi.` : ` Here, ${souvenir} for you.`)
    );
  }
  return (LANG === 'fi' ? 'Olen käynyt: ' : 'I have been to ') + place;
}
/* ================================================= the visitor: speaks in symbols, gives things from the future */
NPC_TYPES.alien = {
  names: ['', '', ''],
  lines: { en: [], fi: [] },
  gift() {
    return '';
  },
};
const ALIEN_WORDS = [
  'QIRR VEL OSSU',
  'THUUN AKKA MIRR',
  'VEL VEL XORR NAA',
  'OSSU THUUN QIRR',
  'AKKA NAA VEL MIRR',
  'XORR OSSU AKKA',
];
function alienTalk(npc) {
  const words = pickRandom(ALIEN_WORDS) + ' ' + pickRandom(ALIEN_WORDS);
  let gift = null;
  if (!npc.gift) {
    npc.gift = true;
    store.stats.talks++;
    save();
    if (!(player.drill > 2)) {
      player.hasDrill = true;
      player.drill = 3;
      player.fuel = FULL_TANK;
      gift = inLanguage('Laser drill', 'Laserpora');
    } else if (!player.weapons.includes('laser')) {
      giveWeapon('laser');
      gift = inLanguage('Laser pistol', 'Laserase');
    } else {
      player.fuel = FULL_TANK;
      seen.fill(1);
      if (typeof drawMini === 'function') drawMini();
      gift = inLanguage('A map of this layer', 'Tämän kerroksen kartta');
    }
    renderHotbar();
    setTimeout(() => {
      rareFx({ r: 3, n: { en: gift, fi: gift }, v: 0 });
    }, 500);
  }
  const element = $('talk');
  element.innerHTML = `<b>${escapeHtml(npcTitle(npc))}</b><img class="talkGlyph" alt="" src="${alienImg(words)}">${gift ? `<i class="talkGift">${escapeHtml(inLanguage('It hands you something: ', 'Se ojentaa sinulle jotain: ') + gift)}</i>` : ''}`;
  element.hidden = false;
  clearTimeout(talkHideTimer);
  for (let k = 0; k < 8; k++) setTimeout(() => speechBlip(VOICE.alien), k * 70);
  talkHideTimer = setTimeout(() => (element.hidden = true), 4200);
  checkAch();
}
/* ================================================= the flower philosopher */
NPC_TYPES.hippie = {
  names: ['', '', ''],
  lines: {
    en: [
      'Man, rocks are just very slow waves.',
      'Everything is connected. Caves especially. They are literally connected.',
      'You do not dig the tunnel. The tunnel digs you. Think about it.',
      'Peace is not the absence of spiders. It is being cool with the spiders.',
      'Have you ever looked at your hands? Like, really looked? They dig, man.',
      'The best things in life are free. Like breathing. And naps.',
      'I gave up money. Now I am rich in mushrooms.',
      'Blueberries, man. Blue. Berries. The universe is not even hiding it.',
    ],
    fi: [
      'Kivet on vaan tosi hitaita aaltoja, kamu.',
      'Kaikki on yhteydessä. Varsinkin luolat. Ne on ihan oikeasti yhteydessä.',
      'Et sinä kaiva tunnelia. Tunneli kaivaa sinua. Mieti sitä.',
      'Rauha ei ole hämähäkkien puuttumista. Se on sitä, että on sinut hämähäkkien kanssa.',
      'Ootko koskaan katsonut käsiäsi? Siis oikeasti katsonut? Ne kaivaa, kamu.',
      'Elämän parhaat asiat on ilmaisia. Kuten hengittäminen. Ja päiväunet.',
      'Luovuin rahasta. Nyt olen rikas sienistä.',
      'Blueberries, kamu. Siniset. Marjat. Universumi ei edes piilottele sitä.',
    ],
  },
  tea: {
    en: [
      'Here, some flower tea. Breathe, man. (Health restored)',
      'Chamomile and moonlight. It is good for your aura. (Health restored)',
      'Drink slowly. Time is a flat circle, and also a teacup. (Health restored)',
    ],
    fi: [
      'Tässä, kukkateetä. Hengitä, kamu. (Terveys palautui)',
      'Kamomillaa ja kuunvaloa. Hyvää aurallesi. (Terveys palautui)',
      'Juo hitaasti. Aika on litteä ympyrä, ja myös teekuppi. (Terveys palautui)',
    ],
  },
  gift() {
    return '';
  },
};
const DOMAIN_HELLO = {
  en: [
    'Welcome to my domain. Stay as long as you like. The door will wait for you.',
    'You found the open sky. Rest here as long as you want. Nobody is counting.',
  ],
  fi: [
    'Tervetuloa domainiini. Viivy niin pitkään kuin haluat. Ovi odottaa sinua.',
    'Löysit avoimen taivaan. Lepää täällä niin kauan kuin haluat. Kukaan ei laske.',
  ],
};
const PEOPLE_TALK = {
  soldier: npc => {
    let line;
    if (!npc.gift) {
      npc.gift = true;
      line = NPC_TYPES.soldier.gift();
      store.stats.talks++;
      save();
      npc.bloom = 1;
    } else {
      line = extraLine(npc) || tr(NPC_TYPES.soldier.lines)[npc.li++ % 6];
    }
    showTalk(npcTitle(npc), line, 'soldier');
  },
  traveler: npc => {
    const x = npc.talks >= 1 ? extraLine(npc) : null;
    showTalk(npcTitle(npc), x || travelerTalk(npc), 'traveler');
  },
  alien: alienTalk,
};

/* ================================================= future tech from the visitor */
Object.assign(WEAPONS, { laser: { n: { en: 'Laser pistol', fi: 'Laserase' }, ic: 'laser', cd: 12 } });
ICON.laser = pixIcon(paint => {
  paint(2, 6, 9, 4, '#c8d0dc');
  paint(2, 6, 9, 1, '#fff');
  paint(3, 9, 3, 5, '#6a7488');
  paint(11, 7, 3, 2, '#7ff0ff');
  paint(5, 7, 4, 1, '#3a8aff');
  paint(14, 7, 1, 2, '#fff');
});
ICON.drill3 = pixIcon(paint => {
  paint(2, 6, 7, 5, '#c8d0dc');
  paint(2, 6, 7, 1, '#fff');
  paint(3, 11, 2, 3, '#6a7488');
  paint(4, 8, 2, 1, '#3a8aff');
  paint(9, 7, 6, 3, '#7ff0ff');
  paint(9, 8, 7, 1, '#fff');
});
sfx.laser = () => {
  tone(1800, 0.12, 'square', 0.02, -1400);
  tone(2600, 0.08, 'sine', 0.015, -1800);
};
DEMON_FIRE.laser = (aim, cx) => {
  const shooter = player,
    aimCos = Math.cos(aim.ang),
    aimSin = Math.sin(aim.ang);
  shooter.wcd = WEAPONS.laser.cd;
  shots.push({
    x: cx + aimCos * 9,
    y: shooter.y + 6 + aimSin * 9,
    vx: aimCos * 13,
    vy: aimSin * 13,
    g: 0,
    dmg: 3,
    k: 'laser',
    life: 45,
  });
  sfx.laser();
  flashes.push({ x: cx + aimCos * 9, y: shooter.y + 6 + aimSin * 9, life: 4, max: 4, r: 2 * TILE_SIZE });
};
const _drawShot0 = drawDemonShot;
drawDemonShot = function (shot) {
  if (shot.k === 'laser') {
    ctx.strokeStyle = 'rgba(127,240,255,.9)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(shot.x, shot.y);
    ctx.lineTo(shot.x - shot.vx * 0.9, shot.y - shot.vy * 0.9);
    ctx.stroke();
    fillRect(shot.x - 1, shot.y - 1, 2, 2, '#fff');
    return true;
  }
  return _drawShot0(shot);
};

/* ================================================= peaceful music near the soldier */
TRACKS.peace = {
  bpm: 60,
  step(time, beat, music) {
    const eighth = music.eighth;
    const chords = [
      [52, 59, 64, 68],
      [50, 57, 62, 66],
      [47, 54, 59, 62],
      [49, 56, 61, 64],
    ];
    const chordIndex = Math.floor(beat / 16) % 4;
    if (beat % 16 === 0) {
      music.pad(time, chords[chordIndex], eighth * 16, 'sine', 0.02, 1000);
      music.bassN(time, chords[chordIndex][0] - 12, eighth * 16, 0.035, true);
    }
    if (beat % 4 === 0 && Math.random() < 0.8)
      music.harp(time, chords[chordIndex][((beat / 4) | 0) % 4] + 12);
    if (beat % 8 === 6 && Math.random() < 0.5) music.box(time, chords[chordIndex][1] + 24);
  },
  tension: false,
};
const nearPeace = () =>
  player &&
  npcs.some(
    npc =>
      npc.type === 'soldier' &&
      Math.hypot(npc.x - (player.x + player.w / 2), npc.y - (player.y + player.h)) < 8 * TILE_SIZE
  );

/* ================================================= a bit of their own world around each person */
const NPC_NATURE = {
  coffee: ['sack', 'sack', 'sprout'],
  fisher: ['reeds', 'reeds', 'reeds'],
  harmonica: ['glowflower', 'mush', 'glowflower'],
  knitter: ['yarn', 'yarn', 'fern'],
  reader: ['papers', 'papers', 'candle'],
  stoic: ['herb', 'herb', 'fern'],
  hippie: ['flowers', 'flowers', 'mush', 'flowers'],
  soldier: ['flowers', 'flowers', 'flowers', 'flowers', 'flowers'],
  traveler: ['suitcase', 'globe', 'sprout'],
  alien: ['crystal', 'crystal', 'saucer'],
  baker: [],
};
function decorateNpc(npc) {
  giveDog(npc);
  const kinds = NPC_NATURE[npc.type];
  if (!kinds || npc.decorated) return;
  npc.decorated = true;
  const tx = Math.floor(npc.x / TILE_SIZE),
    ty = Math.round(npc.y / TILE_SIZE) - 1;
  let i = 0;
  for (const dx of [-2, 2, -3, 3, -4, 4, -5, 5, -1, 1]) {
    if (i >= kinds.length) break;
    const x = tx + dx;
    if (x < 1 || x >= MAP_WIDTH - 1) continue;
    if (
      grid[tileIndex(x, ty)] !== AIR ||
      !isSolid(x, ty + 1) ||
      decos.some(deco => deco.tx === x && deco.ty === ty)
    )
      continue;
    decos.push({ tx: x, ty, k: kinds[i], sx: 0, sy: 1, v: (x * 7 + ty) % 4, born: frame });
    i++;
  }
}
function decorateAllNpcs() {
  for (const npc of npcs) decorateNpc(npc);
}
function drawPeopleDeco(deco) {
  const x = deco.tx * TILE_SIZE,
    y = deco.ty * TILE_SIZE,
    variant = deco.v || 0;
  switch (deco.k) {
    case 'flowers': {
      const grow = deco.born !== undefined ? Math.min(1, (frame - deco.born) / 240 + 0.35) : 1,
        sway = Math.sin(frame * 0.03 + deco.tx);
      const colors = ['#ff7aa0', '#ffd24a', '#a07aff', '#ff8a4a', '#7ad0ff'];
      for (let i = 0; i < 4; i++) {
        const flowerX = x + 2 + i * 4,
          h = Math.round((5 + ((i + variant) % 3) * 2) * grow),
          tipX = Math.round(flowerX + sway * (i % 2 ? 1 : -1) * 0.6);
        fillRect(flowerX, y + 16 - h, 1, h, '#4f8a3a');
        if (i % 2) fillRect(flowerX + 1, y + 13, 2, 1, '#5f9a44');
        const color = colors[(i + variant) % 5];
        fillRect(tipX - 1, y + 15 - h, 3, 2, color);
        fillRect(tipX, y + 14 - h, 1, 1, color);
        fillRect(tipX, y + 15 - h, 1, 1, '#fff6c0');
      }
      return true;
    }
    case 'sack': {
      fillRect(x + 3, y + 7, 10, 9, '#8a6a40');
      fillRect(x + 4, y + 6, 8, 1, '#a8845a');
      fillRect(x + 6, y + 5, 4, 1, '#6a4a2a');
      fillRect(x + 5, y + 10, 6, 3, '#5a3a1a');
      fillRect(x + 6, y + 5, 1, 1, '#3a2410');
      return true;
    }
    case 'reeds': {
      const sway = Math.sin(frame * 0.025 + deco.tx) * 0.8;
      for (let i = 0; i < 4; i++) {
        const ribbonX = x + 3 + i * 3;
        fillRect(ribbonX, y + 6 + (i % 2), 1, 10 - (i % 2), '#6a8a3a');
        fillRect(Math.round(ribbonX + sway), y + 4 + (i % 2), 2, 3, '#7a5a30');
      }
      return true;
    }
    case 'yarn': {
      const color = ['#c0392b', '#3d5fb8', '#e0b040', '#7a3a8a'][variant];
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x + 8, y + 12, 4, 0, 7);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.35)';
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.arc(x + 8, y + 12, 2.6, 0.3, 2.6);
      ctx.stroke();
      fillRect(x + 11, y + 15, 4, 1, color);
      return true;
    }
    case 'papers': {
      for (let i = 0; i < 4; i++)
        fillRect(x + 3 + (i % 2), y + 14 - i * 2, 10, 2, i % 2 ? '#e8dcc0' : '#d8ccb0');
      fillRect(x + 5, y + 8, 6, 1, '#8a7a5a');
      return true;
    }
    case 'candle': {
      fillRect(x + 6, y + 10, 3, 6, '#efe8dc');
      const flicker = Math.sin(frame * 0.4 + deco.tx) * 0.5;
      fillRect(x + 7, y + 8 + flicker, 1, 2, '#ffcf5a');
      return true;
    }
    case 'herb': {
      const sway = Math.sin(frame * 0.03 + deco.tx) * 0.7;
      fillRect(x + 4, y + 12, 8, 4, '#8a5a3a');
      fillRect(x + 4, y + 12, 8, 1, '#a8744a');
      for (let i = 0; i < 3; i++) {
        fillRect(Math.round(x + 5 + i * 2 + sway), y + 7 + (i % 2), 2, 5, '#5f9a44');
        fillRect(Math.round(x + 5 + i * 2 + sway), y + 6 + (i % 2), 1, 1, '#e8f0c0');
      }
      return true;
    }
    case 'suitcase': {
      fillRect(x + 2, y + 8, 12, 8, '#7a3a2a');
      fillRect(x + 2, y + 8, 12, 1, '#9a5a3a');
      fillRect(x + 6, y + 6, 4, 2, '#3a2416');
      fillRect(x + 4, y + 10, 3, 3, '#3d5fb8');
      fillRect(x + 9, y + 11, 3, 2, '#e0b040');
      fillRect(x + 7, y + 12, 2, 2, '#c0392b');
      return true;
    }
    case 'globe': {
      fillRect(x + 7, y + 13, 2, 3, '#5a3a22');
      fillRect(x + 5, y + 15, 6, 1, '#5a3a22');
      ctx.fillStyle = '#3a6ab0';
      ctx.beginPath();
      ctx.arc(x + 8, y + 9, 4, 0, 7);
      ctx.fill();
      fillRect(x + 6, y + 7, 2, 2, '#5a9a44');
      fillRect(x + 9, y + 9, 2, 2, '#5a9a44');
      return true;
    }
    case 'crystal': {
      const glow = 0.6 + 0.4 * Math.sin(frame * 0.05 + deco.tx);
      ctx.fillStyle = `rgba(127,240,255,${glow})`;
      ctx.beginPath();
      ctx.moveTo(x + 6, y + 16);
      ctx.lineTo(x + 8, y + 5);
      ctx.lineTo(x + 10, y + 16);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + 10, y + 16);
      ctx.lineTo(x + 13, y + 9);
      ctx.lineTo(x + 14, y + 16);
      ctx.fill();
      fillRect(x + 8, y + 7, 1, 4, '#fff');
      return true;
    }
    case 'saucer': {
      fillRect(x - 2, y + 11, 20, 3, '#8f99a3');
      fillRect(x + 2, y + 9, 12, 2, '#b9c3cc');
      ctx.fillStyle = 'rgba(127,240,255,.5)';
      ctx.beginPath();
      ctx.ellipse(x + 8, y + 9, 4, 3, 0, Math.PI, 0);
      ctx.fill();
      for (let k = 0; k < 4; k++)
        fillRect(x + k * 5, y + 12, 1, 1, (frame >> 3) % 4 === k ? '#7ff0ff' : '#3a4a5a');
      fillRect(x + 12, y + 14, 6, 2, '#5e6670');
      return true;
    }
  }
  return false;
}
function peopleLight(hole, glows) {
  for (const deco of decos) {
    if (deco.k === 'crystal') {
      hole(deco.tx * TILE_SIZE + 9, deco.ty * TILE_SIZE + 10, 1.6 * TILE_SIZE, 0.5);
      glows.push([deco.tx * TILE_SIZE + 9, deco.ty * TILE_SIZE + 10, TILE_SIZE, 'rgba(127,240,255,.2)']);
    } else if (deco.k === 'candle') {
      hole(deco.tx * TILE_SIZE + 8, deco.ty * TILE_SIZE + 9, 1.4 * TILE_SIZE, 0.6);
    }
  }
  for (const npc of npcs)
    if (npc.type === 'alien') {
      hole(npc.x, npc.y - 12, 2.6 * TILE_SIZE, 0.7);
      glows.push([npc.x, npc.y - 12, 1.6 * TILE_SIZE, 'rgba(140,255,200,.18)']);
    }
}
const SOLDIER_PLANT_INTERVAL = 90;
const SOLDIER_PLANT_RANGE = 4;
const SOLDIER_MAX_FLOWERS = 40;
function updatePeople() {
  for (const npc of npcs) {
    if (Math.abs(npc.x - (player.x + player.w / 2)) > viewWidth) continue;
    updateDog(npc);
    // the soldier plants flowers around them, up to SOLDIER_MAX_FLOWERS on the layer
    if (npc.type === 'soldier' && frame % SOLDIER_PLANT_INTERVAL === 0) {
      const tx =
          Math.floor(npc.x / TILE_SIZE) +
          (((Math.random() * (2 * SOLDIER_PLANT_RANGE + 1)) | 0) - SOLDIER_PLANT_RANGE),
        ty = Math.round(npc.y / TILE_SIZE) - 1;
      if (
        grid[tileIndex(tx, ty)] === AIR &&
        isSolid(tx, ty + 1) &&
        !decos.some(deco => deco.tx === tx && deco.ty === ty) &&
        decos.filter(deco => deco.k === 'flowers').length < SOLDIER_MAX_FLOWERS
      )
        decos.push({ tx, ty, k: 'flowers', sx: 0, sy: 1, v: (tx * 3) % 4, born: frame });
    }
    if (npc.type === 'alien' && frame % 6 === 0)
      parts.push({
        x: npc.x + rand(-4, 4),
        y: npc.y - 2,
        vx: 0,
        vy: -0.3,
        life: 30,
        max: 30,
        col: 'rgba(140,255,200,.5)',
        g: -0.003,
        sz: 1,
      });
  }
}

/* ================================================= how they look */
Object.assign(FOLK_DRAW, {
  soldier(npc) {
    const x = Math.round(npc.x),
      y = Math.round(npc.y),
      face = npc.face,
      bob = Math.sin(npc.anim * 0.03) > 0.95 ? 1 : 0;
    fillRect(x - 6, y - 6, 12, 6, '#5a4a2a');
    fillRect(x - 6, y - 6, 12, 1, '#7a6a3a');
    fillRect(x - 4, y - 4, 2, 1, '#3a2a14');
    ctx.save();
    ctx.translate(x, y - 6);
    if (face < 0) ctx.scale(-1, 1);
    fillRect(-4, -3, 8, 3, '#4a5a34');
    fillRect(3, -3, 2, 6, '#4a5a34');
    fillRect(4, 2, 4, 1, '#2a1e16');
    fillRect(-4, -10 - bob, 8, 7, '#5a6a3e');
    fillRect(-1, -9 - bob, 1, 5, '#3a4a24');
    fillRect(-3, -7 - bob, 2, 2, '#c8a030');
    fillRect(-3, -14 - bob, 6, 4, '#c99f78');
    fillRect(1, -13 - bob, 1, 1, '#1a1410');
    fillRect(-1, -11 - bob, 3, 1, '#8a6a5a');
    fillRect(-4, -16 - bob, 8, 2, '#4a5a34');
    fillRect(-5, -15 - bob, 10, 1, '#3a4a24');
    fillRect(3, -8, 3, 2, '#c99f78');
    fillRect(5, -9, 1, 1, '#ff7aa0');
    fillRect(5, -10, 1, 1, '#5f9a44');
    ctx.restore();
  },
  traveler(npc) {
    const x = Math.round(npc.x),
      y = Math.round(npc.y),
      face = npc.face,
      bob = Math.sin(npc.anim * 0.05) > 0.92 ? 1 : 0;
    ctx.save();
    ctx.translate(x, y - 4);
    if (face < 0) ctx.scale(-1, 1);
    fillRect(-3, -3, 3, 3, '#3a4a68');
    fillRect(1, -3, 3, 3, '#3a4a68');
    fillRect(-4, 0, 4, 1, '#2a1e16');
    fillRect(1, 0, 4, 1, '#2a1e16');
    fillRect(-8, -13 - bob, 5, 9, '#7a3a2a');
    fillRect(-8, -12 - bob, 5, 1, '#9a5a3a');
    fillRect(-7, -10 - bob, 2, 2, '#3d5fb8');
    fillRect(-6, -7 - bob, 2, 2, '#e0b040');
    fillRect(-7, -15 - bob, 3, 2, '#5a8a3a');
    fillRect(-4, -11 - bob, 8, 8, '#c9a043');
    fillRect(-4, -11 - bob, 8, 1, '#e0c060');
    fillRect(-3, -15 - bob, 6, 4, '#d8a47a');
    fillRect(1, -14 - bob, 1, 1, '#1a1410');
    fillRect(-5, -17 - bob, 10, 2, '#8a6a40');
    fillRect(-3, -19 - bob, 6, 2, '#8a6a40');
    fillRect(-3, -17 - bob, 6, 1, '#c0392b');
    fillRect(4, -9, 4, 5, '#efe4c8');
    fillRect(5, -8, 2, 1, '#8a7a5a');
    fillRect(5, -6, 2, 1, '#3d5fb8');
    ctx.restore();
  },
  alien(npc) {
    const x = Math.round(npc.x),
      y = Math.round(npc.y) - 3 + Math.sin(frame * 0.05 + npc.anim) * 1.5,
      face = npc.face,
      blink = ((frame + npc.anim * 9) | 0) % 240 < 6;
    ctx.save();
    ctx.translate(x, y);
    if (face < 0) ctx.scale(-1, 1);
    ctx.fillStyle = 'rgba(140,255,200,.12)';
    ctx.beginPath();
    ctx.ellipse(0, -8, 9, 12, 0, 0, 7);
    ctx.fill();
    fillRect(-2, -7, 4, 7, '#8aa898');
    fillRect(-3, -6, 1, 4, '#8aa898');
    fillRect(2, -6, 1, 4, '#8aa898');
    fillRect(-2, 0, 1, 2, '#6a8878');
    fillRect(1, 0, 1, 2, '#6a8878');
    ctx.fillStyle = '#a8c8b8';
    ctx.beginPath();
    ctx.ellipse(0, -12, 5, 5, 0, 0, 7);
    ctx.fill();
    if (blink) {
      fillRect(-3, -12, 2, 1, '#101418');
      fillRect(1, -12, 2, 1, '#101418');
    } else {
      ctx.fillStyle = '#101418';
      ctx.beginPath();
      ctx.ellipse(-2, -12, 1.6, 2.4, -0.3, 0, 7);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(2, -12, 1.6, 2.4, 0.3, 0, 7);
      ctx.fill();
      fillRect(-2, -13, 1, 1, '#7ff0ff');
      fillRect(2, -13, 1, 1, '#7ff0ff');
    }
    fillRect(0, -19, 1, 3, '#8aa898');
    fillRect(-1, -20, 3, 1, (frame >> 4) % 2 ? '#7ff0ff' : '#3a8aff');
    ctx.restore();
  },
  hippie(npc) {
    const x = Math.round(npc.x),
      y = Math.round(npc.y),
      face = npc.face,
      bob = Math.sin(npc.anim * 0.03) > 0.95 ? 1 : 0;
    fillRect(x - 7, y - 4, 14, 4, '#6a6c77');
    fillRect(x - 7, y - 4, 14, 1, '#8a8c96');
    ctx.save();
    ctx.translate(x, y - 4);
    if (face < 0) ctx.scale(-1, 1);
    fillRect(-5, -3, 11, 3, '#4a6aa8');
    fillRect(4, -3, 3, 3, '#4a6aa8');
    fillRect(5, 0, 3, 1, '#6b4426');
    const tieDyeColors = ['#ff7aa0', '#ffd24a', '#7ad0ff', '#a07aff', '#7ae07a'];
    for (let i = 0; i < 8; i++) fillRect(-4 + i, -11 - bob, 1, 8, tieDyeColors[(i + (frame >> 4)) % 5]);
    fillRect(-6, -15 - bob, 3, 9, '#8a5a2a');
    fillRect(3, -15 - bob, 2, 7, '#8a5a2a');
    fillRect(-3, -16 - bob, 7, 5, '#d8a47a');
    fillRect(1, -14 - bob, 1, 1, '#1a1410');
    fillRect(-1, -12 - bob, 3, 1, '#a05a4a');
    fillRect(-4, -16 - bob, 9, 1, '#c0392b');
    fillRect(-3, -18 - bob, 1, 1, '#ffd24a');
    fillRect(0, -18 - bob, 1, 1, '#ff7aa0');
    fillRect(3, -18 - bob, 1, 1, '#7ad0ff');
    const sipping = npc.anim % 420 < 50,
      cy = sipping ? -13 : -7;
    fillRect(4, cy - bob, 3, 3, '#f3ead8');
    fillRect(4, cy - bob, 3, 1, '#7ae07a');
    fillRect(3, cy + 2 - bob, 2, 2, '#d8a47a');
    ctx.restore();
  },
});

/* ================================================= notes that wonder about the bottom */
PAPERS.push(
  {
    who: { en: 'Torn page, K. Tanaka', fi: 'Revitty sivu, K. Tanaka' },
    body: {
      en: 'Everyone who gets past the eleventh layer says the same thing: a faint golden glow somewhere below, never closer, never further.',
      fi: 'Jokainen, joka pääsee yhdennentoista kerroksen ohi, sanoo saman: heikko kultainen hehku jossain alempana, ei koskaan lähempänä, ei koskaan kauempana.',
    },
    minLv: 6,
  },
  {
    who: { en: 'Postcard, no sender', fi: 'Postikortti, ei lähettäjää' },
    body: {
      en: 'If you ever get to the bottom, do not look for a door.\nLook for the light.',
      fi: 'Jos joskus pääset pohjalle, älä etsi ovea.\nEtsi valoa.',
    },
    minLv: 4,
  },
  {
    who: { en: 'Diary, Prof. Elina Varjo', fi: 'Päiväkirja, prof. Elina Varjo' },
    body: {
      en: 'The guide says the bottom is not a floor but a door. When I asked a door to where, he only smiled and sold me a rope.',
      fi: 'Opas sanoo, että pohja ei ole lattia vaan ovi. Kun kysyin, ovi minne, hän vain hymyili ja myi minulle köyden.',
    },
    minLv: 5,
  },
  {
    who: { en: "Child's note, in pencil", fi: 'Lapsen lappu, lyijykynällä' },
    body: {
      en: 'grandpa says at the bottom of the world there is a golden room where everybody you lost is having coffee and nobody is in a hurry',
      fi: 'pappa sanoo että maailman pohjalla on kultainen huone jossa kaikki jotka on kadonneet juo kahvia eikä kenelläkään ole kiire',
    },
    minLv: 3,
  },
  {
    who: { en: 'Note, Prof. Aleksander Nowak', fi: 'Muistiinpano, prof. Aleksander Nowak' },
    body: {
      en: 'Fifteen layers. Always fifteen. Every expedition that kept count agreed on the number, and on nothing else.',
      fi: 'Viisitoista kerrosta. Aina viisitoista. Jokainen laskua pitänyt retkikunta oli samaa mieltä luvusta, eikä mistään muusta.',
    },
    minLv: 7,
  },
  {
    who: { en: 'Scribbled in a margin', fi: 'Raapustettu marginaaliin' },
    body: {
      en: 'What if the treasure at the bottom is just the way home?',
      fi: 'Entä jos aarre pohjalla onkin vain tie kotiin?',
    },
    minLv: 8,
  },
  {
    who: { en: 'Field log, Survey Unit 7', fi: 'Kartoitusloki, yksikkö 7' },
    body: {
      en: 'Deep scan: a cavity at the bottom of the column. Temperature: a summer afternoon. Light level: impossible.',
      fi: 'Syväluotaus: ontelo pylvään pohjalla. Lämpötila: kesäinen iltapäivä. Valon määrä: mahdoton.',
    },
    minLv: 9,
  },
  {
    who: { en: 'Letter, unsigned', fi: 'Kirje, allekirjoittamaton' },
    body: {
      en: 'Why do you keep going down? Write the answer here, before you go any deeper. If you cannot, go back up.\n\n____________________',
      fi: 'Miksi jatkat alaspäin? Kirjoita vastaus tähän ennen kuin menet syvemmälle. Jos et pysty, palaa ylös.\n\n____________________',
    },
    minLv: 6,
  }
);

/* ================================================= the hermit talks about coffee and his dog; the dog is orange */
NPC_TYPES.coffee.lines = {
  en: [
    'Coffee has to boil up three times, or it is just brown water.',
    'My dog is called Rusty. He found me, not the other way round.',
    'Rusty sleeps eighteen hours a day. The other six he spends looking for my socks.',
    'Dark roast in the morning, light roast in the evening. Rusty does not care, he just wants the crusts.',
    'I came down here to be alone. Then Rusty arrived. Now we are alone together.',
    'If Rusty barks at the dark, I put the kettle on. Coffee makes everything less frightening.',
    'The trick is to grind the beans just before brewing. And to give the dog a biscuit, or he sulks.',
    'Rusty once chased a bat for an hour. Then they both took a nap.',
  ],
  fi: [
    'Kahvi pitää antaa kuohahtaa kolmesti, muuten se on pelkkää ruskeaa vettä.',
    'Koirani nimi on Ruoste. Se löysi minut, ei toisin päin.',
    'Ruoste nukkuu kahdeksantoista tuntia päivässä. Loput kuusi se etsii sukkiani.',
    'Tumma paahto aamulla, vaalea illalla. Ruostetta ei kiinnosta, se haluaa vain kannikat.',
    'Tulin tänne ollakseni yksin. Sitten Ruoste tuli. Nyt olemme yksin yhdessä.',
    'Jos Ruoste haukkuu pimeälle, laitan pannun tulelle. Kahvi tekee kaikesta vähemmän pelottavaa.',
    'Salaisuus on jauhaa pavut juuri ennen keittämistä. Ja antaa koiralle keksi, muuten se murjottaa.',
    'Ruoste jahtasi kerran lepakkoa tunnin. Sitten ne molemmat ottivat päiväunet.',
  ],
};
NPC_TYPES.coffee.names = ['', '', ''];
// The coffee seller's dog starts this far to one side and wanders within DOG_RANGE of home.
const DOG_START_DISTANCE = 20;
const DOG_FIRST_TIMER_SPREAD = 200;
const DOG_RANGE = 4 * TILE_SIZE;
const DOG_WALK_SPEED = 0.45;
// Steps between possible turns while walking, and how far ahead it checks for walls and ledges.
const DOG_TURN_INTERVAL = 140;
const DOG_LOOK_AHEAD = 6;
// After walking at least DOG_MIN_WALK steps it may lie down (this chance per step), and sleeps
// DOG_MIN_SLEEP steps plus a random share of DOG_SLEEP_SPREAD, snoring a "z" now and then.
const DOG_MIN_WALK = 500;
const DOG_SLEEP_CHANCE = 0.004;
const DOG_MIN_SLEEP = 600;
const DOG_SLEEP_SPREAD = 400;
const DOG_SNORE_INTERVAL = 70;
function giveDog(npc) {
  if (npc.dog || npc.type !== 'coffee') return;
  npc.dog = {
    x: npc.x + (Math.random() < 0.5 ? -DOG_START_DISTANCE : DOG_START_DISTANCE),
    y: npc.y,
    vx: 0,
    face: 1,
    st: 'walk',
    t: (Math.random() * DOG_FIRST_TIMER_SPREAD) | 0,
    home: npc.x,
  };
}
function updateDog(npc) {
  const dog = npc.dog;
  if (!dog) return;
  dog.t++;
  if (dog.st === 'sleep') {
    dog.vx = 0;
    if (dog.t > DOG_MIN_SLEEP + Math.random() * DOG_SLEEP_SPREAD) {
      dog.st = 'walk';
      dog.t = 0;
    }
  } else {
    if (dog.t % DOG_TURN_INTERVAL === 0) dog.face = Math.random() < 0.5 ? -1 : 1;
    if (Math.abs(dog.x - dog.home) > DOG_RANGE) dog.face = Math.sign(dog.home - dog.x);
    const nextX = dog.x + dog.face * DOG_WALK_SPEED,
      tx = Math.floor((nextX + dog.face * DOG_LOOK_AHEAD) / TILE_SIZE),
      ty = Math.floor((dog.y - 4) / TILE_SIZE);
    if (isSolid(tx, ty) || !isSolid(tx, ty + 1)) dog.face *= -1;
    else dog.x = nextX;
    if (dog.t > DOG_MIN_WALK && Math.random() < DOG_SLEEP_CHANCE) {
      dog.st = 'sleep';
      dog.t = 0;
    }
  }
  if (dog.st === 'sleep' && frame % DOG_SNORE_INTERVAL === 0)
    texts.push({ x: dog.x + 4, y: dog.y - 10, txt: 'z', col: '#c8d0dc', life: 50 });
}
function drawDog(dog) {
  const x = Math.round(dog.x),
    y = Math.round(dog.y),
    furColor = '#e07a2a',
    furDark = '#a8541a',
    furLight = '#f4a860';
  ctx.save();
  ctx.translate(x, y);
  if (dog.face < 0) ctx.scale(-1, 1);
  if (dog.st === 'sleep') {
    fillRect(-7, -4, 13, 4, furColor);
    fillRect(-7, -4, 13, 1, furLight);
    fillRect(4, -5, 4, 4, furColor);
    fillRect(6, -4, 1, 1, '#2a1a10');
    fillRect(-9, -3, 3, 2, furColor);
    fillRect(5, -6, 2, 1, furDark);
    ctx.restore();
    return;
  }
  const step = (frame >> 3) % 2,
    wag = Math.sin(frame * 0.4) * 1.5;
  fillRect(-6, -8, 11, 5, furColor);
  fillRect(-6, -8, 11, 1, furLight);
  fillRect(-5 + step, -3, 2, 3, furDark);
  fillRect(2 - step, -3, 2, 3, furDark);
  fillRect(-3 - step, -3, 2, 3, furColor);
  fillRect(4 + step, -3, 2, 3, furColor);
  fillRect(4, -11, 5, 5, furColor);
  fillRect(8, -9, 2, 2, furLight);
  fillRect(9, -9, 1, 1, '#2a1a10');
  fillRect(6, -10, 1, 1, '#2a1a10');
  fillRect(4, -12, 2, 2, furDark);
  fillRect(-9, -9 + Math.round(wag), 3, 2, furColor);
  ctx.restore();
}
function drawDogs() {
  for (const npc of npcs) if (npc.dog && inViewWorld(npc.dog.x, npc.dog.y)) drawDog(npc.dog);
}
const inViewWorld = (x, y) =>
  x > cam.x - 30 && x < cam.x + viewWidth + 30 && y > cam.y - 30 && y < cam.y + viewHeight + 30;

/* ================================================= sitting by a fire mends you */
// Near a campfire or the coffee seller's stove the player gets a heart back every
// FIRE_REST_INTERVAL steps, up to their best health this run, and is cured of poison.
const FIRE_REST_INTERVAL = 24;
const FIRE_REST_REACH_X = 1.8 * TILE_SIZE;
const FIRE_REST_REACH_Y = 1.6 * TILE_SIZE;
function updateFireRest() {
  if (!player || player.dead || player.hp >= player.maxHp || frame % FIRE_REST_INTERVAL) return;
  const cx = player.x + player.w / 2,
    cy = player.y + player.h / 2;
  const near =
    decos.some(
      deco =>
        !deco.dead &&
        deco.k === 'campfire' &&
        Math.abs(deco.tx * TILE_SIZE + 8 - cx) < FIRE_REST_REACH_X &&
        Math.abs(deco.ty * TILE_SIZE + 8 - cy) < FIRE_REST_REACH_Y
    ) ||
    npcs.some(
      npc =>
        npc.type === 'coffee' &&
        Math.abs(npc.x + npc.face * 13 - cx) < FIRE_REST_REACH_X &&
        Math.abs(npc.y - 8 - cy) < FIRE_REST_REACH_Y
    );
  if (!near) return;
  player.hp = Math.min(player.maxHp, player.hp + 1);
  player.poison = 0;
  sfx.pickup && sfx.pickup();
  particle(cx, player.y + 2, ['#ff8a7a', '#ffcf7a'], 6, 1, 22, -0.02, 1);
  floatText(cx, player.y - 8, '+1 ♥', '#ff8a7a');
}

/* ================================================= no enemies right next to people or old computers */
const FRIEND_SAFE_RADIUS = 7 * TILE_SIZE;
function clearFriendsArea() {
  const safe = [
    ...npcs.map(npc => [npc.x, npc.y - 8]),
    ...terms.map(terminal => [terminal.tx * TILE_SIZE + 16, terminal.ty * TILE_SIZE + 8]),
  ];
  for (const stall of [shop, junk])
    if (stall && stall.merchant) safe.push([stall.merchant.x + 7, stall.merchant.y + 9]);
  if (!safe.length) return;
  foes = foes.filter(
    foe =>
      !safe.some(([x, y]) => Math.hypot(foe.x + foe.w / 2 - x, foe.y + foe.h / 2 - y) < FRIEND_SAFE_RADIUS)
  );
}
