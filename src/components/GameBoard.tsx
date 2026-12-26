import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Coins, Gem, Lock, Sparkles } from 'lucide-react';
import { GeneratorArtwork } from '../assets/svg/GeneratorArtwork';
import { ItemArtwork } from '../assets/svg/ItemArtwork';
import { getBranchDefinition, getItemDisplayName } from '../config/branches';
import {
  getAdjacentLockedCells,
  getEmptyUnlockedCells,
  getGridBounds,
  getNextCellUnlockCost,
  parseCellKey,
  toCellKey,
} from '../engine/grid';
import { canMergeItems, findMatchingCellKeys } from '../engine/merge';
import { useGameStore } from '../store/gameStore';
import type { CellKey, EngineDirection, ItemInstance } from '../types/game';

export interface DragVisualState {
  sourceKind: 'board' | 'pocket';
  cellKey?: CellKey;
  pocketIndex?: number;
  item: ItemInstance;
  hoveredCellKey: CellKey | null;
  hoveredDropZone: string | null;
}

interface GameBoardProps {
  dragVisual: DragVisualState | null;
  isClickSuppressed: () => boolean;
  onBoardItemPointerDown: (
    e: React.PointerEvent,
    cellKey: CellKey,
    item: ItemInstance,
  ) => void;
  onGeneratorPointerDown: (
    e: React.PointerEvent,
    generatorId: string,
    cellKey: CellKey,
  ) => void;
}

export const GameBoard: React.FC<GameBoardProps> = ({
  dragVisual,
  isClickSuppressed,
  onBoardItemPointerDown,
  onGeneratorPointerDown,
}) => {
  const game = useGameStore((s) => s.game);
  const selectedCellKey = useGameStore((s) => s.selectedCellKey);
  const selectedPocketIndex = useGameStore((s) => s.selectedPocketIndex);
  const movingGeneratorId = useGameStore((s) => s.movingGeneratorId);
  const pendingUnlockCellKey = useGameStore((s) => s.pendingUnlockCellKey);
  const wobblingGeneratorId = useGameStore((s) => s.wobblingGeneratorId);
  const spawnWaveDelays = useGameStore((s) => s.spawnWaveDelays);
  const floatingEffects = useGameStore((s) => s.floatingEffects);
  const lastMergePopCell = useGameStore((s) => s.lastMergePopCell);

  const placeGeneratorAt = useGameStore((s) => s.placeGeneratorAt);
  const relocateGeneratorTo = useGameStore((s) => s.relocateGeneratorTo);
  const interactBoard = useGameStore((s) => s.interactBoard);
  const movePocketToBoard = useGameStore((s) => s.movePocketToBoard);
  const setSelectedCellKey = useGameStore((s) => s.setSelectedCellKey);
  const setMovingGeneratorId = useGameStore((s) => s.setMovingGeneratorId);
  const setPendingUnlockCellKey = useGameStore((s) => s.setPendingUnlockCellKey);
  const buyCell = useGameStore((s) => s.buyCell);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [boxSize, setBoxSize] = useState({ width: 358, height: 420 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setBoxSize({ width: rect.width, height: rect.height });
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const unlockedSet = useMemo(
    () => new Set<CellKey>(game.unlockedCells),
    [game.unlockedCells],
  );
  const adjacentLocked = useMemo(
    () => getAdjacentLockedCells(game.unlockedCells),
    [game.unlockedCells],
  );
  const adjacentLockedSet = useMemo(
    () => new Set<CellKey>(adjacentLocked),
    [adjacentLocked],
  );
  const bounds = useMemo(
    () => getGridBounds(game.unlockedCells, true),
    [game.unlockedCells],
  );
  const generatorByCell = useMemo(() => {
    const map = new Map<CellKey, (typeof game.generators)[number]>();
    for (const g of game.generators) {
      map.set(g.cellKey, g);
    }
    return map;
  }, [game.generators]);

  const gap = bounds.cols >= 8 || bounds.rows >= 8 ? 4 : 6;
  const padding = bounds.cols >= 8 ? 8 : 12;

  const cellSize = useMemo(() => {
    const availW = boxSize.width - padding * 2 - (bounds.cols - 1) * gap;
    const availH = boxSize.height - padding * 2 - (bounds.rows - 1) * gap;
    const raw = Math.min(availW / bounds.cols, availH / bounds.rows);
    return Math.max(30, Math.min(72, Math.floor(raw)));
  }, [boxSize, bounds.cols, bounds.rows, gap, padding]);

  // Which item is currently highlighted for matching pairs?
  const activeMatchItem = useMemo(() => {
    if (dragVisual) return dragVisual.item;
    if (selectedCellKey) return game.items[selectedCellKey] ?? null;
    if (selectedPocketIndex !== null) {
      return game.pockets[selectedPocketIndex]?.item ?? null;
    }
    return null;
  }, [dragVisual, selectedCellKey, selectedPocketIndex, game.items, game.pockets]);

  const matchingKeys = useMemo(() => {
    const exclude = dragVisual ? dragVisual.cellKey : selectedCellKey ?? undefined;
    return new Set<CellKey>(findMatchingCellKeys(game, activeMatchItem, exclude));
  }, [game, activeMatchItem, dragVisual, selectedCellKey]);

  const hasNoMoves = useMemo(() => {
    if (getEmptyUnlockedCells(game).length > 0) return false;
    const entries = Object.values(game.items);
    const seen = new Set<string>();
    for (const item of entries) {
      const k = `${item.branchId}:${item.tier}`;
      if (seen.has(k)) return false;
      seen.add(k);
    }
    for (const slot of game.pockets) {
      if (!slot.unlocked || !slot.item) continue;
      for (const boardItem of entries) {
        if (canMergeItems(slot.item, boardItem)) return false;
      }
    }
    return entries.length > 0;
  }, [game]);

  const selectedItem = selectedCellKey
    ? game.items[selectedCellKey] ?? null
    : selectedPocketIndex !== null
      ? game.pockets[selectedPocketIndex]?.item ?? null
      : null;

  const statusHint = useMemo(() => {
    if (selectedItem) {
      return `${getItemDisplayName(selectedItem.branchId, selectedItem.tier)} · ур. ${selectedItem.tier}`;
    }
    if (game.pendingGeneratorBranchId) {
      return 'Поставьте генератор на клетку';
    }
    if (game.generators.length > 0 && Object.keys(game.items).length === 0) {
      return 'Нажмите на генератор, чтобы создать ростки';
    }
    if (hasNoMoves) {
      return 'Нет пар — откройте клетку или уберите лишнее';
    }
    return 'Перетаскивайте или нажимайте пары';
  }, [selectedItem, game.pendingGeneratorBranchId, game.generators.length, game.items, hasNoMoves]);

  const nextCellCost = getNextCellUnlockCost(game);
  const pendingBranch = game.pendingGeneratorBranchId
    ? getBranchDefinition(game.pendingGeneratorBranchId)
    : null;

  const isRelocatingConcreteGen =
    movingGeneratorId !== null && movingGeneratorId !== '__PICK__';

  const frameClass = `cell-frame-${game.cosmetics.activeFrameId}`;

  const handleOpenCellClick = (cellKey: CellKey) => {
    if (isClickSuppressed()) return;
    if (pendingUnlockCellKey) {
      setPendingUnlockCellKey(null);
      return;
    }

    // Mode 1: placing a newly granted generator
    if (game.pendingGeneratorBranchId) {
      const hasItem = Boolean(game.items[cellKey]);
      const hasGen = generatorByCell.has(cellKey);
      if (!hasItem && !hasGen) {
        placeGeneratorAt(cellKey);
      }
      return;
    }

    // Mode 2: relocating a generator
    if (isRelocatingConcreteGen && movingGeneratorId) {
      const hasItem = Boolean(game.items[cellKey]);
      const hasGen = generatorByCell.has(cellKey);
      if (!hasItem && !hasGen) {
        relocateGeneratorTo(movingGeneratorId, cellKey);
      } else if (generatorByCell.get(cellKey)?.id === movingGeneratorId) {
        setMovingGeneratorId(null);
      }
      return;
    }

    // Mode 3: picking which generator to relocate
    if (movingGeneratorId === '__PICK__') {
      const gen = generatorByCell.get(cellKey);
      if (gen) {
        setMovingGeneratorId(gen.id);
        useGameStore
          .getState()
          .pushToast('Выберите свободную клетку для переноса', 'info');
      } else {
        setMovingGeneratorId(null);
      }
      return;
    }

    // Mode 4: a pocket item is selected -> move/merge/swap onto this cell
    if (selectedPocketIndex !== null) {
      if (!generatorByCell.has(cellKey)) {
        movePocketToBoard(selectedPocketIndex, cellKey);
      }
      return;
    }

    // Mode 5: a board item is already selected
    if (selectedCellKey) {
      if (selectedCellKey === cellKey) {
        setSelectedCellKey(null);
        return;
      }
      if (!generatorByCell.has(cellKey)) {
        interactBoard(selectedCellKey, cellKey);
      }
      return;
    }

    // Mode 6: select this item
    if (game.items[cellKey]) {
      setSelectedCellKey(cellKey);
    }
  };

  const handleLockedCellClick = (cellKey: CellKey) => {
    if (isClickSuppressed()) return;
    if (game.pendingGeneratorBranchId || movingGeneratorId) return;
    setPendingUnlockCellKey(pendingUnlockCellKey === cellKey ? null : cellKey);
  };

  const gridWidth = bounds.cols * cellSize + (bounds.cols - 1) * gap;
  const gridHeight = bounds.rows * cellSize + (bounds.rows - 1) * gap;

  return (
    <main
      ref={containerRef}
      className="relative flex-1 min-h-0 flex flex-col items-center justify-center px-3 py-1 board-surface"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          setPendingUnlockCellKey(null);
          setSelectedCellKey(null);
        }
      }}
    >
      {/* Contextual helper pill */}
      <AnimatePresence>
        {pendingBranch && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="absolute top-1 left-1/2 -translate-x-1/2 z-30 glass-strong rounded-full px-4 py-1.5 flex items-center gap-1.5 shadow-md whitespace-nowrap"
            style={{ borderColor: pendingBranch.palette.border }}
          >
            <Sparkles
              className="w-3.5 h-3.5 shrink-0"
              style={{ color: pendingBranch.palette.primary }}
            />
            <span className="text-[12px] font-bold" style={{ color: 'var(--text-primary)' }}>
              Выберите клетку для «{pendingBranch.shortName}»
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Scaled centered grid */}
      <div
        className="relative rounded-[28px] border"
        style={{
          width: gridWidth + padding * 2,
          height: gridHeight + padding * 2,
          padding,
          background: 'var(--tray-bg)',
          borderColor: 'var(--tray-border)',
          boxShadow: 'var(--surface-shadow)',
          transition: 'width 260ms ease, height 260ms ease',
        }}
      >
        <div
          className="relative grid"
          style={{
            gridTemplateColumns: `repeat(${bounds.cols}, ${cellSize}px)`,
            gridTemplateRows: `repeat(${bounds.rows}, ${cellSize}px)`,
            gap,
          }}
        >
          {Array.from({ length: bounds.rows }).map((_, rIdx) =>
            Array.from({ length: bounds.cols }).map((__, cIdx) => {
              const row = bounds.minRow + rIdx;
              const col = bounds.minCol + cIdx;
              const cellKey = toCellKey(row, col);
              const unlocked = unlockedSet.has(cellKey);
              const isAdjLocked = adjacentLockedSet.has(cellKey);

              if (!unlocked && !isAdjLocked) {
                return <div key={cellKey} style={{ width: cellSize, height: cellSize }} />;
              }

              // Adjacent locked cell (purchasable for diamonds)
              if (isAdjLocked) {
                const isPopoverOpen = pendingUnlockCellKey === cellKey;
                const canAfford = game.diamonds >= nextCellCost;
                return (
                  <div
                    key={cellKey}
                    className="relative flex items-center justify-center"
                    style={{ width: cellSize, height: cellSize }}
                  >
                    <button
                      type="button"
                      onClick={() => handleLockedCellClick(cellKey)}
                      className="w-full h-full rounded-[15px] border border-dashed flex flex-col items-center justify-center gap-0.5 press-scale transition-all"
                      style={{
                        background: 'var(--cell-locked-bg)',
                        borderColor: isPopoverOpen
                          ? 'var(--accent-secondary)'
                          : 'var(--cell-locked-border)',
                        transform: isPopoverOpen ? 'scale(1.04)' : undefined,
                      }}
                      aria-label={`Закрытая клетка, цена ${nextCellCost} алмазов`}
                    >
                      <Lock
                        className="w-3.5 h-3.5"
                        style={{
                          color: canAfford ? 'var(--accent-secondary)' : 'var(--text-muted)',
                          opacity: canAfford ? 0.9 : 0.65,
                        }}
                      />
                      <span
                        className="text-[10px] font-extrabold leading-none tabular-nums flex items-center gap-0.5"
                        style={{
                          color: canAfford ? 'var(--text-secondary)' : 'var(--text-muted)',
                        }}
                      >
                        {nextCellCost}
                      </span>
                    </button>

                    <AnimatePresence>
                      {isPopoverOpen && (() => {
                        const vertClass =
                          rIdx === 0 ? 'top-[calc(100%+6px)]' : 'bottom-[calc(100%+6px)]';
                        const horizClass =
                          cIdx === 0
                            ? 'left-0'
                            : cIdx === bounds.cols - 1
                              ? 'right-0'
                              : 'left-1/2 -translate-x-1/2';
                        return (
                          <motion.div
                            initial={{ opacity: 0, scale: 0.86, y: rIdx === 0 ? -6 : 6 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.86, y: rIdx === 0 ? -6 : 6 }}
                            className={`absolute z-40 ${vertClass} ${horizClass} glass-strong rounded-2xl px-2.5 py-2 shadow-xl flex flex-col items-center gap-1.5 whitespace-nowrap`}
                            style={{ borderColor: 'var(--accent-secondary)' }}
                          >
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                buyCell(cellKey);
                              }}
                              disabled={!canAfford}
                              className="press-scale rounded-xl px-3 py-1.5 text-[12px] font-extrabold text-white flex items-center gap-1 disabled:opacity-45"
                              style={{ background: 'var(--accent-secondary)' }}
                            >
                              <span>Открыть за {nextCellCost}</span>
                              <Gem className="w-3.5 h-3.5" />
                            </button>
                          </motion.div>
                        );
                      })()}
                    </AnimatePresence>
                  </div>
                );
              }

              // Unlocked playable cell
              const item = game.items[cellKey];
              const generator = generatorByCell.get(cellKey);
              const isSelected = selectedCellKey === cellKey;
              const isMatch = matchingKeys.has(cellKey);
              const isHovered = Boolean(dragVisual && dragVisual.hoveredCellKey === cellKey);
              const isDraggedAway = Boolean(
                dragVisual &&
                dragVisual.sourceKind === 'board' &&
                dragVisual.cellKey === cellKey,
              );
              const isPlacementTarget =
                (Boolean(game.pendingGeneratorBranchId) || isRelocatingConcreteGen) &&
                !item &&
                !generator;
              const isMovingThisGen = Boolean(generator && movingGeneratorId === generator.id);
              const isWobbling = Boolean(generator && wobblingGeneratorId === generator.id);
              const isMergePop = lastMergePopCell === cellKey;
              const checker = (Math.abs(row) + Math.abs(col)) % 2 === 0;
              const spawnDelay = item ? spawnWaveDelays[item.id] : undefined;
              const cellEffects = floatingEffects.filter((f) => f.cellKey === cellKey);

              return (
                <div
                  key={cellKey}
                  data-cell-key={cellKey}
                  onClick={() => handleOpenCellClick(cellKey)}
                  className={`relative flex items-center justify-center transition-transform duration-150 ${frameClass} ${
                    isPlacementTarget ? 'animate-gentle-pulse' : ''
                  }`}
                  style={{
                    width: cellSize,
                    height: cellSize,
                    background: checker ? 'var(--cell-open-bg)' : 'var(--cell-open-bg-alt)',
                    borderColor: isHovered
                      ? 'var(--accent-primary)'
                      : isPlacementTarget
                        ? pendingBranch?.palette.primary ?? 'var(--accent-primary)'
                        : isMatch
                          ? 'var(--accent-gold)'
                          : isSelected
                            ? 'var(--accent-primary)'
                            : undefined,
                    boxShadow: isHovered
                      ? '0 0 0 3px var(--accent-primary-soft)'
                      : isMatch
                        ? '0 0 0 3px rgba(241, 190, 98, 0.35), 0 0 14px rgba(241, 190, 98, 0.4)'
                        : isSelected
                          ? '0 0 0 3px var(--accent-primary-soft)'
                          : undefined,
                    transform: isHovered ? 'scale(1.06)' : undefined,
                  }}
                >
                  {/* Matching pair soft breathing halo */}
                  {isMatch && (
                    <div
                      className="absolute inset-0 rounded-[14px] animate-gentle-pulse pointer-events-none"
                      style={{
                        background:
                          'radial-gradient(circle, rgba(255,230,153,0.34) 0%, transparent 72%)',
                      }}
                    />
                  )}

                  {/* Generator */}
                  {generator && (
                    <motion.div
                      data-generator-id={generator.id}
                      onPointerDown={(e) => onGeneratorPointerDown(e, generator.id, cellKey)}
                      animate={
                        isWobbling
                          ? { rotate: [0, -10, 10, -7, 7, 0], scale: [1, 0.96, 1] }
                          : isMovingThisGen
                            ? { scale: 1.08, y: -3 }
                            : { rotate: 0, scale: 1, y: 0 }
                      }
                      transition={{ duration: isWobbling ? 0.4 : 0.2 }}
                      className="relative w-[84%] h-[84%] flex items-center justify-center cursor-pointer animate-gen-breathe"
                      style={{ touchAction: 'none' }}
                    >
                      <div
                        className="absolute inset-1 rounded-full pointer-events-none"
                        style={{
                          background: `radial-gradient(circle, ${getBranchDefinition(generator.branchId).palette.glow} 0%, transparent 72%)`,
                        }}
                      />
                      <GeneratorArtwork branchId={generator.branchId} />
                      <span
                        className="absolute -bottom-0.5 right-0 w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-black text-white shadow-sm"
                        style={{
                          background: getBranchDefinition(generator.branchId).palette.primary,
                        }}
                      >
                        +
                      </span>
                    </motion.div>
                  )}

                  {/* Item */}
                  {item && !generator && (
                    <motion.div
                      key={item.id}
                      initial={
                        spawnDelay !== undefined
                          ? { scale: 0.2, opacity: 0, y: -12 }
                          : false
                      }
                      animate={{
                        scale: isDraggedAway ? 0.45 : isMergePop ? [0.76, 1.18, 1] : isSelected ? 1.08 : 1,
                        opacity: isDraggedAway ? 0.28 : 1,
                        y: 0,
                      }}
                      transition={
                        spawnDelay !== undefined
                          ? {
                              type: 'spring',
                              stiffness: 380,
                              damping: 20,
                              delay: spawnDelay / 1000,
                            }
                          : isMergePop
                            ? { duration: 0.32, ease: 'easeOut' }
                            : { type: 'spring', stiffness: 420, damping: 28 }
                      }
                      onPointerDown={(e) => onBoardItemPointerDown(e, cellKey, item)}
                      className="w-[82%] h-[82%] flex items-center justify-center cursor-grab active:cursor-grabbing"
                      style={{ touchAction: 'none' }}
                    >
                      <ItemArtwork branchId={item.branchId} tier={item.tier} />
                    </motion.div>
                  )}

                  {/* Floating merge/crit/discovery particles & pills */}
                  {cellEffects.map((fx) => (
                    <div
                      key={fx.id}
                      className="absolute inset-0 pointer-events-none z-40 flex items-center justify-center"
                    >
                      {fx.sparkleColors &&
                        Array.from({ length: 7 }).map((_, idx) => {
                          const angle = (idx * 360) / 7 + (idx % 2 === 0 ? 12 : -10);
                          const rad = (angle * Math.PI) / 180;
                          const dist = 26 + (idx % 3) * 10;
                          const color = fx.sparkleColors![idx % fx.sparkleColors!.length];
                          return (
                            <motion.span
                              key={idx}
                              initial={{ x: 0, y: 0, scale: 0.4, opacity: 1 }}
                              animate={{
                                x: Math.cos(rad) * dist,
                                y: Math.sin(rad) * dist,
                                scale: 0,
                                opacity: 0,
                                rotate: angle + 90,
                              }}
                              transition={{ duration: 0.62, ease: 'easeOut' }}
                              className="absolute w-2.5 h-2.5 rounded-full"
                              style={{ background: color }}
                            />
                          );
                        })}

                      <motion.div
                        initial={{ y: 0, opacity: 1, scale: 0.8 }}
                        animate={{ y: -38, opacity: 0, scale: 1.05 }}
                        transition={{ duration: 0.92, ease: 'easeOut' }}
                        className="flex flex-col items-center gap-0.5 whitespace-nowrap"
                      >
                        {fx.isNewBest && (
                          <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-white text-[9.5px] font-black shadow-sm">
                            Рекорд!
                          </span>
                        )}
                        {fx.isCrit && (
                          <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-white text-[9px] font-black shadow-sm">
                            Крит!
                          </span>
                        )}
                        {fx.coins !== undefined && fx.coins > 0 && (
                          <span className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-white/95 text-[11px] font-extrabold text-amber-600 shadow-sm">
                            +{fx.coins}
                            <Coins className="w-2.5 h-2.5" />
                          </span>
                        )}
                        {fx.diamonds !== undefined && fx.diamonds > 0 && (
                          <span className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-violet-500 text-[10px] font-extrabold text-white shadow-sm">
                            +{fx.diamonds}
                            <Gem className="w-2.5 h-2.5" />
                          </span>
                        )}
                        {fx.combo !== undefined && fx.combo >= 2 && (
                          <span className="text-[10px] font-black text-rose-500 drop-shadow-sm">
                            x{fx.combo}
                          </span>
                        )}
                      </motion.div>
                    </div>
                  ))}
                </div>
              );
            }),
          )}
        </div>
      </div>

      {/* Tiny board-size status caption under tray */}
      <div
        className="mt-2.5 text-[11px] font-bold flex items-center justify-center gap-3 px-3 text-center"
        style={{ color: selectedItem ? 'var(--text-primary)' : 'var(--text-muted)' }}
      >
        <span className="shrink-0" style={{ color: 'var(--text-muted)' }}>
          Клеток открыто: {game.unlockedCells.length}
        </span>
        <span className="truncate max-w-[230px]">{statusHint}</span>
      </div>
    </main>
  );
};

export function resolveSwipeDirection(dx: number, dy: number): EngineDirection {
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx > 0 ? 'right' : 'left';
  }
  return dy > 0 ? 'down' : 'up';
}

export function getCellCenterHint(cellKey: CellKey): { row: number; col: number } {
  return parseCellKey(cellKey);
}
