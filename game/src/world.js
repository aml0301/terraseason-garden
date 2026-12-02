// Garden world: beds, soil water, day/season clock, inventory and coins.
// Pure rules, no drawing. Tools: seed:<index>, 'water', 'harvest'.
import { BOARD, DAYS_PER_SEASON, SEASONS, YEAR_DAYS } from './config.js';
import { CROPS, isRipe } from './crops.js';

export const EVENT_NONE = 0, EVENT_PLANTED = 1, EVENT_WATERED = 2, EVENT_HARVESTED = 4, EVENT_DAY = 8, EVENT_YEAR_END = 16, EVENT_DENIED = 32;

export function seasonIndexOf(day) { return Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON)); }
export function seasonDayOf(day) { return ((day - 1) % DAYS_PER_SEASON) + 1; }

export function createWorld(random) {
  const plots = [];
  for (let i = 0; i < BOARD.cols * BOARD.rows; i += 1) plots.push({ crop: -1, growth: 0, water: 0, wilt: 0 });
  const state = {
    day: 1, coins: 12, plots,
    seeds: CROPS.map((c) => c.startSeeds),
    harvest: CROPS.map(() => 0),
    tool: 'seed:0', gardener: { col: 2, row: 3 }, hover: -1,
    message: 'Pick a seed, click a bed to plant. Water daily!',
    raining: false, totalEarned: 0, planted: 0, watered: 0, harvested: 0,
    yearOver: false, anim: 0, splash: -1, splashT: 0,
  };
  function reset() {
    state.day = 1; state.coins = 12; state.totalEarned = 0; state.planted = 0; state.watered = 0; state.harvested = 0;
    state.seeds = CROPS.map((c) => c.startSeeds); state.harvest = CROPS.map(() => 0);
    state.tool = 'seed:0'; state.yearOver = false; state.raining = false;
    state.message = 'Pick a seed, click a bed to plant. Water daily!';
    for (const p of plots) { p.crop = -1; p.growth = 0; p.water = 0; p.wilt = 0; }
  }
  function plotAt(col, row) { return plots[row * BOARD.cols + col]; }
  function applyTool(index) {
    const plot = plots[index];
    if (state.yearOver) return EVENT_DENIED;
    if (state.tool.startsWith('seed:')) {
      const ci = Number(state.tool.slice(5));
      if (plot.crop >= 0) { state.message = 'That bed is already planted.'; return EVENT_DENIED; }
      if (state.seeds[ci] <= 0) {
        if (state.coins >= CROPS[ci].seedCost) { state.coins -= CROPS[ci].seedCost; state.seeds[ci] += 1; state.message = `Bought a ${CROPS[ci].name} seed for ${CROPS[ci].seedCost}c.`; }
        else { state.message = `No ${CROPS[ci].name} seeds and no coins to buy one.`; return EVENT_DENIED; }
      }
      state.seeds[ci] -= 1; plot.crop = ci; plot.growth = 0; plot.wilt = 0; state.planted += 1;
      state.message = `Planted ${CROPS[ci].name}. Water it to grow!`;
      return EVENT_PLANTED;
    }
    if (state.tool === 'water') {
      plot.water = 1; state.watered += 1; state.splash = index; state.splashT = 0.6;
      state.message = plot.crop >= 0 ? 'Watered! Soil is moist.' : 'Watered the empty bed.';
      return EVENT_WATERED;
    }
    if (state.tool === 'harvest') {
      if (!isRipe(plot)) { state.message = plot.crop >= 0 ? 'Not ripe yet — keep watering.' : 'Nothing to harvest here.'; return EVENT_DENIED; }
      const crop = CROPS[plot.crop];
      const bonus = seasonIndexOf(state.day) === crop.season ? Math.ceil(crop.price / 2) : 0;
      const gain = crop.price + bonus;
      state.coins += gain; state.totalEarned += gain; state.harvest[plot.crop] += 1; state.harvested += 1;
      if (random() < 0.35) { state.seeds[plot.crop] += 1; state.message = `Harvested ${crop.name} +${gain}c${bonus ? ' (season bonus!)' : ''} and found a seed!`; }
      else state.message = `Harvested ${crop.name} +${gain}c${bonus ? ' (season bonus!)' : ''}.`;
      plot.crop = -1; plot.growth = 0; plot.wilt = 0;
      return EVENT_HARVESTED;
    }
    return EVENT_NONE;
  }
  function endDay() {
    if (state.yearOver) return EVENT_NONE;
    const winter = seasonIndexOf(state.day) === 3;
    for (const plot of plots) {
      if (plot.crop >= 0) {
        if (plot.water > 0.25 && !winter) { plot.growth += winter ? 0.4 : 1; plot.wilt = 0; }
        else if (plot.water > 0.25 && winter) { plot.growth += 0.4; plot.wilt = 0; }
        else { plot.wilt += 1; if (plot.wilt >= 3) { plot.crop = -1; plot.growth = 0; plot.wilt = 0; state.message = 'A dry crop wilted away! Water every day.'; } }
      }
      plot.water = Math.max(0, plot.water - 0.55);
    }
    state.raining = random() < 0.22;
    if (state.raining) for (const plot of plots) plot.water = 1;
    state.day += 1;
    if (state.day > YEAR_DAYS) { state.yearOver = true; state.message = 'The year is over!'; return EVENT_DAY | EVENT_YEAR_END; }
    const s = SEASONS[seasonIndexOf(state.day)];
    state.message = state.raining ? `Rain! All beds watered. ${s.name}, day ${seasonDayOf(state.day)}.` : `${s.name}, day ${seasonDayOf(state.day)} of ${DAYS_PER_SEASON}. ${winterNote(state.day)}`;
    return EVENT_DAY;
  }
  function winterNote(day) { return seasonIndexOf(day) === 3 ? 'Winter: growth is slow.' : 'Water, then harvest ripe crops.'; }
  function step(dt) { state.anim += dt; if (state.splashT > 0) state.splashT -= dt; }
  return { state, reset, applyTool, endDay, step, plotAt };
}
