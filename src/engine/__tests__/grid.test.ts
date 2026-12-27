import { describe, expect, it } from 'vitest';
import type { CellKey } from '../../types/game';
import {
  CELL_LAYER_UNLOCK_COSTS,
  getCellUnlockCost,
  MAX_GRID_COLS,
  MAX_GRID_ROWS,
} from '../../config/balance';
import {
  canUnlockCell,
  getAdjacentLockedCells,
  getCellUnlockCostForKey,
  getGridBounds,
  toCellKey,
  unlockBonusCellsNearCenter,
  unlockCellForDiamonds,
} from '../grid';
import { createInitialState } from '../serialization';

describe('grid engine', () => {
  it('starts strictly with a 3x2 (6 cells) board in the top-right corner of 10x10', () => {
    const state = createInitialState();
    expect(state.unlockedCells).toHaveLength(6);
    const bounds = getGridBounds(state.unlockedCells, false);
    expect(bounds.rows).toBe(2);
    expect(bounds.cols).toBe(3);
    expect(bounds.minRow).toBe(0);
    expect(bounds.maxRow).toBe(1);
    expect(bounds.minCol).toBe(7);
    expect(bounds.maxCol).toBe(9);
  });

  it('finds only in-bounds adjacent locked cells (left and down from top-right corner)', () => {
    const state = createInitialState();
    const adjacent = getAdjacentLockedCells(state.unlockedCells);
    // Left 2 (0,6; 1,6) + Bottom 3 (2,7; 2,8; 2,9) = 5 adjacent cells (cannot expand up or right)
    expect(adjacent).toEqual(['0,6', '1,6', '2,7', '2,8', '2,9']);
  });

  it('prices cells by row/column depth layer independently of how many cells are unlocked', () => {
    let state = { ...createInitialState(), diamonds: 100 };

    // All depth-1 cells (row 3: 2,7..2,9 and col 4 from right: 0,6..1,6) share the same fixed cost
    const layer1Cost = CELL_LAYER_UNLOCK_COSTS[0];
    const layer2Cost = CELL_LAYER_UNLOCK_COSTS[1];
    expect(getCellUnlockCostForKey('2,7')).toBe(layer1Cost);
    expect(getCellUnlockCostForKey('2,8')).toBe(layer1Cost);
    expect(getCellUnlockCostForKey('2,9')).toBe(layer1Cost);
    expect(getCellUnlockCostForKey('0,6')).toBe(layer1Cost);

    // Unlocking one cell in row 3 does NOT increase the price of other cells in row 3
    const first = unlockCellForDiamonds(state, '2,7');
    expect(first.ok).toBe(true);
    expect(first.event?.cost).toBe(layer1Cost);
    state = first.state;

    const second = unlockCellForDiamonds(state, '2,8');
    expect(second.ok).toBe(true);
    expect(second.event?.cost).toBe(layer1Cost);
    state = second.state;

    // Deeper row (row 4: 3,7) and deeper column (col 5: 0,5) cost layer 2 price (> layer 1)
    expect(getCellUnlockCostForKey('3,7')).toBe(layer2Cost);
    expect(getCellUnlockCost(0, 5)).toBe(layer2Cost);
    expect(layer2Cost).toBeGreaterThan(layer1Cost);

    const deeper = unlockCellForDiamonds(state, '3,7');
    expect(deeper.ok).toBe(true);
    expect(deeper.event?.cost).toBe(layer2Cost);

    // Deepest row (row 10: index 9) is strictly more expensive than shallower rows
    expect(getCellUnlockCost(9, 9)).toBeGreaterThan(getCellUnlockCost(5, 9));
    expect(getCellUnlockCost(5, 9)).toBeGreaterThan(getCellUnlockCost(2, 9));
  });

  it('rejects out-of-bounds, non-adjacent, already unlocked cells, and insufficient diamonds', () => {
    const state = createInitialState();
    expect(canUnlockCell(state, '-1,7').reason).toBe('OUT_OF_BOUNDS');
    expect(canUnlockCell(state, '0,10').reason).toBe('OUT_OF_BOUNDS');
    expect(canUnlockCell(state, '10,9').reason).toBe('OUT_OF_BOUNDS');
    expect(canUnlockCell(state, '5,5').reason).toBe('NOT_ADJACENT');
    expect(canUnlockCell(state, '0,9').reason).toBe('ALREADY_UNLOCKED');

    const poor = { ...state, diamonds: 0 };
    expect(unlockCellForDiamonds(poor, '2,7').reason).toBe('NOT_ENOUGH_DIAMONDS');
  });

  it('caps total board size strictly at 10x10 (100 cells)', () => {
    const allCells: CellKey[] = [];
    for (let r = 0; r < MAX_GRID_ROWS; r++) {
      for (let c = 0; c < MAX_GRID_COLS; c++) {
        allCells.push(toCellKey(r, c));
      }
    }
    expect(allCells).toHaveLength(100);
    expect(getAdjacentLockedCells(allCells)).toEqual([]);

    const bonus = unlockBonusCellsNearCenter(allCells, 2);
    expect(bonus.added).toHaveLength(0);
    expect(bonus.unlockedCells).toHaveLength(100);
  });

  it('unlocks bonus cells near center deterministically within 10x10 bounds', () => {
    const state = createInitialState();
    const { unlockedCells, added } = unlockBonusCellsNearCenter(state.unlockedCells, 2);
    expect(added).toHaveLength(2);
    expect(unlockedCells).toHaveLength(8);
    expect(new Set(unlockedCells).size).toBe(8);
  });
});
