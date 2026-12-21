/*
  Arkeol v0.3.5 · Copyright (C) 2026 JP Hakoluoto
  Free software under the GNU GPL v3 or later, with an attribution term (see LICENSE and NOTICE).
  tutorial.js – the first steps of every run, written into the archaeologist's field notes.
                Each note waits until you have actually done the thing. It can be turned off in Settings.
*/
'use strict';
let tutorialState = null;
const tutOn = () => {
  try {
    return localStorage.getItem('arkeol-tutorial') !== 'off';
  } catch (e) {
    return true;
  }
};
function setTutOn(enabled) {
  try {
    localStorage.setItem('arkeol-tutorial', enabled ? 'on' : 'off');
  } catch (error) {
    console.warn('Arkeol: could not save the tutorial setting.', error);
  }
}
Object.assign(STR.en, { tutOpt: 'Tutorial at the start of a run', tutKick: 'Field notes', tutSkip: 'Skip' });
Object.assign(STR.fi, { tutOpt: 'Opastus pelin alussa', tutKick: 'Kenttämuistiinpanot', tutSkip: 'Ohita' });

const keyLabel = key => `<kbd>${key}</kbd>`;
/* every step: text for keyboard and for touch, and a test that says when it is done */
const TUTORIAL_STEPS = [
  {
    id: 'move',
    en: () =>
      isCoarsePointer
        ? 'Walk with the ◀ ▶ buttons.'
        : `Walk with ${keyLabel('A')} ${keyLabel('D')} or ${keyLabel('←')} ${keyLabel('→')}.`,
    fi: () =>
      isCoarsePointer
        ? 'Kävele ◀ ▶ -napeilla.'
        : `Kävele ${keyLabel('A')} ${keyLabel('D')} tai ${keyLabel('←')} ${keyLabel('→')}.`,
    init: progress => {
      progress.x0 = player.x;
    },
    done: progress => Math.abs(player.x - progress.x0) > 2.5 * TILE_SIZE,
  },
  {
    id: 'jump',
    en: () =>
      isCoarsePointer ? 'Tap Jump to hop over things.' : `${keyLabel('Space')} jumps. Hop over something.`,
    fi: () =>
      isCoarsePointer ? 'Hyppää Hyppy-napilla.' : `${keyLabel('Välilyönti')} hyppää. Hyppää jonkin yli.`,
    done: progress => !player.onGround && player.vy < -2,
  },
  {
    id: 'shaft',
    en: () =>
      isCoarsePointer
        ? 'Head to the shaft and climb down the ladder.'
        : `Go to the shaft and climb down the ladder with ${keyLabel('S')} / ${keyLabel('↓')}.`,
    fi: () =>
      isCoarsePointer
        ? 'Mene kuilulle ja kiipeä tikkaita alas.'
        : `Mene kuilulle ja kiipeä tikkaita alas ${keyLabel('S')} / ${keyLabel('↓')}.`,
    done: () => !surface || player.y > (surface.ground + 3) * TILE_SIZE,
  },
  {
    id: 'dig',
    en: () =>
      isCoarsePointer
        ? 'Tap Pick to swing the pickaxe and dig.'
        : `Swing the pickaxe with the ${keyLabel('left mouse button')} or ${keyLabel('X')}. It digs toward the cursor.`,
    fi: () =>
      isCoarsePointer
        ? 'Hakku-nappi heilauttaa hakkua.'
        : `Heilauta hakkua ${keyLabel('hiiren vasemmalla')} tai ${keyLabel('X')}. Se kaivaa kohti osoitinta.`,
    init: progress => {
      progress.b0 = store.stats.blocks || 0;
    },
    done: progress => (store.stats.blocks || 0) > progress.b0,
  },
  {
    id: 'loot',
    en: () => 'Gold, gems and old things are worth money. Walk over them to pick them up.',
    fi: () => 'Kulta, jalokivet ja vanhat esineet ovat rahan arvoisia. Kävele niiden yli poimiaksesi ne.',
    init: progress => {
      progress.m0 = player.money;
    },
    done: progress => player.money > progress.m0,
    wait: 900,
  },
  {
    id: 'use',
    en: () =>
      isCoarsePointer
        ? 'Use fires or places the item chosen in the bar at the bottom.'
        : `${keyLabel('Right mouse button')} or ${keyLabel('V')} uses the item in your hotbar. ${keyLabel('1')}–${keyLabel('9')} or the wheel picks one.`,
    fi: () =>
      isCoarsePointer
        ? 'Käytä-nappi käyttää alapalkista valitun esineen.'
        : `${keyLabel('Hiiren oikea')} tai ${keyLabel('V')} käyttää pikapalkin esinettä. ${keyLabel('1')}–${keyLabel('9')} tai rulla valitsee.`,
    done: () => hit.use,
    wait: 480,
  },
  {
    id: 'act',
    en: () =>
      isCoarsePointer
        ? 'Act talks to people, trades and opens doors.'
        : `${keyLabel('E')} talks to people, trades and opens doors.`,
    fi: () =>
      isCoarsePointer
        ? 'Toimi-nappi juttelee, käy kauppaa ja avaa ovia.'
        : `${keyLabel('E')} juttelee, käy kauppaa ja avaa ovia.`,
    done: () => hit.act,
    wait: 420,
  },
  {
    id: 'craft',
    en: () =>
      isCoarsePointer
        ? 'The Craft button turns what you gather into ropes, torches and more.'
        : `${keyLabel('Q')} opens crafting. Vines, bones and wood become ropes, torches and more.`,
    fi: () =>
      isCoarsePointer
        ? 'Käsityö-nappi tekee kerätystä köysiä, soihtuja ja muuta.'
        : `${keyLabel('Q')} avaa käsityön. Köynnöksistä, luista ja puusta syntyy köysiä, soihtuja ja muuta.`,
    done: () => state === 'craft',
    wait: 600,
  },
  {
    id: 'door',
    en: () =>
      isCoarsePointer
        ? 'Find the glowing door to go deeper. Good luck down there.'
        : `Find the glowing door to go deeper. ${keyLabel('Tab')} shows the map, ${keyLabel('P')} pauses. Good luck down there.`,
    fi: () =>
      isCoarsePointer
        ? 'Etsi hehkuva ovi päästäksesi syvemmälle. Onnea matkaan.'
        : `Etsi hehkuva ovi päästäksesi syvemmälle. ${keyLabel('Tab')} näyttää kartan, ${keyLabel('P')} pysäyttää. Onnea matkaan.`,
    done: () => level >= 2,
  },
];
function tutEl() {
  let element = $('tut');
  if (element) return element;
  element = document.createElement('div');
  element.id = 'tut';
  element.setAttribute('aria-live', 'polite');
  element.innerHTML =
    '<div class="tKick"><span id="tutKick"></span><button type="button" id="tutSkip"></button></div><p id="tutText"></p><div class="tBar"><i id="tutBar"></i></div>';
  document.body.appendChild(element);
  $('tutSkip').addEventListener('click', e => {
    e.stopPropagation();
    endTutorial();
  });
  return element;
}
function startTutorial() {
  if (!tutOn()) {
    endTutorial();
    return;
  }
  tutorialState = { i: -1, s: {}, t: 0, doneAt: 0, delay: 220 };
}
function nextTutStep() {
  if (!tutorialState) return;
  tutorialState.i++;
  if (tutorialState.i >= TUTORIAL_STEPS.length) {
    endTutorial();
    return;
  }
  const step = TUTORIAL_STEPS[tutorialState.i];
  tutorialState.s = {};
  tutorialState.t = 0;
  tutorialState.doneAt = 0;
  if (step.init) step.init(tutorialState.s);
  const box = tutEl();
  box.classList.remove('done');
  $('tutKick').textContent = `${t('tutKick')} · ${tutorialState.i + 1}/${TUTORIAL_STEPS.length}`;
  $('tutSkip').textContent = t('tutSkip');
  $('tutText').innerHTML = (LANG === 'fi' ? step.fi : step.en)();
  $('tutBar').style.width = (tutorialState.i / TUTORIAL_STEPS.length) * 100 + '%';
  box.classList.remove('on');
  void box.offsetWidth;
  box.classList.add('on');
}
function endTutorial() {
  tutorialState = null;
  const element = $('tut');
  if (element) {
    element.classList.remove('on');
  }
}
function updateTutorial() {
  if (!tutorialState) return;
  if (tutorialState.delay > 0) {
    if (--tutorialState.delay === 0) nextTutStep();
    return;
  }
  const element = $('tut');
  if (element) element.classList.toggle('hide', state !== 'play' && state !== 'craft');
  const step = TUTORIAL_STEPS[tutorialState.i];
  if (!step) return;
  tutorialState.t++;
  if (!tutorialState.doneAt) {
    if (step.done(tutorialState.s) || (step.wait && tutorialState.t > step.wait)) {
      tutorialState.doneAt = frame;
      element.classList.add('done');
      $('tutBar').style.width = ((tutorialState.i + 1) / TUTORIAL_STEPS.length) * 100 + '%';
      sfx.page && sfx.page();
    }
  } else if (frame - tutorialState.doneAt > 50) nextTutStep();
}
/* settings: a checkbox to turn the notes off (or back on) */
function syncTutOpt() {
  const element = $('tutOpt');
  if (element) element.checked = tutOn();
}
(function () {
  const element = $('tutOpt');
  if (!element) return;
  syncTutOpt();
  element.addEventListener('change', () => {
    setTutOn(element.checked);
    if (!element.checked) endTutorial();
  });
})();
let tutCrafted = false;
{
  const originalOpenCraft = openCraft;
  openCraft = function () {
    tutCrafted = true;
    return originalOpenCraft.apply(this, arguments);
  };
}
TUTORIAL_STEPS.find(tutorialStep => tutorialStep.id === 'craft').init = () => {
  tutCrafted = false;
};
TUTORIAL_STEPS.find(tutorialStep => tutorialStep.id === 'craft').done = () => tutCrafted;
setInterval(() => {
  const element = $('tut');
  if (element) element.classList.toggle('hide', !tutorialState || !(state === 'play' || state === 'trans'));
}, 150);
