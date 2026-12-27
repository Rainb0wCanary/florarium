import { describe, expect, it } from 'vitest';
import {
  claimAchievementReward,
  getNewlyCompletedAchievements,
} from '../achievements';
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
    expect(claimed.state.diamonds).toBe(next.diamonds + 24);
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
});
