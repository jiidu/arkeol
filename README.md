# Arkeol

**Play in the browser: https://jiidu.github.io/arkeol/**

![The archaeologist by a campfire in a mossy cave, with a treasure chest, a ladder and a furnished room below](docs/screenshot.webp)

More games by me: [jiidusoft](https://jiidu.github.io/games/).

Arkeol is an open source 2D digging and exploration game by JP Hakoluoto. You play an archaeologist who climbs down
from a quiet camp on the surface through a procedurally generated underground world, one layer at a
time. Dig through rock, gather gold, gems and relics, avoid what lives in the dark, and find the door
to the next layer. Earlier expeditions have left notes, photographs and old camps behind, and piece
by piece they tell what happened down there.

The game is inspired by Spelunky and Minecraft, among others. It runs in English and Finnish, needs
no installation, and everything in it (pixel art, music and sound) is generated in code.

## What is in the game

- **A new world every run.** Each layer is generated from scratch: caves, tunnels, water and lava,
  ore veins, traps and hidden rooms. Layers come in different biomes (frozen, hot, overgrown,
  mushroom caves, sunken desert and stranger places), and deeper layers lead into other eras.
- **Digging and tools.** The pickaxe is always at hand. Ropes, bombs, a fuel-driven drill, thrown
  stones, a fishing rod and many kinds of weapons are bought, found or made along the way.
- **Creatures.** Spiders, wolves, snakes, mummies, bats, ants, scorpions and more, each with its
  own habits: they see, hear and remember where you were.
- **Crafting and survival.** Gather plants, bones and old equipment, cook food at campfires, build
  ladders and torches, and rest by the fire to heal. New recipes are found on the way.
- **People underground.** Traders, a scrap dealer, a baker, a fisher, a knitter and others live in
  the caves. Each has a voice of their own, things to say and often a small gift.
- **Places to rest.** Now and then a layer opens up to the sky, and the camp tent on the surface
  holds your relics, photographs, wardrobe and an album of every layer you have reached.
- **A changing sky.** The surface has seasons, time of day and weather, and the music is generated
  as you play.
- **Things to keep.** Records, achievements, discoveries, recipes and clothes are saved in the
  browser between expeditions. Money and equipment are lost when an expedition ends.
- **Controls for everyone.** Keyboard and mouse, touch screens and Xbox-style controllers are
  supported. A short field-note tutorial teaches the basics at the start of a run.

## Playing

Play online at https://jiidu.github.io/arkeol/, or open `index.html` from this folder in a modern
browser (Chrome, Edge, Firefox or Safari). No server or installation is needed.

Basic keyboard controls:

| Action | Keys |
| --- | --- |
| Move and climb | WASD or the arrow keys |
| Jump | Space or Z |
| Dig | X or J, or the left mouse button |
| Use the selected item | V, or the right mouse button |
| Interact | E, or click the target |
| Crafting | Q |
| Map | Tab |
| Pause | P or Esc |

The full list of controls (touch and controller too) and a spoiler-free introduction to the game are
in the **[player's guide](GUIDE.md)**.

## Developing

There is no build step and there are no dependencies: the game is plain JavaScript, HTML and CSS.
Clone the repository, open `index.html` (or serve the folder with `python3 -m http.server`), edit a
file and reload.

**[DEVELOPING.md](DEVELOPING.md)** describes the architecture, the script load order, the core
concepts (tiles, entities, game states, level generation, rendering, saving, translations and audio)
and how to add enemies, characters, decorations, recipes, shop items, tiles, music and achievements.
It also explains the hidden debug hall for testing.

JavaScript and CSS are formatted with Prettier (`npx prettier@3 --check .`).

### Code readability work

The code was first written in a dense, compact style and is being rewritten into readable code
step by step, without changing how the game plays. Every step is checked by comparing the new
version with the previous one in a headless browser: generated layers, replayed play sessions,
rendered frames and focused tests of each system must stay identical.

Done so far:

- Descriptive names everywhere: globals, functions, parameters and local variables.
- Long functions split into named steps, including level generation, the player and world updates,
  rendering, the enemies and the user interface. The game logic has no long functions left.
- Repeated code shared in helpers, and errors are no longer swallowed silently.
- Gameplay values named as constants with a comment explaining them: the creatures, player movement,
  tools and weapons, hazards, people, the surface weather, the hidden rooms, crafting, the domains,
  the lighting and the whole level generation. Particle effects, colours and drawing coordinates
  stay as literal data.
- Long drawing functions split as well. Every decoration kind, photograph, relic, hat, pickup and
  icon has its own small painter in a table (`DECO_DRAWERS`, `PHOTO_SCENES`, `RELIC_PAINTERS`,
  `HAT_DRAWERS`, `PICKUP_DRAWERS`, `addIcons()`), and single drawings such as the sky, the dragon,
  the people, the spider and the minimap are lists of named drawing steps. No function in the
  game is longer than about 80 lines, and no drawing function longer than 60.

## Contributing

Ideas, code and media are all welcome! I make my projects in the hope that others will enjoy them and find them useful too, so feel free to join in. See [CONTRIBUTING.md](CONTRIBUTING.md) to get started.

## Licence

© 2026 JP Hakoluoto. Arkeol is free software under the [GNU GPL v3 or later](LICENSE), with an
attribution term described in [NOTICE](NOTICE): forks and derivative works must keep the notices
and visibly credit the original project.
