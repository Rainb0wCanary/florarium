import type { CellKey } from '../types/game';

export const SAVE_VERSION = 1;
export const STORAGE_KEY = 'florarium_save_v1';

export const MAX_GRID_ROWS = 7;
export const MAX_GRID_COLS = 6;

export const INITIAL_GRID_START_ROW = 0;
export const INITIAL_GRID_END_ROW = 1;
export const INITIAL_GRID_START_COL = MAX_GRID_COLS - 3;
export const INITIAL_GRID_END_COL = MAX_GRID_COLS - 1;

/** Starting board: strictly 3 columns x 2 rows = 6 cells in the top-right corner of 6x7 */
export const INITIAL_GRID_CELLS: readonly CellKey[] = [
  '0,3',
  '0,4',
  '0,5',
  '1,3',
  '1,4',
  '1,5',
];

/** Fixed diamond cost per depth layer (expanding outward from the top-right 3x2 corner) */
export const CELL_LAYER_UNLOCK_COSTS: readonly number[] = [
  15,  // depth 1: row 3 (index 2) & col 4 from right (index 2)
  35,  // depth 2: row 4 (index 3) & col 5 from right (index 1)
  65,  // depth 3: row 5 (index 4) & col 6 from right (index 0)
  110, // depth 4: row 6 (index 5)
  175, // depth 5: row 7 (index 6)
];

export const INITIAL_COINS = 0;
export const INITIAL_DIAMONDS = 10;
export const INITIAL_POCKET_SLOTS = 4;
export const BONUS_CELLS_PER_GENERATOR = 2;

export const COMBO_WINDOW_MS = 8000;
export const COMBO_TIME_UPGRADE_STEP_MS = 1500;
export const MAX_COMBO_BONUS_STEPS = 8;
export const COMBO_STEP_MULTIPLIER = 0.1;

export const DIAMOND_COIN_BOOST_COSTS: readonly number[] = [
  25, 45, 70, 100, 140, 190, 250, 320, 410, 520,
];
export const DIAMOND_COIN_BOOST_STEP = 0.1;

export const DIAMOND_COMBO_TIME_COSTS: readonly number[] = [
  30, 55, 90, 135, 195, 270,
];

export const DIAMOND_CRIT_BOOST_COSTS: readonly number[] = [
  35, 65, 105, 155, 220, 300, 400, 520,
];
export const DIAMOND_CRIT_BOOST_STEP = 0.03;

export const DIAMOND_COIN_CHEST_COST = 20;
export const DIAMOND_HIGH_SPAWN_COST = 35;
export const DIAMOND_BLESS_UPGRADE_COST = 60;

export const ITEMS_PER_RANK = 12;

export const CRIT_CHANCE_LEVELS: readonly number[] = [
  0.05, 0.09, 0.13, 0.18, 0.24, 0.30,
];

export const MIN_TIER_LEVELS: readonly number[] = [1, 2, 3, 4, 5, 6];

export const DEFAULT_RECORD_TARGET = 100;

export const POCKET_UNLOCK_COSTS: readonly number[] = [10, 25, 65, 130];

export const GENERATOR_PURCHASE_BONUS_DIAMONDS = 5;
export const DIAMOND_EXCHANGE_AMOUNT = 5;

export function getPocketUnlockCost(slotIndex: number): number {
  return POCKET_UNLOCK_COSTS[slotIndex] ?? 25 + (slotIndex - 1) * 20;
}

export function getCellUnlockDepth(row: number, col: number): number {
  const rowDepth = Math.max(0, row - INITIAL_GRID_END_ROW);
  const colDepth = Math.max(0, INITIAL_GRID_START_COL - col);
  return Math.max(rowDepth, colDepth);
}

export function getCellUnlockCost(row: number, col: number): number {
  const depth = getCellUnlockDepth(row, col);
  if (depth <= 0) return CELL_LAYER_UNLOCK_COSTS[0];
  const idx = Math.min(depth - 1, CELL_LAYER_UNLOCK_COSTS.length - 1);
  return CELL_LAYER_UNLOCK_COSTS[idx];
}

export function getComboMultiplier(comboCount: number): number {
  const bonusSteps = Math.min(Math.max(0, comboCount - 1), MAX_COMBO_BONUS_STEPS);
  return 1 + bonusSteps * COMBO_STEP_MULTIPLIER;
}

export function getEffectiveComboWindowMs(comboTimeLevel: number = 0): number {
  const safeLevel = Math.max(0, Math.min(comboTimeLevel, DIAMOND_COMBO_TIME_COSTS.length));
  return COMBO_WINDOW_MS + safeLevel * COMBO_TIME_UPGRADE_STEP_MS;
}

export function getDiamondCoinBoostMultiplier(coinBoostLevel: number = 0): number {
  const safeLevel = Math.max(0, Math.min(coinBoostLevel, DIAMOND_COIN_BOOST_COSTS.length));
  return 1 + safeLevel * DIAMOND_COIN_BOOST_STEP;
}

export function getDiamondCritBonus(critBoostLevel: number = 0): number {
  const safeLevel = Math.max(0, Math.min(critBoostLevel, DIAMOND_CRIT_BOOST_COSTS.length));
  return safeLevel * DIAMOND_CRIT_BOOST_STEP;
}

export function getCoinChestReward(
  unlockedBranchesCount: number,
  purchasedCellsCount: number,
): number {
  const base = getDiamondExchangeCost(unlockedBranchesCount, purchasedCellsCount);
  return Math.max(1500, Math.round(base * 4));
}

export function getMergeCoins(
  newTier: number,
  comboCount: number,
  coinBoostLevel: number = 0,
): number {
  const comboMult = getComboMultiplier(comboCount);
  const coinBoost = getDiamondCoinBoostMultiplier(coinBoostLevel);
  return Math.max(
    2,
    Math.round(2.0 * Math.pow(1.42, Math.max(0, newTier - 1)) * comboMult * coinBoost),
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
