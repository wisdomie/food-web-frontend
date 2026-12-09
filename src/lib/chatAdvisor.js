/**
 * Rule-based Diet Advisor. Routes a question to the right "agent" by keywords,
 * like ask_about_food_v2() in notebook 05, and answers from the food database,
 * the meal log and the user's profile. No LLM is involved.
 */

import { allergyWarnings } from './advice';
import { analyseFood, defaultPortionGrams } from './analysis';
import { conflictsWithRestrictions, foodGroup, getAlternatives } from './foodKnowledge';
import { calculateHealthiness } from './healthiness';
import { todaySummary, weeklyStats } from './mealStats';
import { allFoods, foodInfo, portionOptions, REFERENCE_INTAKES } from './nutrition';

// Everyday names that differ from the Food-101 display names
const ALIASES = {
  burger: 'hamburger', cheeseburger: 'hamburger', fries: 'french_fries', chips: 'french_fries',
  wings: 'chicken_wings', salmon: 'grilled_salmon', doughnut: 'donuts', donut: 'donuts',
  cupcake: 'cup_cakes', 'mac and cheese': 'macaroni_and_cheese', carbonara: 'spaghetti_carbonara',
  bolognese: 'spaghetti_bolognese', 'hot dog': 'hot_dog', curry: 'chicken_curry', quesadilla: 'chicken_quesadilla',
  calamari: 'fried_calamari', brownie: 'chocolate_cake', taco: 'tacos', dumpling: 'dumplings',
  pancake: 'pancakes', waffle: 'waffles', 'spring roll': 'spring_rolls', 'onion ring': 'onion_rings',
};

const MEAL_GROUPS = {
  breakfast: ['egg_breakfast', 'sweet_breakfast'],
  lunch: ['salad', 'seafood', 'asian', 'broth_soup', 'sandwich', 'mexican', 'pasta_rice'],
  dinner: ['seafood', 'asian', 'red_meat', 'pasta_rice', 'broth_soup', 'salad', 'mexican'],
  snack: ['snack', 'salad', 'seafood'],
};

// Lunch and dinner suggestions must be a real meal, not a side or starter
const MAIN_MEAL_MIN_PROTEIN_G = 10;

const NUTRIENT_WORDS = { fiber: 'fibre', healthy_fats: 'healthy fats' };

const round = (x) => Math.round(x ?? 0);

/** Lowercase and map common inflections, as in the notebook's router. */
function normalise(text) {
  return text.toLowerCase()
    .replace(/calories|caloric/g, 'calorie')
    .replace(/proteins/g, 'protein').replace(/\bfats\b/g, 'fat')
    .replace(/carbohydrates|carbs/g, 'carb')
    .replace(/grams/g, 'gram').replace(/ounces/g, 'ounce')
    .replace(/healthily/g, 'healthy')
    .replace(/suggests/g, 'suggest').replace(/recommends/g, 'recommend');
}

const hasAny = (q, words) => words.some((w) => q.includes(w));

/** Find a Food-101 dish named in the message (longest name wins). */
export function findFoodInText(text) {
  const q = ` ${text.toLowerCase().replace(/[^a-z\s]/g, ' ').replace(/\s+/g, ' ')} `;
  const candidates = [
    ...allFoods().flatMap((f) => [
      [f.display_name.toLowerCase(), f.class],
      [f.class.replace(/_/g, ' '), f.class],
    ]),
    ...Object.entries(ALIASES),
  ].sort((a, b) => b[0].length - a[0].length);

  for (const [name, foodClass] of candidates) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`\\s${escaped}(s|es)?\\s`);
    if (re.test(q)) return foodClass;
  }
  return null;
}

// ---- Agents ----

function weightAgent(food) {
  const { options } = portionOptions(food.food_class);
  const lines = [`**Portion sizes for ${food.food_name}**`];
  if (food.grams) lines.push(`You chose ${food.grams} g for your analysis.`);
  lines.push(...options.map((p) => `• ${p.description}: ${round(p.grams)} g`));
  lines.push('', 'Weight is estimated from typical serving sizes (USDA), not measured from the photo.');
  return lines.join('\n');
}

function nutritionAgent(food) {
  const { per_100g: n, portion, grams } = food;
  return [
    `**${food.food_name}: nutrition for ${grams} g**`,
    `• Calories: ${round(portion.calories)} kcal`,
    `• Protein: ${round(portion.protein)} g`,
    `• Carbohydrates: ${round(portion.carbohydrates)} g`,
    `• Fat: ${round(portion.fat)} g`,
    `• Fibre: ${round(portion.fiber)} g`,
    `• Sugar: ${round(portion.sugar)} g`,
    `• Sodium: ${round(portion.sodium)} mg`,
    '',
    `Per 100 g: ${round(n.calories)} kcal, ${round(n.protein)} g protein, ${round(n.fat)} g fat.`,
  ].join('\n');
}

function healthinessAgent(food) {
  const { score, category, breakdown } = food.healthiness;
  const lines = [`**${food.food_name} scores ${score}/100 (${category})**`];
  const penalties = Object.entries(breakdown.penalties);
  if (penalties.length) {
    lines.push('Points lost for: ' + penalties.map(([k, v]) => `${k} (-${v})`).join(', '));
  }
  const bonuses = Object.entries(breakdown.bonuses);
  if (bonuses.length) {
    lines.push('Points gained for: ' + bonuses.map(([k, v]) => `${NUTRIENT_WORDS[k] || k} (+${v})`).join(', '));
  }
  lines.push('', ...food.advice);
  return lines.join('\n');
}

function coachAgent(food, profile) {
  const restrictions = profile?.dietary_restrictions || [];
  const lines = [`**Healthier alternatives to ${food.food_name}**`];
  for (const alt of getAlternatives(food.food_class)) {
    lines.push(`• **${alt.name}**: ${alt.explanation} (${alt.benefit})`);
  }
  if (food.warnings.length) lines.push('', ...food.warnings);
  if (restrictions.length) lines.push('', 'Choose options that fit your dietary restrictions.');
  return lines.join('\n');
}

function progressAgent(q, meals, profile) {
  const target = profile?.calorie_target || REFERENCE_INTAKES.calories;
  if (!meals.length) {
    return "You haven't logged any meals yet. Analyse a photo and tap **Log this meal** to start tracking.";
  }

  if (!q.includes('today') && hasAny(q, ['week', 'so far', 'doing', 'progress'])) {
    const w = weeklyStats(meals);
    return [
      '**Your last 7 days**',
      `• Meals logged: ${w.total_meals} across ${w.days_with_meals} day(s)`,
      `• Average: ${round(w.averages.calories)} kcal and ${round(w.averages.protein)} g protein per tracked day`,
      `• Average healthiness: ${w.average_healthiness}/100`,
      '',
      w.averages.calories > target * 1.1
        ? `That's above your ${target} kcal target on average. Lighter portions on a few days would help.`
        : `That's within your ${target} kcal target on average. Keep it up!`,
    ].join('\n');
  }

  const t = todaySummary(meals).totals;
  if (q.includes('protein')) {
    const goal = REFERENCE_INTAKES.protein;
    return t.protein >= goal
      ? `You've had **${round(t.protein)} g of protein** today, which meets the ${goal} g reference intake.`
      : `You've had **${round(t.protein)} g of protein** today, ${round(goal - t.protein)} g short of the ${goal} g reference intake. Eggs, fish, chicken, beans or Greek yogurt would close the gap.`;
  }
  return [
    '**Today so far**',
    `• ${round(t.calories)} of ${target} kcal`,
    `• Protein ${round(t.protein)} g · Carbs ${round(t.carbs)} g · Fat ${round(t.fat)} g`,
    `• Average healthiness: ${t.average_healthiness}/100`,
  ].join('\n');
}

function suggestionAgent(q, profile, meals) {
  const meal = Object.keys(MEAL_GROUPS).find((m) => q.includes(m)) || 'lunch';
  const groups = MEAL_GROUPS[meal];
  const restrictions = profile?.dietary_restrictions || [];
  const target = profile?.calorie_target || REFERENCE_INTAKES.calories;
  const remaining = target - todaySummary(meals).totals.calories;

  const ranked = allFoods()
    .filter((f) => groups.includes(foodGroup(f.class)))
    .filter((f) => foodInfo(f.class).per_100g?.calories != null)
    .filter((f) => !conflictsWithRestrictions(f.class, restrictions))
    .filter((f) => allergyWarnings(f.class, f.display_name, profile?.allergies).length === 0)
    .map((f) => {
      const grams = defaultPortionGrams(f.class);
      const per100g = foodInfo(f.class).per_100g;
      return {
        ...f,
        grams,
        kcal: ((per100g.calories ?? 0) * grams) / 100,
        protein: ((per100g.protein ?? 0) * grams) / 100,
        score: calculateHealthiness(per100g, f.class).score,
      };
    })
    .filter((f) => !['lunch', 'dinner'].includes(meal) || f.protein >= MAIN_MEAL_MIN_PROTEIN_G)
    .filter((f) => meals.length === 0 || f.kcal <= Math.max(remaining, 300))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  if (!ranked.length) return `I couldn't find a ${meal} option that fits your restrictions and remaining calories.`;
  const lines = [`**Ideas for ${meal}**`];
  lines.push(...ranked.map((f) => `• **${f.display_name}**: ${f.score}/100 healthiness, about ${round(f.kcal)} kcal for ${round(f.grams)} g`));
  if (meals.length) lines.push('', `You have about ${round(Math.max(remaining, 0))} kcal left of your ${target} kcal for today.`);
  return lines.join('\n');
}

const HELP = [
  "I'm a rule-based Diet Advisor. I can answer questions about your last analysed food, any of the 101 foods I know, or your meal log. Try:",
  '• "How many calories are in pizza?"',
  '• "Is this healthy?"',
  '• "Suggest healthier alternatives to fries"',
  '• "How big is a portion of sushi?"',
  '• "How am I doing this week?"',
  '• "What should I eat for dinner?"',
].join('\n');

/**
 * @param {string} message
 * @param {{ profile: object|null, meals: object[], lastAnalysis: {food_class: string, grams: number}|null }} context
 */
export function respond(message, { profile = null, meals = [], lastAnalysis = null } = {}) {
  const q = normalise(message);

  if (hasAny(q, ['what should i eat', 'meal idea', 'what to eat', 'suggest a meal', 'for lunch', 'for dinner', 'for breakfast', 'a snack'])
      && !hasAny(q, ['alternative', 'instead'])) {
    return suggestionAgent(q, profile, meals);
  }
  if (hasAny(q, ['this week', 'how am i doing', 'so far', 'today', 'getting enough', 'my progress', 'have i eaten'])) {
    return progressAgent(q, meals, profile);
  }

  const named = findFoodInText(message);
  const foodClass = named || lastAnalysis?.food_class;
  const isFoodQuestion = hasAny(q, ['gram', 'weigh', 'portion', 'serving', 'size', 'ounce', 'calorie', 'protein',
    'carb', 'fat', 'nutrition', 'macro', 'sugar', 'sodium', 'fibre', 'fiber', 'healthy', 'score', 'good for',
    'alternative', 'instead', 'healthier', 'advice', 'suggest', 'recommend', 'swap']);

  if (!isFoodQuestion) {
    return named ? `Do you want the nutrition, healthiness score, portion sizes or healthier alternatives for **${foodInfo(named).display_name}**?` : HELP;
  }
  if (!foodClass) {
    return 'Which food do you mean? Name one (e.g. "calories in a burger") or analyse a photo first.';
  }

  const grams = !named && lastAnalysis?.grams ? lastAnalysis.grams : defaultPortionGrams(foodClass);
  const food = analyseFood(foodClass, grams, profile);

  if (hasAny(q, ['gram', 'weigh', 'portion', 'serving', 'size', 'ounce'])) return weightAgent(food);
  if (!food.nutrition_available) return `Sorry, I don't have nutrition data for ${food.food_name}.`;
  if (hasAny(q, ['healthier', 'alternative', 'instead', 'suggest', 'recommend', 'swap', 'advice'])) return coachAgent(food, profile);
  if (hasAny(q, ['calorie', 'protein', 'carb', 'fat', 'nutrition', 'macro', 'sugar', 'sodium', 'fibre', 'fiber'])) return nutritionAgent(food);
  return healthinessAgent(food);
}
