/**
 * Circular meter. The track is a light step of the fill's own colour so the
 * state reads around the whole ring.
 */

import React from 'react';

function Ring({ fraction, color, className = 'ring', stroke = 14, label, children }) {
  const r = 50 - stroke / 2;
  const circumference = 2 * Math.PI * r;
  const filled = Math.max(0, Math.min(1, fraction)) * circumference;

  return (
    <div className={className} role="img" aria-label={label}>
      <svg viewBox="0 0 100 100">
        <circle
          cx="50" cy="50" r={r} fill="none" strokeWidth={stroke}
          stroke={`color-mix(in srgb, ${color} 18%, var(--surface))`}
        />
        <circle
          cx="50" cy="50" r={r} fill="none" strokeWidth={stroke} strokeLinecap="round"
          stroke={color} strokeDasharray={`${filled} ${circumference}`}
        />
      </svg>
      <div className="value" aria-hidden="true">{children}</div>
    </div>
  );
}

export default Ring;
