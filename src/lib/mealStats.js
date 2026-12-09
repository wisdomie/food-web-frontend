/**
 * Daily and weekly summaries of the meal log.
 */

const dayKey = (date) => {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

function sumNutrients(meals) {
  const totals = { calories: 0, protein: 0, carbs: 0, fat: 0, sugar: 0, sodium: 0, fiber: 0 };
  for (const m of meals) {
    const n = m.nutrition || {};
    totals.calories += n.calories || 0;
    totals.protein += n.protein || 0;
    totals.carbs += n.carbohydrates || 0;
    totals.fat += n.fat || 0;
    totals.sugar += n.sugar || 0;
    totals.sodium += n.sodium || 0;
    totals.fiber += n.fiber || 0;
  }
  return totals;
}

function averageHealthiness(meals) {
  const scored = meals.filter((m) => m.healthiness_score != null);
  if (!scored.length) return 0;
  return Math.round(scored.reduce((s, m) => s + m.healthiness_score, 0) / scored.length);
}

export function todaySummary(meals, now = new Date()) {
  const today = dayKey(now);
  const todays = meals.filter((m) => dayKey(m.logged_at) === today);
  return {
    meals: todays,
    totals: { ...sumNutrients(todays), average_healthiness: averageHealthiness(todays) },
  };
}

/** The last 7 days (including today). Averages are over days with at least one meal. */
export function weeklyStats(meals, now = new Date()) {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    days.push(dayKey(d));
  }

  const dailyData = days.map((date) => {
    const dayMeals = meals.filter((m) => dayKey(m.logged_at) === date);
    const totals = sumNutrients(dayMeals);
    return { date, calories: Math.round(totals.calories), protein: totals.protein, meal_count: dayMeals.length };
  });

  const tracked = dailyData.filter((d) => d.meal_count > 0);
  const weekMeals = meals.filter((m) => days.includes(dayKey(m.logged_at)));
  const avg = (key) => (tracked.length ? tracked.reduce((s, d) => s + d[key], 0) / tracked.length : 0);

  return {
    averages: { calories: avg('calories'), protein: avg('protein') },
    daily_data: dailyData,
    total_meals: weekMeals.length,
    days_with_meals: tracked.length,
    average_healthiness: averageHealthiness(weekMeals),
  };
}

/**
 * Consecutive days with at least one logged meal, ending today (or yesterday,
 * so the streak isn't lost before today's first meal is logged).
 */
export function loggingStreak(meals, now = new Date()) {
  const logged = new Set(meals.map((m) => dayKey(m.logged_at)));
  const day = new Date(now);
  if (!logged.has(dayKey(day))) day.setDate(day.getDate() - 1);
  let streak = 0;
  while (logged.has(dayKey(day))) {
    streak += 1;
    day.setDate(day.getDate() - 1);
  }
  return streak;
}
