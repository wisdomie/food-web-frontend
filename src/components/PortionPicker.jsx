/**
 * PortionPicker Component
 *
 * Lets the user set the portion weight, from USDA household measures
 * (e.g. "1 slice") or a grams slider. Replaces image-based weight estimation.
 */

import React from 'react';
import { portionOptions } from '../lib/nutrition';

const MIN_GRAMS = 10;
const MAX_GRAMS = 1000;
const STEP = 5;

function PortionPicker({ foodClass, grams, onChange }) {
  const { options } = portionOptions(foodClass);

  return (
    <div className="portion-section">
      <h3>Portion Size</h3>

      <div className="portion-options">
        {options.map((p) => (
          <button
            key={`${p.description}-${p.grams}`}
            className={`portion-option ${Math.round(p.grams) === Math.round(grams) ? 'selected' : ''}`}
            onClick={() => onChange(Math.round(p.grams))}
          >
            <span className="portion-desc">{p.description}</span>
            <span className="portion-grams">{Math.round(p.grams)} g</span>
          </button>
        ))}
      </div>

      <label className="portion-slider">
        <span>Or set the weight: <strong>{grams} g</strong></span>
        <input
          type="range"
          min={MIN_GRAMS}
          max={MAX_GRAMS}
          step={STEP}
          value={grams}
          onChange={(e) => onChange(Number(e.target.value))}
        />
      </label>

      <p className="portion-note">
        Typical serving sizes from USDA. Adjust to match what's on your plate.
      </p>
    </div>
  );
}

export default PortionPicker;
