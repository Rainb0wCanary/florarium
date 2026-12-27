import React, { memo } from 'react';
import { Award, BookOpen, Palette, Sparkles } from 'lucide-react';
import { getClaimableAchievementCount } from '../engine/achievements';
import {
  getGeneratorUnlockStatus,
  getNextAvailableBranchIndex,
} from '../engine/generator';
import { useGameStore, type ModalType } from '../store/gameStore';

interface NavItem {
  id: Exclude<ModalType, null>;
  label: string;
  icon: React.FC<{ className?: string }>;
  badge?: number | boolean;
}

export const BottomNav: React.FC = memo(() => {
  // Primitive selectors prevent BottomNav from re-rendering on every board move
  const claimable = useGameStore((s) => getClaimableAchievementCount(s.game));
  const canBuyNextGen = useGameStore((s) => {
    const nextBranchIdx = getNextAvailableBranchIndex(s.game);
    return getGeneratorUnlockStatus(s.game, nextBranchIdx).canBuy;
  });
  const activeModal = useGameStore((s) => s.activeModal);
  const setActiveModal = useGameStore((s) => s.setActiveModal);

  const items: NavItem[] = [
    {
      id: 'shop',
      label: 'Генераторы',
      icon: Sparkles,
      badge: canBuyNextGen,
    },
    {
      id: 'collection',
      label: 'Коллекция',
      icon: BookOpen,
    },
    {
      id: 'achievements',
      label: 'Награды',
      icon: Award,
      badge: claimable > 0 ? claimable : undefined,
    },
    {
      id: 'themes',
      label: 'Темы',
      icon: Palette,
    },
  ];

  return (
    <nav
      className="relative z-20 w-full max-w-[580px] mx-auto shrink-0 px-4 pt-1.5"
      style={{
        paddingBottom: 'calc(var(--sab) + 10px)',
        paddingLeft: 'calc(var(--sal) + 16px)',
        paddingRight: 'calc(var(--sar) + 16px)',
      }}
      aria-label="Основная навигация"
    >
      <div className="glass-strong rounded-[26px] px-2 py-1.5 grid grid-cols-4 gap-1">
        {items.map((item) => {
          const Icon = item.icon;
          const active = activeModal === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveModal(active ? null : item.id)}
              className="relative press-scale flex flex-col items-center justify-center gap-0.5 py-2 rounded-[20px] transition-colors"
              style={{
                background: active ? 'var(--accent-primary-soft)' : 'transparent',
                color: active ? 'var(--accent-primary)' : 'var(--text-secondary)',
              }}
            >
              <div className="relative">
                <Icon className="w-[21px] h-[21px]" />
                {item.badge === true && (
                  <span
                    className="absolute -top-0.5 -right-1 w-2.5 h-2.5 rounded-full border-2 border-white"
                    style={{ background: 'var(--accent-primary)' }}
                  />
                )}
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span
                    className="absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] px-1 rounded-full text-[10px] font-extrabold text-white flex items-center justify-center leading-none"
                    style={{ background: 'var(--accent-primary)' }}
                  >
                    {item.badge}
                  </span>
                )}
              </div>
              <span className="text-[11px] font-bold leading-none">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
});

BottomNav.displayName = 'BottomNav';
