import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Trash2, X } from 'lucide-react';
import { ItemArtwork } from '../assets/svg/ItemArtwork';
import { getItemDisplayName } from '../config/branches';
import { useGameStore } from '../store/gameStore';

const HOLD_DURATION_MS = 500;

export const DeleteConfirmModal: React.FC = () => {
  const target = useGameStore((s) => s.confirmDeleteTarget);
  const game = useGameStore((s) => s.game);
  const cancelDelete = useGameStore((s) => s.cancelDelete);
  const confirmDelete = useGameStore((s) => s.confirmDelete);

  const [holdProgress, setHoldProgress] = useState(0);
  const rafRef = useRef<number | null>(null);
  const holdStartRef = useRef<number | null>(null);

  const stopHold = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    holdStartRef.current = null;
    setHoldProgress(0);
  };

  useEffect(() => {
    return () => stopHold();
  }, [target]);

  const item = target
    ? target.kind === 'board'
      ? game.items[target.cellKey] ?? null
      : game.pockets[target.slotIndex]?.item ?? null
    : null;

  const startHold = () => {
    stopHold();
    holdStartRef.current = performance.now();
    const tick = (now: number) => {
      if (holdStartRef.current === null) return;
      const pct = Math.min(1, (now - holdStartRef.current) / HOLD_DURATION_MS);
      setHoldProgress(pct);
      if (pct >= 1) {
        stopHold();
        confirmDelete();
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  return (
    <AnimatePresence>
      {target && item && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[70] flex items-center justify-center p-5 bg-black/35 backdrop-blur-sm"
          onClick={cancelDelete}
        >
          <motion.div
            initial={{ scale: 0.9, y: 16, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.92, y: 12, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="glass-strong w-full max-w-[330px] rounded-[28px] p-5 flex flex-col items-center text-center shadow-2xl"
          >
            <button
              type="button"
              onClick={cancelDelete}
              className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full flex items-center justify-center press-scale"
              style={{ background: 'var(--accent-primary-soft)', color: 'var(--text-secondary)' }}
              aria-label="Закрыть"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="w-16 h-16 mb-2">
              <ItemArtwork branchId={item.branchId} tier={item.tier} />
            </div>

            <h3 className="font-display text-[23px] font-bold leading-tight mb-1">
              Убрать «{getItemDisplayName(item.branchId, item.tier)}»?
            </h3>

            <div
              className="w-full rounded-2xl p-3 mt-2 mb-4 flex items-start gap-2.5 text-left"
              style={{
                background: 'rgba(201, 86, 106, 0.11)',
                border: '1px solid rgba(201, 86, 106, 0.28)',
              }}
            >
              <AlertTriangle
                className="w-4.5 h-4.5 shrink-0 mt-0.5"
                style={{ color: 'var(--accent-danger)' }}
              />
              <p className="text-[12.5px] font-semibold leading-snug" style={{ color: 'var(--text-primary)' }}>
                Удаление сбросит текущую шкалу рекорда (
                <strong>{game.currentRecordScore.toLocaleString('ru-RU')}</strong> очк.) до 0.
                Абсолютный рекорд (
                <strong>{game.bestRecordScore.toLocaleString('ru-RU')}</strong>) сохранится.
              </p>
            </div>

            <div className="w-full grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={cancelDelete}
                className="press-scale rounded-2xl py-3 text-[14px] font-bold"
                style={{
                  background: 'var(--cell-open-bg)',
                  border: '1px solid var(--surface-border)',
                  color: 'var(--text-primary)',
                }}
              >
                Отмена
              </button>

              <button
                type="button"
                onPointerDown={startHold}
                onPointerUp={stopHold}
                onPointerLeave={stopHold}
                onPointerCancel={stopHold}
                onClick={(e) => {
                  // Keyboard activation only; touch/mouse requires holding for 0.5s
                  if (e.detail === 0) {
                    confirmDelete();
                  }
                }}
                className="relative overflow-hidden press-scale rounded-2xl py-3 text-[14px] font-extrabold text-white flex items-center justify-center gap-1.5"
                style={{ background: 'var(--accent-danger)' }}
              >
                <span
                  className="absolute inset-y-0 left-0 bg-white/25 transition-none pointer-events-none"
                  style={{ width: `${holdProgress * 100}%` }}
                />
                <Trash2 className="w-4 h-4 relative z-10" />
                <span className="relative z-10">Убрать</span>
              </button>
            </div>

            <p className="text-[11px] font-semibold mt-2.5" style={{ color: 'var(--text-muted)' }}>
              Удерживайте кнопку 0.5 сек для подтверждения
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
