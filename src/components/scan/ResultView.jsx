/**
 * Review & adjust before logging: confirm the dish, set the portion, then see
 * calories, macros, health score, traffic lights, advice and alternatives.
 */

import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Icon from '../Icon';
import FoodChooser from './FoodChooser';
import HealthScore from './HealthScore';
import TrafficLights from './TrafficLights';
import { useUser } from '../../context/UserContext';
import { analyseFood, confidenceLevel, defaultPortionGrams } from '../../lib/analysis';
import { NUTRIENTS, NUTRITION_SOURCE, REFERENCE_INTAKES, formatNutrient, portionOptions } from '../../lib/nutrition';
import { logMeal, saveLastAnalysis } from '../../lib/storage';
import { makeThumbnail } from '../../lib/thumbnail';

const MIN_GRAMS = 10;
const MAX_GRAMS = 1000;
const STEP_GRAMS = 10;

const MACROS = [
  { key: 'protein', label: 'Protein', color: 'var(--protein)' },
  { key: 'carbohydrates', label: 'Carbs', color: 'var(--carbs)' },
  { key: 'fat', label: 'Fat', color: 'var(--fat)' },
];

function CaloriesCard({ analysis, portionLabel }) {
  const { portion } = analysis;
  return (
    <section className="card">
      <p className="eyebrow">Calories</p>
      <p className="hero-number" style={{ marginTop: 6 }}>
        {Math.round(portion.calories)}<span className="hero-unit">kcal</span>
      </p>
      <p className="hero-sub">{portionLabel}</p>
      <div className="macros">
        {MACROS.map(({ key, label, color }) => {
          const value = portion[key];
          const pct = value == null ? 0 : Math.round((value / REFERENCE_INTAKES[key]) * 100);
          return (
            <div key={key} className="macro">
              <span className="macro-head"><span className="swatch" style={{ background: color }} />{label}</span>
              <span className="macro-value">{value == null ? '–' : Math.round(value)}<small>g</small></span>
              <span className="meter" style={{ background: `color-mix(in srgb, ${color} 18%, var(--surface))` }} aria-hidden="true">
                <span style={{ width: `${Math.min(100, pct)}%`, background: color }} />
              </span>
              <span className="macro-ri">{pct}% of daily RI</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function PortionCard({ foodClass, grams, onChange }) {
  const { options } = portionOptions(foodClass);
  const clamp = (g) => Math.max(MIN_GRAMS, Math.min(MAX_GRAMS, g));
  // Several presets can share a weight; highlight only the first match
  const selected = options.findIndex((p) => Math.round(p.grams) === grams);
  return (
    <section className="card">
      <div className="card-head">
        <h3>Portion</h3>
        <span className="muted small">Adjust to match your plate</span>
      </div>
      <div className="portion-chips" role="group" aria-label="Portion presets">
        {options.map((p, i) => (
          <button
            key={`${p.description}-${p.grams}`}
            type="button"
            className="chip"
            aria-pressed={i === selected}
            onClick={() => onChange(Math.round(p.grams))}
          >
            {p.description}<span className="chip-sub">{Math.round(p.grams)} g</span>
          </button>
        ))}
      </div>
      <div className="stepper">
        <button type="button" aria-label={`Decrease by ${STEP_GRAMS} grams`} onClick={() => onChange(clamp(grams - STEP_GRAMS))}>−</button>
        <input
          type="range" min={MIN_GRAMS} max={MAX_GRAMS} step={5} value={grams}
          aria-label="Portion weight in grams"
          onChange={(e) => onChange(Number(e.target.value))}
        />
        <button type="button" aria-label={`Increase by ${STEP_GRAMS} grams`} onClick={() => onChange(clamp(grams + STEP_GRAMS))}>+</button>
      </div>
      <p className="grams-readout">{grams} g</p>
    </section>
  );
}

function NutritionFacts({ analysis }) {
  return (
    <details className="card facts">
      <summary>Full nutrition facts</summary>
      <table className="facts-table">
        <thead>
          <tr><th>Nutrient</th><th>{analysis.grams} g</th><th>100 g</th></tr>
        </thead>
        <tbody>
          {NUTRIENTS.map(({ key, label }) => (
            <tr key={key} className={key === 'calories' ? 'kcal' : undefined}>
              <td>{label}</td>
              <td>{formatNutrient(key, analysis.portion[key])}</td>
              <td>{formatNutrient(key, analysis.per_100g[key])}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="source">
        {NUTRITION_SOURCE.name}: “{analysis.usda.description}” (FDC {analysis.usda.fdc_id}).
      </p>
    </details>
  );
}

function ResultView({ file, previewUrl, predictions, onRetake }) {
  const { profile } = useUser();
  const navigate = useNavigate();
  const top = predictions[0];
  const level = confidenceLevel(top.confidence);

  const [chosenClass, setChosenClass] = useState(level === 'unrecognised' ? null : top.class);
  const [grams, setGrams] = useState(() => (chosenClass ? defaultPortionGrams(chosenClass) : 0));
  const [showChooser, setShowChooser] = useState(level !== 'high');
  const [logged, setLogged] = useState(false);
  const [logging, setLogging] = useState(false);

  const analysis = useMemo(
    () => (chosenClass ? analyseFood(chosenClass, grams, profile) : null),
    [chosenClass, grams, profile]
  );

  useEffect(() => {
    if (chosenClass) saveLastAnalysis(chosenClass, grams);
  }, [chosenClass, grams]);

  const chooseFood = (foodClass) => {
    setChosenClass(foodClass);
    setGrams(defaultPortionGrams(foodClass));
    setLogged(false);
    if (level === 'high') setShowChooser(false);
  };

  const changeGrams = (g) => {
    setGrams(g);
    setLogged(false);
  };

  const handleLog = async () => {
    setLogging(true);
    logMeal({
      food_class: analysis.food_class,
      food_name: analysis.food_name,
      grams: analysis.grams,
      nutrition: analysis.portion,
      healthiness_score: analysis.healthiness.score,
      healthiness_category: analysis.healthiness.category,
      confidence: chosenClass === top.class ? top.confidence : null,
      thumb: await makeThumbnail(file),
    });
    setLogging(false);
    setLogged(true);
  };

  const preset = analysis && portionOptions(analysis.food_class).options.find((p) => Math.round(p.grams) === grams);
  const portionLabel = preset ? `${preset.description} · ${grams} g` : `${grams} g portion`;
  const matchText = chosenClass === top.class ? `${Math.round(top.confidence)}% match` : 'Picked by you';
  const ready = analysis?.nutrition_available;

  return (
    <div className="result page-enter">
      <aside className="result-aside">
        <div className="photo-card">
          <img src={previewUrl} alt="Your meal" />
          <div className="photo-meta">
            <h2>{analysis ? analysis.food_name : 'Unknown dish'}</h2>
            <div className="match-row">
              {analysis && <span className="match-pill"><Icon name="scan" size={14} />{matchText}</span>}
              <button type="button" className="fix-btn" onClick={() => setShowChooser((s) => !s)} aria-expanded={showChooser}>
                {showChooser ? 'Hide options' : 'Not right?'}
              </button>
            </div>
          </div>
        </div>

        {showChooser && (
          <section className={level === 'high' ? 'card' : 'callout'}>
            {level !== 'high' && (
              <>
                <h3>{level === 'unrecognised' ? 'Which dish is this?' : 'Is this right?'}</h3>
                <p>
                  {level === 'unrecognised'
                    ? "We couldn't recognise this one. Pick it below, or retake with a single dish in frame."
                    : `We're ${Math.round(top.confidence)}% sure. Tap the right one to keep the numbers accurate.`}
                </p>
              </>
            )}
            <FoodChooser predictions={predictions} chosenClass={chosenClass} onChoose={chooseFood} />
          </section>
        )}
      </aside>

      <div className="result-main">
        {analysis && !ready && (
          <section className="card"><p>Nutrition data isn’t available for {analysis.food_name}.</p></section>
        )}

        {ready && (
          <>
            <CaloriesCard analysis={analysis} portionLabel={portionLabel} />
            <PortionCard foodClass={analysis.food_class} grams={grams} onChange={changeGrams} />

            {analysis.warnings.length > 0 && (
              <div className="warnings" role="note">
                {analysis.warnings.map((w) => (
                  <p key={w} className="warning-item"><Icon name="alert" size={18} />{w}</p>
                ))}
              </div>
            )}

            <HealthScore healthiness={analysis.healthiness} per100g={analysis.per_100g} />
            <TrafficLights per100g={analysis.per_100g} portion={analysis.portion} grams={grams} />

            <section className="card">
              <div className="card-head"><h3>Coach’s notes</h3></div>
              <ul className="notes">
                {analysis.advice.map((a) => <li key={a}><Icon name="check" size={16} strokeWidth={3} />{a}</li>)}
              </ul>
            </section>

            {analysis.alternatives && (
              <section className="card">
                <div className="card-head">
                  <h3>Healthier swaps</h3>
                  <button type="button" className="btn-text" onClick={() => navigate('/advisor')}>Ask the advisor</button>
                </div>
                <div className="alts">
                  {analysis.alternatives.map((alt) => (
                    <div key={alt.name} className="alt">
                      <strong>{alt.name}</strong>
                      <p>{alt.explanation}</p>
                      <span className="benefit">{alt.benefit}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <NutritionFacts analysis={analysis} />
          </>
        )}

        <div className="action-bar">
          <button type="button" className="btn btn-ghost" onClick={onRetake}>
            <Icon name="refresh" size={18} />New scan
          </button>
          {ready && (
            logged ? (
              <button type="button" className="btn btn-primary" onClick={() => navigate('/today')}>
                <Icon name="check" size={18} strokeWidth={3} />Logged · View today
              </button>
            ) : (
              <button type="button" className="btn btn-primary" onClick={handleLog} disabled={logging}>
                <Icon name="plus" size={18} strokeWidth={3} />Log meal
              </button>
            )
          )}
        </div>
      </div>
    </div>
  );
}

export default ResultView;
