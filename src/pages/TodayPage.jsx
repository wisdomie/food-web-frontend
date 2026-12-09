/**
 * Today: calories vs target, macros, logged meals, and the last 7 days.
 */

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon';
import Ring from '../components/Ring';
import { CATEGORY_STATUS } from '../components/scan/HealthScore';
import { useUser } from '../context/UserContext';
import { categoryFor } from '../lib/healthiness';
import { loggingStreak, todaySummary, weeklyStats } from '../lib/mealStats';
import { REFERENCE_INTAKES } from '../lib/nutrition';
import { deleteMeal, getMeals } from '../lib/storage';

const MACROS = [
  { key: 'protein', label: 'Protein', color: 'var(--protein)', goal: REFERENCE_INTAKES.protein },
  { key: 'carbs', label: 'Carbs', color: 'var(--carbs)', goal: REFERENCE_INTAKES.carbohydrates },
  { key: 'fat', label: 'Fat', color: 'var(--fat)', goal: REFERENCE_INTAKES.fat },
];

const LABEL_ROW_PX = 24;

const time = (iso) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
const weekday = (date) => new Date(`${date}T00:00`).toLocaleDateString('en-GB', { weekday: 'short' });
const statusFor = (score) => CATEGORY_STATUS[categoryFor(score)];

function WeekChart({ days, target }) {
  const [hover, setHover] = useState(null);
  const max = Math.max(target * 1.15, ...days.map((d) => d.calories));
  const todayKey = days[days.length - 1].date;

  return (
    <>
      <div className="week-chart" role="img" aria-label={`Calories per day for the last 7 days against a ${target} kcal target`}>
        {/* Bars sit above a 24px label row; the target line uses the same plot area */}
        <div className="target-line" style={{ bottom: `calc((100% - ${LABEL_ROW_PX}px) * ${target / max} + ${LABEL_ROW_PX}px)` }}>
          <em>{target} kcal</em>
        </div>
        {days.map((d, i) => (
          <button
            key={d.date}
            type="button"
            className={`week-col${d.date === todayKey ? ' is-today' : ''}`}
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
            onFocus={() => setHover(i)}
            onBlur={() => setHover(null)}
            aria-label={`${weekday(d.date)}: ${d.calories} kcal, ${d.meal_count} meals`}
          >
            <span className="week-track">
              <span className="week-bar" style={{ height: d.calories ? `${(d.calories / max) * 100}%` : 0 }} />
            </span>
            <span>{weekday(d.date)}</span>
            {hover === i && (
              <span className="tooltip">{d.calories} kcal · {d.meal_count} meal{d.meal_count === 1 ? '' : 's'}</span>
            )}
          </button>
        ))}
      </div>
      <details className="table-toggle">
        <summary>Show as table</summary>
        <table>
          <thead><tr><th>Day</th><th>Meals</th><th>kcal</th></tr></thead>
          <tbody>
            {days.map((d) => <tr key={d.date}><td>{weekday(d.date)}</td><td>{d.meal_count}</td><td>{d.calories}</td></tr>)}
          </tbody>
        </table>
      </details>
    </>
  );
}

function TodayPage() {
  const { profile } = useUser();
  const [meals, setMeals] = useState(() => getMeals());
  const target = profile?.calorie_target || REFERENCE_INTAKES.calories;

  const { meals: todays, totals } = todaySummary(meals);
  const week = weeklyStats(meals);
  const streak = loggingStreak(meals);
  const eaten = Math.round(totals.calories);
  const remaining = target - eaten;
  const over = remaining < 0;

  const remove = (id) => {
    deleteMeal(id);
    setMeals(getMeals());
  };

  return (
    <div className="today page-enter">
      <div className="today-head">
        <div>
          <p className="eyebrow">{new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h1 style={{ fontSize: 'clamp(2.2rem, 6vw, 3.2rem)' }}>Today</h1>
        </div>
        {streak > 0 && <span className="streak"><Icon name="flame" size={18} />{streak}-day streak</span>}
      </div>

      <div className="today-grid">
        <section className="card ring-card">
          <Ring
            fraction={eaten / target}
            color={over ? 'var(--critical)' : 'var(--brand)'}
            label={`${eaten} of ${target} kcal eaten`}
          >
            <strong>{Math.abs(remaining)}</strong>
            <span>{over ? 'kcal over' : 'kcal left'}</span>
          </Ring>
          <div className="ring-stats">
            <div className="ring-stat"><span className="muted small">Eaten</span><strong>{eaten} kcal</strong></div>
            <div className="ring-stat"><span className="muted small">Daily target</span><strong>{target} kcal</strong></div>
            {totals.average_healthiness > 0 && (
              <div className="ring-stat">
                <span className="muted small">Average health score</span>
                <span className={`status status-${statusFor(totals.average_healthiness)}`}>
                  <span className="status-dot" />{totals.average_healthiness}/100 · {categoryFor(totals.average_healthiness)}
                </span>
              </div>
            )}
          </div>
        </section>

        <section className="card">
          <div className="card-head"><h3>Macros</h3><span className="muted small">vs adult reference intake</span></div>
          <div className="macro-rows">
            {MACROS.map((m) => {
              const value = totals[m.key];
              return (
                <div key={m.key} className="macro-row">
                  <span><span className="swatch" style={{ background: m.color }} />{m.label}</span>
                  <span className="small"><strong>{Math.round(value)}</strong> / {m.goal} g</span>
                  <span className="meter" style={{ background: `color-mix(in srgb, ${m.color} 18%, var(--surface))` }}>
                    <span style={{ width: `${Math.min(100, (value / m.goal) * 100)}%`, background: m.color }} />
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <section className="card">
        <div className="card-head">
          <h3>Meals today</h3>
          <Link to="/" className="btn-text">Scan a meal</Link>
        </div>
        {todays.length === 0 ? (
          <div className="empty">
            <Icon name="plate" size={40} strokeWidth={1.5} />
            <p>Nothing logged yet today.</p>
            <Link to="/" className="btn btn-primary"><Icon name="camera" />Scan your first meal</Link>
          </div>
        ) : (
          <ul className="meal-list">
            {[...todays].reverse().map((m) => (
              <li key={m.id} className="meal">
                {m.thumb
                  ? <img className="meal-thumb" src={m.thumb} alt="" />
                  : <span className="meal-thumb"><Icon name="plate" /></span>}
                <div>
                  <div className="meal-name">{m.food_name}</div>
                  <div className="meal-meta">{time(m.logged_at)} · {m.grams} g</div>
                </div>
                <div className="meal-kcal">
                  {Math.round(m.nutrition?.calories || 0)} kcal
                  {m.healthiness_score != null && (
                    <div className={`status status-${statusFor(m.healthiness_score)}`}>
                      <span className="status-dot" />{m.healthiness_score}
                    </div>
                  )}
                </div>
                <button type="button" className="meal-del" onClick={() => remove(m.id)} aria-label={`Remove ${m.food_name}`}>
                  <Icon name="trash" size={18} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card">
        <div className="card-head">
          <h3>Last 7 days</h3>
          <span className="muted small">
            {week.days_with_meals ? `${Math.round(week.averages.calories)} kcal avg on ${week.days_with_meals} tracked day${week.days_with_meals === 1 ? '' : 's'}` : 'No meals yet'}
          </span>
        </div>
        <WeekChart days={week.daily_data} target={target} />
      </section>
    </div>
  );
}

export default TodayPage;
