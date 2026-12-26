import React from 'react';
import { motion } from 'framer-motion';
import { Coins, Lock, Sparkles, TrendingUp, X } from 'lucide-react';
import { GeneratorArtwork } from '../../assets/svg/GeneratorArtwork';
import {
  BONUS_CELLS_PER_GENERATOR,
  getCritChanceForLevel,
  getMinTierForLevel,
} from '../../config/balance';
import { getBranchByIndex } from '../../config/branches';
import { getThemeDefinition } from '../../config/themes';
import {
  getGeneratorUnlockStatus,
  getGeneratorUpgradeInfo,
  getNextAvailableBranchIndex,
} from '../../engine/generator';
import { useGameStore } from '../../store/gameStore';

export const GeneratorShopModal: React.FC = () => {
  const game = useGameStore((s) => s.game);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const buyNewGenerator = useGameStore((s) => s.buyNewGenerator);
  const upgradeCrit = useGameStore((s) => s.upgradeCrit);
  const upgradeMinTier = useGameStore((s) => s.upgradeMinTier);
  const isDark = getThemeDefinition(game.cosmetics.activeThemeId).isDark;

  const nextIdx = getNextAvailableBranchIndex(game);
  const showUpTo = Math.max(7, nextIdx + 1);
  const branchIndices = Array.from({ length: showUpTo + 1 }, (_, i) => i);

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
              Генераторы
            </h2>
            <p className="text-[12px] font-semibold mt-1" style={{ color: 'var(--text-secondary)' }}>
              Каждый новый дарит +{BONUS_CELLS_PER_GENERATOR} свободные клетки на поле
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

        <div className="sheet-scroll flex-1 p-4 flex flex-col gap-3">
          {branchIndices.map((idx) => {
            const branch = getBranchByIndex(idx);
            const status = getGeneratorUnlockStatus(game, idx);
            const genInstance = game.generators.find((g) => g.branchId === branch.id);
            const upgradeInfo = genInstance
              ? getGeneratorUpgradeInfo(game, genInstance)
              : null;
            const prevBranch =
              status.requiredBranchId !== null
                ? getBranchByIndex(idx - 1)
                : null;

            return (
              <div
                key={branch.id}
                className="rounded-[22px] p-3.5 border flex flex-col gap-2.5"
                style={{
                  background: status.owned
                    ? isDark
                      ? 'var(--cell-open-bg)'
                      : branch.palette.bgSoft
                    : 'var(--cell-open-bg)',
                  borderColor: status.owned
                    ? isDark
                      ? branch.palette.primary
                      : branch.palette.border
                    : 'var(--tray-border)',
                  boxShadow:
                    status.owned && isDark
                      ? `inset 0 0 0 1px ${branch.palette.glow}`
                      : undefined,
                }}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-14 h-14 shrink-0 flex items-center justify-center rounded-2xl border"
                    style={{
                      background: 'var(--card-inner-bg)',
                      borderColor: 'var(--tray-border)',
                    }}
                  >
                    <GeneratorArtwork branchId={branch.id} size={46} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h3 className="text-[15px] font-extrabold truncate">
                        {branch.name}
                      </h3>
                      {branch.isProcedural && (
                        <span
                          className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-full text-white"
                          style={{ background: branch.palette.primary }}
                        >
                          Редкий
                        </span>
                      )}
                    </div>
                    <p className="text-[12px] font-semibold truncate" style={{ color: 'var(--text-secondary)' }}>
                      {branch.subtitle}
                    </p>

                    {!status.owned && !status.unlockedByTier && prevBranch && (
                      <div className="mt-1 flex items-center gap-1 text-[11px] font-bold" style={{ color: 'var(--text-muted)' }}>
                        <Lock className="w-3 h-3 shrink-0" />
                        <span>
                          Откройте {status.requiredTier}-й тир в ветке «{prevBranch.shortName}» ({Math.min(status.currentPrevTier, status.requiredTier)}/{status.requiredTier})
                        </span>
                      </div>
                    )}
                  </div>

                  {!status.owned && (
                    <button
                      type="button"
                      disabled={!status.canBuy}
                      onClick={() => buyNewGenerator(idx)}
                      className="press-scale shrink-0 rounded-2xl px-3.5 py-2 text-[13px] font-extrabold text-white flex items-center gap-1 disabled:opacity-40"
                      style={{ background: branch.palette.primary }}
                    >
                      <Coins className="w-3.5 h-3.5" />
                      <span className="tabular-nums">{status.cost.toLocaleString('ru-RU')}</span>
                    </button>
                  )}

                  {status.isPending && (
                    <span
                      className="text-[11px] font-extrabold px-2.5 py-1 rounded-full border"
                      style={{
                        background: 'var(--card-inner-bg)',
                        borderColor: 'var(--tray-border)',
                        color: isDark ? branch.palette.secondary : branch.palette.text,
                      }}
                    >
                      На поле
                    </span>
                  )}
                </div>

                {/* Upgrades for placed generators */}
                {genInstance && upgradeInfo && (
                  <div
                    className="grid grid-cols-2 gap-2 pt-2 border-t"
                    style={{ borderColor: 'var(--tray-border)' }}
                  >
                    <button
                      type="button"
                      disabled={!upgradeInfo.canUpgradeCrit}
                      onClick={() => upgradeCrit(genInstance.id)}
                      className="press-scale rounded-xl px-2.5 py-2 border text-left disabled:opacity-55 flex flex-col gap-0.5"
                      style={{
                        background: 'var(--card-inner-bg)',
                        borderColor: 'var(--tray-border)',
                      }}
                    >
                      <div
                        className="flex items-center justify-between text-[11px] font-extrabold"
                        style={{
                          color: isDark ? branch.palette.secondary : branch.palette.text,
                        }}
                      >
                        <span className="flex items-center gap-1">
                          <Sparkles className="w-3 h-3" />
                          Крит-спавн
                        </span>
                        <span>{Math.round(getCritChanceForLevel(genInstance.critLevel) * 100)}%</span>
                      </div>
                      <span className="text-[10.5px] font-bold" style={{ color: 'var(--text-secondary)' }}>
                        {upgradeInfo.critCost !== null
                          ? `Улучшить: ${upgradeInfo.critCost.toLocaleString('ru-RU')} мон.`
                          : 'Максимум'}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={!upgradeInfo.canUpgradeMinTier}
                      onClick={() => upgradeMinTier(genInstance.id)}
                      className="press-scale rounded-xl px-2.5 py-2 border text-left disabled:opacity-55 flex flex-col gap-0.5"
                      style={{
                        background: 'var(--card-inner-bg)',
                        borderColor: 'var(--tray-border)',
                      }}
                    >
                      <div
                        className="flex items-center justify-between text-[11px] font-extrabold"
                        style={{
                          color: isDark ? branch.palette.secondary : branch.palette.text,
                        }}
                      >
                        <span className="flex items-center gap-1">
                          <TrendingUp className="w-3 h-3" />
                          Мин. тир
                        </span>
                        <span>{getMinTierForLevel(genInstance.minTierLevel)}</span>
                      </div>
                      <span className="text-[10.5px] font-bold" style={{ color: 'var(--text-secondary)' }}>
                        {upgradeInfo.minTierCost === null
                          ? 'Максимум'
                          : !upgradeInfo.minTierUnlockedByProgress
                            ? `Нужен тир ${upgradeInfo.minTierRequiredHighest}`
                            : `Улучшить: ${upgradeInfo.minTierCost.toLocaleString('ru-RU')} мон.`}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </motion.section>
    </motion.div>
  );
};
