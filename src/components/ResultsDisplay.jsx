/**
 * ResultsDisplay Component
 *
 * Shows the analysis for the recognised food. When the model is unsure
 * (top-1 confidence below 50%) the user confirms the food from the top
 * predictions or the full list, which replaces the notebook's GPT-4o vision
 * fallback.
 */

import React, { useEffect, useMemo, useState } from 'react';
import NutritionTable from './NutritionTable';
import PortionPicker from './PortionPicker';
import HealthinessScore from './HealthinessScore';
import AlternativeSuggester from './AlternativeSuggester';
import { useUser } from '../context/UserContext';
import { analyseFood, confidenceLevel, defaultPortionGrams } from '../lib/analysis';
import { allFoods, NUTRITION_SOURCE } from '../lib/nutrition';
import { logMeal, saveLastAnalysis } from '../lib/storage';

function FoodChooser({ predictions, chosenClass, onChoose }) {
  return (
    <div className="food-chooser">
      <div className="predictions-list">
        {predictions.map((pred) => (
          <button
            key={pred.class}
            className={`prediction-item ${pred.class === chosenClass ? 'selected' : ''}`}
            onClick={() => onChoose(pred.class)}
          >
            <span className="pred-name">{pred.display_name}</span>
            <span className="pred-confidence">{pred.confidence.toFixed(1)}%</span>
          </button>
        ))}
      </div>
      <label className="food-select">
        <span>Not listed? Choose the food:</span>
        <select value={chosenClass || ''} onChange={(e) => e.target.value && onChoose(e.target.value)}>
          <option value="">Select a food…</option>
          {allFoods().map((f) => (
            <option key={f.class} value={f.class}>{f.display_name}</option>
          ))}
        </select>
      </label>
    </div>
  );
}

function ResultsDisplay({ predictions, previewUrl, onReset }) {
  const { profile } = useUser();
  const top = predictions[0];
  const level = confidenceLevel(top.confidence);

  const [chosenClass, setChosenClass] = useState(level === 'unrecognised' ? null : top.class);
  const [grams, setGrams] = useState(() => (chosenClass ? defaultPortionGrams(chosenClass) : 0));
  const [loggedId, setLoggedId] = useState(null);
  const [showAlternatives, setShowAlternatives] = useState(true);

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
    setLoggedId(null);
    setShowAlternatives(true);
  };

  const changeGrams = (g) => {
    setGrams(g);
    setLoggedId(null);
  };

  const handleLogMeal = () => {
    const entry = logMeal({
      food_class: analysis.food_class,
      food_name: analysis.food_name,
      grams: analysis.grams,
      nutrition: analysis.portion,
      healthiness_score: analysis.healthiness.score,
      confidence: chosenClass === top.class ? top.confidence : null,
    });
    setLoggedId(entry.id);
  };

  // Only show the model's confidence when the user kept its top answer
  const chosenPrediction = chosenClass === top.class ? top : null;

  return (
    <div className="results-container">
      <div className="results-image">
        <img src={previewUrl} alt="Analysed food" />
      </div>

      <div className="results-content">
        {level !== 'high' && (
          <div className="low-confidence-warning">
            <div className="warning-icon">⚠</div>
            <h3>{level === 'unrecognised' ? "We couldn't recognise this food" : 'Not completely sure'}</h3>
            <p>
              {level === 'unrecognised'
                ? 'The model is less than 15% confident. Please pick the food below, or try a clearer photo of a single dish.'
                : `The model is only ${top.confidence.toFixed(0)}% confident. Please confirm which food this is.`}
            </p>
            <FoodChooser predictions={predictions} chosenClass={chosenClass} onChoose={chooseFood} />
          </div>
        )}

        {analysis && (
          <>
            <div className="food-identification">
              <h2>{analysis.food_name}</h2>
              <div className="confidence-badge">
                {chosenPrediction
                  ? `Confidence: ${chosenPrediction.confidence.toFixed(1)}%`
                  : 'Chosen by you'}
              </div>
            </div>

            {level === 'high' && predictions.length > 1 && (
              <details className="top-predictions">
                <summary>Wrong food? Other possibilities</summary>
                <FoodChooser predictions={predictions} chosenClass={chosenClass} onChoose={chooseFood} />
              </details>
            )}

            {!analysis.nutrition_available && (
              <div className="no-nutrition-message">
                <p>Nutrition data is not available for this food item.</p>
              </div>
            )}

            {analysis.nutrition_available && analysis.warnings.length > 0 && (
              <div className="diet-warnings">
                {analysis.warnings.map((w) => <p key={w}>⚠ {w}</p>)}
              </div>
            )}

            {analysis.nutrition_available && (
            <div className="high-confidence-results">
              <HealthinessScore healthiness={analysis.healthiness} />

              <PortionPicker foodClass={analysis.food_class} grams={grams} onChange={changeGrams} />

              <NutritionTable per100g={analysis.per_100g} portion={analysis.portion} grams={grams} />

              <div className="recommendations">
                <h3>Recommendations</h3>
                <ul>
                  {analysis.advice.map((rec) => <li key={rec}>{rec}</li>)}
                </ul>
              </div>

              {showAlternatives && analysis.alternatives && (
                <AlternativeSuggester
                  alternatives={analysis.alternatives}
                  originalFood={analysis.food_name}
                  healthinessScore={analysis.healthiness.score}
                  onDismiss={() => setShowAlternatives(false)}
                />
              )}

              <p className="data-source">
                Nutrition: {NUTRITION_SOURCE.name}, “{analysis.usda.description}” (FDC {analysis.usda.fdc_id}).
              </p>
            </div>
            )}
          </>
        )}

        <div className="results-actions">
          {analysis?.nutrition_available && (
            <button onClick={handleLogMeal} className="btn-primary" disabled={!!loggedId}>
              {loggedId ? 'Logged ✓' : 'Log this meal'}
            </button>
          )}
          <button onClick={onReset} className="btn-secondary">
            Analyse Another Image
          </button>
        </div>
      </div>
    </div>
  );
}

export default ResultsDisplay;
