// Drawing: the battlefield grid with terrain, move/attack highlights,
// unit tokens with HP bars, turn order and battle log panels, and the
// victory / defeat / campaign banners.

import { CLASSES, SKILLS, MAPS } from './units.js';
import { COLS, ROWS, tileAt, alive, targetsFrom, rangeOf, skillReady } from './world.js';

export const W = 1280, H = 720;
export const TILE = 68;
export const OX = 36, OY = 96;   // board origin

const TERRAIN_COLORS = {
  '.': ['#7a9a5c', '#71925400'],
  'F': ['#4c7a48', '#40683c'],
  'H': ['#b09a68', '#a38c5c'],
  '~': ['#3d7ea6', '#35708f'],
  'B': ['#9a7648', '#8a683e'],
  'R': ['#8e8a80', '#7e7a70'],
};

export function draw(ctx, game) {
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#1c2735'); bg.addColorStop(1, '#10161f');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  drawBoard(ctx, game);
  drawHighlights(ctx, game);
  drawUnits(ctx, game);
  drawFloaters(ctx, game);
  drawHud(ctx, game);
  if (game.phase === 'victory' || game.phase === 'campaign') drawBanner(ctx, game, true);
  if (game.phase === 'defeat') drawBanner(ctx, game, false);
}

function tileXY(x, y) { return [OX + x * TILE, OY + y * TILE]; }

function drawBoard(ctx, game) {
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const t = tileAt(game, x, y);
      const [px, py] = tileXY(x, y);
      ctx.fillStyle = TERRAIN_COLORS[t][(x + y) % 2 === 0 ? 0 : 1].slice(0, 7);
      ctx.fillRect(px, py, TILE, TILE);
      ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = 1;
      ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
      drawTerrainGlyph(ctx, t, px, py, x, y, game);
    }
  }
  ctx.strokeStyle = '#d9b96a'; ctx.lineWidth = 3;
  ctx.strokeRect(OX - 2, OY - 2, COLS * TILE + 4, ROWS * TILE + 4);
}

function drawTerrainGlyph(ctx, t, px, py, x, y, game) {
  const cx = px + TILE / 2, cy = py + TILE / 2;
  if (t === 'F') {
    ctx.fillStyle = '#2e5530';
    for (const [dx, dy, s] of [[-14, 8, 15], [12, 10, 18], [0, -10, 20]]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx - s * 0.55, cy + dy + s * 0.6);
      ctx.lineTo(cx + dx, cy + dy - s);
      ctx.lineTo(cx + dx + s * 0.55, cy + dy + s * 0.6);
      ctx.closePath(); ctx.fill();
    }
  } else if (t === 'H') {
    ctx.fillStyle = '#8a744a';
    ctx.beginPath();
    ctx.moveTo(cx - 24, cy + 16); ctx.lineTo(cx - 4, cy - 18); ctx.lineTo(cx + 16, cy + 16);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c9b183';
    ctx.beginPath();
    ctx.moveTo(cx + 2, cy + 16); ctx.lineTo(cx + 18, cy - 8); ctx.lineTo(cx + 30, cy + 16);
    ctx.closePath(); ctx.fill();
  } else if (t === '~') {
    ctx.strokeStyle = 'rgba(220,245,255,0.55)'; ctx.lineWidth = 2.4;
    for (const dy of [-12, 2, 16]) {
      ctx.beginPath();
      for (let i = 0; i <= 4; i++) {
        const wx = px + 8 + i * 13;
        const wy = cy + dy + Math.sin(game.now * 2 + x + i * 1.6) * 2.4;
        i === 0 ? ctx.moveTo(wx, wy) : ctx.lineTo(wx, wy);
      }
      ctx.stroke();
    }
  } else if (t === 'B') {
    ctx.fillStyle = '#7d5a34';
    for (let i = 0; i < 5; i++) ctx.fillRect(px + 4, py + 6 + i * 13, TILE - 8, 9);
  } else if (t === 'R') {
    ctx.fillStyle = '#6e6a60';
    ctx.fillRect(cx - 20, cy - 4, 12, 22);
    ctx.fillRect(cx + 4, cy - 16, 12, 34);
    ctx.fillRect(cx - 22, cy - 10, 16, 7);
    ctx.fillRect(cx + 2, cy - 22, 16, 7);
  }
}

function drawHighlights(ctx, game) {
  const sel = game.selected;
  if (!sel || game.phase !== 'player') return;
  // move range
  for (const key of game.reachable.keys()) {
    const [x, y] = key.split(',').map(Number);
    const [px, py] = tileXY(x, y);
    ctx.fillStyle = 'rgba(86,156,255,0.42)';
    ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
  }
  // attack range ring tiles
  const [lo, hi] = rangeOf(game, sel);
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const d = Math.abs(x - sel.x) + Math.abs(y - sel.y);
      if (d >= lo && d <= hi) {
        const [px, py] = tileXY(x, y);
        ctx.strokeStyle = game.skillArmed ? 'rgba(255,179,90,0.9)' : 'rgba(255,96,80,0.55)'; ctx.lineWidth = 2;
        ctx.strokeRect(px + 4, py + 4, TILE - 8, TILE - 8);
      }
    }
  }
  // targets get a pulsing ring
  for (const t of targetsFrom(game, sel)) {
    const [px, py] = tileXY(t.x, t.y);
    ctx.strokeStyle = '#ff5040'; ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.arc(px + TILE / 2, py + TILE / 2, 27 + Math.sin(game.now * 6) * 3, 0, Math.PI * 2);
    ctx.stroke();
  }
  const [sx, sy] = tileXY(sel.x, sel.y);
  ctx.strokeStyle = '#ffd94a'; ctx.lineWidth = 3.4;
  ctx.strokeRect(sx + 2, sy + 2, TILE - 4, TILE - 4);
}

function drawUnits(ctx, game) {
  for (const u of game.units) {
    if (u.dead) continue;
    const c = CLASSES[u.cls];
    const [px, py] = tileXY(u.x, u.y);
    const cx = px + TILE / 2, cy = py + TILE / 2 - 2;
    const spent = u.side === 'player' && u.acted && game.phase === 'player';
    // shadow + token
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(cx, cy + 24, 22, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = spent ? '#5a6270' : (u.side === 'player' ? '#2c4a72' : '#6e2c2c');
    ctx.beginPath(); ctx.arc(cx, cy, 25, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = spent ? '#8a93a2' : c.color;
    ctx.stroke();
    if (game.now - u.flash < 0.25) {
      ctx.fillStyle = 'rgba(255,80,60,0.55)';
      ctx.beginPath(); ctx.arc(cx, cy, 25, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = spent ? '#c8ccd4' : c.color;
    ctx.font = '30px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(c.glyph, cx, cy + 1);
    ctx.textBaseline = 'alphabetic';
    // HP bar
    const frac = Math.max(0, u.hp / u.maxHp);
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(cx - 24, py + TILE - 13, 48, 7);
    ctx.fillStyle = frac > 0.5 ? '#57b96a' : frac > 0.25 ? '#ffd94a' : '#e84a3c';
    ctx.fillRect(cx - 23, py + TILE - 12, 46 * frac, 5);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 11px Georgia, serif';
    ctx.fillText(`${u.hp}`, cx, py + TILE - 16);
    if (u.side === 'player' && u.level > 1) {
      ctx.fillStyle = '#ffd94a'; ctx.font = 'bold 12px Georgia, serif';
      ctx.fillText(`Lv${u.level}`, cx + 24, py + 14);
    }
    if (u.stunned) {
      ctx.fillStyle = '#8ad4ff'; ctx.font = 'bold 15px Georgia, serif';
      ctx.fillText('✦', cx - 24, py + 15);
    }
    if (u.side === 'player' && skillReady(game, u) && game.phase === 'player') {
      ctx.fillStyle = '#ffb35a';
      ctx.beginPath(); ctx.arc(cx + 22, cy - 20, 5, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.textAlign = 'left';
}

function drawFloaters(ctx, game) {
  ctx.font = 'bold 24px Georgia, serif'; ctx.textAlign = 'center';
  for (const f of game.floaters) {
    const age = game.now - f.born;
    if (age > 1.1) continue;
    const [px, py] = tileXY(f.x, f.y);
    ctx.globalAlpha = 1 - age / 1.1;
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, px + TILE / 2, py + 14 - age * 34);
  }
  ctx.globalAlpha = 1; ctx.textAlign = 'left';
  game.floaters = game.floaters.filter(f => game.now - f.born <= 1.1);
}

function panel(ctx, x, y, w, h, alpha = 0.66) {
  ctx.fillStyle = `rgba(12,20,30,${alpha})`;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 1; ctx.stroke();
}

function drawHud(ctx, game) {
  panel(ctx, 16, 14, 532, 62);
  ctx.fillStyle = '#f4ead2'; ctx.font = 'bold 28px Georgia, serif';
  ctx.fillText('⚑ Ember Banner', 34, 54);
  ctx.font = '17px Georgia, serif'; ctx.fillStyle = '#cfe0ea';
  ctx.fillText(`${game.map.name.split('—')[1]?.trim() || game.map.name} · Turn ${game.turn}`, 262, 52);

  // End Turn button
  const bx = 736, by = 14;
  panel(ctx, bx, by, 150, 62, game.phase === 'player' ? 0.9 : 0.4);
  ctx.fillStyle = game.phase === 'player' ? '#ffd94a' : '#8a93a2';
  ctx.font = 'bold 21px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('End Turn ⏎', bx + 75, by + 40);
  ctx.textAlign = 'left';
  game.endTurnRect = { x: bx, y: by, w: 150, h: 62 };

  // Skill button (enabled when the selected unit's skill is ready)
  const sel = game.selected;
  const canSkill = sel && skillReady(game, sel);
  panel(ctx, 560, by, 164, 62, canSkill ? 0.95 : 0.4);
  ctx.fillStyle = game.skillArmed ? '#ffb35a' : canSkill ? '#ffd94a' : '#8a93a2';
  ctx.font = 'bold 17px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(sel && SKILLS[sel.cls] ? `⚡ ${SKILLS[sel.cls].name}` : '⚡ Skill (S)', 642, by + 28);
  ctx.font = '13px Georgia, serif';
  ctx.fillText(sel && SKILLS[sel.cls] ? (canSkill ? (game.skillArmed ? 'click a target!' : 'press S / click') : `ready turn ${sel.skillReadyTurn}`) : 'select a unit', 642, by + 48);
  ctx.textAlign = 'left';
  game.skillRect = { x: 560, y: by, w: 164, h: 62 };

  // campaign progress dots
  for (let i = 0; i < MAPS.length; i++) {
    ctx.fillStyle = i < game.mapIndex ? '#57b96a' : i === game.mapIndex ? '#ffd94a' : '#46586a';
    ctx.beginPath(); ctx.arc(452 + i * 24, 88, 6, 0, Math.PI * 2); ctx.fill();
  }

  drawSidePanel(ctx, game);

  if (game.message) {
    ctx.font = 'bold 20px Georgia, serif';
    const w = Math.min(900, ctx.measureText(game.message).width + 44);
    panel(ctx, 36, H - 58, w, 44, 0.78);
    ctx.fillStyle = '#fdf6df';
    ctx.fillText(game.message, 58, H - 30);
  }
}

function drawSidePanel(ctx, game) {
  const x = 908, y = 14, w = 356;
  panel(ctx, x, y, w, 690, 0.72);
  ctx.fillStyle = '#ffd94a'; ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('Turn Order', x + 18, y + 34);

  let ry = y + 52;
  const order = [...alive(game, 'player'), ...alive(game, 'enemy')];
  for (const u of order) {
    const c = CLASSES[u.cls];
    const isSel = game.selected === u;
    if (isSel) { ctx.fillStyle = 'rgba(255,217,74,0.16)'; ctx.fillRect(x + 8, ry - 20, w - 16, 40); }
    ctx.fillStyle = c.color; ctx.font = '24px Georgia, serif';
    ctx.fillText(c.glyph, x + 18, ry + 8);
    ctx.font = 'bold 17px Georgia, serif';
    ctx.fillStyle = u.side === 'player' ? '#cfe6ff' : '#ffc9bd';
    ctx.fillText(c.name, x + 52, ry + 2);
    ctx.font = '13px Georgia, serif'; ctx.fillStyle = '#9db8c8';
    const state = u.side === 'enemy' ? 'enemy' : u.acted ? 'done' : u.moved ? 'moved' : 'ready';
    ctx.fillText(`HP ${u.hp}/${u.maxHp} · rng ${rangeOf(game, u).join('-')} · atk ${c.atk + (u.atkBonus||0)} · ${state}${u.side==='player' ? (skillReady(game,u) ? ' · ⚡' : ` · ⚡t${u.skillReadyTurn}`) : ''}`, x + 52, ry + 21);
    ry += 44;
  }

  ry += 8;
  ctx.fillStyle = '#ffd94a'; ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('Battle Log', x + 18, ry);
  ry += 26;
  ctx.font = '15px Georgia, serif'; ctx.fillStyle = '#d8e4ee';
  for (const line of game.log.slice(-9)) {
    ctx.fillText(line.length > 44 ? line.slice(0, 44) + '…' : line, x + 18, ry);
    ry += 22;
  }

  ry += 10;
  ctx.fillStyle = '#9db8c8'; ctx.font = 'italic 14.5px Georgia, serif';
  const tips = [
    '⚡ Skills: select a unit, press S.',
    'Knight stuns · Archer pierces cover.',
    'Mage splashes · Cleric heals the line.',
    'Survivors level up each map won.',
    'Forest & ruins: -3 damage taken.',
    'Hills: +1 range. Counterattacks bite.',
  ];
  for (const tip of tips) { ctx.fillText(tip, x + 18, ry); ry += 21; }
}

function drawBanner(ctx, game, won) {
  ctx.fillStyle = 'rgba(8,12,18,0.55)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 300, 210, 680, 280, 0.95);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#ffd94a' : '#ff8a7a';
  ctx.font = 'bold 52px Georgia, serif';
  ctx.fillText(game.phase === 'campaign' ? '⚑ Campaign Won!' : won ? 'Victory!' : 'Defeat', W / 2, 300);
  ctx.fillStyle = '#f4ead2'; ctx.font = '22px Georgia, serif';
  ctx.fillText(game.message, W / 2, 356);
  const survivors = alive(game, 'player').map(u => CLASSES[u.cls].name).join(', ');
  if (won && survivors) {
    ctx.font = '18px Georgia, serif'; ctx.fillStyle = '#cfe0ea';
    ctx.fillText(`Standing: ${survivors}`, W / 2, 398);
  }
  ctx.fillStyle = '#ffd94a'; ctx.font = 'bold 21px Georgia, serif';
  ctx.fillText(game.phase === 'defeat' ? 'Press R to retry' : 'Press Enter to march on', W / 2, 452);
  ctx.textAlign = 'left';
}
