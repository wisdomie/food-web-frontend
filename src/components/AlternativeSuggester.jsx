/**
 * AlternativeSuggester Component
 *
 * Displays healthier alternatives when an unhealthy food is detected.
 * Appears proactively when the healthiness score is below 60.
 */

import React from 'react';
import { useNavigate } from 'react-router-dom';

function AlternativeSuggester({ alternatives, originalFood, healthinessScore, onDismiss }) {
  const navigate = useNavigate();

  const getHealthinessLabel = (score) => {
    if (score < 40) return { label: 'Low', color: '#f44336' };
    if (score < 60) return { label: 'Below Average', color: '#ff9800' };
    return { label: 'Average', color: '#ffc107' };
  };

  const healthLabel = getHealthinessLabel(healthinessScore);

  return (
    <div className="alternative-suggester">
      <div className="suggester-header">
        <div className="header-icon">💡</div>
        <div className="header-content">
          <h3>Healthier Alternatives</h3>
          <p>
            <span className="original-food">{originalFood}</span> has a{' '}
            <span className="health-label" style={{ color: healthLabel.color }}>
              {healthLabel.label.toLowerCase()}
            </span>{' '}
            healthiness score ({Math.round(healthinessScore)}/100).
            Consider these alternatives:
          </p>
        </div>
        {onDismiss && (
          <button className="btn-dismiss" onClick={onDismiss} title="Dismiss">
            ×
          </button>
        )}
      </div>

      <div className="alternatives-list">
        {alternatives.map((alt) => (
          <div key={alt.name} className="alternative-card">
            <div className="alt-name">{alt.name}</div>
            <div className="alt-explanation">{alt.explanation}</div>
            <div className="alt-benefit">
              <span className="benefit-icon">✓</span>
              {alt.benefit}
            </div>
          </div>
        ))}
      </div>

      <div className="suggester-actions">
        <button className="btn-primary btn-advisor" onClick={() => navigate('/chat')}>
          Ask the Diet Advisor
        </button>
      </div>
    </div>
  );
}

export default AlternativeSuggester;
