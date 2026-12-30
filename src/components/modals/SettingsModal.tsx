import React, { useState } from 'react';
import {
  Cloud,
  CloudOff,
  Copy,
  Download,
  Hash,
  KeyRound,
  RefreshCw,
  RotateCcw,
  Share,
  Sparkles,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useGameStore } from '../../store/gameStore';
import { formatCompact, formatScore } from '../../utils/format';

export const SettingsModal: React.FC = () => {
  const soundEnabled = useGameStore((s) => s.game.soundEnabled);
  const highlightPairsEnabled = useGameStore((s) => s.game.highlightPairsEnabled ?? true);
  const compactNumbersEnabled = useGameStore((s) => s.game.compactNumbersEnabled ?? true);
  const boardEdgePadding = useGameStore((s) => s.game.boardEdgePadding ?? 24);
  const stats = useGameStore((s) => s.game.stats);
  const bestScore = useGameStore((s) => s.game.bestRecordScore);
  const toggleSound = useGameStore((s) => s.toggleSound);
  const toggleHighlightPairs = useGameStore((s) => s.toggleHighlightPairs);
  const toggleCompactNumbers = useGameStore((s) => s.toggleCompactNumbers);
  const setBoardEdgePadding = useGameStore((s) => s.setBoardEdgePadding);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const getExportCode = useGameStore((s) => s.getExportCode);
  const applyImportCode = useGameStore((s) => s.applyImportCode);
  const cloudConfigured = useGameStore((s) => s.cloudConfigured);
  const profileKey = useGameStore((s) => s.profileKey);
  const syncStatus = useGameStore((s) => s.syncStatus);
  const lastSyncedAt = useGameStore((s) => s.lastSyncedAt);
  const syncError = useGameStore((s) => s.syncError);
  const syncNow = useGameStore((s) => s.syncNow);
  const connectProfileKey = useGameStore((s) => s.connectProfileKey);
  const regenerateProfileKey = useGameStore((s) => s.regenerateProfileKey);
  const resetAllProgress = useGameStore((s) => s.resetAllProgress);
  const pushToast = useGameStore((s) => s.pushToast);

  const [exportCode, setExportCode] = useState('');
  const [importInput, setImportInput] = useState('');
  const [importError, setImportError] = useState('');
  const [profileInput, setProfileInput] = useState('');
  const [profileError, setProfileError] = useState('');
  const [confirmRegenKey, setConfirmRegenKey] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const syncLabel =
    syncStatus === 'synced'
      ? `Сохранено в облаке${lastSyncedAt ? ` (${new Date(lastSyncedAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })})` : ''}`
      : syncStatus === 'syncing'
        ? 'Синхронизация...'
        : syncStatus === 'offline'
          ? 'Офлайн (сохраняется на телефоне)'
          : syncStatus === 'error'
            ? syncError ?? 'Ошибка облака'
            : syncStatus === 'disabled'
              ? 'Локальная БД (localStorage + IndexedDB)'
              : 'Ожидает синхронизации';

  const handleCopyProfileKey = () => {
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(profileKey).then(() => {
        pushToast('Ключ профиля скопирован', 'success');
      }).catch(() => {});
    }
  };

  const handleConnectProfile = async () => {
    setProfileError('');
    const res = await connectProfileKey(profileInput);
    if (!res.ok) {
      setProfileError(res.error ?? 'Не удалось загрузить профиль');
      return;
    }
    setProfileInput('');
    setActiveModal(null);
  };

  const handleRegenerateKey = async () => {
    setProfileError('');
    setConfirmRegenKey(false);
    const res = await regenerateProfileKey();
    if (!res.ok) {
      setProfileError(res.error ?? 'Не удалось синхронизировать новый ключ');
    }
  };

  const handleExport = () => {
    const code = getExportCode();
    setExportCode(code);
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(code).then(() => {
        pushToast('Код сохранения скопирован', 'success');
      }).catch(() => {});
    }
  };

  const handleImport = () => {
    setImportError('');
    const res = applyImportCode(importInput);
    if (!res.ok) {
      setImportError(res.error ?? 'Ошибка импорта');
      return;
    }
    setImportInput('');
    setActiveModal(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/35 animate-overlay-in"
      onClick={() => setActiveModal(null)}
    >
      <section
        onClick={(e) => e.stopPropagation()}
        className="glass-strong animate-sheet-in w-full max-w-[460px] max-h-[84dvh] rounded-t-[32px] flex flex-col overflow-hidden"
        style={{ paddingBottom: 'calc(var(--sab) + 12px)' }}
      >
        <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b" style={{ borderColor: 'var(--tray-border)' }}>
          <h2 className="font-display text-[26px] font-bold leading-none">
            Настройки
          </h2>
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

        <div className="sheet-scroll flex-1 p-4 flex flex-col gap-3.5">
          {/* Sound */}
          <button
            type="button"
            onClick={toggleSound}
            className="press-scale rounded-[20px] p-3.5 border flex items-center justify-between"
            style={{ background: 'var(--cell-open-bg)', borderColor: 'var(--tray-border)' }}
          >
            <div className="flex items-center gap-2.5">
              {soundEnabled ? (
                <Volume2 className="w-5 h-5" style={{ color: 'var(--accent-primary)' }} />
              ) : (
                <VolumeX className="w-5 h-5" style={{ color: 'var(--text-muted)' }} />
              )}
              <span className="text-[14px] font-extrabold">
                Звук калимбы и эффекты
              </span>
            </div>
            <span
              className="text-[12px] font-extrabold px-2.5 py-1 rounded-full"
              style={{
                background: soundEnabled ? 'var(--accent-primary-soft)' : 'var(--cell-locked-bg)',
                color: soundEnabled ? 'var(--accent-primary)' : 'var(--text-muted)',
              }}
            >
              {soundEnabled ? 'Вкл' : 'Выкл'}
            </span>
          </button>

          {/* Pair highlight toggle */}
          <button
            type="button"
            onClick={toggleHighlightPairs}
            className="press-scale rounded-[20px] p-3.5 border flex items-center justify-between"
            style={{ background: 'var(--cell-open-bg)', borderColor: 'var(--tray-border)' }}
          >
            <div className="flex items-center gap-2.5">
              <Sparkles
                className="w-5 h-5"
                style={{
                  color: highlightPairsEnabled
                    ? 'var(--accent-gold)'
                    : 'var(--text-muted)',
                }}
              />
              <span className="text-[14px] font-extrabold">
                Подсветка подходящих пар
              </span>
            </div>
            <span
              className="text-[12px] font-extrabold px-2.5 py-1 rounded-full"
              style={{
                background: highlightPairsEnabled
                  ? 'var(--accent-primary-soft)'
                  : 'var(--cell-locked-bg)',
                color: highlightPairsEnabled
                  ? 'var(--accent-primary)'
                  : 'var(--text-muted)',
              }}
            >
              {highlightPairsEnabled ? 'Вкл' : 'Выкл'}
            </span>
          </button>

          {/* Compact numbers toggle */}
          <button
            type="button"
            onClick={toggleCompactNumbers}
            className="press-scale rounded-[20px] p-3.5 border flex items-center justify-between gap-2"
            style={{ background: 'var(--cell-open-bg)', borderColor: 'var(--tray-border)' }}
          >
            <div className="flex items-center gap-2.5 min-w-0 text-left">
              <Hash
                className="w-5 h-5 shrink-0"
                style={{
                  color: compactNumbersEnabled
                    ? 'var(--accent-secondary)'
                    : 'var(--text-muted)',
                }}
              />
              <div className="min-w-0">
                <div className="text-[14px] font-extrabold leading-tight">
                  Сокращать числа
                </div>
                <div className="text-[11px] font-semibold mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                  {compactNumbersEnabled ? 'Кратко (32.5M, 24K)' : 'Полностью (32 500 000)'}
                </div>
              </div>
            </div>
            <span
              className="text-[12px] font-extrabold px-2.5 py-1 rounded-full shrink-0"
              style={{
                background: compactNumbersEnabled
                  ? 'var(--accent-primary-soft)'
                  : 'var(--cell-locked-bg)',
                color: compactNumbersEnabled
                  ? 'var(--accent-primary)'
                  : 'var(--text-muted)',
              }}
            >
              {compactNumbersEnabled ? 'Кратко' : 'Полные'}
            </span>
          </button>

          {/* Board edge safe padding slider */}
          <div
            className="rounded-[20px] p-3.5 border flex flex-col gap-2"
            style={{ background: 'var(--cell-open-bg)', borderColor: 'var(--tray-border)' }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13.5px] font-extrabold">
                Отступ поля от краёв экрана
              </span>
              <span
                className="text-[12px] font-extrabold tabular-nums px-2 py-0.5 rounded-full"
                style={{
                  background: 'var(--accent-primary-soft)',
                  color: 'var(--accent-primary)',
                }}
              >
                {boardEdgePadding} px
              </span>
            </div>
            <input
              type="range"
              min={8}
              max={48}
              step={2}
              value={boardEdgePadding}
              onChange={(e) => setBoardEdgePadding(Number(e.target.value))}
              className="w-full accent-[var(--accent-primary)] cursor-pointer"
              style={{ touchAction: 'pan-x' }}
              aria-label="Отступ поля от краёв экрана"
            />
            <p className="text-[11px] font-semibold leading-snug" style={{ color: 'var(--text-muted)' }}>
              Помогает не цеплять системный жест «Назад» по краям телефона.
            </p>
          </div>

          {/* Compact stats */}
          <div
            className="rounded-[20px] p-3.5 border grid grid-cols-2 gap-3"
            style={{ background: 'var(--cell-open-bg)', borderColor: 'var(--tray-border)' }}
          >
            <div className="min-w-0 overflow-hidden">
              <div className="text-[11px] font-bold" style={{ color: 'var(--text-muted)' }}>
                Абсолютный рекорд
              </div>
              <div
                className={`${
                  !compactNumbersEnabled && bestScore >= 1_000_000_000
                    ? 'text-[12px] leading-snug break-all'
                    : 'text-[16px] truncate'
                } font-extrabold tabular-nums`}
              >
                {formatScore(bestScore, compactNumbersEnabled)}
              </div>
            </div>
            <div className="min-w-0 overflow-hidden">
              <div className="text-[11px] font-bold" style={{ color: 'var(--text-muted)' }}>
                Всего слияний
              </div>
              <div className="text-[16px] font-extrabold tabular-nums truncate">
                {formatCompact(stats.totalMerges, compactNumbersEnabled)}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-bold" style={{ color: 'var(--text-muted)' }}>
                Лучшая серия
              </div>
              <div className="text-[16px] font-extrabold tabular-nums">
                x{Math.max(1, stats.maxCombo)}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-bold" style={{ color: 'var(--text-muted)' }}>
                Удалений
              </div>
              <div className="text-[16px] font-extrabold tabular-nums">
                {stats.totalDeletions}
              </div>
            </div>
          </div>

          {/* iPhone PWA install guide */}
          <div
            className="rounded-[20px] p-3.5 border"
            style={{ background: 'var(--cell-open-bg)', borderColor: 'var(--tray-border)' }}
          >
            <div className="flex items-center gap-2 mb-1.5">
              <Share className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
              <h3 className="text-[13.5px] font-extrabold">
                Как установить на iPhone
              </h3>
            </div>
            <p className="text-[12px] font-semibold leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Откройте игру в Safari, нажмите «Поделиться» и выберите «На экран „Домой“». Игра откроется на весь экран и будет работать полностью офлайн без рекламы и App Store.
            </p>
          </div>

          {/* Cloud save (Supabase + IndexedDB backup) */}
          <div
            className="rounded-[20px] p-3.5 border flex flex-col gap-2.5"
            style={{ background: 'var(--cell-open-bg)', borderColor: 'var(--tray-border)' }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                {cloudConfigured && syncStatus !== 'offline' ? (
                  <Cloud className="w-4.5 h-4.5 shrink-0" style={{ color: 'var(--accent-mint)' }} />
                ) : (
                  <CloudOff className="w-4.5 h-4.5 shrink-0" style={{ color: 'var(--text-muted)' }} />
                )}
                <h3 className="text-[13.5px] font-extrabold truncate">
                  Облачное сохранение
                </h3>
              </div>

              {cloudConfigured && (
                <button
                  type="button"
                  onClick={() => void syncNow()}
                  disabled={syncStatus === 'syncing'}
                  className="press-scale shrink-0 rounded-full px-2.5 py-1 text-[11px] font-extrabold border flex items-center gap-1 disabled:opacity-50"
                  style={{
                    background: 'var(--card-inner-bg)',
                    borderColor: 'var(--tray-border)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <RefreshCw className={`w-3 h-3 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
                  <span>Обновить</span>
                </button>
              )}
            </div>

            <p className="text-[11.5px] font-semibold leading-snug" style={{ color: syncStatus === 'error' ? 'var(--accent-danger)' : 'var(--text-secondary)' }}>
              {syncLabel}
            </p>

            <div
              className="rounded-xl px-3 py-2 border flex flex-col gap-2"
              style={{
                background: 'var(--cell-locked-bg)',
                borderColor: 'var(--tray-border)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[10px] font-bold" style={{ color: 'var(--text-muted)' }}>
                    Ваш ключ профиля
                  </div>
                  <div className="selectable-code text-[14px] font-extrabold tracking-wide font-mono truncate">
                    {profileKey}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setConfirmRegenKey((v) => !v)}
                    disabled={syncStatus === 'syncing'}
                    className="press-scale p-2 rounded-lg border disabled:opacity-45"
                    style={{
                      background: 'var(--cell-open-bg)',
                      borderColor: confirmRegenKey ? 'var(--accent-primary)' : 'var(--tray-border)',
                      color: confirmRegenKey ? 'var(--accent-primary)' : 'var(--text-primary)',
                    }}
                    aria-label="Сменить ключ профиля"
                    title="Сменить ключ профиля"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyProfileKey}
                    className="press-scale p-2 rounded-lg border"
                    style={{
                      background: 'var(--cell-open-bg)',
                      borderColor: 'var(--tray-border)',
                      color: 'var(--text-primary)',
                    }}
                    aria-label="Скопировать ключ профиля"
                    title="Скопировать ключ профиля"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {confirmRegenKey && (
                <div className="flex items-center justify-between gap-2 pt-1.5 border-t" style={{ borderColor: 'var(--tray-border)' }}>
                  <span className="text-[11px] font-bold leading-tight" style={{ color: 'var(--text-secondary)' }}>
                    Создать новый ключ? Прогресс сохранится.
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setConfirmRegenKey(false)}
                      className="press-scale rounded-lg px-2 py-1 text-[11px] font-extrabold border"
                      style={{
                        background: 'var(--cell-open-bg)',
                        borderColor: 'var(--tray-border)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      Нет
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleRegenerateKey()}
                      disabled={syncStatus === 'syncing'}
                      className="press-scale rounded-lg px-2.5 py-1 text-[11px] font-extrabold text-white disabled:opacity-45"
                      style={{ background: 'var(--accent-primary)' }}
                    >
                      Сменить
                    </button>
                  </div>
                </div>
              )}
            </div>

            {cloudConfigured ? (
              <div className="flex flex-col gap-1.5 pt-0.5">
                <input
                  type="text"
                  value={profileInput}
                  onChange={(e) => setProfileInput(e.target.value)}
                  placeholder="FLORA-XXXX-XXXX"
                  autoCapitalize="characters"
                  autoCorrect="off"
                  className="w-full rounded-xl px-3 py-2 border text-[16px] font-mono focus:outline-none"
                  style={{
                    background: 'var(--input-bg)',
                    borderColor: 'var(--tray-border)',
                    color: 'var(--input-text)',
                  }}
                />
                {profileError && (
                  <p className="text-[11.5px] font-bold" style={{ color: 'var(--accent-danger)' }}>
                    {profileError}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => void handleConnectProfile()}
                  disabled={!profileInput.trim() || syncStatus === 'syncing'}
                  className="press-scale rounded-xl py-2.5 px-3 text-[13px] font-extrabold text-white disabled:opacity-45"
                  style={{ background: 'var(--accent-mint)' }}
                >
                  Загрузить по ключу профиля
                </button>
              </div>
            ) : (
              <p className="text-[11px] font-semibold leading-snug" style={{ color: 'var(--text-muted)' }}>
                Резервная копия уже пишется в память браузера и IndexedDB. Чтобы включить синхронизацию между телефонами, добавьте ключи Supabase (инструкция в DEPLOY.md).
              </p>
            )}
          </div>

          {/* Export / Import */}
          <div
            className="rounded-[20px] p-3.5 border flex flex-col gap-2.5"
            style={{ background: 'var(--cell-open-bg)', borderColor: 'var(--tray-border)' }}
          >
            <h3 className="text-[13.5px] font-extrabold">
              Перенос сохранения
            </h3>

            <button
              type="button"
              onClick={handleExport}
              className="press-scale rounded-xl py-2.5 px-3 text-[13px] font-extrabold text-white flex items-center justify-center gap-1.5"
              style={{ background: 'var(--accent-primary)' }}
            >
              <Download className="w-4 h-4" />
              <span>Создать и скопировать код</span>
            </button>

            {exportCode && (
              <div className="relative">
                <textarea
                  readOnly
                  value={exportCode}
                  rows={2}
                  className="selectable-code w-full rounded-xl p-2.5 pr-9 border text-[16px] font-mono leading-snug resize-none"
                  style={{
                    background: 'var(--cell-locked-bg)',
                    borderColor: 'var(--tray-border)',
                    color: 'var(--text-primary)',
                  }}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (navigator.clipboard) {
                      void navigator.clipboard.writeText(exportCode);
                      pushToast('Скопировано', 'success');
                    }
                  }}
                  className="absolute top-2 right-2 p-1 rounded-lg border"
                  style={{
                    background: 'var(--cell-open-bg)',
                    borderColor: 'var(--tray-border)',
                    color: 'var(--text-primary)',
                  }}
                  aria-label="Скопировать код"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="flex flex-col gap-1.5 pt-1">
              <textarea
                value={importInput}
                onChange={(e) => setImportInput(e.target.value)}
                placeholder="Вставьте код сохранения FLORA1:..."
                rows={2}
                autoCapitalize="none"
                autoCorrect="off"
                className="w-full rounded-xl p-2.5 border text-[16px] resize-none focus:outline-none"
                style={{
                  background: 'var(--input-bg)',
                  borderColor: 'var(--tray-border)',
                  color: 'var(--input-text)',
                }}
              />
              {importError && (
                <p className="text-[11.5px] font-bold" style={{ color: 'var(--accent-danger)' }}>
                  {importError}
                </p>
              )}
              <button
                type="button"
                onClick={handleImport}
                disabled={!importInput.trim()}
                className="press-scale rounded-xl py-2.5 px-3 text-[13px] font-extrabold text-white flex items-center justify-center gap-1.5 disabled:opacity-45"
                style={{ background: 'var(--accent-secondary)' }}
              >
                <Upload className="w-4 h-4" />
                <span>Восстановить из кода</span>
              </button>
            </div>
          </div>

          {/* Full reset */}
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="press-scale rounded-2xl py-3 px-4 border text-[13px] font-bold flex items-center justify-center gap-1.5"
              style={{
                borderColor: 'rgba(201, 86, 106, 0.35)',
                color: 'var(--accent-danger)',
                background: 'rgba(201, 86, 106, 0.06)',
              }}
            >
              <RotateCcw className="w-4 h-4" />
              <span>Начать игру заново</span>
            </button>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="press-scale rounded-2xl py-3 text-[13px] font-bold border"
                style={{
                  background: 'var(--cell-open-bg)',
                  borderColor: 'var(--tray-border)',
                }}
              >
                Отмена
              </button>
              <button
                type="button"
                onClick={resetAllProgress}
                className="press-scale rounded-2xl py-3 text-[13px] font-extrabold text-white"
                style={{ background: 'var(--accent-danger)' }}
              >
                Сбросить всё
              </button>
            </div>
          )}

          <p
            className="text-center text-[11px] font-semibold pt-1 pb-0.5 tabular-nums select-none"
            style={{ color: 'var(--text-muted)' }}
          >
            Флорариум v{__APP_VERSION__} ({__BUILD_HASH__})
          </p>
        </div>
      </section>
    </div>
  );
};
