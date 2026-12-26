import React from 'react';
import { motion } from 'framer-motion';
import { Check, Gem, Trophy, X } from 'lucide-react';
import {
  ACHIEVEMENTS,
  ACHIEVEMENT_CATEGORY_LABELS,
} from '../../config/achievements';
import {
  getAchievementCurrentValue,
  isAchievementCompleted,
} from '../../engine/achievements';
import { useGameStore } from '../../store/gameStore';
import type { AchievementCategory } from '../../types/game';

const CATEGORIES: AchievementCategory[] = [
  'discoverer',
  'collector',
  'architect',
  'pure_play',
  'merge_master',
  'rhythm',
];

export const AchievementsModal: React.FC = () => {
  const game = useGameStore((s) => s.game);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const claimAchievement = useGameStore((s) => s.claimAchievement);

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
              Достижения
            </h2>
            <p className="text-[12px] font-semibold mt-1 flex items-center gap-1" style={{ color: 'var(--text-secondary)' }}>
              <Trophy className="w-3.5 h-3.5" style={{ color: 'var(--accent-gold)' }} />
              <span>Абсолютный рекорд: {game.bestRecordScore.toLocaleString('ru-RU')} очк.</span>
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

        <div className="sheet-scroll flex-1 p-4 flex flex-col gap-4">
          {CATEGORIES.map((category) => {
            const list = ACHIEVEMENTS.filter((a) => a.category === category);
            const currentVal = getAchievementCurrentValue(game, category);
            return (
              <div key={category} className="flex flex-col gap-2">
                <h3 className="text-[13px] font-extrabold px-1" style={{ color: 'var(--text-secondary)' }}>
                  {ACHIEVEMENT_CATEGORY_LABELS[category]}
                </h3>

                {list.map((ach) => {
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
                          {Math.min(currentVal, ach.target).toLocaleString('ru-RU')} / {ach.target.toLocaleString('ru-RU')}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </motion.section>
    </motion.div>
  );
};
