import React from 'react';
import { motion } from 'framer-motion';
import { Check, Gem, X } from 'lucide-react';
import {
  FRAME_STYLES,
  SPARKLE_STYLES,
  THEMES,
} from '../../config/themes';
import { useGameStore } from '../../store/gameStore';

export const ThemesModal: React.FC = () => {
  const game = useGameStore((s) => s.game);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const chooseTheme = useGameStore((s) => s.chooseTheme);
  const chooseFrame = useGameStore((s) => s.chooseFrame);
  const chooseSparkle = useGameStore((s) => s.chooseSparkle);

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
              Темы и декор
            </h2>
            <p className="text-[12px] font-semibold mt-1" style={{ color: 'var(--text-secondary)' }}>
              Меняйте палитру, рамки ячеек и искры слияния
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

        <div className="sheet-scroll flex-1 p-4 flex flex-col gap-5">
          {/* Themes */}
          <div>
            <h3 className="text-[13px] font-extrabold mb-2 px-1" style={{ color: 'var(--text-secondary)' }}>
              Фоновые темы
            </h3>
            <div className="grid grid-cols-1 gap-2.5">
              {THEMES.map((theme) => {
                const owned = game.cosmetics.unlockedThemes.includes(theme.id);
                const active = game.cosmetics.activeThemeId === theme.id;
                const canAfford = game.diamonds >= theme.diamondCost;

                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => chooseTheme(theme.id)}
                    disabled={!owned && !canAfford}
                    className="press-scale w-full rounded-[22px] p-3 border flex items-center gap-3 text-left disabled:opacity-55"
                    style={{
                      background: 'var(--cell-open-bg)',
                      borderColor: active ? 'var(--accent-primary)' : 'var(--tray-border)',
                      boxShadow: active ? '0 0 0 2px var(--accent-primary-soft)' : undefined,
                    }}
                  >
                    <div className="flex -space-x-2 shrink-0">
                      {theme.previewSwatches.map((color, i) => (
                        <span
                          key={i}
                          className="w-8 h-8 rounded-full border-2 border-white shadow-sm"
                          style={{ background: color }}
                        />
                      ))}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="text-[14px] font-extrabold">{theme.name}</div>
                      <div className="text-[11.5px] font-semibold leading-snug" style={{ color: 'var(--text-secondary)' }}>
                        {theme.description}
                      </div>
                    </div>

                    {active ? (
                      <span
                        className="w-7 h-7 rounded-full flex items-center justify-center text-white shrink-0"
                        style={{ background: 'var(--accent-primary)' }}
                      >
                        <Check className="w-4 h-4" />
                      </span>
                    ) : owned ? (
                      <span className="text-[12px] font-bold shrink-0" style={{ color: 'var(--accent-primary)' }}>
                        Выбрать
                      </span>
                    ) : (
                      <span
                        className="shrink-0 px-2.5 py-1 rounded-full text-[12px] font-extrabold text-white flex items-center gap-1"
                        style={{ background: 'var(--accent-secondary)' }}
                      >
                        {theme.diamondCost}
                        <Gem className="w-3 h-3" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Frame styles */}
          <div>
            <h3 className="text-[13px] font-extrabold mb-2 px-1" style={{ color: 'var(--text-secondary)' }}>
              Рамки ячеек
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {FRAME_STYLES.map((frame) => {
                const owned = game.cosmetics.unlockedFrames.includes(frame.id);
                const active = game.cosmetics.activeFrameId === frame.id;
                const canAfford = game.diamonds >= frame.diamondCost;

                return (
                  <button
                    key={frame.id}
                    type="button"
                    onClick={() => chooseFrame(frame.id)}
                    disabled={!owned && !canAfford}
                    className="press-scale rounded-[18px] p-2.5 border flex flex-col items-center gap-2 text-center disabled:opacity-55"
                    style={{
                      background: 'var(--cell-open-bg)',
                      borderColor: active ? 'var(--accent-primary)' : 'var(--tray-border)',
                    }}
                  >
                    <div
                      className={`w-10 h-10 bg-white/80 cell-frame-${frame.id}`}
                    />
                    <span className="text-[11.5px] font-extrabold leading-tight">
                      {frame.name}
                    </span>
                    {active ? (
                      <span className="text-[10px] font-extrabold" style={{ color: 'var(--accent-primary)' }}>
                        Активна
                      </span>
                    ) : owned ? (
                      <span className="text-[10px] font-bold" style={{ color: 'var(--text-muted)' }}>
                        Надеть
                      </span>
                    ) : (
                      <span className="text-[10.5px] font-extrabold flex items-center gap-0.5" style={{ color: 'var(--accent-secondary)' }}>
                        {frame.diamondCost}
                        <Gem className="w-3 h-3" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sparkle styles */}
          <div>
            <h3 className="text-[13px] font-extrabold mb-2 px-1" style={{ color: 'var(--text-secondary)' }}>
              Эффекты искр
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {SPARKLE_STYLES.map((sp) => {
                const owned = game.cosmetics.unlockedSparkles.includes(sp.id);
                const active = game.cosmetics.activeSparkleId === sp.id;
                const canAfford = game.diamonds >= sp.diamondCost;

                return (
                  <button
                    key={sp.id}
                    type="button"
                    onClick={() => chooseSparkle(sp.id)}
                    disabled={!owned && !canAfford}
                    className="press-scale rounded-[18px] p-2.5 border flex flex-col items-center gap-2 text-center disabled:opacity-55"
                    style={{
                      background: 'var(--cell-open-bg)',
                      borderColor: active ? 'var(--accent-primary)' : 'var(--tray-border)',
                    }}
                  >
                    <div className="flex items-center justify-center gap-1 h-8">
                      {sp.colors.slice(0, 3).map((c, i) => (
                        <span
                          key={i}
                          className="w-3.5 h-3.5 rounded-full border border-white shadow-sm"
                          style={{ background: c }}
                        />
                      ))}
                    </div>
                    <span className="text-[11.5px] font-extrabold leading-tight">
                      {sp.name}
                    </span>
                    {active ? (
                      <span className="text-[10px] font-extrabold" style={{ color: 'var(--accent-primary)' }}>
                        Активны
                      </span>
                    ) : owned ? (
                      <span className="text-[10px] font-bold" style={{ color: 'var(--text-muted)' }}>
                        Выбрать
                      </span>
                    ) : (
                      <span className="text-[10.5px] font-extrabold flex items-center gap-0.5" style={{ color: 'var(--accent-secondary)' }}>
                        {sp.diamondCost}
                        <Gem className="w-3 h-3" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </motion.section>
    </motion.div>
  );
};
