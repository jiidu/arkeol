# Arkeol

Play: https://jiidu.github.io/arkeol/

An open source browser game inspired by Spelunky and Minecraft, among others.

Open `index.html` in a browser to play.

© 2026 JP Hakoluoto · [GPL-3.0](LICENSE) · [NOTICE](NOTICE)

## Work in progress: readable code

The code is being refactored from a dense one-line style into human-readable code, one file at a
time. Gameplay must not change in any step.

Done:

- JavaScript and CSS are formatted with Prettier (see `DEVELOPING.md`).
- `core.js`: descriptive names for its shared globals (`TILE_SIZE`, `pixelScale`, `IS_SOLID`, …),
  named constants, per-tile `TILE_PROPERTIES`, shared `readSavedStore()`.
- The player object `P` is now `player`, and the per-tile damage array `dmgA` is `tileDamage`.
- `game.js`: its own short globals have descriptive names (`WEAPONS`, `currentWeapon()`,
  `NPC_TYPES`, `TILE_BREAK_COLORS`, `updateMelee()`, …). `breakTile()` and `damageTile()` are
  split into small named steps with named constants, and so are the 514-line `updatePlayer()`
  (aim, movement, breath, tools, interactions, pressure plates) and the 382-line
  `updateWorld()` (acid, arrows, ambience, music, bombs, pickups, particles, pots and crates).
  `updateFoes()` is split into what an enemy knows (sight, hearing, memory), the spider and the
  wolf.
- `world.js`: the 1070-line `genLevel()` is a list of about 40 named generation steps that share a
  `gen` context, and its shared locals have descriptive names.
- The pixel-rectangle drawing helper `R()` is `fillRect()`.
- `render.js`: the 959-line `render()` is a list of drawing steps from back to front, then the
  lighting and the screen effects; the camera follow is `followCamera()`. `drawDeco()` hands each
  decoration to one of six themed groups (`DECO_GROUPS`).
- Short global names in the other files are descriptive (`TILE_TEXTURES`, `audioContext`,
  `protectedTiles`, `tileIndex`, `hasLineOfSight`, `debugOptions`, …), every `updX` function is
  `updateX`, and loop variables and function parameters are named after what they hold.
- `drawPlayer()` and `drawTree()` are split into small drawing steps with named tables.
- Repeated code is shared: one `inLanguage()` helper, `clearPlacedThings()`,
  `clearMovingThings()` and `createTileArrays()` for every kind of layer, `newFoe()` for all
  creatures, the wardrobe row helpers, the run recap word table, and the far-hill outline. Shop
  items that were deleted at load are gone.
- Level generation hooks receive the shared `gen` context with its descriptive names, and random
  placement goes through `placeAtRandomTiles()`. Pickups are made with `addPickup()`.
- Long functions split into named steps: `spawnSecrets()`, `buildDomain()`,
  `collectLightSources()`, `spawnExtraFoes()`, `placeDwellers()`, `updateSurface()`, the steam
  vents, the worm, bat, wisp and dragon updates, `updateTentacles()`, `updateFireballs()`,
  `fireWeapon()`, `clickInteract()`, `startEnding()`, `spawnDeep()`, `spawnCorruption()`, the
  void tunnel and horror moment, `placeShop()`, `addExtraLife()`, the debug hall, `pollPad()`,
  `hud()`, `renderHotbar()`, `renderCraft()`, and `makePuzzle()`, `collect()` and the archive
  tabs (now tables by kind). The game logic has no long functions left.
- No error is swallowed silently: storage problems log a warning, and the few errors that are
  safe to ignore say why in a comment.
- Local variables and parameters in every file say what they hold. Short names are left only
  where they are the usual ones: `x`/`y` and tile `tx`/`ty`, `dx`/`dy`, `vx`/`vy`, widths and
  heights `w`/`h`, loop counters `i`/`j`/`k` and events `e`. The text templates in `i18n.js`
  name their parameters, and abbreviations such as `fcx`/`pcx` are spelled out
  (`foeCenterX`, `playerCenterX`).

Still to do, file by file:

- Replace magic numbers with named constants that explain the value. Done so far: the creatures
  in `game.js`, `foes2.js`, `bugs.js`, `beasts.js` and `deep.js`, player movement, tools,
  weapons, bombs, stones and hazards. Shared helpers came out of it: `applyGravity()`,
  `stompEnemy()`, `bounceOffEnemy()`, `isHuntingPlayer()`, `patrolBackAndForth()`,
  `hasLostPlayer()` and `healPlayer()` with `MAX_HEARTS`. Particle effects, colours and drawing
  coordinates stay as literal data. Still left: the rest of `game.js` (crates, pots, fishing,
  people) and the other files.
- Split the remaining long functions, all of them drawing code: long lists of drawing cases
  (`drawPhoto()`, `drawDeepDeco()`, the decoration groups in `render.js`, `drawRelic()`) and
  single drawings such as `drawNpc()`, `drawDragon()` and `drawSky()`.

How to do it safely: rename globals with a scope-aware tool (acorn + eslint-scope) so that local
variables with the same name are left alone, check that each file's global declarations and uses
match before and after, then run `node --check`, `npx prettier@3 --check .` and a Playwright run
through several layers on desktop and phone viewports.
