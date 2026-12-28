import React, { memo } from 'react';
import { Gem, Move, Trash2, X } from 'lucide-react';
import { ItemArtwork } from '../assets/svg/ItemArtwork';
import { getPocketUnlockCost } from '../config/balance';
import { useGameStore } from '../store/gameStore';

interface EdgeControlsProps {
  draggedPocketIndex: number | null;
  isClickSuppressed: () => boolean;
  onPocketPointerDown: (e: React.PointerEvent, slotIndex: number) => void;
}

export const EdgeControls: React.FC<EdgeControlsProps> = memo(({
  draggedPocketIndex,
  isClickSuppressed,
  onPocketPointerDown,
}) => {
  const pockets = useGameStore((s) => s.game.pockets);
  const diamonds = useGameStore((s) => s.game.diamonds);
  const selectedCellKey = useGameStore((s) => s.selectedCellKey);
  const selectedPocketIndex = useGameStore((s) => s.selectedPocketIndex);
  const movingGeneratorId = useGameStore((s) => s.movingGeneratorId);
  const generators = useGameStore((s) => s.game.generators);
  const pendingGeneratorBranchId = useGameStore((s) => s.game.pendingGeneratorBranchId);

  const unlockPocket = useGameStore((s) => s.unlockPocket);
  const storeItemInPocket = useGameStore((s) => s.storeItemInPocket);
  const setSelectedPocketIndex = useGameStore((s) => s.setSelectedPocketIndex);
  const setMovingGeneratorId = useGameStore((s) => s.setMovingGeneratorId);
  const requestDelete = useGameStore((s) => s.requestDelete);

  const hasSelectedItem = selectedCellKey !== null || selectedPocketIndex !== null;

  const handlePocketTap = (slotIndex: number) => {
    if (isClickSuppressed()) return;
    const slot = pockets[slotIndex];
    if (!slot) return;
    if (!slot.unlocked) {
      unlockPocket(slotIndex);
      return;
    }
    if (selectedCellKey) {
      storeItemInPocket(selectedCellKey, slotIndex);
      return;
    }
    if (slot.item) {
      setSelectedPocketIndex(selectedPocketIndex === slotIndex ? null : slotIndex);
    } else {
      useGameStore.getState().pushToast(
        'Резерв: выберите предмет на поле и нажмите сюда, чтобы временно убрать его',
        'info',
      );
    }
  };

  const handleDeleteClick = () => {
    if (isClickSuppressed()) return;
    if (selectedCellKey) {
      requestDelete({ kind: 'board', cellKey: selectedCellKey });
    } else if (selectedPocketIndex !== null) {
      requestDelete({ kind: 'pocket', slotIndex: selectedPocketIndex });
    } else {
      useGameStore.getState().pushToast(
        'Выберите предмет на поле и нажмите «Убрать»',
        'info',
      );
    }
  };

  const toggleMoveGenerator = () => {
    if (movingGeneratorId) {
      setMovingGeneratorId(null);
      return;
    }
    if (generators.length === 1) {
      setMovingGeneratorId(generators[0].id);
      useGameStore
        .getState()
        .pushToast('Нажмите на любую пустую клетку для переноса', 'info');
    } else if (generators.length > 1) {
      setMovingGeneratorId('__PICK__');
      useGameStore
        .getState()
        .pushToast('Нажмите на генератор, который хотите переставить', 'info');
    }
  };

  return (
    <div
      className="relative z-20 w-full max-w-[580px] mx-auto flex items-center justify-between gap-2 px-3 py-2 shrink-0"
      style={{
        paddingLeft: 'calc(var(--sal) + 12px)',
        paddingRight: 'calc(var(--sar) + 12px)',
      }}
    >
      {/* Left edge: Reserve Pocket slots */}
      <div className="flex items-center gap-1.5 min-w-0">
        {pockets.map((slot, idx) => {
          const cost = getPocketUnlockCost(idx);
          const isSelected = selectedPocketIndex === idx;
          const canAfford = diamonds >= cost;

          const isDraggedOrigin = draggedPocketIndex === idx;

          return (
            <button
              key={idx}
              type="button"
              data-drop-pocket={idx}
              onPointerDown={
                slot.unlocked && slot.item
                  ? (e) => onPocketPointerDown(e, idx)
                  : undefined
              }
              onClick={() => handlePocketTap(idx)}
              className={`relative w-[46px] h-[46px] shrink-0 rounded-2xl flex flex-col items-center justify-center press-scale transition-transform ${
                slot.unlocked ? 'glass-panel' : 'border border-dashed'
              }`}
              style={{
                borderColor: isSelected
                  ? 'var(--accent-primary)'
                  : slot.unlocked
                    ? 'var(--surface-border)'
                    : 'var(--cell-locked-border)',
                background: !slot.unlocked ? 'var(--cell-locked-bg)' : undefined,
                transform: isSelected ? 'scale(1.05)' : undefined,
                touchAction: slot.unlocked && slot.item ? 'none' : 'manipulation',
              }}
              aria-label={
                slot.unlocked
                  ? slot.item
                    ? `Кармашек ${idx + 1}: занят`
                    : `Кармашек ${idx + 1}: пуст`
                  : `Открыть кармашек за ${cost} алмазов`
              }
            >
              {slot.unlocked ? (
                slot.item ? (
                  <div
                    className="w-[36px] h-[36px] pointer-events-none transition-opacity"
                    style={{ opacity: isDraggedOrigin ? 0.25 : 1 }}
                  >
                    <ItemArtwork
                      branchId={slot.item.branchId}
                      tier={slot.item.tier}
                    />
                  </div>
                ) : (
                  <span
                    className="text-[9px] font-bold leading-tight text-center px-0.5"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Резерв
                  </span>
                )
              ) : (
                <div className="flex flex-col items-center gap-0.5 pointer-events-none">
                  <Gem
                    className="w-3.5 h-3.5"
                    style={{
                      color: canAfford ? 'var(--accent-secondary)' : 'var(--text-muted)',
                    }}
                  />
                  <span
                    className="text-[11px] font-extrabold leading-none tabular-nums"
                    style={{
                      color: canAfford ? 'var(--text-primary)' : 'var(--text-muted)',
                    }}
                  >
                    {cost}
                  </span>
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Right edge: Move generator + Delete buttons (compact 46x46 so all 6 controls fit on 360px screens) */}
      <div className="flex items-center gap-1.5 shrink-0">
        {generators.length > 0 && !pendingGeneratorBranchId && (
          <button
            type="button"
            onClick={toggleMoveGenerator}
            className="w-[46px] h-[46px] shrink-0 rounded-2xl flex flex-col items-center justify-center gap-0.5 press-scale glass-panel"
            style={{
              color: movingGeneratorId ? '#FFFFFF' : 'var(--text-primary)',
              background: movingGeneratorId ? 'var(--accent-primary)' : undefined,
              borderColor: movingGeneratorId ? 'var(--accent-primary)' : 'var(--surface-border)',
            }}
            aria-label={movingGeneratorId ? 'Завершить перенос генератора' : 'Перенести генератор'}
          >
            {movingGeneratorId ? (
              <>
                <X className="w-4 h-4 pointer-events-none" />
                <span className="text-[8.5px] font-bold leading-none pointer-events-none">
                  Готово
                </span>
              </>
            ) : (
              <>
                <Move
                  className="w-4 h-4 pointer-events-none"
                  style={{ color: 'var(--accent-primary)' }}
                />
                <span
                  className="text-[8.5px] font-bold leading-none pointer-events-none"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Двиг.
                </span>
              </>
            )}
          </button>
        )}

        <button
          type="button"
          data-drop-delete="true"
          onClick={handleDeleteClick}
          className="w-[46px] h-[46px] shrink-0 rounded-2xl flex flex-col items-center justify-center gap-0.5 press-scale transition-all glass-panel"
          style={{
            borderColor: hasSelectedItem
              ? 'var(--accent-danger)'
              : 'var(--surface-border)',
            background: hasSelectedItem
              ? 'rgba(201, 86, 106, 0.12)'
              : undefined,
          }}
          aria-label="Удалить элемент"
        >
          <Trash2
            className="w-4 h-4 pointer-events-none"
            style={{
              color: hasSelectedItem
                ? 'var(--accent-danger)'
                : 'var(--text-secondary)',
            }}
          />
          <span
            className="text-[8.5px] font-bold leading-none pointer-events-none"
            style={{
              color: hasSelectedItem
                ? 'var(--accent-danger)'
                : 'var(--text-muted)',
            }}
          >
            Убрать
          </span>
        </button>
      </div>
    </div>
  );
});

EdgeControls.displayName = 'EdgeControls';
