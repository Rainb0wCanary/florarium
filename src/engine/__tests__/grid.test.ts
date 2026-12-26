import { describe, expect, it } from 'vitest';
import { getCellUnlockCost } from '../../config/balance';
import {
  canUnlockCell,
  getAdjacentLockedCells,
  getGridBounds,
  unlockBonusCellsNearCenter,
  unlockCellForDiamonds,
} from '../grid';
import { createInitialState } from '../serialization';

describe('grid engine', () => {
  it('starts strictly with a 3x2 (6 cells) board', () => {
    const state = createInitialState();
    expect(state.unlockedCells).toHaveLength(6);
    const bounds = getGridBounds(state.unlockedCells, false);
    expect(bounds.rows).toBe(2);
    expect(bounds.cols).toBe(3);
  });

  it('finds adjacent locked cells around the 3x2 board', () => {
    const state = createInitialState();
    const adjacent = getAdjacentLockedCells(state.unlockedCells);
    // Top 3, bottom 3, left 2, right 2 = 10 adjacent cells
    expect(adjacent).toHaveLength(10);
    expect(adjacent).toContain('-1,1');
    expect(adjacent).toContain('2,1');
    expect(adjacent).toContain('0,-1');
    expect(adjacent).toContain('1,3');
  });

  it('purchases an adjacent cell for diamonds and creates a non-rectangular shape', () => {
    const state = createInitialState();
    const cost = getCellUnlockCost(0);
    expect(state.diamonds).toBeGreaterThanOrEqual(cost);

    const res = unlockCellForDiamonds(state, '-1,1');
    expect(res.ok).toBe(true);
    expect(res.state.unlockedCells).toHaveLength(7);
    expect(res.state.unlockedCells).toContain('-1,1');
    expect(res.state.diamonds).toBe(state.diamonds - cost);
    expect(res.state.stats.purchasedCellsCount).toBe(1);
    // Next cell cost scales progressively
    expect(getCellUnlockCost(1)).toBeGreaterThan(cost);
  });

  it('rejects non-adjacent cells, already unlocked cells, and insufficient diamonds', () => {
    const state = createInitialState();
    expect(canUnlockCell(state, '5,5').reason).toBe('NOT_ADJACENT');
    expect(canUnlockCell(state, '0,0').reason).toBe('ALREADY_UNLOCKED');

    const poor = { ...state, diamonds: 0 };
    expect(unlockCellForDiamonds(poor, '-1,0').reason).toBe('NOT_ENOUGH_DIAMONDS');
  });

  it('unlocks bonus cells near center deterministically', () => {
    const state = createInitialState();
    const { unlockedCells, added } = unlockBonusCellsNearCenter(state.unlockedCells, 2);
    expect(added).toHaveLength(2);
    expect(unlockedCells).toHaveLength(8);
    expect(new Set(unlockedCells).size).toBe(8);
  });
});
