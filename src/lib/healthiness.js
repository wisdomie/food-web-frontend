/**
 * Healthiness score (0-100), ported from HealthinessCalculator in notebook 05.
 * Thresholds follow the NHS traffic-light system, per 100 g.
 *
 * One change from the notebook: the category is decided after the healthy-fat
 * adjustment, so a score of 85 is always "Very Healthy". The notebook picked the
 * category first, which could label a final score of 85 as "Healthy".
 */

// Where penalties begin (NHS "medium" start)
export const MEDIUM_START = { calories: 100, fat: 3.0, sugar: 5.0, sodium: 120 };
// Where the full penalty is reached (NHS "high" threshold)
export const HIGH_THRESHOLD = { calories: 400, fat: 17.5, sugar: 22.5, sodium: 600 };
export const MAX_PENALTY = { calories: 25, fat: 25, sugar: 20, sodium: 15 };

// Foods whose fat is mostly beneficial (omega-3, monounsaturated). Without this,
// grilled salmon is penalised like deep-fried food.
const HEALTHY_FAT_CLASSES = new Set([
  'grilled_salmon', 'salmon', 'sashimi', 'tuna_tartare', 'ceviche',
  'grilled_chicken', 'chicken_breast',
  'caesar_salad', 'greek_salad', 'caprese_salad',
  'guacamole', 'edamame',
  'scallops', 'crab_cakes', 'oysters', 'mussels',
  'eggs_benedict', 'omelette',
]);
export const HEALTHY_FAT_BONUS = 15;

const CATEGORIES = [
  [80, 'Very Healthy'],
  [60, 'Healthy'],
  [40, 'Moderate'],
  [20, 'Unhealthy'],
];

const round1 = (x) => Math.round(x * 10) / 10;

export function categoryFor(score) {
  const match = CATEGORIES.find(([threshold]) => score >= threshold);
  return match ? match[1] : 'Very Unhealthy';
}

/**
 * @param {object} per100g - calories, protein, fat, fiber, sugar, sodium per 100 g
 * @param {string} [foodClass] - Food-101 class, e.g. "grilled_salmon"
 */
export function calculateHealthiness(per100g, foodClass) {
  if (!per100g) return null;

  let score = 100;
  const penalties = {};
  const bonuses = {};

  for (const nutrient of Object.keys(MEDIUM_START)) {
    const value = per100g[nutrient] || 0;
    if (value > MEDIUM_START[nutrient]) {
      const span = HIGH_THRESHOLD[nutrient] - MEDIUM_START[nutrient];
      const excess = value - MEDIUM_START[nutrient];
      const penalty = Math.min(MAX_PENALTY[nutrient], (excess / span) * MAX_PENALTY[nutrient]);
      score -= penalty;
      penalties[nutrient] = round1(penalty);
    }
  }

  // Bonuses, capped at 10 in total
  let totalBonus = 0;
  const protein = per100g.protein || 0;
  if (protein > 0) {
    const bonus = Math.min(protein / 5, 5);
    totalBonus += bonus;
    bonuses.protein = round1(bonus);
  }
  const fiber = per100g.fiber || 0;
  if (fiber > 0) {
    const bonus = Math.min(fiber / 3, 5);
    totalBonus += bonus;
    bonuses.fiber = round1(bonus);
  }
  score += Math.min(totalBonus, 10);
  score = Math.max(0, Math.min(100, score));

  if (foodClass && HEALTHY_FAT_CLASSES.has(foodClass.toLowerCase().replace(/ /g, '_'))) {
    const before = score;
    score = Math.min(100, score + HEALTHY_FAT_BONUS);
    if (score > before) bonuses.healthy_fats = round1(score - before);
  }

  const finalScore = Math.trunc(score);
  return {
    score: finalScore,
    category: categoryFor(finalScore),
    breakdown: { base_score: 100, penalties, bonuses, final_score: finalScore },
  };
}
