/*
  Arkeol v0.3.5 · Copyright (C) 2026 JP Hakoluoto
  Free software under the GNU GPL v3 or later, with an attribution term (see LICENSE and NOTICE).
*/
'use strict';
/* =========================================================== input */
const KEYMAP = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  Space: 'jump',
  KeyZ: 'jump',
  KeyX: 'dig',
  KeyJ: 'dig',
  KeyV: 'use',
  KeyC: 'drill',
  KeyK: 'drill',
  KeyF: 'weapon',
  KeyB: 'bomb',
  KeyL: 'bomb',
  KeyR: 'rope',
  KeyI: 'rope',
  KeyE: 'act',
  KeyG: 'fish',
  KeyT: 'throw',
};
const held = {},
  hit = {};
let useSrc = 'key';
const mouse = { x: 0, y: 0, seen: false, inside: false };
function press(action) {
  if (!held[action]) hit[action] = true;
  held[action] = true;
}
function release(action) {
  held[action] = false;
}
function releaseAll() {
  for (const action in held) held[action] = false;
}
addEventListener('keydown', e => {
  ensureAudio();
  if (state === 'term') {
    if (e.code === 'Escape') {
      closeTerm();
      e.preventDefault();
    }
    return;
  }
  if (introT > 0 && state === 'play' && e.code !== 'Escape' && e.code !== 'KeyP') {
    skipIntro();
    e.preventDefault();
    return;
  }
  const modalOpen = !$('modal').hidden;
  if (e.code === 'Tab') {
    e.preventDefault();
    if (state === 'play') toggleMap();
    return;
  }
  if (e.code === 'End') {
    if (state === 'play' && nearTent()) openDebugRoom();
    e.preventDefault();
    return;
  }
  if (e.code === 'KeyQ') {
    if (state === 'play') openCraft();
    else if (state === 'craft') closeCraft();
    e.preventDefault();
    return;
  }
  if (e.code === 'Escape') {
    e.preventDefault();
    if (state === 'craft') closeCraft();
    else if (state === 'shop') closeShop();
    else if (modalOpen) closeModal();
    else if (openPanel) closePanel();
    else togglePause();
    return;
  }
  if (e.code === 'KeyP') {
    togglePause();
    e.preventDefault();
    return;
  }
  if (e.code === 'KeyM') {
    toggleMute();
    return;
  }
  if (e.code === 'KeyN') {
    toggleMusic();
    return;
  }
  if (e.code === 'Enter') {
    if (modalOpen) {
      closeModal();
      e.preventDefault();
    } else if ((state === 'menu' || state === 'over') && !openPanel) {
      newGame();
      e.preventDefault();
    }
    return;
  }
  if (modalOpen && (e.code === 'KeyE' || e.code === 'Space')) {
    closeModal();
    e.preventDefault();
    return;
  }
  if (/^Digit[1-9]$/.test(e.code) && state === 'play') {
    const slot = slotAtPos(+e.code[5] - 1);
    pickSlot(slot);
    return;
  }
  const action = KEYMAP[e.code];
  if (action) {
    if (action === 'use') useSrc = 'key';
    if (['dig', 'drill', 'weapon', 'use', 'fish', 'bomb', 'rope', 'throw'].includes(action))
      inputMode = 'key';
    press(action);
    if (state === 'play') e.preventDefault();
  }
});
addEventListener('keyup', e => {
  const action = KEYMAP[e.code];
  if (action) release(action);
});
addEventListener('blur', releaseAll);
gameCanvas.addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') {
    inputMode = 'mouse';
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    mouse.seen = true;
    mouse.inside = true;
    mouse.t = performance.now();
  }
});
gameCanvas.addEventListener('pointerleave', () => {
  mouse.inside = false;
});
gameCanvas.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse') inputMode = 'mouse';
  if (e.pointerType !== 'mouse') return;
  ensureAudio();
  mouse.x = e.clientX;
  mouse.y = e.clientY;
  mouse.seen = true;
  mouse.inside = true;
  if (state === 'play' && introT > 0) {
    skipIntro();
    e.preventDefault();
    return;
  }
  if (e.button === 1) {
    e.preventDefault();
    if (state === 'play') openCraft();
    else if (state === 'craft') closeCraft();
    return;
  }
  if (state !== 'play') return;
  e.preventDefault();
  if (e.button === 0) {
    if (clickInteract()) return;
    press('mdig');
  } else if (e.button === 2) {
    useSrc = 'mouse';
    press('use');
  }
});
addEventListener('pointerup', e => {
  if (e.pointerType !== 'mouse') return;
  if (e.button === 0) release('mdig');
  if (e.button === 2 && useSrc === 'mouse') release('use');
});
gameCanvas.addEventListener('contextmenu', e => e.preventDefault());
gameCanvas.addEventListener('mousedown', e => {
  if (e.button === 1) e.preventDefault();
});
gameCanvas.addEventListener(
  'wheel',
  e => {
    if (state !== 'play') return;
    e.preventDefault();
    stepSlot(e.deltaY > 0 ? 1 : -1);
  },
  { passive: false }
);
document.querySelectorAll('#touch button').forEach(button => {
  const action = button.dataset.act;
  button.addEventListener('pointerdown', e => {
    ensureAudio();
    e.preventDefault();
    try {
      button.setPointerCapture(e.pointerId);
    } catch (error) {
      // the pointer can already be gone (released or cancelled); the press still counts
    }
    if (action === 'use') useSrc = 'key';
    press(action);
    button.classList.add('on');
  });
  const releaseButton = () => {
    release(action);
    button.classList.remove('on');
  };
  button.addEventListener('pointerup', releaseButton);
  button.addEventListener('pointercancel', releaseButton);
  button.addEventListener('lostpointercapture', releaseButton);
  button.addEventListener('contextmenu', e => e.preventDefault());
});
function mouseWorld() {
  return {
    x: (mouse.x * pixelRatio + lastCameraOffsetX) / pixelScale,
    y: (mouse.y * pixelRatio + lastCameraOffsetY) / pixelScale,
  };
}
