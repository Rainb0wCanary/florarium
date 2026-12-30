import { describe, expect, it } from 'vitest';
import { formatCompact, formatScore } from '../format';

describe('number formatting', () => {
  it('formats currencies and large numbers cleanly up to trillions and beyond', () => {
    expect(formatCompact(0)).toBe('0');
    expect(formatCompact(9999)).toBe((9999).toLocaleString('ru-RU'));
    expect(formatCompact(17800)).toBe('17.8K');
    expect(formatCompact(1_321_900_000)).toBe('1.32B');
    expect(formatCompact(170_782_670_684)).toBe('170.8B');
    expect(formatCompact(1_500_000_000_000)).toBe('1.5T');
    expect(formatCompact(500_000_000_000_000)).toBe('500T');
    expect(formatCompact(9_000_000_000_000_000)).toBe('9Qa');
  });

  it('prevents 1000M rounding overflow and handles non-finite inputs', () => {
    expect(formatCompact(999_999_990)).toBe('1B');
    expect(formatScore(999_999_990)).toBe('1B');
    expect(formatCompact(Number.NaN)).toBe('0');
    expect(formatScore(Number.POSITIVE_INFINITY)).toBe('0');
  });

  it('keeps scores exact below 1M and switches to compact notation at 1M+', () => {
    expect(formatScore(500_000)).toBe((500_000).toLocaleString('ru-RU'));
    expect(formatScore(1_000_000)).toBe('1M');
    expect(formatScore(676_190_613)).toBe('676.2M');
    expect(formatScore(170_782_670_684)).toBe('170.8B');
    expect(formatCompact(32_460_000, false)).toBe((32_460_000).toLocaleString('ru-RU'));
    expect(formatScore(170_782_670_684, false)).toBe((170_782_670_684).toLocaleString('ru-RU'));
  });
});
