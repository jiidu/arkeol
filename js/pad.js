/*
  Arkeol v0.3.5 · Copyright (C) 2026 JP Hakoluoto
  Free software under the GNU GPL v3 or later, with an attribution term (see LICENSE and NOTICE).
  pad.js – Xbox-style controller support (standard gamepad mapping)
*/
'use strict';
const gamepad = { on: false, prev: [], held: {}, aim: null, nav: 0 };
function padToast(txt) {
  const element = document.createElement('div');
  element.className = 'achT';
  element.innerHTML = `<small>🎮︎</small><b>${escapeHtml(txt)}</b>`;
  $('achs').appendChild(element);
  setTimeout(() => element.remove(), 2600);
}
addEventListener('gamepadconnected', () => {
  gamepad.on = true;
  padToast(t('padOn'));
});
addEventListener('gamepaddisconnected', () => {
  gamepad.on = false;
  for (const a in gamepad.held) if (gamepad.held[a]) release(a);
  gamepad.held = {};
  gamepad.aim = null;
  padToast(t('padOff'));
});
function padFocusables() {
  const scr = [...document.querySelectorAll('.screen:not([hidden])')].pop();
  if (!scr) return [];
  return [...scr.querySelectorAll('button,input,[tabindex]')].filter(
    el => !el.disabled && el.offsetParent !== null && !el.closest('[hidden]')
  );
}
function padNav(direction) {
  const els = padFocusables();
  if (!els.length) return;
  let i = els.indexOf(document.activeElement);
  i = i < 0 ? 0 : (i + direction + els.length) % els.length;
  els[i].focus();
}
function pollPad() {
  const gps = navigator.getGamepads ? navigator.getGamepads() : [];
  let gp = null;
  for (const g of gps)
    if (g && g.connected) {
      gp = g;
      break;
    }
  if (gp) {
    const B = i => !!(gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.5)),
      E = i => B(i) && !gamepad.prev[i];
    const ax = gp.axes[0] || 0,
      ay = gp.axes[1] || 0,
      rx = gp.axes[2] || 0,
      ry = gp.axes[3] || 0,
      dz = 0.35;
    const L = B(14) || ax < -dz,
      Rt = B(15) || ax > dz,
      U = B(12) || ay < -0.55,
      D = B(13) || ay > 0.55;
    if (Math.hypot(rx, ry) > 0.45) gamepad.aim = Math.atan2(ry, rx);
    else gamepad.aim = null;
    if (state === 'play') {
      if (gp.buttons.some(b => b && b.pressed) || Math.hypot(ax, ay) > dz) {
        inputMode = 'key';
        useSrc = 'key';
      }
      const map = {
        left: L,
        right: Rt,
        up: U,
        down: D,
        jump: B(0),
        act: B(1),
        dig: B(2),
        use: B(3) || B(7),
        bomb: B(6),
        rope: B(11),
      };
      for (const [a, v] of Object.entries(map)) {
        if (v && !gamepad.held[a]) {
          ensureAudio();
          press(a);
        } else if (!v && gamepad.held[a]) release(a);
        gamepad.held[a] = v;
      }
      if (E(4)) stepSlot(-1);
      if (E(5)) stepSlot(1);
      if (E(10)) toggleMap();
      if (E(8)) openCraft();
      if (E(9)) togglePause();
    } else {
      for (const a in gamepad.held)
        if (gamepad.held[a]) {
          release(a);
          gamepad.held[a] = false;
        }
      const ud = U ? -1 : D ? 1 : L ? -1 : Rt ? 1 : 0;
      if (ud) {
        if (gamepad.nav <= 0) {
          padNav(ud);
          gamepad.nav = gamepad.nav < 0 ? 7 : 16;
        } else gamepad.nav--;
      } else gamepad.nav = -1;
      if (E(0)) {
        ensureAudio();
        const a = document.activeElement;
        if (a && a !== document.body && a.click) a.click();
        else if (state === 'menu') newGame();
        else padNav(1);
      }
      if (E(1)) dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape' }));
      if (E(9)) {
        if (state === 'menu' && !openPanel) newGame();
        else if (state === 'pause') togglePause();
        else if (state === 'over') newGame();
      }
      if (E(8) && state === 'craft') closeCraft();
    }
    gamepad.prev = gp.buttons.map(b => !!(b && (b.pressed || b.value > 0.5)));
  }
  requestAnimationFrame(pollPad);
}
requestAnimationFrame(pollPad);
