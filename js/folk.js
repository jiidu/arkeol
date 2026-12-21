/*
  Arkeol v0.3.5 · Copyright (C) 2026 JP Hakoluoto
  Free software under the GNU GPL v3 or later, with an attribution term (see LICENSE and NOTICE).
  folk.js – talking voices, the tea-drinking philosopher, Hilda's bakery and the fish in the pools
*/
'use strict';
let fishes = [];

/* ================================================= voices: every character babbles in their own pitch */
const VOICE = {
  coffee: { p: 150, w: 'square' },
  fisher: { p: 240, w: 'triangle' },
  harmonica: { p: 185, w: 'square' },
  knitter: { p: 330, w: 'triangle' },
  reader: { p: 205, w: 'sawtooth' },
  stoic: { p: 118, w: 'triangle' },
  baker: { p: 390, w: 'square' },
  reijo: { p: 132, w: 'sawtooth' },
  sabu: { p: 104, w: 'triangle' },
};
sfx.talk = () => {};
sfx.tea = () => {
  tone(660, 0.25, 'sine', 0.04, 220);
  setTimeout(() => tone(880, 0.35, 'sine', 0.035, 120), 140);
  setTimeout(() => noise(0.5, 0.03, 1800, 'bandpass'), 60);
};
function speechBlip(voice) {
  const frequency = voice.p * (0.8 + Math.random() * 0.6);
  tone(
    frequency,
    0.055,
    voice.w,
    voice.w === 'sawtooth' ? 0.014 : 0.024,
    (Math.random() - 0.45) * frequency * 0.7
  );
}
function typeInto(element, text, voiceKey, done) {
  if (element._tw) clearInterval(element._tw);
  const voice = VOICE[voiceKey] || VOICE.coffee;
  let i = 0;
  element.textContent = '';
  element._tw = setInterval(() => {
    const shownLength = Math.min(text.length, i + 2);
    for (let charIndex = i; charIndex < shownLength; charIndex++)
      if (/[\p{L}\p{N}]/u.test(text[charIndex]) && charIndex % 3 === 0) speechBlip(voice);
    i = shownLength;
    element.textContent = text.slice(0, i);
    if (i >= text.length) {
      clearInterval(element._tw);
      element._tw = 0;
      if (done) done();
    }
  }, 34);
}
function showTalk(name, text, voiceKey) {
  const element = $('talk');
  element.innerHTML = `<b>${escapeHtml(name)}</b><span></span>`;
  element.hidden = false;
  clearTimeout(talkHideTimer);
  typeInto(element.querySelector('span'), text, voiceKey, () => {
    talkHideTimer = setTimeout(() => (element.hidden = true), 2600 + text.length * 40);
  });
}
const shopKind = () => (curShop === junk ? 'reijo' : curShop && curShop.kind === 'bake' ? 'baker' : 'sabu');
function shopSay(text) {
  typeInto($('sabuSay'), text, shopKind());
}

/* ================================================= more to say for everybody */
const EXTRA_DIALOGUE = {
  coffeeOld: {
    en: [
      'Never trust anyone who drinks lukewarm coffee. Or a wolf. Wolves do not drink coffee at all.',
      'The grounds tell the future. These ones say: more coffee.',
      'My brother went up for milk in 2009. I take mine black now.',
      'Lava makes a fine stove. Just do not leave the pot too long.',
      'The tea man down the tunnel says coffee makes you anxious. I say he has never tried it boiled properly.',
    ],
    fi: [
      'Älä luota keneenkään, joka juo haaleaa kahvia. Äläkä suteen. Sudet eivät juo kahvia ollenkaan.',
      'Porot kertovat tulevaisuuden. Nämä sanovat: lisää kahvia.',
      'Veljeni lähti ylös hakemaan maitoa vuonna 2009. Juon nykyään mustana.',
      'Laava on hyvä liesi. Pannua ei vain saa unohtaa sinne.',
      'Se teemies tuolla käytävässä sanoo, että kahvi hermostuttaa. Hän ei ole koskaan juonut kunnolla keitettyä.',
    ],
  },
  fisher: {
    en: [
      'The fish down here have no eyes. They do not need them. They have patience.',
      'Did you see them? Little silver ones in the pool. They know when you are thinking about them.',
      'I named one of them Pertti. Then I realised they are all Pertti.',
      'This water is older than the sea. Tastes a bit like coins.',
      'If you fall in, keep your mouth shut. The fish are shy, not stupid.',
    ],
    fi: [
      'Täällä alhaalla kaloilla ei ole silmiä. Ne eivät tarvitse niitä. Niillä on kärsivällisyyttä.',
      'Näitkö ne? Pieniä hopeisia lammessa. Ne tietävät, kun ajattelet niitä.',
      'Nimesin yhden Pertiksi. Sitten tajusin, että ne kaikki ovat Perttejä.',
      'Tämä vesi on vanhempaa kuin meri. Maistuu vähän kolikoilta.',
      'Jos putoat veteen, pidä suu kiinni. Kalat ovat ujoja, eivät tyhmiä.',
    ],
  },
  harmonica: {
    en: [
      'I only know three songs. Down here that counts as a radio station.',
      'The bats tap along. Off the beat, but they try.',
      'Sometimes the cave hums the tune back to me. A semitone lower. Out of politeness, I hope.',
      'A man from Bamako taught me a song with no ending. I am still playing it.',
    ],
    fi: [
      'Osaan vain kolme kappaletta. Täällä alhaalla se on jo radiokanava.',
      'Lepakot napauttelevat tahtia. Väärään kohtaan, mutta ne yrittävät.',
      'Joskus luola hyräilee sävelen takaisin. Puolisävelaskelta alempaa. Kohteliaisuuttaan, toivon.',
      'Bamakolainen mies opetti minulle laulun, jolla ei ole loppua. Soitan sitä yhä.',
    ],
  },
  knitter: {
    en: [
      'This scarf is eighty metres long. I wanted to see where the shaft ends.',
      'Purl two, knit two, ignore the noises.',
      'The ants stole my red yarn. I have seen a little red thread going into the wall.',
      'I knitted a sock for a scorpion once. It wanted six more.',
    ],
    fi: [
      'Tämä kaulahuivi on kahdeksankymmentä metriä pitkä. Halusin nähdä, mihin kuilu loppuu.',
      'Kaksi nurin, kaksi oikein, älä välitä äänistä.',
      'Muurahaiset varastivat punaisen lankani. Näin pienen punaisen langan katoavan seinään.',
      'Neuloin kerran sukan skorpionille. Se halusi vielä kuusi.',
    ],
  },
  reader: {
    en: [
      'Page six says the council approved a new bridge. I hope they built it.',
      'There is a crossword. Fourteen across: "the deep place", seven letters. I have been stuck for nine years.',
      'The comic strip makes me laugh every day. Same joke. Still funny.',
      'The obituaries are the most cheerful page. Everyone in them is finally resting.',
    ],
    fi: [
      'Sivulla kuusi kerrotaan, että valtuusto hyväksyi uuden sillan. Toivottavasti se rakennettiin.',
      'Tässä on ristisanatehtävä. Neljätoista vaakaan: "syvä paikka", seitsemän kirjainta. Olen jumittanut yhdeksän vuotta.',
      'Sarjakuva naurattaa joka päivä. Sama vitsi. Yhä hauska.',
      'Muistokirjoitukset ovat lehden iloisin sivu. Kaikki niissä saavat vihdoin levätä.',
    ],
  },
};
for (const npcType in EXTRA_DIALOGUE) {
  if (!NPC_TYPES[npcType]) continue;
  NPC_TYPES[npcType].lines.en.push(...EXTRA_DIALOGUE[npcType].en);
  NPC_TYPES[npcType].lines.fi.push(...EXTRA_DIALOGUE[npcType].fi);
}
REIJO.hi.en.push(
  "This one's from an Egyptian merchant. Well, from his bin.",
  'Hello again! Or for the first time. I lose track down here.',
  'The drill? Purrs like a cat. A cat with a cough.',
  'Mind the scorpions. They never buy anything.',
  "I tried that philosopher's tea once. Felt so calm I gave away a drill. Never again."
);
REIJO.hi.fi.push(
  'Tämä on egyptiläiseltä kauppiaalta. No, sen roskiksesta.',
  'Terve taas! Tai ensimmäistä kertaa, mää en pysy kärryillä täällä alhaalla.',
  'Pora? Kehrää ku kissa. Kissa jolla on yskä.',
  'Varo skorppiooneja. Ne ei ikinä osta mittään.',
  'Join kerran sen filosoofin teetä. Tuli niin rauhallinen olo että annoin poran ilimaseksi. Ei enää ikinä.'
);
REIJO.buy.en.push('Lovely. Now you look like a proper scrap professional.');
REIJO.buy.fi.push('Kaunista. Nyt näytät oikealta romuammattilaiselta.');
TRADER_LINES.hi.en.push(
  'The scarab rolls the sun across the sky. Sabu rolls prices. Both are ancient work.',
  'I have sold lamps to pharaohs and ropes to astronauts. You are somewhere in between.',
  'Do not mind the eyes on the walls. They only watch the shoplifters.',
  'Have you met the tea man? He gives tea away. For free. I do not understand him.',
  'Hilda the baker buys her honey from me. Her baklava is almost as old as my recipe.'
);
TRADER_LINES.hi.fi.push(
  'Skarabee vierittää aurinkoa taivaan halki. Sabu vierittää hintoja. Kumpikin on ikivanhaa työtä.',
  'Olen myynyt lamppuja faaraoille ja köysiä astronauteille. Sinä olet jossain siltä väliltä.',
  'Älä välitä seinien silmistä. Ne vahtivat vain varkaita.',
  'Oletko tavannut teemiehen? Hän antaa teetä. Ilmaiseksi. En ymmärrä häntä.',
  'Leipuri-Hilda ostaa hunajansa minulta. Hänen baklavansa on melkein yhtä vanha kuin reseptini.'
);

/* ================================================= the stoic who brews herbal tea */
NPC_TYPES.stoic = {
  names: ['Teofilus', 'Aurelia', 'Zenobius'],
  lines: {
    en: [
      'Some things are up to us, and some are not. Spend your strength only on the first kind.',
      'You cannot choose what happens. You can choose what you make of it.',
      'We suffer more in imagination than in reality.',
      'Before you speak, ask: is it true, is it kind, is it needed?',
      'Every morning, remember: today you will meet rude people. Be patient with them anyway.',
      'Wealth is not having many things. It is wanting few.',
      'Anger is a heavy stone you carry to throw at someone else.',
      'Do not wish for things to happen as you want. Want them to happen as they do.',
      'Nobody is free who is not master of himself.',
      'Waste no more time arguing what a good person should be. Be one.',
      'If someone insults you, consider whether they are right. If they are, learn. If not, smile.',
      'The present moment is the only one you are given. Drink your tea while it is warm.',
      'Fear of loss is often worse than the loss itself.',
      'Be kind. Everyone you meet is fighting a battle you know nothing about.',
      'Small daily habits make a life. Big plans only make plans.',
      'Blueberries. They are blue, and they are berries. Some things are exactly what they say.',
      'Remember that you will die. It makes the tea taste better.',
      'You have two ears and one mouth. Listen twice as much as you speak.',
    ],
    fi: [
      'Jotkin asiat ovat meidän vallassamme, jotkin eivät. Käytä voimasi vain ensimmäisiin.',
      'Et voi valita, mitä tapahtuu. Voit valita, mitä teet sillä.',
      'Kärsimme enemmän mielikuvissa kuin todellisuudessa.',
      'Ennen kuin puhut, kysy: onko se totta, onko se ystävällistä, onko se tarpeen?',
      'Muista joka aamu: tänään tapaat tylyjä ihmisiä. Ole kärsivällinen heidän kanssaan silti.',
      'Rikkaus ei ole sitä, että omistaa paljon. Se on sitä, että haluaa vähän.',
      'Viha on raskas taakka, jota kannat heittääksesi sen jonkun toisen päälle.',
      'Älä toivo, että asiat tapahtuvat niin kuin haluat. Halua, että ne tapahtuvat niin kuin ne tapahtuvat.',
      'Kukaan ei ole vapaa, joka ei hallitse itseään.',
      'Älä tuhlaa aikaa väittelemällä siitä, millainen hyvän ihmisen pitäisi olla. Ole sellainen.',
      'Jos joku loukkaa sinua, mieti onko hän oikeassa. Jos on, opi. Jos ei, hymyile.',
      'Tämä hetki on ainoa, joka sinulle annetaan. Juo teesi, kun se on vielä lämmintä.',
      'Menettämisen pelko on usein pahempi kuin itse menetys.',
      'Ole ystävällinen. Jokainen kohtaamasi käy taistelua, josta et tiedä mitään.',
      'Pienet päivittäiset tavat tekevät elämän. Suuret suunnitelmat tekevät vain suunnitelmia.',
      'Blueberries. Ne ovat sinisiä, ja ne ovat marjoja. Jotkin asiat ovat juuri sitä, miltä kuulostavat.',
      'Muista, että kuolet. Se saa teen maistumaan paremmalta.',
      'Sinulla on kaksi korvaa ja yksi suu. Kuuntele kaksi kertaa enemmän kuin puhut.',
    ],
  },
  tea: {
    en: [
      'Here, chamomile tea. Sit down and breathe. (Health restored)',
      'Tea first. Thinking later. (Health restored)',
      'Linden blossom tea. Drink slowly, the world can wait. (Health restored)',
      'Nettle tea. It stings when picked and heals when drunk. (Health restored)',
      'Blueberry leaf tea. Blue, and from berries. Honest tea. (Health restored)',
    ],
    fi: [
      'Tässä, kamomillateetä. Istu alas ja hengitä. (Terveys palautui)',
      'Ensin tee. Ajatellaan myöhemmin. (Terveys palautui)',
      'Lehmuksenkukkateetä. Juo hitaasti, maailma odottaa. (Terveys palautui)',
      'Nokkosteetä. Poimiessa se polttaa, juodessa parantaa. (Terveys palautui)',
      'Mustikanlehtiteetä. Sinistä ja marjoista. Rehellistä teetä. (Terveys palautui)',
    ],
  },
  gift() {
    return '';
  },
};
function stoicTalk(npc) {
  const ready = !npc.teaAt || frame - npc.teaAt > 2400;
  if (ready) {
    npc.teaAt = frame;
    player.maxHp = Math.max(player.maxHp, 3);
    player.hp = Math.max(player.hp, player.maxHp);
    player.poison = 0;
    player.cozy = 900;
    sfx.tea();
    if (!npc.gift) {
      npc.gift = true;
      store.stats.talks++;
      save();
      store.stats.teas = (store.stats.teas || 0) + 1;
    }
    const teaLines = tr(NPC_TYPES[npc.type].tea);
    const teaLine = teaLines[(npc.ti = (npc.ti || 0) + 1) % teaLines.length];
    if (npc.domain && !npc.welcomed) {
      npc.welcomed = true;
      return pickRandom(tr(DOMAIN_HELLO)) + ' ' + teaLine;
    }
    return teaLine;
  }
  const lines = tr(NPC_TYPES[npc.type].lines);
  const line = lines[npc.li % lines.length];
  npc.li++;
  return line;
}

/* talking replaces the old one-liner: voices, the philosopher and the bakery */
// The first talk with most people gives a gift: sometimes a cosmetic (the knitter always knits
// one of hers first), and the coffee seller adds some beans.
const COFFEE_GIFT_BEANS = 2;
const NPC_COSMETIC_GIFT_CHANCE = 0.4;
const KNITTER_GIFTS = ['h:beanie', 'n:scarf', 't:sweater'];
const NPC_BEANS_NOTE_DELAY_MS = 600;
const NPC_GIFT_DELAY_MS = 900;
function talkTo(npc) {
  if (npc.type === 'baker') {
    npc.shop.greeted = true;
    openShop(npc.shop);
    return;
  }
  if (PEOPLE_TALK[npc.type]) {
    PEOPLE_TALK[npc.type](npc);
    checkAch();
    return;
  }
  const npcType = NPC_TYPES[npc.type];
  let line;
  if (npc.type === 'stoic' || npc.type === 'hippie') line = stoicTalk(npc);
  else if (!npc.gift) {
    npc.gift = true;
    line = npcType.gift();
    if (npc.type === 'coffee') {
      player.mats.beans = (player.mats.beans || 0) + COFFEE_GIFT_BEANS;
      setTimeout(
        () =>
          floatText(
            player.x + 5,
            player.y - 14,
            '+' + COFFEE_GIFT_BEANS + ' ' + tr(MATS.beans.n),
            MATS.beans.c
          ),
        NPC_BEANS_NOTE_DELAY_MS
      );
    }
    store.stats.talks++;
    save();
    const gift =
      npc.type === 'knitter'
        ? KNITTER_GIFTS.find(item => !ownsWardrobeItem(item)) || randomCosmetic()
        : Math.random() < NPC_COSMETIC_GIFT_CHANCE
          ? randomCosmetic()
          : null;
    if (gift) setTimeout(() => gainCosmetic(gift, npc.x, npc.y - 24), NPC_GIFT_DELAY_MS);
  } else {
    line = extraLine(npc);
    if (!line) {
      const lines = tr(npcType.lines);
      line = lines[npc.li % lines.length];
      npc.li++;
    }
  }
  showTalk(npcTitle(npc), line, npc.type);
  checkAch();
}

/* ================================================= Hilda's bakery: pastries that change you for the rest of the run */
const BAKER = {
  hi: {
    en: [
      'Fresh from the oven! Well, from the lava. Same thing, really.',
      'Every pastry changes you a little. For the better. That is what pastries are for.',
      'My sourdough starter is older than the pyramids. Sabu insists it is the other way round.',
      'Mind the crumbs, the ants are listening.',
      'The philosopher comes by for a cinnamon bun every Tuesday. Or what he calls Tuesday.',
      'Butter, flour, patience. And a pinch of something from layer nine. Do not ask.',
    ],
    fi: [
      'Tuoretta uunista! No, laavasta. Sama asia oikeastaan.',
      'Jokainen leivos muuttaa sinua vähän. Parempaan suuntaan. Sitä varten leivokset ovat.',
      'Juureni on vanhempi kuin pyramidit. Sabu väittää, että toisin päin.',
      'Varo murusia, muurahaiset kuuntelevat.',
      'Filosofi käy hakemassa korvapuustin joka tiistai. Tai sen, mitä hän kutsuu tiistaiksi.',
      'Voita, jauhoja, kärsivällisyyttä. Ja hyppysellinen jotain kerrokselta yhdeksän. Älä kysy.',
    ],
  },
  buy: {
    en: [
      'Eat it while it is warm!',
      'There, you look stronger already.',
      'Crumbs on your chin. No, the other side.',
      'That one is my favourite. Do not tell the others.',
    ],
    fi: [
      'Syö lämpimänä!',
      'Kas noin, näytät jo vahvemmalta.',
      'Muruja leuassa. Ei, toisella puolella.',
      'Tuo on minun suosikkini. Älä kerro muille.',
    ],
  },
  no: {
    en: [
      'Oh dear, a little short. Have a free sniff instead.',
      'Come back with a bit more gold, sweetheart.',
    ],
    fi: [
      'Voi voi, vähän jää vajaaksi. Ota ilmainen nuuhkaisu.',
      'Tule takaisin, kun on vähän enemmän kultaa, kultaseni.',
    ],
  },
};
const BAKE_ITEMS = [
  {
    id: 'b_bun',
    n: { en: 'Cinnamon bun', fi: 'Korvapuusti' },
    d: { en: '+1 heart for the rest of the run.', fi: '+1 sydän loppumatkaksi.' },
    p: 600,
    ic: 'b_bun',
    once: true,
    ok: () => !player.bake.b_bun,
    buy: () => {
      player.bake.b_bun = 1;
      player.maxHp++;
      player.hp++;
    },
  },
  {
    id: 'b_donut',
    n: { en: 'Jam doughnut', fi: 'Hillomunkki' },
    d: {
      en: 'Sugar on your nose, light in your eyes: your lamp reaches further.',
      fi: 'Sokeria nenässä, valoa silmissä: lamppusi valaisee kauemmas.',
    },
    p: 450,
    ic: 'b_donut',
    once: true,
    ok: () => !player.bake.b_donut,
    buy: () => {
      player.bake.b_donut = 1;
      player.lampR += 1.3;
    },
  },
  {
    id: 'b_butter',
    n: { en: 'Butter-eye bun', fi: 'Voisilmäpulla' },
    d: { en: 'Your pickaxe swings a fifth faster.', fi: 'Hakkusi heilahtaa viidenneksen nopeammin.' },
    p: 650,
    ic: 'b_butter',
    once: true,
    ok: () => !player.bake.b_butter,
    buy: () => {
      player.bake.b_butter = 1;
      player.digK = 0.8;
    },
  },
  {
    id: 'b_crois',
    n: { en: 'Croissant', fi: 'Voisarvi' },
    d: { en: 'Light as air: you jump higher.', fi: 'Kevyt kuin ilma: hyppäät korkeammalle.' },
    p: 500,
    ic: 'b_crois',
    once: true,
    ok: () => !player.bake.b_crois,
    buy: () => {
      player.bake.b_crois = 1;
      player.jumpV += 0.55;
    },
  },
  {
    id: 'b_pie',
    n: { en: 'Karelian pie', fi: 'Karjalanpiirakka' },
    d: {
      en: 'Sturdy legs: you can fall three tiles further unhurt.',
      fi: 'Tukevat jalat: voit pudota kolme ruutua pidemmälle satuttamatta itseäsi.',
    },
    p: 400,
    ic: 'b_pie',
    once: true,
    ok: () => !player.bake.b_pie,
    buy: () => {
      player.bake.b_pie = 1;
      player.fallPlus = 3;
    },
  },
  {
    id: 'b_bakl',
    n: { en: 'Honey baklava', fi: 'Hunajabaklava' },
    d: { en: 'Everything you find is worth 15 % more.', fi: 'Kaikki löytämäsi on 15 % arvokkaampaa.' },
    p: 900,
    ic: 'b_bakl',
    once: true,
    ok: () => !player.bake.b_bakl,
    buy: () => {
      player.bake.b_bakl = 1;
      player.goldK = 1.15;
    },
  },
  {
    id: 'b_mac',
    n: { en: 'Lavender macaron', fi: 'Laventelimacaron' },
    d: { en: 'Poison wears off twice as fast.', fi: 'Myrkky haihtuu kaksi kertaa nopeammin.' },
    p: 350,
    ic: 'b_mac',
    once: true,
    ok: () => !player.bake.b_mac,
    buy: () => {
      player.bake.b_mac = 1;
      player.poisonK = 0.5;
    },
  },
  {
    id: 'b_blue',
    n: { en: 'Blueberry pie', fi: 'Mustikkapiirakka' },
    d: {
      en: 'Blue, and berries. You can hold your breath twice as long.',
      fi: 'Sinistä ja marjoja. Pidätät hengitystä kaksi kertaa pidempään.',
    },
    p: 380,
    ic: 'b_blue',
    once: true,
    ok: () => !player.bake.b_blue,
    buy: () => {
      player.bake.b_blue = 1;
      player.maxBreath = 200;
      player.breath = 200;
    },
  },
];
(function bakeIcons() {
  ICON.b_bun = pixIcon(paint => {
    paint(3, 6, 10, 7, '#b8743a');
    paint(4, 5, 8, 1, '#c8844a');
    paint(5, 7, 6, 4, '#8a4a1e');
    paint(6, 8, 4, 2, '#c8844a');
    paint(7, 8, 2, 1, '#6a3410');
    for (const [x, y] of [
      [4, 6],
      [9, 5],
      [11, 8],
      [5, 11],
    ])
      paint(x, y, 1, 1, '#fff6e0');
  });
  ICON.b_donut = pixIcon(paint => {
    paint(3, 5, 10, 7, '#c8884a');
    paint(4, 4, 8, 1, '#c8884a');
    paint(4, 4, 8, 5, '#ff8ab0');
    paint(3, 6, 10, 2, '#ff8ab0');
    paint(7, 7, 2, 2, '#2a2026');
    paint(5, 5, 1, 1, '#fff');
    paint(10, 6, 1, 1, '#7fe8ff');
    paint(6, 8, 1, 1, '#ffe08a');
    paint(4, 11, 8, 1, '#a86a30');
  });
  ICON.b_butter = pixIcon(paint => {
    paint(3, 6, 10, 7, '#c8884a');
    paint(4, 5, 8, 1, '#d8985a');
    paint(6, 7, 4, 3, '#ffe08a');
    paint(7, 7, 2, 1, '#fff6c0');
    for (const [x, y] of [
      [4, 7],
      [11, 9],
      [5, 11],
      [10, 6],
    ])
      paint(x, y, 1, 1, '#fff');
  });
  ICON.b_crois = pixIcon(paint => {
    paint(2, 9, 3, 3, '#c07a34');
    paint(4, 7, 3, 5, '#d8944a');
    paint(7, 6, 3, 6, '#e0a454');
    paint(10, 7, 3, 5, '#d8944a');
    paint(12, 9, 2, 3, '#c07a34');
    paint(5, 8, 1, 3, '#a86020');
    paint(9, 7, 1, 4, '#a86020');
    paint(8, 6, 2, 1, '#f0c070');
  });
  ICON.b_pie = pixIcon(paint => {
    paint(2, 6, 12, 6, '#8a5a34');
    paint(3, 5, 10, 1, '#8a5a34');
    paint(4, 6, 8, 4, '#ffd060');
    paint(5, 7, 3, 2, '#fff0a0');
    for (let i = 0; i < 5; i++) paint(2 + i * 3, 11, 2, 1, '#6a3a1a');
  });
  ICON.b_bakl = pixIcon(paint => {
    paint(3, 5, 10, 8, '#d8a040');
    for (let k = 0; k < 4; k++) paint(3, 6 + k * 2, 10, 1, '#b07a20');
    paint(6, 4, 4, 1, '#5a8a3a');
    paint(7, 3, 2, 1, '#7aaa4a');
    paint(4, 5, 8, 1, '#f0c860');
  });
  ICON.b_mac = pixIcon(paint => {
    paint(4, 4, 8, 3, '#b08ad8');
    paint(3, 5, 10, 1, '#b08ad8');
    paint(4, 7, 8, 2, '#f3ead8');
    paint(4, 9, 8, 3, '#b08ad8');
    paint(3, 10, 10, 1, '#b08ad8');
    paint(5, 4, 2, 1, '#d0b0f0');
  });
  ICON.b_blue = pixIcon(paint => {
    paint(2, 7, 12, 6, '#c8884a');
    paint(3, 6, 10, 1, '#d8985a');
    paint(4, 7, 8, 4, '#3a4aa8');
    for (const [x, y] of [
      [5, 8],
      [8, 7],
      [10, 9],
      [6, 10],
    ])
      paint(x, y, 1, 1, '#7a8aff');
    paint(2, 12, 12, 1, '#a86a30');
  });
})();
function drawBakerPortrait(canvas) {
  const context = canvas.getContext('2d');
  canvas.width = 32;
  canvas.height = 32;
  const paint = (x, y, w, h, color) => {
    context.fillStyle = color;
    context.fillRect(x, y, w, h);
  };
  paint(0, 0, 32, 32, '#3a2418');
  paint(4, 25, 24, 7, '#f3ead8');
  paint(12, 25, 8, 7, '#e8d8c0');
  paint(8, 9, 16, 15, '#ecc49a');
  paint(9, 18, 4, 3, '#f0a0a0');
  paint(19, 18, 4, 3, '#f0a0a0');
  paint(11, 14, 3, 2, '#2a1a10');
  paint(18, 14, 3, 2, '#2a1a10');
  paint(14, 20, 4, 1, '#a04a3a');
  paint(7, 8, 18, 3, '#8a4a2a');
  paint(8, 1, 16, 8, '#ffffff');
  paint(6, 6, 20, 3, '#f3ead8');
  paint(10, 2, 3, 2, '#e8e2d0');
  paint(19, 3, 2, 2, '#e8e2d0');
  paint(22, 12, 2, 2, '#fff');
}

// From the second layer a bakery appears this often: a room of BAKERY_WIDTH by BAKERY_HEIGHT tiles,
// kept this far from the shop and the junk stall, with doorways opened BAKERY_PATH tiles out to
// both sides.
const BAKERY_CHANCE = 0.4;
const BAKERY_FIRST_LAYER = 2;
const BAKERY_TRIES = 300;
const BAKERY_WIDTH = 9;
const BAKERY_HEIGHT = 5;
const BAKERY_SHOP_GAP_X = 18;
const BAKERY_JUNK_GAP_X = 16;
const BAKERY_STALL_GAP_Y = 10;
const BAKERY_PATH = 3;
function spawnBakery(layer, gen) {
  const { randomInt, random, isFreeRect, protectRect } = gen;
  if (
    inVoid ||
    (!(debugOptions && debugOptions.bake) && (layer < BAKERY_FIRST_LAYER || random() > BAKERY_CHANCE))
  )
    return;
  for (let attempt = 0; attempt < BAKERY_TRIES; attempt++) {
    const w = BAKERY_WIDTH,
      h = BAKERY_HEIGHT,
      x0 = randomInt(3, MAP_WIDTH - w - 3),
      y0 = randomInt(9, MAP_HEIGHT - h - 6);
    if (!isFreeRect(x0, y0, w, h)) continue;
    if (shop && Math.abs(x0 - shop.x0) < BAKERY_SHOP_GAP_X && Math.abs(y0 - shop.y0) < BAKERY_STALL_GAP_Y)
      continue;
    if (junk && Math.abs(x0 - junk.x0) < BAKERY_JUNK_GAP_X && Math.abs(y0 - junk.y0) < BAKERY_STALL_GAP_Y)
      continue;
    for (let y = y0; y < y0 + h; y++)
      for (let x = x0; x < x0 + w; x++) {
        const wall = y === y0 || y === y0 + h - 1 || x === x0 || x === x0 + w - 1;
        grid[tileIndex(x, y)] = wall ? (y === y0 + h - 1 ? BRICK : DIRT) : AIR;
      }
    for (const dx of [0, w - 1]) for (const dy of [h - 3, h - 2]) grid[tileIndex(x0 + dx, y0 + dy)] = AIR;
    for (let step = 1; step <= BAKERY_PATH; step++)
      for (const dy of [h - 3, h - 2]) {
        for (const column of [x0 - step, x0 + w - 1 + step])
          if (grid[tileIndex(column, y0 + dy)] !== BEDROCK && !protectedTiles[tileIndex(column, y0 + dy)])
            grid[tileIndex(column, y0 + dy)] = AIR;
      }
    for (let step = 1; step <= BAKERY_PATH; step++) {
      for (const column of [x0 - step, x0 + w - 1 + step]) {
        const floorRow = y0 + h - 1;
        if (grid[tileIndex(column, floorRow)] === AIR) grid[tileIndex(column, floorRow)] = STONE;
      }
    }
    protectRect(x0 - 4, y0 - 1, x0 + w + 3, y0 + h);
    const bakerX = x0 + 3,
      floorRow = y0 + h - 1;
    npcs.push({
      type: 'baker',
      name: 'Hilda',
      x: bakerX * TILE_SIZE + 8,
      y: floorRow * TILE_SIZE,
      face: 1,
      gift: true,
      li: 0,
      anim: 0,
      wx: 0,
      wy: 0,
      shop: { kind: 'bake', stock: null, greeted: false, x0, y0 },
    });
    decos.push(
      { tx: x0 + 5, ty: floorRow - 1, k: 'oven', sx: 0, sy: 1 },
      { tx: x0 + 1, ty: y0 + 1, k: 'breadshelf', sx: 0, sy: -1 },
      { tx: x0 + 2, ty: floorRow - 1, k: 'flourbag', sx: 0, sy: 1 }
    );
    break;
  }
}

/* ================================================= drawing: the philosopher, the baker, the oven */
const FOLK_DRAW = {
  stoic(npc) {
    const x = Math.round(npc.x),
      y = Math.round(npc.y),
      face = npc.face,
      bob = Math.sin(npc.anim * 0.03) > 0.95 ? 1 : 0,
      sipping = npc.anim % 420 < 50;
    // a flat stone seat and the teapot beside it
    fillRect(x - 7, y - 4, 14, 4, '#6a6c77');
    fillRect(x - 7, y - 4, 14, 1, '#8a8c96');
    const tx = x - face * 12;
    fillRect(tx - 3, y - 5, 7, 5, '#c8d8d0');
    fillRect(tx - 2, y - 6, 5, 1, '#a8c0b8');
    fillRect(tx - 1, y - 7, 3, 1, '#5a7a70');
    fillRect(tx + (face > 0 ? -5 : 4), y - 4, 2, 1, '#a8c0b8');
    fillRect(tx + (face > 0 ? 4 : -4), y - 4, 1, 3, '#a8c0b8');
    fillRect(tx - 3, y - 3, 7, 1, '#7a9a90');
    ctx.save();
    ctx.translate(x, y - 4);
    if (face < 0) ctx.scale(-1, 1);
    // robe, folded legs, sash
    fillRect(-5, -3, 11, 3, '#e8e0cc');
    fillRect(4, -3, 3, 3, '#d8d0bc');
    fillRect(5, 0, 3, 1, '#6b4426');
    fillRect(-4, -11 - bob, 8, 8, '#efe8d6');
    fillRect(-4, -11 - bob, 1, 8, '#d8d0bc');
    fillRect(-3, -10 - bob, 2, 7, '#5a7aa8');
    fillRect(-1, -6 - bob, 3, 1, '#5a7aa8');
    // head: bald, laurel, long grey beard, closed calm eyes
    fillRect(-3, -16 - bob, 7, 5, '#d8a47a');
    fillRect(-3, -17 - bob, 6, 1, '#d8a47a');
    fillRect(-4, -16 - bob, 1, 2, '#5a8a3a');
    fillRect(3, -16 - bob, 2, 1, '#5a8a3a');
    fillRect(-3, -17 - bob, 1, 1, '#7aaa4a');
    fillRect(1, -17 - bob, 2, 1, '#7aaa4a');
    fillRect(1, -14 - bob, 2, 1, '#3a2a20');
    fillRect(-1, -12 - bob, 6, 4, '#d8d4cc');
    fillRect(0, -8 - bob, 4, 2, '#c8c4bc');
    fillRect(1, -6 - bob, 2, 1, '#c8c4bc');
    // the cup: lifted to the lips now and then
    const cy = sipping ? -13 : -7;
    fillRect(4, cy - bob, 3, 3, '#f3ead8');
    fillRect(4, cy - bob, 3, 1, '#c08a4a');
    fillRect(7, cy + 1 - bob, 1, 1, '#f3ead8');
    fillRect(3, cy + 2 - bob, 2, 2, '#d8a47a');
    ctx.restore();
  },
  baker(npc) {
    const x = Math.round(npc.x),
      y = Math.round(npc.y),
      bob = Math.sin(npc.anim * 0.05) > 0.92 ? 1 : 0,
      roll = Math.sin(frame * 0.12) * 2;
    // counter with bread
    fillRect(x + 6, y - 8, 14, 8, '#8a5a34');
    fillRect(x + 6, y - 8, 14, 1, '#b07a48');
    fillRect(x + 8, y - 11, 5, 3, '#c8884a');
    fillRect(x + 9, y - 12, 3, 1, '#d8a05a');
    fillRect(x + 14, y - 10, 4, 2, '#d8b070');
    fillRect(x + 15, y - 11, 2, 1, '#e8c890');
    ctx.save();
    ctx.translate(x, y - 4);
    fillRect(-3, -3, 3, 3, '#4a3a48');
    fillRect(1, -3, 3, 3, '#4a3a48');
    fillRect(-4, 0, 4, 1, '#2a1e16');
    fillRect(1, 0, 4, 1, '#2a1e16');
    fillRect(-5, -11 - bob, 10, 8, '#c86a6a');
    fillRect(-4, -11 - bob, 8, 8, '#f3ead8');
    fillRect(-4, -11 - bob, 8, 1, '#fff');
    fillRect(-3, -16 - bob, 7, 5, '#ecc49a');
    fillRect(2, -14 - bob, 1, 1, '#2a1a10');
    fillRect(-1, -14 - bob, 1, 1, '#2a1a10');
    fillRect(-2, -13 - bob, 1, 1, '#f0a0a0');
    fillRect(3, -13 - bob, 1, 1, '#f0a0a0');
    fillRect(0, -12 - bob, 2, 1, '#a04a3a');
    fillRect(-4, -17 - bob, 9, 2, '#f3ead8');
    fillRect(-3, -22 - bob, 7, 5, '#ffffff');
    fillRect(-4, -21 - bob, 1, 3, '#f3ead8');
    fillRect(4, -21 - bob, 1, 3, '#f3ead8');
    fillRect(4, -8 + roll * 0.3 - bob, 7, 2, '#c8a070');
    fillRect(4, -8 + roll * 0.3 - bob, 1, 2, '#8a6a40');
    fillRect(10, -8 + roll * 0.3 - bob, 1, 2, '#8a6a40');
    ctx.restore();
    if (frame % 30 === 0)
      parts.push({
        x: x + 10,
        y: y - 12,
        vx: rand(-0.1, 0.1),
        vy: -0.25,
        life: 50,
        max: 50,
        col: 'rgba(255,240,220,.35)',
        g: -0.002,
        sz: 1,
      });
  },
};
function drawFolkDeco(deco) {
  const x = deco.tx * TILE_SIZE,
    y = deco.ty * TILE_SIZE;
  if (drawTentDeco(deco) || drawEraDeco(deco) || drawPeopleDeco(deco) || drawAtmosDeco(deco)) return true;
  if (deco.k === 'vent') {
    drawVent(deco);
    return true;
  }
  if (deco.k === 'goldhole') return drawGoldHole(deco);
  if (deco.k === 'ddoor') {
    drawDebugDoor(deco);
    return true;
  }
  if (deco.k === 'oven') {
    fillRect(x - 2, y - 6, 22, 22, '#8a4a34');
    ctx.fillStyle = '#9a5a3e';
    ctx.beginPath();
    ctx.arc(x + 9, y + 2, 11, Math.PI, 0);
    ctx.fill();
    fillRect(x - 2, y + 2, 22, 14, '#9a5a3e');
    for (let k = 0; k < 4; k++) fillRect(x - 2, y + 3 + k * 4, 22, 1, '#7a3a28');
    for (let k = 0; k < 3; k++) fillRect(x + 2 + k * 6, y - 4, 1, 6, '#7a3a28');
    fillRect(x + 3, y + 5, 12, 9, '#1a0c08');
    const flicker = Math.sin(frame * 0.25) * 0.6 + 0.8;
    ctx.fillStyle = `rgba(255,140,40,${0.7 * flicker})`;
    ctx.fillRect(x + 4, y + 10, 10, 4);
    ctx.fillStyle = `rgba(255,220,120,${0.8 * flicker})`;
    ctx.fillRect(x + 6, y + 12, 6, 2);
    fillRect(x + 5, y + 7, 8, 2, '#c8884a');
    fillRect(x + 6, y + 6, 6, 1, '#d8a05a');
    fillRect(x + 12, y - 14, 4, 8, '#6a3a28');
    if (frame % 14 === 0)
      parts.push({
        x: x + 14,
        y: y - 14,
        vx: rand(-0.1, 0.1),
        vy: -0.35,
        life: 80,
        max: 80,
        col: 'rgba(200,190,180,.35)',
        g: -0.002,
        sz: 2,
      });
    return true;
  }
  if (deco.k === 'breadshelf') {
    fillRect(x, y + 9, 30, 2, '#6b4426');
    fillRect(x, y + 9, 30, 1, '#8a5a32');
    fillRect(x + 2, y + 5, 7, 4, '#c8884a');
    fillRect(x + 3, y + 4, 5, 1, '#d8a05a');
    fillRect(x + 11, y + 6, 5, 3, '#b06a30');
    fillRect(x + 18, y + 4, 4, 5, '#d8b070');
    fillRect(x + 23, y + 6, 6, 3, '#c07a34');
    fillRect(x + 24, y + 5, 4, 1, '#e0a454');
    ctx.font = '5px "Pixelify Sans", monospace';
    ctx.fillStyle = '#f3dfb0';
    ctx.textAlign = 'center';
    ctx.fillText(LANG === 'fi' ? 'LEIPOMO' : 'BAKERY', x + 15, y + 16);
    ctx.textAlign = 'left';
    return true;
  }
  if (deco.k === 'flourbag') {
    fillRect(x + 3, y + 7, 10, 9, '#e8e2d0');
    fillRect(x + 4, y + 6, 8, 1, '#d8d0bc');
    fillRect(x + 6, y + 5, 4, 1, '#c8a070');
    fillRect(x + 5, y + 10, 6, 3, '#c8b090');
    return true;
  }
  return false;
}
function folkLight(hole, glows) {
  tentLight(hole, glows);
  atmosLight(hole, glows);
  bottomLight(hole, glows);
  peopleLight(hole, glows);
  for (const deco of decos)
    if (deco.k === 'oven') {
      const flicker = 1 + Math.sin(frame * 0.25) * 0.06;
      hole(deco.tx * TILE_SIZE + 9, deco.ty * TILE_SIZE + 8, 4.4 * TILE_SIZE * flicker, 0.9);
      glows.push([deco.tx * TILE_SIZE + 9, deco.ty * TILE_SIZE + 10, 3 * TILE_SIZE, 'rgba(255,150,60,.25)']);
    }
  for (const fish of fishes) if (fish.glow) glows.push([fish.x, fish.y, 10, 'rgba(120,240,220,.35)']);
  if (player && player.cozy > 0) {
    const warmth = Math.min(1, player.cozy / 120);
    hole(player.x + player.w / 2, player.y, (player.lampR + 3) * TILE_SIZE * warmth, 0.55 * warmth);
    glows.push([
      player.x + player.w / 2,
      player.y,
      6 * TILE_SIZE * warmth,
      `rgba(255,180,110,${0.18 * warmth})`,
    ]);
  }
}
function folkOverlay() {
  if (!player || !(player.cozy > 0)) return;
  const warmth = Math.min(1, player.cozy / 120);
  ctx.save();
  ctx.globalCompositeOperation = 'soft-light';
  ctx.fillStyle = `rgba(255,170,90,${0.55 * warmth})`;
  ctx.fillRect(0, 0, gameCanvas.width, gameCanvas.height);
  ctx.globalCompositeOperation = 'screen';
  const gradient = ctx.createRadialGradient(
    gameCanvas.width / 2,
    gameCanvas.height / 2,
    gameCanvas.height * 0.1,
    gameCanvas.width / 2,
    gameCanvas.height / 2,
    gameCanvas.height * 0.8
  );
  gradient.addColorStop(0, `rgba(255,200,140,${0.16 * warmth})`);
  gradient.addColorStop(1, `rgba(255,120,90,${0.05 * warmth})`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, gameCanvas.width, gameCanvas.height);
  ctx.restore();
}

/* ================================================= fish you can see in the water */
// Pools get one fish per FISH_WATER_PER_FISH water tiles, at most MAX_FISH; tiny pools none. Kinds by
// roll: gold, then glowing (from layer GLOWFISH_FIRST_LAYER), perch, else silver.
const FISH_MIN_WATER = 4;
const FISH_WATER_PER_FISH = 6;
const MAX_FISH = 18;
const GOLDFISH_BELOW = 0.06;
const GLOWFISH_BELOW = 0.16;
const GLOWFISH_FIRST_LAYER = 3;
const PERCH_BELOW = 0.5;
const FISH_MIN_SPEED = 0.25;
const FISH_SPEED_SPREAD = 0.3;
function spawnAmbientFish() {
  fishes = [];
  const cells = [];
  for (let y = 1; y < MAP_HEIGHT - 1; y++)
    for (let x = 1; x < MAP_WIDTH - 1; x++)
      if (grid[tileIndex(x, y)] === WATER && (isWater(x - 1, y) || isWater(x + 1, y))) cells.push([x, y]);
  const fishCount =
    cells.length < FISH_MIN_WATER
      ? 0
      : Math.min(MAX_FISH, Math.max(1, Math.floor(cells.length / FISH_WATER_PER_FISH)));
  for (let k = 0; k < fishCount; k++) {
    const [x, y] = cells[(Math.random() * cells.length) | 0];
    const roll = Math.random();
    const kind =
      roll < GOLDFISH_BELOW
        ? 'gold'
        : roll < GLOWFISH_BELOW && level >= GLOWFISH_FIRST_LAYER
          ? 'glow'
          : roll < PERCH_BELOW
            ? 'perch'
            : 'silver';
    fishes.push({
      x: x * TILE_SIZE + 8,
      y: y * TILE_SIZE + 8,
      dir: Math.random() < 0.5 ? -1 : 1,
      sp: FISH_MIN_SPEED + Math.random() * FISH_SPEED_SPREAD,
      ty: y * TILE_SIZE + 8,
      t: Math.random() * 99,
      kind,
      glow: kind === 'glow',
      c: { gold: '#f2a84b', glow: '#7ff0d8', perch: '#8aa86a', silver: '#c8d0dc' }[kind],
      len: kind === 'glow' ? 7 : kind === 'gold' ? 4 : 5,
    });
  }
}
// A fish out of water sinks back if there is water just below, else it dies. A swimmer within
// FISH_SCARE_RANGE scares it: it darts away at FISH_DART_BOOST times its speed for a while. Every so
// often it picks a new depth nearby and drifts towards it.
const FISH_SINK_SPEED = 1.5;
const FISH_SCARE_RANGE = 2.6 * TILE_SIZE;
const FISH_DART_STEPS = 30;
const FISH_DART_BOOST = 3;
const FISH_LOOK_AHEAD = 3;
const FISH_NEW_DEPTH_INTERVAL = 90;
const FISH_NEW_DEPTH_CHANCE = 0.01;
const FISH_DEPTH_RANGE = 12;
const FISH_DEPTH_FOLLOW = 0.02;
const FISH_TURN_CHANCE = 0.002;
function updateFish() {
  if (!fishes.length) return;
  const playerCenterX = player.x + player.w / 2,
    playerCenterY = player.y + player.h / 2;
  for (const fish of fishes) {
    fish.t++;
    const tx = Math.floor(fish.x / TILE_SIZE),
      ty = Math.floor(fish.y / TILE_SIZE);
    if (!isWater(tx, ty)) {
      if (isWater(tx, ty + 1)) {
        fish.y += FISH_SINK_SPEED;
        continue;
      }
      fish.dead = true;
      particle(fish.x, fish.y, fish.c, 4, 1.2, 18, 0.2, 1);
      continue;
    }
    const distance = Math.hypot(playerCenterX - fish.x, playerCenterY - fish.y),
      scared = distance < FISH_SCARE_RANGE && player.inWater;
    if (scared) {
      fish.dir = fish.x < playerCenterX ? -1 : 1;
      fish.fast = FISH_DART_STEPS;
    }
    const speed = fish.sp * (fish.fast > 0 ? FISH_DART_BOOST : 1);
    if (fish.fast > 0) fish.fast--;
    const nextX = fish.x + fish.dir * (speed + FISH_LOOK_AHEAD);
    if (!isWater(Math.floor(nextX / TILE_SIZE), ty)) {
      fish.dir *= -1;
    } else fish.x += fish.dir * speed;
    if (
      fish.t % FISH_NEW_DEPTH_INTERVAL === 0 ||
      (Math.abs(fish.ty - fish.y) < 0.5 && Math.random() < FISH_NEW_DEPTH_CHANCE)
    ) {
      const newDepth = fish.y + rand(-FISH_DEPTH_RANGE, FISH_DEPTH_RANGE);
      if (isWater(tx, Math.floor(newDepth / TILE_SIZE))) fish.ty = newDepth;
    }
    fish.y += (fish.ty - fish.y) * FISH_DEPTH_FOLLOW + Math.sin(fish.t * 0.08) * 0.05;
    if (Math.random() < FISH_TURN_CHANCE) fish.dir *= -1;
  }
  fishes = fishes.filter(fish => !fish.dead);
}
function drawFish() {
  for (const fish of fishes) {
    if (
      Math.abs(fish.x - cam.x - viewWidth / 2) > viewWidth ||
      Math.abs(fish.y - cam.y - viewHeight / 2) > viewHeight
    )
      continue;
    const x = Math.round(fish.x),
      y = Math.round(fish.y),
      wiggle = Math.sin(fish.t * (fish.fast > 0 ? 0.6 : 0.25)),
      length = fish.len;
    ctx.save();
    ctx.translate(x, y);
    if (fish.dir < 0) ctx.scale(-1, 1);
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = fish.c;
    ctx.beginPath();
    ctx.ellipse(0, 0, length * 0.6, fish.kind === 'glow' ? 1 : 1.6, 0, 0, 7);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-length * 0.5, 0);
    ctx.lineTo(-length * 0.5 - 3, -1.6 + wiggle);
    ctx.lineTo(-length * 0.5 - 3, 1.6 + wiggle);
    ctx.fill();
    if (fish.kind === 'perch') {
      ctx.fillStyle = '#4a6a3a';
      ctx.fillRect(-1, -1.5, 1, 3);
      ctx.fillRect(1, -1.5, 1, 3);
    }
    ctx.fillStyle = 'rgba(255,255,255,.5)';
    ctx.fillRect(-1, -1, 3, 1);
    ctx.fillStyle = '#101418';
    ctx.fillRect(Math.round(length * 0.35), -1, 1, 1);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

/* ================================================= per-frame */
function updateFolk() {
  if (!player) return;
  if (player.cozy > 0) player.cozy--;
  if (frame % 20 === 0) updateCraftTip();
  for (const npc of npcs) {
    if (npc.type !== 'stoic' || Math.abs(npc.x - player.x) > viewWidth) continue;
    if (frame % 11 === 0) {
      const face = npc.face,
        sipping = npc.anim % 420 < 50;
      parts.push({
        x: npc.x + face * 6,
        y: npc.y - (sipping ? 18 : 12),
        vx: rand(-0.1, 0.1),
        vy: -0.3,
        life: 45,
        max: 45,
        col: 'rgba(235,235,235,.4)',
        g: -0.002,
        sz: 1,
      });
    }
    if (frame % 13 === 0)
      parts.push({
        x: npc.x - npc.face * 12,
        y: npc.y - 12,
        vx: -npc.face * 0.15,
        vy: -0.25,
        life: 40,
        max: 40,
        col: 'rgba(235,235,235,.35)',
        g: -0.002,
        sz: 1,
      });
  }
  updateFish();
  updateVents();
  updatePeople();
  updateDomain();
  updateTutorial();
  updateFireRest();
}

Object.assign(STR.en, {
  bakeTitle: "Hilda's Bakery",
  fireS: 'Campfire (Use: place)',
  torchS: 'Torch (Use: place)',
  discT: 'A disc from the computer',
  dbUnlock: 'WARDROBE DATA: a new piece of clothing is yours.',
  craftHint: 'You can craft something · Q',
});
Object.assign(STR.fi, {
  bakeTitle: 'Hildan leipomo',
  fireS: 'Nuotio (Käytä: aseta)',
  torchS: 'Soihtu (Käytä: aseta)',
  discT: 'Romppu tietokoneesta',
  dbUnlock: 'VAATEKAAPPIDATA: uusi vaate on nyt sinun.',
  craftHint: 'Voit askarrella jotain · Q',
});

/* ================================================= a small crafting reminder beside the hotbar */
function updateCraftTip() {
  let element = $('craftTip');
  if (!element) {
    element = document.createElement('button');
    element.id = 'craftTip';
    element.type = 'button';
    element.addEventListener('pointerdown', e => {
      e.stopPropagation();
      e.preventDefault();
      ensureAudio();
      if (state === 'play') openCraft();
    });
    $('hud').appendChild(element);
  }
  const hotbar = $('hotbar');
  if (!player || state !== 'play' || !hotbar || !hotbar.offsetParent) {
    element.hidden = true;
    return;
  }
  element.hidden = false;
  const station = nearStation(),
    ready = RECIPES.filter(
      recipe =>
        knowsRecipe(recipe.id) &&
        Object.entries(recipe.need).every(([material, amount]) => (player.mats[material] || 0) >= amount) &&
        (!recipe.station || station) &&
        (recipe.meal || !recipe.ok || recipe.ok())
    ).length;
  if (!ready) {
    element.hidden = true;
    return;
  }
  const html = escapeHtml(isCoarsePointer ? t('craftHint').replace(' · Q', '') : t('craftHint'));
  if (element._h !== html) {
    element._h = html;
    element.innerHTML = html;
  }
  element.classList.toggle('ready', ready > 0);
  const hotbarBox = hotbar.getBoundingClientRect(),
    hudBox = $('hud').getBoundingClientRect();
  element.style.left =
    hotbarBox.right - hudBox.left + (hotbar.children.length && hotbarBox.width > 4 ? 40 : -60) + 'px';
  element.style.top = hotbarBox.bottom - hudBox.top - element.offsetHeight + 'px';
}
