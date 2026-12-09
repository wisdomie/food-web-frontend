/**
 * Scanning state: the photo in a viewfinder with a sweeping scan line, and
 * the pipeline's real steps ticking off as they complete.
 */

import React from 'react';
import Icon from '../Icon';

function ScanningView({ previewUrl, step, modelReady, onCancel }) {
  const steps = [
    'Reading your photo',
    modelReady ? 'Recognising the dish' : 'Loading the model (first visit only)',
    'Matching USDA nutrition',
    'Scoring healthiness',
  ];

  return (
    <section className="scanning page-enter" aria-live="polite">
      <div className="viewfinder">
        <img src={previewUrl} alt="Your meal" />
        <span className="corner tl" /><span className="corner tr" />
        <span className="corner bl" /><span className="corner br" />
      </div>
      <ol className="steps">
        {steps.map((label, i) => {
          const state = i < step ? 'done' : i === step ? 'active' : '';
          return (
            <li key={label} className={state}>
              <span className="step-icon">{state === 'done' && <Icon name="check" size={14} strokeWidth={3} />}</span>
              {label}
            </li>
          );
        })}
      </ol>
      <button type="button" className="btn-text" style={{ marginTop: 18 }} onClick={onCancel}>Cancel</button>
    </section>
  );
}

export default ScanningView;
