import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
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
import { useGameStore } from './store/gameStore';
import type { CellKey, ItemInstance } from './types/game';

const GeneratorShopModal = lazy(() =>
  import('./components/modals/GeneratorShopModal').then((m) => ({
    default: m.GeneratorShopModal,
  })),
);
const CollectionModal = lazy(() =>
  import('./components/modals/CollectionModal').then((m) => ({
    default: m.CollectionModal,
  })),
);
const AchievementsModal = lazy(() =>
  import('./components/modals/AchievementsModal').then((m) => ({
    default: m.AchievementsModal,
  })),
);
const ThemesModal = lazy(() =>
  import('./components/modals/ThemesModal').then((m) => ({
    default: m.ThemesModal,
  })),
);
const SettingsModal = lazy(() =>
  import('./components/modals/SettingsModal').then((m) => ({
    default: m.SettingsModal,
  })),
);

const DRAG_THRESHOLD_PX = 10;
const SHORT_SWIPE_MIN_DIST = 16;
const SHORT_SWIPE_MAX_DIST = 58;
const SHORT_SWIPE_MAX_MS = 260;
const LONG_PRESS_GEN_MS = 450;
const TOUCH_LIFT_Y = 24;
const ZONE_HIT_PAD = 5;

interface RectEntry {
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
): { cellKey: CellKey | null; dropZone: string | null } {
  let dropZone: string | null = null;
  for (let i = 0; i < rects.zones.length; i++) {
    const z = rects.zones[i];
    if (x >= z.left && x <= z.right && y >= z.top && y <= z.bottom) {
      dropZone = z.dropZone ?? null;
      break;
    }
  }

  let cellKey: CellKey | null = null;
  if (!dropZone) {
    for (let i = 0; i < rects.cells.length; i++) {
      const c = rects.cells[i];
      if (x >= c.left && x <= c.right && y >= c.top && y <= c.bottom) {
        cellKey = c.cellKey ?? null;
        break;
      }
    }
  }

  return { cellKey, dropZone };
}

export function App() {
  const activeModal = useGameStore((s) => s.activeModal);

  const [dragVisual, setDragVisual] = useState<DragVisualState | null>(null);
  const dragRef = useRef<InternalDragRef | null>(null);
  const ghostRef = useRef<HTMLDivElement | null>(null);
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

  const isClickSuppressed = () => performance.now() < suppressClickUntilRef.current;

  const positionGhost = (clientX: number, clientY: number, pointerType: string) => {
    const el = ghostRef.current;
    if (!el) return;
    const liftY = pointerType === 'touch' ? TOUCH_LIFT_Y : 0;
    el.style.transform = `translate3d(${clientX - 31}px, ${clientY - liftY - 31}px, 0) scale(1.12)`;
  };

  useEffect(() => {
    void useGameStore.getState().initCloudSync();
  }, []);

  useEffect(() => {
    if (dragVisual && dragRef.current?.isDragging) {
      positionGhost(
        dragRef.current.currentX,
        dragRef.current.currentY,
        dragRef.current.pointerType,
      );
    }
  }, [dragVisual]);

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      // Check generator movement threshold
      const gp = genPressRef.current;
      if (gp && gp.pointerId === e.pointerId) {
        const dist = Math.hypot(e.clientX - gp.startX, e.clientY - gp.startY);
        if (dist > DRAG_THRESHOLD_PX) {
          gp.moved = true;
          if (gp.timer !== null) {
            window.clearTimeout(gp.timer);
            gp.timer = null;
          }
        }
      }

      // Check item drag/swipe
      const d = dragRef.current;
      if (!d || d.pointerId !== e.pointerId) return;

      d.currentX = e.clientX;
      d.currentY = e.clientY;

      if (!d.isDragging) {
        const dist = Math.hypot(e.clientX - d.startX, e.clientY - d.startY);
        if (dist < DRAG_THRESHOLD_PX) return;
        d.isDragging = true;
        d.rects = captureDropRects();
      }

      const liftY = d.pointerType === 'touch' ? TOUCH_LIFT_Y : 0;
      const hitX = e.clientX;
      const hitY = e.clientY - liftY;
      positionGhost(e.clientX, e.clientY, d.pointerType);

      const { cellKey, dropZone } = d.rects
        ? hitTestSnapshot(d.rects, hitX, hitY)
        : { cellKey: null, dropZone: null };

      if (
        cellKey !== d.hoveredCellKey ||
        dropZone !== d.hoveredDropZone ||
        !ghostRef.current
      ) {
        d.hoveredCellKey = cellKey;
        d.hoveredDropZone = dropZone;
        setDragVisual({
          sourceKind: d.sourceKind,
          cellKey: d.cellKey,
          pocketIndex: d.pocketIndex,
          item: d.item,
          hoveredCellKey: cellKey,
          hoveredDropZone: dropZone,
        });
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

      // Item drag/swipe release
      const d = dragRef.current;
      if (!d || d.pointerId !== e.pointerId) return;
      dragRef.current = null;

      if (!d.isDragging) return;
      suppressClickUntilRef.current = performance.now() + 320;
      setDragVisual(null);

      if (cancelled) return;

      const store = useGameStore.getState();
      const dx = e.clientX - d.startX;
      const dy = e.clientY - d.startY;
      const dist = Math.hypot(dx, dy);
      const elapsed = performance.now() - d.startTime;
      const liftY = d.pointerType === 'touch' ? TOUCH_LIFT_Y : 0;
      const rects = d.rects ?? captureDropRects();
      const { cellKey, dropZone } = hitTestSnapshot(rects, e.clientX, e.clientY - liftY);

      // Dropped onto delete zone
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

      // Dropped from pocket onto board cell
      if (d.sourceKind === 'pocket' && d.pocketIndex !== undefined && cellKey) {
        store.movePocketToBoard(d.pocketIndex, cellKey);
        return;
      }

      // Dropped from board onto another board cell
      if (d.sourceKind === 'board' && d.cellKey) {
        if (cellKey && cellKey !== d.cellKey) {
          store.interactBoard(d.cellKey, cellKey);
          return;
        }
        // Quick flick/swipe in a direction when pointer stayed on origin cell or left grid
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
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
    };
  }, []);

  const handleBoardItemPointerDown = (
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
      hoveredCellKey: null,
      hoveredDropZone: null,
      rects: null,
    };
  };

  const handlePocketPointerDown = (e: React.PointerEvent, slotIndex: number) => {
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
      hoveredCellKey: null,
      hoveredDropZone: null,
      rects: null,
    };
  };

  const handleGeneratorPointerDown = (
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
  };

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
        isDragging={Boolean(dragVisual)}
        hoveredDropZone={dragVisual?.hoveredDropZone ?? null}
        isClickSuppressed={isClickSuppressed}
        onPocketPointerDown={handlePocketPointerDown}
      />

      <BottomNav />

      {/* Zero-rerender drag ghost positioned via translate3d */}
      {dragVisual && (
        <div
          ref={ghostRef}
          className="fixed top-0 left-0 z-[60] pointer-events-none w-[62px] h-[62px] flex items-center justify-center drop-shadow-xl"
          style={{ willChange: 'transform' }}
        >
          <ItemArtwork branchId={dragVisual.item.branchId} tier={dragVisual.item.tier} />
        </div>
      )}

      <ToastLayer />
      <DeleteConfirmModal />

      <AnimatePresence>
        {activeModal === 'shop' && (
          <Suspense key="shop" fallback={null}>
            <GeneratorShopModal />
          </Suspense>
        )}
        {activeModal === 'collection' && (
          <Suspense key="collection" fallback={null}>
            <CollectionModal />
          </Suspense>
        )}
        {activeModal === 'achievements' && (
          <Suspense key="achievements" fallback={null}>
            <AchievementsModal />
          </Suspense>
        )}
        {activeModal === 'themes' && (
          <Suspense key="themes" fallback={null}>
            <ThemesModal />
          </Suspense>
        )}
        {activeModal === 'settings' && (
          <Suspense key="settings" fallback={null}>
            <SettingsModal />
          </Suspense>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
