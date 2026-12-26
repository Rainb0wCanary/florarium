import type { GameState } from '../types/game';

export const SYNC_META_KEY = 'florarium_sync_meta_v1';
const IDB_NAME = 'florarium_db';
const IDB_VERSION = 1;
const IDB_STORE = 'kv';
const IDB_SAVE_KEY = 'save';
const IDB_META_KEY = 'meta';

export interface SyncMeta {
  profileKey: string;
  localUpdatedAt: number;
  lastSyncedAt: number;
}

function canUseIndexedDB(): boolean {
  return typeof indexedDB !== 'undefined' && indexedDB !== null;
}

function openDb(): Promise<IDBDatabase | null> {
  if (!canUseIndexedDB()) return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbGet<T>(key: string): Promise<T | null> {
  const db = await openDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(key);
      req.onsuccess = () => {
        db.close();
        resolve((req.result as T | undefined) ?? null);
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

async function idbSet(key: string, value: unknown): Promise<void> {
  const db = await openDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      store.put(value, key);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

export function loadSyncMetaSync(): SyncMeta | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SYNC_META_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SyncMeta>;
    if (typeof parsed.profileKey !== 'string' || !parsed.profileKey) return null;
    return {
      profileKey: parsed.profileKey,
      localUpdatedAt:
        typeof parsed.localUpdatedAt === 'number' && Number.isFinite(parsed.localUpdatedAt)
          ? parsed.localUpdatedAt
          : 0,
      lastSyncedAt:
        typeof parsed.lastSyncedAt === 'number' && Number.isFinite(parsed.lastSyncedAt)
          ? parsed.lastSyncedAt
          : 0,
    };
  } catch {
    return null;
  }
}

export function persistSyncMeta(meta: SyncMeta): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(SYNC_META_KEY, JSON.stringify(meta));
    } catch {
      // Ignore quota / private mode errors
    }
  }
  void idbSet(IDB_META_KEY, meta);
}

export function persistGameBackupToIdb(state: GameState): void {
  void idbSet(IDB_SAVE_KEY, state);
}

export async function loadGameBackupFromIdb(): Promise<unknown | null> {
  return idbGet<unknown>(IDB_SAVE_KEY);
}

export async function loadSyncMetaFromIdb(): Promise<SyncMeta | null> {
  return idbGet<SyncMeta>(IDB_META_KEY);
}
