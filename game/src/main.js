// Boot and game loop for TerraSeason Garden.
// ?seed=N fixes rain randomness. ?shot=start|play|end&seed=N stages a scene,
// paints two frames and sets window.__shotReady for screenshots.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_DAY, EVENT_DENIED, EVENT_HARVESTED, EVENT_PLANTED, EVENT_WATERED, EVENT_YEAR_END } from './world.js';
import { ACTION_APPLY, ACTION_CONFIRM, ACTION_END_DAY, ACTION_PAUSE, createInput, plotIndexAt } from './input.js';
import { BTN_H, BTN_W, createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, TOOLBAR } from './render.js';
import { stageShot } from './shots.js';
import { sfx } from './audio.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
window.__garden = world; // handy for playtests; harmless in the browser

function readBest() { try { return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; } catch { return 0; } }
function saveBest(v) { try { window.localStorage.setItem(BEST_KEY, String(v)); } catch { /* storage may be off */ } }

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint); else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, world);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let last = performance.now();
  const announce = (m) => { status.textContent = m; };

  function feedback(events) {
    if (events & EVENT_PLANTED) sfx.plant();
    else if (events & EVENT_WATERED) sfx.water();
    else if (events & EVENT_HARVESTED) sfx.harvest();
    else if (events & EVENT_DENIED) sfx.denied();
    if (events & EVENT_DAY) sfx.day();
    announce(world.state.message);
  }
  function startGame() { world.reset(); screen = SCREEN_PLAY; announce('Spring, day 1. Plant your first seeds!'); }
  function finishYear() {
    screen = SCREEN_OVER;
    if (world.state.totalEarned > best) { best = world.state.totalEarned; saveBest(best); }
    announce(`Year over. Earned ${world.state.totalEarned} coins.`);
  }
  function doEndDay() { const ev = world.endDay(); feedback(ev); if (ev & EVENT_YEAR_END) finishYear(); }
  function useToolAt(index) {
    if (index < 0) return;
    world.state.gardener = { col: index % 5, row: Math.floor(index / 5) };
    feedback(world.applyTool(index));
  }
  function handleClicks() {
    for (const p of input.takeClicks()) {
      if (screen !== SCREEN_PLAY) { if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startGame(); continue; }
      const btn = TOOLBAR.find((b) => p.x >= b.x && p.x <= b.x + BTN_W && p.y >= b.y && p.y <= b.y + BTN_H);
      if (btn) { if (btn.id === 'endday') doEndDay(); else world.state.tool = btn.id; continue; }
      useToolAt(plotIndexAt(p.x, p.y));
    }
  }
  function handleActions() {
    const a = input.takeActions();
    if (!a) return;
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) { if (a & ACTION_CONFIRM) startGame(); return; }
    if (a & ACTION_PAUSE) { screen = screen === SCREEN_PAUSED ? SCREEN_PLAY : SCREEN_PAUSED; announce(screen === SCREEN_PAUSED ? 'Paused.' : 'Playing.'); return; }
    if (screen !== SCREEN_PLAY) return;
    if (a & ACTION_END_DAY) doEndDay();
    else if (a & ACTION_APPLY) useToolAt(world.state.gardener.row * 5 + world.state.gardener.col);
  }
  function frame(now) {
    const dt = Math.min(0.25, (now - last) / 1000); last = now;
    handleActions(); handleClicks();
    if (screen === SCREEN_PLAY) world.step(STEP);
    else world.state.anim += dt * 0.3;
    renderer.draw(world.state, screen, best);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

if (shot) runShot(shot); else runGame();
