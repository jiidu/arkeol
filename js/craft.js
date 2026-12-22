/*
  Arkeol v0.3.5 · Copyright (C) 2026 JP Hakoluoto
  Free software under the GNU GPL v3 or later, with an attribution term (see LICENSE and NOTICE).
  craft.js – materials, recipes, campfires as workbenches and placeable torches and ladders
*/
'use strict';
const MATS = {
  fiber: { n: { en: 'Fibre', fi: 'Kuitu' }, c: '#7aa652' },
  wood: { n: { en: 'Wood', fi: 'Puu' }, c: '#9a6a3a' },
  silk: { n: { en: 'Spider silk', fi: 'Seitti' }, c: '#e6e8f0' },
  bone: { n: { en: 'Bone', fi: 'Luu' }, c: '#efe8d8' },
  scrap: { n: { en: 'Scrap', fi: 'Romu' }, c: '#8f99a3' },
  powder: { n: { en: 'Saltpetre', fi: 'Salpietari' }, c: '#d8d0c0' },
  spores: { n: { en: 'Spores', fi: 'Itiöt' }, c: '#7fe8d8' },
  shroom: { n: { en: 'Mushrooms', fi: 'Sienet' }, c: '#d83a2a' },
  berry: { n: { en: 'Berries', fi: 'Marjat' }, c: '#3a5ad8' },
  fish: { n: { en: 'Fish', fi: 'Kala' }, c: '#b8c8d8' },
  beans: { n: { en: 'Coffee beans', fi: 'Kahvipavut' }, c: '#8a5a30' },
};
const MATKEYS = Object.keys(MATS);
const RECIPES = [
  {
    id: 'rope',
    n: { en: 'Rope', fi: 'Köysi' },
    d: { en: 'Braided from fibres. +1 rope.', fi: 'Punottu kuiduista. +1 köysi.' },
    need: { fiber: 3 },
    ic: 'rope',
    start: 1,
    make: () => {
      player.ropes++;
    },
  },
  {
    id: 'torch',
    n: { en: 'Torch', fi: 'Soihtu' },
    d: {
      en: 'Place it on a wall or the floor. It keeps burning.',
      fi: 'Aseta seinään tai lattialle. Palaa pysyvästi.',
    },
    need: { wood: 1, spores: 1 },
    ic: 'torch',
    start: 1,
    make: () => {
      player.torches = (player.torches || 0) + 1;
    },
  },
  {
    id: 'bandage',
    n: { en: 'Bandage', fi: 'Side' },
    d: { en: '+1 heart and cures poison.', fi: '+1 sydän ja parantaa myrkytyksen.' },
    need: { fiber: 2, spores: 1 },
    ic: 'bandage',
    start: 1,
    ok: () => player.hp < MAX_HEARTS || player.poison > 0,
    make: () => {
      healPlayer(1);
      player.poison = 0;
    },
  },
  {
    id: 'ladder',
    n: { en: 'Ladder', fi: 'Tikkaat' },
    d: {
      en: 'Place it to climb up to a ceiling or down a drop.',
      fi: 'Aseta ja kiipeä kattoon asti tai alas pudotukseen.',
    },
    need: { wood: 4 },
    ic: 'ladder',
    start: 1,
    station: 1,
    make: () => {
      player.ladders = (player.ladders || 0) + 1;
    },
  },
  {
    id: 'silkrope',
    n: { en: 'Silk rope', fi: 'Seittiköysi' },
    d: {
      en: 'Spider silk is stronger than it looks. +1 rope.',
      fi: 'Seitti on vahvempaa kuin luulisi. +1 köysi.',
    },
    need: { silk: 2 },
    ic: 'rope',
  },
  {
    id: 'arrows',
    n: { en: 'Arrows', fi: 'Nuolet' },
    d: { en: 'Bone tips on wooden shafts. +5 arrows.', fi: 'Luukärjet puuvarsissa. +5 nuolta.' },
    need: { wood: 1, bone: 1 },
    ic: 'arrows',
    make: () => {
      player.arrows += 5;
    },
  },
  {
    id: 'plank',
    n: { en: 'Wooden blocks', fi: 'Puupalikat' },
    d: {
      en: '3 blocks to build bridges, steps and walls. Select them in the hotbar and place with Use.',
      fi: '3 palikkaa siltoihin, portaisiin ja seiniin. Valitse pikapalkista ja aseta Käytä-toiminnolla.',
    },
    need: { wood: 1 },
    ic: 'plank',
    start: 1,
    make: () => {
      player.planks = (player.planks || 0) + 3;
    },
  },
  {
    id: 'fire',
    n: { en: 'Campfire', fi: 'Nuotio' },
    d: {
      en: 'Build your own fire anywhere on solid ground. It works as a workbench.',
      fi: 'Rakenna oma nuotio mihin tahansa tukevalle maalle. Toimii työpisteenä.',
    },
    need: { wood: 3, fiber: 1 },
    ic: 'campfireI',
    start: 1,
    make: () => {
      player.fires = (player.fires || 0) + 1;
    },
  },
  {
    id: 'coffee',
    n: { en: 'Thermos of pan coffee', fi: 'Termospullo pannukahvia' },
    d: {
      en: 'Boiled three times over the fire and poured into a thermos. Keeps in your pack. Drink later: +2 hearts.',
      fi: 'Keitetty kolmesti nuotiolla ja kaadettu termospulloon. Säilyy repussa. Juo myöhemmin: +2 sydäntä.',
    },
    need: { beans: 1, wood: 1 },
    ic: 'coffeeI',
    station: 1,
    start: 1,
    meal: 1,
  },
  {
    id: 'fried',
    n: { en: 'Fried mushrooms', fi: 'Paistetut sienet' },
    d: {
      en: 'Keeps in your pack. Eat later: +1 heart and a digging frenzy.',
      fi: 'Säilyy repussa. Syö myöhemmin: +1 sydän ja kaivuuvimma.',
    },
    need: { shroom: 2 },
    ic: 'meal_fried',
    station: 1,
    start: 1,
    meal: 1,
  },
  {
    id: 'pie',
    n: { en: 'Blueberry pie', fi: 'Mustikkapiirakka' },
    d: { en: 'Keeps in your pack. Eat later: +2 hearts.', fi: 'Säilyy repussa. Syö myöhemmin: +2 sydäntä.' },
    need: { berry: 3, wood: 1 },
    ic: 'meal_pie',
    station: 1,
    start: 1,
    meal: 1,
  },
  {
    id: 'kalakukko',
    n: { en: 'Kalakukko', fi: 'Kalakukko' },
    d: {
      en: "Grandma's fish pasty from the lake country. Keeps for days. Eat later: +3 hearts and cures poison.",
      fi: 'Mummon kalakukko Savosta. Säilyy päiviä. Syö myöhemmin: +3 sydäntä ja parantaa myrkytyksen.',
    },
    need: { fish: 2, wood: 1, berry: 1 },
    ic: 'meal_kukko',
    station: 1,
    meal: 1,
    special: 1,
  },
  {
    id: 'stew',
    meal: 1,
    n: { en: 'Mushroom stew', fi: 'Sienimuhennos' },
    d: { en: 'Keeps in your pack. Eat later: +2 hearts.', fi: 'Säilyy repussa. Syö myöhemmin: +2 sydäntä.' },
    need: { spores: 3, bone: 1 },
    ic: 'stew',
    station: 1,
    make: () => {
      healPlayer(2);
    },
  },
  {
    id: 'bomb',
    n: { en: 'Bomb', fi: 'Pommi' },
    d: { en: 'Saltpetre packed in a scrap shell. +1 bomb.', fi: 'Salpietaria romukuoressa. +1 pommi.' },
    need: { powder: 2, scrap: 1 },
    ic: 'bomb',
    station: 1,
    make: () => {
      player.bombs++;
    },
  },
  {
    id: 'souls',
    n: { en: 'Soul shards', fi: 'Sielusirpaleet' },
    d: {
      en: 'Ammunition for demon weapons, ground from a single bone. +8.',
      fi: 'Ammuksia demoniaseisiin, jauhettu yhdestä luusta. +8.',
    },
    need: { bone: 1 },
    ic: 'souls',
    start: 1,
    make: () => {
      player.souls = (player.souls || 0) + 8;
    },
  },
  {
    id: 'ammo',
    n: { en: 'Hand-loaded rounds', fi: 'Itse ladatut patruunat' },
    d: { en: '+4 rounds for the pistol and shotgun.', fi: '+4 patruunaa pistooliin ja haulikkoon.' },
    need: { powder: 1, scrap: 2 },
    ic: 'ammo',
    station: 1,
    make: () => {
      player.ammo += 4;
    },
  },
];
RECIPES.find(recipe => recipe.id === 'silkrope').make = () => {
  player.ropes++;
};
store.recipes = store.recipes || {};
(function () {
  const saved = readSavedStore();
  if (saved && saved.recipes) store.recipes = saved.recipes;
  for (const recipe of RECIPES) if (recipe.start) store.recipes[recipe.id] = 1;
})();
const knowsRecipe = id => !!store.recipes[id];
const lockedRecipes = () => RECIPES.filter(recipe => !knowsRecipe(recipe.id) && !recipe.special);
const MEALS = {
  fried: { hp: 1, haste: 1 },
  pie: { hp: 2 },
  kalakukko: { hp: 3, cure: 1 },
  stew: { hp: 2 },
  coffee: { hp: 2 },
};
function eatMeal(id) {
  const meal = MEALS[id];
  if (!(player.meals[id] > 0)) return;
  player.meals[id]--;
  sfx.eat();
  healPlayer(meal.hp);
  if (meal.cure) player.poison = 0;
  if (meal.haste) player.haste = HASTE_STEPS;
  const recipe = RECIPES.find(candidate => candidate.id === id);
  floatText(player.x + 5, player.y - 10, tr(recipe.n), '#ffcf7a');
  particle(player.x + 5, player.y + 4, ['#ffcf7a', '#ff8a7a'], 12, 1.6, 24, 0, 1);
}
function learnRecipe(id, x, y) {
  if (!id || knowsRecipe(id)) return false;
  store.recipes[id] = 1;
  save();
  const recipe = RECIPES.find(candidate => candidate.id === id);
  sfx.page();
  if (x !== undefined) floatText(x, y, tr(recipe.n), '#ffe7a8');
  const element = document.createElement('div');
  element.className = 'achT';
  element.innerHTML = `<small>${escapeHtml(t('newRecipe'))}</small><b>${escapeHtml(tr(recipe.n))}</b>${escapeHtml(t('newRecipeHint'))}`;
  $('achs').appendChild(element);
  setTimeout(() => element.remove(), 4200);
  return true;
}

/* ------------------------------------------------ materials */
function dropMat(mat, x, y, count = 1) {
  for (let k = 0; k < count; k++)
    addPickup('mat', x - 3, y - 3, { vx: rand(-1, 1), vy: rand(-2.2, -1), mat });
}
function gainMat(mat, count, x, y) {
  player.mats[mat] = (player.mats[mat] || 0) + count;
  sfx.pickup();
  if (x !== undefined) floatText(x, y, `+${count} ${tr(MATS[mat].n)}`, MATS[mat].c);
}
const HARVEST = {
  hangvine: ['fiber', 1, 1],
  vine: ['fiber', 1, 1],
  grass: ['fiber', 1, 0.7],
  fern: ['fiber', 1, 1],
  wallmoss: ['fiber', 1, 0.5],
  mosscarpet: ['fiber', 1, 0.35],
  mossceil: ['fiber', 1, 0.35],
  glowflower: ['spores', 1, 1],
  mush: ['spores', 1, 1],
  bigmush: ['spores', 2, 1],
  bones: ['bone', 1, 1],
  beam: ['wood', 2, 1],
  oldpick: ['scrap', 1, 1],
  oldlamp: ['scrap', 1, 1],
  tripod: ['scrap', 1, 1],
  bedroll: ['fiber', 2, 1],
  flag: ['wood', 1, 1],
  barrel: ['wood', 1, 1],
  sprout: ['fiber', 1, 0.5],
};
// Picking a red mushroom gives one, a berry bush two.
const SHROOMS_PER_PICK = 1;
const BERRIES_PER_PICK = 2;
function harvestBox(box) {
  let any = false;
  const x0 = Math.floor(box.x / TILE_SIZE),
    x1 = Math.floor((box.x + box.w) / TILE_SIZE),
    y0 = Math.floor(box.y / TILE_SIZE),
    y1 = Math.floor((box.y + box.h) / TILE_SIZE);
  for (const deco of decos) {
    if (deco.dead || deco.tx < x0 || deco.tx > x1 || deco.ty < y0 || deco.ty > y1) continue;
    const harvest = HARVEST[deco.k];
    if (!harvest) continue;
    if (deco.k === 'barrel' && shop && deco.tx >= shop.x0 && deco.tx < shop.x0 + shop.w) continue;
    deco.dead = true;
    any = true;
    sfx.cut();
    particle(
      deco.tx * TILE_SIZE + 8,
      deco.ty * TILE_SIZE + 10,
      [MATS[harvest[0]].c, '#4a6a30'],
      7,
      1.2,
      22,
      0.1,
      1
    );
    if (Math.random() < harvest[2])
      dropMat(harvest[0], deco.tx * TILE_SIZE + 8, deco.ty * TILE_SIZE + 8, harvest[1]);
  }
  for (const picked of foods.slice()) {
    if (
      picked.x + 10 < box.x ||
      picked.x > box.x + box.w ||
      picked.y + 10 < box.y ||
      picked.y > box.y + box.h
    )
      continue;
    if (picked.kind === 'mushP') {
      if (!(picked.cd > 0)) puffSpores(picked);
      continue;
    }
    foods = foods.filter(food => food !== picked);
    any = true;
    sfx.cut();
    const material = picked.kind === 'mushR' ? 'shroom' : 'berry';
    particle(picked.x + 5, picked.y + 6, [MATS[material].c, '#4a6a30'], 7, 1.2, 22, 0.1, 1);
    dropMat(
      material,
      picked.x + 5,
      picked.y + 4,
      picked.kind === 'mushR' ? SHROOMS_PER_PICK : BERRIES_PER_PICK
    );
  }
  return any;
}

/* ------------------------------------------------ workbench = a campfire (or the coffee-boiler's fire) */
// Crafting works within this distance of a campfire or the coffee seller.
const CAMPFIRE_CRAFT_REACH = 4 * TILE_SIZE;
const COFFEE_CRAFT_REACH = 5 * TILE_SIZE;
function nearStation() {
  if (!player) return false;
  const cx = player.x + player.w / 2,
    cy = player.y + player.h / 2;
  return (
    decos.some(
      deco =>
        !deco.dead &&
        deco.k === 'campfire' &&
        Math.hypot(deco.tx * TILE_SIZE + 8 - cx, deco.ty * TILE_SIZE + 8 - cy) < CAMPFIRE_CRAFT_REACH
    ) || npcs.some(npc => npc.type === 'coffee' && Math.hypot(npc.x - cx, npc.y - cy) < COFFEE_CRAFT_REACH)
  );
}

/* ------------------------------------------------ placing torches and ladders */
function placeTorch() {
  if (!(player.torches > 0)) return false;
  const tx = Math.floor((player.x + player.w / 2) / TILE_SIZE),
    ty = Math.floor((player.y + player.h / 2) / TILE_SIZE);
  if (
    IS_SOLID[tileAt(tx, ty)] ||
    decos.some(
      deco => !deco.dead && deco.tx === tx && deco.ty === ty && (deco.k === 'torch' || deco.k === 'ftorch')
    )
  )
    return false;
  let torch = null;
  if (isSolid(tx + player.face, ty)) torch = { tx, ty, k: 'torch', sx: player.face, sy: 0 };
  else if (isSolid(tx - player.face, ty)) torch = { tx, ty, k: 'torch', sx: -player.face, sy: 0 };
  else {
    const floorRow = Math.floor((player.y + player.h - 1) / TILE_SIZE);
    if (isSolid(tx, floorRow + 1)) torch = { tx, ty: floorRow, k: 'ftorch', sx: 0, sy: 1 };
  }
  if (!torch) return false;
  decos.push(torch);
  player.torches--;
  sfx.click();
  particle(tx * TILE_SIZE + 8, ty * TILE_SIZE + 8, ['#ffcf7a', '#ffb347'], 8, 1, 20, -0.02, 1);
  return true;
}
function placeLadder() {
  if (!(player.ladders > 0)) return false;
  const tx = Math.floor((player.x + player.w / 2) / TILE_SIZE),
    floorRow = Math.floor((player.y + player.h - 1) / TILE_SIZE);
  let ladder = null;
  if (player.onGround) {
    const frontX = tx + player.face;
    if (!isSolid(frontX, floorRow) && !isSolid(frontX, floorRow + 1)) {
      let len = 0;
      while (len < 12 && !isSolid(frontX, floorRow + len)) len++;
      if (len >= 2) ladder = { tx: frontX, top: floorRow, len };
    }
  }
  if (!ladder) {
    let top = floorRow;
    for (let k = 0; k < 9; k++) {
      if (isSolid(tx, top - 1)) break;
      top--;
    }
    const len = floorRow - top + 1;
    if (len >= 2) ladder = { tx, top, len };
  }
  if (!ladder) return false;
  ropes.push({
    tx: ladder.tx,
    top: ladder.top,
    len: ladder.len,
    cur: ladder.len,
    head: ladder.top * TILE_SIZE,
    lad: true,
  });
  player.ladders--;
  sfx.knock();
  return true;
}

/* ------------------------------------------------ crafting screen */
function openCraft() {
  if (state !== 'play' || !player) return;
  state = 'craft';
  releaseAll();
  renderCraft();
  $('craft').hidden = false;
  setTimeout(() => $('craftClose').focus(), 30);
}
function closeCraft() {
  $('craft').hidden = true;
  if (state === 'craft') state = 'play';
  releaseAll();
  renderHotbar();
}
// The crafting view: whether a campfire is near, the materials carried, meals and ladders ready to
// use, and every recipe (known ones with what they need and a Make button).
function renderCraft() {
  const atFire = nearStation();
  $('craftStation').textContent = atFire ? t('atFire') : t('noFire');
  $('craftStation').className = 'craftStation' + (atFire ? ' on' : '');
  renderCraftMaterials();
  renderReadyToUse();
  renderRecipes(atFire);
}
const materialCount = materialKey => player.mats[materialKey] || 0;
function renderCraftMaterials() {
  const element = $('craftMats');
  element.innerHTML = '';
  for (const materialKey of MATKEYS) {
    const count = materialCount(materialKey);
    const item = document.createElement('span');
    item.className = 'mat' + (count ? '' : ' zero');
    item.innerHTML = `<img alt="" src="${ICON['m_' + materialKey]}"><b>${count}</b><small>${escapeHtml(tr(MATS[materialKey].n))}</small>`;
    element.append(item);
  }
}
// A button for each cooked meal to eat, and one to place a ladder if the player carries any.
function renderReadyToUse() {
  const element = $('craftPlace');
  element.innerHTML = '';
  for (const id of Object.keys(MEALS)) {
    const mealCount = player.meals[id] || 0;
    if (!mealCount) continue;
    const recipe = RECIPES.find(candidate => candidate.id === id);
    element.append(
      craftViewButton('btn2 eatBtn', t('eatMeal', tr(recipe.n), mealCount), () => {
        eatMeal(id);
        renderCraft();
      })
    );
  }
  const ladders = player.ladders || 0;
  if (ladders)
    element.append(
      craftViewButton('btn2', t('place_ladder', ladders), () => {
        closeCraft();
        if (!placeLadder()) {
          sfx.nope();
          floatText(player.x + 5, player.y - 8, t('cantPlace'), '#ffb0a0');
        }
      })
    );
  element.hidden = !element.children.length;
}
function craftViewButton(className, text, onClick) {
  const button = document.createElement('button');
  button.type = 'button';
  if (className) button.className = className;
  button.textContent = text;
  button.addEventListener('click', onClick);
  return button;
}
function renderRecipes(atFire) {
  const grid = $('craftGrid');
  grid.innerHTML = '';
  const knownCount = RECIPES.filter(recipe => knowsRecipe(recipe.id)).length;
  $('craftProg').textContent = t('recipesKnown', knownCount, RECIPES.length);
  for (const recipe of RECIPES) grid.append(recipeItem(recipe, atFire));
}
// A locked recipe shows only question marks; a known one shows what it needs and can be made when
// the player has the materials, a campfire if it needs one, and room for the result.
function recipeItem(recipe, atFire) {
  const known = knowsRecipe(recipe.id),
    item = document.createElement('div');
  item.className = 'sitem craftItem' + (known ? '' : ' sold');
  if (!known) {
    item.innerHTML = `<img alt="" src="${ICON.none}"><div><b>???</b><span>${escapeHtml(t('recipeLocked'))}</span></div>`;
    return item;
  }
  const needs = Object.entries(recipe.need)
    .map(
      ([materialKey, needed]) =>
        `<i class="${materialCount(materialKey) >= needed ? 'ok' : 'no'}"><img alt="" src="${ICON['m_' + materialKey]}">${materialCount(materialKey)}/${needed}</i>`
    )
    .join('');
  const fireTag = recipe.station ? ` <em class="fireTag">${escapeHtml(t('fireTag'))}</em>` : '';
  item.innerHTML = `<img alt="" src="${ICON[recipe.ic]}"><div><b>${escapeHtml(tr(recipe.n))}${fireTag}</b><span>${escapeHtml(tr(recipe.d))}</span><span class="needs">${needs}</span></div>`;
  const canMake =
    Object.entries(recipe.need).every(([materialKey, needed]) => materialCount(materialKey) >= needed) &&
    (!recipe.station || atFire) &&
    (recipe.meal || !recipe.ok || recipe.ok());
  const button = craftViewButton('', t('make'), () => makeRecipe(recipe));
  button.disabled = !canMake;
  item.append(button);
  return item;
}
// Uses up the materials and makes the thing; a meal is kept to be eaten later.
function makeRecipe(recipe) {
  for (const [materialKey, needed] of Object.entries(recipe.need)) player.mats[materialKey] -= needed;
  if (recipe.meal) player.meals[recipe.id] = (player.meals[recipe.id] || 0) + 1;
  else recipe.make();
  sfx.buy();
  store.stats.crafts = (store.stats.crafts || 0) + 1;
  save();
  renderCraft();
  renderHotbar();
}
