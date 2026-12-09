/**
 * Routing and answers of the rule-based Diet Advisor, using a small fixed
 * nutrition table so the tests don't depend on the USDA snapshot.
 */

import { describe, expect, it, vi } from 'vitest';

vi.mock('../src/data/nutrition.json', () => {
  const food = (display_name, per_100g, portions = []) => ({
    display_name, usda_fdc_id: 1, usda_description: display_name, usda_data_type: 'test', per_100g, portions,
  });
  return {
    default: {
      source: 'test',
      fetched: '2026-01-01',
      foods: {
        pizza: food('Pizza', { calories: 266, protein: 11, carbohydrates: 33, fat: 10, fiber: 2.3, sugar: 3.6, sodium: 598 },
          [{ description: '1 slice', grams: 107 }, { description: '2 slices', grams: 214 }]),
        grilled_salmon: food('Grilled Salmon', { calories: 206, protein: 22, carbohydrates: 0, fat: 12, fiber: 0, sugar: 0, sodium: 61 }),
        greek_salad: food('Greek Salad', { calories: 90, protein: 3, carbohydrates: 5, fat: 7, fiber: 1.5, sugar: 3, sodium: 300 }),
        french_fries: food('French Fries', { calories: 312, protein: 3.4, carbohydrates: 41, fat: 15, fiber: 3.8, sugar: 0.3, sodium: 400 }),
        omelette: food('Omelette', { calories: 154, protein: 11, carbohydrates: 0.6, fat: 12, fiber: 0, sugar: 0.4, sodium: 155 }),
      },
    },
  };
});

const { respond, findFoodInText } = await import('../src/lib/chatAdvisor');
const { analyseFood } = await import('../src/lib/analysis');

const today = new Date().toISOString();

describe('findFoodInText', () => {
  it('finds display names, plurals and aliases', () => {
    expect(findFoodInText('How many calories in pizza?')).toBe('pizza');
    expect(findFoodInText('are pizzas healthy')).toBe('pizza');
    expect(findFoodInText('alternatives to fries')).toBe('french_fries');
    expect(findFoodInText('I had salmon')).toBe('grilled_salmon');
    expect(findFoodInText('hello there')).toBeNull();
  });
});

describe('respond', () => {
  it('routes nutrition questions to the nutrition agent', () => {
    const reply = respond('How many calories are in pizza?');
    expect(reply).toContain('Pizza: nutrition for 214 g');
    expect(reply).toContain('Calories: 569 kcal'); // 266 * 2.14
  });

  it('uses the last analysed food for "this"', () => {
    const reply = respond('Is this healthy?', { lastAnalysis: { food_class: 'grilled_salmon', grams: 150 } });
    expect(reply).toMatch(/Grilled Salmon scores \d+\/100/);
  });

  it('asks which food when there is no context', () => {
    expect(respond('Is this healthy?')).toMatch(/Which food do you mean/);
  });

  it('suggests alternatives', () => {
    expect(respond('Suggest healthier alternatives to pizza')).toContain('Cauliflower crust pizza');
  });

  it('answers portion questions with USDA measures', () => {
    expect(respond('How big is a portion of pizza?')).toContain('1 slice: 107 g');
  });

  it('summarises today and checks protein', () => {
    const meals = [{ logged_at: today, healthiness_score: 70, nutrition: { calories: 500, protein: 30, carbohydrates: 40, fat: 20 } }];
    expect(respond('How am I doing today?', { meals })).toContain('500 of 2000 kcal');
    expect(respond('Am I getting enough protein?', { meals })).toContain('20 g short');
  });

  it('respects dietary restrictions in meal suggestions', () => {
    const reply = respond('What should I eat for lunch?', { profile: { dietary_restrictions: ['vegetarian'] } });
    expect(reply).not.toContain('Grilled Salmon');
    expect(reply).toContain('Pizza');
  });

  it('leaves out dishes that contain an allergen', () => {
    const reply = respond('What should I eat for lunch?', { profile: { allergies: ['milk'] } });
    expect(reply).not.toContain('Pizza'); // typically contains dairy
    expect(reply).toContain('Grilled Salmon');
  });

  it('only suggests meal-sized dishes for dinner', () => {
    const reply = respond('What should I eat for dinner?');
    expect(reply).toContain('Grilled Salmon');
    expect(reply).not.toContain('Greek Salad'); // under 10 g protein per portion
  });

  it('falls back to help', () => {
    expect(respond('hello')).toMatch(/rule-based Diet Advisor/);
  });
});

describe('analyseFood', () => {
  it('scales nutrition to the portion and warns about restrictions', () => {
    const result = analyseFood('pizza', 107, { dietary_restrictions: ['vegan'], allergies: ['wheat'], health_goals: [] });
    expect(result.portion.calories).toBeCloseTo(284.6, 1);
    expect(result.warnings.join(' ')).toMatch(/dairy.*vegan/);
    expect(result.warnings.join(' ')).toMatch(/wheat/);
  });

  it('offers alternatives below a score of 60', () => {
    expect(analyseFood('french_fries', 150, null).healthiness.score).toBeLessThan(60);
    expect(analyseFood('french_fries', 150, null).alternatives[0].name).toBe('Baked sweet potato fries');
  });

  it('offers no alternatives for healthy food', () => {
    expect(analyseFood('grilled_salmon', 150, null).alternatives).toBeNull();
  });
});
