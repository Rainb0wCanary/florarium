import {
  DIAMOND_COIN_BOOST_COSTS,
  DIAMOND_COIN_CHEST_COST,
  DIAMOND_COMBO_TIME_COSTS,
  DIAMOND_CRIT_BOOST_COSTS,
  DIAMOND_HIGH_SPAWN_MAX_TIER,
  getCoinChestReward,
  getDiamondBlessUpgradeCost,
  getDiamondHighSpawnCost,
  getTimedBoosterConfig,
} from '../config/balance';
import { getBranchByIndex } from '../config/branches';
import type {
  ActiveBoosters,
  CellKey,
  DiscoveryEvent,
  EngineResult,
  GameState,
  ItemInstance,
  TimedBoosterId,
} from '../types/game';
import { allocateItemId, registerDiscovery } from './merge';

export type DiamondUpgradeKind = 'coinBoost' | 'comboTime' | 'critBoost';

export interface DiamondUpgradePurchaseEvent {
  kind: DiamondUpgradeKind;
  newLevel: number;
  cost: number;
}

export function getDiamondUpgradeNextCost(
  state: GameState,
  kind: DiamondUpgradeKind,
): number | null {
  switch (kind) {
    case 'coinBoost':
      return DIAMOND_COIN_BOOST_COSTS[state.diamondUpgrades.coinBoostLevel] ?? null;
    case 'comboTime':
      return DIAMOND_COMBO_TIME_COSTS[state.diamondUpgrades.comboTimeLevel] ?? null;
    case 'critBoost':
      return DIAMOND_CRIT_BOOST_COSTS[state.diamondUpgrades.critBoostLevel] ?? null;
  }
}

export function buyDiamondUpgrade(
  state: GameState,
  kind: DiamondUpgradeKind,
): EngineResult<DiamondUpgradePurchaseEvent> {
  const cost = getDiamondUpgradeNextCost(state, kind);
  if (cost === null) {
    return { ok: false, reason: 'MAX_LEVEL', state };
  }
  if (state.diamonds < cost) {
    return { ok: false, reason: 'NOT_ENOUGH_DIAMONDS', state };
  }

  const nextUpgrades = { ...state.diamondUpgrades };
  let newLevel = 0;
  if (kind === 'coinBoost') {
    newLevel = nextUpgrades.coinBoostLevel + 1;
    nextUpgrades.coinBoostLevel = newLevel;
  } else if (kind === 'comboTime') {
    newLevel = nextUpgrades.comboTimeLevel + 1;
    nextUpgrades.comboTimeLevel = newLevel;
  } else {
    newLevel = nextUpgrades.critBoostLevel + 1;
    nextUpgrades.critBoostLevel = newLevel;
  }

  return {
    ok: true,
    state: {
      ...state,
      diamonds: state.diamonds - cost,
      diamondUpgrades: nextUpgrades,
      stats: {
        ...state.stats,
        diamondShopPurchases: state.stats.diamondShopPurchases + 1,
      },
    },
    event: { kind, newLevel, cost },
  };
}

export interface DiamondCoinChestEvent {
  diamondsSpent: number;
  coinsAwarded: number;
}

export function buyDiamondCoinChest(
  state: GameState,
): EngineResult<DiamondCoinChestEvent> {
  const cost = DIAMOND_COIN_CHEST_COST;
  if (state.diamonds < cost) {
    return { ok: false, reason: 'NOT_ENOUGH_DIAMONDS', state };
  }

  const coinsAwarded = getCoinChestReward(
    state.unlockedBranchIndices.length,
    state.stats.purchasedCellsCount,
  );

  return {
    ok: true,
    state: {
      ...state,
      diamonds: state.diamonds - cost,
      coins: state.coins + coinsAwarded,
      stats: {
        ...state.stats,
        diamondShopPurchases: state.stats.diamondShopPurchases + 1,
      },
    },
    event: { diamondsSpent: cost, coinsAwarded },
  };
}

export interface DiamondHighSpawnEvent {
  diamondsSpent: number;
  cellKey: CellKey;
  item: ItemInstance;
  discovery: DiscoveryEvent | null;
}

export function getCurrentHighSpawnCost(state: GameState): number {
  const candidateBranchIds =
    state.generators.length > 0
      ? state.generators.map((g) => g.branchId)
      : state.unlockedBranchIndices.map((idx) => getBranchByIndex(idx).id);
  let maxTier = 1;
  for (const branchId of candidateBranchIds) {
    const t = state.highestTierByBranch[branchId] ?? 1;
    if (t > maxTier) maxTier = t;
  }
  return getDiamondHighSpawnCost(maxTier);
}

export function getCurrentBlessUpgradeCost(state: GameState): number {
  let topTier = 1;
  for (const item of Object.values(state.items)) {
    if (item.tier > topTier) topTier = item.tier;
  }
  return getDiamondBlessUpgradeCost(topTier);
}

export function buyDiamondHighSpawn(
  state: GameState,
  rng: () => number = Math.random,
  now: number = Date.now(),
): EngineResult<DiamondHighSpawnEvent> {
  const cost = getCurrentHighSpawnCost(state);
  if (state.diamonds < cost) {
    return { ok: false, reason: 'NOT_ENOUGH_DIAMONDS', state };
  }

  const generatorCells = new Set(state.generators.map((g) => g.cellKey));
  const emptyCells = state.unlockedCells.filter(
    (k) => !generatorCells.has(k) && !state.items[k],
  );
  if (emptyCells.length === 0) {
    return { ok: false, reason: 'BOARD_FULL', state };
  }

  // Pick a random unlocked branch (favoring owned generators)
  const candidateBranchIds =
    state.generators.length > 0
      ? state.generators.map((g) => g.branchId)
      : state.unlockedBranchIndices.map((idx) => getBranchByIndex(idx).id);

  const branchId =
    candidateBranchIds[Math.floor(rng() * candidateBranchIds.length)] ?? 'sakura';
  const highestForBranch = state.highestTierByBranch[branchId] ?? 1;
  const spawnTier = Math.max(
    4,
    Math.min(DIAMOND_HIGH_SPAWN_MAX_TIER, highestForBranch - 2),
  );
  const targetCell =
    emptyCells[Math.floor(rng() * emptyCells.length)] ?? emptyCells[0];

  const { id, nextCounter } = allocateItemId(state);
  const item: ItemInstance = {
    id,
    branchId,
    tier: spawnTier,
    createdAt: now,
  };

  const baseNext: GameState = {
    ...state,
    diamonds: state.diamonds - cost,
    items: {
      ...state.items,
      [targetCell]: item,
    },
    nextIdCounter: nextCounter,
    stats: {
      ...state.stats,
      diamondShopPurchases: state.stats.diamondShopPurchases + 1,
    },
  };

  const { state: finalState, discovery } = registerDiscovery(
    baseNext,
    branchId,
    spawnTier,
    targetCell,
  );

  return {
    ok: true,
    state: finalState,
    event: {
      diamondsSpent: cost,
      cellKey: targetCell,
      item,
      discovery,
    },
  };
}

export interface DiamondBlessUpgradeEvent {
  diamondsSpent: number;
  cellKey: CellKey;
  previousTier: number;
  item: ItemInstance;
  discovery: DiscoveryEvent | null;
}

export function buyDiamondBlessUpgrade(
  state: GameState,
  rng: () => number = Math.random,
  now: number = Date.now(),
): EngineResult<DiamondBlessUpgradeEvent> {
  const entries = Object.entries(state.items) as [CellKey, ItemInstance][];
  if (entries.length === 0) {
    return { ok: false, reason: 'NO_ITEMS_ON_BOARD', state };
  }

  const cost = getCurrentBlessUpgradeCost(state);
  if (state.diamonds < cost) {
    return { ok: false, reason: 'NOT_ENOUGH_DIAMONDS', state };
  }

  // Sort by highest tier first, pick randomly among the top 3 highest items
  const sorted = [...entries].sort((a, b) => b[1].tier - a[1].tier);
  const pool = sorted.slice(0, Math.min(3, sorted.length));
  const [cellKey, chosen] = pool[Math.floor(rng() * pool.length)] ?? pool[0];

  const upgradedItem: ItemInstance = {
    ...chosen,
    tier: chosen.tier + 1,
    createdAt: now,
  };

  const baseNext: GameState = {
    ...state,
    diamonds: state.diamonds - cost,
    items: {
      ...state.items,
      [cellKey]: upgradedItem,
    },
    stats: {
      ...state.stats,
      diamondShopPurchases: state.stats.diamondShopPurchases + 1,
    },
  };

  const { state: finalState, discovery } = registerDiscovery(
    baseNext,
    upgradedItem.branchId,
    upgradedItem.tier,
    cellKey,
  );

  return {
    ok: true,
    state: finalState,
    event: {
      diamondsSpent: cost,
      cellKey,
      previousTier: chosen.tier,
      item: upgradedItem,
      discovery,
    },
  };
}

export function getBoosterRemainingMs(
  state: GameState,
  boosterId: TimedBoosterId,
  now: number = Date.now(),
): number {
  const expiresAt = state.activeBoosters?.[boosterId] ?? 0;
  return Math.max(0, expiresAt - now);
}

export function isBoosterActive(
  state: GameState,
  boosterId: TimedBoosterId,
  now: number = Date.now(),
): boolean {
  return getBoosterRemainingMs(state, boosterId, now) > 0;
}

export interface TimedBoosterPurchaseEvent {
  boosterId: TimedBoosterId;
  cost: number;
  expiresAt: number;
}

export function buyTimedBooster(
  state: GameState,
  boosterId: TimedBoosterId,
  now: number = Date.now(),
): EngineResult<TimedBoosterPurchaseEvent> {
  if (isBoosterActive(state, boosterId, now)) {
    return { ok: false, reason: 'BOOSTER_ALREADY_ACTIVE', state };
  }

  const config = getTimedBoosterConfig(boosterId);
  if (state.diamonds < config.diamondCost) {
    return { ok: false, reason: 'NOT_ENOUGH_DIAMONDS', state };
  }

  // Prune any expired boosters and activate the chosen one (no stacking)
  const nextBoosters: ActiveBoosters = {};
  if (state.activeBoosters) {
    for (const [k, exp] of Object.entries(state.activeBoosters) as [
      TimedBoosterId,
      number,
    ][]) {
      if (typeof exp === 'number' && exp > now) {
        nextBoosters[k] = exp;
      }
    }
  }
  const expiresAt = now + config.durationMs;
  nextBoosters[boosterId] = expiresAt;

  return {
    ok: true,
    state: {
      ...state,
      diamonds: state.diamonds - config.diamondCost,
      activeBoosters: nextBoosters,
      stats: {
        ...state.stats,
        diamondShopPurchases: state.stats.diamondShopPurchases + 1,
        timedBoostersUsed: (state.stats.timedBoostersUsed ?? 0) + 1,
      },
    },
    event: {
      boosterId,
      cost: config.diamondCost,
      expiresAt,
    },
  };
}
