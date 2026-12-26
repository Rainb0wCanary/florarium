import type { CellKey } from '../types/game';

export const SAVE_VERSION = 1;
export const STORAGE_KEY = 'florarium_save_v1';

/** Starting board: strictly 3 columns x 2 rows = 6 cells */
export const INITIAL_GRID_CELLS: readonly CellKey[] = [
  '0,0',
  '0,1',
  '0,2',
  '1,0',
  '1,1',
  '1,2',
];

export const INITIAL_COINS = 0;
export const INITIAL_DIAMONDS = 10;
export const INITIAL_POCKET_SLOTS = 2;
export const BONUS_CELLS_PER_GENERATOR = 2;

export const COMBO_WINDOW_MS = 3500;
export const MAX_COMBO_BONUS_STEPS = 10;
export const COMBO_STEP_MULTIPLIER = 0.15;

export const ITEMS_PER_RANK = 12;

export const CRIT_CHANCE_LEVELS: readonly number[] = [
  0.05, 0.09, 0.13, 0.18, 0.24, 0.30,
];

export const MIN_TIER_LEVELS: readonly number[] = [1, 2, 3, 4, 5, 6];

export const DEFAULT_RECORD_TARGET = 100;

export const POCKET_UNLOCK_COSTS: readonly number[] = [15, 35];

export function getPocketUnlockCost(slotIndex: number): number {
  return POCKET_UNLOCK_COSTS[slotIndex] ?? 35 + (slotIndex - 1) * 25;
}

export function getCellUnlockCost(purchasedCellsCount: number): number {
  const n = Math.max(0, purchasedCellsCount);
  return Math.round(5 + n * 3 + Math.pow(n, 1.35));
}

export function getComboMultiplier(comboCount: number): number {
  const bonusSteps = Math.min(Math.max(0, comboCount - 1), MAX_COMBO_BONUS_STEPS);
  return 1 + bonusSteps * COMBO_STEP_MULTIPLIER;
}

export function getMergeCoins(newTier: number, comboCount: number): number {
  const comboMult = getComboMultiplier(comboCount);
  return Math.max(
    3,
    Math.round(3.5 * Math.pow(1.56, Math.max(0, newTier - 1)) * comboMult),
  );
}

export function getMergeScore(newTier: number, comboCount: number): number {
  const comboMult = getComboMultiplier(comboCount);
  return Math.round(10 * Math.pow(1.55, Math.max(0, newTier - 1)) * comboMult);
}

export function getDiscoveryDiamonds(tier: number): number {
  return 2 + Math.floor(Math.max(1, tier) / 2);
}

export function getGeneratorUnlockTierReq(branchIndex: number): number {
  if (branchIndex <= 0) return 0;
  return Math.min(12, 5 + branchIndex);
}

const BASE_GENERATOR_COSTS = [0, 180, 750, 2600, 8500, 26000, 75000, 220000];

export function getGeneratorCost(branchIndex: number): number {
  if (branchIndex < 0) return 0;
  if (branchIndex < BASE_GENERATOR_COSTS.length) {
    return BASE_GENERATOR_COSTS[branchIndex];
  }
  return Math.round(220000 * Math.pow(2.8, branchIndex - 7));
}

export function getCritChanceForLevel(critLevel: number): number {
  const idx = Math.max(0, Math.min(critLevel, CRIT_CHANCE_LEVELS.length - 1));
  return CRIT_CHANCE_LEVELS[idx];
}

export function getMinTierForLevel(minTierLevel: number): number {
  const idx = Math.max(0, Math.min(minTierLevel, MIN_TIER_LEVELS.length - 1));
  return MIN_TIER_LEVELS[idx];
}

export function getCritUpgradeCost(branchIndex: number, nextLevel: number): number {
  const base = 75 * Math.pow(1.85, Math.max(0, branchIndex));
  return Math.round(base * Math.pow(2.2, Math.max(0, nextLevel - 1)));
}

export function getMinTierUpgradeCost(branchIndex: number, nextLevel: number): number {
  const base = 220 * Math.pow(2.0, Math.max(0, branchIndex));
  return Math.round(base * Math.pow(3.0, Math.max(0, nextLevel - 1)));
}

export function getMinTierRequiredHighestTier(targetMinTier: number): number {
  return targetMinTier + 2;
}
