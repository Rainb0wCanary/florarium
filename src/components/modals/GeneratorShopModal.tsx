import React, { useEffect, useState } from 'react';
import {
  Archive,
  ArrowUpRight,
  Clock,
  Coins,
  Flame,
  Gem,
  Layers,
  Lock,
  Sparkles,
  Star,
  Timer,
  TrendingUp,
  Trophy,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import { GeneratorArtwork } from '../../assets/svg/GeneratorArtwork';
import {
  BONUS_CELLS_PER_GENERATOR,
  COMBO_TIME_UPGRADE_STEP_MS,
  DIAMOND_COIN_BOOST_COSTS,
  DIAMOND_COIN_BOOST_STEP,
  DIAMOND_COIN_CHEST_COST,
  DIAMOND_COMBO_TIME_COSTS,
  DIAMOND_CRIT_BOOST_COSTS,
  DIAMOND_CRIT_BOOST_STEP,
  DIAMOND_EXCHANGE_AMOUNT,
  DIAMOND_TO_COINS_COST,
  GENERATOR_PURCHASE_BONUS_DIAMONDS,
  TIMED_BOOSTERS,
  getCoinChestReward,
  getCritChanceForLevel,
  getDiamondExchangeCost,
  getDiamondToCoinsReward,
  getEffectiveComboWindowMs,
  getMinTierForLevel,
} from '../../config/balance';
import {
  BASE_BRANCHES,
  getBranchByIndex,
  getBranchTrait,
  getBranchYieldMultiplier,
} from '../../config/branches';
import type { BaseBranchId } from '../../types/game';
import { getThemeDefinition } from '../../config/themes';
import {
  getCurrentBlessUpgradeCost,
  getCurrentHighSpawnCost,
  getDiamondUpgradeNextCost,
  getGeneratorUnlockStatus,
  getGeneratorUpgradeInfo,
  getNextAvailableBranchIndex,
} from '../../engine';
import { useGameStore } from '../../store/gameStore';
import { formatCompact, formatCountdown } from '../../utils/format';

export const GeneratorShopModal: React.FC = () => {
  const game = useGameStore((s) => s.game);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const buyNewGenerator = useGameStore((s) => s.buyNewGenerator);
  const exchangeDiamonds = useGameStore((s) => s.exchangeDiamonds);
  const exchangeDiamondsToCoins = useGameStore((s) => s.exchangeDiamondsToCoins);
  const purchaseDiamondUpgrade = useGameStore((s) => s.purchaseDiamondUpgrade);
  const purchaseCoinChest = useGameStore((s) => s.purchaseCoinChest);
  const purchaseHighSpawn = useGameStore((s) => s.purchaseHighSpawn);
  const purchaseBlessUpgrade = useGameStore((s) => s.purchaseBlessUpgrade);
  const purchaseTimedBooster = useGameStore((s) => s.purchaseTimedBooster);
  const upgradeCrit = useGameStore((s) => s.upgradeCrit);
  const upgradeMinTier = useGameStore((s) => s.upgradeMinTier);
  const storeGeneratorToShelf = useGameStore((s) => s.storeGeneratorToShelf);
  const deployGeneratorFromShelf = useGameStore((s) => s.deployGeneratorFromShelf);
  const isDark = getThemeDefinition(game.cosmetics.activeThemeId).isDark;
  const compactNumbers = game.compactNumbersEnabled ?? true;

  const activeTab = useGameStore((s) => s.shopTab);
  const setActiveTab = useGameStore((s) => s.setShopTab);
  const [genFilter, setGenFilter] = useState<'all' | 'board' | 'shelf' | 'base' | 'rare'>('all');
  const [familyFilter, setFamilyFilter] = useState<'all' | BaseBranchId>('all');
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const t0 = Date.now();
    setNowMs(t0);
    const hasActive = TIMED_BOOSTERS.some(
      (b) => (game.activeBoosters?.[b.id] ?? 0) > t0,
    );
    if (!hasActive) return;
    const id = window.setInterval(() => {
      const t = Date.now();
      setNowMs(t);
      const stillActive = TIMED_BOOSTERS.some(
        (b) => (game.activeBoosters?.[b.id] ?? 0) > t,
      );
      if (!stillActive) window.clearInterval(id);
    }, 1000);
    return () => window.clearInterval(id);
  }, [game.activeBoosters]);

  const exchangeCost = getDiamondExchangeCost(
    game.unlockedBranchIndices.length,
    game.stats.purchasedCellsCount,
    game.stats.diamondExchangesCount ?? 0,
  );
  const canExchange = game.coins >= exchangeCost;
  const diamondToCoinsReward = getDiamondToCoinsReward(
    game.unlockedBranchIndices.length,
    game.stats.purchasedCellsCount,
  );
  const canExchangeToCoins = game.diamonds >= DIAMOND_TO_COINS_COST;

  const coinChestReward = getCoinChestReward(
    game.unlockedBranchIndices.length,
    game.stats.purchasedCellsCount,
  );
  const highSpawnCost = getCurrentHighSpawnCost(game);
  const blessUpgradeCost = getCurrentBlessUpgradeCost(game);
  const coinBoostCost = getDiamondUpgradeNextCost(game, 'coinBoost');
  const comboTimeCost = getDiamondUpgradeNextCost(game, 'comboTime');
  const critBoostCost = getDiamondUpgradeNextCost(game, 'critBoost');
  const hasEmptyCell =
    game.unlockedCells.length >
    game.generators.length + Object.keys(game.items).length;
  const hasBoardItems = Object.keys(game.items).length > 0;

  const nextIdx = getNextAvailableBranchIndex(game);
  const showUpTo = Math.max(7, nextIdx + 1);
  const branchIndices = Array.from({ length: showUpTo + 1 }, (_, i) => i);
  const onBoardCount = game.generators.length;
  const onShelfCount = (game.storedGenerators ?? []).length;

  const filteredBranchIndices = branchIndices.filter((idx) => {
    const branch = getBranchByIndex(idx);
    if (familyFilter !== 'all' && branch.family !== familyFilter) return false;
    if (genFilter === 'board') {
      return game.generators.some((g) => g.branchId === branch.id);
    }
    if (genFilter === 'shelf') {
      return (game.storedGenerators ?? []).some((g) => g.branchId === branch.id);
    }
    if (genFilter === 'base') return idx <= 7;
    if (genFilter === 'rare') return idx >= 8;
    return true;
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/35 animate-overlay-in"
      onClick={() => setActiveModal(null)}
    >
      <section
        onClick={(e) => e.stopPropagation()}
        className="glass-strong animate-sheet-in w-full max-w-[460px] h-[82dvh] rounded-t-[32px] flex flex-col overflow-hidden"
        style={{ paddingBottom: 'calc(var(--sab) + 12px)' }}
      >
        <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b" style={{ borderColor: 'var(--tray-border)' }}>
          <div>
            <h2 className="font-display text-[26px] font-bold leading-none">
              {activeTab === 'generators' ? 'Генераторы' : 'Алмазная лавка'}
            </h2>
            <p className="text-[12px] font-semibold mt-1" style={{ color: 'var(--text-secondary)' }}>
              {activeTab === 'generators'
                ? `Новый генератор дарит +${BONUS_CELLS_PER_GENERATOR} клетки и +${GENERATOR_PURCHASE_BONUS_DIAMONDS} 💎`
                : `У вас ${formatCompact(game.diamonds, compactNumbers)} 💎 — тратьте на усиления и бонусы`}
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

        {/* Mode switch tabs */}
        <div className="grid grid-cols-2 gap-2 px-4 pt-3 pb-1 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('generators')}
            className="press-scale rounded-2xl py-2 px-3 text-[13px] font-extrabold border transition-colors"
            style={{
              background:
                activeTab === 'generators'
                  ? 'var(--accent-primary)'
                  : 'var(--cell-open-bg)',
              borderColor:
                activeTab === 'generators'
                  ? 'var(--accent-primary)'
                  : 'var(--tray-border)',
              color: activeTab === 'generators' ? '#FFFFFF' : 'var(--text-primary)',
            }}
          >
            Генераторы
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('diamonds')}
            className="press-scale rounded-2xl py-2 px-3 text-[13px] font-extrabold border transition-colors flex items-center justify-center gap-1.5"
            style={{
              background:
                activeTab === 'diamonds'
                  ? 'var(--accent-secondary)'
                  : 'var(--cell-open-bg)',
              borderColor:
                activeTab === 'diamonds'
                  ? 'var(--accent-secondary)'
                  : 'var(--tray-border)',
              color: activeTab === 'diamonds' ? '#FFFFFF' : 'var(--text-primary)',
            }}
          >
            <Gem className="w-3.5 h-3.5" />
            <span>Алмазная лавка</span>
          </button>
        </div>

        {activeTab === 'diamonds' ? (
          <div className="sheet-scroll flex-1 p-4 flex flex-col gap-3">
            <h3 className="text-[12.5px] font-extrabold px-1" style={{ color: 'var(--text-secondary)' }}>
              Обмен валюты
            </h3>

            {/* Coin-to-Diamond exchange card */}
            <div
              className="rounded-[22px] p-3.5 border flex items-center justify-between gap-3"
              style={{
                background: 'var(--cell-open-bg)',
                borderColor: canExchange ? 'var(--accent-secondary)' : 'var(--tray-border)',
              }}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-11 h-11 shrink-0 rounded-2xl flex items-center justify-center border"
                  style={{
                    background: 'var(--card-inner-bg)',
                    borderColor: 'var(--tray-border)',
                  }}
                >
                  <Gem className="w-5 h-5" style={{ color: 'var(--accent-secondary)' }} />
                </div>
                <div className="min-w-0">
                  <h4 className="text-[14px] font-extrabold leading-tight">
                    Обмен монет на алмазы
                  </h4>
                  <p className="text-[11.5px] font-semibold mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                    Получить +{DIAMOND_EXCHANGE_AMOUNT} 💎 для расширения поля
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={!canExchange}
                onClick={exchangeDiamonds}
                className="press-scale shrink-0 rounded-2xl px-3 py-2 text-[12.5px] font-extrabold text-white flex items-center gap-1 disabled:opacity-40"
                style={{ background: 'var(--accent-secondary)' }}
              >
                <Coins className="w-3.5 h-3.5" />
                <span className="tabular-nums">{formatCompact(exchangeCost, compactNumbers)}</span>
              </button>
            </div>

            {/* Direct Diamond-to-Coin exchange card (unfavorable emergency rate) */}
            <div
              className="rounded-[22px] p-3.5 border flex items-center justify-between gap-3"
              style={{
                background: 'var(--cell-open-bg)',
                borderColor: 'var(--tray-border)',
              }}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-11 h-11 shrink-0 rounded-2xl flex items-center justify-center border"
                  style={{
                    background: 'var(--card-inner-bg)',
                    borderColor: 'var(--tray-border)',
                  }}
                >
                  <Coins className="w-5 h-5" style={{ color: 'var(--accent-gold)' }} />
                </div>
                <div className="min-w-0">
                  <h4 className="text-[14px] font-extrabold leading-tight">
                    Обмен алмазов на монеты
                  </h4>
                  <p className="text-[11.5px] font-semibold mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                    Получить +{formatCompact(diamondToCoinsReward, compactNumbers)} 🪙 (экстренный курс)
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={!canExchangeToCoins}
                onClick={exchangeDiamondsToCoins}
                className="press-scale shrink-0 rounded-2xl px-3 py-2 text-[12.5px] font-extrabold text-white flex items-center gap-1 disabled:opacity-40"
                style={{ background: 'var(--accent-gold)' }}
              >
                <Gem className="w-3.5 h-3.5" />
                <span className="tabular-nums">{DIAMOND_TO_COINS_COST}</span>
              </button>
            </div>

            <h3 className="text-[12.5px] font-extrabold px-1 pt-2" style={{ color: 'var(--text-secondary)' }}>
              Постоянные усиления сада
            </h3>

            {/* 1. Coin Boost */}
            <div
              className="rounded-[22px] p-3.5 border flex items-center justify-between gap-3"
              style={{
                background: 'var(--cell-open-bg)',
                borderColor: 'var(--tray-border)',
              }}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-11 h-11 shrink-0 rounded-2xl flex items-center justify-center border"
                  style={{
                    background: 'var(--card-inner-bg)',
                    borderColor: 'var(--tray-border)',
                  }}
                >
                  <Coins className="w-5 h-5" style={{ color: 'var(--accent-gold)' }} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h4 className="text-[14px] font-extrabold leading-tight">
                      Золотое цветение
                    </h4>
                    <span className="text-[11px] font-extrabold" style={{ color: 'var(--accent-gold)' }}>
                      {game.diamondUpgrades.coinBoostLevel}/{DIAMOND_COIN_BOOST_COSTS.length}
                    </span>
                  </div>
                  <p className="text-[11.5px] font-semibold mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                    +{Math.round(game.diamondUpgrades.coinBoostLevel * DIAMOND_COIN_BOOST_STEP * 100)}% монет за слияния (+{Math.round(DIAMOND_COIN_BOOST_STEP * 100)}% за ур.)
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={coinBoostCost === null || game.diamonds < coinBoostCost}
                onClick={() => purchaseDiamondUpgrade('coinBoost')}
                className="press-scale shrink-0 rounded-2xl px-3 py-2 text-[12.5px] font-extrabold text-white flex items-center gap-1 disabled:opacity-40"
                style={{ background: 'var(--accent-secondary)' }}
              >
                {coinBoostCost !== null ? (
                  <>
                    <Gem className="w-3.5 h-3.5" />
                    <span className="tabular-nums">{coinBoostCost}</span>
                  </>
                ) : (
                  <span>Макс</span>
                )}
              </button>
            </div>

            {/* 2. Combo Window Boost */}
            <div
              className="rounded-[22px] p-3.5 border flex items-center justify-between gap-3"
              style={{
                background: 'var(--cell-open-bg)',
                borderColor: 'var(--tray-border)',
              }}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-11 h-11 shrink-0 rounded-2xl flex items-center justify-center border"
                  style={{
                    background: 'var(--card-inner-bg)',
                    borderColor: 'var(--tray-border)',
                  }}
                >
                  <Flame className="w-5 h-5" style={{ color: 'var(--accent-primary)' }} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h4 className="text-[14px] font-extrabold leading-tight">
                      Вечный огонёк
                    </h4>
                    <span className="text-[11px] font-extrabold" style={{ color: 'var(--accent-primary)' }}>
                      {game.diamondUpgrades.comboTimeLevel}/{DIAMOND_COMBO_TIME_COSTS.length}
                    </span>
                  </div>
                  <p className="text-[11.5px] font-semibold mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                    Сейчас {(getEffectiveComboWindowMs(game.diamondUpgrades.comboTimeLevel) / 1000).toFixed(1).replace('.0', '')} с (+{(COMBO_TIME_UPGRADE_STEP_MS / 1000).toFixed(1)} с за ур.)
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={comboTimeCost === null || game.diamonds < comboTimeCost}
                onClick={() => purchaseDiamondUpgrade('comboTime')}
                className="press-scale shrink-0 rounded-2xl px-3 py-2 text-[12.5px] font-extrabold text-white flex items-center gap-1 disabled:opacity-40"
                style={{ background: 'var(--accent-secondary)' }}
              >
                {comboTimeCost !== null ? (
                  <>
                    <Gem className="w-3.5 h-3.5" />
                    <span className="tabular-nums">{comboTimeCost}</span>
                  </>
                ) : (
                  <span>Макс</span>
                )}
              </button>
            </div>

            {/* 3. Global Crit Boost */}
            <div
              className="rounded-[22px] p-3.5 border flex items-center justify-between gap-3"
              style={{
                background: 'var(--cell-open-bg)',
                borderColor: 'var(--tray-border)',
              }}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-11 h-11 shrink-0 rounded-2xl flex items-center justify-center border"
                  style={{
                    background: 'var(--card-inner-bg)',
                    borderColor: 'var(--tray-border)',
                  }}
                >
                  <Sparkles className="w-5 h-5" style={{ color: 'var(--accent-mint)' }} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h4 className="text-[14px] font-extrabold leading-tight">
                      Дар фортуны
                    </h4>
                    <span className="text-[11px] font-extrabold" style={{ color: 'var(--accent-mint)' }}>
                      {game.diamondUpgrades.critBoostLevel}/{DIAMOND_CRIT_BOOST_COSTS.length}
                    </span>
                  </div>
                  <p className="text-[11.5px] font-semibold mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                    +{Math.round(game.diamondUpgrades.critBoostLevel * DIAMOND_CRIT_BOOST_STEP * 100)}% к крит-спавну всех генераторов (+{Math.round(DIAMOND_CRIT_BOOST_STEP * 100)}% за ур.)
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={critBoostCost === null || game.diamonds < critBoostCost}
                onClick={() => purchaseDiamondUpgrade('critBoost')}
                className="press-scale shrink-0 rounded-2xl px-3 py-2 text-[12.5px] font-extrabold text-white flex items-center gap-1 disabled:opacity-40"
                style={{ background: 'var(--accent-secondary)' }}
              >
                {critBoostCost !== null ? (
                  <>
                    <Gem className="w-3.5 h-3.5" />
                    <span className="tabular-nums">{critBoostCost}</span>
                  </>
                ) : (
                  <span>Макс</span>
                )}
              </button>
            </div>

            <h3 className="text-[12.5px] font-extrabold px-1 pt-2" style={{ color: 'var(--text-secondary)' }}>
              Временные бустеры (5 мин · по 1 разу)
            </h3>

            {TIMED_BOOSTERS.map((booster) => {
              const remainingMs = (game.activeBoosters?.[booster.id] ?? 0) - nowMs;
              const isActive = remainingMs > 0;
              const accent =
                booster.id === 'coins_2x' || booster.id === 'lucky_coins'
                  ? 'var(--accent-gold)'
                  : booster.id === 'diamonds_boost' || booster.id === 'combo_freeze'
                    ? 'var(--accent-secondary)'
                    : booster.id === 'crit_boost' || booster.id === 'double_spawn'
                      ? 'var(--accent-mint)'
                      : 'var(--accent-primary)';

              const icon = (() => {
                const cls = 'w-5 h-5';
                switch (booster.id) {
                  case 'coins_2x':
                    return <Coins className={cls} style={{ color: accent }} />;
                  case 'diamonds_boost':
                    return <Gem className={cls} style={{ color: accent }} />;
                  case 'crit_boost':
                    return <Sparkles className={cls} style={{ color: accent }} />;
                  case 'score_boost':
                    return <Trophy className={cls} style={{ color: accent }} />;
                  case 'combo_freeze':
                    return <Clock className={cls} style={{ color: accent }} />;
                  case 'double_spawn':
                    return <Layers className={cls} style={{ color: accent }} />;
                  case 'tier_surge':
                    return <Zap className={cls} style={{ color: accent }} />;
                  case 'lucky_coins':
                    return <Star className={cls} style={{ color: accent }} />;
                }
              })();

              return (
                <div
                  key={booster.id}
                  className="rounded-[22px] p-3.5 border flex items-center justify-between gap-3"
                  style={{
                    background: isActive
                      ? 'rgba(241, 190, 98, 0.12)'
                      : 'var(--cell-open-bg)',
                    borderColor: isActive ? accent : 'var(--tray-border)',
                  }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-11 h-11 shrink-0 rounded-2xl flex items-center justify-center border"
                      style={{
                        background: 'var(--card-inner-bg)',
                        borderColor: isActive ? accent : 'var(--tray-border)',
                      }}
                    >
                      {icon}
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-[14px] font-extrabold leading-tight">
                        {booster.title}
                      </h4>
                      <p
                        className="text-[11.5px] font-semibold mt-0.5"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {booster.description}
                      </p>
                    </div>
                  </div>

                  {isActive ? (
                    <span
                      className="shrink-0 rounded-2xl px-3 py-2 text-[12px] font-extrabold tabular-nums flex items-center gap-1 border"
                      style={{
                        background: 'var(--card-inner-bg)',
                        borderColor: accent,
                        color: accent,
                      }}
                    >
                      <Timer className="w-3.5 h-3.5" />
                      {formatCountdown(remainingMs)}
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={game.diamonds < booster.diamondCost}
                      onClick={() => purchaseTimedBooster(booster.id)}
                      className="press-scale shrink-0 rounded-2xl px-3 py-2 text-[12.5px] font-extrabold text-white flex items-center gap-1 disabled:opacity-40"
                      style={{ background: accent }}
                    >
                      <Gem className="w-3.5 h-3.5" />
                      <span className="tabular-nums">{booster.diamondCost}</span>
                    </button>
                  )}
                </div>
              );
            })}

            <h3 className="text-[12.5px] font-extrabold px-1 pt-2" style={{ color: 'var(--text-secondary)' }}>
              Мгновенные бустеры
            </h3>

            {/* Coin Chest */}
            <div
              className="rounded-[22px] p-3.5 border flex items-center justify-between gap-3"
              style={{
                background: 'var(--cell-open-bg)',
                borderColor: 'var(--tray-border)',
              }}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-11 h-11 shrink-0 rounded-2xl flex items-center justify-center border"
                  style={{
                    background: 'var(--card-inner-bg)',
                    borderColor: 'var(--tray-border)',
                  }}
                >
                  <Coins className="w-5 h-5" style={{ color: 'var(--accent-gold)' }} />
                </div>
                <div className="min-w-0">
                  <h4 className="text-[14px] font-extrabold leading-tight">
                    Сундук монет
                  </h4>
                  <p className="text-[11.5px] font-semibold mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                    Мгновенно +{formatCompact(coinChestReward, compactNumbers)} монет
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={game.diamonds < DIAMOND_COIN_CHEST_COST}
                onClick={purchaseCoinChest}
                className="press-scale shrink-0 rounded-2xl px-3 py-2 text-[12.5px] font-extrabold text-white flex items-center gap-1 disabled:opacity-40"
                style={{ background: 'var(--accent-gold)' }}
              >
                <Gem className="w-3.5 h-3.5" />
                <span className="tabular-nums">{DIAMOND_COIN_CHEST_COST}</span>
              </button>
            </div>

            {/* High-tier Spawn */}
            <div
              className="rounded-[22px] p-3.5 border flex items-center justify-between gap-3"
              style={{
                background: 'var(--cell-open-bg)',
                borderColor: 'var(--tray-border)',
              }}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-11 h-11 shrink-0 rounded-2xl flex items-center justify-center border"
                  style={{
                    background: 'var(--card-inner-bg)',
                    borderColor: 'var(--tray-border)',
                  }}
                >
                  <Sparkles className="w-5 h-5" style={{ color: 'var(--accent-primary)' }} />
                </div>
                <div className="min-w-0">
                  <h4 className="text-[14px] font-extrabold leading-tight">
                    Звёздный дождь
                  </h4>
                  <p className="text-[11.5px] font-semibold mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                    Создаёт предмет высокого тира на пустой клетке
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={game.diamonds < highSpawnCost || !hasEmptyCell}
                onClick={purchaseHighSpawn}
                className="press-scale shrink-0 rounded-2xl px-3 py-2 text-[12.5px] font-extrabold text-white flex items-center gap-1 disabled:opacity-40"
                style={{ background: 'var(--accent-primary)' }}
              >
                <Gem className="w-3.5 h-3.5" />
                <span className="tabular-nums">{formatCompact(highSpawnCost, compactNumbers)}</span>
              </button>
            </div>

            {/* Bless Upgrade */}
            <div
              className="rounded-[22px] p-3.5 border flex items-center justify-between gap-3"
              style={{
                background: 'var(--cell-open-bg)',
                borderColor: 'var(--tray-border)',
              }}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-11 h-11 shrink-0 rounded-2xl flex items-center justify-center border"
                  style={{
                    background: 'var(--card-inner-bg)',
                    borderColor: 'var(--tray-border)',
                  }}
                >
                  <Wand2 className="w-5 h-5" style={{ color: 'var(--accent-secondary)' }} />
                </div>
                <div className="min-w-0">
                  <h4 className="text-[14px] font-extrabold leading-tight">
                    Благословение сада
                  </h4>
                  <p className="text-[11.5px] font-semibold mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                    Повышает тир одного из лучших предметов на поле (+1)
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={game.diamonds < blessUpgradeCost || !hasBoardItems}
                onClick={purchaseBlessUpgrade}
                className="press-scale shrink-0 rounded-2xl px-3 py-2 text-[12.5px] font-extrabold text-white flex items-center gap-1 disabled:opacity-40"
                style={{ background: 'var(--accent-secondary)' }}
              >
                <Gem className="w-3.5 h-3.5" />
                <span className="tabular-nums">{formatCompact(blessUpgradeCost, compactNumbers)}</span>
              </button>
            </div>
          </div>
        ) : (
        <>
          {/* Generator view & branch filters */}
          <div className="px-4 pt-2 pb-1 flex flex-col gap-1.5 shrink-0 border-b" style={{ borderColor: 'var(--tray-border)' }}>
            <div className="h-scroll flex items-center gap-1.5 py-0.5">
              {(
                [
                  ['all', 'Все'],
                  ['board', `На поле (${onBoardCount})`],
                  ['shelf', `На складе (${onShelfCount})`],
                  ['base', 'Основные'],
                  ['rare', 'Редкие'],
                ] as const
              ).map(([id, label]) => {
                const active = genFilter === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setGenFilter(id)}
                    className="press-scale shrink-0 rounded-full px-3 py-1 text-[11.5px] font-extrabold border transition-colors"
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

            <div className="h-scroll flex items-center gap-1.5 pb-1">
              <button
                type="button"
                onClick={() => setFamilyFilter('all')}
                className="press-scale shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold border transition-colors"
                style={{
                  background: familyFilter === 'all' ? 'var(--accent-secondary)' : 'var(--card-inner-bg)',
                  borderColor: familyFilter === 'all' ? 'var(--accent-secondary)' : 'var(--tray-border)',
                  color: familyFilter === 'all' ? '#fff' : 'var(--text-secondary)',
                }}
              >
                Все ветки
              </button>
              {BASE_BRANCHES.map((b) => {
                const active = familyFilter === b.family;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setFamilyFilter(active ? 'all' : b.family)}
                    className="press-scale shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold border transition-colors"
                    style={{
                      background: active ? b.palette.primary : 'var(--card-inner-bg)',
                      borderColor: active ? b.palette.primary : b.palette.border,
                      color: active ? '#fff' : isDark ? b.palette.secondary : b.palette.text,
                    }}
                  >
                    {b.shortName}
                  </button>
                );
              })}
            </div>
          </div>

        <div className="sheet-scroll flex-1 p-4 flex flex-col gap-3">
          {filteredBranchIndices.length === 0 ? (
            <div
              className="rounded-2xl p-6 text-center text-[13px] font-bold border"
              style={{
                background: 'var(--cell-open-bg)',
                borderColor: 'var(--tray-border)',
                color: 'var(--text-muted)',
              }}
            >
              {genFilter === 'shelf'
                ? 'На складе пока нет генераторов'
                : genFilter === 'rare'
                  ? 'Редкие генераторы откроются после 12-го тира Леса'
                  : 'Нет генераторов по выбранному фильтру'}
            </div>
          ) : filteredBranchIndices.map((idx) => {
            const branch = getBranchByIndex(idx);
            const trait = getBranchTrait(branch.id);
            const yieldBonusPct = Math.round(
              (getBranchYieldMultiplier(branch.id) - 1) * 100,
            );
            const status = getGeneratorUnlockStatus(game, idx);
            const placedGen = game.generators.find((g) => g.branchId === branch.id);
            const storedGen = (game.storedGenerators ?? []).find(
              (g) => g.branchId === branch.id,
            );
            const genInstance = placedGen ?? storedGen;
            const upgradeInfo = genInstance
              ? getGeneratorUpgradeInfo(game, genInstance)
              : null;
            const canStore = Boolean(placedGen) && game.generators.length > 1;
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
                    <div className="flex items-center gap-1.5 flex-wrap">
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
                      {yieldBonusPct > 0 && (
                        <span
                          className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-full border"
                          style={{
                            background: 'var(--card-inner-bg)',
                            borderColor: 'var(--tray-border)',
                            color: isDark ? branch.palette.secondary : branch.palette.text,
                          }}
                        >
                          +{yieldBonusPct}% доход
                        </span>
                      )}
                      {storedGen && (storedGen.storedItems?.length ?? 0) > 0 && (
                        <span
                          className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-full border"
                          style={{
                            background: 'var(--card-inner-bg)',
                            borderColor: 'var(--tray-border)',
                            color: 'var(--accent-gold)',
                          }}
                        >
                          +{storedGen.storedItems!.length} редк.
                        </span>
                      )}
                    </div>
                    <p
                      className="text-[11.5px] font-bold mt-0.5 leading-snug"
                      style={{ color: isDark ? branch.palette.secondary : branch.palette.text }}
                    >
                      {trait.title}: <span className="font-semibold" style={{ color: 'var(--text-secondary)' }}>{trait.shortDesc}</span>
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
                      <span className="tabular-nums">{formatCompact(status.cost, compactNumbers)}</span>
                    </button>
                  )}

                  {status.isPending && (
                    <span
                      className="text-[11px] font-extrabold px-2.5 py-1 rounded-full border shrink-0"
                      style={{
                        background: 'var(--card-inner-bg)',
                        borderColor: 'var(--tray-border)',
                        color: isDark ? branch.palette.secondary : branch.palette.text,
                      }}
                    >
                      Поставьте
                    </span>
                  )}

                  {placedGen && (
                    <button
                      type="button"
                      disabled={!canStore}
                      onClick={() => storeGeneratorToShelf(placedGen.id)}
                      className="press-scale shrink-0 rounded-xl px-2.5 py-1.5 text-[11px] font-extrabold border flex items-center gap-1 disabled:opacity-40"
                      style={{
                        background: 'var(--card-inner-bg)',
                        borderColor: 'var(--tray-border)',
                        color: 'var(--text-secondary)',
                      }}
                      title={
                        canStore
                          ? 'Убрать генератор на склад (прокачка сохранится)'
                          : 'На поле должен остаться хотя бы один генератор'
                      }
                    >
                      <Archive className="w-3.5 h-3.5" />
                      <span>На склад</span>
                    </button>
                  )}

                  {storedGen && (
                    <button
                      type="button"
                      disabled={!hasEmptyCell}
                      onClick={() => deployGeneratorFromShelf(storedGen.id)}
                      className="press-scale shrink-0 rounded-xl px-2.5 py-1.5 text-[11px] font-extrabold text-white flex items-center gap-1 disabled:opacity-40"
                      style={{ background: branch.palette.primary }}
                    >
                      <ArrowUpRight className="w-3.5 h-3.5" />
                      <span>На поле</span>
                    </button>
                  )}
                </div>

                {/* Upgrades for placed or shelved generators */}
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
                          ? `Улучшить: ${formatCompact(upgradeInfo.critCost, compactNumbers)} мон.`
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
                            : `Улучшить: ${formatCompact(upgradeInfo.minTierCost, compactNumbers)} мон.`}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}

          {genFilter === 'all' && familyFilter === 'all' && nextIdx <= 7 && (
            <p
              className="text-center text-[11.5px] font-semibold px-3 py-1"
              style={{ color: 'var(--text-muted)' }}
            >
              После открытия всех 8 основных генераторов станут доступны редкие коллекционные палитры
            </p>
          )}
        </div>
        </>
        )}
      </section>
    </div>
  );
};
