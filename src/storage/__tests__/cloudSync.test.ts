import { describe, expect, it, vi } from 'vitest';
import { createInitialState } from '../../engine/serialization';
import {
  chooseNewerState,
  generateProfileKey,
  isValidProfileKey,
  normalizeProfileKey,
  pullSaveFromCloud,
  pushSaveToCloud,
  type CloudConfig,
} from '../cloudSync';

const TEST_CONFIG: CloudConfig = {
  url: 'https://example.supabase.co',
  anonKey: 'test-anon-key',
};

describe('cloudSync', () => {
  it('generates and validates readable profile keys', () => {
    const key = generateProfileKey();
    expect(key).toMatch(/^FLORA-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
    expect(isValidProfileKey(key)).toBe(true);
    expect(normalizeProfileKey('  flora-7k2m-9p4q ')).toBe('FLORA-7K2M-9P4Q');
    expect(isValidProfileKey('short')).toBe(false);
    expect(isValidProfileKey('bad key!@#')).toBe(false);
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

  it('pushes saves to Supabase RPC with expected headers and payload', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [
        { client_updated_at: 5000, updated_at: '2026-12-26T01:00:00Z' },
      ],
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
    expect(url).toBe('https://example.supabase.co/rest/v1/rpc/upsert_player_save');
    expect(init.headers.apikey).toBe('test-anon-key');
    expect(init.headers.Authorization).toBeUndefined();
    expect(JSON.parse(init.body).p_profile_key).toBe('FLORA-AAAA-BBBB');

    // Legacy JWT anon key should still include Authorization: Bearer
    const jwtConfig: CloudConfig = {
      url: 'https://example.supabase.co',
      anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.payload.sig',
    };
    const jwtFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [{ client_updated_at: 5000, updated_at: '2026-12-26T01:00:00Z' }],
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

  it('pulls saves from Supabase RPC, handles missing profile and network errors', async () => {
    const savedState = { ...createInitialState(), coins: 777, bestRecordScore: 120 };
    const okFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [
        {
          profile_key: 'FLORA-AAAA-BBBB',
          save_version: 1,
          state_json: savedState,
          client_updated_at: 9999,
          updated_at: '2026-12-26T02:00:00Z',
        },
      ],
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
      json: async () => [],
    });
    const missing = await pullSaveFromCloud(
      'FLORA-AAAA-CCCC',
      TEST_CONFIG,
      emptyFetch as unknown as typeof fetch,
    );
    expect(missing.ok).toBe(true);
    if (missing.ok) expect(missing.data).toBeNull();

    const failFetch = vi.fn().mockRejectedValue(new Error('network down'));
    const offline = await pullSaveFromCloud(
      'FLORA-AAAA-BBBB',
      TEST_CONFIG,
      failFetch as unknown as typeof fetch,
    );
    expect(offline.ok).toBe(false);
    if (!offline.ok) expect(offline.reason).toBe('OFFLINE');
  });
});
