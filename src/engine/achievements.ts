import { ACHIEVEMENTS } from '../config/achievements';
import {
  INITIAL_GRID_CELLS,
  ITEMS_PER_RANK,
  MAX_GRID_COLS,
  MAX_GRID_ROWS,
} from '../config/balance';
import { BASE_BRANCHES } from '../config/branches';
import type {
  AchievementCategory,
  AchievementDefinition,
  EngineResult,
  GameState,
} from '../types/game';

export function getAchievementCurrentValue(
  state: GameState,
  category: AchievementCategory,
): number {
  switch (category) {
    case 'discoverer':
      return Object.keys(state.discoveredItems).length;
    case 'collector':
      return state.unlockedBranchIndices.length;
    case 'architect':
      return state.unlockedCells.length;
    case 'pure_play':
      return Math.max(state.currentRecordScore, state.bestRecordScore);
    case 'merge_master':
      return state.stats.totalMerges;
    case 'rhythm':
      return state.stats.maxCombo;
    case 'high_tier': {
      let maxTier = 0;
      for (const tier of Object.values(state.highestTierByBranch)) {
        if (tier > maxTier) maxTier = tier;
      }
      return maxTier;
    }
    case 'upgrades': {
      const placed = state.generators.reduce(
        (sum, g) => sum + g.critLevel + g.minTierLevel,
        0,
      );
      const stored = (state.storedGenerators ?? []).reduce(
        (sum, g) => sum + g.critLevel + g.minTierLevel,
        0,
      );
      return placed + stored;
    }
    case 'cell_buyer': {
      const maxCells = MAX_GRID_ROWS * MAX_GRID_COLS;
      if (state.unlockedCells.length >= maxCells) {
        return Math.max(
          state.stats.purchasedCellsCount,
          maxCells - INITIAL_GRID_CELLS.length,
        );
      }
      return state.stats.purchasedCellsCount;
    }
    case 'stylist':
      return (
        state.cosmetics.unlockedThemes.length +
        state.cosmetics.unlockedFrames.length +
        state.cosmetics.unlockedSparkles.length
      );
    case 'diamond_patron':
      return state.stats.diamondShopPurchases ?? 0;
    case 'prestige_master':
      return Object.values(state.highestTierByBranch).filter(
        (tier) => tier > ITEMS_PER_RANK,
      ).length;
    case 'active_days':
      return state.stats.activeDays?.length ?? 0;
    case 'day_streak':
      return Math.max(
        state.stats.maxDayStreak ?? 0,
        state.stats.currentDayStreak ?? 0,
      );
    case 'all_branches_tier': {
      let minTier = Infinity;
      for (const b of BASE_BRANCHES) {
        const t = state.highestTierByBranch[b.id] ?? 0;
        if (t < minTier) minTier = t;
      }
      return Number.isFinite(minTier) ? minTier : 0;
    }
    case 'boosters_used':
      return state.stats.timedBoostersUsed ?? 0;
    case 'crit_spawns':
      return state.stats.totalCritSpawns ?? 0;
    case 'pocket_merges':
      return state.stats.pocketMerges ?? 0;
    case 'lifetime_coins':
      return Math.max(state.stats.totalCoinsEarned ?? 0, state.coins);
  }
}

export function isAchievementCompleted(
  state: GameState,
  def: AchievementDefinition,
): boolean {
  return getAchievementCurrentValue(state, def.category) >= def.target;
}

export function getNewlyCompletedAchievements(
  prevState: GameState,
  nextState: GameState,
): AchievementDefinition[] {
  return ACHIEVEMENTS.filter(
    (def) =>
      !nextState.claimedAchievements[def.id] &&
      !isAchievementCompleted(prevState, def) &&
      isAchievementCompleted(nextState, def),
  );
}

export function getClaimableAchievementCount(state: GameState): number {
  return ACHIEVEMENTS.filter(
    (def) => !state.claimedAchievements[def.id] && isAchievementCompleted(state, def),
  ).length;
}

export interface ClaimAchievementEvent {
  achievement: AchievementDefinition;
}

export function claimAchievementReward(
  state: GameState,
  achievementId: string,
): EngineResult<ClaimAchievementEvent> {
  const def = ACHIEVEMENTS.find((a) => a.id === achievementId);
  if (!def) {
    return { ok: false, reason: 'NOT_FOUND', state };
  }
  if (state.claimedAchievements[achievementId]) {
    return { ok: false, reason: 'ALREADY_CLAIMED', state };
  }
  if (!isAchievementCompleted(state, def)) {
    return { ok: false, reason: 'NOT_COMPLETED', state };
  }

  const unlockedThemes = [...state.cosmetics.unlockedThemes];
  const unlockedFrames = [...state.cosmetics.unlockedFrames];
  const unlockedSparkles = [...state.cosmetics.unlockedSparkles];

  if (def.reward.themeId && !unlockedThemes.includes(def.reward.themeId)) {
    unlockedThemes.push(def.reward.themeId);
  }
  if (def.reward.frameId && !unlockedFrames.includes(def.reward.frameId)) {
    unlockedFrames.push(def.reward.frameId);
  }
  if (def.reward.sparkleId && !unlockedSparkles.includes(def.reward.sparkleId)) {
    unlockedSparkles.push(def.reward.sparkleId);
  }

  return {
    ok: true,
    state: {
      ...state,
      diamonds: state.diamonds + def.reward.diamonds,
      claimedAchievements: {
        ...state.claimedAchievements,
        [achievementId]: true,
      },
      cosmetics: {
        ...state.cosmetics,
        unlockedThemes,
        unlockedFrames,
        unlockedSparkles,
      },
    },
    event: { achievement: def },
  };
}
