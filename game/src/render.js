// Canvas renderer: sky, garden beds with crops at every growth stage, the
// gardener holding a watering can, seed/harvest inventory HUD and the season
// calendar. All art is drawn with paths; no image files.
import { BOARD, DAYS_PER_SEASON, GOAL_COINS, SEASONS, YEAR_DAYS } from './config.js';
import { CROPS, STAGE_NAMES, stageOf } from './crops.js';
import { seasonDayOf, seasonIndexOf } from './world.js';

export const SCREEN_TITLE = 0, SCREEN_PLAY = 1, SCREEN_PAUSED = 2, SCREEN_OVER = 3;
const W = 1280, H = 720;
export const TOOLBAR = [
  { id: 'seed:0', label: '1 Carrot seed', x: 810, y: 210 },
  { id: 'seed:1', label: '2 Tomato seed', x: 810, y: 258 },
  { id: 'seed:2', label: '3 Pumpkin seed', x: 810, y: 306 },
  { id: 'water', label: 'W Watering can', x: 810, y: 354 },
  { id: 'harvest', label: 'H Harvest', x: 810, y: 402 },
  { id: 'endday', label: 'N End day ->', x: 810, y: 450 },
];
export const BTN_W = 300, BTN_H = 40;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function text(ctx, s, x, y, size, color, align = 'left', bold = false) {
  ctx.fillStyle = color; ctx.font = `${bold ? '700 ' : ''}${size}px system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y);
}

function drawSky(ctx, state) {
  const season = SEASONS[seasonIndexOf(state.day)];
  ctx.fillStyle = season.sky; ctx.fillRect(0, 0, W, 190);
  ctx.fillStyle = season.grass; ctx.fillRect(0, 190, W, H - 190);
  // sun + clouds
  ctx.fillStyle = '#ffd94d'; ctx.beginPath(); ctx.arc(1180, 70, 36, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.9)';
  for (const [cx, cy] of [[180, 55], [560, 40], [900, 62]]) {
    ctx.beginPath(); ctx.arc(cx, cy, 22, 0, Math.PI * 2); ctx.arc(cx + 26, cy + 4, 17, 0, Math.PI * 2); ctx.arc(cx - 26, cy + 5, 16, 0, Math.PI * 2); ctx.fill();
  }
  if (state.raining) {
    ctx.strokeStyle = 'rgba(70,130,220,.7)'; ctx.lineWidth = 2;
    for (let i = 0; i < 60; i += 1) { const x = (i * 137 + Math.floor(state.anim * 300)) % W; const y = (i * 89 + Math.floor(state.anim * 500)) % 190; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 14); ctx.stroke(); }
  }
  // fence
  ctx.fillStyle = '#a4713d'; ctx.fillRect(0, 178, W, 8);
  for (let x = 20; x < W; x += 90) ctx.fillRect(x, 162, 12, 28);
}

function drawCrop(ctx, plot, cx, cy, anim) {
  const crop = CROPS[plot.crop]; const stage = stageOf(plot);
  const sway = Math.sin(anim * 2 + cx) * 2;
  ctx.strokeStyle = crop.leaf; ctx.lineWidth = 4; ctx.lineCap = 'round';
  if (stage === 0) { ctx.fillStyle = '#7a5a35'; ctx.beginPath(); ctx.ellipse(cx, cy + 18, 12, 5, 0, 0, Math.PI * 2); ctx.fill(); return; }
  const hgt = [0, 16, 30, 44, 52][stage];
  ctx.beginPath(); ctx.moveTo(cx, cy + 20); ctx.quadraticCurveTo(cx + sway, cy + 20 - hgt / 2, cx + sway * 1.5, cy + 20 - hgt); ctx.stroke();
  ctx.fillStyle = crop.leaf;
  const leaves = stage === 1 ? 2 : stage === 2 ? 4 : 6;
  for (let i = 0; i < leaves; i += 1) {
    const t = (i + 1) / (leaves + 1); const lx = cx + sway * t * 1.5 + (i % 2 ? 12 : -12); const ly = cy + 20 - hgt * t;
    ctx.beginPath(); ctx.ellipse(lx, ly, 11, 5, i % 2 ? -0.6 : 0.6, 0, Math.PI * 2); ctx.fill();
  }
  if (stage >= 3) { ctx.fillStyle = '#ffe066'; ctx.beginPath(); ctx.arc(cx + sway * 1.5, cy + 18 - hgt, 6, 0, Math.PI * 2); ctx.fill(); }
  if (stage === 4) {
    ctx.fillStyle = crop.fruit;
    const n = plot.crop === 2 ? 1 : 3;
    for (let i = 0; i < n; i += 1) {
      const fx = cx + (i - (n - 1) / 2) * 20; const fy = cy + 26 - hgt + (plot.crop === 2 ? 14 : 8);
      ctx.beginPath(); ctx.arc(fx, fy, plot.crop === 2 ? 15 : 8, 0, Math.PI * 2); ctx.fill();
    }
    if (plot.crop === 0) { ctx.fillStyle = crop.fruit; ctx.beginPath(); ctx.moveTo(cx - 6, cy + 22); ctx.lineTo(cx + 6, cy + 22); ctx.lineTo(cx, cy + 38); ctx.closePath(); ctx.fill(); }
  }
  if (plot.wilt > 0) text(ctx, '!', cx + 22, cy - 26, 22, '#e23b3b', 'center', true);
}

function drawBeds(ctx, state) {
  for (let row = 0; row < BOARD.rows; row += 1) {
    for (let col = 0; col < BOARD.cols; col += 1) {
      const i = row * BOARD.cols + col; const plot = state.plots[i];
      const x = BOARD.x + col * (BOARD.cell + BOARD.gap); const y = BOARD.y + row * (BOARD.cell + BOARD.gap);
      ctx.fillStyle = '#8a5a2b'; roundRect(ctx, x - 5, y - 5, BOARD.cell + 10, BOARD.cell + 10, 10); ctx.fill();
      const dry = 1 - plot.water;
      ctx.fillStyle = `rgb(${Math.round(120 + dry * 60)},${Math.round(82 + dry * 40)},${Math.round(48 + dry * 22)})`;
      roundRect(ctx, x, y, BOARD.cell, BOARD.cell, 8); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 2;
      for (let r = 1; r < 4; r += 1) { ctx.beginPath(); ctx.moveTo(x + 8, y + r * BOARD.cell / 4); ctx.lineTo(x + BOARD.cell - 8, y + r * BOARD.cell / 4); ctx.stroke(); }
      if (plot.crop >= 0) drawCrop(ctx, plot, x + BOARD.cell / 2, y + BOARD.cell / 2, state.anim);
      else text(ctx, '+', x + BOARD.cell / 2, y + BOARD.cell / 2, 30, 'rgba(255,255,255,.45)', 'center');
      // water meter
      ctx.fillStyle = 'rgba(0,0,0,.35)'; roundRect(ctx, x + 8, y + BOARD.cell - 16, BOARD.cell - 16, 7, 3); ctx.fill();
      ctx.fillStyle = '#4db2ff'; roundRect(ctx, x + 8, y + BOARD.cell - 16, (BOARD.cell - 16) * plot.water, 7, 3); ctx.fill();
      if (state.hover === i) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; roundRect(ctx, x - 3, y - 3, BOARD.cell + 6, BOARD.cell + 6, 9); ctx.stroke(); }
      if (state.splash === i && state.splashT > 0) {
        ctx.strokeStyle = 'rgba(120,200,255,.9)'; ctx.lineWidth = 3;
        for (let d = 0; d < 7; d += 1) { const dx = x + 20 + d * 15; ctx.beginPath(); ctx.moveTo(dx, y + 6); ctx.lineTo(dx - 3, y + 26); ctx.stroke(); }
      }
    }
  }
}

function drawGardener(ctx, state) {
  const { col, row } = state.gardener;
  const x = BOARD.x + col * (BOARD.cell + BOARD.gap) + BOARD.cell + 26;
  const y = BOARD.y + row * (BOARD.cell + BOARD.gap) + BOARD.cell / 2;
  const bob = Math.sin(state.anim * 3) * 2;
  // legs + body
  ctx.fillStyle = '#3b5bdb'; ctx.fillRect(x - 10, y + 18 + bob, 8, 26); ctx.fillRect(x + 3, y + 18 + bob, 8, 26);
  ctx.fillStyle = '#e8590c'; roundRect(ctx, x - 15, y - 16 + bob, 30, 36, 8); ctx.fill();
  // head + straw hat
  ctx.fillStyle = '#ffd8a8'; ctx.beginPath(); ctx.arc(x, y - 30 + bob, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2c94c'; ctx.beginPath(); ctx.ellipse(x, y - 40 + bob, 22, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(x - 11, y - 50 + bob, 22, 11);
  // arm holding the watering can out toward the bed
  ctx.strokeStyle = '#ffd8a8'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 12, y - 6 + bob); ctx.lineTo(x - 34, y + 6 + bob); ctx.stroke();
  const canX = x - 52, canY = y + 2 + bob;
  ctx.fillStyle = '#2f9e44'; roundRect(ctx, canX - 12, canY - 8, 24, 20, 4); ctx.fill();
  ctx.beginPath(); ctx.moveTo(canX - 12, canY - 2); ctx.lineTo(canX - 26, canY - 10); ctx.lineTo(canX - 24, canY + 2); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#2f9e44'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(canX, canY - 10, 9, Math.PI, 0); ctx.stroke();
  if (state.tool === 'water') { ctx.fillStyle = '#74c0fc'; for (let d = 0; d < 4; d += 1) { ctx.beginPath(); ctx.arc(canX - 28 - d * 3, canY + 4 + d * 6, 2.4, 0, Math.PI * 2); ctx.fill(); } }
  text(ctx, 'YOU + watering can', x - 6, y + 58, 13, '#12351a', 'center', true);
}

function drawCalendar(ctx, state) {
  const x = 810, y = 24, w = 440, h = 120;
  ctx.fillStyle = 'rgba(255,255,255,.92)'; roundRect(ctx, x, y, w, h, 12); ctx.fill();
  const si = seasonIndexOf(state.day); const season = SEASONS[si];
  text(ctx, `Season calendar — ${season.name}`, x + 16, y + 24, 20, '#1c2b1a', 'left', true);
  text(ctx, `Day ${seasonDayOf(state.day)}/${DAYS_PER_SEASON} · Year ${Math.min(state.day, YEAR_DAYS)}/${YEAR_DAYS}${state.raining ? ' · RAIN' : ''}`, x + 16, y + 50, 15, '#3a5a2e');
  for (let s = 0; s < 4; s += 1) {
    const bx = x + 16 + s * 104;
    ctx.fillStyle = s === si ? SEASONS[s].accent : '#e6e2d8'; roundRect(ctx, bx, y + 66, 96, 20, 6); ctx.fill();
    text(ctx, SEASONS[s].name, bx + 48, y + 76, 13, '#1c2b1a', 'center', s === si);
  }
  for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
    const bx = x + 16 + d * 58;
    ctx.fillStyle = d < seasonDayOf(state.day) ? '#69b455' : '#e6e2d8'; roundRect(ctx, bx, y + 94, 50, 16, 5); ctx.fill();
    text(ctx, String(d + 1), bx + 25, y + 102, 12, '#1c2b1a', 'center');
  }
  const bonusCrop = CROPS.find((c) => c.season === si);
  text(ctx, bonusCrop ? `${bonusCrop.name} pays +50% this season` : 'Winter: slow growth, finish up!', x + w - 16, y + 50, 14, '#b35c00', 'right', true);
}

function drawInventory(ctx, state) {
  const x = 30, y = 24, w = 740, h = 120;
  ctx.fillStyle = 'rgba(255,255,255,.92)'; roundRect(ctx, x, y, w, h, 12); ctx.fill();
  text(ctx, 'TerraSeason Garden', x + 16, y + 24, 24, '#1c2b1a', 'left', true);
  text(ctx, `Coins ${state.coins}c · earned ${state.totalEarned}c / goal ${GOAL_COINS}c`, x + 330, y + 24, 16, '#8a5a00', 'left', true);
  for (let i = 0; i < CROPS.length; i += 1) {
    const bx = x + 16 + i * 240; const crop = CROPS[i];
    ctx.fillStyle = crop.leaf; ctx.beginPath(); ctx.arc(bx + 14, y + 58, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = crop.fruit; ctx.beginPath(); ctx.arc(bx + 14, y + 58, 5, 0, Math.PI * 2); ctx.fill();
    text(ctx, `${crop.name}: seeds x${state.seeds[i]} · got x${state.harvest[i]}`, bx + 32, y + 58, 15, '#1c2b1a', 'left', true);
    text(ctx, `${crop.growDays} days · sells ${crop.price}c · seed ${crop.seedCost}c`, bx + 32, y + 80, 13, '#4a6b3f');
  }
  text(ctx, state.message, x + 16, y + 104, 16, '#24507a', 'left', true);
}

function drawToolbar(ctx, state) {
  for (const b of TOOLBAR) {
    const active = state.tool === b.id;
    ctx.fillStyle = active ? '#ffd94d' : 'rgba(255,255,255,.92)';
    roundRect(ctx, b.x, b.y, BTN_W, BTN_H, 9); ctx.fill();
    ctx.strokeStyle = active ? '#b8860b' : '#9db98a'; ctx.lineWidth = 2; roundRect(ctx, b.x, b.y, BTN_W, BTN_H, 9); ctx.stroke();
    text(ctx, b.label, b.x + 14, b.y + BTN_H / 2, 17, '#1c2b1a', 'left', active);
  }
  text(ctx, 'Click a bed to use the tool.', 810, 516, 15, '#12351a');
  text(ctx, 'Arrows move gardener · F use tool', 810, 540, 15, '#12351a');
  text(ctx, 'P pause · N end day', 810, 564, 15, '#12351a');
  text(ctx, 'Dry crops wilt after 3 days!', 810, 596, 15, '#8a1f1f', 'left', true);
}

function overlay(ctx, title, lines) {
  ctx.fillStyle = 'rgba(18,38,16,.72)'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fdf6d8'; roundRect(ctx, 340, 170, 600, 380, 18); ctx.fill();
  text(ctx, title, W / 2, 225, 40, '#1c2b1a', 'center', true);
  lines.forEach((line, i) => text(ctx, line, W / 2, 285 + i * 34, 19, '#33472a', 'center'));
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  function draw(state, screen, best) {
    drawSky(ctx, state);
    drawBeds(ctx, state);
    drawGardener(ctx, state);
    drawInventory(ctx, state);
    drawCalendar(ctx, state);
    drawToolbar(ctx, state);
    if (screen === SCREEN_TITLE) {
      overlay(ctx, 'TerraSeason Garden', [
        'Plant seeds, water with your can, harvest ripe crops.',
        '4 seasons x 7 days. Each crop loves one season (+50%).',
        'Goal: earn 120 coins before the year ends.',
        'Keys: 1/2/3 seeds · W water · H harvest · N end day',
        'Click a bed or press F at the gardener. Press ENTER to start.',
      ]);
    } else if (screen === SCREEN_PAUSED) {
      overlay(ctx, 'Paused', ['Press P or ENTER to keep gardening.']);
    } else if (screen === SCREEN_OVER) {
      const won = state.totalEarned >= GOAL_COINS;
      overlay(ctx, won ? 'A Bountiful Year!' : 'Year Over', [
        `Coins earned: ${state.totalEarned}c (goal ${GOAL_COINS}c)`,
        `Planted ${state.planted} · Watered ${state.watered} · Harvested ${state.harvested}`,
        `Harvest — Carrot x${state.harvest[0]} · Tomato x${state.harvest[1]} · Pumpkin x${state.harvest[2]}`,
        `Best year: ${best}c`,
        'Press ENTER to garden a new year.',
      ]);
    }
  }
  return { draw };
}
export { STAGE_NAMES };
