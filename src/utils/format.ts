const COMPACT_SUFFIXES = [
  '',
  'K',
  'M',
  'B',
  'T',
  'Qa',
  'Qi',
  'Sx',
  'Sp',
  'Oc',
  'No',
  'Dc',
] as const;

function formatWithSuffix(num: number, highPrecision: boolean): string {
  if (!Number.isFinite(num)) return '0';
  const sign = num < 0 ? '-' : '';
  const abs = Math.abs(num);
  if (abs < 1_000) return `${sign}${Math.round(abs).toLocaleString('ru-RU')}`;

  let tier = Math.min(
    COMPACT_SUFFIXES.length - 1,
    Math.floor(Math.log10(abs) / 3),
  );
  let scaled = abs / Math.pow(1000, tier);
  let decimals = highPrecision ? (scaled >= 100 ? 1 : 2) : 1;

  // Prevent rounding to "1000M" instead of "1B"
  if (
    Number(scaled.toFixed(decimals)) >= 1000 &&
    tier < COMPACT_SUFFIXES.length - 1
  ) {
    tier += 1;
    scaled = abs / Math.pow(1000, tier);
    decimals = highPrecision ? (scaled >= 100 ? 1 : 2) : 1;
  }

  const formatted = scaled.toFixed(decimals).replace(/\.?0+$/, '');
  return `${sign}${formatted}${COMPACT_SUFFIXES[tier]}`;
}

/**
 * Compact display for currencies, prices, and floating rewards.
 * Exact below 10 000; compact K/M/B/T/Qa/Qi... from 10 000 upward.
 */
export function formatCompact(num: number, compact: boolean = true): string {
  if (!Number.isFinite(num)) return '0';
  if (!compact || Math.abs(num) < 10_000) {
    return Math.round(num).toLocaleString('ru-RU');
  }
  return formatWithSuffix(num, Math.abs(num) >= 1_000_000);
}

/**
 * Score & achievement value display.
 * Exact integer with spaces below 1 000 000; compact M/B/T/Qa/Qi... from 1 000 000 upward (unless compact=false).
 */
export function formatScore(num: number, compact: boolean = true): string {
  if (!Number.isFinite(num)) return '0';
  if (!compact || Math.abs(num) < 1_000_000) {
    return Math.round(num).toLocaleString('ru-RU');
  }
  return formatWithSuffix(num, true);
}

/**
 * Formats remaining milliseconds as MM:SS for timed booster countdowns.
 */
export function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}
