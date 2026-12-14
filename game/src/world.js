// Battle rules: movement ranges (Dijkstra over terrain costs), attack
// ranges, damage with cover and counterattacks, healing, the enemy phase
// AI, and campaign progression across the three maps.

import { CLASSES, TERRAIN, MAPS, SKILLS } from './units.js';

export const COLS = 12, ROWS = 9;

export function newCampaign(rng = Math.random) {
  const game = { rng, mapIndex: 0, wins: 0, now: 0, floaters: [], log: [], bonuses: {}, totalTurns: 0, skillArmed: false };
  startMap(game, 0);
  return game;
}

export function startMap(game, index) {
  const map = MAPS[index];
  game.mapIndex = index;
  game.map = map;
  game.turn = 1;
  game.phase = 'player';        // player | enemy | victory | defeat | campaign
  game.selected = null;
  game.reachable = new Map();
  game.units = [];
  let id = 0;
  for (const [cls, x, y] of map.player) {
    const u = makeUnit(id++, cls, 'player', x, y);
    const b = game.bonuses[cls] || 0;           // level-ups from maps already won
    u.maxHp += b * 3; u.hp = u.maxHp; u.atkBonus = b; u.level = 1 + b;
    game.units.push(u);
  }
  for (const [cls, x, y] of map.enemy) game.units.push(makeUnit(id++, cls, 'enemy', x, y));
  game.message = `${map.name}. ${map.intro}`;
  game.log = [`— ${map.name} —`];
}

function makeUnit(id, cls, side, x, y) {
  const c = CLASSES[cls];
  return { id, cls, side, x, y, hp: c.hp, maxHp: c.hp, acted: false, moved: false, flash: 0, dead: false, atkBonus: 0, level: 1, skillReadyTurn: 1, stunned: false };
}

export const tileAt = (game, x, y) => game.map.rows[y][x];
export const unitAt = (game, x, y) => game.units.find(u => !u.dead && u.x === x && u.y === y);
export const alive = (game, side) => game.units.filter(u => !u.dead && u.side === side);
const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

export function rangeOf(game, unit) {
  const c = CLASSES[unit.cls];
  const bonus = TERRAIN[tileAt(game, unit.x, unit.y)].rangeBonus || 0;
  return [c.range[0], c.range[1] + (c.range[1] > 1 ? bonus : 0)];
}

// Dijkstra: every tile the unit can end its move on, with its path cost.
export function computeReachable(game, unit) {
  const budget = CLASSES[unit.cls].move;
  const best = new Map([[`${unit.x},${unit.y}`, 0]]);
  const queue = [[unit.x, unit.y, 0]];
  while (queue.length) {
    queue.sort((a, b) => a[2] - b[2]);
    const [x, y, cost] = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
      const step = TERRAIN[tileAt(game, nx, ny)].cost;
      if (step >= 99) continue;
      const occupant = unitAt(game, nx, ny);
      if (occupant && occupant.side !== unit.side) continue;   // cannot pass enemies
      const total = cost + step;
      const key = `${nx},${ny}`;
      if (total <= budget && (best.get(key) === undefined || total < best.get(key))) {
        best.set(key, total);
        queue.push([nx, ny, total]);
      }
    }
  }
  for (const [key] of best) {
    const [x, y] = key.split(',').map(Number);
    const occupant = unitAt(game, x, y);
    if (occupant && occupant !== unit) best.delete(key);        // cannot end on a unit
  }
  return best;
}

export function targetsFrom(game, unit, x = unit.x, y = unit.y) {
  const [lo, hi] = rangeOf(game, { ...unit, x, y });
  return alive(game, unit.side === 'player' ? 'enemy' : 'player')
    .filter(t => { const d = Math.abs(t.x - x) + Math.abs(t.y - y); return d >= lo && d <= hi; });
}

export function select(game, unit) {
  game.selected = unit;
  game.reachable = unit.moved ? new Map([[`${unit.x},${unit.y}`, 0]]) : computeReachable(game, unit);
}

function floater(game, x, y, text, color) {
  game.floaters.push({ x, y, text, color, born: game.now });
}

export function strike(game, attacker, defender) {
  const cover = attacker.cls === 'mage' ? 0 : TERRAIN[tileAt(game, defender.x, defender.y)].cover;
  const variance = Math.floor(game.rng() * 3) - 1;
  const damage = Math.max(1, CLASSES[attacker.cls].atk + (attacker.atkBonus||0) + variance - cover);
  defender.hp -= damage;
  defender.flash = game.now;
  floater(game, defender.x, defender.y, `-${damage}`, '#ffd94a');
  game.log.push(`${CLASSES[attacker.cls].name} hits ${CLASSES[defender.cls].name} for ${damage}${cover ? ' (cover)' : ''}.`);
  if (defender.hp <= 0) {
    defender.dead = true;
    floater(game, defender.x, defender.y, '✕', '#ff8a7a');
    game.log.push(`${CLASSES[defender.cls].name} falls!`);
    return;
  }
  // counterattack if the defender can reach back
  const [lo, hi] = rangeOf(game, defender);
  const d = dist(attacker, defender);
  if (d >= lo && d <= hi) {
    const counterCover = defender.cls === 'mage' ? 0 : TERRAIN[tileAt(game, attacker.x, attacker.y)].cover;
    const counter = Math.max(1, Math.round(CLASSES[defender.cls].atk * 0.6) - counterCover);
    attacker.hp -= counter;
    attacker.flash = game.now;
    floater(game, attacker.x, attacker.y, `-${counter}`, '#ffab9a');
    game.log.push(`${CLASSES[defender.cls].name} counters for ${counter}.`);
    if (attacker.hp <= 0) { attacker.dead = true; game.log.push(`${CLASSES[attacker.cls].name} falls!`); }
  }
}

function checkEnd(game) {
  if (!alive(game, 'enemy').length) {
    game.wins++;
    game.totalTurns += game.turn;
    for (const u of alive(game, 'player')) game.bonuses[u.cls] = (game.bonuses[u.cls] || 0) + 1;
    game.phase = game.mapIndex >= MAPS.length - 1 ? 'campaign' : 'victory';
    game.message = game.phase === 'campaign'
      ? `The Ember Banner is yours in ${game.totalTurns} turns — rank ${campaignRank(game)}!`
      : `${game.map.name} won in ${game.turn} turns! Press Enter for the next map.`;
    return true;
  }
  if (!alive(game, 'player').length) {
    game.phase = 'defeat';
    game.message = 'Your banner falls… Press R to retry the map.';
    return true;
  }
  return false;
}

export function campaignRank(game) {
  const t = game.totalTurns;
  return t <= 26 ? 'S — Legend of the Banner' : t <= 34 ? 'A — Banner Captain' : t <= 44 ? 'B — Seasoned Commander' : 'C — Banner Bearer';
}

export function skillReady(game, unit) {
  return unit.side === 'player' && SKILLS[unit.cls] && game.turn >= unit.skillReadyTurn && !unit.acted;
}

export function armSkill(game) {
  const sel = game.selected;
  if (!sel || !skillReady(game, sel)) return false;
  game.skillArmed = !game.skillArmed;
  game.message = game.skillArmed
    ? `${SKILLS[sel.cls].name}: ${SKILLS[sel.cls].desc}`
    : 'Skill lowered.';
  return true;
}

function useSkill(game, sel, x, y) {
  const clicked = unitAt(game, x, y);
  const d = Math.abs(x - sel.x) + Math.abs(y - sel.y);
  const done = (msg) => {
    sel.skillReadyTurn = game.turn + SKILLS[sel.cls].cd;
    sel.acted = true; game.selected = null; game.skillArmed = false;
    if (!checkEnd(game)) game.message = msg;
    return 'skill';
  };
  if (sel.cls === 'knight' && clicked?.side === 'enemy' && d === 1) {
    strike(game, sel, clicked);
    if (!clicked.dead) { clicked.stunned = true; floater(game, clicked.x, clicked.y, 'STUNNED', '#8ad4ff'); }
    game.log.push(`Knight Shield Bash stuns ${CLASSES[clicked.cls].name}!`);
    return done('Shield Bash! The enemy will skip its phase.');
  }
  if (sel.cls === 'archer' && clicked?.side === 'enemy' && d >= 2 && d <= 4) {
    const dmg = CLASSES.archer.atk + (sel.atkBonus||0) + 4;
    clicked.hp -= dmg; clicked.flash = game.now;
    floater(game, clicked.x, clicked.y, `-${dmg}`, '#aef2b0');
    game.log.push(`Archer Piercing Shot hits ${CLASSES[clicked.cls].name} for ${dmg} (cover ignored).`);
    if (clicked.hp <= 0) { clicked.dead = true; game.log.push(`${CLASSES[clicked.cls].name} falls!`); }
    return done('Piercing Shot loosed.');
  }
  if (sel.cls === 'mage' && clicked?.side === 'enemy' && d >= 1 && d <= 2) {
    const dmg = CLASSES.mage.atk + (sel.atkBonus||0) + 2;
    for (const t of alive(game, 'enemy')) {
      const td = Math.abs(t.x - clicked.x) + Math.abs(t.y - clicked.y);
      if (td === 0 || td === 1) {
        const amount = td === 0 ? dmg : Math.ceil(dmg / 2);
        t.hp -= amount; t.flash = game.now;
        floater(game, t.x, t.y, `-${amount}`, '#ffb35a');
        if (t.hp <= 0) { t.dead = true; game.log.push(`${CLASSES[t.cls].name} burns away!`); }
      }
    }
    game.log.push('Mage Ember Nova erupts!');
    return done('Ember Nova! Splash damage done.');
  }
  if (sel.cls === 'cleric' && clicked === sel) {
    let healed = 0;
    for (const t of alive(game, 'player')) {
      if (Math.abs(t.x - sel.x) + Math.abs(t.y - sel.y) <= 2 && t.hp < t.maxHp) {
        const amount = Math.min(9, t.maxHp - t.hp);
        t.hp += amount; healed += amount;
        floater(game, t.x, t.y, `+${amount}`, '#7fd08a');
      }
    }
    game.log.push(`Cleric Radiance restores ${healed} HP across the line.`);
    return done('Radiance! The line holds.');
  }
  game.message = 'That target does not fit the skill. Press S to lower it.';
  return null;
}

// One click on tile (x, y) during the player phase.
export function clickTile(game, x, y) {
  if (game.phase !== 'player') return null;
  const clicked = unitAt(game, x, y);
  const sel = game.selected;

  if (sel && !sel.acted) {
    if (game.skillArmed) return useSkill(game, sel, x, y);
    // attack / heal a unit in range from the selected unit's tile
    const [lo, hi] = rangeOf(game, sel);
    const d = Math.abs(x - sel.x) + Math.abs(y - sel.y);
    if (clicked && d >= lo && d <= hi) {
      if (clicked.side === 'enemy') {
        strike(game, sel, clicked);
        sel.acted = true; game.selected = null;
        if (!checkEnd(game)) game.message = 'Enemy struck. Select another unit, or End Turn.';
        return 'attack';
      }
      if (sel.cls === 'cleric' && clicked.side === 'player' && clicked.hp < clicked.maxHp) {
        const healed = Math.min(CLASSES.cleric.heal, clicked.maxHp - clicked.hp);
        clicked.hp += healed;
        floater(game, clicked.x, clicked.y, `+${healed}`, '#7fd08a');
        game.log.push(`Cleric heals ${CLASSES[clicked.cls].name} for ${healed}.`);
        sel.acted = true; game.selected = null;
        game.message = 'Healed. Select another unit, or End Turn.';
        return 'heal';
      }
    }
    // move to a highlighted tile
    if (!sel.moved && game.reachable.has(`${x},${y}`) && !(x === sel.x && y === sel.y)) {
      sel.x = x; sel.y = y; sel.moved = true;
      select(game, sel);
      const targets = targetsFrom(game, sel);
      game.message = targets.length
        ? 'In range! Click a red-ringed enemy to attack, or click the unit again to wait.'
        : 'Moved. Click the unit again to wait, or End Turn.';
      return 'move';
    }
    if (clicked === sel) {           // wait
      sel.acted = true; game.selected = null;
      game.message = 'Unit waits. Select another, or End Turn.';
      return 'wait';
    }
  }
  if (clicked && clicked.side === 'player' && !clicked.acted) {
    select(game, clicked);
    const c = CLASSES[clicked.cls];
    game.message = `${c.name} Lv${clicked.level}: move ${c.move}, range ${rangeOf(game, clicked).join('-')}, atk ${c.atk + clicked.atkBonus}. ${skillReady(game, clicked) ? `Press S for ${SKILLS[clicked.cls].name}!` : `${SKILLS[clicked.cls].name} ready turn ${clicked.skillReadyTurn}.`}`;
    return 'select';
  }
  game.selected = null;
  return null;
}

export function endPlayerTurn(game) {
  if (game.phase !== 'player') return;
  game.selected = null; game.skillArmed = false;
  game.phase = 'enemy';
  game.enemyQueue = alive(game, 'enemy').map(u => u.id);
  game.enemyTimer = game.now + 0.55;
  game.message = 'Enemy phase…';
}

// Enemy AI: advance toward the weakest reachable target, prefer kills,
// use cover when it can, ranged units keep their distance.
export function updateEnemy(game) {
  if (game.phase !== 'enemy' || game.now < game.enemyTimer) return null;
  const id = game.enemyQueue.shift();
  if (id === undefined) {
    game.turn++;
    for (const u of game.units) { u.acted = false; u.moved = false; }
    game.phase = 'player';
    game.message = `Turn ${game.turn}. Your move, commander.`;
    return 'newturn';
  }
  const unit = game.units.find(u => u.id === id);
  game.enemyTimer = game.now + 0.62;
  if (!unit || unit.dead) return null;
  if (unit.stunned) {
    unit.stunned = false;
    floater(game, unit.x, unit.y, 'STUNNED', '#8ad4ff');
    game.log.push(`${CLASSES[unit.cls].name} is stunned and loses its turn.`);
    return 'enemy-stunned';
  }

  const reachable = computeReachable(game, unit);
  let best = null;
  for (const key of reachable.keys()) {
    const [x, y] = key.split(',').map(Number);
    const cover = TERRAIN[tileAt(game, x, y)].cover;
    for (const target of targetsFrom(game, unit, x, y)) {
      const kill = target.hp <= CLASSES[unit.cls].atk ? 60 : 0;
      const score = kill + (30 - target.hp) + cover * 2 - Math.abs(x - unit.x) - Math.abs(y - unit.y);
      if (!best || score > best.score) best = { x, y, target, score };
    }
  }
  if (best) {
    unit.x = best.x; unit.y = best.y;
    strike(game, unit, best.target);
    checkEnd(game);
    return 'enemy-attack';
  }
  // no shot: move toward the nearest player unit, ending in cover if possible
  const foes = alive(game, 'player');
  let moveTo = null, moveScore = -Infinity;
  for (const key of reachable.keys()) {
    const [x, y] = key.split(',').map(Number);
    const nearest = Math.min(...foes.map(f => Math.abs(f.x - x) + Math.abs(f.y - y)));
    const score = -nearest * 3 + TERRAIN[tileAt(game, x, y)].cover;
    if (score > moveScore) { moveScore = score; moveTo = { x, y }; }
  }
  if (moveTo) { unit.x = moveTo.x; unit.y = moveTo.y; }
  return 'enemy-move';
}

export function nextMap(game) {
  if (game.phase === 'victory') startMap(game, game.mapIndex + 1);
  else if (game.phase === 'defeat') startMap(game, game.mapIndex);
  else if (game.phase === 'campaign') { game.wins = 0; game.bonuses = {}; game.totalTurns = 0; startMap(game, 0); }
}
