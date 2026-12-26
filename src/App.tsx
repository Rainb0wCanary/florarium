import React, { useCallback, useEffect, useRef } from 'react';
import { BottomNav } from './components/BottomNav';
import { DeleteConfirmModal } from './components/DeleteConfirmModal';
import { EdgeControls } from './components/EdgeControls';
import { GameBoard, resolveSwipeDirection } from './components/GameBoard';
import { ToastLayer } from './components/ToastLayer';
import { TopHud } from './components/TopHud';
import { AchievementsModal } from './components/modals/AchievementsModal';
import { CollectionModal } from './components/modals/CollectionModal';
import { GeneratorShopModal } from './components/modals/GeneratorShopModal';
import { SettingsModal } from './components/modals/SettingsModal';
import { ThemesModal } from './components/modals/ThemesModal';
import { useGameStore } from './store/gameStore';
import type { CellKey } from './types/game';

const SWIPE_TRIGGER_PX = 20;
const GEN_MOVE_CANCEL_PX = 12;
const LONG_PRESS_GEN_MS = 450;

interface SwipeGestureRef {
  cellKey: CellKey;
  pointerId: number;
  startX: number;
  startY: number;
  triggered: boolean;
}

export function App() {
  const activeModal = useGameStore((s) => s.activeModal);

  const swipeRef = useRef<SwipeGestureRef | null>(null);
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

  useEffect(() => {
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

      // Instant directional swipe on board item
      const s = swipeRef.current;
      if (!s || s.pointerId !== e.pointerId || s.triggered) return;

      const dx = e.clientX - s.startX;
      const dy = e.clientY - s.startY;
      if (Math.hypot(dx, dy) >= SWIPE_TRIGGER_PX) {
        s.triggered = true;
        suppressClickUntilRef.current = performance.now() + 320;
        const dir = resolveSwipeDirection(dx, dy);
        useGameStore.getState().swipeBoard(s.cellKey, dir);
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

      // Swipe gesture cleanup
      const s = swipeRef.current;
      if (s && s.pointerId === e.pointerId) {
        swipeRef.current = null;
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

  const handleBoardItemPointerDown = useCallback((
    e: React.PointerEvent,
    cellKey: CellKey,
  ) => {
    const store = useGameStore.getState();
    if (store.game.pendingGeneratorBranchId || store.movingGeneratorId) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    store.setPendingUnlockCellKey(null);
    swipeRef.current = {
      cellKey,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      triggered: false,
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

  return (
    <div className="app-shell">
      <TopHud />

      <GameBoard
        isClickSuppressed={isClickSuppressed}
        onBoardItemPointerDown={handleBoardItemPointerDown}
        onGeneratorPointerDown={handleGeneratorPointerDown}
      />

      <EdgeControls isClickSuppressed={isClickSuppressed} />

      <BottomNav />

      <ToastLayer />
      <DeleteConfirmModal />

      {activeModal === 'shop' && <GeneratorShopModal />}
      {activeModal === 'collection' && <CollectionModal />}
      {activeModal === 'achievements' && <AchievementsModal />}
      {activeModal === 'themes' && <ThemesModal />}
      {activeModal === 'settings' && <SettingsModal />}
    </div>
  );
}

export default App;
