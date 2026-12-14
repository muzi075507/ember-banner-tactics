// Unit classes, terrain and the three campaign maps of Ember Banner.
// Terrain: '.' plain, 'F' forest (cover: -3 damage taken, costs 2 to enter),
// 'H' hill (+1 attack range, costs 2), '~' river (impassable),
// 'B' bridge over the river, 'R' ruins (cover like forest).

export const CLASSES = {
  knight: { name: 'Knight', glyph: '♞', hp: 34, move: 4, range: [1, 1], atk: 11, color: '#e8b64c', blurb: 'Armoured front line. Hits hard up close.' },
  archer: { name: 'Archer', glyph: '➶', hp: 22, move: 4, range: [2, 3], atk: 9,  color: '#7fd08a', blurb: 'Shoots over the front line, useless adjacent.' },
  mage:   { name: 'Mage',   glyph: '✦', hp: 20, move: 3, range: [1, 2], atk: 13, color: '#b48ce8', blurb: 'Glass cannon. Ignores forest cover.' },
  cleric: { name: 'Cleric', glyph: '✚', hp: 24, move: 4, range: [1, 2], atk: 5, heal: 12, color: '#f2ede4', blurb: 'Click a wounded ally in range to heal.' },
  brute:  { name: 'Brute',  glyph: '♟', hp: 30, move: 3, range: [1, 1], atk: 10, color: '#e86a5a', blurb: 'Slow, heavy, angry.' },
  stinger:{ name: 'Stinger',glyph: '♝', hp: 20, move: 5, range: [1, 1], atk: 8,  color: '#e88ab0', blurb: 'Fast flanker. Watch your archer.' },
  hexer:  { name: 'Hexer',  glyph: '♜', hp: 22, move: 3, range: [2, 3], atk: 10, color: '#8a6ae8', blurb: 'Curses from the back rank.' },
  warchief:{ name: 'Warchief', glyph: '♚', hp: 52, move: 3, range: [1, 1], atk: 14, color: '#ffcf5a', blurb: 'The banner falls when he does.' },
};

export const SKILLS = {
  knight: { name: 'Shield Bash', cd: 3, desc: 'Stun an adjacent enemy: it skips its next phase.' },
  archer: { name: 'Piercing Shot', cd: 3, desc: 'Range 2-4, ignores cover, +4 damage.' },
  mage:   { name: 'Ember Nova', cd: 4, desc: 'Blast a tile: full damage to the target, half to neighbours.' },
  cleric: { name: 'Radiance', cd: 4, desc: 'Heal every ally within 2 tiles for 9. Click the cleric.' },
};

export const TERRAIN = {
  '.': { name: 'Plain',  cost: 1, cover: 0 },
  'F': { name: 'Forest', cost: 2, cover: 3 },
  'H': { name: 'Hill',   cost: 2, cover: 0, rangeBonus: 1 },
  '~': { name: 'River',  cost: 99, cover: 0 },
  'B': { name: 'Bridge', cost: 1, cover: 0 },
  'R': { name: 'Ruins',  cost: 1, cover: 3 },
};

export const MAPS = [
  {
    name: 'Map 1 — The Ford',
    intro: 'Raiders hold the far bank. Cross the bridge and break them.',
    rows: [
      '....F..~..F.',
      '.F....H~....',
      '....F..~.F..',
      '..H....B....',
      '....F..~..H.',
      '.F.....~....',
      '....H..~.F..',
      '..F....~....',
      '....F..~..F.',
    ],
    player: [['knight', 1, 4], ['archer', 0, 3], ['mage', 0, 5], ['cleric', 1, 6]],
    enemy: [['brute', 9, 4], ['stinger', 10, 2], ['stinger', 10, 6], ['hexer', 11, 4]],
  },
  {
    name: 'Map 2 — Ruins of Ael',
    intro: 'The ruins give cover. Their hexers know it too.',
    rows: [
      '.F..R....F..',
      '....R..H....',
      '..F....R..F.',
      '.H..F......H',
      '....R..R....',
      '..F....F..F.',
      '.R..H....R..',
      '....F..F....',
      '..F....H..F.',
    ],
    player: [['knight', 1, 4], ['archer', 0, 2], ['mage', 0, 6], ['cleric', 1, 7]],
    enemy: [['brute', 9, 3], ['brute', 9, 5], ['hexer', 11, 2], ['hexer', 11, 6], ['stinger', 10, 4]],
  },
  {
    name: 'Map 3 — The Ember Banner',
    intro: 'The Warchief himself. End this.',
    rows: [
      '..F..H....F.',
      '.F.....F....',
      '....R....H..',
      '.H....F.....',
      '..F...R...F.',
      '.....F......',
      '.F..H....F..',
      '....F..R....',
      '..H....F..F.',
    ],
    player: [['knight', 1, 4], ['archer', 0, 3], ['mage', 0, 5], ['cleric', 1, 6]],
    enemy: [['warchief', 10, 4], ['brute', 9, 2], ['brute', 9, 6], ['hexer', 11, 4], ['stinger', 8, 4], ['stinger', 11, 1]],
  },
  {
    name: 'Map 4 — The Ember Throne',
    intro: 'One last stand before the throne. Spend your skills wisely.',
    rows: [
      '.F...R..F...',
      '....F....H..',
      '..H....R....',
      '.F..~~...F..',
      '....BB..R...',
      '.R..~~....F.',
      '....F...H...',
      '..F....R..F.',
      '.H...F......',
    ],
    player: [['knight', 1, 4], ['archer', 0, 3], ['mage', 0, 5], ['cleric', 1, 6]],
    enemy: [['warchief', 10, 4], ['brute', 8, 3], ['brute', 8, 5], ['hexer', 11, 2], ['hexer', 11, 6], ['stinger', 9, 1], ['stinger', 9, 7]],
  },
];
