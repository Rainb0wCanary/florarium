import {
  BONUS_CELLS_PER_GENERATOR,
  CRIT_CHANCE_LEVELS,
  DIAMOND_EXCHANGE_AMOUNT,
  GENERATOR_PURCHASE_BONUS_DIAMONDS,
  MIN_TIER_LEVELS,
  TIMED_BOOSTER_CRIT_BONUS,
  TIMED_BOOSTER_DOUBLE_SPAWN_CHANCE,
  getCritChanceForLevel,
  getCritUpgradeCost,
  getDiamondCritBonus,
  getDiamondExchangeCost,
  getGeneratorCost,
  getGeneratorUnlockTierReq,
  getMinTierForLevel,
  getMinTierRequiredHighestTier,
  getMinTierUpgradeCost,
} from '../config/balance';
import { getBranchByIndex, getBranchIndexById } from '../config/branches';
import type {
  CellKey,
  EngineResult,
  GameState,
  GeneratorInstance,
  ItemInstance,
  SpawnedEntry,
} from '../types/game';
import {
  getCellDistance,
  getEmptyUnlockedCells,
  isCellEmptyUnlocked,
  unlockBonusCellsNearCenter,
} from './grid';
import { allocateItemId, registerDiscovery } from './merge';

export interface PlaceGeneratorEvent {
  generator: GeneratorInstance;
}

export function placePendingGenerator(
  state: GameState,
  cellKey: CellKey,
): EngineResult<PlaceGeneratorEvent> {
  if (!state.pendingGeneratorBranchId) {
    return { ok: false, reason: 'NO_PENDING_GENERATOR', state };
  }
  if (!isCellEmptyUnlocked(state, cellKey)) {
    return { ok: false, reason: 'CELL_NOT_EMPTY_UNLOCKED', state };
  }

  const branchId = state.pendingGeneratorBranchId;
  const generator: GeneratorInstance = {
    id: `gen_${branchId}`,
    branchId,
    cellKey,
    critLevel: 0,
    minTierLevel: 0,
  };

  return {
    ok: true,
    state: {
      ...state,
      generators: [...state.generators, generator],
      pendingGeneratorBranchId: null,
    },
    event: { generator },
  };
}

export interface MoveGeneratorEvent {
  generatorId: string;
  fromKey: CellKey;
  toKey: CellKey;
}

export function moveGenerator(
  state: GameState,
  generatorId: string,
  targetCellKey: CellKey,
): EngineResult<MoveGeneratorEvent> {
  const idx = state.generators.findIndex((g) => g.id === generatorId);
  if (idx === -1) {
    return { ok: false, reason: 'GENERATOR_NOT_FOUND', state };
  }
  const gen = state.generators[idx];
  if (gen.cellKey === targetCellKey) {
    return { ok: false, reason: 'SAME_CELL', state };
  }
  if (!isCellEmptyUnlocked(state, targetCellKey)) {
    return { ok: false, reason: 'CELL_NOT_EMPTY_UNLOCKED', state };
  }

  const generators = state.generators.map((g, i) =>
    i === idx ? { ...g, cellKey: targetCellKey } : g,
  );

  return {
    ok: true,
    state: { ...state, generators },
    event: {
      generatorId,
      fromKey: gen.cellKey,
      toKey: targetCellKey,
    },
  };
}

export interface ActivateGeneratorEvent {
  generatorId: string;
  branchId: string;
  boardFull: boolean;
  spawned: SpawnedEntry[];
}

export function activateGenerator(
  state: GameState,
  generatorId: string,
  rng: () => number = Math.random,
  now: number = Date.now(),
): EngineResult<ActivateGeneratorEvent> {
  const gen = state.generators.find((g) => g.id === generatorId);
  if (!gen) {
    return { ok: false, reason: 'GENERATOR_NOT_FOUND', state };
  }

  const emptyCells = getEmptyUnlockedCells(state);
  if (emptyCells.length === 0) {
    return {
      ok: true,
      reason: 'BOARD_FULL',
      state,
      event: {
        generatorId: gen.id,
        branchId: gen.branchId,
        boardFull: true,
        spawned: [],
      },
    };
  }

  // Sort by distance from generator so the UI can animate a lovely wave outward
  const orderedCells = [...emptyCells].sort((a, b) => {
    const da = getCellDistance(gen.cellKey, a);
    const db = getCellDistance(gen.cellKey, b);
    if (Math.abs(da - db) > 1e-6) return da - db;
    return a.localeCompare(b);
  });

  // Spawn 1 item in the closest empty unlocked cell (or 2 items when double_spawn procs)
  const critBoosterBonus =
    (state.activeBoosters?.crit_boost ?? 0) > now ? TIMED_BOOSTER_CRIT_BONUS : 0;
  const critChance = Math.min(
    0.95,
    getCritChanceForLevel(gen.critLevel) +
      getDiamondCritBonus(state.diamondUpgrades?.critBoostLevel ?? 0) +
      critBoosterBonus,
  );
  const minTier = getMinTierForLevel(gen.minTierLevel);

  const doubleSpawnActive = (state.activeBoosters?.double_spawn ?? 0) > now;
  const spawnCount =
    doubleSpawnActive &&
    orderedCells.length >= 2 &&
    rng() < TIMED_BOOSTER_DOUBLE_SPAWN_CHANCE
      ? 2
      : 1;

  let workingState = state;
  const spawned: SpawnedEntry[] = [];

  for (let i = 0; i < spawnCount; i++) {
    const targetCell = orderedCells[i];
    const isCrit = rng() < critChance;
    const tier = isCrit ? minTier + 1 : minTier;
    const { id, nextCounter } = allocateItemId(workingState);
    const item: ItemInstance = {
      id,
      branchId: gen.branchId,
      tier,
      createdAt: now,
    };

    const withItem: GameState = {
      ...workingState,
      items: {
        ...workingState.items,
        [targetCell]: item,
      },
      nextIdCounter: nextCounter,
    };

    const { state: nextState, discovery } = registerDiscovery(
      withItem,
      gen.branchId,
      tier,
      targetCell,
    );
    workingState = nextState;

    spawned.push({
      cellKey: targetCell,
      item,
      isCrit,
      distance: getCellDistance(gen.cellKey, targetCell),
      discovery,
    });
  }

  return {
    ok: true,
    state: workingState,
    event: {
      generatorId: gen.id,
      branchId: gen.branchId,
      boardFull: false,
      spawned,
    },
  };
}

export interface GeneratorUnlockStatus {
  branchIndex: number;
  branchId: string;
  owned: boolean;
  isPending: boolean;
  unlockedByTier: boolean;
  requiredBranchId: string | null;
  requiredTier: number;
  currentPrevTier: number;
  cost: number;
  canBuy: boolean;
}

export function getGeneratorUnlockStatus(
  state: GameState,
  branchIndex: number,
): GeneratorUnlockStatus {
  const branch = getBranchByIndex(branchIndex);
  const owned = state.unlockedBranchIndices.includes(branchIndex);
  const isPending = state.pendingGeneratorBranchId === branch.id;
  const cost = getGeneratorCost(branchIndex);

  if (branchIndex === 0) {
    return {
      branchIndex,
      branchId: branch.id,
      owned,
      isPending,
      unlockedByTier: true,
      requiredBranchId: null,
      requiredTier: 0,
      currentPrevTier: 0,
      cost,
      canBuy: false,
    };
  }

  const prevBranch = getBranchByIndex(branchIndex - 1);
  const requiredTier = getGeneratorUnlockTierReq(branchIndex);
  const currentPrevTier = state.highestTierByBranch[prevBranch.id] ?? 0;
  const prevOwned = state.unlockedBranchIndices.includes(branchIndex - 1);
  const unlockedByTier = prevOwned && currentPrevTier >= requiredTier;
  const canBuy =
    !owned &&
    !state.pendingGeneratorBranchId &&
    unlockedByTier &&
    state.coins >= cost;

  return {
    branchIndex,
    branchId: branch.id,
    owned,
    isPending,
    unlockedByTier,
    requiredBranchId: prevBranch.id,
    requiredTier,
    currentPrevTier,
    cost,
    canBuy,
  };
}

export function isGeneratorUnlockedForPurchase(
  state: GameState,
  branchIndex: number,
): boolean {
  return getGeneratorUnlockStatus(state, branchIndex).unlockedByTier;
}

export function getNextAvailableBranchIndex(state: GameState): number {
  let maxOwned = -1;
  for (const idx of state.unlockedBranchIndices) {
    if (idx > maxOwned) maxOwned = idx;
  }
  return maxOwned + 1;
}

export interface BuyGeneratorEvent {
  branchIndex: number;
  branchId: string;
  cost: number;
  bonusCellsAdded: CellKey[];
  bonusDiamonds: number;
}

export function buyGenerator(
  state: GameState,
  branchIndex: number,
): EngineResult<BuyGeneratorEvent> {
  const status = getGeneratorUnlockStatus(state, branchIndex);
  if (status.owned) {
    return { ok: false, reason: 'ALREADY_OWNED', state };
  }
  if (state.pendingGeneratorBranchId) {
    return { ok: false, reason: 'PENDING_GENERATOR_EXISTS', state };
  }
  if (!status.unlockedByTier) {
    return { ok: false, reason: 'TIER_REQUIREMENT_NOT_MET', state };
  }
  if (state.coins < status.cost) {
    return { ok: false, reason: 'NOT_ENOUGH_COINS', state };
  }

  const { unlockedCells, added } = unlockBonusCellsNearCenter(
    state.unlockedCells,
    BONUS_CELLS_PER_GENERATOR,
  );
  const bonusDiamonds = GENERATOR_PURCHASE_BONUS_DIAMONDS;

  return {
    ok: true,
    state: {
      ...state,
      coins: state.coins - status.cost,
      diamonds: state.diamonds + bonusDiamonds,
      unlockedCells,
      unlockedBranchIndices: [...state.unlockedBranchIndices, branchIndex].sort(
        (a, b) => a - b,
      ),
      pendingGeneratorBranchId: status.branchId,
    },
    event: {
      branchIndex,
      branchId: status.branchId,
      cost: status.cost,
      bonusCellsAdded: added,
      bonusDiamonds,
    },
  };
}

export function exchangeCoinsForDiamonds(
  state: GameState,
): EngineResult<{ coinsSpent: number; diamondsGained: number }> {
  const prevExchanges = state.stats.diamondExchangesCount ?? 0;
  const cost = getDiamondExchangeCost(
    state.unlockedBranchIndices.length,
    state.stats.purchasedCellsCount,
    prevExchanges,
  );
  if (state.coins < cost) {
    return { ok: false, reason: 'NOT_ENOUGH_COINS', state };
  }
  return {
    ok: true,
    state: {
      ...state,
      coins: state.coins - cost,
      diamonds: state.diamonds + DIAMOND_EXCHANGE_AMOUNT,
      stats: {
        ...state.stats,
        diamondExchangesCount: prevExchanges + 1,
      },
    },
    event: {
      coinsSpent: cost,
      diamondsGained: DIAMOND_EXCHANGE_AMOUNT,
    },
  };
}

export interface GeneratorUpgradeInfo {
  critNextLevel: number | null;
  critNextChance: number | null;
  critCost: number | null;
  canUpgradeCrit: boolean;
  minTierNextLevel: number | null;
  minTierNextValue: number | null;
  minTierRequiredHighest: number | null;
  minTierUnlockedByProgress: boolean;
  minTierCost: number | null;
  canUpgradeMinTier: boolean;
}

export function getGeneratorUpgradeInfo(
  state: GameState,
  generator: GeneratorInstance,
): GeneratorUpgradeInfo {
  const branchIndex = getBranchIndexById(generator.branchId);
  const highestInBranch = state.highestTierByBranch[generator.branchId] ?? 0;

  const hasNextCrit = generator.critLevel + 1 < CRIT_CHANCE_LEVELS.length;
  const critNextLevel = hasNextCrit ? generator.critLevel + 1 : null;
  const critNextChance =
    critNextLevel !== null ? getCritChanceForLevel(critNextLevel) : null;
  const critCost =
    critNextLevel !== null ? getCritUpgradeCost(branchIndex, critNextLevel) : null;
  const canUpgradeCrit = critCost !== null && state.coins >= critCost;

  const hasNextMinTier = generator.minTierLevel + 1 < MIN_TIER_LEVELS.length;
  const minTierNextLevel = hasNextMinTier ? generator.minTierLevel + 1 : null;
  const minTierNextValue =
    minTierNextLevel !== null ? getMinTierForLevel(minTierNextLevel) : null;
  const minTierRequiredHighest =
    minTierNextValue !== null
      ? getMinTierRequiredHighestTier(minTierNextValue)
      : null;
  const minTierUnlockedByProgress =
    minTierRequiredHighest !== null && highestInBranch >= minTierRequiredHighest;
  const minTierCost =
    minTierNextLevel !== null
      ? getMinTierUpgradeCost(branchIndex, minTierNextLevel)
      : null;
  const canUpgradeMinTier =
    minTierCost !== null && minTierUnlockedByProgress && state.coins >= minTierCost;

  return {
    critNextLevel,
    critNextChance,
    critCost,
    canUpgradeCrit,
    minTierNextLevel,
    minTierNextValue,
    minTierRequiredHighest,
    minTierUnlockedByProgress,
    minTierCost,
    canUpgradeMinTier,
  };
}

export function upgradeGeneratorCrit(
  state: GameState,
  generatorId: string,
): EngineResult<{ generatorId: string; newLevel: number; cost: number }> {
  const gen = state.generators.find((g) => g.id === generatorId);
  if (!gen) return { ok: false, reason: 'GENERATOR_NOT_FOUND', state };

  const info = getGeneratorUpgradeInfo(state, gen);
  if (info.critNextLevel === null || info.critCost === null) {
    return { ok: false, reason: 'MAX_LEVEL', state };
  }
  if (state.coins < info.critCost) {
    return { ok: false, reason: 'NOT_ENOUGH_COINS', state };
  }

  return {
    ok: true,
    state: {
      ...state,
      coins: state.coins - info.critCost,
      generators: state.generators.map((g) =>
        g.id === generatorId ? { ...g, critLevel: info.critNextLevel! } : g,
      ),
    },
    event: {
      generatorId,
      newLevel: info.critNextLevel,
      cost: info.critCost,
    },
  };
}

export function upgradeGeneratorMinTier(
  state: GameState,
  generatorId: string,
): EngineResult<{ generatorId: string; newLevel: number; cost: number }> {
  const gen = state.generators.find((g) => g.id === generatorId);
  if (!gen) return { ok: false, reason: 'GENERATOR_NOT_FOUND', state };

  const info = getGeneratorUpgradeInfo(state, gen);
  if (info.minTierNextLevel === null || info.minTierCost === null) {
    return { ok: false, reason: 'MAX_LEVEL', state };
  }
  if (!info.minTierUnlockedByProgress) {
    return { ok: false, reason: 'TIER_REQUIREMENT_NOT_MET', state };
  }
  if (state.coins < info.minTierCost) {
    return { ok: false, reason: 'NOT_ENOUGH_COINS', state };
  }

  return {
    ok: true,
    state: {
      ...state,
      coins: state.coins - info.minTierCost,
      generators: state.generators.map((g) =>
        g.id === generatorId ? { ...g, minTierLevel: info.minTierNextLevel! } : g,
      ),
    },
    event: {
      generatorId,
      newLevel: info.minTierNextLevel,
      cost: info.minTierCost,
    },
  };
}
