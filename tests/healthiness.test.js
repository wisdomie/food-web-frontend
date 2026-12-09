/**
 * The JS healthiness score must match HealthinessCalculator in notebook 05.
 * Expected values were computed by hand from the notebook's formula.
 */

import { describe, expect, it } from 'vitest';
import { calculateHealthiness, categoryFor } from '../src/lib/healthiness';

describe('calculateHealthiness', () => {
  it('gives no penalties below the NHS "medium" thresholds', () => {
    const result = calculateHealthiness({ calories: 50, fat: 1, sugar: 2, sodium: 50, protein: 0, fiber: 0 });
    expect(result.score).toBe(100);
    expect(result.breakdown.penalties).toEqual({});
    expect(result.category).toBe('Very Healthy');
  });

  it('scales penalties linearly between medium and high thresholds', () => {
    // calories 250: (150 / 300) * 25 = 12.5; fat 10.25: (7.25 / 14.5) * 25 = 12.5
    const result = calculateHealthiness({ calories: 250, fat: 10.25, sugar: 0, sodium: 0, protein: 0, fiber: 0 });
    expect(result.breakdown.penalties).toEqual({ calories: 12.5, fat: 12.5 });
    expect(result.score).toBe(75);
  });

  it('caps each penalty at its maximum', () => {
    const result = calculateHealthiness({ calories: 900, fat: 50, sugar: 60, sodium: 2000, protein: 0, fiber: 0 });
    expect(result.breakdown.penalties).toEqual({ calories: 25, fat: 25, sugar: 20, sodium: 15 });
    expect(result.score).toBe(15);
    expect(result.category).toBe('Very Unhealthy');
  });

  it('adds protein and fibre bonuses (max 5 each)', () => {
    // protein 10 -> 2, fibre 30 -> capped 5
    const result = calculateHealthiness({ calories: 400, fat: 17.5, sugar: 0, sodium: 0, protein: 10, fiber: 30 });
    expect(result.breakdown.bonuses).toEqual({ protein: 2, fiber: 5 });
    expect(result.score).toBe(57); // 100 - 25 - 25 + 7
  });

  it('applies the healthy-fat bonus and picks the category from the final score', () => {
    // Without the bonus: 100 - 12.5 (fat 10.25) = 87.5 + protein 4 = 91.5 -> +15 capped at 100
    const salmon = calculateHealthiness({ calories: 100, fat: 10.25, sugar: 0, sodium: 0, protein: 20, fiber: 0 }, 'grilled_salmon');
    expect(salmon.score).toBe(100);
    expect(salmon.breakdown.bonuses.healthy_fats).toBe(8.5);

    // 100 - 25 (calories) - 25 (fat) = 50, +15 healthy fats = 65 -> "Healthy"
    // (the notebook picked the category before the bonus and said "Moderate")
    const guac = calculateHealthiness({ calories: 400, fat: 17.5, sugar: 0, sodium: 0, protein: 0, fiber: 0 }, 'guacamole');
    expect(guac.score).toBe(65);
    expect(guac.category).toBe('Healthy');
  });

  it('maps scores to categories', () => {
    expect(categoryFor(80)).toBe('Very Healthy');
    expect(categoryFor(79)).toBe('Healthy');
    expect(categoryFor(40)).toBe('Moderate');
    expect(categoryFor(20)).toBe('Unhealthy');
    expect(categoryFor(19)).toBe('Very Unhealthy');
  });
});
