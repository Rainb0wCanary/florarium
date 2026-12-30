import { describe, expect, it } from 'vitest';
import type { GameState } from '../../types/game';
import { ACHIEVEMENTS } from '../../config/achievements';
import {
  DIAMOND_COIN_CHEST_COST,
  DIAMOND_EXCHANGE_AMOUNT,
  DIAMOND_HIGH_SPAWN_MAX_TIER,
  DIAMOND_TO_COINS_COST,
  MAX_GRID_COLS,
  MAX_GRID_ROWS,
  TIMED_BOOSTERS,
  TIMED_BOOSTER_DURATION_MS,
  TIMED_BOOSTER_LUCKY_COINS_MULT,
  TIMED_BOOSTER_TIER_SURGE_MAX_TIER,
  getCoinChestReward,
  getDiamondBlessUpgradeCost,
  getDiamondExchangeCost,
  getDiamondToCoinsReward,
  getDiscoveryDiamonds,
  getMergeCoins,
  getMergeScore,
} from '../../config/balance';
import { getItemDisplayName, getRankInfo } from '../../config/branches';
import { FRAME_STYLES, SPARKLE_STYLES, THEMES } from '../../config/themes';
import {
  claimAchievementReward,
  getAchievementCurrentValue,
  getNewlyCompletedAchievements,
} from '../achievements';
import {
  buyDiamondBlessUpgrade,
  buyDiamondCoinChest,
  buyDiamondHighSpawn,
  buyDiamondUpgrade,
  buyTimedBooster,
  isBoosterActive,
} from '../diamondShop';
import { activateGenerator } from '../generator';
import { applyMergeOutcome } from '../merge';
import {
  moveBoardItemToPocket,
  movePocketItemToBoard,
  unlockPocketSlot,
} from '../pocket';
import {
  createInitialState,
  exportSaveString,
  importSaveString,
  migrateSaveData,
} from '../serialization';

describe('achievements, pockets, and save serialization', () => {
  it('unlocks pocket, stores item, retrieves and merges from pocket', () => {
    let state = {
      ...createInitialState(),
      diamonds: 30,
      items: {
        '0,3': { id: 'a', branchId: 'sakura', tier: 1 },
        '0,4': { id: 'b', branchId: 'sakura', tier: 1 },
      },
    };

    const u = unlockPocketSlot(state, 0);
    expect(u.ok).toBe(true);
    expect(u.state.diamonds).toBe(20);

    const stored = moveBoardItemToPocket(u.state, '0,3', 0);
    expect(stored.ok).toBe(true);
    expect(stored.state.items['0,3']).toBeUndefined();
    expect(stored.state.pockets[0].item?.id).toBe('a');

    const merged = movePocketItemToBoard(stored.state, 0, '0,4', 1000);
    expect(merged.ok).toBe(true);
    expect(merged.event?.action).toBe('merge');
    expect(merged.state.pockets[0].item).toBeNull();
    expect(merged.state.items['0,4']?.tier).toBe(2);
  });

  it('detects newly completed achievements and grants diamond + cosmetic rewards', () => {
    const prev = createInitialState();
    const next = {
      ...prev,
      unlockedBranchIndices: [0, 1, 2],
    };

    const newly = getNewlyCompletedAchievements(prev, next);
    expect(newly.map((a) => a.id)).toContain('collector_1');
    expect(newly.map((a) => a.id)).toContain('collector_2');

    const claimed = claimAchievementReward(next, 'collector_2');
    expect(claimed.ok).toBe(true);
    const collector2Reward = ACHIEVEMENTS.find((a) => a.id === 'collector_2')!.reward.diamonds;
    expect(claimed.state.diamonds).toBe(next.diamonds + collector2Reward);
    expect(claimed.state.cosmetics.unlockedThemes).toContain('mint_cream');

    const doubleClaim = claimAchievementReward(claimed.state, 'collector_2');
    expect(doubleClaim.ok).toBe(false);
    expect(doubleClaim.reason).toBe('ALREADY_CLAIMED');
  });

  it('exports and imports save strings cleanly preserving Cyrillic and state', () => {
    const state = {
      ...createInitialState(),
      coins: 1234,
      diamonds: 55,
      currentRecordScore: 678,
      bestRecordScore: 999,
      discoveredItems: { 'sakura:1': true, 'sakura:2': true },
      stats: {
        totalMerges: 42,
        maxCombo: 6,
        uniqueDiscoveredCount: 2,
        purchasedCellsCount: 3,
        totalDeletions: 1,
        diamondShopPurchases: 2,
      },
    };

    const code = exportSaveString(state);
    expect(code.startsWith('FLORA1:')).toBe(true);

    const imported = importSaveString(code);
    expect(imported.ok).toBe(true);
    if (imported.ok) {
      expect(imported.state.coins).toBe(1234);
      expect(imported.state.diamonds).toBe(55);
      expect(imported.state.bestRecordScore).toBe(999);
      expect(imported.state.stats.totalMerges).toBe(42);
    }

    const bad = importSaveString('not-valid-base64');
    expect(bad.ok).toBe(false);
  });

  it('migrates legacy saves cleanly preserving progress, fixing nextIdCounter, and pruning invalid items', () => {
    const legacy = {
      saveVersion: 1,
      unlockedCells: [
        '0,0', '0,1', '0,2', '0,3',
        '1,0', '1,1', '1,2', '1,3',
        '2,0', '2,1', '2,2', '2,3',
        '3,0', '3,1', '3,2', '3,3',
      ],
      items: {
        '0,1': { id: 'it_42', branchId: 'sakura', tier: 9 },
        '0,2': { id: 'it_15', branchId: 'flora_7', tier: 3 },
        '9,9': { id: 'it_999', branchId: 'sakura', tier: 1 }, // outside unlockedCells
        '0,0': { id: 'it_77', branchId: 'mint', tier: 2 }, // overlaps generator
      },
      generators: [
        { id: 'gen_sakura', branchId: 'sakura', cellKey: '0,0', critLevel: 1, minTierLevel: 0 },
        { id: 'gen_flora_8', branchId: 'flora_8', cellKey: '1,0', critLevel: 0, minTierLevel: 0 },
      ],
      pockets: [
        { unlocked: true, item: { id: 'it_55', branchId: 'flora_7', tier: 2 } },
      ],
      coins: 6928,
      diamonds: 39,
      currentRecordScore: 15260,
      bestRecordScore: 15260,
      discoveredItems: { 'sakura:9': true, 'flora_7:3': true, 'flora_8:1': true },
      highestTierByBranch: { sakura: 9, flora_7: 3, flora_8: 1 },
      claimedAchievements: { discoverer_1: true },
      nextIdCounter: 5, // lower than existing item IDs
    };

    const migrated = migrateSaveData(legacy);
    expect(migrated).not.toBeNull();
    expect(migrated!.unlockedCells).toHaveLength(16);
    expect(migrated!.coins).toBe(6928);
    expect(migrated!.diamonds).toBe(39);
    expect(migrated!.bestRecordScore).toBe(15260);
    expect(migrated!.claimedAchievements.discoverer_1).toBe(true);

    // Invalid & overlapping items removed
    expect(migrated!.items['9,9']).toBeUndefined();
    expect(migrated!.items['0,0']).toBeUndefined();

    // Legacy flora_7 / flora_8 normalized to ocean / forest
    expect(migrated!.items['0,2']?.branchId).toBe('ocean');
    expect(migrated!.pockets[0].item?.branchId).toBe('ocean');
    expect(migrated!.generators.find((g) => g.cellKey === '1,0')?.branchId).toBe('forest');
    expect(migrated!.discoveredItems['ocean:3']).toBe(true);
    expect(migrated!.discoveredItems['forest:1']).toBe(true);
    expect(migrated!.highestTierByBranch.ocean).toBe(3);
    expect(migrated!.highestTierByBranch.forest).toBe(1);

    // Sakura tier 9 preserved
    expect(migrated!.items['0,1']?.tier).toBe(9);
    expect(migrated!.highestTierByBranch.sakura).toBe(9);

    // nextIdCounter bumped past max valid item ID (it_55 -> 56)
    expect(migrated!.nextIdCounter).toBe(56);
  });

  it('shifts legacy saves with out-of-bounds negative coordinates into 6x7 anchored to top-right', () => {
    const legacyOut = {
      saveVersion: 1,
      unlockedCells: ['-1,0', '0,0', '0,1', '0,2', '1,0', '1,1', '1,2'],
      items: {
        '-1,0': { id: 'it_1', branchId: 'sakura', tier: 2 },
      },
      generators: [
        { id: 'gen_sakura', branchId: 'sakura', cellKey: '0,2', critLevel: 0, minTierLevel: 0 },
      ],
    };

    const migrated = migrateSaveData(legacyOut);
    expect(migrated).not.toBeNull();
    // minRow=-1 -> rowOffset=+1; maxCol=2 -> colOffset=5-2=+3
    expect(migrated!.unlockedCells).toContain('0,3');
    expect(migrated!.unlockedCells).toContain('1,5');
    expect(migrated!.items['0,3']?.id).toBe('it_1');
    expect(migrated!.generators[0].cellKey).toBe('1,5');
  });

  it('never loses starter or upgraded generators when migrating a wider 10x10 board into 6x7', () => {
    // Wide board from col 0..9 where starter sakura generator sat at col 0 (outside 6x7 after right-anchor shift)
    const wideLegacy = {
      saveVersion: 1,
      unlockedCells: ['0,0', '0,1', '0,2', '0,3', '0,4', '0,5', '0,6', '0,7', '0,8', '0,9'],
      items: {},
      generators: [
        { id: 'gen_sakura', branchId: 'sakura', cellKey: '0,0', critLevel: 3, minTierLevel: 2 },
      ],
      unlockedBranchIndices: [0],
      pendingGeneratorBranchId: null,
    };

    const migrated = migrateSaveData(wideLegacy);
    expect(migrated).not.toBeNull();
    const sakura = migrated!.generators.find((g) => g.branchId === 'sakura');
    expect(sakura).toBeDefined();
    expect(sakura!.critLevel).toBe(3);
    expect(sakura!.minTierLevel).toBe(2);
    expect(migrated!.unlockedCells).toContain(sakura!.cellKey);
  });

  it('restores missing starter generator if a corrupted save has zero generators and no pending one', () => {
    const broken = {
      saveVersion: 1,
      unlockedCells: ['0,3', '0,4', '0,5', '1,3', '1,4', '1,5'],
      items: {},
      generators: [],
      unlockedBranchIndices: [0],
      pendingGeneratorBranchId: null,
    };

    const migrated = migrateSaveData(broken);
    expect(migrated).not.toBeNull();
    const hasSakura =
      migrated!.generators.some((g) => g.branchId === 'sakura') ||
      migrated!.pendingGeneratorBranchId === 'sakura';
    expect(hasSakura).toBe(true);
  });

  it('supports diamond shop permanent upgrades, coin chest, high spawn, bless upgrade, and prestige relic names', () => {
    let state = {
      ...createInitialState(),
      diamonds: 500,
      highestTierByBranch: { sakura: 8 },
      generators: [
        { id: 'gen_sakura', branchId: 'sakura', cellKey: '0,3' as const, critLevel: 0, minTierLevel: 0 },
      ],
      pendingGeneratorBranchId: null,
    };

    const up1 = buyDiamondUpgrade(state, 'coinBoost');
    expect(up1.ok).toBe(true);
    expect(up1.state.diamondUpgrades.coinBoostLevel).toBe(1);
    expect(up1.state.stats.diamondShopPurchases).toBe(1);

    const up2 = buyDiamondUpgrade(up1.state, 'comboTime');
    expect(up2.ok).toBe(true);
    expect(up2.state.diamondUpgrades.comboTimeLevel).toBe(1);

    const chest = buyDiamondCoinChest(up2.state);
    expect(chest.ok).toBe(true);
    expect(chest.state.coins).toBeGreaterThanOrEqual(900);

    const spawn = buyDiamondHighSpawn(chest.state, () => 0, 1000);
    expect(spawn.ok).toBe(true);
    expect(spawn.event?.item.tier).toBe(6);

    const bless = buyDiamondBlessUpgrade(spawn.state, () => 0, 2000);
    expect(bless.ok).toBe(true);
    expect(bless.event?.item.tier).toBe(7);
    expect(bless.state.stats.diamondShopPurchases).toBe(5);

    // Prestige items (tier >= 13) have distinct relic names and symbol emblems
    const rank1 = getRankInfo(13);
    expect(rank1.emblem).toBe('✿');
    expect(getItemDisplayName('sakura', 13)).toBe('Росинка эфира (Пастельный)');
    expect(getItemDisplayName('sakura', 24)).toBe('Венец мироздания (Пастельный)');
  });

  it('keeps all achievement stages, targets, stylist cap, and full-board cell_buyer consistent', () => {
    const ids = new Set<string>();
    const byCategory = new Map<string, typeof ACHIEVEMENTS[number][]>();
    for (const ach of ACHIEVEMENTS) {
      expect(ids.has(ach.id)).toBe(false);
      ids.add(ach.id);
      const list = byCategory.get(ach.category) ?? [];
      list.push(ach);
      byCategory.set(ach.category, list);
    }

    for (const [, list] of byCategory.entries()) {
      list.forEach((ach, idx) => {
        expect(ach.stage).toBe(idx + 1);
        expect(ach.totalStages).toBe(list.length);
        if (idx > 0) {
          expect(ach.target).toBeGreaterThan(list[idx - 1].target);
        }
      });
    }

    // Stylist max target matches exact total cosmetic items
    const totalCosmetics = THEMES.length + FRAME_STYLES.length + SPARKLE_STYLES.length;
    const stylistMax = Math.max(
      ...(byCategory.get('stylist') ?? []).map((a) => a.target),
    );
    expect(stylistMax).toBe(totalCosmetics);

    // Architect max target matches 6x7 = 42 cells
    const architectMax = Math.max(
      ...(byCategory.get('architect') ?? []).map((a) => a.target),
    );
    expect(architectMax).toBe(MAX_GRID_ROWS * MAX_GRID_COLS);

    // Full 42-cell board always satisfies cell_buyer achievements even if expanded via generators
    const allCells: `${number},${number}`[] = [];
    for (let r = 0; r < MAX_GRID_ROWS; r++) {
      for (let c = 0; c < MAX_GRID_COLS; c++) {
        allCells.push(`${r},${c}`);
      }
    }
    const fullBoardState = {
      ...createInitialState(),
      unlockedCells: allCells,
      stats: { ...createInitialState().stats, purchasedCellsCount: 10 },
    };
    const cellBuyerMax = Math.max(
      ...(byCategory.get('cell_buyer') ?? []).map((a) => a.target),
    );
    expect(getAchievementCurrentValue(fullBoardState, 'cell_buyer')).toBeGreaterThanOrEqual(
      cellBuyerMax,
    );
  });

  it('prevents infinite diamond/tier/chest economy exploits', () => {
    // 1. Discovery diamonds never pay back Bless Upgrade cost even at tier 100+
    expect(getDiscoveryDiamonds(100)).toBeLessThan(getDiamondBlessUpgradeCost(100));
    expect(getDiamondBlessUpgradeCost(30)).toBeGreaterThan(getDiamondBlessUpgradeCost(6));

    // 2. High Spawn tier is capped so players cannot print tier 50+ items
    const highState = {
      ...createInitialState(),
      diamonds: 5000,
      highestTierByBranch: { sakura: 60 },
      generators: [
        { id: 'gen_sakura', branchId: 'sakura', cellKey: '0,3' as const, critLevel: 0, minTierLevel: 0 },
      ],
      pendingGeneratorBranchId: null,
    };
    const spawn = buyDiamondHighSpawn(highState, () => 0, 1000);
    expect(spawn.ok).toBe(true);
    expect(spawn.event!.item.tier).toBeLessThanOrEqual(DIAMOND_HIGH_SPAWN_MAX_TIER);

    // 3. Coin Chest -> Diamond Exchange round-trip is always a net diamond loss
    const chestCoins = getCoinChestReward(8, 18);
    const exchangeCost = getDiamondExchangeCost(8, 18, 0);
    const diamondsBack = Math.floor(chestCoins / exchangeCost) * DIAMOND_EXCHANGE_AMOUNT;
    expect(diamondsBack).toBeLessThan(DIAMOND_COIN_CHEST_COST);

    // 4. Diamond exchange cost escalates with each exchange & direct 💎->🪙 is strictly unfavorable
    expect(getDiamondExchangeCost(8, 18, 10)).toBeGreaterThan(
      getDiamondExchangeCost(8, 18, 0),
    );
    const directCoins = getDiamondToCoinsReward(8, 18);
    const directBackDiamonds =
      Math.floor(directCoins / exchangeCost) * DIAMOND_EXCHANGE_AMOUNT;
    expect(directBackDiamonds).toBeLessThan(DIAMOND_TO_COINS_COST);
  });

  it('supports 5-minute timed boosters: all 3 simultaneously, no stacking, applies effects, and clamps spoofed expiry', () => {
    const t0 = 1_000_000;
    let state = { ...createInitialState(), diamonds: 200 };

    // Activate all 3 different boosters simultaneously
    const b1 = buyTimedBooster(state, 'coins_2x', t0);
    expect(b1.ok).toBe(true);
    expect(isBoosterActive(b1.state, 'coins_2x', t0 + 1000)).toBe(true);

    // Cannot re-buy or stack the same booster while active
    const b1Again = buyTimedBooster(b1.state, 'coins_2x', t0 + 1000);
    expect(b1Again.ok).toBe(false);
    expect(b1Again.reason).toBe('BOOSTER_ALREADY_ACTIVE');

    const b2 = buyTimedBooster(b1.state, 'diamonds_boost', t0 + 1000);
    expect(b2.ok).toBe(true);
    const b3 = buyTimedBooster(b2.state, 'crit_boost', t0 + 2000);
    expect(b3.ok).toBe(true);
    state = b3.state;

    expect(isBoosterActive(state, 'coins_2x', t0 + 5000)).toBe(true);
    expect(isBoosterActive(state, 'diamonds_boost', t0 + 5000)).toBe(true);
    expect(isBoosterActive(state, 'crit_boost', t0 + 5000)).toBe(true);

    // coins_2x doubles merge coins and diamonds_boost grants +1 diamond on tier >= 3 when rng < 0.25
    const mergeRes = applyMergeOutcome(state, 'sakura', 3, '0,3', t0 + 5000, () => 0.1);
    expect(mergeRes.coinsEarned).toBe(getMergeCoins(3, 1, 0, true));
    expect(mergeRes.coinsEarned).toBe(getMergeCoins(3, 1, 0, false) * 2);
    expect(mergeRes.bonusDiamonds).toBe(1);

    // After 5 minutes, booster expires and can be activated again
    expect(isBoosterActive(state, 'coins_2x', t0 + TIMED_BOOSTER_DURATION_MS + 1)).toBe(false);
    const b1AfterExpiry = buyTimedBooster(state, 'coins_2x', t0 + TIMED_BOOSTER_DURATION_MS + 1);
    expect(b1AfterExpiry.ok).toBe(true);

    // Spoofed far-future expiry in save is clamped to max 5 minutes from now
    const migrated = migrateSaveData({
      ...state,
      activeBoosters: { coins_2x: Date.now() + 999_999_999 },
    });
    expect(migrated).not.toBeNull();
    expect((migrated!.activeBoosters?.coins_2x ?? 0) - Date.now()).toBeLessThanOrEqual(
      TIMED_BOOSTER_DURATION_MS + 1000,
    );

    // All 8 boosters can be active simultaneously; verify score_boost, tier_surge (capped at 14), lucky_coins, and double_spawn
    let allActive: GameState = {
      ...createInitialState(),
      diamonds: 1000,
      generators: [
        { id: 'gen_sakura', branchId: 'sakura', cellKey: '0,3', critLevel: 0, minTierLevel: 0 },
      ],
      pendingGeneratorBranchId: null,
    };
    for (const cfg of TIMED_BOOSTERS) {
      const r = buyTimedBooster(allActive, cfg.id, t0);
      expect(r.ok).toBe(true);
      allActive = r.state;
    }

    // tier_surge procs (+1 extra tier -> 6) and lucky_coins procs (x5) + coins_2x (x2) + score_boost (x1.5)
    const turboMerge = applyMergeOutcome(allActive, 'sakura', 5, '0,4', t0 + 1000, () => 0.05);
    expect(turboMerge.tierSurged).toBe(true);
    expect(turboMerge.mergedItem.tier).toBe(6);
    expect(turboMerge.luckyCoins).toBe(true);
    expect(turboMerge.coinsEarned).toBe(
      getMergeCoins(6, 1, 0, true) * TIMED_BOOSTER_LUCKY_COINS_MULT,
    );
    expect(turboMerge.scoreEarned).toBe(getMergeScore(6, 1, true));

    // tier_surge never exceeds TIMED_BOOSTER_TIER_SURGE_MAX_TIER (14)
    const cappedMerge = applyMergeOutcome(
      allActive,
      'sakura',
      TIMED_BOOSTER_TIER_SURGE_MAX_TIER,
      '0,5',
      t0 + 2000,
      () => 0.01,
    );
    expect(cappedMerge.tierSurged).toBe(false);
    expect(cappedMerge.mergedItem.tier).toBe(TIMED_BOOSTER_TIER_SURGE_MAX_TIER);

    // double_spawn spawns 2 items in 1 tap when rng < 0.30
    const spawnRes = activateGenerator(allActive, 'gen_sakura', () => 0.1, t0 + 3000);
    expect(spawnRes.ok).toBe(true);
    expect(spawnRes.event?.spawned).toHaveLength(2);
  });
});
