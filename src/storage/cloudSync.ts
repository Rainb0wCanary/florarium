import { migrateSaveData } from '../engine/serialization';
import type { GameState } from '../types/game';

const PROFILE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const PROFILE_KEY_PATTERN = /^[A-Z0-9]+(-[A-Z0-9]+)*$/;
/** Leave headroom below the 32 KB Postgres jsonb::text limit (jsonb::text adds spacing). */
export const MAX_CLOUD_SAVE_BYTES = 28_000;

export interface CloudConfig {
  url: string;
  anonKey: string;
}

export function getCloudConfig(): CloudConfig | null {
  const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
  const anonKey = (
    import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
  )?.trim();
  if (!url || !anonKey) return null;
  return {
    url: url.replace(/\/+$/, ''),
    anonKey,
  };
}

export function isCloudConfigured(config: CloudConfig | null = getCloudConfig()): boolean {
  return config !== null;
}

function randomByte(): number {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const arr = new Uint8Array(1);
    crypto.getRandomValues(arr);
    return arr[0];
  }
  return Math.floor(Math.random() * 256);
}

/** Generates a readable, high-entropy (60-bit) profile key like FLORA-7K2M-9P4Q-3X8N */
export function generateProfileKey(prefix = 'FLORA'): string {
  const pick = (len: number) => {
    let out = '';
    for (let i = 0; i < len; i++) {
      out += PROFILE_ALPHABET[randomByte() % PROFILE_ALPHABET.length];
    }
    return out;
  };
  return `${prefix}-${pick(4)}-${pick(4)}-${pick(4)}`;
}

export function normalizeProfileKey(input: string): string {
  return input.trim().toUpperCase().replace(/\s+/g, '');
}

export function isValidProfileKey(input: string): boolean {
  const normalized = normalizeProfileKey(input);
  if (normalized.length < 10 || normalized.length > 32) return false;
  if (!PROFILE_KEY_PATTERN.test(normalized)) return false;
  return normalized.replace(/-/g, '').length >= 10;
}

export interface RemoteSaveRecord {
  profileKey: string;
  state: GameState;
  clientUpdatedAt: number;
  updatedAtIso: string;
}

export type CloudResult<T> =
  | { ok: true; data: T }
  | { ok: false; reason: 'NOT_CONFIGURED' | 'INVALID_KEY' | 'OFFLINE' | 'HTTP_ERROR' | 'INVALID_DATA'; message?: string };

function buildHeaders(config: CloudConfig): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    apikey: config.anonKey,
  };
  // Modern sb_publishable_* keys are not JWTs; only legacy eyJ* anon keys belong in Authorization: Bearer.
  if (config.anonKey.startsWith('eyJ')) {
    headers.Authorization = `Bearer ${config.anonKey}`;
  }
  return headers;
}

function formatHttpError(status: number): string {
  if (status === 429) return 'Слишком много запросов, подождите минуту';
  if (status === 413) return 'Сохранение слишком большое';
  if (status === 409) return 'В облаке есть более свежее сохранение — нажмите «Обновить»';
  return `Ошибка сервера (${status})`;
}

function getUtf8ByteLength(str: string): number {
  return new TextEncoder().encode(str).length;
}

function getEdgeFunctionUrl(config: CloudConfig): string {
  return `${config.url}/functions/v1/player-save`;
}

export async function pullSaveFromCloud(
  profileKey: string,
  config: CloudConfig | null = getCloudConfig(),
  fetchFn: typeof fetch = fetch,
): Promise<CloudResult<RemoteSaveRecord | null>> {
  if (!config) return { ok: false, reason: 'NOT_CONFIGURED' };
  const normalized = normalizeProfileKey(profileKey);
  if (!isValidProfileKey(normalized)) {
    return { ok: false, reason: 'INVALID_KEY', message: 'Неверный формат ключа профиля' };
  }

  try {
    const res = await fetchFn(getEdgeFunctionUrl(config), {
      method: 'POST',
      headers: buildHeaders(config),
      body: JSON.stringify({
        action: 'load',
        profileKey: normalized,
      }),
    });

    if (!res.ok) {
      return {
        ok: false,
        reason: 'HTTP_ERROR',
        message: formatHttpError(res.status),
      };
    }

    const payload: unknown = await res.json();
    const row =
      payload && typeof payload === 'object' && 'data' in payload
        ? (payload as { data: unknown }).data
        : null;

    if (!row || typeof row !== 'object') {
      return { ok: true, data: null };
    }

    const record = row as Record<string, unknown>;
    const migrated = migrateSaveData(record.state_json);
    if (!migrated) {
      return {
        ok: false,
        reason: 'INVALID_DATA',
        message: 'Повреждённые данные в облаке',
      };
    }

    const clientUpdatedAt =
      typeof record.client_updated_at === 'number' && Number.isFinite(record.client_updated_at)
        ? record.client_updated_at
        : 0;

    return {
      ok: true,
      data: {
        profileKey: normalized,
        state: migrated,
        clientUpdatedAt,
        updatedAtIso:
          typeof record.updated_at === 'string' ? record.updated_at : new Date().toISOString(),
      },
    };
  } catch {
    return { ok: false, reason: 'OFFLINE', message: 'Нет соединения с сервером' };
  }
}

export async function pushSaveToCloud(
  profileKey: string,
  state: GameState,
  clientUpdatedAt: number,
  config: CloudConfig | null = getCloudConfig(),
  fetchFn: typeof fetch = fetch,
): Promise<CloudResult<{ clientUpdatedAt: number; updatedAtIso: string }>> {
  if (!config) return { ok: false, reason: 'NOT_CONFIGURED' };
  const normalized = normalizeProfileKey(profileKey);
  if (!isValidProfileKey(normalized)) {
    return { ok: false, reason: 'INVALID_KEY', message: 'Неверный формат ключа профиля' };
  }

  try {
    const serializedBody = JSON.stringify({
      action: 'upsert',
      profileKey: normalized,
      stateJson: state,
      saveVersion: state.saveVersion,
      clientUpdatedAt: Math.max(0, Math.floor(clientUpdatedAt)),
    });
    if (getUtf8ByteLength(serializedBody) > MAX_CLOUD_SAVE_BYTES) {
      return {
        ok: false,
        reason: 'HTTP_ERROR',
        message: formatHttpError(413),
      };
    }

    const res = await fetchFn(getEdgeFunctionUrl(config), {
      method: 'POST',
      headers: buildHeaders(config),
      body: serializedBody,
    });

    if (!res.ok) {
      return {
        ok: false,
        reason: 'HTTP_ERROR',
        message: formatHttpError(res.status),
      };
    }

    const payload: unknown = await res.json();
    const first =
      payload && typeof payload === 'object' && 'data' in payload && (payload as { data: unknown }).data
        ? ((payload as { data: unknown }).data as Record<string, unknown>)
        : null;

    return {
      ok: true,
      data: {
        clientUpdatedAt:
          first && typeof first.client_updated_at === 'number'
            ? first.client_updated_at
            : clientUpdatedAt,
        updatedAtIso:
          first && typeof first.updated_at === 'string'
            ? first.updated_at
            : new Date().toISOString(),
      },
    };
  } catch {
    return { ok: false, reason: 'OFFLINE', message: 'Нет соединения с сервером' };
  }
}

export async function rotateProfileKeyInCloud(
  oldProfileKey: string,
  newProfileKey: string,
  state: GameState,
  clientUpdatedAt: number,
  config: CloudConfig | null = getCloudConfig(),
  fetchFn: typeof fetch = fetch,
): Promise<CloudResult<{ clientUpdatedAt: number; updatedAtIso: string }>> {
  if (!config) return { ok: false, reason: 'NOT_CONFIGURED' };
  const normalizedOld = normalizeProfileKey(oldProfileKey);
  const normalizedNew = normalizeProfileKey(newProfileKey);
  if (!isValidProfileKey(normalizedOld) || !isValidProfileKey(normalizedNew)) {
    return { ok: false, reason: 'INVALID_KEY', message: 'Неверный формат ключа профиля' };
  }

  try {
    const serializedBody = JSON.stringify({
      action: 'rotate',
      oldProfileKey: normalizedOld,
      newProfileKey: normalizedNew,
      stateJson: state,
      saveVersion: state.saveVersion,
      clientUpdatedAt: Math.max(0, Math.floor(clientUpdatedAt)),
    });
    if (getUtf8ByteLength(serializedBody) > MAX_CLOUD_SAVE_BYTES) {
      return {
        ok: false,
        reason: 'HTTP_ERROR',
        message: formatHttpError(413),
      };
    }

    const res = await fetchFn(getEdgeFunctionUrl(config), {
      method: 'POST',
      headers: buildHeaders(config),
      body: serializedBody,
    });

    if (!res.ok) {
      return {
        ok: false,
        reason: 'HTTP_ERROR',
        message: formatHttpError(res.status),
      };
    }

    const payload: unknown = await res.json();
    const first =
      payload && typeof payload === 'object' && 'data' in payload && (payload as { data: unknown }).data
        ? ((payload as { data: unknown }).data as Record<string, unknown>)
        : null;

    return {
      ok: true,
      data: {
        clientUpdatedAt:
          first && typeof first.client_updated_at === 'number'
            ? first.client_updated_at
            : clientUpdatedAt,
        updatedAtIso:
          first && typeof first.updated_at === 'string'
            ? first.updated_at
            : new Date().toISOString(),
      },
    };
  } catch {
    return { ok: false, reason: 'OFFLINE', message: 'Нет соединения с сервером' };
  }
}

export type LeaderboardSort = 'score' | 'merges' | 'combo';

export interface GlobalStatsSummary {
  totalPlayers: number;
  totalMerges: number;
  topRecordScore: number;
  topMaxCombo: number;
  topMaxTier: number;
}

export interface LeaderboardEntry {
  rank: number;
  name: string;
  publicTag: string;
  hasCustomName: boolean;
  bestRecordScore: number;
  totalMerges: number;
  maxCombo: number;
  maxTier: number;
  unlockedBranches: number;
  isSelf: boolean;
}

export interface LeaderboardSelfInfo {
  rank: number | null;
  name: string;
  displayName: string | null;
  publicTag: string;
  bestRecordScore: number;
  totalMerges: number;
  maxCombo: number;
  maxTier: number;
  unlockedBranches: number;
  excluded: boolean;
}

export interface GlobalLeaderboardPayload {
  globalStats: GlobalStatsSummary;
  leaderboard: LeaderboardEntry[];
  self: LeaderboardSelfInfo | null;
}

export async function fetchGlobalLeaderboard(
  profileKey: string | null,
  sort: LeaderboardSort = 'score',
  limit: number = 20,
  config: CloudConfig | null = getCloudConfig(),
  fetchFn: typeof fetch = fetch,
): Promise<CloudResult<GlobalLeaderboardPayload>> {
  if (!config) return { ok: false, reason: 'NOT_CONFIGURED' };
  const normalized = profileKey ? normalizeProfileKey(profileKey) : null;
  try {
    const res = await fetchFn(getEdgeFunctionUrl(config), {
      method: 'POST',
      headers: buildHeaders(config),
      body: JSON.stringify({
        action: 'leaderboard',
        profileKey: normalized && isValidProfileKey(normalized) ? normalized : null,
        sort,
        limit,
      }),
    });
    if (!res.ok) {
      return {
        ok: false,
        reason: 'HTTP_ERROR',
        message: formatHttpError(res.status),
      };
    }
    const payload = (await res.json()) as { data?: GlobalLeaderboardPayload };
    if (!payload?.data?.globalStats) {
      return {
        ok: false,
        reason: 'INVALID_DATA',
        message: 'Некорректный ответ сервера',
      };
    }
    return { ok: true, data: payload.data };
  } catch {
    return { ok: false, reason: 'OFFLINE', message: 'Нет соединения с сервером' };
  }
}

export async function updatePlayerDisplayName(
  profileKey: string,
  displayName: string,
  config: CloudConfig | null = getCloudConfig(),
  fetchFn: typeof fetch = fetch,
): Promise<CloudResult<{ displayName: string | null; publicTag: string }>> {
  if (!config) return { ok: false, reason: 'NOT_CONFIGURED' };
  const normalized = normalizeProfileKey(profileKey);
  if (!isValidProfileKey(normalized)) {
    return { ok: false, reason: 'INVALID_KEY', message: 'Неверный формат ключа профиля' };
  }
  try {
    const res = await fetchFn(getEdgeFunctionUrl(config), {
      method: 'POST',
      headers: buildHeaders(config),
      body: JSON.stringify({
        action: 'set_name',
        profileKey: normalized,
        displayName: displayName.trim().slice(0, 20),
      }),
    });
    if (!res.ok) {
      return {
        ok: false,
        reason: 'HTTP_ERROR',
        message:
          res.status === 404
            ? 'Сначала синхронизируйте сохранение в облаке'
            : formatHttpError(res.status),
      };
    }
    const payload = (await res.json()) as {
      data?: { displayName: string | null; publicTag: string };
    };
    if (!payload?.data) {
      return {
        ok: false,
        reason: 'INVALID_DATA',
        message: 'Некорректный ответ сервера',
      };
    }
    return { ok: true, data: payload.data };
  } catch {
    return { ok: false, reason: 'OFFLINE', message: 'Нет соединения с сервером' };
  }
}

export function chooseNewerState(
  localState: GameState,
  localUpdatedAt: number,
  remote: RemoteSaveRecord | null,
): 'local' | 'remote' | 'equal' {
  if (!remote) return 'local';
  if (remote.clientUpdatedAt > localUpdatedAt) return 'remote';
  if (localUpdatedAt > remote.clientUpdatedAt) return 'local';
  // Tie-breaker: keep whichever has strictly higher progress
  if (remote.state.stats.totalMerges > localState.stats.totalMerges) return 'remote';
  if (remote.state.bestRecordScore > localState.bestRecordScore) return 'remote';
  return 'equal';
}
