import React, { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { ItemArtwork } from './assets/svg/ItemArtwork';
import { BottomNav } from './components/BottomNav';
import { DeleteConfirmModal } from './components/DeleteConfirmModal';
import { EdgeControls } from './components/EdgeControls';
import {
  GameBoard,
  resolveSwipeDirection,
  type DragVisualState,
} from './components/GameBoard';
import { ToastLayer } from './components/ToastLayer';
import { TopHud } from './components/TopHud';
import { AchievementsModal } from './components/modals/AchievementsModal';
import { CollectionModal } from './components/modals/CollectionModal';
import { GeneratorShopModal } from './components/modals/GeneratorShopModal';
import { GlobalStatsModal } from './components/modals/GlobalStatsModal';
import { SettingsModal } from './components/modals/SettingsModal';
import { ThemesModal } from './components/modals/ThemesModal';
import { useGameStore } from './store/gameStore';
import type { CellKey, ItemInstance } from './types/game';

const DRAG_THRESHOLD_PX = 10;
const SHORT_SWIPE_MIN_DIST = 16;
const SHORT_SWIPE_MAX_DIST = 72;
const SHORT_SWIPE_MAX_MS = 280;
const GEN_MOVE_CANCEL_PX = 12;
const LONG_PRESS_GEN_MS = 450;
const TOUCH_LIFT_Y = 24;
const ZONE_HIT_PAD = 6;

interface RectEntry {
  el: HTMLElement;
  left: number;
  top: number;
  right: number;
  bottom: number;
  cellKey?: CellKey;
  dropZone?: string;
}

interface DropRectSnapshot {
  cells: RectEntry[];
  zones: RectEntry[];
}

interface InternalDragRef {
  sourceKind: 'board' | 'pocket';
  cellKey?: CellKey;
  pocketIndex?: number;
  item: ItemInstance;
  pointerId: number;
  pointerType: string;
  startX: number;
  startY: number;
  startTime: number;
  currentX: number;
  currentY: number;
  isDragging: boolean;
  hoveredEl: HTMLElement | null;
  hoveredCellKey: CellKey | null;
  hoveredDropZone: string | null;
  rects: DropRectSnapshot | null;
}

function captureDropRects(): DropRectSnapshot {
  const cells: RectEntry[] = [];
  const zones: RectEntry[] = [];

  document.querySelectorAll<HTMLElement>('[data-cell-key]').forEach((el) => {
    const key = el.dataset.cellKey as CellKey | undefined;
    if (!key) return;
    const r = el.getBoundingClientRect();
    cells.push({
      el,
      left: r.left,
      top: r.top,
      right: r.right,
      bottom: r.bottom,
      cellKey: key,
    });
  });

  document.querySelectorAll<HTMLElement>('[data-drop-delete="true"]').forEach((el) => {
    const r = el.getBoundingClientRect();
    zones.push({
      el,
      left: r.left - ZONE_HIT_PAD,
      top: r.top - ZONE_HIT_PAD,
      right: r.right + ZONE_HIT_PAD,
      bottom: r.bottom + ZONE_HIT_PAD,
      dropZone: 'delete',
    });
  });

  document.querySelectorAll<HTMLElement>('[data-drop-pocket]').forEach((el) => {
    const idx = el.dataset.dropPocket;
    if (idx === undefined) return;
    const r = el.getBoundingClientRect();
    zones.push({
      el,
      left: r.left - ZONE_HIT_PAD,
      top: r.top - ZONE_HIT_PAD,
      right: r.right + ZONE_HIT_PAD,
      bottom: r.bottom + ZONE_HIT_PAD,
      dropZone: `pocket:${idx}`,
    });
  });

  return { cells, zones };
}

function hitTestSnapshot(
  rects: DropRectSnapshot,
  x: number,
  y: number,
): { el: HTMLElement | null; cellKey: CellKey | null; dropZone: string | null } {
  for (let i = 0; i < rects.zones.length; i++) {
    const z = rects.zones[i];
    if (x >= z.left && x <= z.right && y >= z.top && y <= z.bottom) {
      return { el: z.el, cellKey: null, dropZone: z.dropZone ?? null };
    }
  }

  for (let i = 0; i < rects.cells.length; i++) {
    const c = rects.cells[i];
    if (x >= c.left && x <= c.right && y >= c.top && y <= c.bottom) {
      return { el: c.el, cellKey: c.cellKey ?? null, dropZone: null };
    }
  }

  return { el: null, cellKey: null, dropZone: null };
}

function clearHoverHighlight(d: InternalDragRef): void {
  if (d.hoveredEl) {
    delete d.hoveredEl.dataset.dragHover;
    d.hoveredEl = null;
  }
  d.hoveredCellKey = null;
  d.hoveredDropZone = null;
}

export function App() {
  const activeModal = useGameStore((s) => s.activeModal);

  const [dragVisual, setDragVisual] = useState<DragVisualState | null>(null);
  const dragRef = useRef<InternalDragRef | null>(null);
  const ghostRef = useRef<HTMLDivElement | null>(null);
  const moveRafRef = useRef<number | null>(null);
  const suppressClickUntilRef = useRef(0);

  // Generator tap vs long-press relocation tracker
  const genPressRef = useRef<{
    generatorId: string;
    cellKey: CellKey;
    pointerId: number;
    startX: number;
    startY: number;
    moved: boolean;
    longPressed: boolean;
    timer: number | null;
  } | null>(null);

  const isClickSuppressed = useCallback(
    () => performance.now() < suppressClickUntilRef.current,
    [],
  );

  useEffect(() => {
    void useGameStore.getState().initCloudSync();
  }, []);

  // Unlock iOS/iPadOS Web Audio on first gesture and after returning from background
  useEffect(() => {
    const tryUnlockAudio = () => {
      if (!soundEngine.isRunning()) {
        soundEngine.unlock();
      }
    };
    window.addEventListener('pointerdown', tryUnlockAudio, { capture: true, passive: true });
    window.addEventListener('touchend', tryUnlockAudio, { capture: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', tryUnlockAudio, { capture: true });
      window.removeEventListener('touchend', tryUnlockAudio, { capture: true });
    };
  }, []);

  useEffect(() => {
    const updateDragFrame = () => {
      moveRafRef.current = null;
      const d = dragRef.current;
      if (!d || !d.isDragging) return;

      const liftY = d.pointerType === 'touch' ? TOUCH_LIFT_Y : 0;
      const targetX = d.currentX;
      const targetY = d.currentY - liftY;

      if (ghostRef.current) {
        ghostRef.current.style.transform = `translate3d(${targetX - 31}px, ${targetY - 31}px, 0) scale(1.12)`;
      }

      if (!d.rects) {
        d.rects = captureDropRects();
      }

      const hit = hitTestSnapshot(d.rects, targetX, targetY);
      if (hit.el !== d.hoveredEl) {
        if (d.hoveredEl) {
          delete d.hoveredEl.dataset.dragHover;
        }
        if (hit.el) {
          hit.el.dataset.dragHover = 'true';
        }
        d.hoveredEl = hit.el;
      }
      d.hoveredCellKey = hit.cellKey;
      d.hoveredDropZone = hit.dropZone;
    };

    const onPointerMove = (e: PointerEvent) => {
      // Check generator movement threshold
      const gp = genPressRef.current;
      if (gp && gp.pointerId === e.pointerId) {
        const dist = Math.hypot(e.clientX - gp.startX, e.clientY - gp.startY);
        if (dist > GEN_MOVE_CANCEL_PX) {
          gp.moved = true;
          if (gp.timer !== null) {
            window.clearTimeout(gp.timer);
            gp.timer = null;
          }
        }
      }

      // Free drag-and-drop with short swipe support
      const d = dragRef.current;
      if (!d || d.pointerId !== e.pointerId) return;

      d.currentX = e.clientX;
      d.currentY = e.clientY;

      if (!d.isDragging) {
        const dist = Math.hypot(e.clientX - d.startX, e.clientY - d.startY);
        if (dist < DRAG_THRESHOLD_PX) return;

        d.isDragging = true;
        d.rects = captureDropRects();
        suppressClickUntilRef.current = performance.now() + 360;

        setDragVisual({
          sourceKind: d.sourceKind,
          cellKey: d.cellKey,
          pocketIndex: d.pocketIndex,
          item: d.item,
          initX: e.clientX,
          initY: e.clientY,
          pointerType: d.pointerType,
        });
      }

      if (moveRafRef.current === null) {
        moveRafRef.current = window.requestAnimationFrame(updateDragFrame);
      }
    };

    const finishPointer = (e: PointerEvent, cancelled: boolean) => {
      // Generator release
      const gp = genPressRef.current;
      if (gp && gp.pointerId === e.pointerId) {
        if (gp.timer !== null) {
          window.clearTimeout(gp.timer);
          gp.timer = null;
        }
        const store = useGameStore.getState();
        if (!cancelled && !gp.moved && !gp.longPressed) {
          if (store.movingGeneratorId === '__PICK__') {
            store.setMovingGeneratorId(gp.generatorId);
            store.pushToast('Нажмите на свободную клетку для переноса', 'info');
          } else if (store.movingGeneratorId === gp.generatorId) {
            store.setMovingGeneratorId(null);
          } else if (!store.game.pendingGeneratorBranchId) {
            store.tapGenerator(gp.generatorId);
          }
        }
        genPressRef.current = null;
      }

      // Drag / swipe release
      const d = dragRef.current;
      if (!d || d.pointerId !== e.pointerId) return;

      if (moveRafRef.current !== null) {
        window.cancelAnimationFrame(moveRafRef.current);
        moveRafRef.current = null;
      }

      const wasDragging = d.isDragging;
      const liftY = d.pointerType === 'touch' ? TOUCH_LIFT_Y : 0;
      const finalX = e.clientX;
      const finalY = e.clientY;
      const dx = finalX - d.startX;
      const dy = finalY - d.startY;
      const dist = Math.hypot(dx, dy);
      const elapsed = performance.now() - d.startTime;

      let cellKey = d.hoveredCellKey;
      let dropZone = d.hoveredDropZone;
      if (wasDragging && d.rects) {
        const finalHit = hitTestSnapshot(d.rects, finalX, finalY - liftY);
        cellKey = finalHit.cellKey;
        dropZone = finalHit.dropZone;
      }

      clearHoverHighlight(d);
      dragRef.current = null;

      if (wasDragging) {
        setDragVisual(null);
        suppressClickUntilRef.current = performance.now() + 360;
      }

      if (cancelled || !wasDragging) return;

      const store = useGameStore.getState();

      // Dropped onto delete button
      if (dropZone === 'delete') {
        if (d.sourceKind === 'board' && d.cellKey) {
          store.requestDelete({ kind: 'board', cellKey: d.cellKey });
        } else if (d.sourceKind === 'pocket' && d.pocketIndex !== undefined) {
          store.requestDelete({ kind: 'pocket', slotIndex: d.pocketIndex });
        }
        return;
      }

      // Dropped onto reserve pocket slot
      if (dropZone?.startsWith('pocket:') && d.sourceKind === 'board' && d.cellKey) {
        const slotIdx = Number.parseInt(dropZone.slice('pocket:'.length), 10);
        if (Number.isFinite(slotIdx)) {
          store.storeItemInPocket(d.cellKey, slotIdx);
        }
        return;
      }

      // Dropped from pocket onto any unlocked board cell
      if (d.sourceKind === 'pocket' && d.pocketIndex !== undefined && cellKey) {
        store.movePocketToBoard(d.pocketIndex, cellKey);
        return;
      }

      // Dropped from board onto any other board cell (move, merge, or swap)
      if (d.sourceKind === 'board' && d.cellKey) {
        if (cellKey && cellKey !== d.cellKey) {
          store.interactBoard(d.cellKey, cellKey);
          return;
        }
        // Quick directional swipe when pointer stayed on origin cell or left the grid
        const onOriginOrOutside = !cellKey || cellKey === d.cellKey;
        if (
          onOriginOrOutside &&
          elapsed < SHORT_SWIPE_MAX_MS &&
          dist >= SHORT_SWIPE_MIN_DIST &&
          dist <= SHORT_SWIPE_MAX_DIST
        ) {
          const dir = resolveSwipeDirection(dx, dy);
          store.swipeBoard(d.cellKey, dir);
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => finishPointer(e, false);
    const onPointerCancel = (e: PointerEvent) => finishPointer(e, true);

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);

    return () => {
      if (moveRafRef.current !== null) {
        window.cancelAnimationFrame(moveRafRef.current);
        moveRafRef.current = null;
      }
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
    };
  }, []);

  const handleBoardItemPointerDown = useCallback((
    e: React.PointerEvent,
    cellKey: CellKey,
    item: ItemInstance,
  ) => {
    const store = useGameStore.getState();
    if (store.game.pendingGeneratorBranchId || store.movingGeneratorId) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    store.setPendingUnlockCellKey(null);
    dragRef.current = {
      sourceKind: 'board',
      cellKey,
      item,
      pointerId: e.pointerId,
      pointerType: e.pointerType,
      startX: e.clientX,
      startY: e.clientY,
      startTime: performance.now(),
      currentX: e.clientX,
      currentY: e.clientY,
      isDragging: false,
      hoveredEl: null,
      hoveredCellKey: null,
      hoveredDropZone: null,
      rects: null,
    };
  }, []);

  const handlePocketPointerDown = useCallback((e: React.PointerEvent, slotIndex: number) => {
    const store = useGameStore.getState();
    const item = store.game.pockets[slotIndex]?.item;
    if (!item) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    dragRef.current = {
      sourceKind: 'pocket',
      pocketIndex: slotIndex,
      item,
      pointerId: e.pointerId,
      pointerType: e.pointerType,
      startX: e.clientX,
      startY: e.clientY,
      startTime: performance.now(),
      currentX: e.clientX,
      currentY: e.clientY,
      isDragging: false,
      hoveredEl: null,
      hoveredCellKey: null,
      hoveredDropZone: null,
      rects: null,
    };
  }, []);

  const handleGeneratorPointerDown = useCallback((
    e: React.PointerEvent,
    generatorId: string,
    cellKey: CellKey,
  ) => {
    e.stopPropagation();
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    const timer = window.setTimeout(() => {
      if (
        genPressRef.current &&
        genPressRef.current.generatorId === generatorId &&
        !genPressRef.current.moved
      ) {
        genPressRef.current.longPressed = true;
        suppressClickUntilRef.current = performance.now() + 320;
        useGameStore.getState().setMovingGeneratorId(generatorId);
        useGameStore
          .getState()
          .pushToast('Режим переноса: выберите свободную клетку', 'info');
      }
    }, LONG_PRESS_GEN_MS);

    genPressRef.current = {
      generatorId,
      cellKey,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
      longPressed: false,
      timer,
    };
  }, []);

  const draggedPocketIndex =
    dragVisual?.sourceKind === 'pocket' ? dragVisual.pocketIndex ?? null : null;

  return (
    <div className="app-shell">
      <TopHud />

      <GameBoard
        dragVisual={dragVisual}
        isClickSuppressed={isClickSuppressed}
        onBoardItemPointerDown={handleBoardItemPointerDown}
        onGeneratorPointerDown={handleGeneratorPointerDown}
      />

      <EdgeControls
        draggedPocketIndex={draggedPocketIndex}
        isClickSuppressed={isClickSuppressed}
        onPocketPointerDown={handlePocketPointerDown}
      />

      <BottomNav />

      {/* Zero-rerender drag ghost positioned via translate3d at exact pointer coordinate from frame 1 */}
      {dragVisual && (
        <div
          ref={ghostRef}
          className="fixed top-0 left-0 z-[60] pointer-events-none w-[62px] h-[62px] flex items-center justify-center"
          style={{
            willChange: 'transform',
            transform: `translate3d(${dragVisual.initX - 31}px, ${dragVisual.initY - (dragVisual.pointerType === 'touch' ? TOUCH_LIFT_Y : 0) - 31}px, 0) scale(1.12)`,
          }}
        >
          <ItemArtwork branchId={dragVisual.item.branchId} tier={dragVisual.item.tier} />
        </div>
      )}

      <ToastLayer />
      <DeleteConfirmModal />

      {activeModal === 'shop' && <GeneratorShopModal />}
      {activeModal === 'collection' && <CollectionModal />}
      {activeModal === 'achievements' && <AchievementsModal />}
      {activeModal === 'themes' && <ThemesModal />}
      {activeModal === 'settings' && <SettingsModal />}
      {activeModal === 'global_stats' && <GlobalStatsModal />}
    </div>
  );
}

export default App;
