import { describe, expect, it } from 'vitest';
import { getGeneratorCost } from '../../config/balance';
import { getBranchByIndex } from '../../config/branches';
import { deleteBoardItem } from '../deletion';
import {
  activateGenerator,
  buyGenerator,
  moveGenerator,
  placePendingGenerator,
  upgradeGeneratorCrit,
  upgradeGeneratorMinTier,
} from '../generator';
import { createInitialState } from '../serialization';

describe('generator engine', () => {
  it('places pending generator freely, moves it, and forbids deleting it', () => {
    const state = createInitialState();
    expect(state.pendingGeneratorBranchId).toBe('sakura');

    const placed = placePendingGenerator(state, '1,2');
    expect(placed.ok).toBe(true);
    expect(placed.state.pendingGeneratorBranchId).toBeNull();
    expect(placed.state.generators).toHaveLength(1);
    expect(placed.state.generators[0].cellKey).toBe('1,2');

    const moved = moveGenerator(placed.state, 'gen_sakura', '0,0');
    expect(moved.ok).toBe(true);
    expect(moved.state.generators[0].cellKey).toBe('0,0');

    const delAttempt = deleteBoardItem(moved.state, '0,0');
    expect(delAttempt.ok).toBe(false);
    expect(delAttempt.reason).toBe('CANNOT_DELETE_GENERATOR');
  });

  it('fills all empty unlocked cells on tap, supports crit spawn, and handles full board', () => {
    const placed = placePendingGenerator(createInitialState(), '0,0').state;
    let call = 0;
    const rng = () => (call++ === 2 ? 0.01 : 0.99); // 3rd spawned item is a crit

    const act = activateGenerator(placed, 'gen_sakura', rng, 1000);
    expect(act.ok).toBe(true);
    expect(act.event?.boardFull).toBe(false);
    expect(act.event?.spawned).toHaveLength(5); // 6 cells minus 1 generator
    expect(act.event?.spawned.filter((s) => s.isCrit)).toHaveLength(1);
    expect(act.event?.spawned[2].item.tier).toBe(2);

    // Tapping again on full board should report boardFull cleanly
    const full = activateGenerator(act.state, 'gen_sakura', () => 0.99, 2000);
    expect(full.ok).toBe(true);
    expect(full.event?.boardFull).toBe(true);
    expect(full.event?.spawned).toHaveLength(0);
  });

  it('buys new generators including procedural branches (index >= 8) and grants 2 bonus cells', () => {
    let state = placePendingGenerator(createInitialState(), '0,0').state;
    state = {
      ...state,
      coins: 1500000,
      highestTierByBranch: { sakura: 6 },
    };

    const buyMint = buyGenerator(state, 1);
    expect(buyMint.ok).toBe(true);
    expect(buyMint.event?.bonusCellsAdded).toHaveLength(2);
    expect(buyMint.state.unlockedCells).toHaveLength(8);
    expect(buyMint.state.pendingGeneratorBranchId).toBe('mint');
    expect(buyMint.state.coins).toBe(1500000 - getGeneratorCost(1));

    // Setup procedural branch #8 purchase
    const placedAll = {
      ...buyMint.state,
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
    const base = placePendingGenerator(createInitialState(), '0,0').state;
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
});
