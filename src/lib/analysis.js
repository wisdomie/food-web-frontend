/**
 * Builds a complete analysis for one food (the MultiAgentOrchestrator flow from
 * notebook 05: prediction -> nutrition -> healthiness -> coaching), entirely
 * in the browser.
 */

import { getAdvice } from './advice';
import { getAlternatives } from './foodKnowledge';
import { calculateHealthiness } from './healthiness';
import { foodInfo, portionOptions, scaleNutrients } from './nutrition';

// Same thresholds as ask_about_food_v2 in notebook 05
export const CONFIDENCE_THRESHOLD = 50; // below this, ask the user to confirm the food
export const RECOGNITION_FLOOR = 15; // below this, the prediction isn't meaningful
const ALTERNATIVES_BELOW_SCORE = 60;

export function confidenceLevel(confidence) {
  if (confidence < RECOGNITION_FLOOR) return 'unrecognised';
  if (confidence < CONFIDENCE_THRESHOLD) return 'low';
  return 'high';
}

/**
 * @param {string} foodClass - Food-101 class
 * @param {number} grams - portion weight
 * @param {object|null} profile - saved user profile
 */
export function analyseFood(foodClass, grams, profile) {
  const info = foodInfo(foodClass);
  if (!info) return null;

  const per100g = info.per_100g;
  if (per100g?.calories == null) {
    // No USDA data: show the food without a score rather than a misleading one
    return { food_class: foodClass, food_name: info.display_name, grams, nutrition_available: false };
  }
  const portion = scaleNutrients(per100g, grams);
  const healthiness = calculateHealthiness(per100g, foodClass);
  const { advice, warnings } = getAdvice({
    foodClass, foodName: info.display_name, per100g, portion, grams, healthiness, profile,
  });

  return {
    food_class: foodClass,
    food_name: info.display_name,
    nutrition_available: true,
    usda: { fdc_id: info.usda_fdc_id, description: info.usda_description, data_type: info.usda_data_type },
    per_100g: per100g,
    grams,
    portion,
    healthiness,
    advice,
    warnings,
    alternatives: healthiness.score < ALTERNATIVES_BELOW_SCORE ? getAlternatives(foodClass) : null,
  };
}

export function defaultPortionGrams(foodClass) {
  const { options, defaultIndex } = portionOptions(foodClass);
  return options[defaultIndex].grams;
}
