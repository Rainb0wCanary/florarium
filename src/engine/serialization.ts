import {
  DEFAULT_RECORD_TARGET,
  INITIAL_COINS,
  INITIAL_DIAMONDS,
  INITIAL_GRID_CELLS,
  INITIAL_POCKET_SLOTS,
  MAX_GRID_COLS,
  SAVE_VERSION,
  TIMED_BOOSTERS,
  TIMED_BOOSTER_DURATION_MS,
} from '../config/balance';
import { getBranchByIndex } from '../config/branches';
import { FRAME_STYLES, SPARKLE_STYLES, THEMES } from '../config/themes';
import type {
  ActiveBoosters,
  CellKey,
  GameState,
  GeneratorInstance,
  StoredGenerator,
  TimedBoosterId,
} from '../types/game';
import { isWithinMaxGrid, parseCellKey, toCellKey } from './grid';

const MAX_SAFE_TIER = 500;
const MAX_SAFE_BRANCH_INDEX = 100;
const MAX_SAFE_NUMBER = Number.MAX_SAFE_INTEGER;
const MAX_DISCOVERED_ENTRIES = 2000;
const MAX_HIGHEST_TIER_ENTRIES = 120;
const MAX_CLAIMED_ACHIEVEMENTS = 500;

const VALID_THEME_IDS = new Set<string>(THEMES.map((t) => t.id));
const VALID_FRAME_IDS = new Set<string>(FRAME_STYLES.map((f) => f.id));
const VALID_SPARKLE_IDS = new Set<string>(SPARKLE_STYLES.map((s) => s.id));
const VALID_BOOSTER_IDS: readonly TimedBoosterId[] = TIMED_BOOSTERS.map(
  (b) => b.id,
);

export function createInitialState(): GameState {
  return {
    saveVersion: SAVE_VERSION,
    unlockedCells: [...INITIAL_GRID_CELLS],
    items: {},
    generators: [],
    storedGenerators: [],
    pendingGeneratorBranchId: 'sakura',
    pockets: Array.from({ length: INITIAL_POCKET_SLOTS }, () => ({
      unlocked: false,
      item: null,
    })),
    coins: INITIAL_COINS,
    diamonds: INITIAL_DIAMONDS,
    currentRecordScore: 0,
    bestRecordScore: 0,
    previousRecordTarget: DEFAULT_RECORD_TARGET,
    comboCount: 0,
    lastMergeAt: 0,
    discoveredItems: {},
    highestTierByBranch: {},
    unlockedBranchIndices: [0],
    claimedAchievements: {},
    stats: {
      totalMerges: 0,
      maxCombo: 0,
      uniqueDiscoveredCount: 0,
      purchasedCellsCount: 0,
      totalDeletions: 0,
      diamondShopPurchases: 0,
      diamondExchangesCount: 0,
    },
    diamondUpgrades: {
      coinBoostLevel: 0,
      comboTimeLevel: 0,
      critBoostLevel: 0,
    },
    activeBoosters: {},
    cosmetics: {
      activeThemeId: 'morning_peony',
      activeFrameId: 'porcelain',
      activeSparkleId: 'petals',
      unlockedThemes: ['morning_peony'],
      unlockedFrames: ['porcelain'],
      unlockedSparkles: ['petals'],
    },
    soundEnabled: true,
    highlightPairsEnabled: true,
    compactNumbersEnabled: true,
    boardEdgePadding: 24,
    nextIdCounter: 1,
  };
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function normalizeBranchId(branchId: string): string {
  if (branchId === 'flora_7') return 'ocean';
  if (branchId === 'flora_8') return 'forest';
  return branchId;
}

function extractItemNumericId(id: string): number {
  const match = /^it_(\d+)$/.exec(id);
  if (!match) return 0;
  const n = Number.parseInt(match[1], 10);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export function migrateSaveData(raw: unknown): GameState | null {
  if (!isPlainObject(raw)) return null;
  const base = createInitialState();

  // Validate core required fields
  if (!Array.isArray(raw.unlockedCells) || raw.unlockedCells.length < 1) {
    return null;
  }

  const rawUnlockedCells = Array.from(
    new Set(
      raw.unlockedCells.filter(
        (k): k is CellKey =>
          typeof k === 'string' && /^-?\d+,-?\d+$/.test(k),
      ),
    ),
  );
  if (rawUnlockedCells.length === 0) return null;

  // If a legacy save has cells outside [0..MAX_GRID_ROWS-1] x [0..MAX_GRID_COLS-1],
  // shift the entire board into bounds anchored to the top-right corner.
  let rowOffset = 0;
  let colOffset = 0;
  const hasOutOfBounds = rawUnlockedCells.some((k) => {
    const { row, col } = parseCellKey(k);
    return !isWithinMaxGrid(row, col);
  });
  if (hasOutOfBounds) {
    let minRow = Infinity;
    let maxCol = -Infinity;
    for (const k of rawUnlockedCells) {
      const { row, col } = parseCellKey(k);
      if (row < minRow) minRow = row;
      if (col > maxCol) maxCol = col;
    }
    // Always anchor shifted boards to the top-right corner so starter cells & generators stay in bounds
    rowOffset = -minRow;
    colOffset = MAX_GRID_COLS - 1 - maxCol;
  }

  const shiftKey = (k: CellKey): CellKey | null => {
    const { row, col } = parseCellKey(k);
    const nr = row + rowOffset;
    const nc = col + colOffset;
    if (!isWithinMaxGrid(nr, nc)) return null;
    return toCellKey(nr, nc);
  };

  const unlockedCellsRaw = Array.from(
    new Set(
      rawUnlockedCells
        .map(shiftKey)
        .filter((k): k is CellKey => k !== null),
    ),
  );
  const unlockedCells: CellKey[] =
    unlockedCellsRaw.length > 0 ? unlockedCellsRaw : [...base.unlockedCells];
  const unlockedSet = new Set<string>(unlockedCells);

  const num = (val: unknown, fallback: number, max = MAX_SAFE_NUMBER): number =>
    typeof val === 'number' && Number.isFinite(val) && val >= 0
      ? Math.min(val, max)
      : fallback;

  const rawStats = isPlainObject(raw.stats) ? raw.stats : {};
  const rawCosmetics = isPlainObject(raw.cosmetics) ? raw.cosmetics : {};
  const discoveredItems: Record<string, boolean> = {};
  if (isPlainObject(raw.discoveredItems)) {
    let count = 0;
    for (const [k, v] of Object.entries(raw.discoveredItems)) {
      if (!v || count >= MAX_DISCOVERED_ENTRIES) continue;
      if (k.length > 64) continue;
      const colonIdx = k.indexOf(':');
      if (colonIdx > 0) {
        const bId = normalizeBranchId(k.slice(0, colonIdx));
        discoveredItems[`${bId}${k.slice(colonIdx)}`] = true;
      } else {
        discoveredItems[k] = true;
      }
      count++;
    }
  }

  const highestTierByBranch: Record<string, number> = {};
  if (isPlainObject(raw.highestTierByBranch)) {
    let count = 0;
    for (const [k, v] of Object.entries(raw.highestTierByBranch)) {
      if (count >= MAX_HIGHEST_TIER_ENTRIES) break;
      if (k.length > 32) continue;
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0) {
        const bId = normalizeBranchId(k);
        const clampedTier = Math.min(MAX_SAFE_TIER, Math.floor(v));
        highestTierByBranch[bId] = Math.max(highestTierByBranch[bId] ?? 0, clampedTier);
        count++;
      }
    }
  }

  const claimedAchievements = isPlainObject(raw.claimedAchievements)
    ? (Object.fromEntries(
        Object.entries(raw.claimedAchievements)
          .filter(([k, v]) => Boolean(v) && k.length <= 64)
          .slice(0, MAX_CLAIMED_ACHIEVEMENTS),
      ) as Record<string, boolean>)
    : {};

  const generators: GeneratorInstance[] = [];
  const displacedGenerators: Array<Omit<GeneratorInstance, 'cellKey'>> = [];
  const generatorCells = new Set<string>();

  if (Array.isArray(raw.generators)) {
    for (const g of raw.generators) {
      if (
        !isPlainObject(g) ||
        typeof g.id !== 'string' ||
        typeof g.branchId !== 'string' ||
        typeof g.cellKey !== 'string' ||
        !/^-?\d+,-?\d+$/.test(g.cellKey)
      ) {
        continue;
      }
      const branchId = normalizeBranchId(g.branchId);
      const id = branchId !== g.branchId ? `gen_${branchId}` : g.id;
      const critLevel = num(g.critLevel, 0);
      const minTierLevel = num(g.minTierLevel, 0);

      // Avoid duplicating generators of the same branch
      if (
        generators.some((existing) => existing.branchId === branchId) ||
        displacedGenerators.some((existing) => existing.branchId === branchId)
      ) {
        continue;
      }

      const shifted = shiftKey(g.cellKey as CellKey);
      if (shifted && unlockedSet.has(shifted) && !generatorCells.has(shifted)) {
        generators.push({ id, branchId, cellKey: shifted, critLevel, minTierLevel });
        generatorCells.add(shifted);
      } else {
        displacedGenerators.push({ id, branchId, critLevel, minTierLevel });
      }
    }
  }

  let maxExistingId = 0;
  const items: GameState['items'] = {};
  if (isPlainObject(raw.items)) {
    for (const [k, v] of Object.entries(raw.items)) {
      if (!/^-?\d+,-?\d+$/.test(k)) continue;
      const shifted = shiftKey(k as CellKey);
      if (
        shifted &&
        unlockedSet.has(shifted) &&
        !generatorCells.has(shifted) &&
        isPlainObject(v) &&
        typeof v.id === 'string' &&
        typeof v.branchId === 'string' &&
        typeof v.tier === 'number' &&
        Number.isFinite(v.tier) &&
        v.tier >= 1
      ) {
        const branchId = normalizeBranchId(v.branchId);
        items[shifted] = {
          id: v.id,
          branchId,
          tier: Math.min(MAX_SAFE_TIER, Math.max(1, Math.floor(v.tier))),
          ...(typeof v.createdAt === 'number' && Number.isFinite(v.createdAt) ? { createdAt: v.createdAt } : {}),
        };
        maxExistingId = Math.max(maxExistingId, extractItemNumericId(v.id));
      }
    }
  }

  const pockets: GameState['pockets'] =
    Array.isArray(raw.pockets) && raw.pockets.length > 0
      ? raw.pockets.slice(0, INITIAL_POCKET_SLOTS).map((p) => {
          if (!isPlainObject(p)) return { unlocked: false, item: null };
          const it =
            isPlainObject(p.item) &&
            typeof p.item.id === 'string' &&
            typeof p.item.branchId === 'string' &&
            typeof p.item.tier === 'number' &&
            Number.isFinite(p.item.tier)
              ? {
                  id: p.item.id,
                  branchId: normalizeBranchId(p.item.branchId),
                  tier: Math.min(MAX_SAFE_TIER, Math.max(1, Math.floor(p.item.tier))),
                }
              : null;
          if (it) {
            maxExistingId = Math.max(maxExistingId, extractItemNumericId(it.id));
          }
          return { unlocked: Boolean(p.unlocked), item: it };
        })
      : base.pockets;

  while (pockets.length < INITIAL_POCKET_SLOTS) {
    pockets.push({ unlocked: false, item: null });
  }

  const unlockedBranchIndices = Array.isArray(raw.unlockedBranchIndices)
    ? Array.from(
        new Set(
          raw.unlockedBranchIndices.filter(
            (idx): idx is number =>
              typeof idx === 'number' &&
              Number.isInteger(idx) &&
              idx >= 0 &&
              idx <= MAX_SAFE_BRANCH_INDEX,
          ),
        ),
      )
        .sort((a, b) => a - b)
        .slice(0, MAX_SAFE_BRANCH_INDEX + 1)
    : [0];
  if (!unlockedBranchIndices.includes(0)) unlockedBranchIndices.unshift(0);

  let pendingGeneratorBranchId: string | null =
    typeof raw.pendingGeneratorBranchId === 'string'
      ? normalizeBranchId(raw.pendingGeneratorBranchId)
      : null;

  // Hard invariant: never lose any displaced or unlocked generator (especially starter 'sakura')
  const findFreeCell = (): CellKey | null => {
    for (const k of unlockedCells) {
      if (!generatorCells.has(k) && !items[k]) return k;
    }
    return null;
  };

  for (const lost of displacedGenerators) {
    const freeCell = findFreeCell();
    if (freeCell) {
      generators.push({ ...lost, cellKey: freeCell });
      generatorCells.add(freeCell);
    } else if (!pendingGeneratorBranchId) {
      pendingGeneratorBranchId = lost.branchId;
    }
  }

  // Parse shelved generators BEFORE recovery so shelved generators are never overwritten or lost
  const placedBranchIds = new Set(generators.map((g) => g.branchId));
  const storedGenerators: StoredGenerator[] = [];
  if (Array.isArray(raw.storedGenerators)) {
    for (const sg of raw.storedGenerators) {
      if (
        isPlainObject(sg) &&
        typeof sg.id === 'string' &&
        typeof sg.branchId === 'string'
      ) {
        const branchId = normalizeBranchId(sg.branchId);
        if (placedBranchIds.has(branchId)) continue;
        if (storedGenerators.some((x) => x.branchId === branchId)) continue;
        const parsedStoredItems: GameState['items'][CellKey][] = [];
        if (Array.isArray(sg.storedItems)) {
          for (const rawItem of sg.storedItems.slice(0, 42)) {
            if (
              isPlainObject(rawItem) &&
              typeof rawItem.id === 'string' &&
              typeof rawItem.branchId === 'string' &&
              typeof rawItem.tier === 'number' &&
              Number.isFinite(rawItem.tier) &&
              rawItem.tier >= 1
            ) {
              const normBranch = normalizeBranchId(rawItem.branchId);
              parsedStoredItems.push({
                id: rawItem.id,
                branchId: normBranch,
                tier: Math.min(MAX_SAFE_TIER, Math.max(1, Math.floor(rawItem.tier))),
              });
              maxExistingId = Math.max(maxExistingId, extractItemNumericId(rawItem.id));
            }
          }
        }
        storedGenerators.push({
          id: sg.id,
          branchId,
          critLevel: Math.max(0, Math.min(10, Math.floor(num(sg.critLevel, 0)))),
          minTierLevel: Math.max(0, Math.min(10, Math.floor(num(sg.minTierLevel, 0)))),
          ...(parsedStoredItems.length > 0 ? { storedItems: parsedStoredItems } : {}),
        });
      }
    }
  }

  for (const branchIdx of unlockedBranchIndices) {
    const branchId = getBranchByIndex(branchIdx).id;
    const existsOnBoard = generators.some((g) => g.branchId === branchId);
    const isStored = storedGenerators.some((g) => g.branchId === branchId);
    const isPending = pendingGeneratorBranchId === branchId;
    if (existsOnBoard || isStored || isPending) continue;

    const freeCell = findFreeCell();
    if (freeCell) {
      generators.push({
        id: `gen_${branchId}`,
        branchId,
        cellKey: freeCell,
        critLevel: 0,
        minTierLevel: 0,
      });
      generatorCells.add(freeCell);
    } else if (!pendingGeneratorBranchId) {
      pendingGeneratorBranchId = branchId;
    }
  }

  // If all generators were stored somehow (0 placed), auto-deploy the first stored one
  if (generators.length === 0 && storedGenerators.length > 0) {
    const freeCell = findFreeCell();
    if (freeCell) {
      const first = storedGenerators.shift()!;
      generators.push({ ...first, cellKey: freeCell });
      generatorCells.add(freeCell);
    }
  }

  // Ultimate safety net: if somehow zero generators exist and none pending, restore 'sakura'
  if (generators.length === 0 && storedGenerators.length === 0 && !pendingGeneratorBranchId) {
    pendingGeneratorBranchId = 'sakura';
  }

  const unlockedThemes = Array.isArray(rawCosmetics.unlockedThemes)
    ? Array.from(
        new Set([
          'morning_peony',
          ...rawCosmetics.unlockedThemes.filter(
            (id): id is string => typeof id === 'string' && VALID_THEME_IDS.has(id),
          ),
        ]),
      )
    : base.cosmetics.unlockedThemes;
  const unlockedFrames = Array.isArray(rawCosmetics.unlockedFrames)
    ? Array.from(
        new Set([
          'porcelain',
          ...rawCosmetics.unlockedFrames.filter(
            (id): id is string => typeof id === 'string' && VALID_FRAME_IDS.has(id),
          ),
        ]),
      )
    : base.cosmetics.unlockedFrames;
  const unlockedSparkles = Array.isArray(rawCosmetics.unlockedSparkles)
    ? Array.from(
        new Set([
          'petals',
          ...rawCosmetics.unlockedSparkles.filter(
            (id): id is string => typeof id === 'string' && VALID_SPARKLE_IDS.has(id),
          ),
        ]),
      )
    : base.cosmetics.unlockedSparkles;

  const now = Date.now();
  const maxBoosterExpires = now + TIMED_BOOSTER_DURATION_MS;
  const activeBoosters: ActiveBoosters = {};
  if (isPlainObject(raw.activeBoosters)) {
    for (const id of VALID_BOOSTER_IDS) {
      const exp = raw.activeBoosters[id];
      if (typeof exp === 'number' && Number.isFinite(exp) && exp > now) {
        activeBoosters[id] = Math.min(exp, maxBoosterExpires);
      }
    }
  }

  return {
    saveVersion: SAVE_VERSION,
    unlockedCells,
    items,
    generators,
    storedGenerators,
    pendingGeneratorBranchId,
    pockets,
    coins: num(raw.coins, base.coins),
    diamonds: num(raw.diamonds, base.diamonds),
    currentRecordScore: num(raw.currentRecordScore, 0),
    bestRecordScore: Math.max(
      num(raw.bestRecordScore, 0),
      num(raw.currentRecordScore, 0),
    ),
    previousRecordTarget: Math.max(
      DEFAULT_RECORD_TARGET,
      num(raw.previousRecordTarget, DEFAULT_RECORD_TARGET),
    ),
    comboCount: num(raw.comboCount, 0),
    lastMergeAt: num(raw.lastMergeAt, 0),
    discoveredItems,
    highestTierByBranch,
    unlockedBranchIndices,
    claimedAchievements,
    stats: {
      totalMerges: num(rawStats.totalMerges, 0),
      maxCombo: num(rawStats.maxCombo, 0),
      uniqueDiscoveredCount: Object.keys(discoveredItems).length,
      purchasedCellsCount: num(rawStats.purchasedCellsCount, 0),
      totalDeletions: num(rawStats.totalDeletions, 0),
      diamondShopPurchases: num(rawStats.diamondShopPurchases, 0),
      diamondExchangesCount: num(rawStats.diamondExchangesCount, 0),
      activeDays: Array.isArray(rawStats.activeDays)
        ? Array.from(
            new Set(
              rawStats.activeDays.filter(
                (d): d is string =>
                  typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d),
              ),
            ),
          ).slice(-400)
        : [],
      ...(typeof rawStats.lastActiveDay === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(rawStats.lastActiveDay)
        ? { lastActiveDay: rawStats.lastActiveDay }
        : {}),
      currentDayStreak: Math.min(400, Math.floor(num(rawStats.currentDayStreak, 0))),
      maxDayStreak: Math.min(400, Math.floor(num(rawStats.maxDayStreak, 0))),
      timedBoostersUsed: Math.floor(num(rawStats.timedBoostersUsed, 0)),
      totalCritSpawns: Math.floor(num(rawStats.totalCritSpawns, 0)),
      pocketMerges: Math.floor(num(rawStats.pocketMerges, 0)),
      totalCoinsEarned: num(rawStats.totalCoinsEarned, 0),
    },
    diamondUpgrades: {
      coinBoostLevel: Math.max(
        0,
        Math.floor(
          num(
            isPlainObject(raw.diamondUpgrades)
              ? raw.diamondUpgrades.coinBoostLevel
              : 0,
            0,
          ),
        ),
      ),
      comboTimeLevel: Math.max(
        0,
        Math.floor(
          num(
            isPlainObject(raw.diamondUpgrades)
              ? raw.diamondUpgrades.comboTimeLevel
              : 0,
            0,
          ),
        ),
      ),
      critBoostLevel: Math.max(
        0,
        Math.floor(
          num(
            isPlainObject(raw.diamondUpgrades)
              ? raw.diamondUpgrades.critBoostLevel
              : 0,
            0,
          ),
        ),
      ),
    },
    activeBoosters,
    cosmetics: {
      activeThemeId: (typeof rawCosmetics.activeThemeId === 'string' &&
      unlockedThemes.includes(rawCosmetics.activeThemeId)
        ? rawCosmetics.activeThemeId
        : 'morning_peony') as GameState['cosmetics']['activeThemeId'],
      activeFrameId: (typeof rawCosmetics.activeFrameId === 'string' &&
      unlockedFrames.includes(rawCosmetics.activeFrameId)
        ? rawCosmetics.activeFrameId
        : 'porcelain') as GameState['cosmetics']['activeFrameId'],
      activeSparkleId: (typeof rawCosmetics.activeSparkleId === 'string' &&
      unlockedSparkles.includes(rawCosmetics.activeSparkleId)
        ? rawCosmetics.activeSparkleId
        : 'petals') as GameState['cosmetics']['activeSparkleId'],
      unlockedThemes: unlockedThemes as GameState['cosmetics']['unlockedThemes'],
      unlockedFrames: unlockedFrames as GameState['cosmetics']['unlockedFrames'],
      unlockedSparkles: unlockedSparkles as GameState['cosmetics']['unlockedSparkles'],
    },
    soundEnabled:
      typeof raw.soundEnabled === 'boolean' ? raw.soundEnabled : true,
    highlightPairsEnabled:
      typeof raw.highlightPairsEnabled === 'boolean'
        ? raw.highlightPairsEnabled
        : true,
    compactNumbersEnabled:
      typeof raw.compactNumbersEnabled === 'boolean'
        ? raw.compactNumbersEnabled
        : true,
    boardEdgePadding: Math.min(
      48,
      Math.max(8, Math.round(num(raw.boardEdgePadding, 24))),
    ),
    nextIdCounter: Math.max(1, num(raw.nextIdCounter, 1), maxExistingId + 1),
    ...(raw.isTestAccount === true ? { isTestAccount: true } : {}),
  };
}

function utf8ToBase64(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToUtf8(b64: string): string {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function exportSaveString(state: GameState): string {
  const json = JSON.stringify({ ...state, saveVersion: SAVE_VERSION });
  return `FLORA1:${utf8ToBase64(json)}`;
}

export function importSaveString(
  encoded: string,
): { ok: true; state: GameState } | { ok: false; reason: string } {
  const trimmed = encoded.trim();
  if (!trimmed) {
    return { ok: false, reason: 'EMPTY_CODE' };
  }
  try {
    const payload = trimmed.startsWith('FLORA1:')
      ? trimmed.slice('FLORA1:'.length)
      : trimmed;
    const json = payload.startsWith('{') ? payload : base64ToUtf8(payload);
    const parsed: unknown = JSON.parse(json);
    const migrated = migrateSaveData(parsed);
    if (!migrated) {
      return { ok: false, reason: 'INVALID_SCHEMA' };
    }
    return { ok: true, state: migrated };
  } catch {
    return { ok: false, reason: 'INVALID_FORMAT' };
  }
}
