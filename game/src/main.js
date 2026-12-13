// Ember Banner — entry point: canvas scaling, mouse/keyboard input,
// the animation loop driving the enemy phase, and staged scenes for
// screenshots (?shot=battle|move|victory renders one seeded moment).

import { newCampaign, clickTile, endPlayerTurn, updateEnemy, nextMap, select, startMap, COLS, ROWS } from './world.js';
import { draw, W, H, TILE, OX, OY } from './render.js';
import { wakeAudio, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function fit() {
  const scale = Math.min(innerWidth / W, innerHeight / H);
  canvas.width = Math.round(W * scale * devicePixelRatio);
  canvas.height = Math.round(H * scale * devicePixelRatio);
  canvas.style.width = `${W * scale}px`;
  canvas.style.height = `${H * scale}px`;
  canvas.style.left = `${(innerWidth - W * scale) / 2}px`;
  canvas.style.top = `${(innerHeight - H * scale) / 2}px`;
  canvas.style.position = 'fixed';
}
addEventListener('resize', fit);
fit();

function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const game = newCampaign(shot ? seeded(20261214) : Math.random);

function stageShot(name) {
  game.now = 30;
  if (name === 'battle') {
    // mid-battle on map 1: knight across the bridge, archer selected
    game.turn = 4;
    const by = cls => game.units.find(u => u.cls === cls && u.side === 'player');
    Object.assign(by('knight'), { x: 8, y: 4, hp: 26 });
    Object.assign(by('archer'), { x: 5, y: 3 });
    Object.assign(by('mage'), { x: 6, y: 5, hp: 15 });
    Object.assign(by('cleric'), { x: 5, y: 6 });
    const brute = game.units.find(u => u.cls === 'brute');
    Object.assign(brute, { x: 9, y: 4, hp: 18 });
    game.log = ['— Map 1 — The Ford —', 'Knight hits Brute for 12.', 'Brute counters for 6.', 'Archer hits Stinger for 8.', 'Hexer hits Mage for 10.'];
    game.floaters = [{ x: 9, y: 4, text: '-12', color: '#ffd94a', born: 29.75 }];
    select(game, by('archer'));
    game.message = 'Archer: move 4, range 2-3, atk 9. Blue = move, red rings = targets.';
  } else if (name === 'move') {
    game.turn = 2;
    const knight = game.units.find(u => u.cls === 'knight');
    Object.assign(knight, { x: 4, y: 4 });
    game.log = ['— Map 1 — The Ford —', 'Archer hits Stinger for 8.'];
    select(game, knight);
    game.message = 'Knight: move 4, range 1-1, atk 11. Blue = move, red rings = targets.';
  } else if (name === 'victory') {
    startMap(game, 2);
    game.turn = 7;
    for (const u of game.units) if (u.side === 'enemy') u.dead = true;
    const knight = game.units.find(u => u.cls === 'knight');
    Object.assign(knight, { x: 9, y: 4, hp: 19 });
    game.phase = 'campaign';
    game.message = 'The Ember Banner is yours. Campaign complete!';
    game.log = ['— Map 3 — The Ember Banner —', 'Knight hits Warchief for 11.', 'Warchief falls!'];
  }
}
if (shot) stageShot(shot);

function toLogical(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
}

canvas.addEventListener('pointerdown', e => {
  wakeAudio();
  const p = toLogical(e);
  const btn = game.endTurnRect;
  if (btn && p.x >= btn.x && p.x <= btn.x + btn.w && p.y >= btn.y && p.y <= btn.y + btn.h) {
    if (game.phase === 'player') { endPlayerTurn(game); sfx.turn(); }
    return;
  }
  const tx = Math.floor((p.x - OX) / TILE), ty = Math.floor((p.y - OY) / TILE);
  if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return;
  const result = clickTile(game, tx, ty);
  if (result === 'select') sfx.select();
  else if (result === 'move') sfx.move();
  else if (result === 'attack') sfx.attack();
  else if (result === 'heal') sfx.heal();
  else if (result === 'wait') sfx.wait();
  if (game.phase === 'victory' || game.phase === 'campaign') sfx.victory();
  if (game.phase === 'defeat') sfx.defeat();
  status.textContent = game.message;
});

addEventListener('keydown', e => {
  wakeAudio();
  const k = e.key.toLowerCase();
  if (k === 'enter' || k === ' ') {
    e.preventDefault();
    if (game.phase === 'player') { endPlayerTurn(game); sfx.turn(); }
    else if (game.phase === 'victory' || game.phase === 'campaign') nextMap(game);
  } else if (k === 'r' && (game.phase === 'defeat' || game.phase === 'campaign')) {
    nextMap(game);
  } else if (k === 'escape') {
    game.selected = null;
  }
});

let prev = performance.now();
function frame(t) {
  const dt = Math.min(0.05, (t - prev) / 1000);
  prev = t;
  if (!shot) {
    game.now += dt;
    const event = updateEnemy(game);
    if (event === 'enemy-attack') sfx.attack();
    else if (event === 'enemy-move') sfx.move();
    else if (event === 'newturn') sfx.turn();
    if (game.phase === 'victory' || game.phase === 'campaign') { /* horn on click */ }
    if (game.phase === 'defeat' && !game.defeatSung) { game.defeatSung = true; sfx.defeat(); }
  }
  const sx = canvas.width / W, sy = canvas.height / H;
  ctx.setTransform(sx, 0, 0, sy, 0, 0);
  draw(ctx, game);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
