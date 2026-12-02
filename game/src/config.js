// TerraSeason Garden: board layout, clock and season constants.
export const BOARD = { cols: 5, rows: 4, x: 60, y: 198, cell: 110, gap: 12 };
export const STEP = 1 / 60;
export const DAYS_PER_SEASON = 7;
export const SEASONS = [
  { name: 'Spring', sky: '#bfe3ff', grass: '#8fce6e', accent: '#ffb7d5' },
  { name: 'Summer', sky: '#ffe9a8', grass: '#6fbf4d', accent: '#ffd23f' },
  { name: 'Autumn', sky: '#ffd9b0', grass: '#c9a04e', accent: '#e07a3f' },
  { name: 'Winter', sky: '#dfe9f5', grass: '#eef3f7', accent: '#7fb3d5' },
];
export const YEAR_DAYS = DAYS_PER_SEASON * SEASONS.length;
export const BEST_KEY = 'terraseason-garden-best';
export const GOAL_COINS = 120;
