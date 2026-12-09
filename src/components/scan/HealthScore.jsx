/**
 * Health score: a dial plus "what helps" / "what hurts" factor lists, so the
 * number is always explained (penalties and bonuses from notebook 05).
 */

import React from 'react';
import Ring from '../Ring';
import { HEALTHY_FAT_BONUS, HIGH_THRESHOLD, MAX_PENALTY } from '../../lib/healthiness';

export const CATEGORY_STATUS = {
  'Very Healthy': 'good',
  Healthy: 'good',
  Moderate: 'warning',
  Unhealthy: 'serious',
  'Very Unhealthy': 'critical',
};

const PENALTY_INFO = {
  calories: { name: 'Calories', unit: 'kcal' },
  fat: { name: 'Fat', unit: 'g' },
  sugar: { name: 'Sugar', unit: 'g' },
  sodium: { name: 'Sodium', unit: 'mg' },
};
const BONUS_INFO = {
  protein: { name: 'Protein', max: 5, detail: (n) => `${n.protein?.toFixed(1)} g per 100 g` },
  fiber: { name: 'Fibre', max: 5, detail: (n) => `${n.fiber?.toFixed(1)} g per 100 g` },
  healthy_fats: { name: 'Healthy fats', max: HEALTHY_FAT_BONUS, detail: () => 'Mostly omega-3 or unsaturated fat' },
};

function Factor({ name, points, max, sign, detail, color }) {
  return (
    <li className="factor">
      <span className="factor-name">{name}</span>
      <span className="factor-pts">{sign}{points.toFixed(1)}</span>
      <span className="meter" aria-hidden="true">
        <span style={{ width: `${Math.min(100, (points / max) * 100)}%`, background: color }} />
      </span>
      <span className="factor-detail">{detail}</span>
    </li>
  );
}

function HealthScore({ healthiness, per100g }) {
  const { score, category, breakdown } = healthiness;
  const status = CATEGORY_STATUS[category];
  const color = `var(--${status})`;
  const hurts = Object.entries(breakdown.penalties);
  const helps = Object.entries(breakdown.bonuses);

  return (
    <section className="card">
      <div className="score">
        <Ring className="dial" fraction={score / 100} color={color} stroke={12} label={`Health score ${score} out of 100, ${category}`}>
          <strong>{score}</strong>
          <span>/ 100</span>
        </Ring>
        <div>
          <p className="eyebrow">Health score</p>
          <p className={`status status-${status}`} style={{ fontSize: '1.25rem', marginTop: 4 }}>
            <span className="status-dot" />{category}
          </p>
          <p className="muted small" style={{ marginTop: 6 }}>
            Based on NHS traffic-light thresholds per 100 g, with points for protein and fibre.
          </p>
        </div>
      </div>

      <div className="score-lists">
        <div>
          <h3>What hurts</h3>
          {hurts.length ? (
            <ul className="factor-list">
              {hurts.map(([key, pts]) => (
                <Factor
                  key={key}
                  name={PENALTY_INFO[key].name}
                  points={pts}
                  max={MAX_PENALTY[key]}
                  sign="−"
                  color="var(--critical)"
                  detail={`${Math.round(per100g[key])} ${PENALTY_INFO[key].unit} per 100 g · high is over ${HIGH_THRESHOLD[key]}`}
                />
              ))}
            </ul>
          ) : <p className="muted small" style={{ marginTop: 10 }}>Nothing high in calories, fat, sugar or salt.</p>}
        </div>
        <div>
          <h3>What helps</h3>
          {helps.length ? (
            <ul className="factor-list">
              {helps.map(([key, pts]) => (
                <Factor
                  key={key}
                  name={BONUS_INFO[key].name}
                  points={pts}
                  max={BONUS_INFO[key].max}
                  sign="+"
                  color="var(--good)"
                  detail={BONUS_INFO[key].detail(per100g)}
                />
              ))}
            </ul>
          ) : <p className="muted small" style={{ marginTop: 10 }}>No protein or fibre bonus.</p>}
        </div>
      </div>
    </section>
  );
}

export default HealthScore;
