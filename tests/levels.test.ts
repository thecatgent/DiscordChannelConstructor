import { describe, expect, it } from 'vitest';
import { levelFromXp, xpForLevel } from '../src/database/repositories/levels.js';

describe('level math', () => {
  it('level 0 needs xp >= 0', () => {
    expect(levelFromXp(0)).toBe(0);
  });
  it('xp curve is monotonic', () => {
    for (let i = 0; i < 10; i++) {
      expect(xpForLevel(i + 1)).toBeGreaterThan(xpForLevel(i));
    }
  });
  it('reaches level 1 after enough xp', () => {
    expect(levelFromXp(xpForLevel(0))).toBeGreaterThanOrEqual(1);
  });
});
