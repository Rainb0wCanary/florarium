import { describe, expect, it } from 'vitest';
import {
  getComboMilestoneDiamonds,
  getDiscoveryDiamonds,
  getHighTierMergeDiamonds,
  getMergeCoins,
  getMergeScore,
} from '../../config/balance';
import { getItemDisplayName, getRankInfo } from '../../config/branches';
import {
  executeBoardInteraction,
  executeDirectionalSwipe,
} from '../merge';
import { createInitialState } from '../serialization';

describe('merge engine', () => {
  it('merges identical items, awards coins, score, combo, and first-discovery diamonds', () => {
    const base = createInitialState();
    const state = {
      ...base,
      diamonds: 0,
      items: {
        '0,3': { id: 'a', branchId: 'sakura', tier: 1 },
        '0,4': { id: 'b', branchId: 'sakura', tier: 1 },
      },
    };

    const res = executeBoardInteraction(state, '0,3', '0,4', 1000);
    expect(res.ok).toBe(true);
    expect(res.event?.action).toBe('merge');
    expect(res.state.items['0,3']).toBeUndefined();
    expect(res.state.items['0,4']?.tier).toBe(2);
    expect(res.state.coins).toBe(getMergeCoins(2, 1));
    expect(res.state.currentRecordScore).toBe(getMergeScore(2, 1));
    expect(res.state.bestRecordScore).toBe(getMergeScore(2, 1));
    expect(res.state.diamonds).toBe(getDiscoveryDiamonds(2));
    expect(res.state.stats.totalMerges).toBe(1);
    expect(res.state.comboCount).toBe(1);
  });

  it('does not award discovery diamonds twice for the same branch and tier', () => {
    const base = createInitialState();
    const state = {
      ...base,
      diamonds: 0,
      discoveredItems: { 'sakura:2': true },
      items: {
        '0,3': { id: 'a', branchId: 'sakura', tier: 1 },
        '0,4': { id: 'b', branchId: 'sakura', tier: 1 },
      },
    };

    const res = executeBoardInteraction(state, '0,3', '0,4', 1000);
    expect(res.ok).toBe(true);
    expect(res.event?.discovery).toBeNull();
    expect(res.state.diamonds).toBe(0);
  });

  it('increments combo within window and swaps different items without resetting record score', () => {
    const base = createInitialState();
    const state = {
      ...base,
      items: {
        '0,3': { id: 'a', branchId: 'sakura', tier: 1 },
        '0,4': { id: 'b', branchId: 'sakura', tier: 1 },
        '1,3': { id: 'c', branchId: 'sakura', tier: 1 },
        '1,4': { id: 'd', branchId: 'sakura', tier: 1 },
        '0,5': { id: 'e', branchId: 'mint', tier: 1 },
      },
    };

    const m1 = executeDirectionalSwipe(state, '0,3', 'right', 1000);
    expect(m1.state.comboCount).toBe(1);

    const m2 = executeDirectionalSwipe(m1.state, '1,3', 'right', 2500);
    expect(m2.state.comboCount).toBe(2);
    expect(m2.state.stats.maxCombo).toBe(2);
    expect(m2.event?.scoreEarned).toBe(getMergeScore(2, 2));

    // Swap two different items
    const swap = executeBoardInteraction(m2.state, '0,4', '0,5', 99999);
    expect(swap.ok).toBe(true);
    expect(swap.event?.action).toBe('swap');
    expect(swap.state.items['0,4']?.id).toBe('e');
    expect(swap.state.items['0,5']?.tier).toBe(2);
    // Record score MUST stay untouched even after combo timeout
    expect(swap.state.currentRecordScore).toBe(m2.state.currentRecordScore);
  });

  it('supports infinite prestige ranks beyond tier 12', () => {
    expect(getRankInfo(12).rankIndex).toBe(0);
    expect(getRankInfo(13).rankIndex).toBe(1);
    expect(getRankInfo(13).rankName).toBe('Пастельный');
    expect(getRankInfo(13).hasAura).toBe(true);

    const high = getRankInfo(96);
    expect(high.rankIndex).toBe(7);
    expect(high.rankName).toContain('Сияющий');
    expect(getItemDisplayName('sakura', 13)).toContain('Пастельный');
  });

  it('awards bonus diamonds on high-tier merges and combo milestones (tier >= 3, every 10th combo)', () => {
    const base = createInitialState();
    const state = {
      ...base,
      diamonds: 0,
      discoveredItems: { 'sakura:5': true },
      comboCount: 9,
      lastMergeAt: 1000,
      items: {
        '0,3': { id: 'a', branchId: 'sakura', tier: 4 },
        '0,4': { id: 'b', branchId: 'sakura', tier: 4 },
      },
    };

    const res = executeBoardInteraction(state, '0,3', '0,4', 2000);
    expect(res.ok).toBe(true);
    const expectedBonus = getHighTierMergeDiamonds(5) + getComboMilestoneDiamonds(10, 5);
    expect(expectedBonus).toBe(2); // +1 for tier 5, +1 for combo x10
    expect(res.event?.bonusDiamonds).toBe(expectedBonus);
    expect(res.state.diamonds).toBe(expectedBonus);

    // Tier-2 merges never award combo milestone diamonds
    expect(getComboMilestoneDiamonds(10, 2)).toBe(0);
  });
});
