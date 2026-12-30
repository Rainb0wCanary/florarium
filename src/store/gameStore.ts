import { create } from 'zustand';
import { soundEngine } from '../audio/soundEngine';
import { formatCompact } from '../utils/format';
import { STORAGE_KEY, getTimedBoosterConfig } from '../config/balance';
import { getBranchDefinition, getItemDisplayName } from '../config/branches';
import { SPARKLE_STYLES, getThemeDefinition } from '../config/themes';
import {
  activateGenerator,
  buyDiamondBlessUpgrade,
  buyDiamondCoinChest,
  buyDiamondHighSpawn,
  buyDiamondUpgrade,
  buyGenerator,
  buyTimedBooster,
  claimAchievementReward,
  createInitialState,
  deleteBoardItem,
  deletePocketItem,
  deployStoredGenerator,
  exchangeCoinsForDiamonds,
  exchangeDiamondsForCoins,
  type DiamondUpgradeKind,
  executeBoardInteraction,
  executeDirectionalSwipe,
  exportSaveString,
  getNewlyCompletedAchievements,
  importSaveString,
  isAchievementCompleted,
  migrateSaveData,
  moveBoardItemToPocket,
  moveGenerator,
  movePocketItemToBoard,
  placePendingGenerator,
  selectOrBuyFrame,
  selectOrBuySparkle,
  selectOrBuyTheme,
  storeGenerator,
  unlockCellForDiamonds,
  unlockPocketSlot,
  upgradeGeneratorCrit,
  upgradeGeneratorMinTier,
} from '../engine';
import { ACHIEVEMENTS } from '../config/achievements';
import {
  chooseNewerState,
  generateProfileKey,
  isCloudConfigured,
  isValidProfileKey,
  normalizeProfileKey,
  pullSaveFromCloud,
  pushSaveToCloud,
  rotateProfileKeyInCloud,
} from '../storage/cloudSync';
import {
  loadGameBackupFromIdb,
  loadSyncMetaFromIdb,
  loadSyncMetaSync,
  persistBothToIdb,
  persistSyncMeta,
  type SyncMeta,
} from '../storage/localDb';
import type {
  AchievementDefinition,
  CellKey,
  DeleteTarget,
  EngineDirection,
  FrameStyleId,
  GameState,
  SparkleStyleId,
  ThemeId,
  TimedBoosterId,
} from '../types/game';

export type SyncStatus =
  | 'disabled'
  | 'idle'
  | 'syncing'
  | 'synced'
  | 'offline'
  | 'error';

export type ModalType =
  | 'shop'
  | 'collection'
  | 'achievements'
  | 'themes'
  | 'settings'
  | 'global_stats'
  | null;

export interface ToastMessage {
  id: string;
  text: string;
  tone?: 'info' | 'success' | 'gold' | 'danger';
  actionModal?: ModalType;
}

export interface FloatingEffect {
  id: string;
  cellKey: CellKey;
  coins?: number;
  diamonds?: number;
  combo?: number;
  isCrit?: boolean;
  isNewBest?: boolean;
  sparkleColors?: string[];
  kind: 'merge' | 'crit' | 'unlock';
}

export interface GameStore {
  game: GameState;
  activeModal: ModalType;
  shopTab: 'generators' | 'diamonds';
  selectedCellKey: CellKey | null;
  selectedPocketIndex: number | null;
  movingGeneratorId: string | null;
  pendingUnlockCellKey: CellKey | null;
  confirmDeleteTarget: DeleteTarget | null;
  wobblingGeneratorId: string | null;
  spawnWaveDelays: Record<string, number>;
  floatingEffects: FloatingEffect[];
  toasts: ToastMessage[];
  lastMergePopCell: CellKey | null;

  // Cloud sync state
  cloudConfigured: boolean;
  profileKey: string;
  syncStatus: SyncStatus;
  lastSyncedAt: number;
  syncError: string | null;

  // UI controls
  setActiveModal: (modal: ModalType) => void;
  setShopTab: (tab: 'generators' | 'diamonds') => void;
  openDiamondShop: () => void;
  setSelectedCellKey: (key: CellKey | null) => void;
  setSelectedPocketIndex: (idx: number | null) => void;
  setMovingGeneratorId: (id: string | null) => void;
  setPendingUnlockCellKey: (key: CellKey | null) => void;
  requestDelete: (target: DeleteTarget) => void;
  cancelDelete: () => void;
  dismissToast: (id: string) => void;
  pushToast: (
    text: string,
    tone?: ToastMessage['tone'],
    actionModal?: ModalType,
  ) => void;
  toggleSound: () => void;
  toggleHighlightPairs: () => void;
  toggleCompactNumbers: () => void;
  setBoardEdgePadding: (px: number) => void;

  // Game actions
  placeGeneratorAt: (cellKey: CellKey) => void;
  relocateGeneratorTo: (generatorId: string, cellKey: CellKey) => void;
  tapGenerator: (generatorId: string) => void;
  interactBoard: (fromKey: CellKey, toKey: CellKey) => boolean;
  swipeBoard: (fromKey: CellKey, dir: EngineDirection) => boolean;
  buyCell: (cellKey: CellKey) => boolean;
  confirmDelete: () => void;
  buyNewGenerator: (branchIndex: number) => boolean;
  exchangeDiamonds: () => boolean;
  exchangeDiamondsToCoins: () => boolean;
  purchaseDiamondUpgrade: (kind: DiamondUpgradeKind) => boolean;
  purchaseCoinChest: () => boolean;
  purchaseHighSpawn: () => boolean;
  purchaseBlessUpgrade: () => boolean;
  purchaseTimedBooster: (boosterId: TimedBoosterId) => boolean;
  upgradeCrit: (generatorId: string) => void;
  upgradeMinTier: (generatorId: string) => void;
  storeGeneratorToShelf: (generatorId: string) => boolean;
  deployGeneratorFromShelf: (generatorId: string) => boolean;
  unlockPocket: (slotIndex: number) => void;
  storeItemInPocket: (cellKey: CellKey, slotIndex: number) => boolean;
  movePocketToBoard: (slotIndex: number, targetCellKey: CellKey) => boolean;
  claimAchievement: (achievementId: string) => void;
  claimAllAchievements: () => void;
  chooseTheme: (themeId: ThemeId) => void;
  chooseFrame: (frameId: FrameStyleId) => void;
  chooseSparkle: (sparkleId: SparkleStyleId) => void;
  getExportCode: () => string;
  applyImportCode: (code: string) => { ok: boolean; error?: string };
  initCloudSync: () => Promise<void>;
  syncNow: () => Promise<void>;
  connectProfileKey: (rawKey: string) => Promise<{ ok: boolean; error?: string }>;
  regenerateProfileKey: () => Promise<{ ok: boolean; error?: string }>;
  resetAllProgress: () => void;
}

function getOrCreateInitialMeta(): SyncMeta {
  const existing = loadSyncMetaSync();
  if (existing && isValidProfileKey(existing.profileKey)) {
    return existing;
  }
  const fresh: SyncMeta = {
    profileKey: generateProfileKey(),
    localUpdatedAt: Date.now(),
    lastSyncedAt: 0,
  };
  persistSyncMeta(fresh);
  return fresh;
}

function hasLocalStorageSave(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return Boolean(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return false;
  }
}

function loadSavedState(): GameState {
  if (typeof window === 'undefined') return createInitialState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed: unknown = JSON.parse(raw);
    return migrateSaveData(parsed) ?? createInitialState();
  } catch {
    return createInitialState();
  }
}

let pendingLocalSave: { state: GameState; updatedAt: number } | null = null;
let localSaveTimer: number | null = null;
let idbSaveTimer: number | null = null;

function writeLocalStorageNow(state: GameState, updatedAt: number): SyncMeta {
  const currentMeta = getOrCreateInitialMeta();
  const nextMeta: SyncMeta = {
    ...currentMeta,
    localUpdatedAt: updatedAt,
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      window.localStorage.setItem('florarium_sync_meta_v1', JSON.stringify(nextMeta));
    } catch {
      // Storage quota or private mode fallback
    }
  }
  return nextMeta;
}

function flushLocalPersistence(): void {
  if (localSaveTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(localSaveTimer);
    localSaveTimer = null;
  }
  if (idbSaveTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(idbSaveTimer);
    idbSaveTimer = null;
  }
  if (!pendingLocalSave) return;
  const { state, updatedAt } = pendingLocalSave;
  pendingLocalSave = null;
  const meta = writeLocalStorageNow(state, updatedAt);
  void persistBothToIdb(state, meta);
}

/** Immediate save for critical actions (import/reset/cloud sync). */
function persistState(state: GameState, updatedAt = Date.now()): void {
  pendingLocalSave = null;
  if (localSaveTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(localSaveTimer);
    localSaveTimer = null;
  }
  if (idbSaveTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(idbSaveTimer);
    idbSaveTimer = null;
  }
  const meta = writeLocalStorageNow(state, updatedAt);
  void persistBothToIdb(state, meta);
}

/** Debounced local save to keep rapid merge streaks silky at 60 fps. */
function schedulePersistState(state: GameState, updatedAt = Date.now()): void {
  if (typeof window === 'undefined') return;
  pendingLocalSave = { state, updatedAt };

  if (localSaveTimer !== null) {
    window.clearTimeout(localSaveTimer);
  }
  localSaveTimer = window.setTimeout(() => {
    localSaveTimer = null;
    if (!pendingLocalSave) return;
    writeLocalStorageNow(pendingLocalSave.state, pendingLocalSave.updatedAt);
  }, 250);

  if (idbSaveTimer !== null) {
    window.clearTimeout(idbSaveTimer);
  }
  idbSaveTimer = window.setTimeout(() => {
    idbSaveTimer = null;
    if (!pendingLocalSave) return;
    const { state: s, updatedAt: ts } = pendingLocalSave;
    pendingLocalSave = null;
    const meta = writeLocalStorageNow(s, ts);
    void persistBothToIdb(s, meta);
  }, 700);
}

export function applyThemeToDocument(themeId: ThemeId): void {
  if (typeof document === 'undefined') return;
  const theme = getThemeDefinition(themeId);
  const root = document.documentElement;
  for (const [k, v] of Object.entries(theme.vars)) {
    root.style.setProperty(k, v);
  }
  root.style.backgroundColor = theme.themeColor;
  root.style.colorScheme = theme.isDark ? 'dark' : 'light';
  if (document.body) {
    document.body.style.backgroundColor = theme.themeColor;
  }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', theme.themeColor);
  }
  const statusBarMeta = document.querySelector(
    'meta[name="apple-mobile-web-app-status-bar-style"]',
  );
  if (statusBarMeta) {
    statusBarMeta.setAttribute('content', 'default');
  }
}

let fxCounter = 1;
const nextFxId = (prefix: string) => `${prefix}_${fxCounter++}`;

const initialHadLocalSave = hasLocalStorageSave();
const initialGame = loadSavedState();
const initialMeta = getOrCreateInitialMeta();
const cloudEnabledAtBoot = isCloudConfigured();
soundEngine.setEnabled(initialGame.soundEnabled);
applyThemeToDocument(initialGame.cosmetics.activeThemeId);

let syncTimer: number | null = null;
let cloudListenersAttached = false;
let cloudInitStarted = false;
let pendingKeyRotation: { oldKey: string; newKey: string; ts: number } | null = null;

export const useGameStore = create<GameStore>((set, get) => {
  const pushToast = (
    text: string,
    tone: ToastMessage['tone'] = 'info',
    actionModal?: ModalType,
  ) => {
    const id = nextFxId('toast');
    set((s) => ({
      toasts: [...s.toasts.slice(-2), { id, text, tone, actionModal }],
    }));
    window.setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 3200);
  };

  const pushFloating = (fx: Omit<FloatingEffect, 'id'>) => {
    const id = nextFxId('fx');
    set((s) => ({
      floatingEffects: [...s.floatingEffects.slice(-10), { ...fx, id }],
    }));
    window.setTimeout(() => {
      set((s) => ({
        floatingEffects: s.floatingEffects.filter((f) => f.id !== id),
      }));
    }, 1050);
  };

  const notifyNewAchievements = (prev: GameState, next: GameState) => {
    const newly: AchievementDefinition[] = getNewlyCompletedAchievements(prev, next);
    if (newly.length > 0) {
      soundEngine.playAchievement();
      for (const ach of newly) {
        pushToast(`Достижение: ${ach.title}`, 'gold', 'achievements');
      }
    }
  };

  const applyLoadedGame = (next: GameState, updatedAt: number) => {
    soundEngine.setEnabled(next.soundEnabled);
    applyThemeToDocument(next.cosmetics.activeThemeId);
    persistState(next, updatedAt);
    set({
      game: next,
      selectedCellKey: null,
      selectedPocketIndex: null,
      movingGeneratorId: null,
      pendingUnlockCellKey: null,
      confirmDeleteTarget: null,
    });
  };

  const pushCurrentToCloud = async (updatedAtOverride?: number) => {
    flushLocalPersistence();
    if (!isCloudConfigured()) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      set({ syncStatus: 'offline', syncError: null });
      return;
    }

    const meta = getOrCreateInitialMeta();
    const clientTs = updatedAtOverride ?? Math.max(meta.localUpdatedAt, Date.now());
    const state = get().game;

    set({ syncStatus: 'syncing', syncError: null });
    const res = await pushSaveToCloud(get().profileKey, state, clientTs);

    if (res.ok) {
      const syncedAt = Date.now();
      persistSyncMeta({
        profileKey: get().profileKey,
        localUpdatedAt: res.data.clientUpdatedAt,
        lastSyncedAt: syncedAt,
      });
      set({
        syncStatus: 'synced',
        lastSyncedAt: syncedAt,
        syncError: null,
      });
    } else if (res.reason === 'OFFLINE') {
      set({ syncStatus: 'offline', syncError: null });
    } else {
      set({ syncStatus: 'error', syncError: res.message ?? 'Ошибка синхронизации' });
    }
  };

  const scheduleCloudPush = () => {
    if (!isCloudConfigured() || typeof window === 'undefined') return;
    if (syncTimer !== null) {
      window.clearTimeout(syncTimer);
    }
    syncTimer = window.setTimeout(() => {
      syncTimer = null;
      void pushCurrentToCloud();
    }, 2500);
  };

  const commitState = (next: GameState) => {
    const prev = get().game;
    schedulePersistState(next, Date.now());
    if (next.cosmetics.activeThemeId !== prev.cosmetics.activeThemeId) {
      applyThemeToDocument(next.cosmetics.activeThemeId);
    }
    set({ game: next });
    notifyNewAchievements(prev, next);
    scheduleCloudPush();
  };

  const getSparkleColors = (state: GameState): string[] => {
    const def = SPARKLE_STYLES.find((s) => s.id === state.cosmetics.activeSparkleId);
    return def?.colors ?? SPARKLE_STYLES[0].colors;
  };

  const handleMergeFeedback = (
    cellKey: CellKey,
    next: GameState,
    mergedTier: number,
    coinsEarned?: number,
    comboCount?: number,
    newBest?: boolean,
    discovery?: { branchId: string; tier: number; diamondsAwarded: number } | null,
    bonusDiamonds?: number,
  ) => {
    soundEngine.playMerge(comboCount ?? 1, mergedTier);
    set({ lastMergePopCell: cellKey });
    window.setTimeout(() => {
      if (get().lastMergePopCell === cellKey) {
        set({ lastMergePopCell: null });
      }
    }, 340);

    const totalDiamonds = (discovery?.diamondsAwarded ?? 0) + (bonusDiamonds ?? 0);

    pushFloating({
      cellKey,
      kind: 'merge',
      coins: coinsEarned,
      diamonds: totalDiamonds > 0 ? totalDiamonds : undefined,
      combo: comboCount && comboCount >= 2 ? comboCount : undefined,
      isNewBest: newBest,
      sparkleColors: getSparkleColors(next),
    });

    if (discovery) {
      soundEngine.playDiscovery();
      const name = getItemDisplayName(discovery.branchId, discovery.tier);
      pushToast(`Открыто: ${name} (+${discovery.diamondsAwarded} 💎)`, 'gold', 'collection');
    }
  };

  return {
    game: initialGame,
    activeModal: null,
    selectedCellKey: null,
    selectedPocketIndex: null,
    movingGeneratorId: null,
    pendingUnlockCellKey: null,
    confirmDeleteTarget: null,
    wobblingGeneratorId: null,
    spawnWaveDelays: {},
    floatingEffects: [],
    toasts: [],
    lastMergePopCell: null,
    shopTab: 'generators',
    cloudConfigured: cloudEnabledAtBoot,
    profileKey: initialMeta.profileKey,
    syncStatus: cloudEnabledAtBoot ? 'idle' : 'disabled',
    lastSyncedAt: initialMeta.lastSyncedAt,
    syncError: null,

    setActiveModal: (modal) =>
      set({
        activeModal: modal,
        pendingUnlockCellKey: null,
      }),
    setShopTab: (tab) => set({ shopTab: tab }),
    openDiamondShop: () =>
      set({
        activeModal: 'shop',
        shopTab: 'diamonds',
        pendingUnlockCellKey: null,
      }),
    setSelectedCellKey: (key) =>
      set({ selectedCellKey: key, selectedPocketIndex: null }),
    setSelectedPocketIndex: (idx) =>
      set({ selectedPocketIndex: idx, selectedCellKey: null }),
    setMovingGeneratorId: (id) =>
      set({
        movingGeneratorId: id,
        selectedCellKey: null,
        selectedPocketIndex: null,
        pendingUnlockCellKey: null,
      }),
    setPendingUnlockCellKey: (key) =>
      set({ pendingUnlockCellKey: key, selectedCellKey: null }),
    requestDelete: (target) => {
      const state = get().game;
      if (target.kind === 'board') {
        if (!state.items[target.cellKey]) return;
      } else {
        if (!state.pockets[target.slotIndex]?.item) return;
      }
      set({ confirmDeleteTarget: target, pendingUnlockCellKey: null });
    },
    cancelDelete: () => set({ confirmDeleteTarget: null }),
    dismissToast: (id) =>
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
    pushToast,
    toggleSound: () => {
      const next = { ...get().game, soundEnabled: !get().game.soundEnabled };
      soundEngine.setEnabled(next.soundEnabled);
      if (next.soundEnabled) soundEngine.playTap();
      persistState(next);
      set({ game: next });
    },

    toggleHighlightPairs: () => {
      soundEngine.unlock();
      const next = {
        ...get().game,
        highlightPairsEnabled: !get().game.highlightPairsEnabled,
      };
      soundEngine.playTap();
      set({ game: next });
      schedulePersistState(next);
    },

    toggleCompactNumbers: () => {
      soundEngine.unlock();
      const next = {
        ...get().game,
        compactNumbersEnabled: !(get().game.compactNumbersEnabled ?? true),
      };
      soundEngine.playTap();
      set({ game: next });
      schedulePersistState(next);
    },

    setBoardEdgePadding: (px) => {
      const clamped = Math.min(48, Math.max(8, Math.round(px)));
      if (get().game.boardEdgePadding === clamped) return;
      const next = { ...get().game, boardEdgePadding: clamped };
      set({ game: next });
      schedulePersistState(next);
    },

    placeGeneratorAt: (cellKey) => {
      soundEngine.unlock();
      const res = placePendingGenerator(get().game, cellKey);
      if (!res.ok) return;
      soundEngine.playUnlock();
      commitState(res.state);
      const branch = getBranchDefinition(res.event!.generator.branchId);
      pushToast(`Генератор «${branch.shortName}» установлен`, 'success');
    },

    relocateGeneratorTo: (generatorId, cellKey) => {
      soundEngine.unlock();
      const res = moveGenerator(get().game, generatorId, cellKey);
      if (!res.ok) return;
      soundEngine.playSwap();
      commitState(res.state);
      set({ movingGeneratorId: null });
    },

    tapGenerator: (generatorId) => {
      soundEngine.unlock();
      const res = activateGenerator(get().game, generatorId);
      if (!res.ok || !res.event) return;

      if (res.event.boardFull) {
        soundEngine.playBoardFull();
        set({ wobblingGeneratorId: generatorId });
        pushToast('На поле нет свободных клеток', 'info');
        window.setTimeout(() => {
          if (get().wobblingGeneratorId === generatorId) {
            set({ wobblingGeneratorId: null });
          }
        }, 420);
        return;
      }

      const delays: Record<string, number> = {};
      let hasCrit = false;
      let firstDiscovery: {
        branchId: string;
        tier: number;
        diamondsAwarded: number;
        cellKey?: CellKey;
      } | null = null;
      let totalDiscoveryDiamonds = 0;

      res.event.spawned.forEach((entry, idx) => {
        delays[entry.item.id] = idx * 45;
        if (entry.isCrit) {
          hasCrit = true;
          pushFloating({
            cellKey: entry.cellKey,
            kind: 'crit',
            isCrit: true,
            sparkleColors: ['#FFE89E', '#FFFFFF', '#F7C96A'],
          });
        }
        if (entry.discovery) {
          totalDiscoveryDiamonds += entry.discovery.diamondsAwarded;
          if (!firstDiscovery) firstDiscovery = entry.discovery;
        }
      });

      soundEngine.playSpawnWave(res.event.spawned.length, hasCrit);
      set({ spawnWaveDelays: delays });
      commitState(res.state);

      if (firstDiscovery) {
        soundEngine.playDiscovery();
        const disc = firstDiscovery as {
          branchId: string;
          tier: number;
          diamondsAwarded: number;
          cellKey?: CellKey;
        };
        pushToast(
          `Открыт новый предмет (+${totalDiscoveryDiamonds} 💎)`,
          'gold',
          'collection',
        );
        pushFloating({
          cellKey: disc.cellKey ?? res.event.spawned[0].cellKey,
          kind: 'unlock',
          diamonds: totalDiscoveryDiamonds,
          sparkleColors: getSparkleColors(res.state),
        });
      }

      const clearDelay = Math.max(650, res.event.spawned.length * 45 + 350);
      window.setTimeout(() => {
        set({ spawnWaveDelays: {} });
      }, clearDelay);
    },

    interactBoard: (fromKey, toKey) => {
      soundEngine.unlock();
      const res = executeBoardInteraction(get().game, fromKey, toKey);
      if (!res.ok || !res.event) return false;

      commitState(res.state);
      set({ selectedCellKey: null, selectedPocketIndex: null });

      if (res.event.action === 'merge') {
        handleMergeFeedback(
          res.event.toKey,
          res.state,
          res.event.mergedItem?.tier ?? 1,
          res.event.coinsEarned,
          res.event.comboCount,
          res.event.newBest,
          res.event.discovery,
          res.event.bonusDiamonds,
        );
      } else {
        soundEngine.playSwap();
      }
      return true;
    },

    swipeBoard: (fromKey, dir) => {
      soundEngine.unlock();
      const res = executeDirectionalSwipe(get().game, fromKey, dir);
      if (!res.ok || !res.event) return false;

      commitState(res.state);
      set({ selectedCellKey: null, selectedPocketIndex: null });

      if (res.event.action === 'merge') {
        handleMergeFeedback(
          res.event.toKey,
          res.state,
          res.event.mergedItem?.tier ?? 1,
          res.event.coinsEarned,
          res.event.comboCount,
          res.event.newBest,
          res.event.discovery,
          res.event.bonusDiamonds,
        );
      } else {
        soundEngine.playSwap();
      }
      return true;
    },

    buyCell: (cellKey) => {
      soundEngine.unlock();
      const res = unlockCellForDiamonds(get().game, cellKey);
      if (!res.ok) {
        if (res.reason === 'NOT_ENOUGH_DIAMONDS') {
          pushToast('Недостаточно алмазов', 'info');
        }
        return false;
      }
      soundEngine.playUnlock();
      commitState(res.state);
      set({ pendingUnlockCellKey: null });
      pushFloating({
        cellKey,
        kind: 'unlock',
        sparkleColors: getSparkleColors(res.state),
      });
      return true;
    },

    confirmDelete: () => {
      soundEngine.unlock();
      const target = get().confirmDeleteTarget;
      if (!target) return;

      const res =
        target.kind === 'board'
          ? deleteBoardItem(get().game, target.cellKey)
          : deletePocketItem(get().game, target.slotIndex);

      if (!res.ok) {
        set({ confirmDeleteTarget: null });
        if (res.reason === 'CANNOT_DELETE_GENERATOR') {
          pushToast('Генератор нельзя удалить', 'info');
        }
        return;
      }

      soundEngine.playDelete();
      commitState(res.state);
      set({
        confirmDeleteTarget: null,
        selectedCellKey: null,
        selectedPocketIndex: null,
      });
      pushToast('Предмет удалён, шкала рекорда сброшена', 'danger');
    },

    buyNewGenerator: (branchIndex) => {
      soundEngine.unlock();
      const res = buyGenerator(get().game, branchIndex);
      if (!res.ok) {
        if (res.reason === 'NOT_ENOUGH_COINS') {
          pushToast('Недостаточно монет', 'info');
        } else if (res.reason === 'PENDING_GENERATOR_EXISTS') {
          pushToast('Сначала разместите полученный генератор на поле', 'info');
        }
        return false;
      }
      soundEngine.playAchievement();
      commitState(res.state);
      set({ activeModal: null });
      const branch = getBranchDefinition(res.event!.branchId);
      const added = res.event!.bonusCellsAdded.length;
      const bonusDiamonds = res.event!.bonusDiamonds;
      pushToast(
        `«${branch.shortName}» открыт! +${added} клетки и +${bonusDiamonds} 💎`,
        'success',
      );
      return true;
    },

    exchangeDiamonds: () => {
      soundEngine.unlock();
      const res = exchangeCoinsForDiamonds(get().game);
      if (!res.ok || !res.event) {
        if (res.reason === 'NOT_ENOUGH_COINS') {
          pushToast('Недостаточно монет для обмена', 'info');
        }
        return false;
      }
      soundEngine.playDiscovery();
      commitState(res.state);
      pushToast(`Обмен: +${res.event.diamondsGained} 💎`, 'gold');
      return true;
    },

    exchangeDiamondsToCoins: () => {
      soundEngine.unlock();
      const res = exchangeDiamondsForCoins(get().game);
      if (!res.ok || !res.event) {
        if (res.reason === 'NOT_ENOUGH_DIAMONDS') {
          pushToast('Недостаточно алмазов для обмена', 'info');
        }
        return false;
      }
      soundEngine.playDiscovery();
      commitState(res.state);
      pushToast(
        `Обмен: +${formatCompact(res.event.coinsGained, res.state.compactNumbersEnabled ?? true)} 🪙`,
        'gold',
      );
      return true;
    },

    purchaseDiamondUpgrade: (kind) => {
      soundEngine.unlock();
      const res = buyDiamondUpgrade(get().game, kind);
      if (!res.ok || !res.event) {
        if (res.reason === 'NOT_ENOUGH_DIAMONDS') {
          pushToast('Недостаточно алмазов', 'info');
        }
        return false;
      }
      soundEngine.playUnlock();
      commitState(res.state);
      const label =
        kind === 'coinBoost'
          ? `Золотое цветение: ур. ${res.event.newLevel}`
          : kind === 'comboTime'
            ? `Вечный огонёк: ур. ${res.event.newLevel}`
            : `Дар фортуны: ур. ${res.event.newLevel}`;
      pushToast(label, 'gold');
      return true;
    },

    purchaseCoinChest: () => {
      soundEngine.unlock();
      const res = buyDiamondCoinChest(get().game);
      if (!res.ok || !res.event) {
        if (res.reason === 'NOT_ENOUGH_DIAMONDS') {
          pushToast('Недостаточно алмазов', 'info');
        }
        return false;
      }
      soundEngine.playDiscovery();
      commitState(res.state);
      pushToast(
        `Сундук монет: +${formatCompact(res.event.coinsAwarded, res.state.compactNumbersEnabled ?? true)} 🪙`,
        'gold',
      );
      return true;
    },

    purchaseHighSpawn: () => {
      soundEngine.unlock();
      const res = buyDiamondHighSpawn(get().game);
      if (!res.ok || !res.event) {
        if (res.reason === 'NOT_ENOUGH_DIAMONDS') {
          pushToast('Недостаточно алмазов', 'info');
        } else if (res.reason === 'BOARD_FULL') {
          pushToast('Нет свободных клеток на поле', 'info');
        }
        return false;
      }
      soundEngine.playDiscovery();
      commitState(res.state);
      const itemName = getItemDisplayName(res.event.item.branchId, res.event.item.tier);
      pushToast(`Звёздный дождь: ${itemName}!`, 'gold');
      if (res.event.discovery) {
        pushToast(
          `Новое открытие: ${itemName} (+${res.event.discovery.diamondsAwarded} 💎)`,
          'gold',
        );
      }
      set({ activeModal: null });
      return true;
    },

    purchaseBlessUpgrade: () => {
      soundEngine.unlock();
      const res = buyDiamondBlessUpgrade(get().game);
      if (!res.ok || !res.event) {
        if (res.reason === 'NOT_ENOUGH_DIAMONDS') {
          pushToast('Недостаточно алмазов', 'info');
        } else if (res.reason === 'NO_ITEMS_ON_BOARD') {
          pushToast('На поле пока нет предметов для улучшения', 'info');
        }
        return false;
      }
      soundEngine.playAchievement();
      commitState(res.state);
      const itemName = getItemDisplayName(res.event.item.branchId, res.event.item.tier);
      pushToast(`Благословение сада: ${itemName}!`, 'gold');
      if (res.event.discovery) {
        pushToast(
          `Новое открытие: ${itemName} (+${res.event.discovery.diamondsAwarded} 💎)`,
          'gold',
        );
      }
      set({ activeModal: null });
      return true;
    },

    purchaseTimedBooster: (boosterId) => {
      soundEngine.unlock();
      const res = buyTimedBooster(get().game, boosterId);
      if (!res.ok || !res.event) {
        if (res.reason === 'BOOSTER_ALREADY_ACTIVE') {
          pushToast('Этот бустер уже активен', 'info');
        } else if (res.reason === 'NOT_ENOUGH_DIAMONDS') {
          pushToast('Недостаточно алмазов', 'info');
        }
        return false;
      }
      soundEngine.playUnlock();
      commitState(res.state);
      const cfg = getTimedBoosterConfig(boosterId);
      pushToast(`${cfg.title}: активен 5 мин!`, 'gold');
      return true;
    },

    upgradeCrit: (generatorId) => {
      soundEngine.unlock();
      const res = upgradeGeneratorCrit(get().game, generatorId);
      if (!res.ok) return;
      soundEngine.playUnlock();
      commitState(res.state);
      pushToast('Шанс крит-спавна повышен', 'success');
    },

    upgradeMinTier: (generatorId) => {
      soundEngine.unlock();
      const res = upgradeGeneratorMinTier(get().game, generatorId);
      if (!res.ok) return;
      soundEngine.playUnlock();
      commitState(res.state);
      pushToast('Минимальный тир повышен', 'success');
    },

    storeGeneratorToShelf: (generatorId) => {
      soundEngine.unlock();
      const res = storeGenerator(get().game, generatorId);
      if (!res.ok || !res.event) {
        if (res.reason === 'LAST_GENERATOR_ON_BOARD') {
          pushToast('На поле должен остаться хотя бы один генератор', 'info');
        }
        return false;
      }
      soundEngine.playTap();
      commitState(res.state);
      const branch = getBranchDefinition(res.event.branchId);
      const details: string[] = [];
      if (res.event.storedHighCount > 0) {
        details.push(`сохранено редких: ${res.event.storedHighCount}`);
      }
      if (res.event.deletedLowCount > 0) {
        details.push(`убрано мелких: ${res.event.deletedLowCount}`);
      }
      pushToast(
        details.length > 0
          ? `«${branch.shortName}» на складе (${details.join(', ')})`
          : `«${branch.shortName}» убран на склад (прокачка сохранена)`,
        'info',
      );
      return true;
    },

    deployGeneratorFromShelf: (generatorId) => {
      soundEngine.unlock();
      const current = get().game;
      const res = deployStoredGenerator(current, generatorId);
      if (!res.ok || !res.event) {
        if (res.reason === 'BOARD_FULL') {
          pushToast('Освободите клетку на поле, чтобы выставить генератор', 'info');
        } else if (res.reason === 'NOT_ENOUGH_SPACE') {
          const stored = (current.storedGenerators ?? []).find(
            (g) => g.id === generatorId,
          );
          const itemsCount = stored?.storedItems?.length ?? 0;
          pushToast(
            `Нужно ${1 + itemsCount} своб. клеток (генератор + ${itemsCount} редк. предм.)`,
            'info',
          );
        }
        return false;
      }
      soundEngine.playUnlock();
      commitState(res.state);
      const branch = getBranchDefinition(res.event.generator.branchId);
      pushToast(
        res.event.restoredItemsCount > 0
          ? `«${branch.shortName}» и ${res.event.restoredItemsCount} редк. предм. возвращены!`
          : `«${branch.shortName}» возвращён на поле!`,
        'success',
      );
      return true;
    },

    unlockPocket: (slotIndex) => {
      soundEngine.unlock();
      const res = unlockPocketSlot(get().game, slotIndex);
      if (!res.ok) {
        if (res.reason === 'NOT_ENOUGH_DIAMONDS') {
          pushToast('Недостаточно алмазов для кармашка', 'info');
        }
        return;
      }
      soundEngine.playUnlock();
      commitState(res.state);
      pushToast('Слот резерва открыт', 'success');
    },

    storeItemInPocket: (cellKey, slotIndex) => {
      soundEngine.unlock();
      const res = moveBoardItemToPocket(get().game, cellKey, slotIndex);
      if (!res.ok || !res.event) return false;
      commitState(res.state);
      set({ selectedCellKey: null, selectedPocketIndex: null });
      if (res.event.action === 'merge') {
        handleMergeFeedback(
          res.event.cellKey,
          res.state,
          res.event.mergedItem?.tier ?? 1,
          res.event.coinsEarned,
          res.event.comboCount,
          res.event.newBest,
          res.event.discovery,
          res.event.bonusDiamonds,
        );
      } else {
        soundEngine.playSwap();
      }
      return true;
    },

    movePocketToBoard: (slotIndex, targetCellKey) => {
      soundEngine.unlock();
      const res = movePocketItemToBoard(get().game, slotIndex, targetCellKey);
      if (!res.ok || !res.event) return false;
      commitState(res.state);
      set({ selectedCellKey: null, selectedPocketIndex: null });
      if (res.event.action === 'merge') {
        handleMergeFeedback(
          res.event.cellKey,
          res.state,
          res.event.mergedItem?.tier ?? 1,
          res.event.coinsEarned,
          res.event.comboCount,
          res.event.newBest,
          res.event.discovery,
          res.event.bonusDiamonds,
        );
      } else {
        soundEngine.playSwap();
      }
      return true;
    },

    claimAchievement: (achievementId) => {
      soundEngine.unlock();
      const res = claimAchievementReward(get().game, achievementId);
      if (!res.ok || !res.event) return;
      soundEngine.playAchievement();
      commitState(res.state);
      const reward = res.event.achievement.reward;
      pushToast(
        reward.label
          ? `Получено: +${reward.diamonds} 💎 и ${reward.label}`
          : `Получено: +${reward.diamonds} 💎`,
        'gold',
      );
    },

    claimAllAchievements: () => {
      soundEngine.unlock();
      let current = get().game;
      let totalDiamonds = 0;
      let claimedCount = 0;
      for (const ach of ACHIEVEMENTS) {
        if (!current.claimedAchievements[ach.id] && isAchievementCompleted(current, ach)) {
          const res = claimAchievementReward(current, ach.id);
          if (res.ok && res.event) {
            current = res.state;
            totalDiamonds += res.event.achievement.reward.diamonds;
            claimedCount += 1;
          }
        }
      }
      if (claimedCount === 0) return;
      soundEngine.playAchievement();
      commitState(current);
      pushToast(`Забрано наград (${claimedCount}): +${totalDiamonds} 💎`, 'gold');
    },

    chooseTheme: (themeId) => {
      soundEngine.unlock();
      const res = selectOrBuyTheme(get().game, themeId);
      if (!res.ok) {
        if (res.reason === 'NOT_ENOUGH_DIAMONDS') {
          pushToast('Недостаточно алмазов для темы', 'info');
        }
        return;
      }
      soundEngine.playUnlock();
      commitState(res.state);
    },

    chooseFrame: (frameId) => {
      soundEngine.unlock();
      const res = selectOrBuyFrame(get().game, frameId);
      if (!res.ok) {
        if (res.reason === 'NOT_ENOUGH_DIAMONDS') {
          pushToast('Недостаточно алмазов для рамки', 'info');
        }
        return;
      }
      soundEngine.playUnlock();
      commitState(res.state);
    },

    chooseSparkle: (sparkleId) => {
      soundEngine.unlock();
      const res = selectOrBuySparkle(get().game, sparkleId);
      if (!res.ok) {
        if (res.reason === 'NOT_ENOUGH_DIAMONDS') {
          pushToast('Недостаточно алмазов для эффекта', 'info');
        }
        return;
      }
      soundEngine.playUnlock();
      commitState(res.state);
    },

    getExportCode: () => exportSaveString(get().game),

    applyImportCode: (code) => {
      const res = importSaveString(code);
      if (!res.ok) {
        return {
          ok: false,
          error:
            res.reason === 'EMPTY_CODE'
              ? 'Вставьте строку сохранения'
              : 'Не удалось распознать код сохранения',
        };
      }
      applyLoadedGame(res.state, Date.now());
      scheduleCloudPush();
      pushToast('Сохранение восстановлено', 'success');
      return { ok: true };
    },

    initCloudSync: async () => {
      if (cloudInitStarted || typeof window === 'undefined') return;
      cloudInitStarted = true;

      // 1. Recover from IndexedDB if localStorage was wiped by browser cleanup
      if (!initialHadLocalSave) {
        const [idbSave, idbMeta] = await Promise.all([
          loadGameBackupFromIdb(),
          loadSyncMetaFromIdb(),
        ]);
        const recovered = idbSave ? migrateSaveData(idbSave) : null;
        if (recovered) {
          const recoveredKey =
            idbMeta && isValidProfileKey(idbMeta.profileKey)
              ? idbMeta.profileKey
              : get().profileKey;
          const recoveredTs = idbMeta?.localUpdatedAt ?? Date.now();
          persistSyncMeta({
            profileKey: recoveredKey,
            localUpdatedAt: recoveredTs,
            lastSyncedAt: idbMeta?.lastSyncedAt ?? 0,
          });
          set({
            profileKey: recoveredKey,
            lastSyncedAt: idbMeta?.lastSyncedAt ?? 0,
          });
          applyLoadedGame(recovered, recoveredTs);
          pushToast('Прогресс восстановлен из резервной копии', 'info');
        }
      }

      if (!isCloudConfigured()) {
        set({ cloudConfigured: false, syncStatus: 'disabled' });
        return;
      }

      if (!cloudListenersAttached) {
        cloudListenersAttached = true;
        window.addEventListener('online', () => {
          void get().syncNow();
        });
        window.addEventListener('offline', () => {
          set({ syncStatus: 'offline' });
        });
        const flushOnLeave = () => {
          flushLocalPersistence();
          if (syncTimer !== null) {
            window.clearTimeout(syncTimer);
            syncTimer = null;
            void pushCurrentToCloud();
          }
        };
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'hidden') {
            flushOnLeave();
          }
        });
        window.addEventListener('pagehide', flushOnLeave);
        window.addEventListener('beforeunload', flushOnLeave);
      }

      await get().syncNow();
    },

    syncNow: async () => {
      if (!isCloudConfigured()) {
        set({ cloudConfigured: false, syncStatus: 'disabled' });
        return;
      }
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        set({ syncStatus: 'offline', syncError: null });
        return;
      }

      const key = get().profileKey;
      const meta = getOrCreateInitialMeta();
      set({ syncStatus: 'syncing', syncError: null });

      const pullRes = await pullSaveFromCloud(key);
      if (!pullRes.ok) {
        set({
          syncStatus: pullRes.reason === 'OFFLINE' ? 'offline' : 'error',
          syncError: pullRes.reason === 'OFFLINE' ? null : (pullRes.message ?? 'Ошибка загрузки'),
        });
        return;
      }

      const localState = get().game;
      const winner = chooseNewerState(localState, meta.localUpdatedAt, pullRes.data);

      if (winner === 'remote' && pullRes.data) {
        const syncedAt = Date.now();
        persistSyncMeta({
          profileKey: key,
          localUpdatedAt: pullRes.data.clientUpdatedAt,
          lastSyncedAt: syncedAt,
        });
        applyLoadedGame(pullRes.data.state, pullRes.data.clientUpdatedAt);
        set({ syncStatus: 'synced', lastSyncedAt: syncedAt, syncError: null });
        return;
      }

      if (winner === 'local') {
        await pushCurrentToCloud(meta.localUpdatedAt);
        return;
      }

      const syncedAt = Date.now();
      persistSyncMeta({
        profileKey: key,
        localUpdatedAt: meta.localUpdatedAt,
        lastSyncedAt: syncedAt,
      });
      set({ syncStatus: 'synced', lastSyncedAt: syncedAt, syncError: null });
    },

    connectProfileKey: async (rawKey) => {
      if (!isCloudConfigured()) {
        return { ok: false, error: 'Облачная синхронизация ещё не настроена' };
      }
      const normalized = normalizeProfileKey(rawKey);
      if (!isValidProfileKey(normalized)) {
        return { ok: false, error: 'Формат ключа: FLORA-XXXX-XXXX' };
      }

      set({ syncStatus: 'syncing', syncError: null });
      const res = await pullSaveFromCloud(normalized);
      if (!res.ok) {
        set({
          syncStatus: res.reason === 'OFFLINE' ? 'offline' : 'error',
          syncError: res.message ?? null,
        });
        return { ok: false, error: res.message ?? 'Не удалось связаться с базой' };
      }

      if (!res.data) {
        set({ syncStatus: 'idle', syncError: null });
        return { ok: false, error: 'Сохранение с таким ключом не найдено' };
      }

      const syncedAt = Date.now();
      persistSyncMeta({
        profileKey: normalized,
        localUpdatedAt: res.data.clientUpdatedAt,
        lastSyncedAt: syncedAt,
      });
      set({
        profileKey: normalized,
        syncStatus: 'synced',
        lastSyncedAt: syncedAt,
        syncError: null,
      });
      applyLoadedGame(res.data.state, res.data.clientUpdatedAt);
      pushToast('Прогресс загружен из облака', 'success');
      return { ok: true };
    },

    regenerateProfileKey: async () => {
      const currentKey = get().profileKey;

      if (!isCloudConfigured()) {
        let nextKey = generateProfileKey();
        if (nextKey === currentKey) {
          nextKey = generateProfileKey();
        }
        const now = Date.now();
        persistSyncMeta({
          profileKey: nextKey,
          localUpdatedAt: now,
          lastSyncedAt: 0,
        });
        set({
          profileKey: nextKey,
          syncStatus: 'disabled',
          lastSyncedAt: 0,
          syncError: null,
        });
        pushToast('Новый ключ профиля создан', 'success');
        return { ok: true };
      }

      // Reuse pending rotation attempt for safe idempotent retry if a previous request dropped mid-flight
      const attempt =
        pendingKeyRotation && pendingKeyRotation.oldKey === currentKey
          ? pendingKeyRotation
          : (() => {
              let nextKey = generateProfileKey();
              if (nextKey === currentKey) {
                nextKey = generateProfileKey();
              }
              return { oldKey: currentKey, newKey: nextKey, ts: Date.now() };
            })();
      pendingKeyRotation = attempt;

      set({
        syncStatus: 'syncing',
        syncError: null,
      });

      const res = await rotateProfileKeyInCloud(
        attempt.oldKey,
        attempt.newKey,
        get().game,
        attempt.ts,
      );
      if (!res.ok) {
        if (res.reason !== 'OFFLINE') {
          // Non-network error (e.g. STALE_SAVE or 429): clear pending rotation so user can sync & retry fresh
          pendingKeyRotation = null;
        }
        set({
          syncStatus: res.reason === 'OFFLINE' ? 'offline' : 'error',
          syncError: res.message ?? null,
        });
        pushToast(res.message ?? 'Не удалось сменить ключ в облаке', 'info');
        return { ok: false, error: res.message ?? 'Не удалось сохранить в облако' };
      }

      pendingKeyRotation = null;
      const syncedAt = Date.now();
      persistSyncMeta({
        profileKey: attempt.newKey,
        localUpdatedAt: res.data.clientUpdatedAt,
        lastSyncedAt: syncedAt,
      });
      set({
        profileKey: attempt.newKey,
        syncStatus: 'synced',
        lastSyncedAt: syncedAt,
        syncError: null,
      });
      pushToast('Новый ключ профиля создан и сохранён', 'success');
      return { ok: true };
    },

    resetAllProgress: () => {
      if (syncTimer !== null && typeof window !== 'undefined') {
        window.clearTimeout(syncTimer);
        syncTimer = null;
      }
      const fresh = createInitialState();
      const now = Date.now();
      soundEngine.setEnabled(fresh.soundEnabled);
      applyThemeToDocument(fresh.cosmetics.activeThemeId);
      persistState(fresh, now);
      set({
        game: fresh,
        activeModal: null,
        selectedCellKey: null,
        selectedPocketIndex: null,
        movingGeneratorId: null,
        pendingUnlockCellKey: null,
        confirmDeleteTarget: null,
        floatingEffects: [],
        spawnWaveDelays: {},
        wobblingGeneratorId: null,
        lastMergePopCell: null,
      });
      if (isCloudConfigured()) {
        void pushCurrentToCloud(now);
      }
      pushToast('Игра начата заново', 'info');
    },
  };
});
