import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import { ItemArtwork } from '../../assets/svg/ItemArtwork';
import { ITEMS_PER_RANK } from '../../config/balance';
import { getBranchByIndex, getItemDisplayName, getRankInfo } from '../../config/branches';
import { getThemeDefinition } from '../../config/themes';
import { makeDiscoveryKey } from '../../engine/merge';
import { useGameStore } from '../../store/gameStore';

export const CollectionModal: React.FC = () => {
  const game = useGameStore((s) => s.game);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const isDark = getThemeDefinition(game.cosmetics.activeThemeId).isDark;

  const visibleBranchIndices = Array.from(
    new Set([0, 1, 2, 3, 4, 5, 6, 7, ...game.unlockedBranchIndices]),
  ).sort((a, b) => a - b);

  const [selectedBranchIdx, setSelectedBranchIdx] = useState(0);
  const branch = getBranchByIndex(selectedBranchIdx);
  const highestTier = game.highestTierByBranch[branch.id] ?? 0;
  const maxRankToShow = Math.max(0, Math.floor(Math.max(0, highestTier - 1) / ITEMS_PER_RANK));
  const ranks = Array.from({ length: maxRankToShow + 1 }, (_, i) => i);

  const discoveredTotal = Object.keys(game.discoveredItems).length;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/30 backdrop-blur-[2px]"
      onClick={() => setActiveModal(null)}
    >
      <motion.section
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 320, damping: 32 }}
        onClick={(e) => e.stopPropagation()}
        className="glass-strong w-full max-w-[460px] max-h-[82dvh] rounded-t-[32px] flex flex-col overflow-hidden shadow-2xl"
        style={{ paddingBottom: 'calc(var(--sab) + 12px)' }}
      >
        <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b" style={{ borderColor: 'var(--tray-border)' }}>
          <div>
            <h2 className="font-display text-[26px] font-bold leading-none">
              Книга коллекции
            </h2>
            <p className="text-[12px] font-semibold mt-1" style={{ color: 'var(--text-secondary)' }}>
              Открыто предметов: {discoveredTotal}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveModal(null)}
            className="w-9 h-9 rounded-full flex items-center justify-center press-scale"
            style={{ background: 'var(--accent-primary-soft)', color: 'var(--text-primary)' }}
            aria-label="Закрыть"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Branch selector chips */}
        <div className="h-scroll flex items-center gap-2 px-4 py-3 border-b shrink-0" style={{ borderColor: 'var(--tray-border)' }}>
          {visibleBranchIndices.map((idx) => {
            const b = getBranchByIndex(idx);
            const active = idx === selectedBranchIdx;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => setSelectedBranchIdx(idx)}
                className="press-scale shrink-0 rounded-full px-3.5 py-1.5 text-[12.5px] font-extrabold border transition-colors"
                style={{
                  background: active ? b.palette.primary : 'var(--cell-open-bg)',
                  borderColor: active ? b.palette.primary : b.palette.border,
                  color: active
                    ? '#FFFFFF'
                    : isDark
                      ? b.palette.secondary
                      : b.palette.text,
                }}
              >
                {b.shortName}
              </button>
            );
          })}
        </div>

        <div className="sheet-scroll flex-1 p-4 flex flex-col gap-4">
          {ranks.map((rankIdx) => {
            const sampleRank = getRankInfo(rankIdx * ITEMS_PER_RANK + 1);
            return (
              <div key={rankIdx}>
                <div className="flex items-center justify-between mb-2">
                  <h3
                    className="text-[13px] font-extrabold"
                    style={{
                      color: isDark ? branch.palette.secondary : branch.palette.text,
                    }}
                  >
                    Ранг: {sampleRank.rankName}
                  </h3>
                  {rankIdx > 0 && (
                    <span
                      className="text-[10px] font-extrabold px-2 py-0.5 rounded-full text-white"
                      style={{ background: sampleRank.rankColor }}
                    >
                      {sampleRank.shortBadge}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {Array.from({ length: ITEMS_PER_RANK }).map((_, formIdx) => {
                    const tier = rankIdx * ITEMS_PER_RANK + formIdx + 1;
                    const discovered = Boolean(
                      game.discoveredItems[makeDiscoveryKey(branch.id, tier)],
                    );
                    const name = getItemDisplayName(branch.id, tier);

                    return (
                      <div
                        key={tier}
                        className="rounded-2xl p-2 flex flex-col items-center justify-between gap-1 border text-center"
                        style={{
                          background: discovered
                            ? isDark
                              ? 'var(--cell-open-bg)'
                              : branch.palette.bgSoft
                            : 'var(--cell-locked-bg)',
                          borderColor: discovered
                            ? branch.palette.border
                            : 'var(--cell-locked-border)',
                        }}
                      >
                        <div className="w-12 h-12 flex items-center justify-center">
                          <ItemArtwork
                            branchId={branch.id}
                            tier={tier}
                            silhouette={!discovered}
                            showRankBadge={discovered}
                          />
                        </div>
                        <span
                          className="text-[10px] font-bold leading-tight line-clamp-2 min-h-[24px] flex items-center"
                          style={{
                            color: discovered
                              ? 'var(--text-primary)'
                              : 'var(--text-muted)',
                          }}
                        >
                          {discovered ? name.split(' (')[0] : '???'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </motion.section>
    </motion.div>
  );
};
