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
  const w = store.wardrobe;
  w.own = w.own || {};
  w.look = Object.assign({}, DEFAULT_LOOK, w.look || {});
  for (const k in WCATS) for (const it of WCATS[k]) if (it.start) w.own[k + ':' + it.id] = 1;
})();
const ownsWardrobeItem = key => !!store.wardrobe.own[key];
const wItem = key => {
  const [k, id] = key.split(':');
  return WCATS[k].find(x => x.id === id);
};
const dyeColor = id => (DYES.find(dye => dye.id === id) || DYES[0]).c;
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  let r = n >> 16,
    g = (n >> 8) & 255,
    b = n & 255;
  if (f > 0) {
    r += (255 - r) * f;
    g += (255 - g) * f;
    b += (255 - b) * f;
  } else {
    r *= 1 + f;
    g *= 1 + f;
    b *= 1 + f;
  }
  return '#' + [r, g, b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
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
  const L = store.wardrobe.look;
  return {
    sk: /^#[0-9a-f]{6}$/i.test(L.skin || '') ? L.skin : '#e2b48a',
    body: L.body || 'm',
    hc2: hairColor(L.hair),
    hat: L.hat,
    hc: dyeColor(L.hatC),
    top: L.top,
    tc: dyeColor(L.topC),
    pc: dyeColor(L.pants),
    neck: L.neck,
    nc: dyeColor(L.neckC),
  };
}
/* pick something not yet found; dyes are the most common find */
function randomCosmetic(only) {
  const pool = WARDROBE_ITEM_KEYS.filter(
    k => !ownsWardrobeItem(k) && !wItem(k).shop && (!only || only.includes(k[0]))
  );
  if (!pool.length) return null;
  const w = pool.map(k => (k[0] === 'd' ? 3 : 1)),
    sum = w.reduce((a, b) => a + b, 0);
  let r = Math.random() * sum;
  for (let i = 0; i < pool.length; i++) {
    r -= w[i];
    if (r <= 0) return pool[i];
  }
  return pool[0];
}
function gainCosmetic(key, x, y) {
  if (!key || ownsWardrobeItem(key)) return false;
  store.wardrobe.own[key] = 1;
  save();
  const it = wItem(key),
    name = tr(it.n) + (key[0] === 'd' ? ' ' + t('wDyeSuffix') : '');
  sfx.relic();
  if (x !== undefined) floatText(x, y, name, key[0] === 'd' ? dyeColor(it.id) : '#ffe7a8');
  const element = document.createElement('div');
  element.className = 'achT clothesT';
  element.innerHTML = `<small>${escapeHtml(t('newClothes'))}</small><b>${escapeHtml(name)}</b>${escapeHtml(t('wHint'))}`;
  $('achs').appendChild(element);
  setTimeout(() => element.remove(), 4200);
  return true;
}

/* ------------------------------------------------ drawing the outfit (origin at the feet, facing right) */
function drawHat(o) {
  const c = o.hc,
    d = shade(c, -0.25),
    l = shade(c, 0.22);
  switch (o.hat) {
    case 'none': {
      const h = o.hc2;
      fillRect(-4, -16, 8, 2, h);
      fillRect(-4, -14, 2, 2, h);
      fillRect(-3, -17, 5, 1, shade(h, 0.15));
      if (o.body === 'f') {
        fillRect(-5, -16, 2, 5, h);
        fillRect(2, -16, 2, 1, h);
      }
      break;
    }
    case 'fedora':
      fillRect(-6, -16, 12, 1, d);
      fillRect(-4, -19, 8, 3, c);
      fillRect(-4, -19, 8, 1, l);
      fillRect(-1, -19, 2, 1, d);
      fillRect(-4, -17, 8, 1, '#2a1e16');
      break;
    case 'cap':
      fillRect(-4, -18, 8, 3, c);
      fillRect(-3, -19, 6, 1, c);
      fillRect(-3, -19, 6, 1, l);
      fillRect(3, -16, 4, 1, d);
      fillRect(-1, -20, 2, 1, l);
      break;
    case 'hardhat':
      fillRect(-5, -16, 10, 1, d);
      fillRect(-4, -19, 8, 3, c);
      fillRect(-3, -20, 6, 1, c);
      fillRect(-1, -20, 2, 4, l);
      fillRect(3, -18, 2, 2, '#fff6c0');
      break;
    case 'beanie':
      fillRect(-4, -19, 8, 4, c);
      fillRect(-3, -20, 6, 1, c);
      fillRect(-4, -16, 8, 1, d);
      fillRect(-4, -18, 8, 1, l);
      fillRect(-1, -22, 2, 2, l);
      break;
    case 'cowboy':
      fillRect(-7, -16, 14, 1, d);
      fillRect(-7, -17, 1, 1, d);
      fillRect(6, -17, 1, 1, d);
      fillRect(-3, -20, 6, 4, c);
      fillRect(-3, -20, 6, 1, l);
      fillRect(-1, -20, 2, 1, d);
      fillRect(-3, -17, 6, 1, '#2a1e16');
      break;
    case 'straw':
      fillRect(-7, -16, 14, 1, '#d8bc6a');
      fillRect(-6, -16, 1, 1, '#b89a4a');
      fillRect(4, -16, 1, 1, '#b89a4a');
      fillRect(-3, -19, 6, 3, '#e0c47a');
      fillRect(-3, -19, 6, 1, '#f0dc9a');
      fillRect(-3, -17, 6, 1, c);
      break;
    case 'fez': {
      fillRect(-3, -20, 6, 5, c);
      fillRect(-2, -21, 4, 1, c);
      fillRect(-3, -20, 1, 5, d);
      fillRect(2, -20, 1, 5, l);
      const sw = Math.round(Math.sin(frame * 0.12) * 0.6);
      fillRect(-4 + sw, -20, 1, 4, '#1a1410');
      fillRect(-4 + sw, -17, 1, 1, '#d6b04a');
      break;
    }
    default:
      fillRect(-6, -16, 12, 1, shade(c, -0.15));
      fillRect(-4, -18, 8, 2, c);
      fillRect(-3, -19, 6, 1, c);
      fillRect(-4, -18, 8, 1, l);
      fillRect(-4, -16, 8, 1, '#5a3a22');
      fillRect(3, -18, 2, 2, '#fff6c0');
  }
}
function drawHairBack(o) {
  const h = o.hc2;
  if (o.body === 'f') {
    const sw = Math.round(Math.sin(frame * 0.12) * 0.6);
    fillRect(-6, -15, 2, 3, h);
    fillRect(-7 + sw, -12, 2, 4, h);
    fillRect(-7 + sw, -9, 2, 1, shade(h, -0.2));
    fillRect(-6, -13, 1, 1, '#b84a32');
  } else fillRect(-5, -15, 1, 3, h);
}
function drawTop(o, moving) {
  const c = o.tc,
    d = shade(c, -0.2),
    l = shade(c, 0.2);
  switch (o.top) {
    case 'vest':
      fillRect(-5, -11, 10, 6, '#e6dcc4');
      fillRect(-5, -11, 10, 1, '#f4ecda');
      fillRect(-5, -11, 4, 6, c);
      fillRect(1, -11, 4, 6, c);
      fillRect(-5, -11, 4, 1, l);
      fillRect(1, -11, 4, 1, l);
      fillRect(-1, -9, 1, 1, d);
      fillRect(-1, -7, 1, 1, d);
      fillRect(-5, -6, 10, 1, '#5a3a22');
      fillRect(-1, -6, 2, 1, '#c9a043');
      break;
    case 'coat': {
      fillRect(-5, -11, 10, 6, c);
      fillRect(-5, -11, 10, 1, l);
      fillRect(0, -11, 1, 6, d);
      fillRect(-5, -11, 2, 2, d);
      fillRect(3, -11, 2, 2, d);
      const fl = moving ? Math.round(Math.sin(frame * 0.3)) : 0;
      fillRect(-6 - fl, -6, 4, 4, c);
      fillRect(-6 - fl, -3, 4, 1, d);
      fillRect(2, -6, 3, 3, c);
      fillRect(2, -4, 3, 1, d);
      break;
    }
    case 'sweater':
      fillRect(-5, -11, 10, 6, c);
      fillRect(-5, -11, 10, 1, l);
      for (let i = 0; i < 5; i++) fillRect(-5 + i * 2, -9, 1, 1, l);
      for (let i = 0; i < 5; i++) fillRect(-4 + i * 2, -8, 1, 1, d);
      fillRect(-5, -6, 10, 1, d);
      break;
    default:
      fillRect(-5, -11, 10, 6, c);
      fillRect(-5, -11, 10, 1, l);
      fillRect(-5, -6, 10, 1, '#5a3a22');
      fillRect(-1, -6, 2, 1, '#c9a043');
      fillRect(-2, -11, 1, 5, d);
  }
}
function sleeveC(o) {
  return o.top === 'vest' ? '#e6dcc4' : o.tc;
}
function drawNeck(o, moving) {
  const c = o.nc,
    d = shade(c, -0.25);
  switch (o.neck) {
    case 'bandana':
      fillRect(-3, -11, 6, 1, c);
      fillRect(-4, -11, 2, 2, c);
      fillRect(-5, -10, 1, 1, d);
      break;
    case 'scarf': {
      fillRect(-4, -12, 8, 2, c);
      fillRect(-4, -12, 8, 1, shade(c, 0.2));
      const fl = moving ? Math.round(Math.sin(frame * 0.35) * 1.5) : 0;
      fillRect(-6, -11, 2, 3, c);
      fillRect(-7, -9 + fl, 2, 2, c);
      fillRect(-7, -8 + fl, 2, 1, d);
      break;
    }
    case 'tie':
      fillRect(1, -11, 2, 1, c);
      fillRect(1, -10, 2, 3, c);
      fillRect(2, -8, 1, 1, d);
      break;
  }
}

/* ------------------------------------------------ wardrobe screen */
function wardrobePreview() {
  const cvs = $('wPrev');
  if (!cvs) return;
  const context = cvs.getContext('2d');
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, cvs.width, cvs.height);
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
function renderWardrobe() {
  const L = store.wardrobe.look,
    box = $('wRows');
  box.innerHTML = '';
  const own = WARDROBE_ITEM_KEYS.filter(ownsWardrobeItem).length;
  $('wProg').textContent = t('wProg', own, WARDROBE_ITEM_KEYS.length);
  const row = (label, cat, list, field) => {
    const element = document.createElement('div');
    element.className = 'wRow';
    const h = document.createElement('span');
    h.className = 'wLbl';
    h.textContent = t(label);
    element.append(h);
    const opts = document.createElement('div');
    opts.className = 'wOpts';
    for (const it of list) {
      const key = cat + ':' + it.id,
        have = ownsWardrobeItem(key),
        button = document.createElement('button');
      button.type = 'button';
      if (cat === 'd') {
        button.className = 'sw';
        button.style.setProperty('--c', have ? it.c : '#2a2630');
        button.title = have ? tr(it.n) : t('wLocked');
        button.setAttribute('aria-label', have ? tr(it.n) : t('wLocked'));
        if (!have) button.textContent = '?';
      } else {
        button.className = 'wOpt';
        button.textContent = have ? tr(it.n) : '???';
        button.title = have ? tr(it.n) : t('wLocked');
      }
      button.disabled = !have;
      button.setAttribute('aria-pressed', String(L[field] === it.id));
      button.addEventListener('click', () => {
        L[field] = it.id;
        save();
        sfx.ui && sfx.ui();
        renderWardrobe();
      });
      opts.append(button);
    }
    element.append(opts);
    box.append(element);
  };
  {
    const element = document.createElement('div');
    element.className = 'wRow';
    element.innerHTML = `<span class="wLbl">${escapeHtml(t('wBody'))}</span>`;
    const op = document.createElement('div');
    op.className = 'wOpts';
    for (const [id, k] of [
      ['m', 'bodyM'],
      ['f', 'bodyF'],
    ]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'wOpt';
      button.textContent = t(k);
      button.setAttribute('aria-pressed', String((L.body || 'm') === id));
      button.addEventListener('click', () => {
        L.body = id;
        save();
        renderWardrobe();
      });
      op.append(button);
    }
    element.append(op);
    box.append(element);
  }
  {
    const element = document.createElement('div');
    element.className = 'wRow';
    element.innerHTML = `<span class="wLbl">${escapeHtml(t('wSkin'))}</span>`;
    const op = document.createElement('div');
    op.className = 'wOpts';
    for (const skin of SKINS) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'sw';
      button.style.setProperty('--c', skin);
      button.setAttribute('aria-label', skin);
      button.setAttribute('aria-pressed', String((L.skin || '#e2b48a').toLowerCase() === skin));
      button.addEventListener('click', () => {
        L.skin = skin;
        save();
        renderWardrobe();
      });
      op.append(button);
    }
    const lab = document.createElement('label');
    lab.className = 'wPick';
    lab.title = t('wSkinPick');
    const inp = document.createElement('input');
    inp.type = 'color';
    inp.value = L.skin || '#e2b48a';
    inp.setAttribute('aria-label', t('wSkinPick'));
    inp.addEventListener('input', () => {
      L.skin = inp.value;
      save();
      wardrobePreview();
    });
    inp.addEventListener('change', () => renderWardrobe());
    lab.append(inp, document.createTextNode(t('wSkinPick')));
    op.append(lab);
    element.append(op);
    box.append(element);
  }
  {
    const element = document.createElement('div');
    element.className = 'wRow';
    element.innerHTML = `<span class="wLbl">${escapeHtml(t('wHairC'))}</span>`;
    const op = document.createElement('div');
    op.className = 'wOpts';
    for (const hair of HAIRS) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'sw';
      button.style.setProperty('--c', hair.c);
      button.setAttribute('aria-label', hair.id);
      button.setAttribute('aria-pressed', String((L.hair || 'brown') === hair.id));
      button.addEventListener('click', () => {
        L.hair = hair.id;
        save();
        renderWardrobe();
      });
      op.append(button);
    }
    element.append(op);
    box.append(element);
  }
  row('wHat', 'h', HATS, 'hat');
  if (L.hat !== 'none') row('wHatC', 'd', DYES, 'hatC');
  row('wTop', 't', TOPS, 'top');
  row('wTopC', 'd', DYES, 'topC');
  row('wPants', 'd', DYES, 'pants');
  row('wNeck', 'n', NECKS, 'neck');
  if (L.neck !== 'none') row('wNeckC', 'd', DYES, 'neckC');
  wardrobePreview();
}
