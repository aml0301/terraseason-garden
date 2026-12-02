// Screenshot scenes for ?shot=start|play|end&seed=N. Each scene drives the
// real world rules (plant, water, end day, harvest) to a fixed state, so the
// frame is a true render of the game and the same seed gives the same frame.
import { BOARD } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

function plant(world, index, crop) { world.state.tool = `seed:${crop}`; world.applyTool(index); }
function water(world, index) { world.state.tool = 'water'; world.applyTool(index); }
function harvest(world, index) { world.state.tool = 'harvest'; world.applyTool(index); }
function waterAll(world) { for (let i = 0; i < world.state.plots.length; i += 1) if (world.state.plots[i].crop >= 0) water(world, i); }

export function stageShot(name, world) {
  world.reset();
  const total = BOARD.cols * BOARD.rows;
  if (name === 'start') {
    plant(world, 0, 0); plant(world, 1, 1); plant(world, 2, 2);
    water(world, 0); water(world, 1);
    world.state.gardener = { col: 1, row: 0 };
    world.state.tool = 'water';
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'end') {
    // Play a full year quickly: plant everything, water daily, harvest ripe.
    for (let i = 0; i < total; i += 1) plant(world, i, i % 3);
    for (let d = 0; d < 28 && !world.state.yearOver; d += 1) {
      waterAll(world); world.endDay();
      for (let i = 0; i < total; i += 1) { harvest(world, i); if (world.state.plots[i].crop < 0) plant(world, i, (i + d) % 3); }
    }
    return { screen: SCREEN_OVER, best: world.state.totalEarned };
  }
  // play: mid-Summer, beds at every growth stage, gardener mid-watering.
  for (let i = 0; i < total; i += 1) plant(world, i, i % 3);
  for (let d = 0; d < 9; d += 1) { waterAll(world); world.endDay(); }
  // Stagger: clear some beds and replant so stages 0..4 all show at once.
  for (const i of [3, 7, 12, 16]) { harvest(world, i); if (world.state.plots[i].crop < 0) plant(world, i, i % 3); }
  waterAll(world); world.endDay();
  for (const i of [5, 10, 18]) { harvest(world, i); if (world.state.plots[i].crop < 0) plant(world, i, (i + 1) % 3); }
  for (let i = 0; i < total; i += 1) if (i % 4 !== 0) water(world, i);
  world.state.gardener = { col: 3, row: 2 };
  world.state.tool = 'water';
  world.state.message = 'Summer: tomatoes pay +50%! Water daily, harvest ripe crops.';
  return { screen: SCREEN_PLAY, best: world.state.totalEarned };
}
