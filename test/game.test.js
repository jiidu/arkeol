// Checks that hold for every world, whatever the seed: run with `npm test`.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadGame } = require('./game.js');

const SEEDS = [1, 2, 3, 4];
const STEPS_PER_SECOND = 60;
const ACTIONS = ['left', 'right', 'jump', 'dig'];

/** Goes to a layer directly, as the debug hall does. */
function goToLayer(run, layer) {
  run(`level = ${layer}; buildLevel()`);
}

test('the game starts in the menu, and a new game on the first layer', () => {
  const run = loadGame();
  assert.equal(run('state'), 'menu');
  run('newGame()');
  assert.equal(run('state'), 'play');
  assert.equal(run('level'), 1);
});

test('English and Finnish have the same texts', () => {
  const run = loadGame();
  for (const table of ['STR', 'RECAP_WORDS', 'CHAPTERS']) {
    const keysOf = language => JSON.parse(run(`JSON.stringify(Object.keys(${table}.${language}).sort())`));
    assert.deepEqual(keysOf('fi'), keysOf('en'), table);
  }
});

for (const seed of SEEDS) {
  test(`every layer can be built and started, seed ${seed}`, () => {
    const run = loadGame({ seed });
    run('newGame()');
    const layerCount = run('LAST_LAYER');
    for (let layer = 1; layer <= layerCount; layer++) {
      goToLayer(run, layer);
      const where = `layer ${layer}, ${run('biome')}`;
      assert.equal(run('grid.length'), run('MAP_WIDTH * MAP_HEIGHT'), where);
      assert.ok(run('grid.every(tile => tile in TILE_PROPERTIES)'), `unknown tile on ${where}`);
      assert.ok(!run('boxHits(player.x, player.y, player.w, player.h)'), `the player is in rock on ${where}`);
      // The bottom of the world has no door.
      if (layer < layerCount)
        assert.ok(
          run(
            'isSolid(Math.floor((door.x + door.w / 2) / TILE_SIZE), Math.floor((door.y + door.h) / TILE_SIZE))'
          ),
          `the door has no floor on ${where}`
        );
    }
  });
}

test('the same seed gives the same world', () => {
  const buildWorld = () => {
    const run = loadGame({ seed: 7 });
    run('newGame()');
    goToLayer(run, 3);
    return run('grid.join()');
  };
  assert.equal(buildWorld(), buildWorld());
});

test('the player can move, jump and dig on the first layers without errors', () => {
  const run = loadGame({ seed: 5 });
  run('newGame()');
  for (let layer = 1; layer <= 6; layer++) {
    goToLayer(run, layer);
    for (const action of ACTIONS) {
      run(`held.${action} = hit.${action} = true`);
      run(`for (let i = 0; i < ${5 * STEPS_PER_SECOND}; i++) step()`);
      run(`held.${action} = false`);
      const position = run('[player.x, player.y].join()');
      assert.ok(
        position.split(',').every(value => Number.isFinite(Number(value))),
        position
      );
      // Dying is a part of the game: start the layer again.
      if (run('state') !== 'play') {
        run('newGame()');
        goToLayer(run, layer);
      }
    }
  }
});
