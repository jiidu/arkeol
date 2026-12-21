/*
  Arkeol v0.3.5 · Copyright (C) 2026 JP Hakoluoto
  Free software under the GNU GPL v3 or later, with an attribution term (see LICENSE and NOTICE).
*/
'use strict';
/* =========================================================== achievements */
const ACHIEVEMENTS = [
  {
    id: 'first_gold',
    n: { en: 'First Nugget', fi: 'Ensimmäinen hippu' },
    d: { en: 'Pick up your first gold nugget.', fi: 'Kerää ensimmäinen kultahippu.' },
  },
  {
    id: 'first_gem',
    n: { en: 'A Glint in the Dark', fi: 'Kimallus pimeässä' },
    d: { en: 'Find a diamond.', fi: 'Löydä timantti.' },
  },
  {
    id: 'rich5k',
    n: { en: 'Gold Fever', fi: 'Kultakuume' },
    d: { en: 'Earn $5,000 in one expedition.', fi: 'Ansaitse $5 000 yhdellä retkellä.' },
  },
  {
    id: 'rich25k',
    n: { en: 'Rich as a Pharaoh', fi: 'Rikas kuin farao' },
    d: { en: 'Earn $25,000 in one expedition.', fi: 'Ansaitse $25 000 yhdellä retkellä.' },
  },
  {
    id: 'depth200',
    n: { en: 'Deeper', fi: 'Syvemmälle' },
    d: { en: 'Reach a depth of 200 m.', fi: 'Saavuta 200 metrin syvyys.' },
  },
  {
    id: 'depth400',
    n: { en: 'Heart of the Shaft', fi: 'Kuilun sydän' },
    d: { en: 'Reach a depth of 400 m.', fi: 'Saavuta 400 metrin syvyys.' },
  },
  {
    id: 'spider10',
    n: { en: 'Arachnophobe', fi: 'Hämähäkkiallergia' },
    d: { en: 'Kill 10 spiders in total.', fi: 'Tapa yhteensä 10 hämähäkkiä.' },
  },
  {
    id: 'wolf5',
    n: { en: 'Wolf Tamer', fi: 'Susien kesyttäjä' },
    d: { en: 'Kill 5 wolves in total.', fi: 'Tapa yhteensä 5 sutta.' },
  },
  {
    id: 'stomp',
    n: { en: 'Underfoot', fi: 'Saappaan alla' },
    d: { en: 'Kill an enemy by jumping on it.', fi: 'Tapa vihollinen hyppäämällä sen päälle.' },
  },
  {
    id: 'bomb20',
    n: { en: 'Demolition Expert', fi: 'Räjäytysmestari' },
    d: { en: 'Detonate 20 bombs in total.', fi: 'Räjäytä yhteensä 20 pommia.' },
  },
  {
    id: 'dig500',
    n: { en: 'Human Mole', fi: 'Ihmismyyrä' },
    d: { en: 'Dig 500 tiles in total.', fi: 'Kaiva yhteensä 500 ruutua.' },
  },
  {
    id: 'dodge',
    n: { en: 'Close Call', fi: 'Väistöliike' },
    d: {
      en: 'Trigger an arrow trap and come away unscathed.',
      fi: 'Laukaise nuoliansa ja selviä naarmuitta.',
    },
  },
  {
    id: 'web',
    n: { en: 'Tangled', fi: 'Seittisolmu' },
    d: { en: 'Get caught in a spider web.', fi: 'Juutu hämähäkinseittiin.' },
  },
  {
    id: 'shower',
    n: { en: 'Cold Shower', fi: 'Suihkussa' },
    d: { en: 'Stand under a waterfall.', fi: 'Seiso vesiputouksen alla.' },
  },
  {
    id: 'diver',
    n: { en: 'Diver', fi: 'Sukeltaja' },
    d: { en: 'Stay underwater for five seconds straight.', fi: 'Ole veden alla viisi sekuntia yhtä kyytiä.' },
  },
  {
    id: 'paper5',
    n: { en: 'Archivist', fi: 'Arkistonhoitaja' },
    d: { en: 'Find 5 scraps of paper.', fi: 'Löydä 5 paperinpalaa.' },
  },
  {
    id: 'photos',
    n: { en: 'Photo Album', fi: 'Muistojen albumi' },
    d: { en: 'Find all 8 photographs.', fi: 'Löydä kaikki 8 valokuvaa.' },
  },
  {
    id: 'relic3',
    n: { en: 'Museum Piece', fi: 'Museon helmi' },
    d: { en: 'Find 3 different relics.', fi: 'Löydä 3 erilaista relikkiä.' },
  },
  {
    id: 'buy5',
    n: { en: 'Regular Customer', fi: 'Vakioasiakas' },
    d: { en: 'Buy 5 items from Sabu.', fi: 'Osta Sabulta 5 tavaraa.' },
  },
  {
    id: 'pacifist',
    n: { en: 'Peaceful Archaeologist', fi: 'Rauhan arkeologi' },
    d: {
      en: 'Clear layer 2 or deeper without killing anything.',
      fi: 'Läpäise kerros 2 tai syvempi tappamatta ketään.',
    },
  },
  {
    id: 'lastheart',
    n: { en: 'On the Last Heart', fi: 'Viimeisellä sydämellä' },
    d: {
      en: 'Go through a door with one heart left.',
      fi: 'Siirry seuraavaan kerrokseen yhdellä sydämellä.',
    },
  },
  {
    id: 'coffee',
    n: { en: 'Boiled Coffee', fi: 'Pannukahvit' },
    d: { en: 'Drink a cup of boiled coffee underground.', fi: 'Juo kuppi pannukahvia maan alla.' },
  },
  {
    id: 'talk5',
    n: { en: 'Underground Social Life', fi: 'Maanalainen seuraelämä' },
    d: { en: 'Talk with five underground dwellers.', fi: 'Juttele viiden maanalaisen asukkaan kanssa.' },
  },
  {
    id: 'fish1',
    n: { en: 'First Catch', fi: 'Ensimmäinen saalis' },
    d: { en: 'Land a fish from an underground pool.', fi: 'Nosta kala maanalaisesta altaasta.' },
  },
  {
    id: 'fish10',
    n: { en: 'Shaft Angler', fi: 'Kuilun kalastaja' },
    d: { en: 'Land 10 catches in total.', fi: 'Nosta yhteensä 10 saalista.' },
  },
  {
    id: 'mummy3',
    n: { en: 'Unwrapped', fi: 'Kääreet auki' },
    d: { en: 'Put three mummies to rest.', fi: 'Kaada kolme muumiota.' },
  },
  {
    id: 'rockplate',
    n: { en: 'Clever Archaeologist', fi: 'Ovela arkeologi' },
    d: { en: 'Set off an arrow trap with a thrown stone.', fi: 'Laukaise nuoliansa heitetyllä kivellä.' },
  },
  {
    id: 'bat10',
    n: { en: 'Night Shift', fi: 'Yövuoro' },
    d: { en: 'Take down 10 bats in total.', fi: 'Kaada yhteensä 10 lepakkoa.' },
  },
  {
    id: 'mimic1',
    n: { en: 'Not a Chest', fi: 'Ei mikään arkku' },
    d: { en: 'Defeat a mimic chest.', fi: 'Voita matkija-arkku.' },
  },
  {
    id: 'worm1',
    n: { en: 'Wyrm Slayer', fi: 'Madonkaataja' },
    d: { en: 'Defeat a burrowing worm.', fi: 'Kaada kaivajamato.' },
  },
  {
    id: 'hacker',
    n: { en: 'Root Access', fi: 'Pääkäyttäjä' },
    d: { en: 'Crack five old computers.', fi: 'Murra viisi vanhaa tietokonetta.' },
  },
  {
    id: 'vault1',
    n: { en: 'Open Sesame', fi: 'Seesam aukene' },
    d: { en: 'Open a sealed vault.', fi: 'Avaa sinetöity holvi.' },
  },
  {
    id: 'dragon1',
    n: { en: 'Here Be Dragons', fi: 'Täällä asuu lohikäärmeitä' },
    d: { en: 'Slay a dragon.', fi: 'Kaada lohikäärme.' },
  },
  {
    id: 'sniper',
    n: { en: 'Sharpshooter', fi: 'Tarkka-ampuja' },
    d: {
      en: 'Take down an enemy from afar with a bow, crossbow or pistol.',
      fi: 'Kaada vihollinen kaukaa jousella, varsijousella tai pistoolilla.',
    },
  },
];
function unlock(id) {
  if (store.ach[id]) return;
  const achievement = ACHIEVEMENTS.find(achievement => achievement.id === id);
  if (!achievement) return;
  store.ach[id] = Date.now();
  save();
  sfx.ach();
  const element = document.createElement('div');
  element.className = 'achT';
  element.innerHTML = `<small>${escapeHtml(t('achUnlocked'))}</small><b>${escapeHtml(tr(achievement.n))}</b>${escapeHtml(tr(achievement.d))}`;
  $('achs').appendChild(element);
  setTimeout(() => element.remove(), 4200);
}
const foundLoreCount = prefix => Object.keys(store.lore).filter(loreKey => loreKey[0] === prefix).length;
const foundRelicCount = () =>
  Object.keys(store.relics).filter(relicId => RELICS.some(relic => relic.id === relicId)).length;
// Achievements for reaching a count, checked in this order: [achievement, the count so far, needed].
const COUNT_ACHIEVEMENTS = [
  ['rich5k', () => player && player.earned, 5000],
  ['rich25k', () => player && player.earned, 25000],
  ['depth200', () => player && (player.maxDepth || 0), 200],
  ['depth400', () => player && (player.maxDepth || 0), 400],
  ['spider10', () => store.stats.spiders, 10],
  ['wolf5', () => store.stats.wolves, 5],
  ['bomb20', () => store.stats.bombs, 20],
  ['dig500', () => store.stats.blocks, 500],
  ['buy5', () => store.stats.buys, 5],
  ['fish10', () => store.stats.fish, 10],
  ['mummy3', () => store.stats.mummies || 0, 3],
  ['talk5', () => store.stats.talks, 5],
  ['paper5', () => foundLoreCount('p'), 5],
  ['photos', () => foundLoreCount('f'), PHOTOS.length],
  ['relic3', foundRelicCount, 3],
];
function checkAch() {
  for (const [id, count, needed] of COUNT_ACHIEVEMENTS) if (count() >= needed) unlock(id);
}

/* =========================================================== screens */
let openPanel = null;
function openModal(html, wide) {
  $('modalBody').innerHTML = html;
  $('modalCard').classList.toggle('wide', !!wide);
  if (state === 'play') state = 'modal';
  $('modal').hidden = false;
  releaseAll();
  setTimeout(() => $('modalClose').focus(), 30);
}
function closeModal() {
  $('modal').hidden = true;
  if (state === 'modal') state = 'play';
  releaseAll();
}
$('modalClose').addEventListener('click', closeModal);
const loreCount = prefix => Object.keys(store.lore).filter(loreKey => loreKey[0] === prefix).length;
function paperHTML(i) {
  const paper = PAPERS[i];
  return `<div class="paper${paper.al ? ' alienPaper' : ''}"><div class="meta">${escapeHtml(tr(paper.who))}</div>${paper.al ? `<img class="alien" alt="" src="${alienImg(paper.al)}">` : ''}<p dir="auto">${escapeHtml(tr(paper.body))}</p>${paper.red ? `<p class="red">${escapeHtml(tr(paper.red))}</p>` : ''}</div>`;
}
function showPaper(i, found) {
  openModal(
    `${found ? `<p class="prog" style="text-align:center;margin:0 0 10px">${escapeHtml(t('foundPaper', loreCount('p'), PAPERS.length))}</p>` : ''}${paperHTML(i)}`
  );
}
function showPhoto(i, found) {
  openModal(
    `${found ? `<p class="prog" style="text-align:center;margin:0 0 10px">${escapeHtml(t('foundPhoto', loreCount('f'), PHOTOS.length))}</p>` : ''}<div class="polaroid"><canvas id="phc"></canvas><div class="cap">${escapeHtml(tr(PHOTOS[i].cap))}</div></div>`
  );
  drawPhoto(PHOTOS[i].draw, $('phc'));
}
function showRelic(relic, isNew, found) {
  openModal(
    `<div class="relicView"><canvas id="rlc"></canvas><div><div class="era">${escapeHtml(tr(ERA))}${isNew && found ? ' · ' + escapeHtml(t('newFind')) : ''}</div><h2>${escapeHtml(tr(relic.name))}</h2><div class="val">${formatMoney(relic.value)}</div><p>${escapeHtml(tr(relic.desc))}</p></div></div>`
  );
  drawRelic(relic.id, $('rlc'));
}
function openScreen(id) {
  if (openPanel) $(openPanel).hidden = true;
  openPanel = id;
  for (const screenId of ['menu', 'pause', 'over'])
    if (!$(screenId).hidden) {
      $(screenId).dataset.was = '1';
      $(screenId).hidden = true;
    }
  if (id === 'wardrobe') renderWardrobe();
  if (id === 'archive') renderArchive(curTab);
  if (id === 'achv') renderAch();
  $(id).hidden = false;
  const closeButton = $(id).querySelector('.closeScreen');
  if (closeButton) setTimeout(() => closeButton.focus(), 30);
}
function closePanel(silent) {
  if (!openPanel) return;
  $(openPanel).hidden = true;
  openPanel = null;
  if (state === 'modal' && inTent) {
    state = 'play';
    releaseAll();
  }
  for (const screenId of ['menu', 'pause', 'over']) {
    if (!silent && $(screenId).dataset.was) $(screenId).hidden = false;
    delete $(screenId).dataset.was;
  }
}
document.addEventListener('click', e => {
  const opener = e.target.closest('[data-open]');
  if (!opener) return;
  ensureAudio();
  openScreen(opener.dataset.open);
});
document
  .querySelectorAll('.closeScreen')
  .forEach(button => button.addEventListener('click', () => closePanel()));
let curTab = 'papers';
document.querySelectorAll('.tab').forEach(button =>
  button.addEventListener('click', () => {
    curTab = button.dataset.tab;
    renderArchive(curTab);
  })
);
// What each archive tab lists. Each entry is added with addArchiveItem().
const ARCHIVE_TABS = {
  papers: grid =>
    PAPERS.forEach((paper, i) =>
      addArchiveItem(grid, {
        found: store.lore['p' + i],
        title: tr(paper.who),
        // the first line of the paper, cut short
        subtitle: tr(paper.body).split('\n')[0].slice(0, 40) + '…',
        onOpen: () => showPaper(i),
      })
    ),
  photos: grid =>
    PHOTOS.forEach((photo, i) =>
      addArchiveItem(grid, {
        found: store.lore['f' + i],
        title: tr(photo.cap),
        subtitle: t('photo'),
        onOpen: () => showPhoto(i),
        draw: canvas => drawPhoto(photo.draw, canvas),
      })
    ),
  // items cannot be opened; found ones are framed in the colour of their rarity
  items: grid =>
    ITEMS.forEach(item => {
      const count = store.items[item.id] || 0;
      const button = addArchiveItem(grid, {
        found: count > 0,
        title: tr(item.n),
        subtitle: `${tr(RARITY[item.r].n)}${count > 1 ? ' ×' + count : ''}`,
        onOpen: () => {},
      });
      if (count > 0) {
        button.style.setProperty('--rc', RARITY[item.r].c);
        button.classList.add('rar');
      }
    }),
  relics: grid =>
    RELICS.forEach(relic =>
      addArchiveItem(grid, {
        found: store.relics[relic.id],
        title: tr(relic.name),
        subtitle: `${tr(ERA)} · ${formatMoney(relic.value)}`,
        onOpen: () => showRelic(relic),
        draw: canvas => drawRelic(relic.id, canvas),
      })
    ),
};

function renderArchive(tab) {
  document
    .querySelectorAll('.tab')
    .forEach(button => button.setAttribute('aria-selected', String(button.dataset.tab === tab)));
  const grid = $('archGrid');
  grid.innerHTML = '';
  $('archProg').textContent = t(
    'archProg',
    loreCount('p'),
    PAPERS.length,
    loreCount('f'),
    PHOTOS.length,
    RELICS.filter(relic => store.relics[relic.id]).length,
    RELICS.length
  );
  if (ARCHIVE_TABS[tab]) ARCHIVE_TABS[tab](grid);
}
// One archive entry: a found one shows its picture, title and subtitle and opens on click; a
// missing one is a locked "???". Returns the button.
function addArchiveItem(grid, { found, title, subtitle, onOpen, draw }) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'aitem' + (found ? '' : ' lock');
  if (draw && found) {
    const canvas = document.createElement('canvas');
    draw(canvas);
    button.appendChild(canvas);
  }
  const titleElement = document.createElement('b');
  titleElement.textContent = found ? title : '???';
  const subtitleElement = document.createElement('span');
  subtitleElement.textContent = found ? subtitle : t('notFound');
  button.append(titleElement, subtitleElement);
  if (found) button.addEventListener('click', onOpen);
  else button.disabled = true;
  grid.appendChild(button);
  return button;
}
function renderAch() {
  const element = $('achGrid');
  element.innerHTML = '';
  let unlocked = 0;
  const list = [...ACHIEVEMENTS].sort(
    (first, second) => (store.ach[second.id] ? 1 : 0) - (store.ach[first.id] ? 1 : 0)
  );
  for (const achievement of list) {
    const got = !!store.ach[achievement.id];
    if (got) unlocked++;
    const card = document.createElement('div');
    card.className = got ? 'got' : 'locked';
    card.innerHTML = got
      ? `<b>${escapeHtml(tr(achievement.n))}</b>${escapeHtml(tr(achievement.d))}`
      : `<b>???</b>${escapeHtml(t('achSecret'))}`;
    element.appendChild(card);
  }
  const stats = store.stats;
  $('achProg').textContent = t(
    'achProg',
    unlocked,
    ACHIEVEMENTS.length,
    stats.blocks,
    stats.spiders,
    stats.wolves,
    stats.bombs
  );
}

/* =========================================================== shop */
const SHOP_ITEMS = [
  {
    id: 'heart',
    n: { en: 'Heart', fi: 'Sydän' },
    d: { en: '+1 life (max 8).', fi: '+1 elämä (enintään 8).' },
    p: 900,
    ic: 'heart',
    ok: () => player.hp < MAX_HEARTS,
    buy: () => healPlayer(1),
  },
  {
    id: 'fuel',
    n: { en: 'Jerrycan', fi: 'Bensakanisteri' },
    d: { en: 'Fills the drill tank.', fi: 'Täyttää poran tankin.' },
    p: 350,
    ic: 'fuel',
    ok: () => player.hasDrill && player.fuel < FULL_TANK,
    buy: () => {
      player.fuel = FULL_TANK;
      player.fuelWarn = false;
    },
  },
  {
    id: 'bombs',
    n: { en: 'Bomb bag', fi: 'Pommipussi' },
    d: { en: '3 bombs.', fi: '3 pommia.' },
    p: 500,
    ic: 'bomb',
    ok: () => true,
    buy: () => {
      player.bombs += 3;
    },
  },
  {
    id: 'ropes',
    n: { en: 'Coil of rope', fi: 'Köysikerä' },
    d: { en: '3 ropes.', fi: '3 köyttä.' },
    p: 350,
    ic: 'rope',
    ok: () => true,
    buy: () => {
      player.ropes += 3;
    },
  },
  {
    id: 'pick',
    n: { en: 'Diamond pickaxe', fi: 'Timanttihakku' },
    d: {
      en: 'Hits twice as hard and swings faster.',
      fi: 'Iskee kaksi kertaa kovempaa ja heiluu nopeammin.',
    },
    p: 1600,
    ic: 'pick2',
    once: true,
    ok: () => player.pick < 2,
    buy: () => {
      player.pick = 2;
    },
  },
  {
    id: 'bow',
    n: { en: 'Bow', fi: 'Jousipyssy' },
    d: { en: 'A quiet ranged weapon. Comes with 10 arrows.', fi: 'Hiljainen kaukoase. Mukana 10 nuolta.' },
    p: 900,
    ic: 'bow',
    once: true,
    ok: () => !player.weapons.includes('bow'),
    buy: () => {
      giveWeapon('bow');
      player.arrows += 10;
    },
  },
  {
    id: 'rod',
    n: { en: 'Fishing rod', fi: 'Onki' },
    d: {
      en: 'Fish in underground pools. Catches are sold on the spot.',
      fi: 'Kalasta maanalaisista altaista. Saaliin myyt saman tien.',
    },
    p: 600,
    ic: 'rod',
    once: true,
    ok: () => !player.rod,
    buy: () => {
      player.rod = true;
    },
  },
  {
    id: 'whip',
    n: { en: 'Whip', fi: 'Ruoska' },
    d: { en: 'A quick melee weapon that cuts through webs.', fi: 'Nopea lähiase, joka leikkaa seitit.' },
    p: 700,
    ic: 'whip',
    once: true,
    ok: () => !player.weapons.includes('whip'),
    buy: () => giveWeapon('whip'),
  },
  {
    id: 'xbow',
    n: { en: 'Crossbow', fi: 'Varsijousi' },
    d: {
      en: 'Slow to draw, but the bolt flies straight and drops a wolf. Comes with 6 arrows.',
      fi: 'Hidas virittää, mutta pultti lentää suoraan ja kaataa suden. Mukana 6 nuolta.',
    },
    p: 2400,
    ic: 'xbow',
    once: true,
    ok: () => !player.weapons.includes('xbow'),
    buy: () => {
      giveWeapon('xbow');
      player.arrows += 6;
    },
  },
  {
    id: 'arrows',
    n: { en: 'Bundle of arrows', fi: 'Nuolinippu' },
    d: { en: '+10 arrows for the bow and crossbow.', fi: '+10 nuolta jousipyssyyn ja varsijouseen.' },
    p: 300,
    ic: 'arrows',
    ok: () => true,
    buy: () => {
      player.arrows += 10;
    },
  },
  {
    id: 'lamp',
    n: { en: 'Bright headlamp', fi: 'Kirkas otsalamppu' },
    d: { en: 'Your light reaches much further.', fi: 'Valo kantaa selvästi kauemmas.' },
    p: 1200,
    ic: 'lamp',
    once: true,
    ok: () => player.lampR < 9,
    buy: () => {
      player.lampR = 9.6;
    },
  },
  {
    id: 'spring',
    n: { en: 'Spring boots', fi: 'Jousisaappaat' },
    d: { en: 'You jump higher.', fi: 'Hyppäät korkeammalle.' },
    p: 1800,
    ic: 'spring',
    once: true,
    ok: () => player.jumpV < 6,
    buy: () => {
      player.jumpV = 6.25;
    },
  },
  {
    id: 'soft',
    n: { en: 'Soft soles', fi: 'Pehmeät pohjat' },
    d: { en: 'Falling no longer hurts.', fi: 'Putoaminen ei enää satu.' },
    p: 1400,
    ic: 'soft',
    once: true,
    ok: () => !player.softBoots,
    buy: () => {
      player.softBoots = true;
    },
  },
  {
    id: 'mask',
    n: { en: 'Diving mask', fi: 'Sukellusmaski' },
    d: { en: 'Twice the air underwater.', fi: 'Kaksinkertainen happi veden alla.' },
    p: 900,
    ic: 'mask',
    once: true,
    ok: () => player.maxBreath < 200,
    buy: () => {
      player.maxBreath = 200;
      player.breath = 200;
    },
  },
  {
    id: 'fez',
    n: { en: 'Fez', fi: 'Fez' },
    d: {
      en: "A hat from Sabu's own collection. Only one in stock.",
      fi: 'Hattu Sabun omasta kokoelmasta. Vain yksi varastossa.',
    },
    p: 600,
    ic: 'fez',
    once: true,
    ok: () => !ownsWardrobeItem('h:fez'),
    buy: () => gainCosmetic('h:fez'),
  },
  {
    id: 'dye',
    n: { en: 'Dye pouch', fi: 'Väripussi' },
    d: { en: 'A new colour for your clothes.', fi: 'Uusi väri vaatteillesi.' },
    p: 450,
    ic: 'dye',
    ok: () => !!randomCosmetic('d'),
    buy: () => gainCosmetic(randomCosmetic('d')),
  },
  {
    id: 'blueprint',
    n: { en: 'Old blueprint', fi: 'Vanha piirustus' },
    d: {
      en: 'Teaches you a crafting recipe you do not know yet.',
      fi: 'Opettaa käsityöreseptin, jota et vielä osaa.',
    },
    p: 500,
    ic: 'blueprint',
    ok: () => lockedRecipes().length > 0,
    buy: () => learnRecipe(pickRandom(lockedRecipes()).id),
  },
  {
    id: 'compass',
    n: { en: "Sabu's compass", fi: 'Sabun kompassi' },
    d: { en: 'An arrow points toward the door of the layer.', fi: 'Nuoli osoittaa kerroksen oven suuntaan.' },
    p: 1000,
    ic: 'compass',
    once: true,
    ok: () => !player.compass,
    buy: () => {
      player.compass = true;
    },
  },
];
const TRADER_LINES = {
  hi: {
    en: [
      'Welcome, digger. Sabu has traded in these tunnels longer than anyone remembers.',
      'The sand remembers everything. So do I, especially debts.',
      'Ah, an archaeologist! The last one of you bought a rope. He never came back, but it was a good rope.',
      'Gold? Good. The pharaohs accepted gold, and so do I.',
      'Professor Varjo always said my prices were too steep. She was right.',
    ],
    fi: [
      'Tervetuloa, kaivaja. Sabu on käynyt kauppaa näissä käytävissä kauemmin kuin kukaan muistaa.',
      'Hiekka muistaa kaiken. Niin muistan minäkin, erityisesti velat.',
      'Ah, arkeologi! Viimeinen teistä osti köyden. Hän ei palannut, mutta köysi oli hyvä.',
      'Kultaa? Hyvä. Faaraot hyväksyivät kultaa, ja niin hyväksyn minäkin.',
      'Professori Varjo sanoi aina, että hinnat ovat liian kovat. Hän oli oikeassa.',
    ],
  },
  buy: {
    en: [
      'A wise choice.',
      'That will serve you well, at least until the next layer.',
      'A deal is a deal. Ra sees all.',
      'Thank you. Your gold is safe with me.',
    ],
    fi: [
      'Viisas valinta.',
      'Tuo palvelee sinua hyvin, ainakin seuraavaan kerrokseen asti.',
      'Kauppa on kauppa. Ra näkee kaiken.',
      'Kiitos. Kultasi on minulla turvassa.',
    ],
  },
  no: {
    en: [
      'Your pockets are lighter than your judgement.',
      'Come back when you have dug a little more.',
      'Sabu does not give credit. Not for three thousand years.',
    ],
    fi: [
      'Taskusi ovat kevyemmät kuin harkintasi.',
      'Tule takaisin, kun olet kaivanut enemmän.',
      'Sabu ei anna velaksi. Ei ole antanut kolmeen tuhanteen vuoteen.',
    ],
  },
};
function makeStock() {
  const base = [
    'heart',
    'bombs',
    'ropes',
    ...(player.hasDrill ? ['fuel'] : []),
    player.weapons.length ? 'arrows' : 'bow',
  ];
  if (!player.rod) base.push('rod');
  const extras = SHOP_ITEMS.filter(
    item => (item.once || item.id === 'dye' || item.id === 'blueprint') && !base.includes(item.id)
  )
    .map(i => i.id)
    .sort(() => Math.random() - 0.5)
    .slice(0, 5);
  return { ids: [...base, ...extras], sold: {} };
}
const shopTalk = () => (curShop === junk ? REIJO : curShop && curShop.kind === 'bake' ? BAKER : TRADER_LINES);
function openShop(which) {
  const chosenShop = which || shop;
  if (!chosenShop || state !== 'play') return;
  curShop = chosenShop;
  if (!chosenShop.stock)
    chosenShop.stock =
      chosenShop === junk
        ? { ids: JUNK_ITEMS.map(item => item.id), sold: {} }
        : chosenShop.kind === 'bake'
          ? { ids: BAKE_ITEMS.map(item => item.id), sold: {} }
          : makeStock();
  state = 'shop';
  releaseAll();
  shopSay(pickRandom(tr(shopTalk().hi)));
  if (chosenShop === junk) drawReijoPortrait($('sabu'));
  else if (chosenShop.kind === 'bake') drawBakerPortrait($('sabu'));
  else drawSabu($('sabu'));
  document.querySelector('#shop h2').textContent =
    chosenShop === junk ? t('junkTitle') : chosenShop.kind === 'bake' ? t('bakeTitle') : t('shopTitle');
  $('shop').classList.toggle('junkShop', chosenShop === junk);
  $('shop').classList.toggle('bakeShop', chosenShop.kind === 'bake');
  renderShop();
  $('shop').hidden = false;
  setTimeout(() => $('shopClose').focus(), 30);
}
function closeShop() {
  $('shop').hidden = true;
  if (state === 'shop') state = 'play';
  releaseAll();
  renderHotbar();
}
$('shopClose').addEventListener('click', closeShop);
function renderShop() {
  const element = $('shopGrid');
  element.innerHTML = '';
  $('shopMoney').textContent = t('wallet', formatMoney(player.money));
  const priceOf = item => Math.round((item.p * (1 + (level - 2) * 0.06)) / 10) * 10;
  const LIST = curShop === junk ? JUNK_ITEMS : curShop.kind === 'bake' ? BAKE_ITEMS : SHOP_ITEMS;
  for (const id of curShop.stock.ids) {
    const item = LIST.find(x => x.id === id);
    if (!item) continue;
    const sold = curShop.stock.sold[id] || (item.once && !item.ok());
    const card = document.createElement('div');
    card.className = 'sitem' + (sold ? ' sold' : '');
    card.innerHTML = `<img alt="" src="${ICON[item.ic]}"><div><b>${escapeHtml(tr(item.n))}</b><span>${escapeHtml(tr(item.d))}</span></div>`;
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = sold ? t('sold') : formatMoney(priceOf(item));
    button.disabled = sold || !item.ok();
    button.addEventListener('click', () => {
      const price = priceOf(item);
      if (player.money < price) {
        sfx.nope();
        shopSay(pickRandom(tr(shopTalk().no)));
        return;
      }
      player.money -= price;
      item.buy();
      if (item.once) curShop.stock.sold[id] = true;
      store.stats.buys++;
      save();
      sfx.buy();
      shopSay(pickRandom(tr(shopTalk().buy)));
      checkAch();
      renderShop();
      renderHotbar();
    });
    card.appendChild(button);
    element.appendChild(card);
  }
}
