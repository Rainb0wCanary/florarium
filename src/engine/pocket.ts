import { getPocketUnlockCost } from '../config/balance';
import type {
  CellKey,
  DiscoveryEvent,
  EngineResult,
  GameState,
  ItemInstance,
} from '../types/game';
import { isCellOccupiedByGenerator, isCellUnlocked } from './grid';
import { applyMergeOutcome, canMergeItems } from './merge';

export function unlockPocketSlot(
  state: GameState,
  slotIndex: number,
): EngineResult<{ slotIndex: number; cost: number }> {
  const slot = state.pockets[slotIndex];
  if (!slot) return { ok: false, reason: 'INVALID_SLOT', state };
  if (slot.unlocked) return { ok: false, reason: 'ALREADY_UNLOCKED', state };

  const cost = getPocketUnlockCost(slotIndex);
  if (state.diamonds < cost) {
    return { ok: false, reason: 'NOT_ENOUGH_DIAMONDS', state };
  }

  return {
    ok: true,
    state: {
      ...state,
      diamonds: state.diamonds - cost,
      pockets: state.pockets.map((p, i) =>
        i === slotIndex ? { ...p, unlocked: true } : p,
      ),
    },
    event: { slotIndex, cost },
  };
}

export interface PocketInteractionEvent {
  action: 'store' | 'swap' | 'merge' | 'retrieve';
  slotIndex: number;
  cellKey: CellKey;
  mergedItem?: ItemInstance;
  coinsEarned?: number;
  bonusDiamonds?: number;
  scoreEarned?: number;
  comboCount?: number;
  newBest?: boolean;
  discovery?: DiscoveryEvent | null;
}

export function moveBoardItemToPocket(
  state: GameState,
  cellKey: CellKey,
  slotIndex: number,
  now: number = Date.now(),
): EngineResult<PocketInteractionEvent> {
  const slot = state.pockets[slotIndex];
  if (!slot) return { ok: false, reason: 'INVALID_SLOT', state };
  if (!slot.unlocked) return { ok: false, reason: 'SLOT_LOCKED', state };
  if (isCellOccupiedByGenerator(state, cellKey)) {
    return { ok: false, reason: 'CANNOT_STORE_GENERATOR', state };
  }

  const boardItem = state.items[cellKey];
  if (!boardItem) return { ok: false, reason: 'NO_ITEM', state };

  // Empty pocket slot -> store
  if (!slot.item) {
    const nextItems = { ...state.items };
    delete nextItems[cellKey];
    const pockets = state.pockets.map((p, i) =>
      i === slotIndex ? { ...p, item: boardItem } : p,
    );
    return {
      ok: true,
      state: { ...state, items: nextItems, pockets },
      event: { action: 'store', slotIndex, cellKey },
    };
  }

  // Same item -> merge directly on the board cell and empty the pocket
  if (canMergeItems(boardItem, slot.item)) {
    const nextItems = { ...state.items };
    delete nextItems[cellKey];
    const pockets = state.pockets.map((p, i) =>
      i === slotIndex ? { ...p, item: null } : p,
    );
    const outcome = applyMergeOutcome(
      { ...state, items: nextItems, pockets },
      boardItem.branchId,
      boardItem.tier + 1,
      cellKey,
      now,
    );
    const finalState: GameState = {
      ...outcome.state,
      stats: {
        ...outcome.state.stats,
        pocketMerges: (outcome.state.stats.pocketMerges ?? 0) + 1,
      },
    };
    return {
      ok: true,
      state: finalState,
      event: {
        action: 'merge',
        slotIndex,
        cellKey,
        mergedItem: outcome.mergedItem,
        coinsEarned: outcome.coinsEarned,
        bonusDiamonds: outcome.bonusDiamonds,
        scoreEarned: outcome.scoreEarned,
        comboCount: outcome.comboCount,
        newBest: outcome.newBest,
        discovery: outcome.discovery,
      },
    };
  }

  // Different item -> swap board and pocket
  const pocketItem = slot.item;
  const nextItems = { ...state.items, [cellKey]: pocketItem };
  const pockets = state.pockets.map((p, i) =>
    i === slotIndex ? { ...p, item: boardItem } : p,
  );
  return {
    ok: true,
    state: { ...state, items: nextItems, pockets },
    event: { action: 'swap', slotIndex, cellKey },
  };
}

export function movePocketItemToBoard(
  state: GameState,
  slotIndex: number,
  targetCellKey: CellKey,
  now: number = Date.now(),
): EngineResult<PocketInteractionEvent> {
  const slot = state.pockets[slotIndex];
  if (!slot) return { ok: false, reason: 'INVALID_SLOT', state };
  if (!slot.unlocked) return { ok: false, reason: 'SLOT_LOCKED', state };
  if (!slot.item) return { ok: false, reason: 'SLOT_EMPTY', state };
  if (!isCellUnlocked(state, targetCellKey)) {
    return { ok: false, reason: 'CELL_LOCKED', state };
  }
  if (isCellOccupiedByGenerator(state, targetCellKey)) {
    return { ok: false, reason: 'TARGET_IS_GENERATOR', state };
  }

  const pocketItem = slot.item;
  const boardItem = state.items[targetCellKey];

  // Empty board cell -> retrieve
  if (!boardItem) {
    const nextItems = { ...state.items, [targetCellKey]: pocketItem };
    const pockets = state.pockets.map((p, i) =>
      i === slotIndex ? { ...p, item: null } : p,
    );
    return {
      ok: true,
      state: { ...state, items: nextItems, pockets },
      event: { action: 'retrieve', slotIndex, cellKey: targetCellKey },
    };
  }

  // Matching item -> merge onto board cell
  if (canMergeItems(pocketItem, boardItem)) {
    const nextItems = { ...state.items };
    delete nextItems[targetCellKey];
    const pockets = state.pockets.map((p, i) =>
      i === slotIndex ? { ...p, item: null } : p,
    );
    const outcome = applyMergeOutcome(
      { ...state, items: nextItems, pockets },
      pocketItem.branchId,
      pocketItem.tier + 1,
      targetCellKey,
      now,
    );
    const finalState: GameState = {
      ...outcome.state,
      stats: {
        ...outcome.state.stats,
        pocketMerges: (outcome.state.stats.pocketMerges ?? 0) + 1,
      },
    };
    return {
      ok: true,
      state: finalState,
      event: {
        action: 'merge',
        slotIndex,
        cellKey: targetCellKey,
        mergedItem: outcome.mergedItem,
        coinsEarned: outcome.coinsEarned,
        bonusDiamonds: outcome.bonusDiamonds,
        scoreEarned: outcome.scoreEarned,
        comboCount: outcome.comboCount,
        newBest: outcome.newBest,
        discovery: outcome.discovery,
      },
    };
  }

  // Different item -> swap
  const nextItems = { ...state.items, [targetCellKey]: pocketItem };
  const pockets = state.pockets.map((p, i) =>
    i === slotIndex ? { ...p, item: boardItem } : p,
  );
  return {
    ok: true,
    state: { ...state, items: nextItems, pockets },
    event: { action: 'swap', slotIndex, cellKey: targetCellKey },
  };
}
