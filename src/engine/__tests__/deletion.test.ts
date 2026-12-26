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
        '0,1': { id: 'x', branchId: 'sakura', tier: 2 },
      },
    };

    const res = deleteBoardItem(base, '0,1');
    expect(res.ok).toBe(true);
    expect(res.state.items['0,1']).toBeUndefined();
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
        '0,0': { id: 'p1', branchId: 'sakura', tier: 3 },
      },
    };
    state = unlockPocketSlot(state, 0).state;
    state = moveBoardItemToPocket(state, '0,0', 0).state;

    const del = deletePocketItem(state, 0);
    expect(del.ok).toBe(true);
    expect(del.state.pockets[0].item).toBeNull();
    expect(del.state.currentRecordScore).toBe(0);
    expect(del.state.bestRecordScore).toBe(900);
  });

  it('never resets currentRecordScore during non-deletion actions', () => {
    let state = createInitialState();
    state = placePendingGenerator(state, '0,0').state;
    state = unlockCellForDiamonds(state, '-1,0').state;
    state = {
      ...state,
      currentRecordScore: 300,
      bestRecordScore: 300,
      items: {
        '0,1': { id: 'a', branchId: 'sakura', tier: 1 },
        '0,2': { id: 'b', branchId: 'sakura', tier: 1 },
        '1,0': { id: 'c', branchId: 'mint', tier: 2 },
      },
    };

    // Merge
    state = executeBoardInteraction(state, '0,1', '0,2', 1000).state;
    expect(state.currentRecordScore).toBeGreaterThan(300);

    const scoreAfterMerge = state.currentRecordScore;
    // Move
    state = executeBoardInteraction(state, '0,2', '1,1', 10000).state;
    expect(state.currentRecordScore).toBe(scoreAfterMerge);
    // Swap
    state = executeBoardInteraction(state, '1,1', '1,0', 20000).state;
    expect(state.currentRecordScore).toBe(scoreAfterMerge);
  });
});
