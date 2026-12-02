// Crop catalogue: three crops that pay off on different schedules.
// growDays = watered days to maturity; season = season index that pays a bonus.
export const CROPS = [
  { id: 'carrot', name: 'Carrot', growDays: 2, price: 6, seedCost: 2, season: 0, leaf: '#3f9e4d', fruit: '#f2853a', startSeeds: 8 },
  { id: 'tomato', name: 'Tomato', growDays: 4, price: 14, seedCost: 4, season: 1, leaf: '#2e7d32', fruit: '#e23b3b', startSeeds: 5 },
  { id: 'pumpkin', name: 'Pumpkin', growDays: 7, price: 30, seedCost: 7, season: 2, leaf: '#558b2f', fruit: '#f5a623', startSeeds: 3 },
];
export const STAGE_NAMES = ['seed', 'sprout', 'leafy', 'budding', 'ripe'];
export function stageOf(plot) {
  if (plot.crop < 0) return -1;
  const crop = CROPS[plot.crop];
  const ratio = plot.growth / crop.growDays;
  if (ratio >= 1) return 4;
  if (ratio >= 0.66) return 3;
  if (ratio >= 0.33) return 2;
  if (ratio > 0) return 1;
  return 0;
}
export function isRipe(plot) { return stageOf(plot) === 4; }
