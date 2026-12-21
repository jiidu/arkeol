/*
  Arkeol v0.3.5 · Copyright (C) 2026 JP Hakoluoto
  Free software under the GNU GPL v3 or later, with an attribution term (see LICENSE and NOTICE).
*/
'use strict';
/* =========================================================== textures */
function makeTexture(paint, seed) {
  const canvas = makeCanvas(TILE_SIZE, TILE_SIZE),
    context = canvas.getContext('2d'),
    imageData = context.createImageData(TILE_SIZE, TILE_SIZE),
    random = mulberry32(seed);
  const setPixel = (x, y, color) => {
    x |= 0;
    y |= 0;
    if (x < 0 || y < 0 || x >= TILE_SIZE || y >= TILE_SIZE) return;
    const i = (y * TILE_SIZE + x) * 4;
    imageData.data[i] = color[0];
    imageData.data[i + 1] = color[1];
    imageData.data[i + 2] = color[2];
    imageData.data[i + 3] = 255;
  };
  paint(setPixel, random);
  context.putImageData(imageData, 0, 0);
  return canvas;
}
const varyColor = (color, random, amount) => {
  const shift = (random() - 0.5) * 2 * amount;
  return [color[0] + shift, color[1] + shift, color[2] + shift];
};
const brighten = (color, amount) => [color[0] + amount, color[1] + amount, color[2] + amount];
function stoneFill(setPixel, random, base) {
  for (let y = 0; y < TILE_SIZE; y++)
    for (let x = 0; x < TILE_SIZE; x++) setPixel(x, y, varyColor(base, random, 8));
  for (let k = 0; k < 6; k++) {
    const blotchX = random() * TILE_SIZE,
      blotchY = random() * TILE_SIZE,
      shade = random() < 0.55 ? -15 : 11;
    for (let j = 0; j < 4; j++)
      setPixel(
        blotchX + ((random() * 3) | 0) - 1,
        blotchY + ((random() * 3) | 0) - 1,
        varyColor(brighten(base, shade), random, 3)
      );
  }
  let cx = random() * TILE_SIZE,
    cy = random() * TILE_SIZE;
  for (let j = 0; j < 5; j++) {
    setPixel(cx, cy, brighten(base, -32));
    cx += random() < 0.6 ? 1 : 0;
    cy += random() < 0.5 ? 1 : 0;
  }
}
function cluster(setPixel, random, cols, count) {
  for (let k = 0; k < count; k++) {
    const cx = (2 + random() * 11) | 0,
      cy = (2 + random() * 11) | 0;
    setPixel(cx, cy, cols[0]);
    setPixel(cx + 1, cy, cols[0]);
    setPixel(cx, cy + 1, cols[1]);
    setPixel(cx + 1, cy + 1, cols[1]);
    setPixel(cx - 1, cy, cols[2]);
    if (random() < 0.6) setPixel(cx + 1, cy - 1, cols[0]);
  }
}
function brickFill(setPixel, random, base, mortar) {
  for (let y = 0; y < TILE_SIZE; y++)
    for (let x = 0; x < TILE_SIZE; x++) {
      const row = y >> 2,
        offset = (row % 2) * 4;
      const isMortar = y % 4 === 3 || (x + offset) % 8 === 7;
      setPixel(x, y, isMortar ? varyColor(mortar, random, 4) : varyColor(base, random, 7));
    }
}
const STONE_C = [108, 110, 121],
  DIRT_C = [118, 80, 51],
  BED_C = [40, 38, 46],
  SAND_C = [190, 152, 98],
  GRAN_C = [72, 68, 80];
const TILE_TEXTURES = [];
TILE_TEXTURES[DIRT] = [0, 1, 2, 3, 4, 5, 6, 7].map(variant =>
  makeTexture((setPixel, random) => {
    for (let y = 0; y < TILE_SIZE; y++)
      for (let x = 0; x < TILE_SIZE; x++) setPixel(x, y, varyColor(DIRT_C, random, 7));
    for (let k = 0; k < 22; k++)
      setPixel(random() * TILE_SIZE, random() * TILE_SIZE, random() < 0.5 ? [92, 61, 37] : [140, 99, 63]);
    if (random() < 0.8) {
      const x = random() * 13,
        y = random() * 13;
      setPixel(x, y, [128, 124, 118]);
      setPixel(x + 1, y, [110, 106, 100]);
      setPixel(x, y + 1, [96, 92, 88]);
    }
  }, 100 + variant)
);
TILE_TEXTURES[STONE] = [0, 1, 2, 3, 4, 5, 6, 7].map(variant =>
  makeTexture((setPixel, random) => stoneFill(setPixel, random, STONE_C), 200 + variant)
);
TILE_TEXTURES[GOLD] = [0, 1, 2, 3].map(variant =>
  makeTexture((setPixel, random) => {
    stoneFill(setPixel, random, STONE_C);
    cluster(
      setPixel,
      random,
      [
        [244, 203, 78],
        [176, 124, 32],
        [255, 243, 170],
      ],
      3
    );
  }, 300 + variant)
);
TILE_TEXTURES[DIAMOND] = [0, 1, 2, 3].map(variant =>
  makeTexture((setPixel, random) => {
    stoneFill(setPixel, random, [92, 94, 106]);
    cluster(
      setPixel,
      random,
      [
        [96, 234, 250],
        [28, 150, 196],
        [236, 255, 255],
      ],
      3
    );
  }, 400 + variant)
);
TILE_TEXTURES[BEDROCK] = [0, 1, 2, 3].map(variant =>
  makeTexture((setPixel, random) => {
    for (let y = 0; y < TILE_SIZE; y += 2)
      for (let x = 0; x < TILE_SIZE; x += 2) {
        const color =
          random() < 0.2 ? [60, 56, 68] : random() < 0.3 ? [24, 22, 29] : varyColor(BED_C, random, 4);
        setPixel(x, y, color);
        setPixel(x + 1, y, color);
        setPixel(x, y + 1, color);
        setPixel(x + 1, y + 1, brighten(color, -4));
      }
  }, 500 + variant)
);
TILE_TEXTURES[PRESSURE_PLATE] = [0, 1, 2, 3, 4, 5, 6, 7].map(variant =>
  makeTexture((setPixel, random) => {
    stoneFill(setPixel, random, STONE_C);
    for (let x = 2; x < 14; x++) setPixel(x, 3, brighten(STONE_C, -17));
    setPixel(2, 1, brighten(STONE_C, -14));
    setPixel(2, 2, brighten(STONE_C, -14));
    setPixel(13, 1, brighten(STONE_C, -14));
    setPixel(13, 2, brighten(STONE_C, -14));
  }, 200 + variant)
);
function trapTex(dir) {
  return makeTexture(
    (setPixel, random) => {
      const base = [86, 88, 98];
      stoneFill(setPixel, random, base);
      for (let i = 0; i < TILE_SIZE; i++) {
        setPixel(i, 0, brighten(base, 18));
        setPixel(0, i, brighten(base, 14));
        setPixel(i, 15, brighten(base, -30));
        setPixel(15, i, brighten(base, -24));
      }
      for (let y = 4; y < 12; y++) for (let x = 4; x < 12; x++) setPixel(x, y, brighten(base, -12));
      setPixel(6, 6, [30, 26, 28]);
      setPixel(9, 6, [30, 26, 28]);
      setPixel(7, 9, [30, 26, 28]);
      setPixel(8, 9, [30, 26, 28]);
      const holeX = dir < 0 ? 0 : 12;
      for (let y = 6; y < 10; y++) for (let x = holeX; x < holeX + 4; x++) setPixel(x, y, [12, 10, 12]);
    },
    600 + (dir > 0 ? 1 : 0)
  );
}
TILE_TEXTURES[TRAP_LEFT] = [trapTex(-1)];
TILE_TEXTURES[TRAP_RIGHT] = [trapTex(1)];
TILE_TEXTURES[BRICK] = [0, 1, 2, 3].map(variant =>
  makeTexture((setPixel, random) => brickFill(setPixel, random, SAND_C, [120, 92, 58]), 1000 + variant)
);
TILE_TEXTURES[GLYPH] = [0, 1, 2, 3].map(variant =>
  makeTexture((setPixel, random) => {
    brickFill(setPixel, random, SAND_C, [120, 92, 58]);
    const glyphColor = [92, 66, 38];
    const glyphs = [
      [
        [5, 4],
        [6, 4],
        [7, 4],
        [8, 5],
        [8, 6],
        [7, 7],
        [6, 7],
        [5, 6],
        [6, 9],
        [6, 10],
        [6, 11],
        [5, 10],
        [7, 10],
      ],
      [
        [4, 4],
        [4, 5],
        [4, 6],
        [4, 7],
        [5, 7],
        [6, 7],
        [7, 7],
        [9, 4],
        [10, 5],
        [11, 6],
        [10, 7],
        [9, 8],
        [9, 9],
        [9, 10],
      ],
      [
        [5, 4],
        [6, 4],
        [7, 4],
        [8, 4],
        [9, 4],
        [7, 5],
        [7, 6],
        [7, 7],
        [5, 9],
        [6, 10],
        [7, 10],
        [8, 10],
        [9, 9],
      ],
      [
        [6, 3],
        [7, 3],
        [5, 4],
        [8, 4],
        [5, 5],
        [8, 5],
        [6, 6],
        [7, 6],
        [6, 7],
        [7, 7],
        [4, 9],
        [5, 9],
        [9, 9],
        [10, 9],
        [7, 11],
      ],
    ][variant];
    for (const [x, y] of glyphs) setPixel(x, y, glyphColor);
  }, 1100 + variant)
);
TILE_TEXTURES[SHOP_WALL] = [0, 1, 2, 3].map(variant =>
  makeTexture((setPixel, random) => {
    brickFill(setPixel, random, [168, 112, 74], [96, 62, 40]);
    if (variant === 0)
      for (let x = 0; x < TILE_SIZE; x++) {
        setPixel(x, 7, [52, 84, 170]);
        setPixel(x, 8, [214, 170, 60]);
      }
  }, 1200 + variant)
);
TILE_TEXTURES[GRANITE] = [0, 1, 2, 3, 4, 5, 6, 7].map(variant =>
  makeTexture((setPixel, random) => {
    stoneFill(setPixel, random, GRAN_C);
    for (let k = 0; k < 14; k++)
      setPixel(random() * TILE_SIZE, random() * TILE_SIZE, random() < 0.5 ? [150, 104, 112] : [34, 32, 40]);
    for (let k = 0; k < 4; k++) setPixel(random() * TILE_SIZE, random() * TILE_SIZE, [200, 196, 206]);
  }, 1300 + variant)
);
const BACKGROUND_TEXTURES = [0, 1, 2, 3].map(variant =>
  makeTexture((setPixel, random) => {
    const base = [34, 27, 25];
    for (let y = 0; y < TILE_SIZE; y++)
      for (let x = 0; x < TILE_SIZE; x++) setPixel(x, y, varyColor(base, random, 4));
    for (let k = 0; k < 10; k++) setPixel(random() * TILE_SIZE, random() * TILE_SIZE, [26, 20, 19]);
    for (let x = 0; x < TILE_SIZE; x++)
      if (random() < 0.5) setPixel(x, (variant * 5) % TILE_SIZE, [29, 23, 21]);
  }, 700 + variant)
);
// biome palettes: earthen (default), scorching and frozen layers share shapes but not colours
function biomeSet(dirtColor, stoneColor, graniteColor, speck, seed) {
  return {
    [DIRT]: [0, 1, 2, 3, 4, 5, 6, 7].map(variant =>
      makeTexture((setPixel, random) => {
        for (let y = 0; y < TILE_SIZE; y++)
          for (let x = 0; x < TILE_SIZE; x++) setPixel(x, y, varyColor(dirtColor, random, 7));
        for (let k = 0; k < 22; k++)
          setPixel(
            random() * TILE_SIZE,
            random() * TILE_SIZE,
            random() < 0.5 ? brighten(dirtColor, -24) : brighten(dirtColor, 20)
          );
        for (let k = 0; k < 4; k++) setPixel(random() * TILE_SIZE, random() * TILE_SIZE, speck);
      }, seed + variant)
    ),
    [STONE]: [0, 1, 2, 3, 4, 5, 6, 7].map(variant =>
      makeTexture((setPixel, random) => stoneFill(setPixel, random, stoneColor), seed + 10 + variant)
    ),
    [GRANITE]: [0, 1, 2, 3, 4, 5, 6, 7].map(variant =>
      makeTexture(
        (setPixel, random) => {
          stoneFill(setPixel, random, graniteColor);
          for (let k = 0; k < 10; k++) setPixel(random() * TILE_SIZE, random() * TILE_SIZE, speck);
          for (let k = 0; k < 8; k++)
            setPixel(random() * TILE_SIZE, random() * TILE_SIZE, brighten(graniteColor, -30));
        },
        seed + 20 + variant
      )
    ),
    [PRESSURE_PLATE]: [0, 1, 2, 3, 4, 5, 6, 7].map(variant =>
      makeTexture(
        (setPixel, random) => {
          stoneFill(setPixel, random, stoneColor);
          for (let x = 2; x < 14; x++) setPixel(x, 3, brighten(stoneColor, -17));
          setPixel(2, 1, brighten(stoneColor, -14));
          setPixel(2, 2, brighten(stoneColor, -14));
          setPixel(13, 1, brighten(stoneColor, -14));
          setPixel(13, 2, brighten(stoneColor, -14));
        },
        seed + 10 + variant
      )
    ),
  };
}
const BIOME_TILE_TEXTURES = {
  normal: {
    [DIRT]: TILE_TEXTURES[DIRT],
    [STONE]: TILE_TEXTURES[STONE],
    [GRANITE]: TILE_TEXTURES[GRANITE],
    [PRESSURE_PLATE]: TILE_TEXTURES[PRESSURE_PLATE],
  },
  hot: biomeSet([150, 76, 48], [98, 72, 68], [58, 40, 42], [255, 150, 60], 2000),
  cold: biomeSet([100, 98, 112], [122, 140, 162], [72, 86, 108], [236, 244, 255], 2100),
  moss: biomeSet([64, 78, 44], [92, 108, 90], [60, 72, 62], [150, 210, 90], 2700),
  shroom: biomeSet([82, 66, 96], [92, 94, 120], [62, 56, 84], [210, 150, 255], 2800),
};
const bgSet = (base, seed) =>
  [0, 1, 2, 3].map(variant =>
    makeTexture((setPixel, random) => {
      for (let y = 0; y < TILE_SIZE; y++)
        for (let x = 0; x < TILE_SIZE; x++) setPixel(x, y, varyColor(base, random, 4));
      for (let k = 0; k < 10; k++) setPixel(random() * TILE_SIZE, random() * TILE_SIZE, brighten(base, -8));
      for (let x = 0; x < TILE_SIZE; x++)
        if (random() < 0.5) setPixel(x, (variant * 5) % TILE_SIZE, brighten(base, -5));
    }, seed + variant)
  );
TILE_TEXTURES[ICE] = [0, 1].map(variant =>
  makeTexture((setPixel, random) => {
    for (let y = 0; y < TILE_SIZE; y++)
      for (let x = 0; x < TILE_SIZE; x++) setPixel(x, y, varyColor([168, 212, 238], random, 6));
    for (let k = 0; k < 3; k++) {
      let x = random() * TILE_SIZE,
        y = random() * TILE_SIZE;
      for (let j = 0; j < 6; j++) {
        setPixel(x, y, [236, 250, 255]);
        x++;
        y--;
      }
    }
    for (let k = 0; k < 6; k++) setPixel(random() * TILE_SIZE, random() * TILE_SIZE, [120, 170, 214]);
  }, 2200 + variant)
);
TILE_TEXTURES[VAULT] = [0, 1, 2, 3].map(variant =>
  makeTexture((setPixel, random) => {
    for (let y = 0; y < TILE_SIZE; y++)
      for (let x = 0; x < TILE_SIZE; x++) {
        const edge = x === 0 || y === 0,
          isEdge = x === TILE_SIZE - 1 || y === TILE_SIZE - 1;
        setPixel(x, y, edge ? [92, 98, 110] : isEdge ? [30, 32, 40] : varyColor([58, 62, 72], random, 4));
      }
    for (const [x, y] of [
      [2, 2],
      [13, 2],
      [2, 13],
      [13, 13],
    ]) {
      setPixel(x, y, [150, 156, 168]);
      setPixel(x + 1, y + 1, [24, 26, 32]);
    }
    if (variant === 1) for (let x = 4; x < 12; x++) setPixel(x, 8, [44, 46, 56]);
  }, 1700 + variant)
);
TILE_TEXTURES[VAULT_DOOR] = [0, 1, 2, 3].map(variant =>
  makeTexture((setPixel, random) => {
    for (let y = 0; y < TILE_SIZE; y++)
      for (let x = 0; x < TILE_SIZE; x++) {
        setPixel(x, y, varyColor([74, 66, 52], random, 4));
        if (x % 4 === 0) setPixel(x, y, [44, 38, 30]);
      }
    for (let x = 0; x < TILE_SIZE; x++) {
      setPixel(x, 0, [120, 108, 80]);
      setPixel(x, TILE_SIZE - 1, [30, 26, 20]);
    }
    for (let y = 3; y < TILE_SIZE; y += 6)
      for (let x = 1; x < TILE_SIZE; x += 4) setPixel(x, y, [170, 150, 90]);
    setPixel(7, 7, [200, 160, 60]);
    setPixel(8, 7, [200, 160, 60]);
    setPixel(7, 8, [140, 110, 40]);
    setPixel(8, 8, [140, 110, 40]);
  }, 1800 + variant)
);
TILE_TEXTURES[SAND] = [0, 1, 2, 3].map(variant =>
  makeTexture((setPixel, random) => {
    const base = [208, 184, 134];
    for (let y = 0; y < TILE_SIZE; y++)
      for (let x = 0; x < TILE_SIZE; x++) setPixel(x, y, varyColor(base, random, 6));
    for (let k = 0; k < 26; k++)
      setPixel(
        random() * TILE_SIZE,
        random() * TILE_SIZE,
        random() < 0.5 ? [182, 158, 110] : [228, 208, 160]
      );
    for (let k = 0; k < 4; k++) {
      const x = random() * TILE_SIZE,
        y = random() * TILE_SIZE;
      setPixel(x, y, [150, 130, 96]);
    }
    for (let x = 0; x < TILE_SIZE; x++)
      if (random() < 0.4) setPixel(x, (variant * 4 + 7) % TILE_SIZE, [196, 170, 122]);
  }, 3300 + variant)
);
const SNOW_TEXTURES = [0, 1, 2, 3].map(variant => {
  const canvas = makeCanvas(TILE_SIZE, 5),
    context = canvas.getContext('2d'),
    random = mulberry32(2300 + variant);
  for (let x = 0; x < TILE_SIZE; x++) {
    const h = 2 + ((random() * 3) | 0);
    for (let y = 0; y < h; y++) {
      context.fillStyle = y === 0 ? '#ffffff' : random() < 0.5 ? '#e6f0fa' : '#cfdcec';
      context.fillRect(x, y, 1, 1);
    }
  }
  return canvas;
});
const ASH_TEXTURES = [0, 1, 2, 3].map(variant => {
  const canvas = makeCanvas(TILE_SIZE, 3),
    context = canvas.getContext('2d'),
    random = mulberry32(2400 + variant);
  for (let x = 0; x < TILE_SIZE; x++) {
    const h = 1 + ((random() * 2) | 0);
    for (let y = 0; y < h; y++) {
      context.fillStyle = random() < 0.12 ? '#ff8a3a' : random() < 0.5 ? '#3a2620' : '#4a3028';
      context.fillRect(x, y, 1, 1);
    }
  }
  return canvas;
});
const BIOME_BACKGROUNDS = {
  normal: BACKGROUND_TEXTURES,
  hot: bgSet([46, 24, 20], 2500),
  cold: bgSet([24, 30, 42], 2600),
  moss: bgSet([22, 32, 20], 2900),
  shroom: bgSet([30, 22, 40], 3000),
};
const MOSSB = [0, 1, 2, 3].map(variant => {
  const canvas = makeCanvas(TILE_SIZE, 6),
    context = canvas.getContext('2d'),
    random = mulberry32(3100 + variant);
  for (let x = 0; x < TILE_SIZE; x++) {
    const h = 3 + ((random() * 3) | 0);
    for (let y = 0; y < h; y++) {
      context.fillStyle = y === 0 ? '#6aa63c' : random() < 0.5 ? '#4a7a2e' : '#3a6224';
      context.fillRect(x, y, 1, 1);
    }
  }
  return canvas;
});
const MYCELIUM_TEXTURES = [0, 1, 2, 3].map(variant => {
  const canvas = makeCanvas(TILE_SIZE, 4),
    context = canvas.getContext('2d'),
    random = mulberry32(3200 + variant);
  for (let x = 0; x < TILE_SIZE; x++) {
    if (random() < 0.6) {
      context.fillStyle = random() < 0.5 ? '#d8c8f0' : '#a888d8';
      context.fillRect(x, 0, 1, 1 + ((random() * 2) | 0));
    }
    if (random() < 0.08) {
      context.fillStyle = '#f0e0ff';
      context.fillRect(x, 0, 1, 1);
    }
  }
  return canvas;
});
const BRICK_BACKGROUNDS = [0, 1].map(variant =>
  makeTexture((setPixel, random) => brickFill(setPixel, random, [70, 52, 34], [46, 34, 22]), 1400 + variant)
);
const MOSS_TEXTURES = [0, 1, 2, 3].map(variant => {
  const canvas = makeCanvas(TILE_SIZE, 4),
    context = canvas.getContext('2d'),
    random = mulberry32(800 + variant);
  for (let x = 0; x < TILE_SIZE; x++) {
    const h = 1 + ((random() * 3) | 0);
    for (let y = 0; y < h; y++) {
      context.fillStyle = y === 0 ? '#5d7a3a' : random() < 0.5 ? '#4a6230' : '#3e522a';
      context.fillRect(x, y, 1, 1);
    }
  }
  return canvas;
});
const GRASS = [0, 1, 2, 3].map(variant => {
  const canvas = makeCanvas(TILE_SIZE, 6),
    context = canvas.getContext('2d'),
    random = mulberry32(850 + variant);
  for (let x = 0; x < TILE_SIZE; x++) {
    const h = 2 + ((random() * 3) | 0);
    for (let y = 0; y < h; y++) {
      context.fillStyle = y === 0 ? '#8ab84a' : random() < 0.5 ? '#6a9a38' : '#4f7a2a';
      context.fillRect(x, y, 1, 1);
    }
    if (random() < 0.3) {
      context.fillStyle = '#9ac85a';
      context.fillRect(x, 0, 1, 1);
    }
  }
  return canvas;
});
const CRACK = [1, 2, 3].map(stage => {
  const canvas = makeCanvas(TILE_SIZE, TILE_SIZE),
    context = canvas.getContext('2d'),
    random = mulberry32(900 + stage);
  context.fillStyle = 'rgba(10,8,10,.75)';
  for (let k = 0; k < stage * 2; k++) {
    let x = 8,
      y = 8,
      dx = random() < 0.5 ? -1 : 1,
      dy = random() < 0.5 ? -1 : 1;
    for (let j = 0; j < 3 + stage * 2; j++) {
      context.fillRect(x, y, 1, 1);
      x += random() < 0.6 ? dx : 0;
      y += random() < 0.6 ? dy : 0;
    }
  }
  return canvas;
});
const WEB_TEXTURES = [null, 1, 2, 3].map(variant => {
  if (!variant) return null;
  const canvas = makeCanvas(TILE_SIZE, TILE_SIZE),
    context = canvas.getContext('2d');
  context.strokeStyle = 'rgba(230,232,240,.55)';
  context.lineWidth = 0.6;
  const cornerX = variant === 2 ? TILE_SIZE : 0,
    cornerY = 0;
  if (variant === 3) {
    for (let i = 0; i < 5; i++) {
      context.beginPath();
      context.moveTo(i * 4, 0);
      context.quadraticCurveTo(8, 10, 16 - i * 4, 0);
      context.stroke();
    }
    context.beginPath();
    context.moveTo(0, 4);
    context.quadraticCurveTo(8, 14, 16, 4);
    context.stroke();
    context.beginPath();
    context.moveTo(8, 0);
    context.lineTo(8, 12);
    context.stroke();
    return canvas;
  }
  for (let attempt = 0; attempt < 5; attempt++) {
    const ang = (variant === 1 ? 0 : Math.PI / 2) + (attempt * Math.PI) / 8;
    context.beginPath();
    context.moveTo(cornerX, cornerY);
    context.lineTo(cornerX + Math.cos(ang) * 17, cornerY + Math.sin(ang) * 17);
    context.stroke();
  }
  for (let radius = 4; radius <= 16; radius += 4) {
    context.beginPath();
    context.arc(
      cornerX,
      cornerY,
      radius,
      variant === 1 ? 0 : Math.PI / 2,
      variant === 1 ? Math.PI / 2 : Math.PI
    );
    context.stroke();
  }
  return canvas;
});

/* =========================================================== icons */
function pixIcon(draw, size = 16) {
  const canvas = makeCanvas(size, size),
    context = canvas.getContext('2d');
  const paint = (x, y, w, h, color) => {
    context.fillStyle = color;
    context.fillRect(x, y, w, h);
  };
  draw(paint, context);
  return canvas.toDataURL();
}
const ICON = {};
(function buildIcons() {
  const pick = (head, highlight) => paint => {
    for (let i = 0; i < 9; i++) {
      paint(3 + i, 13 - i, 1, 1, '#8a5f34');
      paint(4 + i, 13 - i, 1, 1, '#5e3c1c');
    }
    for (const [x, y] of [
      [4, 4],
      [5, 3],
      [6, 2],
      [7, 2],
      [8, 2],
      [9, 3],
      [10, 3],
      [11, 4],
      [12, 5],
      [12, 6],
      [13, 7],
      [13, 8],
    ])
      paint(x, y, 1, 1, head);
    paint(6, 2, 2, 1, highlight);
    paint(12, 5, 1, 1, highlight);
  };
  ICON.pick = pixIcon(pick('#9aa3ad', '#d6dde3'));
  ICON.pick2 = pixIcon(pick('#43c9e6', '#c8fbff'));
  const drill = (body, tip) => paint => {
    paint(2, 6, 7, 5, body);
    paint(2, 6, 7, 1, '#c8d0d8');
    paint(3, 11, 2, 3, '#3a3236');
    paint(4, 8, 2, 1, '#d24a2e');
    paint(9, 6, 2, 5, tip);
    paint(11, 7, 2, 3, tip);
    paint(13, 8, 2, 1, tip);
    paint(10, 7, 1, 1, '#555');
    paint(12, 8, 1, 1, '#555');
  };
  ICON.drill = pixIcon(drill('#5e6670', '#b9c3cc'));
  ICON.drill2 = pixIcon(drill('#7a5a20', '#f2c84b'));
  ICON.fez = pixIcon(paint => {
    paint(5, 4, 6, 9, '#b8322a');
    paint(4, 12, 8, 1, '#8a1e18');
    paint(6, 3, 4, 1, '#b8322a');
    paint(10, 4, 1, 9, '#d85a4a');
    paint(4, 4, 1, 6, '#1a1410');
    paint(4, 10, 1, 1, '#d6b04a');
  });
  ICON.dye = pixIcon(paint => {
    paint(4, 6, 8, 8, '#8a6a44');
    paint(5, 5, 6, 1, '#a8845a');
    paint(6, 3, 4, 2, '#6a4a2a');
    paint(5, 8, 2, 2, '#b8322a');
    paint(8, 8, 2, 2, '#2f4470');
    paint(6, 11, 2, 2, '#c99a2a');
    paint(9, 11, 2, 2, '#3c6a34');
  });
  ICON.m_fiber = pixIcon(paint => {
    for (let i = 0; i < 4; i++) {
      paint(4 + i * 2, 3 + i, 1, 10 - i, '#5f8a40');
      paint(5 + i * 2, 4, 1, 9, '#7aa652');
    }
    paint(3, 11, 10, 2, '#c8b070');
  });
  ICON.m_wood = pixIcon(paint => {
    paint(2, 6, 12, 5, '#7a5230');
    paint(2, 6, 12, 1, '#9a6a3a');
    paint(12, 6, 2, 5, '#c49a62');
    paint(12, 7, 1, 3, '#8a6a44');
    paint(4, 8, 5, 1, '#5e3e22');
  });
  ICON.m_silk = pixIcon(paint => {
    for (let i = 0; i < 5; i++) paint(3 + i * 2, 3, 1, 10, 'rgba(230,232,240,.85)');
    for (let j = 0; j < 4; j++) paint(3, 4 + j * 3, 9, 1, 'rgba(230,232,240,.6)');
  });
  ICON.m_bone = pixIcon(paint => {
    paint(4, 7, 8, 2, '#efe8d8');
    paint(2, 6, 3, 2, '#efe8d8');
    paint(2, 8, 3, 2, '#efe8d8');
    paint(11, 6, 3, 2, '#efe8d8');
    paint(11, 8, 3, 2, '#efe8d8');
    paint(4, 9, 8, 1, '#c8bfa8');
  });
  ICON.m_scrap = pixIcon(paint => {
    paint(3, 8, 6, 4, '#8f99a3');
    paint(7, 5, 5, 4, '#6b747d');
    paint(4, 8, 2, 1, '#c8d0d8');
    paint(9, 10, 3, 2, '#a0522d');
    paint(5, 11, 2, 1, '#5e6670');
  });
  ICON.m_powder = pixIcon(paint => {
    paint(4, 9, 8, 4, '#d8d0c0');
    paint(5, 8, 6, 1, '#d8d0c0');
    paint(6, 7, 4, 1, '#e8e2d4');
    paint(4, 12, 8, 1, '#a89c86');
    paint(7, 9, 1, 1, '#fff');
  });
  ICON.m_spores = pixIcon(paint => {
    paint(7, 8, 2, 6, '#e8e0d0');
    paint(4, 5, 8, 3, '#58e0d0');
    paint(5, 4, 6, 1, '#7fe8d8');
    paint(6, 5, 1, 1, '#fff');
    paint(3, 3, 1, 1, '#7fe8d8');
    paint(12, 4, 1, 1, '#7fe8d8');
  });
  ICON.torch = pixIcon(paint => {
    paint(7, 7, 2, 8, '#5a3a20');
    paint(6, 4, 4, 4, '#ffb347');
    paint(7, 2, 2, 3, '#fff1b0');
  });
  ICON.ladder = pixIcon(paint => {
    paint(4, 1, 2, 14, '#7a5230');
    paint(10, 1, 2, 14, '#7a5230');
    for (let y = 3; y < 15; y += 4) paint(5, y, 6, 2, '#9a6a3a');
  });
  ICON.bandage = pixIcon(paint => {
    paint(3, 5, 10, 6, '#efe8dc');
    paint(3, 5, 10, 1, '#fff');
    paint(7, 6, 2, 4, '#e2483d');
    paint(6, 7, 4, 2, '#e2483d');
  });
  ICON.stew = pixIcon(paint => {
    paint(3, 8, 10, 5, '#5e6670');
    paint(2, 7, 12, 2, '#7a828c');
    paint(4, 8, 8, 1, '#c98a4a');
    paint(6, 4, 1, 3, 'rgba(220,220,220,.6)');
    paint(9, 3, 1, 3, 'rgba(220,220,220,.5)');
  });
  ICON.meal_fried = pixIcon(paint => {
    paint(2, 9, 12, 3, '#5e6670');
    paint(1, 9, 1, 2, '#7a828c');
    paint(14, 10, 2, 1, '#3a3236');
    for (const [x, color] of [
      [3, '#d83a2a'],
      [6, '#c06a3a'],
      [9, '#d83a2a'],
      [11, '#c06a3a'],
    ]) {
      paint(x, 7, 3, 2, color);
      paint(x + 1, 6, 1, 1, '#efe8dc');
    }
    paint(5, 3, 1, 3, 'rgba(220,220,220,.5)');
    paint(9, 2, 1, 3, 'rgba(220,220,220,.4)');
  });
  ICON.meal_pie = pixIcon(paint => {
    paint(2, 8, 12, 5, '#c49a52');
    paint(1, 8, 14, 1, '#e0b870');
    paint(3, 9, 10, 3, '#3a3a8a');
    for (let x = 3; x < 13; x += 3) paint(x, 9, 2, 1, '#e0b870');
    paint(4, 10, 1, 1, '#6a6ad8');
    paint(9, 11, 1, 1, '#6a6ad8');
    paint(2, 13, 12, 1, '#8a6a3a');
  });
  ICON.meal_kukko = pixIcon(paint => {
    paint(3, 6, 10, 7, '#5a3a20');
    paint(2, 7, 12, 5, '#5a3a20');
    paint(4, 5, 8, 1, '#6b4426');
    paint(4, 6, 7, 1, '#8a5a30');
    paint(5, 8, 3, 1, '#7a4a28');
    paint(9, 10, 2, 1, '#7a4a28');
    paint(3, 13, 10, 1, '#3a2614');
  });
  ICON.campfireI = pixIcon(paint => {
    paint(2, 12, 12, 2, '#6a6c77');
    paint(3, 10, 10, 2, '#5a3a20');
    paint(6, 5, 4, 5, '#ff8a2a');
    paint(7, 3, 2, 3, '#ffcf5a');
    paint(7, 6, 2, 3, '#fff1b0');
  });
  ICON.coffeeI = pixIcon(paint => {
    paint(3, 6, 9, 8, '#3a3236');
    paint(3, 6, 9, 1, '#6a6470');
    paint(12, 8, 2, 4, '#3a3236');
    paint(2, 5, 4, 1, '#3a3236');
    paint(5, 2, 1, 3, 'rgba(220,220,220,.6)');
    paint(8, 1, 1, 3, 'rgba(220,220,220,.5)');
    paint(5, 9, 5, 1, '#8a5a30');
  });
  ICON.m_beans = pixIcon(paint => {
    for (const [x, y] of [
      [3, 6],
      [8, 4],
      [6, 9],
      [10, 9],
    ]) {
      paint(x, y, 4, 3, '#6b3a1a');
      paint(x + 1, y + 1, 2, 1, '#2a1408');
    }
  });
  ICON.blueprint = pixIcon(paint => {
    paint(2, 3, 12, 10, '#3d5fb8');
    paint(2, 3, 12, 1, '#6a8ad8');
    paint(4, 5, 6, 1, '#cfdcf0');
    paint(4, 7, 4, 1, '#cfdcf0');
    paint(9, 8, 3, 3, '#cfdcf0');
    paint(10, 9, 1, 1, '#3d5fb8');
  });
  ICON.none = pixIcon(paint => {
    for (let i = 3; i < 13; i += 2) {
      paint(i, i, 1, 1, '#5a4f55');
      paint(15 - i, i, 1, 1, '#5a4f55');
    }
  });
  ICON.whip = pixIcon((paint, context) => {
    context.strokeStyle = '#8a5f34';
    context.lineWidth = 1.5;
    context.beginPath();
    context.arc(9, 8, 4.5, 0, Math.PI * 1.7);
    context.stroke();
    context.beginPath();
    context.arc(9, 8, 2.2, 0, Math.PI * 1.8);
    context.stroke();
    paint(2, 11, 4, 2, '#4b3628');
    paint(1, 12, 2, 2, '#2a1e16');
  });
  ICON.gun = pixIcon(paint => {
    paint(3, 6, 12, 2, '#3d3f48');
    paint(3, 6, 12, 1, '#7a7e8a');
    paint(1, 7, 5, 4, '#7a4a24');
    paint(1, 8, 2, 4, '#5e3618');
    paint(7, 8, 2, 2, '#2a2228');
    paint(8, 8, 4, 1, '#3d3f48');
  });
  ICON.bow = pixIcon((paint, context) => {
    context.strokeStyle = '#8a5f34';
    context.lineWidth = 2;
    context.beginPath();
    context.arc(4, 8, 8, -1.2, 1.2);
    context.stroke();
    context.strokeStyle = '#d8d0bc';
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(7, 1);
    context.lineTo(7, 15);
    context.stroke();
    paint(3, 7, 11, 1, '#b58b4c');
    paint(13, 6, 2, 3, '#b9c3cc');
    paint(2, 6, 2, 1, '#e6e0d0');
    paint(2, 8, 2, 1, '#e6e0d0');
  });
  ICON.xbow = pixIcon(paint => {
    paint(1, 7, 12, 2, '#7a4a24');
    paint(1, 8, 4, 4, '#5e3618');
    paint(10, 2, 2, 12, '#5e6670');
    paint(10, 2, 2, 1, '#b9c3cc');
    paint(4, 7, 10, 1, '#b58b4c');
    paint(13, 6, 2, 3, '#b9c3cc');
  });
  ICON.pistol = pixIcon(paint => {
    paint(3, 5, 10, 3, '#3d3f48');
    paint(3, 5, 10, 1, '#7a7e8a');
    paint(3, 8, 4, 6, '#5e3618');
    paint(4, 9, 2, 4, '#7a4a24');
    paint(7, 8, 2, 2, '#2a2228');
    paint(12, 4, 1, 1, '#7a7e8a');
  });
  ICON.rod = pixIcon((paint, context) => {
    context.strokeStyle = '#8a5f34';
    context.lineWidth = 1.3;
    context.beginPath();
    context.moveTo(2, 14);
    context.lineTo(13, 2);
    context.stroke();
    context.fillStyle = '#5e6670';
    context.beginPath();
    context.arc(5, 11, 2, 0, 7);
    context.fill();
    context.strokeStyle = '#d8d0bc';
    context.lineWidth = 0.6;
    context.beginPath();
    context.moveTo(13, 2);
    context.lineTo(13, 11);
    context.stroke();
    paint(12, 11, 3, 2, '#e2483d');
    paint(12, 12, 3, 1, '#fff');
  });
  ICON.arrows = pixIcon(paint => {
    for (let k = 0; k < 3; k++) {
      for (let i = 0; i < 9; i++) paint(3 + i + k * 2, 13 - i, 1, 1, '#b58b4c');
      paint(12 + k * 2, 3, 2, 2, '#b9c3cc');
      paint(2 + k * 2, 13, 2, 1, '#e6e0d0');
    }
  });
  ICON.bomb = pixIcon((paint, context) => {
    context.fillStyle = '#1d1d24';
    context.beginPath();
    context.arc(7, 9.5, 5, 0, 7);
    context.fill();
    paint(5, 7, 2, 2, '#6b6b78');
    paint(10, 3, 2, 3, '#b58b4c');
    paint(11, 1, 3, 2, '#ffb347');
    paint(12, 1, 1, 1, '#fff3aa');
  });
  ICON.rope = pixIcon((paint, context) => {
    context.strokeStyle = '#b58b4c';
    context.lineWidth = 2;
    context.beginPath();
    context.ellipse(8, 8, 5.5, 5, 0, 0, 7);
    context.stroke();
    context.strokeStyle = '#8a6532';
    context.lineWidth = 1.4;
    context.beginPath();
    context.ellipse(8, 8, 2.5, 2.2, 0, 0, 7);
    context.stroke();
  });
  ICON.heart = pixIcon(paint => {
    const heartRows = ['.XX..XX.', 'XXXXXXXX', 'XXXXXXXX', 'XXXXXXXX', '.XXXXXX.', '..XXXX..', '...XX...'];
    heartRows.forEach((row, y) =>
      [...row].forEach((cell, x) => {
        if (cell === 'X') paint(x * 1.5 + 2, y * 1.5 + 3, 2, 2, '#e2483d');
      })
    );
    paint(4, 4, 2, 2, '#ff9a8a');
  });
  ICON.fuel = pixIcon(paint => {
    paint(3, 4, 10, 11, '#c0392b');
    paint(3, 4, 10, 1, '#e8604f');
    paint(5, 2, 5, 2, '#7a1f16');
    paint(11, 2, 2, 3, '#d4d4d4');
    paint(5, 7, 6, 6, '#a32f22');
    paint(6, 8, 4, 4, '#c0392b');
  });
  ICON.ammo = pixIcon(paint => {
    for (let i = 0; i < 3; i++) {
      paint(3 + i * 4, 4, 3, 7, '#c0392b');
      paint(3 + i * 4, 4, 3, 1, '#e8604f');
      paint(3 + i * 4, 11, 3, 3, '#d9b04a');
    }
  });
  ICON.lamp = pixIcon(paint => {
    paint(3, 7, 10, 4, '#e8b32c');
    paint(2, 10, 12, 2, '#b8861a');
    paint(5, 6, 6, 1, '#f3c84a');
    paint(10, 7, 3, 2, '#fff6c0');
    paint(13, 6, 2, 1, '#fff6c0');
    paint(13, 9, 2, 1, '#fff6c0');
    paint(14, 7, 2, 1, '#fff6c0');
  });
  ICON.spring = pixIcon(paint => {
    paint(3, 3, 6, 7, '#6b4426');
    paint(3, 9, 10, 2, '#4b2e18');
    for (let i = 0; i < 3; i++) paint(4 + (i % 2), 11 + i, 8, 1, '#b9c3cc');
  });
  ICON.soft = pixIcon(paint => {
    paint(3, 3, 6, 7, '#6b4426');
    paint(3, 9, 10, 2, '#4b2e18');
    paint(2, 11, 12, 3, '#efe8dc');
    paint(3, 11, 2, 1, '#fff');
  });
  ICON.mask = pixIcon(paint => {
    paint(1, 6, 14, 4, '#3d5fb8');
    paint(3, 5, 4, 6, '#c8f0ff');
    paint(9, 5, 4, 6, '#c8f0ff');
    paint(3, 5, 1, 1, '#fff');
    paint(9, 5, 1, 1, '#fff');
    paint(7, 7, 2, 2, '#26407e');
  });
  ICON.stone = pixIcon((paint, context) => {
    context.fillStyle = '#7a7c87';
    context.beginPath();
    context.ellipse(8, 9, 5.5, 4.5, -0.3, 0, 7);
    context.fill();
    paint(5, 6, 3, 2, '#a8aab4');
    paint(9, 11, 3, 1, '#5a5c66');
  });
  ICON.compass = pixIcon((paint, context) => {
    context.fillStyle = '#b8861a';
    context.beginPath();
    context.arc(8, 8, 6.5, 0, 7);
    context.fill();
    context.fillStyle = '#efe4d2';
    context.beginPath();
    context.arc(8, 8, 5, 0, 7);
    context.fill();
    paint(7, 3, 2, 5, '#c0392b');
    paint(7, 8, 2, 5, '#3a3236');
    paint(7, 7, 2, 2, '#222');
  });
})();
