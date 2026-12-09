/**
 * NutritionTable Component
 *
 * Nutrition for the chosen portion alongside the per-100 g values.
 */

import React from 'react';
import { NUTRIENTS, formatNutrient } from '../lib/nutrition';

function NutritionTable({ per100g, portion, grams }) {
  if (!per100g) {
    return null;
  }

  return (
    <div className="nutrition-section">
      <h3>Nutrition Facts</h3>

      <table className="nutrition-table">
        <thead>
          <tr>
            <th>Nutrient</th>
            <th>Your portion ({grams} g)</th>
            <th>Per 100 g</th>
          </tr>
        </thead>
        <tbody>
          {NUTRIENTS.map(({ key, label }) => (
            <tr key={key} className={`nutrient-row ${key === 'calories' ? 'calories' : ''}`}>
              <td>{key === 'calories' ? <strong>{label}</strong> : label}</td>
              <td>
                {key === 'calories'
                  ? <strong>{formatNutrient(key, portion[key])}</strong>
                  : formatNutrient(key, portion[key])}
              </td>
              <td>{formatNutrient(key, per100g[key])}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default NutritionTable;
