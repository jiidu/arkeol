/*
  Arkeol v0.3.5 · Copyright (C) 2026 JP Hakoluoto
  Free software under the GNU GPL v3 or later, with an attribution term (see LICENSE and NOTICE).
*/
'use strict';
/* =========================================================== language switch */
function applyLang() {
  document.documentElement.lang = LANG;
  document.querySelectorAll('[data-i18n]').forEach(el => {
    el.innerHTML = t(el.dataset.i18n);
  });
  document.querySelectorAll('[data-wave]').forEach(el => {
    const txt = el.textContent;
    el.setAttribute('aria-label', txt);
    el.innerHTML = '';
    [...txt].forEach((c, i) => {
      const element = document.createElement('span');
      element.textContent = c === ' ' ? '\u00a0' : c;
      element.style.setProperty('--i', i);
      element.setAttribute('aria-hidden', 'true');
      el.append(element);
    });
  });
  document
    .querySelectorAll('[data-lang]')
    .forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === LANG)));
  updateBest();
  hudCache = '';
  hbCache = '';
  if (player) renderHotbar();
  if (openPanel === 'archive') renderArchive(curTab);
  if (openPanel === 'achv') renderAch();
  if (openPanel === 'wardrobe') renderWardrobe();
}
function setLang(language) {
  LANG = language;
  try {
    localStorage.setItem('arkeol-lang', language);
  } catch (error) {
    console.warn('Arkeol: could not save the language choice.', error);
  }
  applyLang();
}
document.querySelectorAll('[data-lang]').forEach(b =>
  b.addEventListener('click', () => {
    ensureAudio();
    setLang(b.dataset.lang);
  })
);

/* =========================================================== loop */
function step() {
  frame++;
  updateSurface();
  if (state === 'play') {
    introInput();
    updatePlayer();
    updateWorld();
    updateTossed();
    updateSecrets();
    updateDeep();
    updateVoid();
    updateHorror();
    if (frame % 30 === 0) checkAch();
  } else if (state === 'dead') {
    player.vy = Math.min(player.vy + GRAVITY, MAX_FALL_SPEED);
    move(player);
    if (player.hitY) player.vy = 0;
    player.vx *= 0.9;
    updateWorld();
  } else if (state === 'menu' || state === 'over') {
    updateWorld();
  }
  Music.tension += ((state === 'play' ? Music.target : 0) - Music.tension) * 0.01;
  for (const k in hit) hit[k] = false;
}
let lastFrameTime = performance.now(),
  stepAccumulator = 0;
function loop(now) {
  stepAccumulator += Math.min(100, now - lastFrameTime);
  lastFrameTime = now;
  const frozen =
    state === 'pause' || state === 'modal' || state === 'shop' || state === 'craft' || state === 'term';
  try {
    if (!frozen) {
      while (stepAccumulator >= 1000 / 60) {
        step();
        stepAccumulator -= 1000 / 60;
      }
    } else stepAccumulator = 0;
    document.body.classList.toggle('inMenu', state === 'menu');
    render();
    if (player && state !== 'menu') hud();
  } catch (err) {
    stepAccumulator = 0;
    if (!loop.warned) {
      loop.warned = true;
      console.error(err);
    }
    try {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
    } catch (resetError) {
      // the canvas context itself may be what failed; the next frame tries again
    }
  }
  requestAnimationFrame(loop);
}
function togglePause() {
  if (state === 'play') {
    state = 'pause';
    $('pause').hidden = false;
    $('resumeBtn').focus();
  } else if (state === 'pause' && !openPanel) {
    state = 'play';
    $('pause').hidden = true;
    releaseAll();
  }
}
function toggleMute() {
  muted = !muted;
  $('muteBtn').setAttribute('aria-pressed', String(!muted));
  if (muted) Ambient.set(0);
}
function toggleMusic() {
  ensureAudio();
  Music.setEnabled(!Music.enabled);
  $('musicBtn').setAttribute('aria-pressed', String(Music.enabled));
}
function toMenu() {
  closePanel(true);
  for (const id of ['over', 'pause', 'modal', 'shop', 'howto', 'settings', 'credits', 'license'])
    $(id).hidden = true;
  state = 'menu';
  player = newPlayer();
  level = 1;
  buildLevel();
  $('toast').classList.remove('on');
  $('hint').hidden = true;
  $('talk').hidden = true;
  $('menu').hidden = false;
  updateBest();
  Music.lockUntil = 0;
  Music.afterHero = null;
  Music.play('camp');
}
function updateBest() {
  const element = $('records');
  if (!store.runs) {
    element.hidden = true;
    return;
  }
  element.hidden = false;
  const it = (v, l) =>
    `<span class="rc"><b${v.length > 7 ? ' class="long"' : ''}>${escapeHtml(v)}</b><small>${escapeHtml(t(l))}</small></span>`;
  element.innerHTML =
    it(store.best > 0 ? formatMoney(store.best) : '—', 'recBest') +
    it(store.bestDepth ? store.bestDepth + ' m' : '—', 'recDepth') +
    it(String(store.runs), 'recRuns');
}
$('startBtn').addEventListener('click', newGame);
$('againBtn').addEventListener('click', newGame);
$('toMenuBtn').addEventListener('click', toMenu);
$('quitBtn').addEventListener('click', () => {
  if (player) recordRun();
  toMenu();
});
$('resumeBtn').addEventListener('click', togglePause);
$('pauseBtn').addEventListener('click', e => {
  togglePause();
  e.currentTarget.blur();
});
$('muteBtn').addEventListener('click', e => {
  ensureAudio();
  toggleMute();
  e.currentTarget.blur();
});
$('musicBtn').addEventListener('click', e => {
  toggleMusic();
  e.currentTarget.blur();
});
$('craftBtn').addEventListener('click', e => {
  if (player && state === 'play') openCraft();
  else if (state === 'craft') closeCraft();
  e.currentTarget.blur();
});
$('craftClose').addEventListener('click', closeCraft);
$('mapBtn').addEventListener('click', e => {
  if (player && state === 'play') toggleMap();
  e.currentTarget.blur();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && state === 'play') togglePause();
});
document.getElementById('menu').addEventListener('pointerdown', () => ensureAudio());
$('musicVol').value = Math.round(musicVol * 100);
$('sfxVol').value = Math.round(sfxVol * 100);
$('shakeOpt').checked = shakeOn;
$('musicVol').addEventListener('input', e => {
  ensureAudio();
  musicVol = e.target.value / 100;
  Music.applyVol();
  saveSettings();
});
$('sfxVol').addEventListener('input', e => {
  ensureAudio();
  sfxVol = e.target.value / 100;
  saveSettings();
  sfx.pickup();
});
$('shakeOpt').addEventListener('change', e => {
  shakeOn = e.target.checked;
  saveSettings();
});

function start(data) {
  player = newPlayer();
  level = 1;
  buildLevel();
  $('toast').classList.remove('on');
  applyLang();
  cam.x = shaft.x * TILE_SIZE - viewWidth / 2;
  cam.y = (surface ? surface.ground * TILE_SIZE : 0) - viewHeight * 0.45;
  clampCam();
  if (data && data.alive && data.P) {
    newGame();
    level = data.level || 1;
    Object.assign(player, data.P, { climb: null, dead: false, line: null });
    gemsTotal = data.gems || 0;
    buildLevel();
    renderHotbar();
  }
  requestAnimationFrame(tt => {
    lastFrameTime = tt;
    loop(tt);
  });
}
window.claude?.hot?.snapshot?.(() => {
  const p = player ? Object.assign({}, player, { climb: null, line: null }) : null;
  return { level, alive: state === 'play' || state === 'pause', P: p, gems: gemsTotal };
});
const hot = window.claude?.hot;
hot?.ready ? hot.ready(start) : start(hot?.data ?? {});
