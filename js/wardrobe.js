/*
  Arkeol v0.3.5 · Copyright (C) 2026 JP Hakoluoto
  SPDX-License-Identifier: GPL-3.0-or-later (with the additional attribution term in NOTICE)
  wardrobe.js – clothes, dyes and the wardrobe screen
*/
const DYES = [
  { id: 'khaki', c: '#a89464', n: { en: 'Khaki', fi: 'Khaki' }, start: 1 },
  { id: 'brown', c: '#6b5636', n: { en: 'Brown', fi: 'Ruskea' }, start: 1 },
  { id: 'tan', c: '#c49a52', n: { en: 'Tan', fi: 'Kameli' }, start: 1 },
  { id: 'red', c: '#b84a32', n: { en: 'Brick red', fi: 'Tiilenpunainen' }, start: 1 },
  { id: 'olive', c: '#6e7440', n: { en: 'Olive', fi: 'Oliivi' } },
  { id: 'cream', c: '#e6dcc4', n: { en: 'Cream', fi: 'Kerma' } },
  { id: 'charcoal', c: '#3a3640', n: { en: 'Charcoal', fi: 'Hiili' } },
  { id: 'navy', c: '#2f4470', n: { en: 'Navy', fi: 'Laivastonsininen' } },
  { id: 'sky', c: '#6aa4c8', n: { en: 'Sky blue', fi: 'Taivaansininen' } },
  { id: 'teal', c: '#2f7a78', n: { en: 'Teal', fi: 'Sinivihreä' } },
  { id: 'forest', c: '#3c6a34', n: { en: 'Forest green', fi: 'Metsänvihreä' } },
  { id: 'mustard', c: '#c99a2a', n: { en: 'Mustard', fi: 'Sinappi' } },
  { id: 'rust', c: '#a4502c', n: { en: 'Rust', fi: 'Ruoste' } },
  { id: 'crimson', c: '#9a1e2a', n: { en: 'Crimson', fi: 'Karmiini' } },
  { id: 'plum', c: '#6a3a6e', n: { en: 'Plum', fi: 'Luumu' } },
  { id: 'rose', c: '#c8728a', n: { en: 'Rose', fi: 'Ruusu' } },
];
const HATS = [
  { id: 'pith', n: { en: 'Pith helmet', fi: 'Tropiikkikypärä' }, start: 1 },
  { id: 'none', n: { en: 'No hat', fi: 'Ei hattua' }, start: 1 },
  { id: 'fedora', n: { en: 'Fedora', fi: 'Fedora' } },
  { id: 'cap', n: { en: 'Cap', fi: 'Lippis' } },
  { id: 'hardhat', n: { en: 'Hard hat', fi: 'Kypärä' } },
  { id: 'beanie', n: { en: 'Beanie', fi: 'Pipo' } },
  { id: 'cowboy', n: { en: 'Wide-brim hat', fi: 'Leveälierinen hattu' } },
  { id: 'straw', n: { en: 'Straw hat', fi: 'Olkihattu' } },
  { id: 'fez', n: { en: 'Fez', fi: 'Fez' }, shop: 1 },
];
const TOPS = [
  { id: 'shirt', n: { en: 'Field shirt', fi: 'Kenttäpaita' }, start: 1 },
  { id: 'vest', n: { en: 'Vest', fi: 'Liivi' } },
  { id: 'coat', n: { en: 'Long coat', fi: 'Pitkä takki' } },
  { id: 'sweater', n: { en: 'Knitted sweater', fi: 'Neulepaita' } },
];
const NECKS = [
  { id: 'bandana', n: { en: 'Bandana', fi: 'Huivi' }, start: 1 },
  { id: 'none', n: { en: 'Nothing', fi: 'Ei mitään' }, start: 1 },
  { id: 'scarf', n: { en: 'Long scarf', fi: 'Pitkä kaulaliina' } },
  { id: 'tie', n: { en: 'Necktie', fi: 'Solmio' } },
];
const WCATS = { d: DYES, h: HATS, t: TOPS, n: NECKS };
const WARDROBE_ITEM_KEYS = [
  ...DYES.map(dye => 'd:' + dye.id),
  ...HATS.map(hat => 'h:' + hat.id),
  ...TOPS.map(top => 't:' + top.id),
  ...NECKS.map(neck => 'n:' + neck.id),
];
const HAIRS = [
  { id: 'brown', c: '#4a3020' },
  { id: 'dark', c: '#1e1612' },
  { id: 'blond', c: '#c8a050' },
  { id: 'red', c: '#8a3a1a' },
  { id: 'grey', c: '#9a948a' },
];
const hairColor = id => (HAIRS.find(hair => hair.id === id) || HAIRS[0]).c;
const DEFAULT_LOOK = {
  body: 'm',
  skin: '#e2b48a',
  hair: 'brown',
  hat: 'pith',
  hatC: 'tan',
  top: 'shirt',
  topC: 'khaki',
  pants: 'brown',
  neck: 'bandana',
  neckC: 'red',
};
store.wardrobe = store.wardrobe || { own: {}, look: {} };
(function () {
  const saved = readSavedStore();
  if (saved && saved.wardrobe) store.wardrobe = saved.wardrobe;
  const wardrobe = store.wardrobe;
  wardrobe.own = wardrobe.own || {};
  wardrobe.look = Object.assign({}, DEFAULT_LOOK, wardrobe.look || {});
  for (const category in WCATS)
    for (const item of WCATS[category]) if (item.start) wardrobe.own[category + ':' + item.id] = 1;
})();
const ownsWardrobeItem = key => !!store.wardrobe.own[key];
const wItem = key => {
  const [category, id] = key.split(':');
  return WCATS[category].find(x => x.id === id);
};
const dyeColor = id => (DYES.find(dye => dye.id === id) || DYES[0]).c;
function shade(hex, amount) {
  const rgb = parseInt(hex.slice(1), 16);
  let red = rgb >> 16,
    green = (rgb >> 8) & 255,
    blue = rgb & 255;
  if (amount > 0) {
    red += (255 - red) * amount;
    green += (255 - green) * amount;
    blue += (255 - blue) * amount;
  } else {
    red *= 1 + amount;
    green *= 1 + amount;
    blue *= 1 + amount;
  }
  return '#' + [red, green, blue].map(channel => Math.round(channel).toString(16).padStart(2, '0')).join('');
}
/* resolved colours for the current look */
const SKINS = [
  '#f6dccb',
  '#efc8a4',
  '#e2b48a',
  '#d8a47a',
  '#c98f68',
  '#a86c48',
  '#8a5a3a',
  '#6a4028',
  '#4a2c1c',
];
Object.assign(STR.en, { wSkin: 'Skin', wSkinPick: 'Any colour' });
Object.assign(STR.fi, { wSkin: 'Iho', wSkinPick: 'Mikä tahansa väri' });
function currentLook() {
  const look = store.wardrobe.look;
  return {
    sk: /^#[0-9a-f]{6}$/i.test(look.skin || '') ? look.skin : '#e2b48a',
    body: look.body || 'm',
    hc2: hairColor(look.hair),
    hat: look.hat,
    hc: dyeColor(look.hatC),
    top: look.top,
    tc: dyeColor(look.topC),
    pc: dyeColor(look.pants),
    neck: look.neck,
    nc: dyeColor(look.neckC),
  };
}
/* pick something not yet found; dyes are the most common find */
function randomCosmetic(only) {
  const pool = WARDROBE_ITEM_KEYS.filter(
    itemKey => !ownsWardrobeItem(itemKey) && !wItem(itemKey).shop && (!only || only.includes(itemKey[0]))
  );
  if (!pool.length) return null;
  const weights = pool.map(itemKey => (itemKey[0] === 'd' ? 3 : 1)),
    sum = weights.reduce((total, weight) => total + weight, 0);
  let roll = Math.random() * sum;
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return pool[i];
  }
  return pool[0];
}
function gainCosmetic(key, x, y) {
  if (!key || ownsWardrobeItem(key)) return false;
  store.wardrobe.own[key] = 1;
  save();
  const item = wItem(key),
    name = tr(item.n) + (key[0] === 'd' ? ' ' + t('wDyeSuffix') : '');
  sfx.relic();
  if (x !== undefined) floatText(x, y, name, key[0] === 'd' ? dyeColor(item.id) : '#ffe7a8');
  const element = document.createElement('div');
  element.className = 'achT clothesT';
  element.innerHTML = `<small>${escapeHtml(t('newClothes'))}</small><b>${escapeHtml(name)}</b>${escapeHtml(t('wHint'))}`;
  $('achs').appendChild(element);
  setTimeout(() => element.remove(), 4200);
  return true;
}

/* ------------------------------------------------ drawing the outfit (origin at the feet, facing right) */
function drawHairWithoutHat(outfit) {
  const hair = outfit.hc2;
  fillRect(-4, -16, 8, 2, hair);
  fillRect(-4, -14, 2, 2, hair);
  fillRect(-3, -17, 5, 1, shade(hair, 0.15));
  if (outfit.body === 'f') {
    fillRect(-5, -16, 2, 5, hair);
    fillRect(2, -16, 2, 1, hair);
  }
}
function drawFedora(outfit, color, dark, light) {
  fillRect(-6, -16, 12, 1, dark);
  fillRect(-4, -19, 8, 3, color);
  fillRect(-4, -19, 8, 1, light);
  fillRect(-1, -19, 2, 1, dark);
  fillRect(-4, -17, 8, 1, '#2a1e16');
}
function drawCap(outfit, color, dark, light) {
  fillRect(-4, -18, 8, 3, color);
  fillRect(-3, -19, 6, 1, color);
  fillRect(-3, -19, 6, 1, light);
  fillRect(3, -16, 4, 1, dark);
  fillRect(-1, -20, 2, 1, light);
}
function drawHardHat(outfit, color, dark, light) {
  fillRect(-5, -16, 10, 1, dark);
  fillRect(-4, -19, 8, 3, color);
  fillRect(-3, -20, 6, 1, color);
  fillRect(-1, -20, 2, 4, light);
  fillRect(3, -18, 2, 2, '#fff6c0');
}
function drawBeanie(outfit, color, dark, light) {
  fillRect(-4, -19, 8, 4, color);
  fillRect(-3, -20, 6, 1, color);
  fillRect(-4, -16, 8, 1, dark);
  fillRect(-4, -18, 8, 1, light);
  fillRect(-1, -22, 2, 2, light);
}
function drawCowboyHat(outfit, color, dark, light) {
  fillRect(-7, -16, 14, 1, dark);
  fillRect(-7, -17, 1, 1, dark);
  fillRect(6, -17, 1, 1, dark);
  fillRect(-3, -20, 6, 4, color);
  fillRect(-3, -20, 6, 1, light);
  fillRect(-1, -20, 2, 1, dark);
  fillRect(-3, -17, 6, 1, '#2a1e16');
}
function drawStrawHat(outfit, color) {
  fillRect(-7, -16, 14, 1, '#d8bc6a');
  fillRect(-6, -16, 1, 1, '#b89a4a');
  fillRect(4, -16, 1, 1, '#b89a4a');
  fillRect(-3, -19, 6, 3, '#e0c47a');
  fillRect(-3, -19, 6, 1, '#f0dc9a');
  fillRect(-3, -17, 6, 1, color);
}
function drawFez(outfit, color, dark, light) {
  fillRect(-3, -20, 6, 5, color);
  fillRect(-2, -21, 4, 1, color);
  fillRect(-3, -20, 1, 5, dark);
  fillRect(2, -20, 1, 5, light);
  const sway = Math.round(Math.sin(frame * 0.12) * 0.6);
  fillRect(-4 + sway, -20, 1, 4, '#1a1410');
  fillRect(-4 + sway, -17, 1, 1, '#d6b04a');
}
function drawPithHelmet(outfit, color, dark, light) {
  fillRect(-6, -16, 12, 1, shade(color, -0.15));
  fillRect(-4, -18, 8, 2, color);
  fillRect(-3, -19, 6, 1, color);
  fillRect(-4, -18, 8, 1, light);
  fillRect(-4, -16, 8, 1, '#5a3a22');
  fillRect(3, -18, 2, 2, '#fff6c0');
}
// How to draw each hat: id → function (outfit, color, dark, light), with the hat colour and its
// darker and lighter shade. Origin at the feet, facing right.
const HAT_DRAWERS = {
  none: drawHairWithoutHat,
  fedora: drawFedora,
  cap: drawCap,
  hardhat: drawHardHat,
  beanie: drawBeanie,
  cowboy: drawCowboyHat,
  straw: drawStrawHat,
  fez: drawFez,
  pith: drawPithHelmet,
};
// An unknown hat id falls back to the pith helmet, the hat every expedition starts with.
function drawHat(outfit) {
  const color = outfit.hc;
  const drawStyle = HAT_DRAWERS[outfit.hat] || drawPithHelmet;
  drawStyle(outfit, color, shade(color, -0.25), shade(color, 0.22));
}
function drawHairBack(outfit) {
  const hair = outfit.hc2;
  if (outfit.body === 'f') {
    const sway = Math.round(Math.sin(frame * 0.12) * 0.6);
    fillRect(-6, -15, 2, 3, hair);
    fillRect(-7 + sway, -12, 2, 4, hair);
    fillRect(-7 + sway, -9, 2, 1, shade(hair, -0.2));
    fillRect(-6, -13, 1, 1, '#b84a32');
  } else fillRect(-5, -15, 1, 3, hair);
}
function drawTop(outfit, moving) {
  const color = outfit.tc,
    dark = shade(color, -0.2),
    light = shade(color, 0.2);
  switch (outfit.top) {
    case 'vest':
      fillRect(-5, -11, 10, 6, '#e6dcc4');
      fillRect(-5, -11, 10, 1, '#f4ecda');
      fillRect(-5, -11, 4, 6, color);
      fillRect(1, -11, 4, 6, color);
      fillRect(-5, -11, 4, 1, light);
      fillRect(1, -11, 4, 1, light);
      fillRect(-1, -9, 1, 1, dark);
      fillRect(-1, -7, 1, 1, dark);
      fillRect(-5, -6, 10, 1, '#5a3a22');
      fillRect(-1, -6, 2, 1, '#c9a043');
      break;
    case 'coat': {
      fillRect(-5, -11, 10, 6, color);
      fillRect(-5, -11, 10, 1, light);
      fillRect(0, -11, 1, 6, dark);
      fillRect(-5, -11, 2, 2, dark);
      fillRect(3, -11, 2, 2, dark);
      const flap = moving ? Math.round(Math.sin(frame * 0.3)) : 0;
      fillRect(-6 - flap, -6, 4, 4, color);
      fillRect(-6 - flap, -3, 4, 1, dark);
      fillRect(2, -6, 3, 3, color);
      fillRect(2, -4, 3, 1, dark);
      break;
    }
    case 'sweater':
      fillRect(-5, -11, 10, 6, color);
      fillRect(-5, -11, 10, 1, light);
      for (let i = 0; i < 5; i++) fillRect(-5 + i * 2, -9, 1, 1, light);
      for (let i = 0; i < 5; i++) fillRect(-4 + i * 2, -8, 1, 1, dark);
      fillRect(-5, -6, 10, 1, dark);
      break;
    default:
      fillRect(-5, -11, 10, 6, color);
      fillRect(-5, -11, 10, 1, light);
      fillRect(-5, -6, 10, 1, '#5a3a22');
      fillRect(-1, -6, 2, 1, '#c9a043');
      fillRect(-2, -11, 1, 5, dark);
  }
}
function sleeveC(outfit) {
  return outfit.top === 'vest' ? '#e6dcc4' : outfit.tc;
}
function drawNeck(outfit, moving) {
  const color = outfit.nc,
    dark = shade(color, -0.25);
  switch (outfit.neck) {
    case 'bandana':
      fillRect(-3, -11, 6, 1, color);
      fillRect(-4, -11, 2, 2, color);
      fillRect(-5, -10, 1, 1, dark);
      break;
    case 'scarf': {
      fillRect(-4, -12, 8, 2, color);
      fillRect(-4, -12, 8, 1, shade(color, 0.2));
      const flap = moving ? Math.round(Math.sin(frame * 0.35) * 1.5) : 0;
      fillRect(-6, -11, 2, 3, color);
      fillRect(-7, -9 + flap, 2, 2, color);
      fillRect(-7, -8 + flap, 2, 1, dark);
      break;
    }
    case 'tie':
      fillRect(1, -11, 2, 1, color);
      fillRect(1, -10, 2, 3, color);
      fillRect(2, -8, 1, 1, dark);
      break;
  }
}

/* ------------------------------------------------ wardrobe screen */
function wardrobePreview() {
  const canvas = $('wPrev');
  if (!canvas) return;
  const context = canvas.getContext('2d');
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.imageSmoothingEnabled = false;
  context.setTransform(4, 0, 0, 4, 0, 0);
  context.fillStyle = 'rgba(0,0,0,.25)';
  context.beginPath();
  context.ellipse(16, 28, 9, 1.6, 0, 0, 7);
  context.fill();
  const fake = {
    x: 10,
    y: 6,
    w: 12,
    h: 22,
    face: 1,
    dead: false,
    inv: 0,
    onGround: true,
    vx: 0,
    anim: 0,
    climb: 0,
    jumpV: 5,
    softBoots: player ? player.softBoots : false,
    swing: 0,
    aimAng: -0.2,
    drilling: false,
    whip: 0,
    slot: 0,
    pick: player ? player.pick : 1,
    breath: 1,
    maxBreath: 1,
  };
  const old = ctx;
  ctx = context;
  try {
    drawPlayer(fake);
  } finally {
    ctx = old;
  }
}
// A dye the player has not found yet shows as a dark, unnamed sample.
const LOCKED_DYE_COLOR = '#2a2630';
// One labelled row of the wardrobe; returns the element its options go in.
function addWardrobeRow(box, labelKey) {
  const row = document.createElement('div');
  row.className = 'wRow';
  const label = document.createElement('span');
  label.className = 'wLbl';
  label.textContent = t(labelKey);
  row.append(label);
  const options = document.createElement('div');
  options.className = 'wOpts';
  row.append(options);
  box.append(row);
  return options;
}
// A wardrobe choice: picking it stores the look and redraws the wardrobe.
function addWardrobeButton(options, className, pressed, pick) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.setAttribute('aria-pressed', String(pressed));
  button.addEventListener('click', () => {
    pick();
    save();
    renderWardrobe();
  });
  options.append(button);
  return button;
}
// A round colour sample used for skins, hair and dyes.
function addColorSwatch(options, color, label, pressed, pick) {
  const button = addWardrobeButton(options, 'sw', pressed, pick);
  button.style.setProperty('--c', color);
  button.setAttribute('aria-label', label);
  return button;
}
function renderBodyRow(box, look) {
  const options = addWardrobeRow(box, 'wBody');
  for (const [id, labelKey] of [
    ['m', 'bodyM'],
    ['f', 'bodyF'],
  ]) {
    const button = addWardrobeButton(
      options,
      'wOpt',
      (look.body || DEFAULT_LOOK.body) === id,
      () => (look.body = id)
    );
    button.textContent = t(labelKey);
  }
}
function renderSkinRow(box, look) {
  const options = addWardrobeRow(box, 'wSkin');
  const currentSkin = look.skin || DEFAULT_LOOK.skin;
  for (const skin of SKINS)
    addColorSwatch(options, skin, skin, currentSkin.toLowerCase() === skin, () => (look.skin = skin));
  // any colour: the preview follows the picker live, the swatches update once it closes
  const picker = document.createElement('label');
  picker.className = 'wPick';
  picker.title = t('wSkinPick');
  const input = document.createElement('input');
  input.type = 'color';
  input.value = currentSkin;
  input.setAttribute('aria-label', t('wSkinPick'));
  input.addEventListener('input', () => {
    look.skin = input.value;
    save();
    wardrobePreview();
  });
  input.addEventListener('change', () => renderWardrobe());
  picker.append(input, document.createTextNode(t('wSkinPick')));
  options.append(picker);
}
function renderHairRow(box, look) {
  const options = addWardrobeRow(box, 'wHairC');
  const currentHair = look.hair || DEFAULT_LOOK.hair;
  for (const hair of HAIRS)
    addColorSwatch(options, hair.c, hair.id, currentHair === hair.id, () => (look.hair = hair.id));
}
// A row of collectable items (category key `category`); locked ones show as unknown.
function renderItemRow(box, look, labelKey, category, items, field) {
  const options = addWardrobeRow(box, labelKey);
  for (const item of items) {
    const owned = ownsWardrobeItem(category + ':' + item.id);
    const title = owned ? tr(item.n) : t('wLocked');
    const pick = () => {
      look[field] = item.id;
      sfx.ui && sfx.ui();
    };
    const pressed = look[field] === item.id;
    let button;
    if (category === 'd') {
      button = addColorSwatch(options, owned ? item.c : LOCKED_DYE_COLOR, title, pressed, pick);
      if (!owned) button.textContent = '?';
    } else {
      button = addWardrobeButton(options, 'wOpt', pressed, pick);
      button.textContent = owned ? tr(item.n) : '???';
    }
    button.title = title;
    button.disabled = !owned;
  }
}
function renderWardrobe() {
  const look = store.wardrobe.look,
    box = $('wRows');
  box.innerHTML = '';
  const ownedCount = WARDROBE_ITEM_KEYS.filter(ownsWardrobeItem).length;
  $('wProg').textContent = t('wProg', ownedCount, WARDROBE_ITEM_KEYS.length);
  renderBodyRow(box, look);
  renderSkinRow(box, look);
  renderHairRow(box, look);
  renderItemRow(box, look, 'wHat', 'h', HATS, 'hat');
  if (look.hat !== 'none') renderItemRow(box, look, 'wHatC', 'd', DYES, 'hatC');
  renderItemRow(box, look, 'wTop', 't', TOPS, 'top');
  renderItemRow(box, look, 'wTopC', 'd', DYES, 'topC');
  renderItemRow(box, look, 'wPants', 'd', DYES, 'pants');
  renderItemRow(box, look, 'wNeck', 'n', NECKS, 'neck');
  if (look.neck !== 'none') renderItemRow(box, look, 'wNeckC', 'd', DYES, 'neckC');
  wardrobePreview();
}
