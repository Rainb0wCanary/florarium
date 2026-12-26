import type { FrameStyleId, SparkleStyleId, ThemeId } from '../types/game';

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  description: string;
  diamondCost: number;
  previewSwatches: [string, string, string];
  themeColor: string;
  isDark: boolean;
  vars: Record<string, string>;
}

export const THEMES: readonly ThemeDefinition[] = [
  {
    id: 'morning_peony',
    name: 'Утренний пион',
    description: 'Тёплый розовый рассвет и шёлковый свет',
    diamondCost: 0,
    previewSwatches: ['#FDF5F7', '#F5ACC7', '#C9B5EC'],
    themeColor: '#FDF5F7',
    isDark: false,
    vars: {
      '--bg-start': '#fdf5f7',
      '--bg-mid': '#f9eaf0',
      '--bg-end': '#f3edf8',
      '--glow-1': 'rgba(244, 178, 198, 0.44)',
      '--glow-2': 'rgba(202, 186, 240, 0.36)',
      '--glow-3': 'rgba(173, 224, 211, 0.28)',
      '--surface-glass': 'rgba(255, 252, 253, 0.74)',
      '--surface-glass-strong': 'rgba(255, 252, 253, 0.90)',
      '--surface-border': 'rgba(255, 255, 255, 0.80)',
      '--surface-shadow': '0 10px 30px rgba(133, 86, 108, 0.12)',
      '--tray-bg': 'rgba(255, 246, 249, 0.62)',
      '--tray-border': 'rgba(229, 194, 209, 0.65)',
      '--cell-open-bg': 'rgba(255, 255, 255, 0.80)',
      '--cell-open-bg-alt': 'rgba(253, 246, 249, 0.84)',
      '--cell-open-border': 'rgba(224, 191, 206, 0.76)',
      '--cell-open-shadow': 'inset 0 1px 0 rgba(255, 255, 255, 0.92), 0 3px 10px rgba(145, 97, 118, 0.08)',
      '--cell-locked-bg': 'rgba(235, 220, 230, 0.44)',
      '--cell-locked-border': 'rgba(208, 182, 198, 0.54)',
      '--card-inner-bg': 'rgba(255, 255, 255, 0.72)',
      '--input-bg': '#ffffff',
      '--input-text': '#452f3d',
      '--text-primary': '#452f3d',
      '--text-secondary': '#7b6070',
      '--text-muted': '#9f8696',
      '--accent-primary': '#d96b90',
      '--accent-primary-soft': 'rgba(217, 107, 144, 0.16)',
      '--accent-secondary': '#7b62c4',
      '--accent-gold': '#cf9532',
      '--accent-mint': '#429e86',
      '--accent-danger': '#c9566a',
      '--record-track': 'rgba(182, 141, 162, 0.22)',
      '--record-fill-start': '#e688a8',
      '--record-fill-end': '#c48ce0',
    },
  },
  {
    id: 'lavender_sunset',
    name: 'Лавандовый закат',
    description: 'Сиреневый воздух и абрикосовый отблеск',
    diamondCost: 30,
    previewSwatches: ['#F3EEFB', '#B9A1EC', '#F6C0A2'],
    themeColor: '#F3EEFB',
    isDark: false,
    vars: {
      '--bg-start': '#f3eefb',
      '--bg-mid': '#efe4f5',
      '--bg-end': '#fcebe2',
      '--glow-1': 'rgba(184, 159, 239, 0.44)',
      '--glow-2': 'rgba(247, 188, 160, 0.36)',
      '--glow-3': 'rgba(234, 164, 211, 0.28)',
      '--surface-glass': 'rgba(252, 249, 255, 0.74)',
      '--surface-glass-strong': 'rgba(252, 249, 255, 0.90)',
      '--surface-border': 'rgba(255, 255, 255, 0.80)',
      '--surface-shadow': '0 10px 30px rgba(99, 76, 142, 0.13)',
      '--tray-bg': 'rgba(248, 242, 255, 0.62)',
      '--tray-border': 'rgba(206, 188, 234, 0.68)',
      '--cell-open-bg': 'rgba(255, 255, 255, 0.80)',
      '--cell-open-bg-alt': 'rgba(247, 242, 255, 0.84)',
      '--cell-open-border': 'rgba(198, 178, 229, 0.76)',
      '--cell-open-shadow': 'inset 0 1px 0 rgba(255, 255, 255, 0.92), 0 3px 10px rgba(105, 81, 148, 0.09)',
      '--cell-locked-bg': 'rgba(222, 211, 238, 0.45)',
      '--cell-locked-border': 'rgba(188, 172, 217, 0.56)',
      '--card-inner-bg': 'rgba(255, 255, 255, 0.72)',
      '--input-bg': '#ffffff',
      '--input-text': '#372c50',
      '--text-primary': '#372c50',
      '--text-secondary': '#6a5b88',
      '--text-muted': '#8f82aa',
      '--accent-primary': '#8a6cd1',
      '--accent-primary-soft': 'rgba(138, 108, 209, 0.16)',
      '--accent-secondary': '#d97fa8',
      '--accent-gold': '#cf9532',
      '--accent-mint': '#459e8d',
      '--accent-danger': '#c75971',
      '--record-track': 'rgba(148, 128, 186, 0.22)',
      '--record-fill-start': '#9d7fe0',
      '--record-fill-end': '#ed9e8e',
    },
  },
  {
    id: 'mint_cream',
    name: 'Мятный крем',
    description: 'Свежий сад, фарфор и утренний чай',
    diamondCost: 30,
    previewSwatches: ['#EEF8F4', '#92D9C2', '#F5DFB0'],
    themeColor: '#EEF8F4',
    isDark: false,
    vars: {
      '--bg-start': '#eef8f4',
      '--bg-mid': '#e5f4ef',
      '--bg-end': '#f6f3e8',
      '--glow-1': 'rgba(136, 214, 188, 0.40)',
      '--glow-2': 'rgba(244, 219, 158, 0.34)',
      '--glow-3': 'rgba(164, 212, 232, 0.28)',
      '--surface-glass': 'rgba(248, 255, 252, 0.74)',
      '--surface-glass-strong': 'rgba(248, 255, 252, 0.90)',
      '--surface-border': 'rgba(255, 255, 255, 0.82)',
      '--surface-shadow': '0 10px 30px rgba(56, 112, 95, 0.11)',
      '--tray-bg': 'rgba(236, 250, 245, 0.62)',
      '--tray-border': 'rgba(176, 222, 206, 0.70)',
      '--cell-open-bg': 'rgba(255, 255, 255, 0.82)',
      '--cell-open-bg-alt': 'rgba(241, 251, 247, 0.85)',
      '--cell-open-border': 'rgba(170, 216, 200, 0.78)',
      '--cell-open-shadow': 'inset 0 1px 0 rgba(255, 255, 255, 0.94), 0 3px 10px rgba(62, 118, 100, 0.08)',
      '--cell-locked-bg': 'rgba(204, 230, 221, 0.46)',
      '--cell-locked-border': 'rgba(159, 204, 189, 0.56)',
      '--card-inner-bg': 'rgba(255, 255, 255, 0.76)',
      '--input-bg': '#ffffff',
      '--input-text': '#223e36',
      '--text-primary': '#223e36',
      '--text-secondary': '#4e7468',
      '--text-muted': '#7a9c91',
      '--accent-primary': '#3da385',
      '--accent-primary-soft': 'rgba(61, 163, 133, 0.16)',
      '--accent-secondary': '#cf9b42',
      '--accent-gold': '#c98e2c',
      '--accent-mint': '#359679',
      '--accent-danger': '#c45b67',
      '--record-track': 'rgba(92, 148, 130, 0.20)',
      '--record-fill-start': '#57ba9c',
      '--record-fill-end': '#e3ba68',
    },
  },
  {
    id: 'night_velvet',
    name: 'Ночной бархат',
    description: 'Глубокие сумерки и золотистые огни',
    diamondCost: 50,
    previewSwatches: ['#231E33', '#9D82DA', '#F0B67F'],
    themeColor: '#231E33',
    isDark: true,
    vars: {
      '--bg-start': '#231e33',
      '--bg-mid': '#2b233d',
      '--bg-end': '#1e2438',
      '--glow-1': 'rgba(160, 122, 228, 0.26)',
      '--glow-2': 'rgba(235, 160, 192, 0.20)',
      '--glow-3': 'rgba(104, 188, 174, 0.18)',
      '--surface-glass': 'rgba(46, 38, 66, 0.72)',
      '--surface-glass-strong': 'rgba(41, 34, 60, 0.92)',
      '--surface-border': 'rgba(218, 200, 245, 0.20)',
      '--surface-shadow': '0 14px 36px rgba(10, 7, 20, 0.45)',
      '--tray-bg': 'rgba(34, 28, 52, 0.66)',
      '--tray-border': 'rgba(182, 158, 222, 0.28)',
      '--cell-open-bg': 'rgba(58, 49, 82, 0.78)',
      '--cell-open-bg-alt': 'rgba(51, 43, 74, 0.80)',
      '--cell-open-border': 'rgba(196, 174, 232, 0.30)',
      '--cell-open-shadow': 'inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 4px 12px rgba(8, 5, 18, 0.32)',
      '--cell-locked-bg': 'rgba(32, 26, 48, 0.56)',
      '--cell-locked-border': 'rgba(148, 128, 184, 0.24)',
      '--card-inner-bg': 'rgba(42, 35, 62, 0.78)',
      '--input-bg': 'rgba(32, 26, 48, 0.92)',
      '--input-text': '#f7eefc',
      '--text-primary': '#f7eefc',
      '--text-secondary': '#cbbad8',
      '--text-muted': '#9686a8',
      '--accent-primary': '#ec8eb0',
      '--accent-primary-soft': 'rgba(236, 142, 176, 0.22)',
      '--accent-secondary': '#b098ee',
      '--accent-gold': '#f0be6a',
      '--accent-mint': '#72cbb0',
      '--accent-danger': '#ef7d8f',
      '--record-track': 'rgba(220, 202, 246, 0.16)',
      '--record-fill-start': '#ec8eb0',
      '--record-fill-end': '#f0be6a',
    },
  },
];

export interface FrameStyleDefinition {
  id: FrameStyleId;
  name: string;
  description: string;
  diamondCost: number;
}

export const FRAME_STYLES: readonly FrameStyleDefinition[] = [
  {
    id: 'porcelain',
    name: 'Фарфор',
    description: 'Мягкие скруглённые ячейки с тёплым бликом',
    diamondCost: 0,
  },
  {
    id: 'gold_filigree',
    name: 'Золотая нить',
    description: 'Тонкая латунная окантовка по краю каждой клетки',
    diamondCost: 25,
  },
  {
    id: 'crystal_facet',
    name: 'Хрустальная грань',
    description: 'Лавандовое свечение и объёмный стеклянный край',
    diamondCost: 40,
  },
];

export interface SparkleStyleDefinition {
  id: SparkleStyleId;
  name: string;
  description: string;
  diamondCost: number;
  colors: string[];
}

export const SPARKLE_STYLES: readonly SparkleStyleDefinition[] = [
  {
    id: 'petals',
    name: 'Лепестки',
    description: 'Нежный вихрь лепестков при каждом слиянии',
    diamondCost: 0,
    colors: ['#F7A7C3', '#FFD9E7', '#B8E5D4', '#F8E3A3'],
  },
  {
    id: 'stardust',
    name: 'Звёздная пыль',
    description: 'Мерцающие золотые и лиловые искорки',
    diamondCost: 20,
    colors: ['#FFE699', '#D6B9FF', '#A7D8FF', '#FFFFFF'],
  },
  {
    id: 'pearls',
    name: 'Перламутр',
    description: 'Радужные бусины и мягкое сияние',
    diamondCost: 35,
    colors: ['#FFF4F8', '#E2F5FF', '#F3E6FF', '#FFF0D6'],
  },
];

export function getThemeDefinition(id: ThemeId): ThemeDefinition {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}
