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
export const MAX_COMBO_BONUS_STEPS = 8;
export const COMBO_STEP_MULTIPLIER = 0.1;

export const ITEMS_PER_RANK = 12;

export const CRIT_CHANCE_LEVELS: readonly number[] = [
  0.05, 0.09, 0.13, 0.18, 0.24, 0.30,
];

export const MIN_TIER_LEVELS: readonly number[] = [1, 2, 3, 4, 5, 6];

export const DEFAULT_RECORD_TARGET = 100;

export const POCKET_UNLOCK_COSTS: readonly number[] = [10, 25];

export const GENERATOR_PURCHASE_BONUS_DIAMONDS = 5;
export const DIAMOND_EXCHANGE_AMOUNT = 5;

export function getPocketUnlockCost(slotIndex: number): number {
  return POCKET_UNLOCK_COSTS[slotIndex] ?? 25 + (slotIndex - 1) * 20;
}

export function getCellUnlockCost(purchasedCellsCount: number): number {
  const n = Math.max(0, purchasedCellsCount);
  return Math.round(4 + n * 2 + Math.pow(n, 1.15));
}

export function getComboMultiplier(comboCount: number): number {
  const bonusSteps = Math.min(Math.max(0, comboCount - 1), MAX_COMBO_BONUS_STEPS);
  return 1 + bonusSteps * COMBO_STEP_MULTIPLIER;
}

export function getMergeCoins(newTier: number, comboCount: number): number {
  const comboMult = getComboMultiplier(comboCount);
  return Math.max(
    2,
    Math.round(2.0 * Math.pow(1.42, Math.max(0, newTier - 1)) * comboMult),
  );
}

export function getMergeScore(newTier: number, comboCount: number): number {
  const comboMult = getComboMultiplier(comboCount);
  return Math.round(10 * Math.pow(1.55, Math.max(0, newTier - 1)) * comboMult);
}

export function getDiscoveryDiamonds(tier: number): number {
  return 3 + Math.floor(Math.max(1, tier) * 0.75);
}

/** Bonus diamonds awarded on every high-tier merge (tier >= 5) */
export function getHighTierMergeDiamonds(newTier: number): number {
  if (newTier < 5) return 0;
  return 1 + Math.floor((newTier - 5) / 2);
}

/** Bonus diamonds awarded on every 5th combo step (5, 10, 15, ...) */
export function getComboMilestoneDiamonds(comboCount: number): number {
  if (comboCount < 5 || comboCount % 5 !== 0) return 0;
  return Math.min(4, Math.floor(comboCount / 5));
}

/** Coin cost to exchange for DIAMOND_EXCHANGE_AMOUNT diamonds */
export function getDiamondExchangeCost(
  unlockedBranchesCount: number,
  purchasedCellsCount: number,
): number {
  const branches = Math.max(1, unlockedBranchesCount);
  const cells = Math.max(0, purchasedCellsCount);
  return Math.round(350 * Math.pow(1.4, branches - 1) + cells * 50);
}

export function getGeneratorUnlockTierReq(branchIndex: number): number {
  if (branchIndex <= 0) return 0;
  return Math.min(12, 5 + branchIndex);
}

const BASE_GENERATOR_COSTS = [0, 450, 2000, 7500, 24000, 75000, 220000, 650000];

export function getGeneratorCost(branchIndex: number): number {
  if (branchIndex < 0) return 0;
  if (branchIndex < BASE_GENERATOR_COSTS.length) {
    return BASE_GENERATOR_COSTS[branchIndex];
  }
  return Math.round(650000 * Math.pow(3.0, branchIndex - 7));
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
  const base = 150 * Math.pow(2.0, Math.max(0, branchIndex));
  return Math.round(base * Math.pow(2.4, Math.max(0, nextLevel - 1)));
}

export function getMinTierUpgradeCost(branchIndex: number, nextLevel: number): number {
  const base = 400 * Math.pow(2.2, Math.max(0, branchIndex));
  return Math.round(base * Math.pow(3.2, Math.max(0, nextLevel - 1)));
}

export function getMinTierRequiredHighestTier(targetMinTier: number): number {
  return targetMinTier + 2;
}
