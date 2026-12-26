import { DEFAULT_RECORD_TARGET } from '../config/balance';
import type { CellKey, EngineResult, GameState, ItemInstance } from '../types/game';
import { isCellOccupiedByGenerator } from './grid';

export interface DeleteItemEvent {
  deletedItem: ItemInstance;
  previousCurrentScore: number;
  preservedBestScore: number;
  source: 'board' | 'pocket';
  cellKey?: CellKey;
  slotIndex?: number;
}

/**
 * Deletes an item from the board.
 * HARD RULE: This (and deletePocketItem) are the ONLY functions in the entire codebase
 * that reset `currentRecordScore` to 0. `bestRecordScore` is always preserved.
 * Generators can never be deleted.
 */
export function deleteBoardItem(
  state: GameState,
  cellKey: CellKey,
): EngineResult<DeleteItemEvent> {
  if (isCellOccupiedByGenerator(state, cellKey)) {
    return { ok: false, reason: 'CANNOT_DELETE_GENERATOR', state };
  }
  const item = state.items[cellKey];
  if (!item) {
    return { ok: false, reason: 'NO_ITEM', state };
  }

  const nextItems = { ...state.items };
  delete nextItems[cellKey];

  const preservedBest = Math.max(state.bestRecordScore, state.currentRecordScore);

  return {
    ok: true,
    state: {
      ...state,
      items: nextItems,
      currentRecordScore: 0,
      bestRecordScore: preservedBest,
      previousRecordTarget: Math.max(preservedBest, DEFAULT_RECORD_TARGET),
      comboCount: 0,
      lastMergeAt: 0,
      stats: {
        ...state.stats,
        totalDeletions: state.stats.totalDeletions + 1,
      },
    },
    event: {
      deletedItem: item,
      previousCurrentScore: state.currentRecordScore,
      preservedBestScore: preservedBest,
      source: 'board',
      cellKey,
    },
  };
}

/**
 * Deletes an item from a reserve pocket slot.
 * Resets `currentRecordScore` to 0 while preserving `bestRecordScore`.
 */
export function deletePocketItem(
  state: GameState,
  slotIndex: number,
): EngineResult<DeleteItemEvent> {
  const slot = state.pockets[slotIndex];
  if (!slot || !slot.unlocked) {
    return { ok: false, reason: 'SLOT_LOCKED', state };
  }
  if (!slot.item) {
    return { ok: false, reason: 'NO_ITEM', state };
  }

  const deletedItem = slot.item;
  const pockets = state.pockets.map((p, i) =>
    i === slotIndex ? { ...p, item: null } : p,
  );

  const preservedBest = Math.max(state.bestRecordScore, state.currentRecordScore);

  return {
    ok: true,
    state: {
      ...state,
      pockets,
      currentRecordScore: 0,
      bestRecordScore: preservedBest,
      previousRecordTarget: Math.max(preservedBest, DEFAULT_RECORD_TARGET),
      comboCount: 0,
      lastMergeAt: 0,
      stats: {
        ...state.stats,
        totalDeletions: state.stats.totalDeletions + 1,
      },
    },
    event: {
      deletedItem,
      previousCurrentScore: state.currentRecordScore,
      preservedBestScore: preservedBest,
      source: 'pocket',
      slotIndex,
    },
  };
}
