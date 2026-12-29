import { describe, expect, it, vi } from 'vitest';
import { toRoman } from '../../config/branches';
import { createInitialState, migrateSaveData } from '../../engine/serialization';
import {
  chooseNewerState,
  generateProfileKey,
  isValidProfileKey,
  normalizeProfileKey,
  pullSaveFromCloud,
  pushSaveToCloud,
  rotateProfileKeyInCloud,
  type CloudConfig,
} from '../cloudSync';

const TEST_CONFIG: CloudConfig = {
  url: 'https://example.supabase.co',
  anonKey: 'test-anon-key',
};

describe('cloudSync', () => {
  it('generates high-entropy keys and stays compatible with legacy keys', () => {
    const key = generateProfileKey();
    expect(key).toMatch(/^FLORA-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
    expect(isValidProfileKey(key)).toBe(true);
    // Legacy 2-segment keys remain valid
    expect(isValidProfileKey('FLORA-7K2M-9P4Q')).toBe(true);
    expect(normalizeProfileKey('  flora-7k2m-9p4q ')).toBe('FLORA-7K2M-9P4Q');
    expect(isValidProfileKey('short')).toBe(false);
    expect(isValidProfileKey('bad key!@#')).toBe(false);
    expect(isValidProfileKey('----------')).toBe(false);
    expect(isValidProfileKey('A--------A')).toBe(false);
    expect(isValidProfileKey('FLORA--AAAA--BBBB')).toBe(false);
  });

  it('resolves conflicts by choosing the newer timestamp', () => {
    const local = createInitialState();
    const remoteState = { ...createInitialState(), coins: 500 };

    expect(chooseNewerState(local, 2000, null)).toBe('local');
    expect(
      chooseNewerState(local, 1000, {
        profileKey: 'FLORA-AAAA-BBBB',
        state: remoteState,
        clientUpdatedAt: 2000,
        updatedAtIso: '2026-12-26T00:00:00Z',
      }),
    ).toBe('remote');
    expect(
      chooseNewerState(local, 3000, {
        profileKey: 'FLORA-AAAA-BBBB',
        state: remoteState,
        clientUpdatedAt: 2000,
        updatedAtIso: '2026-12-26T00:00:00Z',
      }),
    ).toBe('local');
  });

  it('pushes saves to player-save Edge Function with expected headers and payload', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        data: { client_updated_at: 5000, updated_at: '2026-12-26T01:00:00Z' },
      }),
    });
    const state = { ...createInitialState(), coins: 42 };
    const res = await pushSaveToCloud(
      'FLORA-AAAA-BBBB',
      state,
      5000,
      TEST_CONFIG,
      mockFetch as unknown as typeof fetch,
    );

    expect(res.ok).toBe(true);
    expect(mockFetch).toHaveBeenCalledTimes(1);
    const [url, init] = mockFetch.mock.calls[0];
    expect(url).toBe('https://example.supabase.co/functions/v1/player-save');
    expect(init.headers.apikey).toBe('test-anon-key');
    expect(init.headers.Authorization).toBeUndefined();
    const body = JSON.parse(init.body);
    expect(body.action).toBe('upsert');
    expect(body.profileKey).toBe('FLORA-AAAA-BBBB');

    // Legacy JWT anon key should still include Authorization: Bearer
    const jwtConfig: CloudConfig = {
      url: 'https://example.supabase.co',
      anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.payload.sig',
    };
    const jwtFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        data: { client_updated_at: 5000, updated_at: '2026-12-26T01:00:00Z' },
      }),
    });
    await pushSaveToCloud(
      'FLORA-AAAA-BBBB',
      state,
      5000,
      jwtConfig,
      jwtFetch as unknown as typeof fetch,
    );
    expect(jwtFetch.mock.calls[0][1].headers.Authorization).toBe(
      `Bearer ${jwtConfig.anonKey}`,
    );
  });

  it('pulls saves from player-save Edge Function and handles missing, rate-limited, and offline states', async () => {
    const savedState = { ...createInitialState(), coins: 777, bestRecordScore: 120 };
    const okFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        data: {
          profile_key: 'FLORA-AAAA-BBBB',
          save_version: 1,
          state_json: savedState,
          client_updated_at: 9999,
          updated_at: '2026-12-26T02:00:00Z',
        },
      }),
    });

    const found = await pullSaveFromCloud(
      'flora-aaaa-bbbb',
      TEST_CONFIG,
      okFetch as unknown as typeof fetch,
    );
    expect(found.ok).toBe(true);
    if (found.ok) {
      expect(found.data?.state.coins).toBe(777);
      expect(found.data?.clientUpdatedAt).toBe(9999);
    }

    const emptyFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ data: null }),
    });
    const missing = await pullSaveFromCloud(
      'FLORA-AAAA-CCCC',
      TEST_CONFIG,
      emptyFetch as unknown as typeof fetch,
    );
    expect(missing.ok).toBe(true);
    if (missing.ok) expect(missing.data).toBeNull();

    const rateLimitFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 429,
    });
    const limited = await pullSaveFromCloud(
      'FLORA-AAAA-BBBB',
      TEST_CONFIG,
      rateLimitFetch as unknown as typeof fetch,
    );
    expect(limited.ok).toBe(false);
    if (!limited.ok) {
      expect(limited.reason).toBe('HTTP_ERROR');
      expect(limited.message).toContain('Слишком много запросов');
    }

    const failFetch = vi.fn().mockRejectedValue(new Error('network down'));
    const offline = await pullSaveFromCloud(
      'FLORA-AAAA-BBBB',
      TEST_CONFIG,
      failFetch as unknown as typeof fetch,
    );
    expect(offline.ok).toBe(false);
    if (!offline.ok) expect(offline.reason).toBe('OFFLINE');
  });

  it('rotates profile keys atomically via player-save Edge Function', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        data: { client_updated_at: 8000, updated_at: '2026-12-26T03:00:00Z' },
      }),
    });
    const state = createInitialState();
    const res = await rotateProfileKeyInCloud(
      'FLORA-AAAA-BBBB',
      'FLORA-CCCC-DDDD-EEEE',
      state,
      8000,
      TEST_CONFIG,
      mockFetch as unknown as typeof fetch,
    );
    expect(res.ok).toBe(true);
    const body = JSON.parse(mockFetch.mock.calls[0][1].body);
    expect(body.action).toBe('rotate');
    expect(body.oldProfileKey).toBe('FLORA-AAAA-BBBB');
    expect(body.newProfileKey).toBe('FLORA-CCCC-DDDD-EEEE');

    // Reject oversized saves on client before hitting DB jsonb::text 32 KB cap
    const hugeState = {
      ...state,
      discoveredItems: Object.fromEntries(
        Array.from({ length: 1500 }, (_, i) => [`sakura_very_long_key_${i}`, true]),
      ),
    };
    const neverCalledFetch = vi.fn();
    const tooLarge = await pushSaveToCloud(
      'FLORA-AAAA-BBBB',
      hugeState,
      8000,
      TEST_CONFIG,
      neverCalledFetch as unknown as typeof fetch,
    );
    expect(tooLarge.ok).toBe(false);
    expect(neverCalledFetch).not.toHaveBeenCalled();
  });

  it('clamps extreme tiers, branch indices, and invalid cosmetics against poisoned saves', () => {
    expect(toRoman(1e12)).toBe('1000000000000');

    const base = createInitialState();
    const poisoned = {
      ...base,
      items: {
        [base.unlockedCells[0]]: {
          id: 'it_1',
          branchId: 'sakura',
          tier: 1e12,
        },
      },
      unlockedBranchIndices: [0, 999999999],
      cosmetics: {
        activeThemeId: 'evil_theme',
        activeFrameId: 'evil_frame',
        activeSparkleId: 'evil_sparkle',
        unlockedThemes: ['morning_peony', 'evil_theme'],
        unlockedFrames: ['porcelain', 'evil_frame'],
        unlockedSparkles: ['petals', 'evil_sparkle'],
      },
    };

    const safe = migrateSaveData(poisoned);
    expect(safe).not.toBeNull();
    if (safe) {
      expect(safe.items[base.unlockedCells[0]].tier).toBeLessThanOrEqual(500);
      expect(safe.unlockedBranchIndices).toEqual([0]);
      expect(safe.cosmetics.unlockedThemes).toEqual(['morning_peony']);
      expect(safe.cosmetics.unlockedFrames).toEqual(['porcelain']);
      expect(safe.cosmetics.unlockedSparkles).toEqual(['petals']);
    }
  });
});
