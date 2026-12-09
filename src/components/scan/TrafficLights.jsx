/**
 * UK front-of-pack traffic-light label for the chosen portion.
 * Each colour is backed by a LOW / MED / HIGH text label.
 */

import React from 'react';
import { trafficLights } from '../../lib/trafficLights';

const LEVEL_TEXT = { low: 'Low', medium: 'Med', high: 'High' };

function format(amount, unit) {
  if (amount == null) return 'N/A';
  if (unit === 'kcal') return `${Math.round(amount)} kcal`;
  return `${amount < 10 ? amount.toFixed(1) : Math.round(amount)} g`;
}

function TrafficLights({ per100g, portion, grams }) {
  const lights = trafficLights(per100g, portion);

  return (
    <section className="card">
      <div className="card-head">
        <h3>Each {grams} g portion contains</h3>
      </div>
      <div className="lights">
        {lights.map((l) => (
          <div key={l.key} className={`light ${l.level || ''}`}>
            <span className="light-label">{l.label}</span>
            <span className="light-amount">{format(l.amount, l.unit)}</span>
            <span className="light-level">{l.level ? LEVEL_TEXT[l.level] : ' '}</span>
            <span className="light-ri">{l.percentRI == null ? '–' : `${l.percentRI}%`}</span>
          </div>
        ))}
      </div>
      <p className="source">
        % of an adult’s reference intake. Colours use UK front-of-pack thresholds per 100 g.
        Saturated fat isn’t in this dataset.
      </p>
    </section>
  );
}

export default TrafficLights;
