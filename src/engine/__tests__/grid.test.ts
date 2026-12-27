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
  it('starts strictly with a 3x2 (6 cells) board in the top-right corner of 6x7', () => {
    const state = createInitialState();
    expect(state.unlockedCells).toHaveLength(6);
    const bounds = getGridBounds(state.unlockedCells, false);
    expect(bounds.rows).toBe(2);
    expect(bounds.cols).toBe(3);
    expect(bounds.minRow).toBe(0);
    expect(bounds.maxRow).toBe(1);
    expect(bounds.minCol).toBe(3);
    expect(bounds.maxCol).toBe(5);
  });

  it('finds only in-bounds adjacent locked cells (left and down from top-right corner)', () => {
    const state = createInitialState();
    const adjacent = getAdjacentLockedCells(state.unlockedCells);
    // Left 2 (0,2; 1,2) + Bottom 3 (2,3; 2,4; 2,5) = 5 adjacent cells (cannot expand up or right)
    expect(adjacent).toEqual(['0,2', '1,2', '2,3', '2,4', '2,5']);
  });

  it('prices cells by row/column depth layer independently of how many cells are unlocked', () => {
    let state = { ...createInitialState(), diamonds: 200 };

    // All depth-1 cells (row 3: 2,3..2,5 and col 4 from right: 0,2..1,2) share the same fixed cost
    const layer1Cost = CELL_LAYER_UNLOCK_COSTS[0];
    const layer2Cost = CELL_LAYER_UNLOCK_COSTS[1];
    expect(getCellUnlockCostForKey('2,3')).toBe(layer1Cost);
    expect(getCellUnlockCostForKey('2,4')).toBe(layer1Cost);
    expect(getCellUnlockCostForKey('2,5')).toBe(layer1Cost);
    expect(getCellUnlockCostForKey('0,2')).toBe(layer1Cost);

    // Unlocking one cell in row 3 does NOT increase the price of other cells in row 3
    const first = unlockCellForDiamonds(state, '2,3');
    expect(first.ok).toBe(true);
    expect(first.event?.cost).toBe(layer1Cost);
    state = first.state;

    const second = unlockCellForDiamonds(state, '2,4');
    expect(second.ok).toBe(true);
    expect(second.event?.cost).toBe(layer1Cost);
    state = second.state;

    // Deeper row (row 4: 3,3) and deeper column (col 5 from right: 0,1) cost layer 2 price (> layer 1)
    expect(getCellUnlockCostForKey('3,3')).toBe(layer2Cost);
    expect(getCellUnlockCost(0, 1)).toBe(layer2Cost);
    expect(layer2Cost).toBeGreaterThan(layer1Cost);

    const deeper = unlockCellForDiamonds(state, '3,3');
    expect(deeper.ok).toBe(true);
    expect(deeper.event?.cost).toBe(layer2Cost);

    // Deepest row (row 7: index 6) is strictly more expensive than shallower rows
    expect(getCellUnlockCost(6, 5)).toBeGreaterThan(getCellUnlockCost(4, 5));
    expect(getCellUnlockCost(4, 5)).toBeGreaterThan(getCellUnlockCost(2, 5));
  });

  it('rejects out-of-bounds, non-adjacent, already unlocked cells, and insufficient diamonds', () => {
    const state = createInitialState();
    expect(canUnlockCell(state, '-1,3').reason).toBe('OUT_OF_BOUNDS');
    expect(canUnlockCell(state, '0,6').reason).toBe('OUT_OF_BOUNDS');
    expect(canUnlockCell(state, '7,5').reason).toBe('OUT_OF_BOUNDS');
    expect(canUnlockCell(state, '5,0').reason).toBe('NOT_ADJACENT');
    expect(canUnlockCell(state, '0,5').reason).toBe('ALREADY_UNLOCKED');

    const poor = { ...state, diamonds: 0 };
    expect(unlockCellForDiamonds(poor, '2,3').reason).toBe('NOT_ENOUGH_DIAMONDS');
  });

  it('caps total board size strictly at 6x7 (42 cells)', () => {
    const allCells: CellKey[] = [];
    for (let r = 0; r < MAX_GRID_ROWS; r++) {
      for (let c = 0; c < MAX_GRID_COLS; c++) {
        allCells.push(toCellKey(r, c));
      }
    }
    expect(allCells).toHaveLength(42);
    expect(getAdjacentLockedCells(allCells)).toEqual([]);

    const bonus = unlockBonusCellsNearCenter(allCells, 2);
    expect(bonus.added).toHaveLength(0);
    expect(bonus.unlockedCells).toHaveLength(42);
  });

  it('unlocks bonus cells near center deterministically within 6x7 bounds', () => {
    const state = createInitialState();
    const { unlockedCells, added } = unlockBonusCellsNearCenter(state.unlockedCells, 2);
    expect(added).toHaveLength(2);
    expect(unlockedCells).toHaveLength(8);
    expect(new Set(unlockedCells).size).toBe(8);
  });
});
