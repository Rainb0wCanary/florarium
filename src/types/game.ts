export type CellKey = `${number},${number}`;

export type BaseBranchId =
  | 'sakura'
  | 'mint'
  | 'lavender'
  | 'peach'
  | 'sky'
  | 'amber'
  | 'ocean'
  | 'forest';

export interface BranchPalette {
  primary: string;
  secondary: string;
  light: string;
  deep: string;
  accent: string;
  glow: string;
  bgSoft: string;
  border: string;
  text: string;
}

export interface BranchDefinition {
  id: string;
  index: number;
  name: string;
  shortName: string;
  subtitle: string;
  family: BaseBranchId;
  palette: BranchPalette;
  itemNames: string[];
  isProcedural: boolean;
}

export interface ItemInstance {
  id: string;
  branchId: string;
  tier: number;
  createdAt?: number;
}

export interface GeneratorInstance {
  id: string;
  branchId: string;
  cellKey: CellKey;
  critLevel: number;
  minTierLevel: number;
}

export type StoredGenerator = Omit<GeneratorInstance, 'cellKey'> & {
  storedItems?: ItemInstance[];
};

export interface PocketSlot {
  unlocked: boolean;
  item: ItemInstance | null;
}

export type ThemeId =
  | 'morning_peony'
  | 'lavender_sunset'
  | 'mint_cream'
  | 'night_velvet'
  | 'rose_quartz'
  | 'ocean_mist'
  | 'golden_amber'
  | 'cosmic_aurora';

export type FrameStyleId =
  | 'porcelain'
  | 'gold_filigree'
  | 'crystal_facet'
  | 'rose_gold'
  | 'emerald_jade'
  | 'starlight_halo';

export type SparkleStyleId =
  | 'petals'
  | 'stardust'
  | 'pearls'
  | 'fireflies'
  | 'sakura_storm'
  | 'aurora_prism';

export type TimedBoosterId =
  | 'coins_2x'
  | 'diamonds_boost'
  | 'crit_boost'
  | 'score_boost'
  | 'combo_freeze'
  | 'double_spawn'
  | 'tier_surge'
  | 'lucky_coins';

export type ActiveBoosters = Partial<Record<TimedBoosterId, number>>;

export interface DiamondUpgrades {
  coinBoostLevel: number;
  comboTimeLevel: number;
  critBoostLevel: number;
}

export interface CosmeticState {
  activeThemeId: ThemeId;
  activeFrameId: FrameStyleId;
  activeSparkleId: SparkleStyleId;
  unlockedThemes: ThemeId[];
  unlockedFrames: FrameStyleId[];
  unlockedSparkles: SparkleStyleId[];
}

export interface GameStats {
  totalMerges: number;
  maxCombo: number;
  uniqueDiscoveredCount: number;
  purchasedCellsCount: number;
  totalDeletions: number;
  diamondShopPurchases: number;
  diamondExchangesCount?: number;
  activeDays?: string[];
  lastActiveDay?: string;
  currentDayStreak?: number;
  maxDayStreak?: number;
  timedBoostersUsed?: number;
  totalCritSpawns?: number;
  pocketMerges?: number;
  totalCoinsEarned?: number;
}

export interface GameState {
  saveVersion: number;
  unlockedCells: CellKey[];
  items: Record<CellKey, ItemInstance>;
  generators: GeneratorInstance[];
  storedGenerators?: StoredGenerator[];
  pendingGeneratorBranchId: string | null;
  pockets: PocketSlot[];
  coins: number;
  diamonds: number;
  currentRecordScore: number;
  bestRecordScore: number;
  previousRecordTarget: number;
  comboCount: number;
  lastMergeAt: number;
  discoveredItems: Record<string, boolean>;
  highestTierByBranch: Record<string, number>;
  unlockedBranchIndices: number[];
  claimedAchievements: Record<string, boolean>;
  stats: GameStats;
  diamondUpgrades: DiamondUpgrades;
  activeBoosters?: ActiveBoosters;
  cosmetics: CosmeticState;
  soundEnabled: boolean;
  highlightPairsEnabled: boolean;
  compactNumbersEnabled?: boolean;
  boardEdgePadding: number;
  nextIdCounter: number;
  isTestAccount?: boolean;
}

export type AchievementCategory =
  | 'discoverer'
  | 'collector'
  | 'architect'
  | 'pure_play'
  | 'merge_master'
  | 'rhythm'
  | 'high_tier'
  | 'upgrades'
  | 'cell_buyer'
  | 'stylist'
  | 'diamond_patron'
  | 'prestige_master'
  | 'active_days'
  | 'day_streak'
  | 'all_branches_tier'
  | 'boosters_used'
  | 'crit_spawns'
  | 'pocket_merges'
  | 'lifetime_coins';

export interface AchievementReward {
  diamonds: number;
  themeId?: ThemeId;
  frameId?: FrameStyleId;
  sparkleId?: SparkleStyleId;
  label?: string;
}

export interface AchievementDefinition {
  id: string;
  category: AchievementCategory;
  title: string;
  description: string;
  target: number;
  stage: number;
  totalStages: number;
  reward: AchievementReward;
}

export type EngineDirection = 'up' | 'down' | 'left' | 'right';

export interface DiscoveryEvent {
  branchId: string;
  tier: number;
  diamondsAwarded: number;
  cellKey?: CellKey;
}

export interface SpawnedEntry {
  cellKey: CellKey;
  item: ItemInstance;
  isCrit: boolean;
  distance: number;
  discovery: DiscoveryEvent | null;
}

export type DeleteTarget =
  | { kind: 'board'; cellKey: CellKey }
  | { kind: 'pocket'; slotIndex: number };

export interface EngineResult<TEvent = Record<string, unknown>> {
  ok: boolean;
  reason?: string;
  state: GameState;
  event?: TEvent;
}
