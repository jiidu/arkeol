/*
  Arkeol v0.3.5 · Copyright (C) 2026 JP Hakoluoto
  Free software under the GNU GPL v3 or later, with an attribution term (see LICENSE and NOTICE).
  atmos.js – drifting fog, ground mist and dust motes; the sunken desert biome; caravan props;
             and gentler, present-minded things for everyone to say
*/
'use strict';
/* ================================================= the sunken desert */
BIOME_TILE_TEXTURES.desert = biomeSet([164, 124, 76], [150, 122, 86], [120, 90, 60], [230, 200, 140], 4100);
BIOME_BACKGROUNDS.desert = bgSet([58, 42, 26], 4200);
TRACKSETS.desert = ['desert', 'desert2'];
Object.assign(STR.en, { b_desert: 'Sunken desert' });
Object.assign(STR.fi, { b_desert: 'Hautautunut aavikko' });
BIOPAL.desert = [
  [70, 50, 30],
  [190, 150, 96],
  [244, 214, 150],
];
function spawnDesertDecor(gen) {
  if (biome !== 'desert' || inVoid) return;
  const { randomInt } = gen;
  let placed = 0;
  for (let attempt = 0; attempt < 1200 && placed < 14; attempt++) {
    const x = randomInt(2, MAP_WIDTH - 3),
      y = randomInt(4, MAP_HEIGHT - 3);
    if (
      grid[tileIndex(x, y)] !== AIR ||
      protectedTiles[tileIndex(x, y)] ||
      !isSolid(x, y + 1) ||
      isWater(x, y) ||
      decos.some(deco => deco.tx === x && deco.ty === y)
    )
      continue;
    decos.push({
      tx: x,
      ty: y,
      k: pickRandom(['cactus', 'bones', 'amphora', 'cactus', 'skullsand']),
      sx: 0,
      sy: 1,
      v: randomInt(0, 3),
    });
    placed++;
  }
}

/* ================================================= caravan, camel, cactus and other props */
function drawCactus(deco, x, y, variant) {
  const leafColor = '#4f8a4a',
    leafLight = '#6aaa5a';
  fillRect(x + 6, y + 3, 4, 13, leafColor);
  fillRect(x + 7, y + 3, 1, 13, leafLight);
  if (variant % 2 === 0) {
    fillRect(x + 2, y + 7, 4, 2, leafColor);
    fillRect(x + 2, y + 4, 2, 4, leafColor);
  } else {
    fillRect(x + 10, y + 8, 4, 2, leafColor);
    fillRect(x + 12, y + 5, 2, 4, leafColor);
  }
  if (variant === 3) {
    fillRect(x + 7, y + 2, 2, 1, '#ff7aa0');
  }
  for (let k = 0; k < 4; k++) fillRect(x + 6 + (k % 2) * 3, y + 5 + k * 3, 1, 1, '#e8f0c0');
}
function drawSandSkull(deco, x, y) {
  fillRect(x + 4, y + 11, 8, 5, '#e8e0cc');
  fillRect(x + 5, y + 12, 2, 2, '#2a2016');
  fillRect(x + 9, y + 12, 2, 2, '#2a2016');
  fillRect(x + 2, y + 15, 12, 1, '#c8a870');
}
function drawCaravanWagon(deco, x, y) {
  fillRect(x - 6, y - 14, 40, 22, '#e8dcc0');
  ctx.fillStyle = '#e8dcc0';
  ctx.beginPath();
  ctx.ellipse(x + 14, y - 14, 20, 9, 0, Math.PI, 0);
  ctx.fill();
  for (let k = 0; k < 5; k++) fillRect(x - 4 + k * 9, y - 20 + Math.abs(2 - k), 1, 28, '#c8b890');
  fillRect(x - 6, y + 6, 40, 4, '#7a4a24');
  fillRect(x - 6, y + 6, 40, 1, '#9a6a3a');
  for (const wheelX of [x - 1, x + 27]) {
    ctx.fillStyle = '#5a3a1a';
    ctx.beginPath();
    ctx.arc(wheelX, y + 12, 4, 0, 7);
    ctx.fill();
    fillRect(wheelX - 0.5, y + 8, 1, 8, '#3a2410');
    fillRect(wheelX - 4, y + 11.5, 8, 1, '#3a2410');
  }
  fillRect(x + 6, y - 6, 10, 10, '#2a1e14');
  fillRect(x + 7, y - 5, 8, 8, '#c86a3a');
  fillRect(x + 10, y - 5, 2, 8, '#e0b040');
  fillRect(x + 20, y - 4, 8, 4, '#3d5fb8');
  fillRect(x + 34, y + 4, 8, 1, '#7a4a24');
}
function drawCamel(deco, x, y) {
  const chew = (frame >> 4) % 2,
    bob = Math.sin(frame * 0.04) * 0.5;
  fillRect(x - 6, y + 3, 18, 7, '#c89a5a');
  fillRect(x - 3, y - 1 + bob, 6, 4, '#c89a5a');
  fillRect(x + 5, y, 5, 4, '#c89a5a');
  fillRect(x + 11, y - 5, 3, 9, '#c89a5a');
  fillRect(x + 11, y - 8, 6, 4, '#c89a5a');
  fillRect(x + 16, y - 6 + chew, 2, 1, '#8a6a3a');
  fillRect(x + 14, y - 7, 1, 1, '#2a1e14');
  for (const legX of [-5, -1, 5, 9]) fillRect(x + legX, y + 10, 2, 6, '#a87a40');
  fillRect(x - 8, y + 4, 2, 4, '#a87a40');
  fillRect(x - 2, y + 2, 10, 2, '#c0392b');
  fillRect(x, y + 2, 2, 3, '#e0b040');
}
function drawLanternPost(deco, x, y) {
  fillRect(x + 7, y - 8, 2, 24, '#5a3a22');
  fillRect(x + 4, y - 8, 8, 1, '#5a3a22');
  const flicker = 0.8 + 0.2 * Math.sin(frame * 0.2 + deco.tx);
  fillRect(x + 3, y - 7, 3, 4, `rgba(255,${(190 + 40 * flicker) | 0},90,1)`);
  fillRect(x + 3, y - 7, 3, 1, '#3a3236');
}
Object.assign(DECO_DRAWERS, {
  cactus: drawCactus,
  skullsand: drawSandSkull,
  caravan: drawCaravanWagon,
  camel: drawCamel,
  lanternpost: drawLanternPost,
});
function atmosLight(hole, glows) {
  for (const deco of decos) {
    if (deco.k === 'lanternpost') {
      hole(deco.tx * TILE_SIZE + 5, deco.ty * TILE_SIZE - 5, 2.6 * TILE_SIZE, 0.7);
      glows.push([deco.tx * TILE_SIZE + 5, deco.ty * TILE_SIZE - 5, 1.8 * TILE_SIZE, 'rgba(255,190,90,.22)']);
    }
  }
}

/* ================================================= fog, ground mist and dust in the air */
const FOG_COLORS = {
  normal: '205,190,165',
  hot: '255,150,90',
  cold: '205,225,255',
  moss: '175,220,160',
  shroom: '215,175,255',
  desert: '240,212,160',
  void: '130,20,40',
  tent: '255,220,170',
};
let fogs = [],
  dust = [],
  fogSeedLv = -1;
// Fog and dust are made again whenever the place changes: a new layer, the other side or a domain.
const atmosPlaceKey = () => level + (inVoid ? 100 : 0) + (domain ? 200 : 0);
// No fog in the tent and a little under open sky; in the caves it thickens every second layer.
const DOMAIN_FOG_PATCHES = 4;
const CAVE_FOG_PATCHES = 6;
const MAX_EXTRA_FOG_PATCHES = 6;
const DUST_SPECKS = 90;
function seedAtmos() {
  fogSeedLv = atmosPlaceKey();
  fogs = [];
  dust = [];
  const fogCount = inTent
    ? 0
    : domain
      ? DOMAIN_FOG_PATCHES
      : CAVE_FOG_PATCHES + Math.min(MAX_EXTRA_FOG_PATCHES, level >> 1);
  for (let i = 0; i < fogCount; i++)
    fogs.push({
      x: Math.random() * MAP_WIDTH * TILE_SIZE,
      y: (4 + Math.random() * (MAP_HEIGHT - 8)) * TILE_SIZE,
      r: (3 + Math.random() * 5) * TILE_SIZE,
      vx: (Math.random() - 0.5) * 0.12,
      ph: Math.random() * 9,
      a: 0.03 + Math.random() * 0.04,
    });
  for (let i = 0; i < DUST_SPECKS; i++)
    dust.push({ x: Math.random(), y: Math.random(), z: 0.4 + Math.random() * 0.9, ph: Math.random() * 9 });
}
function drawAtmos(x0, x1, y0, y1) {
  if (state === 'menu' && !surface) return;
  if (atmosPlaceKey() !== fogSeedLv) seedAtmos();
  const fogColor = FOG_COLORS[biome] || FOG_COLORS.normal,
    deep = Math.min(1, level / 10),
    playerCenterX = player ? player.x + player.w / 2 : 0,
    playerCenterY = player ? player.y + player.h / 2 : 0;
  drawFogBanks(fogColor, deep);
  if (!inTent) drawFloorMist(x0, x1, y0, y1, fogColor, deep);
  drawDustMotes(playerCenterX, playerCenterY);
  if (!surface && !inTent && frame % 40 === 0 && player)
    trickleCeilingDust(playerCenterX, playerCenterY, fogColor);
}
// drifting fog banks
function drawFogBanks(fogColor, deep) {
  for (const fog of fogs) {
    fog.x += fog.vx;
    if (fog.x < -fog.r) fog.x = MAP_WIDTH * TILE_SIZE + fog.r;
    if (fog.x > MAP_WIDTH * TILE_SIZE + fog.r) fog.x = -fog.r;
    const fogY = fog.y + Math.sin(frame * 0.004 + fog.ph) * 10;
    if (
      fog.x + fog.r < cam.x ||
      fog.x - fog.r > cam.x + viewWidth ||
      fogY + fog.r < cam.y ||
      fogY - fog.r > cam.y + viewHeight
    )
      continue;
    const alpha =
      fog.a *
      (0.6 + deep * 0.6) *
      (0.8 + 0.2 * Math.sin(frame * 0.01 + fog.ph)) *
      (biome === 'desert' || biome === 'cold' ? 0.6 : 1);
    const gradient = ctx.createRadialGradient(fog.x, fogY, 0, fog.x, fogY, fog.r);
    gradient.addColorStop(0, `rgba(${fogColor},${alpha.toFixed(3)})`);
    gradient.addColorStop(1, `rgba(${fogColor},0)`);
    ctx.fillStyle = gradient;
    ctx.fillRect(fog.x - fog.r, fogY - fog.r * 0.6, fog.r * 2, fog.r * 1.2);
  }
}
// low mist that hugs the floors of the visible tiles
function drawFloorMist(x0, x1, y0, y1, fogColor, deep) {
  const time = frame * 0.02;
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      if (grid[tileIndex(x, y)] !== AIR || !isSolid(x, y + 1) || openSkyTiles[tileIndex(x, y)]) continue;
      const alpha = (0.05 + 0.04 * Math.sin(time + x * 0.7 + y * 1.3)) * (0.7 + deep * 0.5);
      ctx.fillStyle = `rgba(${fogColor},${alpha.toFixed(3)})`;
      ctx.fillRect(x * TILE_SIZE, y * TILE_SIZE + 10, TILE_SIZE, 6);
      ctx.fillStyle = `rgba(${fogColor},${(alpha * 0.5).toFixed(3)})`;
      ctx.fillRect(x * TILE_SIZE, y * TILE_SIZE + 6, TILE_SIZE, 4);
    }
}
// dust motes that catch the lamp light
function drawDustMotes(playerCenterX, playerCenterY) {
  for (const mote of dust) {
    const moteX =
        cam.x +
        ((((mote.x * viewWidth + frame * 0.08 * mote.z + Math.sin(frame * 0.01 + mote.ph) * 6) % viewWidth) +
          viewWidth) %
          viewWidth),
      moteY =
        cam.y + ((((mote.y * viewHeight + frame * 0.05 * mote.z) % viewHeight) + viewHeight) % viewHeight);
    const distance = Math.hypot(moteX - playerCenterX, moteY - playerCenterY),
      lit = Math.max(0, 1 - distance / ((player ? player.lampR : 6) * TILE_SIZE * 0.9));
    if (lit <= 0.02 && !surface) continue;
    const alpha = (0.15 + 0.6 * lit) * (0.6 + 0.4 * Math.sin(frame * 0.05 + mote.ph));
    ctx.fillStyle = `rgba(${biome === 'void' ? '255,120,120' : '255,240,210'},${alpha.toFixed(2)})`;
    ctx.fillRect(moteX, moteY, mote.z > 1 ? 1.5 : 1, mote.z > 1 ? 1.5 : 1);
  }
}
// a little dust trickling from the ceiling somewhere near the player
function trickleCeilingDust(playerCenterX, playerCenterY, fogColor) {
  const tx = Math.floor((playerCenterX + rand(-viewWidth / 2, viewWidth / 2)) / TILE_SIZE),
    ty = Math.floor((playerCenterY - rand(20, viewHeight / 2)) / TILE_SIZE);
  if (isSolid(tx, ty) && !isSolid(tx, ty + 1))
    for (let k = 0; k < 5; k++)
      parts.push({
        x: tx * TILE_SIZE + rand(2, 14),
        y: (ty + 1) * TILE_SIZE,
        vx: rand(-0.05, 0.05),
        vy: rand(0.2, 0.5),
        life: 60,
        max: 60,
        col: `rgba(${fogColor},.6)`,
        g: 0.01,
        sz: 1,
      });
}

/* ================================================= kinder, present-minded things to say */
const SAY = {
  fisher: {
    en: [
      'Shh. Listen to the water. It is never in a hurry.',
      'The fish do not worry about tomorrow. I am learning from them.',
      'Some days I catch nothing. Those are good days too.',
      'Sit for a while. The best things come to those who wait quietly.',
      'I named one of the fish Pertti. Then I realised they are all Pertti.',
      'A calm line catches more than a nervous one. Same with people.',
    ],
    fi: [
      'Hys. Kuuntele vettä. Sillä ei ole koskaan kiire.',
      'Kalat eivät murehdi huomista. Minä opettelen niiltä.',
      'Joinain päivinä en saa mitään. Nekin ovat hyviä päiviä.',
      'Istu hetki. Parhaat asiat tulevat niille, jotka odottavat hiljaa.',
      'Nimesin yhden kalan Pertiksi. Sitten tajusin, että ne kaikki ovat Perttejä.',
      'Rauhallinen siima saa enemmän kuin hermostunut. Sama pätee ihmisiin.',
    ],
  },
  harmonica: {
    en: [
      'Every tune is only now. That is what makes it beautiful.',
      'I only know three songs. That is plenty, if you play them with your heart.',
      'Music does not need a reason. Neither does a good day.',
      'The echo plays along with me. Nobody is ever really alone.',
      'Hum with me. Worry cannot keep time.',
    ],
    fi: [
      'Jokainen sävel on vain nyt. Siksi se on kaunis.',
      'Osaan vain kolme kappaletta. Se riittää, jos ne soittaa sydämellä.',
      'Musiikki ei tarvitse syytä. Eikä hyvä päiväkään.',
      'Kaiku soittaa mukana. Kukaan ei ole koskaan oikeasti yksin.',
      'Hyräile mukana. Huoli ei pysy tahdissa.',
    ],
  },
  knitter: {
    en: [
      'One stitch at a time. That is how everything gets done.',
      'Mistakes are just a new pattern you did not plan.',
      'Warm socks and a kind word. What else do you need?',
      'I do not rush. The yarn knows when I am in a hurry, and it tangles.',
      'Be gentle with yourself today. Tomorrow too.',
    ],
    fi: [
      'Silmukka kerrallaan. Niin kaikki valmistuu.',
      'Virheet ovat vain uusi kuvio, jota et suunnitellut.',
      'Lämpimät sukat ja ystävällinen sana. Mitä muuta tarvitaan?',
      'En kiirehdi. Lanka tietää, kun minulla on kiire, ja menee solmuun.',
      'Ole tänään lempeä itsellesi. Huomennakin.',
    ],
  },
  reader: {
    en: [
      'The paper is old, but this moment is brand new. I read it slowly.',
      'The good news is always on page three. You just have to keep reading.',
      'I read the same story every day. I notice something new every time.',
      'Today the weather forecast says: whatever comes. I like that forecast.',
      'A slow morning is not a wasted morning.',
    ],
    fi: [
      'Lehti on vanha, mutta tämä hetki on aivan uusi. Luen sen hitaasti.',
      'Hyvät uutiset ovat aina sivulla kolme. Lukemista pitää vain jatkaa.',
      'Luen saman tarinan joka päivä. Huomaan joka kerta jotain uutta.',
      'Tänään sääennuste sanoo: mitä ikinä tuleekaan. Pidän siitä ennusteesta.',
      'Hidas aamu ei ole hukattu aamu.',
    ],
  },
  soldier: {
    en: [
      'I spent years waiting for the next order. Now I just watch the flowers open.',
      'Peace is not far away. It is right here, if you sit still long enough.',
      'Every flower here was a bad day once. Now look at them.',
      'Breathe in. Breathe out. That is the only drill I keep.',
      'Be kind to the next person you meet. You never know what they carry.',
    ],
    fi: [
      'Odotin vuosia seuraavaa käskyä. Nyt katselen vain kukkien aukeamista.',
      'Rauha ei ole kaukana. Se on tässä, jos istuu tarpeeksi kauan hiljaa.',
      'Jokainen kukka täällä oli joskus huono päivä. Katso niitä nyt.',
      'Hengitä sisään. Hengitä ulos. Se on ainoa harjoitus, jota vielä teen.',
      'Ole ystävällinen seuraavalle, jonka tapaat. Et koskaan tiedä, mitä hän kantaa.',
    ],
  },
  hippie: {
    en: [
      'Right now is the only now, man. It is a pretty good one.',
      'Everything is connected. You, me, the moss, the tea.',
      'Peace is not the absence of spiders. It is being cool with the spiders.',
      'The best things in life are free. Like breathing. And naps.',
      'Smile at a stranger today. Even a bat. Especially a bat.',
      'Blueberries, man. Blue. Berries. The universe is not even hiding it.',
      'Let go of what you cannot carry. Your shoulders will thank you.',
    ],
    fi: [
      'Juuri nyt on ainoa nyt, kamu. Ja se on aika hyvä.',
      'Kaikki on yhteydessä. Sinä, minä, sammal, tee.',
      'Rauha ei ole hämähäkkien puuttumista. Se on sitä, että on sinut hämähäkkien kanssa.',
      'Elämän parhaat asiat on ilmaisia. Kuten hengittäminen. Ja päiväunet.',
      'Hymyile tänään vieraalle. Vaikka lepakolle. Varsinkin lepakolle.',
      'Blueberries, kamu. Siniset. Marjat. Universumi ei edes piilottele sitä.',
      'Päästä irti siitä, mitä et jaksa kantaa. Olkapääsi kiittävät.',
    ],
  },
  coffee: {
    en: [
      'Coffee has to boil up three times. Good things take a little patience.',
      'My dog is called Rusty. He found me, not the other way round.',
      'Rusty sleeps eighteen hours a day. He has life figured out.',
      'The best cup is the one you drink slowly, with someone.',
      'If Rusty barks at the dark, I put the kettle on. Coffee makes everything less frightening.',
      'Rusty once chased a bat for an hour. Then they both took a nap. No hard feelings.',
      'Every morning is a fresh pot. Yesterday is already drunk.',
    ],
    fi: [
      'Kahvin pitää kuohahtaa kolmesti. Hyvät asiat vaativat vähän kärsivällisyyttä.',
      'Koirani nimi on Ruoste. Se löysi minut, ei toisin päin.',
      'Ruoste nukkuu kahdeksantoista tuntia päivässä. Se on keksinyt elämän.',
      'Paras kuppi on se, jonka juo hitaasti, jonkun kanssa.',
      'Jos Ruoste haukkuu pimeälle, laitan pannun tulelle. Kahvi tekee kaikesta vähemmän pelottavaa.',
      'Ruoste jahtasi kerran lepakkoa tunnin. Sitten ne molemmat ottivat päiväunet. Ei kaunaa.',
      'Joka aamu on uusi pannullinen. Eilinen on jo juotu.',
    ],
  },
};
for (const npcType in SAY) if (NPC_TYPES[npcType]) NPC_TYPES[npcType].lines = SAY[npcType];
REIJO.no = {
  en: [
    'Money first, friend. Even down here.',
    'A little short. Come back when the pockets are fuller. No hurry.',
  ],
  fi: [
    'Raha ensin, hyvä ystävä. Täälläi alhaalla.',
    'Vähän jää vajjaaksi. Tule takas ku taskut on täyvemmät. Ei kiirettä.',
  ],
};
TRADER_LINES.no = {
  en: [
    'Your pockets are lighter than your judgement.',
    'Come back later. The goods will wait, and so will I.',
    'Sabu does not give credit. Not for three thousand years.',
  ],
  fi: [
    'Taskusi ovat kevyemmät kuin harkintasi.',
    'Tule myöhemmin takaisin. Tavarat odottavat, ja niin minäkin.',
    'Sabu ei anna velaksi. Ei ole antanut kolmeen tuhanteen vuoteen.',
  ],
};

// a stoic word about gold
NPC_TYPES.stoic.lines.en.push('Gold is heavy. Carry only as much of it as you can bear.');
NPC_TYPES.stoic.lines.fi.push('Kulta on painavaa. Kanna sitä vain sen verran kuin jaksat kantaa.');
