/*
  Arkeol v0.3.5 · Copyright (C) 2026 JP Hakoluoto
  Free software under the GNU GPL v3 or later, with an attribution term (see LICENSE and NOTICE).
  pad.js – Xbox-style controller support (standard gamepad mapping)
*/
'use strict';
const gamepad = { on: false, prev: [], held: {}, aim: null, nav: 0 };
function padToast(text) {
  const element = document.createElement('div');
  element.className = 'achT';
  element.innerHTML = `<small>🎮︎</small><b>${escapeHtml(text)}</b>`;
  $('achs').appendChild(element);
  setTimeout(() => element.remove(), 2600);
}
addEventListener('gamepadconnected', () => {
  gamepad.on = true;
  padToast(t('padOn'));
});
addEventListener('gamepaddisconnected', () => {
  gamepad.on = false;
  for (const action in gamepad.held) if (gamepad.held[action]) release(action);
  gamepad.held = {};
  gamepad.aim = null;
  padToast(t('padOff'));
});
function padFocusables() {
  const screen = [...document.querySelectorAll('.screen:not([hidden])')].pop();
  if (!screen) return [];
  return [...screen.querySelectorAll('button,input,[tabindex]')].filter(
    element => !element.disabled && element.offsetParent !== null && !element.closest('[hidden]')
  );
}
function padNav(direction) {
  const focusables = padFocusables();
  if (!focusables.length) return;
  let i = focusables.indexOf(document.activeElement);
  i = i < 0 ? 0 : (i + direction + focusables.length) % focusables.length;
  focusables[i].focus();
}
// Button numbers in the standard gamepad mapping (Xbox names).
const PAD = {
  a: 0,
  b: 1,
  x: 2,
  y: 3,
  leftBumper: 4,
  rightBumper: 5,
  leftTrigger: 6,
  rightTrigger: 7,
  back: 8,
  start: 9,
  leftStick: 10,
  rightStick: 11,
  up: 12,
  down: 13,
  left: 14,
  right: 15,
};
// Stick dead zones: sideways movement, up and down, and aiming with the right stick.
const STICK_DEAD_ZONE = 0.35;
const STICK_VERTICAL_DEAD_ZONE = 0.55;
const AIM_DEAD_ZONE = 0.45;
// Holding a direction in a menu moves the focus at once, again 8 polls later, then every 17 polls.
const MENU_WAIT_AFTER_FIRST_MOVE = 7;
const MENU_WAIT_BETWEEN_MOVES = 16;

function pollPad() {
  const pad = firstConnectedPad();
  if (pad) readPad(pad);
  requestAnimationFrame(pollPad);
}
function firstConnectedPad() {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  for (const pad of pads) if (pad && pad.connected) return pad;
  return null;
}
const isPadButtonDown = button => !!(button && (button.pressed || button.value > 0.5));
function readPad(pad) {
  const isDown = i => isPadButtonDown(pad.buttons[i]),
    wasPressed = i => isDown(i) && !gamepad.prev[i];
  const stickX = pad.axes[0] || 0,
    stickY = pad.axes[1] || 0,
    aimX = pad.axes[2] || 0,
    aimY = pad.axes[3] || 0;
  const directions = {
    left: isDown(PAD.left) || stickX < -STICK_DEAD_ZONE,
    right: isDown(PAD.right) || stickX > STICK_DEAD_ZONE,
    up: isDown(PAD.up) || stickY < -STICK_VERTICAL_DEAD_ZONE,
    down: isDown(PAD.down) || stickY > STICK_VERTICAL_DEAD_ZONE,
  };
  gamepad.aim = Math.hypot(aimX, aimY) > AIM_DEAD_ZONE ? Math.atan2(aimY, aimX) : null;
  if (state === 'play') {
    if (
      pad.buttons.some(button => button && button.pressed) ||
      Math.hypot(stickX, stickY) > STICK_DEAD_ZONE
    ) {
      inputMode = 'key';
      useSrc = 'key';
    }
    padPlayInput(directions, isDown, wasPressed);
  } else padMenuInput(directions, wasPressed);
  gamepad.prev = pad.buttons.map(isPadButtonDown);
}
// In play the pad holds the same actions as the keyboard, and the shoulder and menu buttons switch
// the hotbar, the map, crafting and pause.
function padPlayInput(directions, isDown, wasPressed) {
  const actions = {
    ...directions,
    jump: isDown(PAD.a),
    act: isDown(PAD.b),
    dig: isDown(PAD.x),
    use: isDown(PAD.y) || isDown(PAD.rightTrigger),
    bomb: isDown(PAD.leftTrigger),
    rope: isDown(PAD.rightStick),
  };
  for (const [action, down] of Object.entries(actions)) {
    if (down && !gamepad.held[action]) {
      ensureAudio();
      press(action);
    } else if (!down && gamepad.held[action]) release(action);
    gamepad.held[action] = down;
  }
  if (wasPressed(PAD.leftBumper)) stepSlot(-1);
  if (wasPressed(PAD.rightBumper)) stepSlot(1);
  if (wasPressed(PAD.leftStick)) toggleMap();
  if (wasPressed(PAD.back)) openCraft();
  if (wasPressed(PAD.start)) togglePause();
}
// In menus the pad lets go of held actions, moves the focus, clicks with A and backs out with B.
function padMenuInput(directions, wasPressed) {
  for (const action in gamepad.held)
    if (gamepad.held[action]) {
      release(action);
      gamepad.held[action] = false;
    }
  const { left, right, up, down } = directions;
  const focusStep = up ? -1 : down ? 1 : left ? -1 : right ? 1 : 0;
  if (focusStep) {
    if (gamepad.nav <= 0) {
      padNav(focusStep);
      gamepad.nav = gamepad.nav < 0 ? MENU_WAIT_AFTER_FIRST_MOVE : MENU_WAIT_BETWEEN_MOVES;
    } else gamepad.nav--;
  } else gamepad.nav = -1;
  if (wasPressed(PAD.a)) {
    ensureAudio();
    const focused = document.activeElement;
    if (focused && focused !== document.body && focused.click) focused.click();
    else if (state === 'menu') newGame();
    else padNav(1);
  }
  if (wasPressed(PAD.b)) dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape' }));
  if (wasPressed(PAD.start)) {
    if (state === 'menu' && !openPanel) newGame();
    else if (state === 'pause') togglePause();
    else if (state === 'over') newGame();
  }
  if (wasPressed(PAD.back) && state === 'craft') closeCraft();
}
requestAnimationFrame(pollPad);
