/**
 * UK front-of-pack "traffic light" label (Department of Health / FSA guidance).
 * Colour comes from the per-100 g value; the amount and % of the reference
 * intake (RI) are for the chosen portion, as on UK packaging.
 * Saturated fat isn't in the nutrition data, so it is left out.
 */

import { REFERENCE_INTAKES } from './nutrition';

// Per 100 g of food: low <= low, high > high, medium in between
const THRESHOLDS = {
  fat: { low: 3, high: 17.5 },
  sugar: { low: 5, high: 22.5 },
  salt: { low: 0.3, high: 1.5 },
};

const SALT_RI_G = 6;
const sodiumToSalt = (mg) => (mg == null ? null : (mg * 2.5) / 1000);

export function levelFor(nutrient, per100g) {
  if (per100g == null) return null;
  const t = THRESHOLDS[nutrient];
  if (per100g <= t.low) return 'low';
  if (per100g > t.high) return 'high';
  return 'medium';
}

/**
 * @returns {Array<{key, label, amount, unit, percentRI, level}>}
 * level is null for energy (not colour-coded) or when data is missing.
 */
export function trafficLights(per100g, portion) {
  const salt100 = sodiumToSalt(per100g.sodium);
  const saltPortion = sodiumToSalt(portion.sodium);
  const pct = (value, ri) => (value == null ? null : Math.round((value / ri) * 100));

  return [
    {
      key: 'energy', label: 'Energy', amount: portion.calories, unit: 'kcal',
      percentRI: pct(portion.calories, REFERENCE_INTAKES.calories), level: null,
    },
    {
      key: 'fat', label: 'Fat', amount: portion.fat, unit: 'g',
      percentRI: pct(portion.fat, REFERENCE_INTAKES.fat), level: levelFor('fat', per100g.fat),
    },
    {
      key: 'sugar', label: 'Sugars', amount: portion.sugar, unit: 'g',
      percentRI: pct(portion.sugar, REFERENCE_INTAKES.sugar), level: levelFor('sugar', per100g.sugar),
    },
    {
      key: 'salt', label: 'Salt', amount: saltPortion, unit: 'g',
      percentRI: pct(saltPortion, SALT_RI_G), level: levelFor('salt', salt100),
    },
  ];
}
