import React, { memo, useEffect, useState } from 'react';
import {
  Clock,
  Coins,
  Flame,
  Gem,
  Globe,
  Layers,
  Settings,
  Sparkles,
  Star,
  Timer,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { TIMED_BOOSTERS, getEffectiveComboWindowMs } from '../config/balance';
import { useGameStore } from '../store/gameStore';
import type { TimedBoosterId } from '../types/game';
import { formatCompact, formatCountdown, formatScore } from '../utils/format';

function getBoosterAccent(id: TimedBoosterId): string {
  switch (id) {
    case 'coins_2x':
    case 'lucky_coins':
      return 'var(--accent-gold)';
    case 'diamonds_boost':
    case 'combo_freeze':
      return 'var(--accent-secondary)';
    case 'crit_boost':
    case 'double_spawn':
      return 'var(--accent-mint)';
    case 'score_boost':
    case 'tier_surge':
      return 'var(--accent-primary)';
  }
}

function renderBoosterIcon(id: TimedBoosterId, color: string) {
  const cls = 'w-3 h-3 shrink-0';
  switch (id) {
    case 'coins_2x':
      return <Coins className={cls} style={{ color }} />;
    case 'diamonds_boost':
      return <Gem className={cls} style={{ color }} />;
    case 'crit_boost':
      return <Sparkles className={cls} style={{ color }} />;
    case 'score_boost':
      return <Trophy className={cls} style={{ color }} />;
    case 'combo_freeze':
      return <Clock className={cls} style={{ color }} />;
    case 'double_spawn':
      return <Layers className={cls} style={{ color }} />;
    case 'tier_surge':
      return <Zap className={cls} style={{ color }} />;
    case 'lucky_coins':
      return <Star className={cls} style={{ color }} />;
  }
}

export const TopHud: React.FC = memo(() => {
  const coins = useGameStore((s) => s.game.coins);
  const diamonds = useGameStore((s) => s.game.diamonds);
  const currentScore = useGameStore((s) => s.game.currentRecordScore);
  const bestScore = useGameStore((s) => s.game.bestRecordScore);
  const target = useGameStore((s) => s.game.previousRecordTarget);
  const soundEnabled = useGameStore((s) => s.game.soundEnabled);
  const compactNumbers = useGameStore((s) => s.game.compactNumbersEnabled ?? true);
  const comboCount = useGameStore((s) => s.game.comboCount);
  const maxCombo = useGameStore((s) => s.game.stats.maxCombo);
  const lastMergeAt = useGameStore((s) => s.game.lastMergeAt);
  const comboTimeLevel = useGameStore((s) => s.game.diamondUpgrades?.comboTimeLevel ?? 0);
  const activeBoosters = useGameStore((s) => s.game.activeBoosters);
  const toggleSound = useGameStore((s) => s.toggleSound);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const openDiamondShop = useGameStore((s) => s.openDiamondShop);

  const [boosterNow, setBoosterNow] = useState(() => Date.now());
  const comboFreezeActive = (activeBoosters?.combo_freeze ?? 0) > boosterNow;
  const comboWindowMs = getEffectiveComboWindowMs(comboTimeLevel, comboFreezeActive);
  const [comboVisible, setComboVisible] = useState(false);

  const hasAnyActiveBooster = TIMED_BOOSTERS.some(
    (b) => (activeBoosters?.[b.id] ?? 0) > boosterNow,
  );

  // Tick 1/sec ONLY while at least one timed booster is active (0 CPU when idle)
  useEffect(() => {
    const now = Date.now();
    setBoosterNow(now);
    const hasFuture = TIMED_BOOSTERS.some((b) => (activeBoosters?.[b.id] ?? 0) > now);
    if (!hasFuture) return;
    const id = window.setInterval(() => {
      const t = Date.now();
      setBoosterNow(t);
      const stillActive = TIMED_BOOSTERS.some((b) => (activeBoosters?.[b.id] ?? 0) > t);
      if (!stillActive) {
        window.clearInterval(id);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeBoosters]);

  // Single timeout per merge — zero setInterval ticks during combos
  useEffect(() => {
    if (comboCount < 2 || lastMergeAt <= 0) {
      setComboVisible(false);
      return;
    }
    const remaining = comboWindowMs - (Date.now() - lastMergeAt);
    if (remaining <= 0) {
      setComboVisible(false);
      return;
    }
    setComboVisible(true);
    const timer = window.setTimeout(() => {
      setComboVisible(false);
    }, remaining);
    return () => window.clearTimeout(timer);
  }, [comboCount, lastMergeAt, comboWindowMs]);

  const effectiveTarget = Math.max(target, bestScore, 100);
  const scaleX = Math.min(1, Math.max(currentScore > 0 ? 0.04 : 0, currentScore / effectiveTarget));
  const isAtBest = currentScore > 0 && currentScore >= bestScore && bestScore >= target;
  const showCombo = comboCount >= 2 && comboVisible;

  return (
    <header
      className="relative z-20 w-full max-w-[580px] mx-auto px-4 pb-2 shrink-0"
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
              {formatCompact(coins, compactNumbers)}
            </span>
          </div>

          <div
            className="glass-panel press-scale flex items-center gap-1.5 rounded-full px-3 py-1.5"
            aria-label={`Алмазы: ${diamonds}`}
          >
            <Gem className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-secondary)' }} />
            <span className="text-[14px] font-extrabold tabular-nums leading-none">
              {formatCompact(diamonds, compactNumbers)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setActiveModal('global_stats')}
            className="glass-panel press-scale hover-bright w-9 h-9 rounded-full flex items-center justify-center"
            aria-label="Глобальная статистика и рейтинг"
          >
            <Globe className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
          </button>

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

      {/* Row 2: Record progress bar (fixed-height header, GPU scaleX, zero layout shift) */}
      <div className="glass-panel rounded-2xl px-3.5 py-2">
        <div className="flex items-center justify-between gap-2 h-4 whitespace-nowrap">
          <span
            className="font-display text-[14px] font-bold leading-none shrink-0"
            style={{ color: 'var(--text-primary)' }}
          >
            Шкала рекорда
          </span>

          <div
            className={`flex items-center gap-1 font-bold tabular-nums leading-none min-w-0 truncate ${
              !compactNumbers && bestScore >= 1_000_000_000 ? 'text-[10px]' : 'text-[12px]'
            }`}
            style={{ color: 'var(--text-secondary)' }}
          >
            <Trophy className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent-gold)' }} />
            <span className="truncate">Рекорд: {formatScore(bestScore, compactNumbers)}</span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 h-[22px] mt-1 mb-1.5 whitespace-nowrap">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`font-extrabold tabular-nums leading-none truncate ${
                !compactNumbers && currentScore >= 1_000_000_000 ? 'text-[12.5px]' : 'text-[16px]'
              }`}
              style={{ color: isAtBest ? 'var(--accent-gold)' : 'var(--accent-primary)' }}
            >
              {formatScore(currentScore, compactNumbers)}
            </span>

            <div
              aria-hidden={!showCombo}
              className={`relative overflow-hidden rounded-full h-5 px-2 flex items-center gap-0.5 text-[10.5px] font-black text-white shrink-0 transition-opacity duration-200 ${
                showCombo ? 'opacity-100' : 'opacity-0 pointer-events-none'
              }`}
              style={{ background: 'var(--accent-primary)' }}
            >
              <Flame className="w-3 h-3 relative z-10 shrink-0" />
              <span className="relative z-10 tabular-nums leading-none">
                ×{Math.max(2, comboCount)}
              </span>
              {showCombo && (
                <span
                  key={lastMergeAt}
                  className="absolute inset-0 bg-white/30 pointer-events-none animate-combo-drain"
                  style={{ animationDuration: `${comboWindowMs}ms` }}
                />
              )}
            </div>
          </div>

          {maxCombo >= 2 && (
            <div
              className="flex items-center gap-0.5 text-[11.5px] font-bold tabular-nums leading-none shrink-0"
              style={{
                color:
                  showCombo && comboCount >= maxCombo
                    ? 'var(--accent-gold)'
                    : 'var(--text-secondary)',
              }}
              aria-label={`Рекорд огоньков: ×${maxCombo}`}
            >
              <Flame
                className="w-3 h-3 shrink-0"
                style={{
                  color:
                    showCombo && comboCount >= maxCombo
                      ? 'var(--accent-gold)'
                      : 'var(--accent-primary)',
                }}
              />
              <span>Макс: ×{maxCombo}</span>
            </div>
          )}
        </div>

        <div
          className="relative h-2.5 w-full rounded-full overflow-hidden"
          style={{ background: 'var(--record-track)' }}
          role="progressbar"
          aria-valuenow={currentScore}
          aria-valuemin={0}
          aria-valuemax={effectiveTarget}
        >
          <div
            className="relative h-full w-full rounded-full shimmer-bar overflow-hidden"
            style={{
              transform: `scaleX(${scaleX})`,
              transformOrigin: 'left center',
              transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
              background: isAtBest
                ? 'linear-gradient(90deg, #F1BE62 0%, #EC8FB1 100%)'
                : 'linear-gradient(90deg, var(--record-fill-start) 0%, var(--record-fill-end) 100%)',
              boxShadow: isAtBest ? '0 0 12px rgba(241, 190, 98, 0.55)' : 'none',
            }}
          />
        </div>
      </div>

      {/* Row 3: Active timed boosters live countdown strip (single slim row, renders only when active) */}
      {hasAnyActiveBooster && (
        <div className="h-scroll flex items-center gap-1.5 mt-1.5 py-0.5">
          {TIMED_BOOSTERS.map((b) => {
            const remaining = (activeBoosters?.[b.id] ?? 0) - boosterNow;
            if (remaining <= 0) return null;
            const accent = getBoosterAccent(b.id);
            return (
              <button
                key={b.id}
                type="button"
                onClick={openDiamondShop}
                className="glass-panel press-scale shrink-0 flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold tabular-nums leading-none whitespace-nowrap"
                style={{ borderColor: accent }}
                aria-label={`${b.title}: осталось ${formatCountdown(remaining)}`}
              >
                {renderBoosterIcon(b.id, accent)}
                <span style={{ color: 'var(--text-primary)' }}>{b.shortLabel}</span>
                <span className="flex items-center gap-0.5" style={{ color: accent }}>
                  <Timer className="w-2.5 h-2.5 shrink-0" />
                  {formatCountdown(remaining)}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </header>
  );
});

TopHud.displayName = 'TopHud';
