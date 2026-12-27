import {
  getCellUnlockCost,
  MAX_GRID_COLS,
  MAX_GRID_ROWS,
} from '../config/balance';
import type { CellKey, EngineResult, GameState } from '../types/game';

export interface CellCoords {
  row: number;
  col: number;
}

export interface GridBounds {
  minRow: number;
  maxRow: number;
  minCol: number;
  maxCol: number;
  rows: number;
  cols: number;
}

export function toCellKey(row: number, col: number): CellKey {
  return `${row},${col}`;
}

export function parseCellKey(key: CellKey): CellCoords {
  const [rStr, cStr] = key.split(',');
  return {
    row: Number.parseInt(rStr, 10),
    col: Number.parseInt(cStr, 10),
  };
}

export function isWithinMaxGrid(row: number, col: number): boolean {
  return row >= 0 && row < MAX_GRID_ROWS && col >= 0 && col < MAX_GRID_COLS;
}

export function isCellKeyWithinBounds(key: CellKey): boolean {
  const { row, col } = parseCellKey(key);
  return isWithinMaxGrid(row, col);
}

export function getAdjacentKeys(key: CellKey): CellKey[] {
  const { row, col } = parseCellKey(key);
  return [
    toCellKey(row - 1, col),
    toCellKey(row + 1, col),
    toCellKey(row, col - 1),
    toCellKey(row, col + 1),
  ];
}

export function getAdjacentLockedCells(unlockedCells: readonly CellKey[]): CellKey[] {
  const unlockedSet = new Set<CellKey>(unlockedCells);
  const adjacent = new Set<CellKey>();

  for (const key of unlockedCells) {
    for (const neighbor of getAdjacentKeys(key)) {
      if (isCellKeyWithinBounds(neighbor) && !unlockedSet.has(neighbor)) {
        adjacent.add(neighbor);
      }
    }
  }

  return Array.from(adjacent).sort((a, b) => {
    const ca = parseCellKey(a);
    const cb = parseCellKey(b);
    return ca.row - cb.row || ca.col - cb.col;
  });
}

export function getGridBounds(
  unlockedCells: readonly CellKey[],
  includeAdjacentLocked = true,
): GridBounds {
  const cells = includeAdjacentLocked
    ? [...unlockedCells, ...getAdjacentLockedCells(unlockedCells)]
    : [...unlockedCells];

  if (cells.length === 0) {
    return { minRow: 0, maxRow: 0, minCol: 0, maxCol: 0, rows: 1, cols: 1 };
  }

  let minRow = Infinity;
  let maxRow = -Infinity;
  let minCol = Infinity;
  let maxCol = -Infinity;

  for (const key of cells) {
    const { row, col } = parseCellKey(key);
    if (row < minRow) minRow = row;
    if (row > maxRow) maxRow = row;
    if (col < minCol) minCol = col;
    if (col > maxCol) maxCol = col;
  }

  return {
    minRow,
    maxRow,
    minCol,
    maxCol,
    rows: maxRow - minRow + 1,
    cols: maxCol - minCol + 1,
  };
}

export function isCellUnlocked(state: GameState, key: CellKey): boolean {
  return state.unlockedCells.includes(key);
}

export function isCellOccupiedByGenerator(state: GameState, key: CellKey): boolean {
  return state.generators.some((g) => g.cellKey === key);
}

export function isCellEmptyUnlocked(state: GameState, key: CellKey): boolean {
  return (
    isCellUnlocked(state, key) &&
    !state.items[key] &&
    !isCellOccupiedByGenerator(state, key)
  );
}

export function getEmptyUnlockedCells(state: GameState): CellKey[] {
  const genKeys = new Set(state.generators.map((g) => g.cellKey));
  return state.unlockedCells.filter((key) => !state.items[key] && !genKeys.has(key));
}

export function getCellUnlockCostForKey(cellKey: CellKey): number {
  const { row, col } = parseCellKey(cellKey);
  return getCellUnlockCost(row, col);
}

export function canUnlockCell(
  state: GameState,
  cellKey: CellKey,
): { ok: boolean; reason?: string; cost: number } {
  const cost = getCellUnlockCostForKey(cellKey);
  if (!isCellKeyWithinBounds(cellKey)) {
    return { ok: false, reason: 'OUT_OF_BOUNDS', cost };
  }
  if (state.unlockedCells.includes(cellKey)) {
    return { ok: false, reason: 'ALREADY_UNLOCKED', cost };
  }
  const adjacent = getAdjacentLockedCells(state.unlockedCells);
  if (!adjacent.includes(cellKey)) {
    return { ok: false, reason: 'NOT_ADJACENT', cost };
  }
  if (state.diamonds < cost) {
    return { ok: false, reason: 'NOT_ENOUGH_DIAMONDS', cost };
  }
  return { ok: true, cost };
}

export interface UnlockCellEvent {
  cellKey: CellKey;
  cost: number;
}

export function unlockCellForDiamonds(
  state: GameState,
  cellKey: CellKey,
): EngineResult<UnlockCellEvent> {
  const check = canUnlockCell(state, cellKey);
  if (!check.ok) {
    return { ok: false, reason: check.reason, state };
  }

  return {
    ok: true,
    state: {
      ...state,
      unlockedCells: [...state.unlockedCells, cellKey],
      diamonds: state.diamonds - check.cost,
      stats: {
        ...state.stats,
        purchasedCellsCount: state.stats.purchasedCellsCount + 1,
      },
    },
    event: {
      cellKey,
      cost: check.cost,
    },
  };
}

/**
 * Deterministically picks `count` adjacent locked cells closest to the centroid
 * of currently unlocked cells, keeping the board naturally balanced and compact.
 */
export function unlockBonusCellsNearCenter(
  unlockedCells: readonly CellKey[],
  count: number,
): { unlockedCells: CellKey[]; added: CellKey[] } {
  const current = [...unlockedCells];
  const added: CellKey[] = [];

  for (let i = 0; i < count; i++) {
    const candidates = getAdjacentLockedCells(current);
    if (candidates.length === 0) break;

    let sumR = 0;
    let sumC = 0;
    for (const k of current) {
      const { row, col } = parseCellKey(k);
      sumR += row;
      sumC += col;
    }
    const centerR = sumR / current.length;
    const centerC = sumC / current.length;

    candidates.sort((a, b) => {
      const ca = parseCellKey(a);
      const cb = parseCellKey(b);
      const da = Math.hypot(ca.row - centerR, ca.col - centerC);
      const db = Math.hypot(cb.row - centerR, cb.col - centerC);
      if (Math.abs(da - db) > 1e-6) return da - db;
      return ca.row - cb.row || ca.col - cb.col;
    });

    const chosen = candidates[0];
    current.push(chosen);
    added.push(chosen);
  }

  return { unlockedCells: current, added };
}

export function getCellDistance(a: CellKey, b: CellKey): number {
  const ca = parseCellKey(a);
  const cb = parseCellKey(b);
  return Math.hypot(ca.row - cb.row, ca.col - cb.col);
}
