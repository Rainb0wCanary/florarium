import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Coins, Flame, Gem, Settings, Trophy, Volume2, VolumeX } from 'lucide-react';
import { COMBO_WINDOW_MS } from '../config/balance';
import { useGameStore } from '../store/gameStore';

function formatCompact(num: number): string {
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1).replace('.0', '')}М`;
  if (num >= 10_000) return `${(num / 1_000).toFixed(1).replace('.0', '')}К`;
  return num.toLocaleString('ru-RU');
}

export const TopHud: React.FC = () => {
  const coins = useGameStore((s) => s.game.coins);
  const diamonds = useGameStore((s) => s.game.diamonds);
  const currentScore = useGameStore((s) => s.game.currentRecordScore);
  const bestScore = useGameStore((s) => s.game.bestRecordScore);
  const target = useGameStore((s) => s.game.previousRecordTarget);
  const soundEnabled = useGameStore((s) => s.game.soundEnabled);
  const comboCount = useGameStore((s) => s.game.comboCount);
  const lastMergeAt = useGameStore((s) => s.game.lastMergeAt);
  const toggleSound = useGameStore((s) => s.toggleSound);
  const setActiveModal = useGameStore((s) => s.setActiveModal);

  const [comboRatio, setComboRatio] = useState(0);

  useEffect(() => {
    if (comboCount < 2 || lastMergeAt <= 0) {
      setComboRatio(0);
      return;
    }

    const update = () => {
      const remaining = COMBO_WINDOW_MS - (Date.now() - lastMergeAt);
      if (remaining <= 0) {
        setComboRatio(0);
        return false;
      }
      setComboRatio(Math.min(1, remaining / COMBO_WINDOW_MS));
      return true;
    };

    if (!update()) return;
    const timer = window.setInterval(() => {
      if (!update()) {
        window.clearInterval(timer);
      }
    }, 60);
    return () => window.clearInterval(timer);
  }, [comboCount, lastMergeAt]);

  const effectiveTarget = Math.max(target, bestScore, 100);
  const progress = Math.min(100, (currentScore / effectiveTarget) * 100);
  const isAtBest = currentScore > 0 && currentScore >= bestScore && bestScore >= target;
  const showCombo = comboCount >= 2 && comboRatio > 0;

  return (
    <header
      className="relative z-20 px-4 pb-2 shrink-0"
      style={{
        paddingTop: 'calc(var(--sat) + 10px)',
        paddingLeft: 'calc(var(--sal) + 16px)',
        paddingRight: 'calc(var(--sar) + 16px)',
      }}
    >
      {/* Row 1: Brand / Currencies / Utility buttons */}
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <div
            className="glass-panel press-scale flex items-center gap-1.5 rounded-full px-3 py-1.5"
            aria-label={`Монеты: ${coins}`}
          >
            <Coins className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-gold)' }} />
            <span className="text-[14px] font-extrabold tabular-nums leading-none">
              {formatCompact(coins)}
            </span>
          </div>

          <div
            className="glass-panel press-scale flex items-center gap-1.5 rounded-full px-3 py-1.5"
            aria-label={`Алмазы: ${diamonds}`}
          >
            <Gem className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-secondary)' }} />
            <span className="text-[14px] font-extrabold tabular-nums leading-none">
              {formatCompact(diamonds)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleSound}
            className="glass-panel press-scale hover-bright w-9 h-9 rounded-full flex items-center justify-center"
            aria-label={soundEnabled ? 'Выключить звук' : 'Включить звук'}
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4" style={{ color: 'var(--text-primary)' }} />
            ) : (
              <VolumeX className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveModal('settings')}
            className="glass-panel press-scale hover-bright w-9 h-9 rounded-full flex items-center justify-center"
            aria-label="Настройки"
          >
            <Settings className="w-4 h-4" style={{ color: 'var(--text-primary)' }} />
          </button>
        </div>
      </div>

      {/* Row 2: Record progress bar */}
      <div className="glass-panel rounded-2xl px-3.5 py-2.5">
        <div className="flex items-baseline justify-between gap-2 mb-1.5">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex items-baseline gap-1.5">
              <span className="font-display text-[17px] font-bold leading-none" style={{ color: 'var(--text-primary)' }}>
                Шкала рекорда
              </span>
              <span
                className="text-[15px] font-extrabold tabular-nums leading-none"
                style={{ color: isAtBest ? 'var(--accent-gold)' : 'var(--accent-primary)' }}
              >
                {currentScore.toLocaleString('ru-RU')}
              </span>
            </div>

            {showCombo && (
              <div
                className="relative overflow-hidden rounded-full px-2 py-0.5 flex items-center gap-0.5 text-[10.5px] font-black text-white shrink-0"
                style={{ background: 'var(--accent-primary)' }}
              >
                <Flame className="w-3 h-3 relative z-10" />
                <span className="relative z-10 tabular-nums">×{comboCount}</span>
                <span
                  className="absolute inset-y-0 left-0 bg-white/30 pointer-events-none"
                  style={{ width: `${comboRatio * 100}%` }}
                />
              </div>
            )}
          </div>

          <div className="flex items-center gap-1 text-[12px] font-bold tabular-nums" style={{ color: 'var(--text-secondary)' }}>
            <Trophy className="w-3.5 h-3.5" style={{ color: 'var(--accent-gold)' }} />
            <span>Рекорд: {bestScore.toLocaleString('ru-RU')}</span>
          </div>
        </div>

        <div
          className="relative h-2.5 w-full rounded-full overflow-hidden"
          style={{ background: 'var(--record-track)' }}
          role="progressbar"
          aria-valuenow={currentScore}
          aria-valuemin={0}
          aria-valuemax={effectiveTarget}
        >
          <motion.div
            className="relative h-full rounded-full shimmer-bar overflow-hidden"
            initial={false}
            animate={{ width: `${Math.max(currentScore > 0 ? 4 : 0, progress)}%` }}
            transition={{ type: 'spring', stiffness: 260, damping: 28 }}
            style={{
              background: isAtBest
                ? 'linear-gradient(90deg, #F1BE62 0%, #EC8FB1 100%)'
                : 'linear-gradient(90deg, var(--record-fill-start) 0%, var(--record-fill-end) 100%)',
              boxShadow: isAtBest ? '0 0 12px rgba(241, 190, 98, 0.6)' : 'none',
            }}
          />
        </div>
      </div>
    </header>
  );
};
