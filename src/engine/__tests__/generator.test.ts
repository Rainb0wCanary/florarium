import { describe, expect, it } from 'vitest';
import {
  DIAMOND_EXCHANGE_AMOUNT,
  GENERATOR_PURCHASE_BONUS_DIAMONDS,
  getDiamondExchangeCost,
  getGeneratorCost,
} from '../../config/balance';
import {
  getBranchByIndex,
  getBranchYieldMultiplier,
} from '../../config/branches';
import { getAchievementCurrentValue } from '../achievements';
import { deleteBoardItem } from '../deletion';
import {
  activateGenerator,
  buyGenerator,
  deployStoredGenerator,
  exchangeCoinsForDiamonds,
  moveGenerator,
  placePendingGenerator,
  storeGenerator,
  upgradeGeneratorCrit,
  upgradeGeneratorMinTier,
} from '../generator';
import { applyMergeOutcome } from '../merge';
import { createInitialState, migrateSaveData } from '../serialization';

describe('generator engine', () => {
  it('places pending generator freely, moves it, and forbids deleting it', () => {
    const state = createInitialState();
    expect(state.pendingGeneratorBranchId).toBe('sakura');

    const placed = placePendingGenerator(state, '1,5');
    expect(placed.ok).toBe(true);
    expect(placed.state.pendingGeneratorBranchId).toBeNull();
    expect(placed.state.generators).toHaveLength(1);
    expect(placed.state.generators[0].cellKey).toBe('1,5');

    const moved = moveGenerator(placed.state, 'gen_sakura', '0,3');
    expect(moved.ok).toBe(true);
    expect(moved.state.generators[0].cellKey).toBe('0,3');

    const delAttempt = deleteBoardItem(moved.state, '0,3');
    expect(delAttempt.ok).toBe(false);
    expect(delAttempt.reason).toBe('CANNOT_DELETE_GENERATOR');
  });

  it('spawns exactly 1 item per tap in the closest empty cell, supports crit spawn, and handles full board', () => {
    let state = placePendingGenerator(createInitialState(), '0,3').state;

    // 1st tap: normal spawn
    const tap1 = activateGenerator(state, 'gen_sakura', () => 0.99, 1000);
    expect(tap1.ok).toBe(true);
    expect(tap1.event?.boardFull).toBe(false);
    expect(tap1.event?.spawned).toHaveLength(1);
    expect(tap1.event?.spawned[0].isCrit).toBe(false);
    expect(tap1.event?.spawned[0].item.tier).toBe(1);
    state = tap1.state;

    // 2nd tap: crit spawn
    const tap2 = activateGenerator(state, 'gen_sakura', () => 0.01, 1100);
    expect(tap2.ok).toBe(true);
    expect(tap2.event?.spawned).toHaveLength(1);
    expect(tap2.event?.spawned[0].isCrit).toBe(true);
    expect(tap2.event?.spawned[0].item.tier).toBe(2);
    state = tap2.state;

    // Remaining 3 empty cells (6 cells minus 1 generator minus 2 spawned = 3)
    for (let i = 0; i < 3; i++) {
      const nextTap = activateGenerator(state, 'gen_sakura', () => 0.99, 1200 + i * 100);
      expect(nextTap.event?.boardFull).toBe(false);
      expect(nextTap.event?.spawned).toHaveLength(1);
      state = nextTap.state;
    }

    // 6th tap on full board should report boardFull cleanly
    const full = activateGenerator(state, 'gen_sakura', () => 0.99, 2000);
    expect(full.ok).toBe(true);
    expect(full.event?.boardFull).toBe(true);
    expect(full.event?.spawned).toHaveLength(0);
  });

  it('buys new generators including procedural branches (index >= 8), grants 2 bonus cells + bonus diamonds, and exchanges coins for diamonds', () => {
    let state = placePendingGenerator(createInitialState(), '0,3').state;
    const startDiamonds = state.diamonds;
    state = {
      ...state,
      coins: 2500000,
      highestTierByBranch: { sakura: 6 },
    };

    const buyMint = buyGenerator(state, 1);
    expect(buyMint.ok).toBe(true);
    expect(buyMint.event?.bonusCellsAdded).toHaveLength(2);
    expect(buyMint.event?.bonusDiamonds).toBe(GENERATOR_PURCHASE_BONUS_DIAMONDS);
    expect(buyMint.state.unlockedCells).toHaveLength(8);
    expect(buyMint.state.diamonds).toBe(startDiamonds + GENERATOR_PURCHASE_BONUS_DIAMONDS);
    expect(buyMint.state.pendingGeneratorBranchId).toBe('mint');
    expect(buyMint.state.coins).toBe(2500000 - getGeneratorCost(1));

    // Exchange coins for diamonds
    const exchangeCost = getDiamondExchangeCost(
      buyMint.state.unlockedBranchIndices.length,
      buyMint.state.stats.purchasedCellsCount,
    );
    const exchanged = exchangeCoinsForDiamonds(buyMint.state);
    expect(exchanged.ok).toBe(true);
    expect(exchanged.event?.coinsSpent).toBe(exchangeCost);
    expect(exchanged.state.diamonds).toBe(buyMint.state.diamonds + DIAMOND_EXCHANGE_AMOUNT);

    // Setup procedural branch #8 purchase
    const placedAll = {
      ...exchanged.state,
      pendingGeneratorBranchId: null,
      unlockedBranchIndices: [0, 1, 2, 3, 4, 5, 6, 7],
      highestTierByBranch: { forest: 12 },
    };
    const buyProc = buyGenerator(placedAll, 8);
    expect(buyProc.ok).toBe(true);
    expect(buyProc.event?.branchId).toBe(getBranchByIndex(8).id);
    expect(getBranchByIndex(8).isProcedural).toBe(true);
    expect(buyProc.state.unlockedCells).toHaveLength(10);
  });

  it('upgrades crit chance and min tier level respecting progression requirements', () => {
    const base = placePendingGenerator(createInitialState(), '0,3').state;
    const rich = {
      ...base,
      coins: 5000,
      highestTierByBranch: { sakura: 2 },
    };

    const crit = upgradeGeneratorCrit(rich, 'gen_sakura');
    expect(crit.ok).toBe(true);
    expect(crit.state.generators[0].critLevel).toBe(1);

    // Min tier 2 requires highest tier 4
    const denied = upgradeGeneratorMinTier(crit.state, 'gen_sakura');
    expect(denied.ok).toBe(false);
    expect(denied.reason).toBe('TIER_REQUIREMENT_NOT_MET');

    const eligible = { ...crit.state, highestTierByBranch: { sakura: 4 } };
    const upgraded = upgradeGeneratorMinTier(eligible, 'gen_sakura');
    expect(upgraded.ok).toBe(true);
    expect(upgraded.state.generators[0].minTierLevel).toBe(1);
  });

  it('stores high-tier branch items with generator, clears low-tier (<= minTier + 1), and restores on deploy', () => {
    // Mint has minTierLevel=1 -> minTier=2 -> low-tier threshold is 2 + 1 = 3
    let state = {
      ...createInitialState(),
      currentRecordScore: 5000,
      generators: [
        { id: 'gen_sakura', branchId: 'sakura', cellKey: '0,3' as const, critLevel: 2, minTierLevel: 1 },
        { id: 'gen_mint', branchId: 'mint', cellKey: '0,4' as const, critLevel: 1, minTierLevel: 1 },
      ],
      items: {
        '0,5': { id: 'it_low1', branchId: 'mint', tier: 2 }, // <= 3 -> deleted
        '1,3': { id: 'it_low2', branchId: 'mint', tier: 3 }, // <= 3 -> deleted
        '1,4': { id: 'it_high', branchId: 'mint', tier: 7 }, // > 3 -> stored with generator
        '1,5': { id: 'it_other', branchId: 'sakura', tier: 2 }, // other branch -> untouched
      },
      pockets: [
        { unlocked: true, item: { id: 'pk_low', branchId: 'mint', tier: 3 } }, // <= 3 -> deleted
        { unlocked: true, item: { id: 'pk_high', branchId: 'mint', tier: 6 } }, // > 3 -> stored
        { unlocked: true, item: { id: 'pk_other', branchId: 'sakura', tier: 4 } }, // untouched
        { unlocked: false, item: null },
      ],
      unlockedBranchIndices: [0, 1],
      pendingGeneratorBranchId: null,
    };

    const stored = storeGenerator(state, 'gen_mint');
    expect(stored.ok).toBe(true);
    expect(stored.event?.deletedLowCount).toBe(3);
    expect(stored.event?.storedHighCount).toBe(2);
    expect(stored.state.currentRecordScore).toBe(5000); // record score untouched
    expect(stored.state.items['0,5']).toBeUndefined();
    expect(stored.state.items['1,3']).toBeUndefined();
    expect(stored.state.items['1,4']).toBeUndefined();
    expect(stored.state.items['1,5']?.id).toBe('it_other');
    expect(stored.state.pockets[0].item).toBeNull();
    expect(stored.state.pockets[1].item).toBeNull();
    expect(stored.state.pockets[2].item?.id).toBe('pk_other');
    expect(stored.state.storedGenerators![0].storedItems).toHaveLength(2);
    expect(stored.state.storedGenerators![0].storedItems!.map((i) => i.id)).toEqual(['it_high', 'pk_high']);
    expect(getAchievementCurrentValue(stored.state, 'upgrades')).toBe(5);

    // Cannot store the last remaining generator on the board
    const blocked = storeGenerator(stored.state, 'gen_sakura');
    expect(blocked.ok).toBe(false);
    expect(blocked.reason).toBe('LAST_GENERATOR_ON_BOARD');

    // Survives save migration cleanly with storedItems preserved
    const migrated = migrateSaveData(stored.state);
    expect(migrated).not.toBeNull();
    expect(migrated!.storedGenerators).toHaveLength(1);
    expect(migrated!.storedGenerators![0].storedItems).toHaveLength(2);
    expect(migrated!.storedGenerators![0].storedItems![0].tier).toBe(7);

    // Deploy back onto board restores generator AND both high-tier items (from board + pocket)
    const deployed = deployStoredGenerator(migrated!, 'gen_mint');
    expect(deployed.ok).toBe(true);
    expect(deployed.event?.restoredItemsCount).toBe(2);
    expect(deployed.state.generators).toHaveLength(2);
    expect(deployed.state.storedGenerators).toHaveLength(0);
    const restoredHigh = Object.values(deployed.state.items).find((i) => i.id === 'it_high');
    const restoredPocketHigh = Object.values(deployed.state.items).find((i) => i.id === 'pk_high');
    expect(restoredHigh?.tier).toBe(7);
    expect(restoredPocketHigh?.tier).toBe(6);
  });

  it('applies gentle branch yield multiplier and unique branch traits', () => {
    expect(getBranchYieldMultiplier('sakura')).toBe(1);
    expect(getBranchYieldMultiplier('forest')).toBeCloseTo(1.56, 2);
    expect(getBranchYieldMultiplier('flora_50')).toBe(2.0); // hard-capped at 2.0x

    // Mint trait: double-spawn on rng < 0.12
    const mintState = {
      ...createInitialState(),
      generators: [
        { id: 'gen_mint', branchId: 'mint', cellKey: '0,3' as const, critLevel: 0, minTierLevel: 0 },
      ],
      pendingGeneratorBranchId: null,
    };
    const mintTap = activateGenerator(mintState, 'gen_mint', () => 0.05, 1000);
    expect(mintTap.ok).toBe(true);
    expect(mintTap.event?.spawned).toHaveLength(2);

    // Peach trait (+20% coins) + yield multiplier (+24%) beats Sakura on same tier
    const base = createInitialState();
    const sakuraMerge = applyMergeOutcome(base, 'sakura', 3, '0,3', 1000, () => 0.99);
    const peachMerge = applyMergeOutcome(base, 'peach', 3, '0,3', 1000, () => 0.99);
    expect(peachMerge.coinsEarned).toBeGreaterThan(sakuraMerge.coinsEarned);
  });
});
