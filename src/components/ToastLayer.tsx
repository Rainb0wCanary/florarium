import React from 'react';
import { useGameStore } from '../store/gameStore';

export const ToastLayer: React.FC = () => {
  const toasts = useGameStore((s) => s.toasts);
  const dismissToast = useGameStore((s) => s.dismissToast);
  const setActiveModal = useGameStore((s) => s.setActiveModal);

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed left-0 right-0 z-50 flex flex-col items-center gap-2 pointer-events-none px-4"
      style={{ top: 'calc(var(--sat) + 122px)' }}
    >
      {toasts.map((t) => {
        const borderColor =
          t.tone === 'gold'
            ? 'rgba(213, 155, 58, 0.55)'
            : t.tone === 'success'
              ? 'rgba(66, 158, 134, 0.5)'
              : t.tone === 'danger'
                ? 'rgba(201, 86, 106, 0.5)'
                : 'var(--surface-border)';
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              if (t.actionModal) setActiveModal(t.actionModal);
              dismissToast(t.id);
            }}
            className="pointer-events-auto glass-strong animate-toast-in rounded-full px-4 py-2 text-[13px] font-bold shadow-lg max-w-[92vw] truncate"
            style={{ borderColor, color: 'var(--text-primary)' }}
          >
            {t.text}
          </button>
        );
      })}
    </div>
  );
};
