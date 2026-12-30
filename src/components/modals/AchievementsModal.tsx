import React, { useMemo, useState } from 'react';
import { Check, Gem, Sparkles, Trophy, X } from 'lucide-react';
import {
  ACHIEVEMENTS,
  ACHIEVEMENT_CATEGORY_LABELS,
} from '../../config/achievements';
import {
  getAchievementCurrentValue,
  isAchievementCompleted,
} from '../../engine/achievements';
import { useGameStore } from '../../store/gameStore';
import { formatCompact, formatScore } from '../../utils/format';
import type { AchievementCategory, AchievementDefinition } from '../../types/game';

const CATEGORIES: AchievementCategory[] = [
  'active_days',
  'day_streak',
  'all_branches_tier',
  'boosters_used',
  'crit_spawns',
  'pocket_merges',
  'lifetime_coins',
  'discoverer',
  'collector',
  'architect',
  'cell_buyer',
  'high_tier',
  'upgrades',
  'pure_play',
  'merge_master',
  'rhythm',
  'stylist',
  'diamond_patron',
  'prestige_master',
];

type AchievementFilter = 'active' | 'all' | 'claimed';

export const AchievementsModal: React.FC = () => {
  const game = useGameStore((s) => s.game);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const claimAchievement = useGameStore((s) => s.claimAchievement);
  const claimAllAchievements = useGameStore((s) => s.claimAllAchievements);
  const [filter, setFilter] = useState<AchievementFilter>('active');
  const compactNumbers = game.compactNumbersEnabled ?? true;

  const { claimableList, claimableTotalDiamonds, claimedCount } = useMemo(() => {
    const claimable: AchievementDefinition[] = [];
    let totalDiamonds = 0;
    let claimed = 0;
    for (const ach of ACHIEVEMENTS) {
      if (game.claimedAchievements[ach.id]) {
        claimed += 1;
      } else if (isAchievementCompleted(game, ach)) {
        claimable.push(ach);
        totalDiamonds += ach.reward.diamonds;
      }
    }
    return {
      claimableList: claimable,
      claimableTotalDiamonds: totalDiamonds,
      claimedCount: claimed,
    };
  }, [game]);

  const renderCard = (ach: AchievementDefinition, currentVal: number) => {
    const completed = isAchievementCompleted(game, ach);
    const claimed = Boolean(game.claimedAchievements[ach.id]);
    const pct = Math.min(100, (currentVal / ach.target) * 100);

    return (
      <div
        key={ach.id}
        className="rounded-[20px] p-3 border flex flex-col gap-2"
        style={{
          background:
            completed && !claimed
              ? 'rgba(241, 190, 98, 0.14)'
              : 'var(--cell-open-bg)',
          borderColor:
            completed && !claimed
              ? 'rgba(213, 155, 58, 0.55)'
              : 'var(--tray-border)',
          opacity: claimed ? 0.72 : 1,
        }}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h4 className="text-[14px] font-extrabold leading-tight">
              {ach.title}
            </h4>
            <p className="text-[11.5px] font-semibold mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              {ach.description}
            </p>
            {ach.reward.label && (
              <p className="text-[11px] font-bold mt-0.5" style={{ color: 'var(--accent-secondary)' }}>
                Бонус: {ach.reward.label}
              </p>
            )}
          </div>

          {claimed ? (
            <span
              className="shrink-0 px-2.5 py-1.5 rounded-full text-[11px] font-extrabold flex items-center gap-1"
              style={{ background: 'rgba(66, 158, 134, 0.14)', color: 'var(--accent-mint)' }}
            >
              <Check className="w-3.5 h-3.5" />
              Получено
            </span>
          ) : completed ? (
            <button
              type="button"
              onClick={() => claimAchievement(ach.id)}
              className="press-scale shrink-0 px-3 py-1.5 rounded-full text-[12px] font-extrabold text-white flex items-center gap-1 shadow-sm"
              style={{ background: 'var(--accent-gold)' }}
            >
              <span>Забрать</span>
              <span>+{ach.reward.diamonds}</span>
              <Gem className="w-3 h-3" />
            </button>
          ) : (
            <span className="shrink-0 text-[12px] font-extrabold flex items-center gap-0.5" style={{ color: 'var(--accent-secondary)' }}>
              +{ach.reward.diamonds}
              <Gem className="w-3.5 h-3.5" />
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div
            className="flex-1 h-2 rounded-full overflow-hidden"
            style={{ background: 'var(--record-track)' }}
          >
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${pct}%`,
                background: completed
                  ? 'var(--accent-gold)'
                  : 'var(--accent-primary)',
              }}
            />
          </div>
          <span className="text-[11px] font-bold tabular-nums shrink-0" style={{ color: 'var(--text-muted)' }}>
            {formatScore(Math.min(currentVal, ach.target), compactNumbers)} / {formatScore(ach.target, compactNumbers)}
          </span>
        </div>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/35 animate-overlay-in"
      onClick={() => setActiveModal(null)}
    >
      <section
        onClick={(e) => e.stopPropagation()}
        className="glass-strong animate-sheet-in w-full max-w-[460px] max-h-[82dvh] rounded-t-[32px] flex flex-col overflow-hidden"
        style={{ paddingBottom: 'calc(var(--sab) + 12px)' }}
      >
        <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b" style={{ borderColor: 'var(--tray-border)' }}>
          <div>
            <h2 className="font-display text-[26px] font-bold leading-none">
              Достижения
            </h2>
            <p className="text-[12px] font-semibold mt-1 flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
              <Trophy className="w-3.5 h-3.5" style={{ color: 'var(--accent-gold)' }} />
              <span>
                {claimedCount} / {ACHIEVEMENTS.length} · Рекорд: {formatScore(game.bestRecordScore, compactNumbers)}
                {game.stats.maxCombo >= 2 ? ` · 🔥 ×${formatCompact(game.stats.maxCombo, compactNumbers)}` : ''}
              </span>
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

        {/* Filter bar */}
        <div className="grid grid-cols-3 gap-1.5 px-4 pt-3 pb-1 shrink-0">
          {(
            [
              ['active', `В процессе (${ACHIEVEMENTS.length - claimedCount})`],
              ['all', `Все (${ACHIEVEMENTS.length})`],
              ['claimed', `Получено (${claimedCount})`],
            ] as const
          ).map(([id, label]) => {
            const active = filter === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setFilter(id)}
                className="press-scale rounded-xl py-1.5 px-2 text-[11.5px] font-extrabold border transition-colors truncate"
                style={{
                  background: active ? 'var(--accent-primary)' : 'var(--cell-open-bg)',
                  borderColor: active ? 'var(--accent-primary)' : 'var(--tray-border)',
                  color: active ? '#fff' : 'var(--text-primary)',
                }}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="sheet-scroll flex-1 p-4 flex flex-col gap-4">
          {/* Ready-to-claim achievements pinned to the very top */}
          {claimableList.length > 0 && (
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between px-1">
                <h3
                  className="text-[13px] font-extrabold flex items-center gap-1.5"
                  style={{ color: 'var(--accent-gold)' }}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Готово к получению ({claimableList.length})</span>
                </h3>
                {claimableList.length >= 2 && (
                  <button
                    type="button"
                    onClick={claimAllAchievements}
                    className="press-scale px-2.5 py-1 rounded-full text-[11px] font-extrabold text-white flex items-center gap-1 shadow-sm"
                    style={{ background: 'var(--accent-gold)' }}
                  >
                    <span>Забрать все</span>
                    <span>+{claimableTotalDiamonds}</span>
                    <Gem className="w-3 h-3" />
                  </button>
                )}
              </div>

              {claimableList.map((ach) =>
                renderCard(ach, getAchievementCurrentValue(game, ach.category)),
              )}
            </div>
          )}

          {/* Remaining achievements grouped by category */}
          {CATEGORIES.map((category) => {
            const currentVal = getAchievementCurrentValue(game, category);
            const list = ACHIEVEMENTS.filter((a) => {
              if (a.category !== category) return false;
              const isClaimed = Boolean(game.claimedAchievements[a.id]);
              const isClaimable = isAchievementCompleted(game, a) && !isClaimed;
              if (isClaimable && filter !== 'claimed') return false;
              if (filter === 'active') return !isClaimed;
              if (filter === 'claimed') return isClaimed;
              return true;
            }).sort((a, b) => {
              const aClaimed = game.claimedAchievements[a.id] ? 1 : 0;
              const bClaimed = game.claimedAchievements[b.id] ? 1 : 0;
              if (aClaimed !== bClaimed) return aClaimed - bClaimed;
              return a.target - b.target;
            });

            if (list.length === 0) return null;

            return (
              <div key={category} className="flex flex-col gap-2">
                <h3 className="text-[13px] font-extrabold px-1" style={{ color: 'var(--text-secondary)' }}>
                  {ACHIEVEMENT_CATEGORY_LABELS[category]}
                </h3>

                {list.map((ach) => renderCard(ach, currentVal))}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
