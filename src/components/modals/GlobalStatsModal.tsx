import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Crown,
  Flame,
  Globe,
  Pencil,
  RefreshCw,
  Sparkles,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import {
  fetchGlobalLeaderboard,
  updatePlayerDisplayName,
  type GlobalLeaderboardPayload,
  type LeaderboardSort,
} from '../../storage/cloudSync';
import { useGameStore } from '../../store/gameStore';
import { formatCompact, formatScore } from '../../utils/format';

const SORT_TABS: { id: LeaderboardSort; label: string }[] = [
  { id: 'score', label: 'По рекорду' },
  { id: 'merges', label: 'По слияниям' },
  { id: 'combo', label: 'По комбо' },
];

export const GlobalStatsModal: React.FC = () => {
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const profileKey = useGameStore((s) => s.profileKey);
  const cloudConfigured = useGameStore((s) => s.cloudConfigured);
  const compactNumbers = useGameStore((s) => s.game.compactNumbersEnabled ?? true);
  const pushToast = useGameStore((s) => s.pushToast);

  const [sort, setSort] = useState<LeaderboardSort>('score');
  const [data, setData] = useState<GlobalLeaderboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [savingName, setSavingName] = useState(false);

  const loadData = useCallback(
    async (targetSort: LeaderboardSort) => {
      if (!cloudConfigured) {
        setLoading(false);
        setError('Облачная статистика не настроена в этой сборке');
        return;
      }
      setLoading(true);
      setError(null);
      const res = await fetchGlobalLeaderboard(profileKey, targetSort, 20);
      if (res.ok) {
        setData(res.data);
        setNameInput(res.data.self?.displayName ?? '');
      } else {
        setError(res.message ?? 'Не удалось загрузить статистику');
      }
      setLoading(false);
    },
    [cloudConfigured, profileKey],
  );

  useEffect(() => {
    void loadData(sort);
  }, [loadData, sort]);

  const handleSaveName = async () => {
    if (savingName) return;
    setSavingName(true);
    const res = await updatePlayerDisplayName(profileKey, nameInput);
    setSavingName(false);
    if (!res.ok) {
      pushToast(res.message ?? 'Не удалось сохранить имя', 'danger');
      return;
    }
    setEditingName(false);
    pushToast(
      res.data?.displayName
        ? `Имя в рейтинге: ${res.data.displayName}`
        : `Используется анонимный тег ${res.data?.publicTag ?? ''}`,
      'success',
    );
    void loadData(sort);
  };

  const renderMetric = (
    entry: { bestRecordScore: number; totalMerges: number; maxCombo: number },
    activeSort: LeaderboardSort,
  ) => {
    if (activeSort === 'merges') return formatCompact(entry.totalMerges, compactNumbers);
    if (activeSort === 'combo') return `×${formatCompact(entry.maxCombo, compactNumbers)}`;
    return formatScore(entry.bestRecordScore, compactNumbers);
  };

  const renderRankBadge = (rank: number) => {
    if (rank === 1) {
      return (
        <span
          className="w-7 h-7 rounded-full flex items-center justify-center text-[12px] font-black text-white shrink-0 shadow-sm"
          style={{ background: 'linear-gradient(135deg, #F4C25B, #D59028)' }}
        >
          <Crown className="w-3.5 h-3.5" />
        </span>
      );
    }
    if (rank === 2) {
      return (
        <span
          className="w-7 h-7 rounded-full flex items-center justify-center text-[12px] font-black text-white shrink-0"
          style={{ background: 'linear-gradient(135deg, #B8C4D4, #8B99AE)' }}
        >
          2
        </span>
      );
    }
    if (rank === 3) {
      return (
        <span
          className="w-7 h-7 rounded-full flex items-center justify-center text-[12px] font-black text-white shrink-0"
          style={{ background: 'linear-gradient(135deg, #DF9F6C, #B67442)' }}
        >
          3
        </span>
      );
    }
    return (
      <span
        className="w-7 h-7 rounded-full flex items-center justify-center text-[12px] font-extrabold tabular-nums shrink-0"
        style={{
          background: 'var(--card-inner-bg)',
          color: 'var(--text-secondary)',
        }}
      >
        {rank}
      </span>
    );
  };

  const selfExcluded = Boolean(data?.self?.excluded);
  const isHugeFullScore = (val: number) => !compactNumbers && Math.abs(val) >= 1_000_000_000;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/35 animate-overlay-in"
      onClick={() => setActiveModal(null)}
    >
      <section
        onClick={(e) => e.stopPropagation()}
        className="glass-strong animate-sheet-in w-full max-w-[460px] h-[84dvh] rounded-t-[32px] flex flex-col overflow-hidden"
        style={{ paddingBottom: 'calc(var(--sab) + 12px)' }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-5 pt-4 pb-3 border-b"
          style={{ borderColor: 'var(--tray-border)' }}
        >
          <div>
            <h2 className="font-display text-[26px] font-bold leading-none flex items-center gap-2">
              <Globe className="w-5 h-5" style={{ color: 'var(--accent-primary)' }} />
              <span>Мир Флорариума</span>
            </h2>
            <p className="text-[12px] font-semibold mt-1" style={{ color: 'var(--text-secondary)' }}>
              Глобальная статистика и рейтинг садовников
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void loadData(sort)}
              disabled={loading}
              className="w-9 h-9 rounded-full flex items-center justify-center press-scale disabled:opacity-50"
              style={{ background: 'var(--card-inner-bg)', color: 'var(--text-primary)' }}
              aria-label="Обновить статистику"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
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
        </div>

        <div className="sheet-scroll flex-1 p-4 flex flex-col gap-3.5">
          {/* Global summary cards */}
          {data?.globalStats && (
            <div className="grid grid-cols-2 gap-2">
              <div
                className="rounded-2xl p-3 border min-w-0 overflow-hidden"
                style={{ background: 'var(--cell-open-bg)', borderColor: 'var(--tray-border)' }}
              >
                <div
                  className="flex items-center gap-1 text-[11px] font-bold"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <Users className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent-primary)' }} />
                  <span className="truncate">Садовников</span>
                </div>
                <div className="text-[18px] font-extrabold tabular-nums mt-0.5 truncate">
                  {formatCompact(data.globalStats.totalPlayers, compactNumbers)}
                </div>
              </div>

              <div
                className="rounded-2xl p-3 border min-w-0 overflow-hidden"
                style={{ background: 'var(--cell-open-bg)', borderColor: 'var(--tray-border)' }}
              >
                <div
                  className="flex items-center gap-1 text-[11px] font-bold"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <Sparkles className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent-secondary)' }} />
                  <span className="truncate">Слияний в мире</span>
                </div>
                <div
                  className={`${
                    isHugeFullScore(data.globalStats.totalMerges)
                      ? 'text-[12.5px] leading-snug break-all'
                      : 'text-[18px] truncate'
                  } font-extrabold tabular-nums mt-0.5`}
                >
                  {formatCompact(data.globalStats.totalMerges, compactNumbers)}
                </div>
              </div>

              <div
                className="rounded-2xl p-3 border min-w-0 overflow-hidden"
                style={{ background: 'var(--cell-open-bg)', borderColor: 'var(--tray-border)' }}
              >
                <div
                  className="flex items-center gap-1 text-[11px] font-bold"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <Trophy className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent-gold)' }} />
                  <span className="truncate">Рекорд мира</span>
                </div>
                <div
                  className={`${
                    isHugeFullScore(data.globalStats.topRecordScore)
                      ? 'text-[12px] leading-snug break-all'
                      : 'text-[18px] truncate'
                  } font-extrabold tabular-nums mt-0.5`}
                >
                  {formatScore(data.globalStats.topRecordScore, compactNumbers)}
                </div>
              </div>

              <div
                className="rounded-2xl p-3 border min-w-0 overflow-hidden"
                style={{ background: 'var(--cell-open-bg)', borderColor: 'var(--tray-border)' }}
              >
                <div
                  className="flex items-center gap-1 text-[11px] font-bold"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <Flame className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent-primary)' }} />
                  <span className="truncate">Макс. комбо / тир</span>
                </div>
                <div className="text-[16px] font-extrabold tabular-nums mt-0.5 truncate">
                  ×{formatCompact(data.globalStats.topMaxCombo, compactNumbers)} · T{data.globalStats.topMaxTier}
                </div>
              </div>
            </div>
          )}

          {/* Player's own card + custom nickname editor */}
          {!selfExcluded && data?.self ? (
            <div
              className="rounded-2xl p-3 border flex flex-col gap-2"
              style={{
                background: 'var(--accent-primary-soft)',
                borderColor: 'var(--accent-primary)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] font-bold" style={{ color: 'var(--text-secondary)' }}>
                    Ваше место в рейтинге:{' '}
                    <strong style={{ color: 'var(--text-primary)' }}>
                      {data.self.rank ? `#${data.self.rank}` : '—'}
                    </strong>
                  </div>
                  <div className="text-[14px] font-extrabold truncate">
                    {data.self.name}
                  </div>
                </div>
                {!editingName && (
                  <button
                    type="button"
                    onClick={() => {
                      setNameInput(data.self?.displayName ?? '');
                      setEditingName(true);
                    }}
                    className="press-scale shrink-0 px-2.5 py-1.5 rounded-xl text-[11.5px] font-extrabold flex items-center gap-1 border"
                    style={{
                      background: 'var(--card-inner-bg)',
                      borderColor: 'var(--tray-border)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <Pencil className="w-3 h-3" />
                    <span>Имя</span>
                  </button>
                )}
              </div>

              {editingName && (
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    maxLength={20}
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    placeholder={data.self.publicTag}
                    className="flex-1 min-w-0 rounded-xl px-3 py-1.5 text-[16px] font-bold border outline-none"
                    style={{
                      background: 'var(--input-bg)',
                      color: 'var(--input-text)',
                      borderColor: 'var(--tray-border)',
                    }}
                  />
                  <button
                    type="button"
                    disabled={savingName}
                    onClick={() => void handleSaveName()}
                    className="press-scale shrink-0 px-3 py-2 rounded-xl text-[12px] font-extrabold text-white flex items-center gap-1 disabled:opacity-50"
                    style={{ background: 'var(--accent-primary)' }}
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Ок</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingName(false)}
                    className="press-scale shrink-0 px-2.5 py-2 rounded-xl text-[12px] font-bold"
                    style={{ background: 'var(--card-inner-bg)', color: 'var(--text-secondary)' }}
                  >
                    ✕
                  </button>
                </div>
              )}
              <p className="text-[10.5px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                Ключ профиля никогда не показывается — по умолчанию используется анонимный тег.
              </p>
            </div>
          ) : null}

          {/* Sort tabs */}
          <div className="grid grid-cols-3 gap-1.5">
            {SORT_TABS.map((tab) => {
              const active = sort === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSort(tab.id)}
                  className="press-scale rounded-xl py-2 px-2 text-[12px] font-extrabold border transition-colors"
                  style={{
                    background: active ? 'var(--accent-primary)' : 'var(--cell-open-bg)',
                    borderColor: active ? 'var(--accent-primary)' : 'var(--tray-border)',
                    color: active ? '#fff' : 'var(--text-primary)',
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Leaderboard list */}
          {error ? (
            <div
              className="rounded-2xl p-4 text-center text-[13px] font-bold border"
              style={{
                background: 'var(--cell-open-bg)',
                borderColor: 'var(--tray-border)',
                color: 'var(--text-secondary)',
              }}
            >
              {error}
            </div>
          ) : loading && !data ? (
            <div
              className="rounded-2xl p-6 text-center text-[13px] font-bold"
              style={{ color: 'var(--text-muted)' }}
            >
              Загрузка рейтинга...
            </div>
          ) : data && data.leaderboard.length === 0 ? (
            <div
              className="rounded-2xl p-6 text-center text-[13px] font-bold"
              style={{ color: 'var(--text-muted)' }}
            >
              Пока нет игроков в рейтинге
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {data?.leaderboard.map((entry) => (
                <div
                  key={`${entry.rank}-${entry.publicTag}`}
                  className="rounded-2xl px-3 py-2.5 border flex items-center justify-between gap-2.5"
                  style={{
                    background: entry.isSelf
                      ? 'rgba(241, 190, 98, 0.14)'
                      : 'var(--cell-open-bg)',
                    borderColor: entry.isSelf
                      ? 'var(--accent-gold)'
                      : 'var(--tray-border)',
                  }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {renderRankBadge(entry.rank)}
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[13.5px] font-extrabold truncate">
                          {entry.name}
                        </span>
                        {entry.isSelf && (
                          <span
                            className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-full shrink-0"
                            style={{
                              background: 'var(--accent-gold)',
                              color: '#fff',
                            }}
                          >
                            Вы
                          </span>
                        )}
                      </div>
                      <div
                        className="text-[11px] font-semibold tabular-nums"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        Тир {entry.maxTier} · {entry.unlockedBranches} вет. · 🔥 ×{formatCompact(entry.maxCombo, compactNumbers)}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0 max-w-[52%]">
                    <div
                      className={`${
                        !compactNumbers &&
                        ((sort === 'score' && entry.bestRecordScore >= 1_000_000_000) ||
                          (sort === 'merges' && entry.totalMerges >= 1_000_000_000))
                          ? 'text-[11px] leading-tight'
                          : 'text-[14px]'
                      } font-extrabold tabular-nums break-all`}
                      style={{
                        color:
                          entry.rank === 1
                            ? 'var(--accent-gold)'
                            : 'var(--text-primary)',
                      }}
                    >
                      {renderMetric(entry, sort)}
                    </div>
                    <div className="text-[10px] font-bold" style={{ color: 'var(--text-muted)' }}>
                      {sort === 'score' ? 'очков' : sort === 'merges' ? 'слияний' : 'серия'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
