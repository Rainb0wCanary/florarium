import type { BaseBranchId, BranchDefinition, BranchPalette } from '../types/game';
import { ITEMS_PER_RANK } from './balance';

export const BASE_BRANCHES: readonly BranchDefinition[] = [
  {
    id: 'sakura',
    index: 0,
    name: 'Сакура',
    shortName: 'Сакура',
    subtitle: 'Розовая ботаника и цветы',
    family: 'sakura',
    isProcedural: false,
    palette: {
      primary: '#E878A0',
      secondary: '#F5ACC7',
      light: '#FFE5EE',
      deep: '#B84770',
      accent: '#7AC4A8',
      glow: 'rgba(232, 120, 160, 0.36)',
      bgSoft: 'rgba(255, 229, 238, 0.72)',
      border: 'rgba(232, 120, 160, 0.46)',
      text: '#8F3256',
    },
    itemNames: [
      'Семечко',
      'Росток',
      'Бутон сакуры',
      'Пион',
      'Букет',
      'Цветущий бонсай',
      'Цветочный венок',
      'Хрустальная оранжерея',
      'Арка цветения',
      'Садовый павильон',
      'Лунная роща',
      'Вечный сад сакуры',
    ],
  },
  {
    id: 'mint',
    index: 1,
    name: 'Мятная чайная',
    shortName: 'Мята',
    subtitle: 'Травы, чай и лунный настой',
    family: 'mint',
    isProcedural: false,
    palette: {
      primary: '#4FB295',
      secondary: '#8BD9C0',
      light: '#E0F7EF',
      deep: '#2A7C65',
      accent: '#F0C97A',
      glow: 'rgba(79, 178, 149, 0.34)',
      bgSoft: 'rgba(224, 247, 239, 0.74)',
      border: 'rgba(79, 178, 149, 0.46)',
      text: '#226552',
    },
    itemNames: [
      'Капля росы',
      'Листик мяты',
      'Чайная заварка',
      'Чашка матча',
      'Фарфоровый чайник',
      'Лунный настой',
      'Изумрудный флакон',
      'Эликсир гармонии',
      'Чайная беседка',
      'Изумрудный родник',
      'Нефритовый фонтан',
      'Храм росы и мяты',
    ],
  },
  {
    id: 'lavender',
    index: 2,
    name: 'Лавандовые кристаллы',
    shortName: 'Лаванда',
    subtitle: 'Кварц, аметист и астрал',
    family: 'lavender',
    isProcedural: false,
    palette: {
      primary: '#9377D6',
      secondary: '#C1ADEF',
      light: '#EFE9FC',
      deep: '#5E42A3',
      accent: '#F2B8D4',
      glow: 'rgba(147, 119, 214, 0.36)',
      bgSoft: 'rgba(239, 233, 252, 0.75)',
      border: 'rgba(147, 119, 214, 0.48)',
      text: '#4F368E',
    },
    itemNames: [
      'Осколок',
      'Кварц',
      'Друза',
      'Огранённый аметист',
      'Диадема',
      'Астральная сфера',
      'Хрустальный скипетр',
      'Корона сумерек',
      'Лавандовый фонарь',
      'Аметистовый обелиск',
      'Обсерватория снов',
      'Астральный венец',
    ],
  },
  {
    id: 'peach',
    index: 3,
    name: 'Персиковое ателье',
    shortName: 'Персик',
    subtitle: 'Макаруны, торты и карамель',
    family: 'peach',
    isProcedural: false,
    palette: {
      primary: '#EB8F6B',
      secondary: '#F8C0A6',
      light: '#FFF0E8',
      deep: '#BD5D3A',
      accent: '#E878A0',
      glow: 'rgba(235, 143, 107, 0.35)',
      bgSoft: 'rgba(255, 240, 232, 0.75)',
      border: 'rgba(235, 143, 107, 0.48)',
      text: '#9B482B',
    },
    itemNames: [
      'Ягодка',
      'Макарун',
      'Капкейк',
      'Фруктовый тарт',
      'Ярусный торт',
      'Золотой десерт',
      'Карамельный замок',
      'Амброзия ателье',
      'Кондитерская карусель',
      'Шоколадный фонтан',
      'Витраж патиссерии',
      'Дворец сладостей',
    ],
  },
  {
    id: 'sky',
    index: 4,
    name: 'Небесный атлас',
    shortName: 'Небо',
    subtitle: 'Облака, звёзды и сны',
    family: 'sky',
    isProcedural: false,
    palette: {
      primary: '#62A3DC',
      secondary: '#A1CEF4',
      light: '#E6F3FE',
      deep: '#346FA8',
      accent: '#F6D98B',
      glow: 'rgba(98, 163, 220, 0.35)',
      bgSoft: 'rgba(230, 243, 254, 0.76)',
      border: 'rgba(98, 163, 220, 0.48)',
      text: '#295D8F',
    },
    itemNames: [
      'Искра',
      'Облачко',
      'Полумесяц',
      'Созвездие',
      'Ловец снов',
      'Северное сияние',
      'Небесный компас',
      'Звёздный купол',
      'Облачный корабль',
      'Лунный маяк',
      'Небесный планетарий',
      'Корона млечного пути',
    ],
  },
  {
    id: 'amber',
    index: 5,
    name: 'Янтарный свет',
    shortName: 'Янтарь',
    subtitle: 'Светлячки, бабочки и лучи',
    family: 'amber',
    isProcedural: false,
    palette: {
      primary: '#DDA03A',
      secondary: '#F5D07E',
      light: '#FFF6DE',
      deep: '#A36B16',
      accent: '#EB8F6B',
      glow: 'rgba(221, 160, 58, 0.36)',
      bgSoft: 'rgba(255, 246, 222, 0.76)',
      border: 'rgba(221, 160, 58, 0.48)',
      text: '#87570F',
    },
    itemNames: [
      'Кокон',
      'Светлячок',
      'Мотылёк',
      'Золотая бабочка',
      'Фонарик',
      'Солнечный амулет',
      'Янтарное перо',
      'Светоч рассвета',
      'Янтарные часы',
      'Золотой фонарь леса',
      'Хранитель зари',
      'Солнечное сердце',
    ],
  },
  {
    id: 'ocean',
    index: 6,
    name: 'Жемчужная бухта',
    shortName: 'Океан',
    subtitle: 'Ракушки, жемчуг и кораллы',
    family: 'ocean',
    isProcedural: false,
    palette: {
      primary: '#3DA5B8',
      secondary: '#8BD6E2',
      light: '#E3F7FA',
      deep: '#1F6C7A',
      accent: '#F4A9A8',
      glow: 'rgba(61, 165, 184, 0.34)',
      bgSoft: 'rgba(227, 247, 250, 0.76)',
      border: 'rgba(61, 165, 184, 0.46)',
      text: '#1C5E6B',
    },
    itemNames: [
      'Морская капля',
      'Галька',
      'Ракушка',
      'Морская звезда',
      'Ветвь коралла',
      'Жемчужина',
      'Морской конёк',
      'Флакон прибоя',
      'Диадема волн',
      'Жемчужный грот',
      'Маяк лагуны',
      'Сердце океана',
    ],
  },
  {
    id: 'forest',
    index: 7,
    name: 'Лесная сказка',
    shortName: 'Лес',
    subtitle: 'Папоротник, мох и огоньки',
    family: 'forest',
    isProcedural: false,
    palette: {
      primary: '#4E9A62',
      secondary: '#93CE9F',
      light: '#E5F5E8',
      deep: '#2A663A',
      accent: '#E5B254',
      glow: 'rgba(78, 154, 98, 0.34)',
      bgSoft: 'rgba(229, 245, 232, 0.76)',
      border: 'rgba(78, 154, 98, 0.46)',
      text: '#265B34',
    },
    itemNames: [
      'Жёлудь',
      'Веточка мха',
      'Лист папоротника',
      'Лесная ягода',
      'Лисичка',
      'Шишка',
      'Моховый террариум',
      'Фонарь эльфа',
      'Дубовая арка',
      'Лесной родник',
      'Кристалл чащи',
      'Древо жизни',
    ],
  },
];

const PROCEDURAL_ADJECTIVES = [
  'Жемчужный',
  'Коралловый',
  'Шалфейный',
  'Опаловый',
  'Лотосовый',
  'Карамельный',
  'Бирюзовый',
  'Фиалковый',
  'Медовый',
  'Гранатовый',
  'Камелиевый',
  'Серебряный',
];

const PROCEDURAL_NOUNS = [
  'сад',
  'эфир',
  'атлас',
  'шёлк',
  'бутон',
  'аромат',
  'рассвет',
  'нектар',
];

const FAMILY_ORDER: BaseBranchId[] = [
  'sakura',
  'mint',
  'lavender',
  'peach',
  'sky',
  'amber',
  'ocean',
  'forest',
];

const RANK_NAMES = [
  'Обычный',
  'Пастельный',
  'Перламутровый',
  'Хрустальный',
  'Звёздный',
  'Лунный',
];

const RANK_COLORS = [
  '#8B6F7E',
  '#E07EA2',
  '#9A79D6',
  '#56A8D9',
  '#E0A43E',
  '#66BFA3',
];

const RANK_EMBLEMS = ['', '✿', '◈', '❖', '✦', '☽'];

/** Unique relic/artifact names for Prestige ranks (tier >= 13) */
export const PRESTIGE_ITEM_NAMES: readonly string[] = [
  'Росинка эфира',
  'Крылатый росток',
  'Хрустальный лотос',
  'Амулет лепестков',
  'Флакон звёздной пыли',
  'Небесная бабочка',
  'Солнечный компас',
  'Диадема флоры',
  'Часы вечности',
  'Фонарь света',
  'Хрустальная арфа',
  'Венец мироздания',
];

export function toRoman(num: number): string {
  if (!Number.isFinite(num) || num <= 0) return '';
  const safe = Math.floor(num);
  if (safe > 3999) return String(safe);
  const pairs: [number, string][] = [
    [1000, 'M'],
    [900, 'CM'],
    [500, 'D'],
    [400, 'CD'],
    [100, 'C'],
    [90, 'XC'],
    [50, 'L'],
    [40, 'XL'],
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I'],
  ];
  let rem = safe;
  let out = '';
  for (const [val, sym] of pairs) {
    while (rem >= val) {
      out += sym;
      rem -= val;
    }
  }
  return out;
}

function buildProceduralPalette(index: number): BranchPalette {
  const hue = Math.round((index * 137.508 + 25) % 360);
  const accentHue = Math.round((hue + 145) % 360);
  return {
    primary: `hsl(${hue}, 64%, 64%)`,
    secondary: `hsl(${hue}, 70%, 80%)`,
    light: `hsl(${hue}, 82%, 94%)`,
    deep: `hsl(${hue}, 56%, 44%)`,
    accent: `hsl(${accentHue}, 58%, 68%)`,
    glow: `hsla(${hue}, 70%, 64%, 0.36)`,
    bgSoft: `hsla(${hue}, 80%, 94%, 0.76)`,
    border: `hsla(${hue}, 58%, 62%, 0.48)`,
    text: `hsl(${hue}, 54%, 34%)`,
  };
}

const proceduralCache = new Map<number, BranchDefinition>();

export function getBranchByIndex(index: number): BranchDefinition {
  if (index >= 0 && index < BASE_BRANCHES.length) {
    return BASE_BRANCHES[index];
  }
  const safeIndex = Math.max(BASE_BRANCHES.length, Math.floor(index));
  const cached = proceduralCache.get(safeIndex);
  if (cached) return cached;

  const extraIdx = safeIndex - BASE_BRANCHES.length;
  const family = FAMILY_ORDER[safeIndex % FAMILY_ORDER.length];
  const baseFamily = BASE_BRANCHES[FAMILY_ORDER.indexOf(family)];
  const adj = PROCEDURAL_ADJECTIVES[extraIdx % PROCEDURAL_ADJECTIVES.length];
  const noun = PROCEDURAL_NOUNS[Math.floor(extraIdx / 2) % PROCEDURAL_NOUNS.length];
  const suffix = extraIdx >= PROCEDURAL_ADJECTIVES.length ? ` ${toRoman(Math.floor(extraIdx / PROCEDURAL_ADJECTIVES.length) + 1)}` : '';
  const name = `${adj} ${noun}${suffix}`;

  const def: BranchDefinition = {
    id: `flora_${safeIndex + 1}`,
    index: safeIndex,
    name,
    shortName: adj,
    subtitle: `Коллекционная вариация (${baseFamily.shortName})`,
    family,
    palette: buildProceduralPalette(safeIndex),
    itemNames: [...baseFamily.itemNames],
    isProcedural: true,
  };
  proceduralCache.set(safeIndex, def);
  return def;
}

export function getBranchIndexById(branchId: string): number {
  const base = BASE_BRANCHES.find((b) => b.id === branchId);
  if (base) return base.index;
  const match = /^flora_(\d+)$/.exec(branchId);
  if (match) {
    const num = Number.parseInt(match[1], 10);
    if (Number.isFinite(num) && num >= 7) {
      return num - 1;
    }
  }
  return 0;
}

export function getBranchDefinition(branchId: string): BranchDefinition {
  return getBranchByIndex(getBranchIndexById(branchId));
}

export interface RankInfo {
  rankIndex: number;
  formIndex: number;
  rankName: string;
  shortBadge: string;
  emblem: string;
  rankColor: string;
  hasAura: boolean;
  hasSparkles: boolean;
  hasPrismRing: boolean;
}

export function getRankInfo(tier: number): RankInfo {
  const safeTier = Math.max(1, Math.floor(tier));
  const rankIndex = Math.floor((safeTier - 1) / ITEMS_PER_RANK);
  const formIndex = (safeTier - 1) % ITEMS_PER_RANK;

  let rankName: string;
  let shortBadge = '';
  let emblem = '';
  if (rankIndex < RANK_NAMES.length) {
    rankName = RANK_NAMES[rankIndex];
    emblem = RANK_EMBLEMS[rankIndex] ?? '';
    shortBadge = emblem;
  } else {
    const eternalNum = rankIndex - RANK_NAMES.length + 1;
    rankName = `Сияющий ${toRoman(eternalNum)}`;
    emblem = '♛';
    shortBadge = eternalNum === 1 ? '♛' : `♛${toRoman(eternalNum)}`;
  }

  const rankColor =
    rankIndex < RANK_COLORS.length
      ? RANK_COLORS[rankIndex]
      : `hsl(${Math.round(((rankIndex - RANK_COLORS.length) * 53 + 290) % 360)}, 72%, 62%)`;

  return {
    rankIndex,
    formIndex,
    rankName,
    shortBadge,
    emblem,
    rankColor,
    hasAura: rankIndex >= 1,
    hasSparkles: rankIndex >= 2,
    hasPrismRing: rankIndex >= 3,
  };
}

export function getItemDisplayName(branchId: string, tier: number): string {
  const branch = getBranchDefinition(branchId);
  const rank = getRankInfo(tier);
  if (rank.rankIndex === 0) {
    return branch.itemNames[rank.formIndex] ?? branch.itemNames[0];
  }
  const prestigeName = PRESTIGE_ITEM_NAMES[rank.formIndex] ?? PRESTIGE_ITEM_NAMES[0];
  return `${prestigeName} (${rank.rankName})`;
}

export interface BranchTrait {
  family: BaseBranchId;
  title: string;
  shortDesc: string;
}

export const BRANCH_TRAITS: Record<BaseBranchId, BranchTrait> = {
  sakura: {
    family: 'sakura',
    title: 'Весеннее тепло',
    shortDesc: '+1.5 с к окну комбо при слиянии',
  },
  mint: {
    family: 'mint',
    title: 'Двойной росток',
    shortDesc: '12% шанс создать 2 предмета за тап',
  },
  lavender: {
    family: 'lavender',
    title: 'Астральный резонанс',
    shortDesc: '+15% к очкам рекорда за слияние',
  },
  peach: {
    family: 'peach',
    title: 'Сладкая выручка',
    shortDesc: '+20% к монетам за слияние',
  },
  sky: {
    family: 'sky',
    title: 'Небесная искра',
    shortDesc: '+8% к шансу крит-спавна',
  },
  amber: {
    family: 'amber',
    title: 'Янтарный светлячок',
    shortDesc: '6% шанс +1 💎 за слияние (тир 4+)',
  },
  ocean: {
    family: 'ocean',
    title: 'Приливная волна',
    shortDesc: '12% шанс +2 тира при крит-спавне',
  },
  forest: {
    family: 'forest',
    title: 'Древний корень',
    shortDesc: '14% шанс ростка рядом (слияние тир 3+)',
  },
};

export function getBranchTrait(branchId: string): BranchTrait {
  const branch = getBranchDefinition(branchId);
  return BRANCH_TRAITS[branch.family];
}

/**
 * Gentle, capped yield multiplier for higher branches:
 * +8% per base branch (up to +56% for Forest), +5% per rare branch, hard-capped at 2.0x.
 */
export function getBranchYieldMultiplier(branchId: string): number {
  const idx = Math.max(0, getBranchIndexById(branchId));
  if (idx === 0) return 1;
  const baseBonus = Math.min(idx, 7) * 0.08;
  const rareBonus = Math.max(0, idx - 7) * 0.05;
  return Math.min(2.0, 1 + baseBonus + rareBonus);
}
