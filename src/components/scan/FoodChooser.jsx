/**
 * "Is this right?" picker: the model's top predictions with their confidence,
 * plus the full list of 101 foods.
 */

import React from 'react';
import { allFoods } from '../../lib/nutrition';

function FoodChooser({ predictions, chosenClass, onChoose }) {
  return (
    <div className="chooser">
      <div className="chooser-list">
        {predictions.map((p) => (
          <button
            key={p.class}
            type="button"
            className="chooser-option"
            aria-pressed={p.class === chosenClass}
            onClick={() => onChoose(p.class)}
          >
            <span>{p.display_name}</span>
            <span className="pct">{p.confidence < 0.1 ? '<0.1' : p.confidence.toFixed(1)}%</span>
            <span className="chooser-bar" aria-hidden="true">
              <span style={{ width: `${Math.max(1, p.confidence)}%` }} />
            </span>
          </button>
        ))}
      </div>
      <label className="field">
        <span className="small muted">Not listed? Pick from all 101 foods</span>
        <select value={chosenClass || ''} onChange={(e) => e.target.value && onChoose(e.target.value)}>
          <option value="">Choose a food…</option>
          {allFoods().map((f) => <option key={f.class} value={f.class}>{f.display_name}</option>)}
        </select>
      </label>
    </div>
  );
}

export default FoodChooser;
