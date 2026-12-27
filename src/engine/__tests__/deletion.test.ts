import { describe, expect, it } from 'vitest';
import type { GameState } from '../../types/game';
import { deleteBoardItem, deletePocketItem } from '../deletion';
import { placePendingGenerator } from '../generator';
import { unlockCellForDiamonds } from '../grid';
import { executeBoardInteraction } from '../merge';
import { moveBoardItemToPocket, unlockPocketSlot } from '../pocket';
import { createInitialState } from '../serialization';

describe('deletion and record score invariant', () => {
  it('resets currentRecordScore to 0 on board deletion while preserving bestRecordScore', () => {
    const base = {
      ...createInitialState(),
      currentRecordScore: 420,
      bestRecordScore: 420,
      comboCount: 4,
      items: {
        '0,8': { id: 'x', branchId: 'sakura', tier: 2 },
      },
    };

    const res = deleteBoardItem(base, '0,8');
    expect(res.ok).toBe(true);
    expect(res.state.items['0,8']).toBeUndefined();
    expect(res.state.currentRecordScore).toBe(0);
    expect(res.state.bestRecordScore).toBe(420);
    expect(res.state.previousRecordTarget).toBe(420);
    expect(res.state.comboCount).toBe(0);
    expect(res.state.stats.totalDeletions).toBe(1);
  });

  it('resets currentRecordScore to 0 on pocket deletion while preserving higher historical best', () => {
    let state: GameState = {
      ...createInitialState(),
      diamonds: 30,
      currentRecordScore: 150,
      bestRecordScore: 900,
      items: {
        '0,7': { id: 'p1', branchId: 'sakura', tier: 3 },
      },
    };
    state = unlockPocketSlot(state, 0).state;
    state = moveBoardItemToPocket(state, '0,7', 0).state;

    const del = deletePocketItem(state, 0);
    expect(del.ok).toBe(true);
    expect(del.state.pockets[0].item).toBeNull();
    expect(del.state.currentRecordScore).toBe(0);
    expect(del.state.bestRecordScore).toBe(900);
  });

  it('never resets currentRecordScore during non-deletion actions', () => {
    let state = createInitialState();
    state = placePendingGenerator(state, '0,7').state;
    state = unlockCellForDiamonds(state, '2,7').state;
    state = {
      ...state,
      currentRecordScore: 300,
      bestRecordScore: 300,
      items: {
        '0,8': { id: 'a', branchId: 'sakura', tier: 1 },
        '0,9': { id: 'b', branchId: 'sakura', tier: 1 },
        '1,7': { id: 'c', branchId: 'mint', tier: 2 },
      },
    };

    // Merge
    state = executeBoardInteraction(state, '0,8', '0,9', 1000).state;
    expect(state.currentRecordScore).toBeGreaterThan(300);

    const scoreAfterMerge = state.currentRecordScore;
    // Move
    state = executeBoardInteraction(state, '0,9', '1,8', 10000).state;
    expect(state.currentRecordScore).toBe(scoreAfterMerge);
    // Swap
    state = executeBoardInteraction(state, '1,8', '1,7', 20000).state;
    expect(state.currentRecordScore).toBe(scoreAfterMerge);
  });
});
