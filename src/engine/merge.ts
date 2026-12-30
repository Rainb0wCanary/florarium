import {
  TIMED_BOOSTER_DIAMOND_DROP_CHANCE,
  TIMED_BOOSTER_LUCKY_COINS_CHANCE,
  TIMED_BOOSTER_LUCKY_COINS_MULT,
  TIMED_BOOSTER_TIER_SURGE_CHANCE,
  TIMED_BOOSTER_TIER_SURGE_MAX_TIER,
  getComboMilestoneDiamonds,
  getDiscoveryDiamonds,
  getEffectiveComboWindowMs,
  getHighTierMergeDiamonds,
  getMergeCoins,
  getMergeScore,
} from '../config/balance';
import {
  getBranchDefinition,
  getBranchYieldMultiplier,
} from '../config/branches';
import type {
  CellKey,
  DiscoveryEvent,
  EngineDirection,
  EngineResult,
  GameState,
  ItemInstance,
} from '../types/game';
import {
  getCellDistance,
  getEmptyUnlockedCells,
  isCellOccupiedByGenerator,
  isCellUnlocked,
  parseCellKey,
  toCellKey,
} from './grid';

export function makeDiscoveryKey(branchId: string, tier: number): string {
  return `${branchId}:${tier}`;
}

export function canMergeItems(a: ItemInstance | undefined | null, b: ItemInstance | undefined | null): boolean {
  if (!a || !b) return false;
  return a.branchId === b.branchId && a.tier === b.tier;
}

export function allocateItemId(state: GameState): { id: string; nextCounter: number } {
  return {
    id: `it_${state.nextIdCounter}`,
    nextCounter: state.nextIdCounter + 1,
  };
}

export function registerDiscovery(
  state: GameState,
  branchId: string,
  tier: number,
  cellKey?: CellKey,
): { state: GameState; discovery: DiscoveryEvent | null } {
  const key = makeDiscoveryKey(branchId, tier);
  const prevHighest = state.highestTierByBranch[branchId] ?? 0;
  const highestTierByBranch =
    tier > prevHighest
      ? { ...state.highestTierByBranch, [branchId]: tier }
      : state.highestTierByBranch;

  if (state.discoveredItems[key]) {
    return {
      state:
        tier > prevHighest
          ? { ...state, highestTierByBranch }
          : state,
      discovery: null,
    };
  }

  const diamondsAwarded = getDiscoveryDiamonds(tier);
  const discoveredItems = { ...state.discoveredItems, [key]: true };
  return {
    state: {
      ...state,
      discoveredItems,
      highestTierByBranch,
      diamonds: state.diamonds + diamondsAwarded,
      stats: {
        ...state.stats,
        uniqueDiscoveredCount: Object.keys(discoveredItems).length,
      },
    },
    discovery: {
      branchId,
      tier,
      diamondsAwarded,
      cellKey,
    },
  };
}

export interface BoardInteractionEvent {
  action: 'merge' | 'move' | 'swap';
  fromKey: CellKey;
  toKey: CellKey;
  mergedItem?: ItemInstance;
  coinsEarned?: number;
  bonusDiamonds?: number;
  scoreEarned?: number;
  comboCount?: number;
  newBest?: boolean;
  tierSurged?: boolean;
  luckyCoins?: boolean;
  discovery?: DiscoveryEvent | null;
}

/**
 * Applies a completed merge of two identical items onto `targetCellKey`,
 * updating coins, combo, record bar score, best score, stats, and discovery/bonus diamonds.
 * Note: NEVER resets currentRecordScore.
 */
export function applyMergeOutcome(
  baseState: GameState,
  branchId: string,
  newTier: number,
  targetCellKey: CellKey,
  now: number,
  rng: () => number = Math.random,
): {
  state: GameState;
  mergedItem: ItemInstance;
  coinsEarned: number;
  bonusDiamonds: number;
  scoreEarned: number;
  comboCount: number;
  newBest: boolean;
  tierSurged: boolean;
  luckyCoins: boolean;
  discovery: DiscoveryEvent | null;
} {
  const branchDef = getBranchDefinition(branchId);
  const family = branchDef.family;
  const branchYieldMult = getBranchYieldMultiplier(branchId);

  const comboFreezeActive = (baseState.activeBoosters?.combo_freeze ?? 0) > now;
  const sakuraComboBonusMs = family === 'sakura' ? 1500 : 0;
  const comboWindowMs =
    getEffectiveComboWindowMs(
      baseState.diamondUpgrades?.comboTimeLevel ?? 0,
      comboFreezeActive,
    ) + sakuraComboBonusMs;
  const isComboContinued =
    baseState.lastMergeAt > 0 && now - baseState.lastMergeAt <= comboWindowMs;
  const comboCount = isComboContinued ? baseState.comboCount + 1 : 1;

  const coinsBoosterActive = (baseState.activeBoosters?.coins_2x ?? 0) > now;
  const diamondsBoosterActive =
    (baseState.activeBoosters?.diamonds_boost ?? 0) > now;
  const scoreBoosterActive = (baseState.activeBoosters?.score_boost ?? 0) > now;
  const tierSurgeActive = (baseState.activeBoosters?.tier_surge ?? 0) > now;
  const luckyCoinsActive = (baseState.activeBoosters?.lucky_coins ?? 0) > now;

  // Tier surge: 20% chance to jump +1 extra tier (capped at tier 14 to prevent endgame exploit)
  const tierSurged =
    tierSurgeActive &&
    newTier < TIMED_BOOSTER_TIER_SURGE_MAX_TIER &&
    rng() < TIMED_BOOSTER_TIER_SURGE_CHANCE;
  const finalTier = tierSurged ? newTier + 1 : newTier;

  const baseCoins = getMergeCoins(
    finalTier,
    comboCount,
    baseState.diamondUpgrades?.coinBoostLevel ?? 0,
    coinsBoosterActive,
  );
  const luckyCoins =
    luckyCoinsActive && rng() < TIMED_BOOSTER_LUCKY_COINS_CHANCE;
  const peachCoinsMult = family === 'peach' ? 1.2 : 1;
  const coinsEarned = Math.round(
    (luckyCoins ? baseCoins * TIMED_BOOSTER_LUCKY_COINS_MULT : baseCoins) *
      branchYieldMult *
      peachCoinsMult,
  );

  const baseScore = getMergeScore(finalTier, comboCount, scoreBoosterActive);
  const lavenderScoreMult = family === 'lavender' ? 1.15 : 1;
  const scoreEarned = Math.round(
    baseScore * branchYieldMult * lavenderScoreMult,
  );

  const boosterDiamondDrop =
    diamondsBoosterActive &&
    finalTier >= 3 &&
    rng() < TIMED_BOOSTER_DIAMOND_DROP_CHANCE
      ? 1
      : 0;
  const amberDiamondDrop =
    family === 'amber' && finalTier >= 4 && rng() < 0.06 ? 1 : 0;
  const bonusDiamonds =
    getHighTierMergeDiamonds(finalTier) +
    getComboMilestoneDiamonds(comboCount, finalTier) +
    boosterDiamondDrop +
    amberDiamondDrop;

  let { id, nextCounter } = allocateItemId(baseState);
  const mergedItem: ItemInstance = {
    id,
    branchId,
    tier: finalTier,
    createdAt: now,
  };

  const nextItems: Record<CellKey, ItemInstance> = {
    ...baseState.items,
    [targetCellKey]: mergedItem,
  };

  // Forest trait: 14% chance on tier >= 3 merge to sprout a free tier-1 item nearby
  if (family === 'forest' && finalTier >= 3 && rng() < 0.14) {
    const emptyNear = getEmptyUnlockedCells({ ...baseState, items: nextItems });
    if (emptyNear.length > 0) {
      emptyNear.sort(
        (a, b) =>
          getCellDistance(targetCellKey, a) - getCellDistance(targetCellKey, b),
      );
      const sproutCell = emptyNear[0];
      const sproutId = `it_${nextCounter}`;
      nextCounter += 1;
      nextItems[sproutCell] = {
        id: sproutId,
        branchId,
        tier: 1,
        createdAt: now,
      };
    }
  }

  const nextRecordScore = baseState.currentRecordScore + scoreEarned;
  const newBest = nextRecordScore > baseState.bestRecordScore;
  const bestRecordScore = Math.max(baseState.bestRecordScore, nextRecordScore);

  // Track unique active calendar days & daily play streak
  const dayDate = new Date(now);
  const todayKey = `${dayDate.getUTCFullYear()}-${String(dayDate.getUTCMonth() + 1).padStart(2, '0')}-${String(dayDate.getUTCDate()).padStart(2, '0')}`;
  const prevDays = baseState.stats.activeDays ?? [];
  const prevLastDay = baseState.stats.lastActiveDay;
  let nextDays = prevDays;
  let nextStreak = baseState.stats.currentDayStreak ?? (prevDays.length > 0 ? 1 : 0);
  if (prevLastDay !== todayKey) {
    if (!prevDays.includes(todayKey)) {
      nextDays = [...prevDays.slice(-399), todayKey];
    }
    if (prevLastDay) {
      const prevMs = Date.parse(`${prevLastDay}T00:00:00Z`);
      const todayMs = Date.parse(`${todayKey}T00:00:00Z`);
      const diffDays = Math.round((todayMs - prevMs) / 86_400_000);
      nextStreak = diffDays === 1 ? Math.max(1, nextStreak) + 1 : 1;
    } else {
      nextStreak = 1;
    }
  }
  const nextMaxStreak = Math.max(baseState.stats.maxDayStreak ?? 0, nextStreak);

  const updated: GameState = {
    ...baseState,
    items: nextItems,
    coins: baseState.coins + coinsEarned,
    diamonds: baseState.diamonds + bonusDiamonds,
    currentRecordScore: nextRecordScore,
    bestRecordScore,
    comboCount,
    lastMergeAt: now,
    nextIdCounter: nextCounter,
    stats: {
      ...baseState.stats,
      totalMerges: baseState.stats.totalMerges + 1,
      maxCombo: Math.max(baseState.stats.maxCombo, comboCount),
      totalCoinsEarned: (baseState.stats.totalCoinsEarned ?? 0) + coinsEarned,
      activeDays: nextDays,
      lastActiveDay: todayKey,
      currentDayStreak: nextStreak,
      maxDayStreak: nextMaxStreak,
    },
  };

  const { state: finalState, discovery } = registerDiscovery(
    updated,
    branchId,
    finalTier,
    targetCellKey,
  );

  return {
    state: finalState,
    mergedItem,
    coinsEarned,
    bonusDiamonds,
    scoreEarned,
    comboCount,
    newBest,
    tierSurged,
    luckyCoins,
    discovery,
  };
}

export function executeBoardInteraction(
  state: GameState,
  fromKey: CellKey,
  toKey: CellKey,
  now: number = Date.now(),
): EngineResult<BoardInteractionEvent> {
  if (fromKey === toKey) {
    return { ok: false, reason: 'SAME_CELL', state };
  }
  if (!isCellUnlocked(state, fromKey) || !isCellUnlocked(state, toKey)) {
    return { ok: false, reason: 'CELL_LOCKED', state };
  }
  const sourceItem = state.items[fromKey];
  if (!sourceItem) {
    return { ok: false, reason: 'NO_SOURCE_ITEM', state };
  }
  if (isCellOccupiedByGenerator(state, toKey)) {
    return { ok: false, reason: 'TARGET_IS_GENERATOR', state };
  }

  const targetItem = state.items[toKey];

  // Empty unlocked cell -> move item
  if (!targetItem) {
    const nextItems = { ...state.items };
    delete nextItems[fromKey];
    nextItems[toKey] = sourceItem;
    return {
      ok: true,
      state: { ...state, items: nextItems },
      event: { action: 'move', fromKey, toKey },
    };
  }

  // Identical item -> merge into tier + 1
  if (canMergeItems(sourceItem, targetItem)) {
    const nextItems = { ...state.items };
    delete nextItems[fromKey];
    delete nextItems[toKey];

    const outcome = applyMergeOutcome(
      { ...state, items: nextItems },
      sourceItem.branchId,
      sourceItem.tier + 1,
      toKey,
      now,
    );

    return {
      ok: true,
      state: outcome.state,
      event: {
        action: 'merge',
        fromKey,
        toKey,
        mergedItem: outcome.mergedItem,
        coinsEarned: outcome.coinsEarned,
        bonusDiamonds: outcome.bonusDiamonds,
        scoreEarned: outcome.scoreEarned,
        comboCount: outcome.comboCount,
        newBest: outcome.newBest,
        tierSurged: outcome.tierSurged,
        luckyCoins: outcome.luckyCoins,
        discovery: outcome.discovery,
      },
    };
  }

  // Different item -> swap positions for cozy sorting
  const nextItems = { ...state.items };
  nextItems[fromKey] = targetItem;
  nextItems[toKey] = sourceItem;
  return {
    ok: true,
    state: { ...state, items: nextItems },
    event: { action: 'swap', fromKey, toKey },
  };
}

export function getNeighborInDirection(
  fromKey: CellKey,
  direction: EngineDirection,
): CellKey {
  const { row, col } = parseCellKey(fromKey);
  switch (direction) {
    case 'up':
      return toCellKey(row - 1, col);
    case 'down':
      return toCellKey(row + 1, col);
    case 'left':
      return toCellKey(row, col - 1);
    case 'right':
      return toCellKey(row, col + 1);
  }
}

export function executeDirectionalSwipe(
  state: GameState,
  fromKey: CellKey,
  direction: EngineDirection,
  now: number = Date.now(),
): EngineResult<BoardInteractionEvent> {
  const toKey = getNeighborInDirection(fromKey, direction);
  return executeBoardInteraction(state, fromKey, toKey, now);
}

export function findMatchingCellKeys(
  state: GameState,
  item: ItemInstance | null | undefined,
  excludeKey?: CellKey,
): CellKey[] {
  if (!item) return [];
  const matches: CellKey[] = [];
  for (const [key, candidate] of Object.entries(state.items) as [CellKey, ItemInstance][]) {
    if (key === excludeKey) continue;
    if (canMergeItems(item, candidate)) {
      matches.push(key);
    }
  }
  return matches;
}
