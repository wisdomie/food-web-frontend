/**
 * Rule-based dietary advice (the CoachAgent fallback from notebook 05),
 * extended with notes based on the user's saved profile.
 */

import { foodTags, restrictionWarnings } from './foodKnowledge';
import { REFERENCE_INTAKES } from './nutrition';

// Words people type as allergies -> typical-ingredient tags
const ALLERGY_TAGS = [
  [/nut|almond|cashew|walnut|pecan|pistachio|hazelnut/, 'nuts'],
  [/egg/, 'egg'],
  [/milk|dairy|lactose|cheese|cream/, 'dairy'],
  [/wheat|gluten|coeliac|celiac/, 'gluten'],
  [/fish|shellfish|seafood|shrimp|prawn|crab|lobster|mussel|oyster|clam|squid/, 'seafood'],
];

/** The notebook's rule-based advice, using per-100 g values. */
function baseAdvice(foodName, per100g, healthiness) {
  const advice = [];
  const { score } = healthiness;
  if (score >= 80) advice.push(`Great choice! ${foodName} is a nutritious option.`);
  else if (score >= 60) advice.push(`${foodName} is a reasonably healthy choice.`);
  else if (score >= 40) advice.push(`${foodName} is moderate, so enjoy it in reasonable portions.`);
  else advice.push(`Consider healthier alternatives to ${foodName}.`);

  if ((per100g.sodium ?? 0) > 500) advice.push('It is high in sodium, so drink extra water and go easy on salt today.');
  if ((per100g.protein ?? 0) > 20) advice.push('Good protein content for muscle maintenance.');
  if (per100g.fiber != null && per100g.fiber < 2) advice.push('Low in fibre: consider adding vegetables or a wholegrain side.');
  return advice;
}

export function allergyWarnings(foodClass, foodName, allergies = []) {
  const tags = foodTags(foodClass);
  const name = foodName.toLowerCase();
  const warnings = [];
  for (const allergy of allergies) {
    const a = allergy.toLowerCase().trim();
    if (!a) continue;
    const tagMatch = ALLERGY_TAGS.some(([re, tag]) => re.test(a) && tags.includes(tag));
    if (tagMatch || name.includes(a)) {
      warnings.push(`May contain ${allergy.trim()}, which you listed as an allergy. Check the ingredients.`);
    }
  }
  return warnings;
}

function goalNotes(goals, portion, grams) {
  const notes = [];
  const has = (g) => goals.includes(g);
  if (has('lose_weight') && portion.calories > 600) {
    notes.push(`At ${Math.round(portion.calories)} kcal this portion is quite large for weight loss. A smaller portion would help.`);
  }
  if (has('build_muscle') && portion.protein >= 20) {
    notes.push(`${Math.round(portion.protein)} g of protein supports your muscle-building goal.`);
  } else if (has('build_muscle') && portion.protein != null && portion.protein < 10) {
    notes.push('Low in protein for muscle building. Add eggs, chicken, fish, beans or yogurt.');
  }
  if ((has('reduce_sugar') || has('manage_diabetes')) && portion.sugar > 15) {
    notes.push(`This portion has about ${Math.round(portion.sugar)} g of sugar.`);
  }
  if (has('manage_diabetes') && portion.carbohydrates > 60) {
    notes.push(`About ${Math.round(portion.carbohydrates)} g of carbohydrate in ${grams} g. Consider a smaller portion or pairing it with protein and vegetables.`);
  }
  if (has('heart_health') && (portion.sodium > 800 || portion.fat > 30)) {
    notes.push('High in salt or fat for heart health. Balance it with lighter meals today.');
  }
  return notes;
}

function restrictionNotes(restrictions, portion) {
  const notes = [];
  if ((restrictions.includes('keto') || restrictions.includes('low_carb')) && portion.carbohydrates > 20) {
    notes.push(`${Math.round(portion.carbohydrates)} g of carbohydrate is high for a ${restrictions.includes('keto') ? 'keto' : 'low-carb'} diet.`);
  }
  if (restrictions.includes('low_sodium') && portion.sodium > 600) {
    notes.push(`${Math.round(portion.sodium)} mg of sodium is high for a low-sodium diet.`);
  }
  return notes;
}

/**
 * @returns {{ advice: string[], warnings: string[] }}
 */
export function getAdvice({ foodClass, foodName, per100g, portion, grams, healthiness, profile }) {
  const advice = baseAdvice(foodName, per100g, healthiness);
  const warnings = [];

  if (profile) {
    warnings.push(...restrictionWarnings(foodClass, profile.dietary_restrictions));
    warnings.push(...allergyWarnings(foodClass, foodName, profile.allergies));
    advice.push(...goalNotes(profile.health_goals || [], portion, grams));
    advice.push(...restrictionNotes(profile.dietary_restrictions || [], portion));
  }

  if (portion.calories != null) {
    const target = profile?.calorie_target || REFERENCE_INTAKES.calories;
    const pct = Math.round((portion.calories / target) * 100);
    advice.push(profile?.calorie_target
      ? `This portion is ${pct}% of your ${target} kcal daily target.`
      : `This portion is ${pct}% of a typical adult's 2000 kcal daily intake.`);
  }

  return { advice, warnings };
}
