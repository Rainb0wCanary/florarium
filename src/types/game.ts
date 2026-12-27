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

export interface PocketSlot {
  unlocked: boolean;
  item: ItemInstance | null;
}

export type ThemeId =
  | 'morning_peony'
  | 'lavender_sunset'
  | 'mint_cream'
  | 'night_velvet';

export type FrameStyleId = 'porcelain' | 'gold_filigree' | 'crystal_facet';
export type SparkleStyleId = 'petals' | 'stardust' | 'pearls';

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
}

export interface GameState {
  saveVersion: number;
  unlockedCells: CellKey[];
  items: Record<CellKey, ItemInstance>;
  generators: GeneratorInstance[];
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
  cosmetics: CosmeticState;
  soundEnabled: boolean;
  highlightPairsEnabled: boolean;
  boardEdgePadding: number;
  nextIdCounter: number;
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
  | 'cell_buyer';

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
