/**
 * Fails the production build if src/data/nutrition.json hasn't been generated
 * from USDA yet, so a deploy can't ship without nutrition data.
 */

import fs from 'node:fs';

const data = JSON.parse(fs.readFileSync(new URL('../src/data/nutrition.json', import.meta.url)));
const foods = Object.values(data.foods || {});
const withCalories = foods.filter((f) => f.per_100g?.calories != null).length;

if (!data.fetched || withCalories === 0) {
  console.error(
    'src/data/nutrition.json is a placeholder with no nutrient values.\n' +
    'Generate it with scripts/bake_nutrition.py in the food-recognition-nutrition repo.'
  );
  process.exit(1);
}
console.log(`Nutrition data: ${withCalories}/${foods.length} foods, fetched ${data.fetched}`);
