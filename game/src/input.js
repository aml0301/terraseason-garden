// Keyboard + mouse input. Emits actions consumed by main.js each frame.
import { BOARD } from './config.js';
export const ACTION_CONFIRM = 1, ACTION_PAUSE = 2, ACTION_END_DAY = 4, ACTION_APPLY = 8;
export function plotIndexAt(x, y) {
  const col = Math.floor((x - BOARD.x) / (BOARD.cell + BOARD.gap));
  const row = Math.floor((y - BOARD.y) / (BOARD.cell + BOARD.gap));
  if (col < 0 || row < 0 || col >= BOARD.cols || row >= BOARD.rows) return -1;
  const lx = x - BOARD.x - col * (BOARD.cell + BOARD.gap);
  const ly = y - BOARD.y - row * (BOARD.cell + BOARD.gap);
  return lx <= BOARD.cell && ly <= BOARD.cell ? row * BOARD.cols + col : -1;
}
export function createInput(canvas, world) {
  let actions = 0; const clicks = [];
  function toGame(ev) {
    const r = canvas.getBoundingClientRect();
    return { x: (ev.clientX - r.left) * canvas.width / r.width, y: (ev.clientY - r.top) * canvas.height / r.height };
  }
  canvas.addEventListener('mousemove', (ev) => { const p = toGame(ev); world.state.hover = plotIndexAt(p.x, p.y); });
  canvas.addEventListener('click', (ev) => { const p = toGame(ev); clicks.push(p); });
  window.addEventListener('keydown', (ev) => {
    const k = ev.key.toLowerCase();
    if (k === 'enter' || k === ' ') { actions |= ACTION_CONFIRM; ev.preventDefault(); }
    else if (k === 'p' || k === 'escape') actions |= ACTION_PAUSE;
    else if (k === 'n') actions |= ACTION_END_DAY;
    else if (k === 'f') actions |= ACTION_APPLY;
    else if (k === '1') world.state.tool = 'seed:0';
    else if (k === '2') world.state.tool = 'seed:1';
    else if (k === '3') world.state.tool = 'seed:2';
    else if (k === 'w') world.state.tool = 'water';
    else if (k === 'h') world.state.tool = 'harvest';
    else if (k === 'arrowleft' || k === 'a') world.state.gardener.col = Math.max(0, world.state.gardener.col - 1);
    else if (k === 'arrowright' || k === 'd') world.state.gardener.col = Math.min(BOARD.cols - 1, world.state.gardener.col + 1);
    else if (k === 'arrowup') world.state.gardener.row = Math.max(0, world.state.gardener.row - 1);
    else if (k === 'arrowdown' || k === 's') world.state.gardener.row = Math.min(BOARD.rows - 1, world.state.gardener.row + 1);
    else return;
    if (k.startsWith('arrow')) ev.preventDefault();
  });
  return { takeActions() { const a = actions; actions = 0; return a; }, takeClicks() { return clicks.splice(0); } };
}
