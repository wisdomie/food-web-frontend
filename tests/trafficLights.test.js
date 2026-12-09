import { describe, expect, it } from 'vitest';
import { levelFor, trafficLights } from '../src/lib/trafficLights';
import { loggingStreak } from '../src/lib/mealStats';

describe('traffic lights', () => {
  it('uses the UK per-100 g thresholds', () => {
    expect(levelFor('fat', 3)).toBe('low');
    expect(levelFor('fat', 10)).toBe('medium');
    expect(levelFor('fat', 17.6)).toBe('high');
    expect(levelFor('sugar', 22.5)).toBe('medium');
    expect(levelFor('salt', 1.6)).toBe('high');
  });

  it('converts sodium to salt and reports % of reference intake per portion', () => {
    const per100g = { calories: 250, fat: 10, sugar: 4, sodium: 600 };
    const portion = { calories: 500, fat: 20, sugar: 8, sodium: 1200 };
    const [energy, fat, sugar, salt] = trafficLights(per100g, portion);
    expect(energy).toMatchObject({ level: null, percentRI: 25 });
    expect(fat).toMatchObject({ level: 'medium', percentRI: 29 });
    expect(sugar).toMatchObject({ level: 'low', percentRI: 9 });
    expect(salt.amount).toBeCloseTo(3); // 1200 mg sodium = 3 g salt
    expect(salt).toMatchObject({ level: 'medium', percentRI: 50 }); // 1.5 g/100 g is on the medium side
  });
});

describe('loggingStreak', () => {
  const now = new Date('2026-12-10T12:00:00');
  const at = (daysAgo) => ({ logged_at: new Date(now.getTime() - daysAgo * 86400000).toISOString() });

  it('counts consecutive days ending today', () => {
    expect(loggingStreak([at(0), at(1), at(2), at(4)], now)).toBe(3);
  });

  it("keeps yesterday's streak until today is logged", () => {
    expect(loggingStreak([at(1), at(2)], now)).toBe(2);
    expect(loggingStreak([at(2)], now)).toBe(0);
  });
});
