/**
 * Profile: goals, dietary restrictions, allergies and calorie target, which
 * personalise advice, warnings and meal ideas. Stored in this browser only.
 */

import React, { useState } from 'react';
import Icon from '../components/Icon';
import { useUser } from '../context/UserContext';
import { clearAllData } from '../lib/storage';

const HEALTH_GOALS = [
  { value: 'lose_weight', label: 'Lose weight' },
  { value: 'gain_weight', label: 'Gain weight' },
  { value: 'build_muscle', label: 'Build muscle' },
  { value: 'eat_healthier', label: 'Eat healthier' },
  { value: 'more_energy', label: 'More energy' },
  { value: 'reduce_sugar', label: 'Reduce sugar' },
  { value: 'heart_health', label: 'Heart health' },
  { value: 'manage_diabetes', label: 'Manage diabetes' },
];

const DIETARY_RESTRICTIONS = [
  { value: 'vegetarian', label: 'Vegetarian' },
  { value: 'vegan', label: 'Vegan' },
  { value: 'pescatarian', label: 'Pescatarian' },
  { value: 'gluten_free', label: 'Gluten-free' },
  { value: 'dairy_free', label: 'Dairy-free' },
  { value: 'nut_free', label: 'Nut-free' },
  { value: 'halal', label: 'Halal' },
  { value: 'kosher', label: 'Kosher' },
  { value: 'low_sodium', label: 'Low sodium' },
  { value: 'low_carb', label: 'Low carb' },
  { value: 'keto', label: 'Keto' },
];

const STEPS = 3;
const toggle = (list, value) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
const labelFor = (options, value) => options.find((o) => o.value === value)?.label ?? value;

function ChipGroup({ options, selected, onToggle, label }) {
  return (
    <div className="option-grid" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" className="chip" aria-pressed={selected.includes(o.value)} onClick={() => onToggle(o.value)}>
          {selected.includes(o.value) && <Icon name="check" size={14} strokeWidth={3} />}
          {o.label}
        </button>
      ))}
    </div>
  );
}

function ProfileSetup({ onDone }) {
  const { profile, updateProfile } = useUser();
  const [step, setStep] = useState(1);
  const [goals, setGoals] = useState(profile?.health_goals || []);
  const [restrictions, setRestrictions] = useState(profile?.dietary_restrictions || []);
  const [allergies, setAllergies] = useState((profile?.allergies || []).join(', '));
  const [calorieTarget, setCalorieTarget] = useState(profile?.calorie_target || '');
  const [error, setError] = useState('');

  const save = () => {
    const target = calorieTarget ? parseInt(calorieTarget, 10) : null;
    if (target != null && (target < 1000 || target > 5000)) {
      setError('Enter a daily target between 1000 and 5000 kcal, or leave it empty.');
      return;
    }
    const result = updateProfile({
      health_goals: goals,
      dietary_restrictions: restrictions,
      allergies: allergies.split(',').map((a) => a.trim()).filter(Boolean),
      calorie_target: target,
    });
    if (result.success) onDone();
    else setError(result.error);
  };

  return (
    <section className="card">
      <p className="eyebrow">Step {step} of {STEPS}</p>
      <div className="progress" aria-hidden="true"><span style={{ width: `${(step / STEPS) * 100}%` }} /></div>

      {step === 1 && (
        <>
          <h2>What are you aiming for?</h2>
          <p className="muted" style={{ margin: '6px 0 16px' }}>Pick any that apply. Advice is tailored to these.</p>
          <ChipGroup options={HEALTH_GOALS} selected={goals} onToggle={(v) => setGoals(toggle(goals, v))} label="Health goals" />
        </>
      )}

      {step === 2 && (
        <>
          <h2>How do you eat?</h2>
          <p className="muted" style={{ margin: '6px 0 16px' }}>We’ll flag dishes that usually don’t fit and leave them out of meal ideas.</p>
          <ChipGroup options={DIETARY_RESTRICTIONS} selected={restrictions} onToggle={(v) => setRestrictions(toggle(restrictions, v))} label="Dietary restrictions" />
        </>
      )}

      {step === 3 && (
        <>
          <h2>A couple of details</h2>
          <p className="muted" style={{ margin: '6px 0 16px' }}>Both optional.</p>
          <div style={{ display: 'grid', gap: 16 }}>
            <div className="field">
              <label htmlFor="allergies">Food allergies</label>
              <input id="allergies" value={allergies} onChange={(e) => setAllergies(e.target.value)} placeholder="e.g. peanuts, shellfish, milk" />
              <span className="hint">Separate with commas. We’ll warn you when a dish typically contains them.</span>
            </div>
            <div className="field">
              <label htmlFor="target">Daily calorie target (kcal)</label>
              <input id="target" type="number" inputMode="numeric" min="1000" max="5000" value={calorieTarget} onChange={(e) => setCalorieTarget(e.target.value)} placeholder="2000" />
              <span className="hint">Leave empty to use the 2000 kcal adult reference intake.</span>
            </div>
            {error && <p className="form-error" role="alert">{error}</p>}
          </div>
        </>
      )}

      <div className="step-actions">
        {step > 1
          ? <button type="button" className="btn btn-ghost" onClick={() => setStep(step - 1)}>Back</button>
          : <button type="button" className="btn btn-ghost" onClick={onDone}>Cancel</button>}
        {step < STEPS
          ? <button type="button" className="btn btn-primary" onClick={() => setStep(step + 1)}>Next</button>
          : <button type="button" className="btn btn-primary" onClick={save}>Save profile</button>}
      </div>
    </section>
  );
}

function ProfilePage() {
  const { profile } = useUser();
  const [editing, setEditing] = useState(!profile);

  const clear = () => {
    if (window.confirm('Delete your profile, meal log and conversations from this browser? This cannot be undone.')) {
      clearAllData();
      window.location.reload();
    }
  };

  return (
    <div className="profile page-enter">
      <div>
        <p className="eyebrow">Personalisation</p>
        <h1 style={{ fontSize: 'clamp(2.2rem, 6vw, 3.2rem)' }}>Your profile</h1>
      </div>

      {editing ? (
        <ProfileSetup onDone={() => setEditing(false)} />
      ) : (
        <section className="card">
          <div className="profile-section">
            <h3>Goals</h3>
            <div className="tag-row">
              {profile.health_goals?.length
                ? profile.health_goals.map((g) => <span key={g} className="tag">{labelFor(HEALTH_GOALS, g)}</span>)
                : <span className="muted small">None set</span>}
            </div>
          </div>
          <div className="profile-section">
            <h3>Diet</h3>
            <div className="tag-row">
              {profile.dietary_restrictions?.length
                ? profile.dietary_restrictions.map((r) => <span key={r} className="tag">{labelFor(DIETARY_RESTRICTIONS, r)}</span>)
                : <span className="muted small">No restrictions</span>}
            </div>
          </div>
          <div className="profile-section">
            <h3>Allergies</h3>
            <div className="tag-row">
              {profile.allergies?.length
                ? profile.allergies.map((a) => <span key={a} className="tag">{a}</span>)
                : <span className="muted small">None</span>}
            </div>
          </div>
          <div className="profile-section">
            <h3>Daily target</h3>
            <p style={{ fontSize: '1.4rem', fontWeight: 800 }}>{profile.calorie_target || 2000} kcal</p>
          </div>
          <div className="step-actions">
            <button type="button" className="btn btn-primary" onClick={() => setEditing(true)}>Edit profile</button>
          </div>
        </section>
      )}

      <section className="card">
        <h3><Icon name="lock" size={18} style={{ verticalAlign: '-3px', marginRight: 6 }} />Your data stays here</h3>
        <p className="muted" style={{ marginTop: 6 }}>
          Photos are analysed on this device and never uploaded. Your profile, meals and chats are saved only in this browser.
        </p>
        <button type="button" className="btn-text danger-link" style={{ marginTop: 12 }} onClick={clear}>
          Delete all my data
        </button>
      </section>
    </div>
  );
}

export default ProfilePage;
