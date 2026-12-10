import { describe, expect, it } from 'vitest';
import { hasActive } from './effects';

const fx = (over = {}) => ({ id: 'x', n: 'Bless', cl: 5, rem: 30, tot: 30, ...over });

describe('hasActive', () => {
  it('finds a running effect with the same name and caster level, ignoring case', () => {
    expect(hasActive([fx()], 'bless', 5)).toBe(true);
    expect(hasActive([fx()], '  BLESS ', 5)).toBe(true);
  });

  it('allows the same spell at a different caster level', () => {
    expect(hasActive([fx()], 'Bless', 7)).toBe(false);
  });

  it('does not count expired effects', () => {
    expect(hasActive([fx({ rem: 0 })], 'Bless', 5)).toBe(false);
  });

  it('counts effects without a permanent duration as running', () => {
    expect(hasActive([fx({ rem: null })], 'Bless', 5)).toBe(true);
  });

  it('treats a missing caster level as level 1', () => {
    expect(hasActive([fx({ cl: undefined })], 'Bless', undefined)).toBe(true);
    expect(hasActive([fx({ cl: undefined })], 'Bless', 3)).toBe(false);
  });

  it('is false for an empty list', () => {
    expect(hasActive([], 'Bless', 5)).toBe(false);
  });
});
