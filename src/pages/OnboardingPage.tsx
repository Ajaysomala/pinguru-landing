import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle, Check } from 'lucide-react';
import { updateOnboarding, getMe } from '../lib/api';
import { useAuth } from '../App';
import { BUSINESS_CATEGORIES } from '../lib/types';
import '../styles/auth.css';

const steps = ['About you', 'Your work', 'Done'];

const OnboardingPage: React.FC = () => {
  const navigate  = useNavigate();
  const { refresh } = useAuth();
  const [step, setStep]           = useState(0);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName]   = useState('');
  const [category, setCategory]   = useState('');
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState('');

  // Pre-fill from registration data — skip name step if already set
  useEffect(() => {
    getMe().then(user => {
      if (user?.first_name) {
        setFirstName(user.first_name);
        setLastName(user.last_name || '');
        setCategory(user.business_category || '');
        setStep(1); // skip to Business step
      }
    }).catch(() => {});
  }, []);

  const handleNext = () => {
    if (step === 0) {
      if (!firstName.trim()) { setError('First name is required'); return; }
      setError(''); setStep(1);
    }
  };

  const handleSubmit = async () => {
    if (loading) return;
    if (!category) { setError('Please select a business category'); return; }
    setLoading(true); setError('');
    try {
      await updateOnboarding({ first_name: firstName.trim(), last_name: lastName.trim(), business_category: category });
      await refresh(); // clear onboarding_complete in auth state before navigating
      setStep(2);
      setTimeout(() => navigate('/dashboard'), 1800);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Setup failed. Please try again.');
    } finally { setLoading(false); }
  };

  // Setup checklist shown on the showcase side. Only the steps the user
  // has actually finished are marked done; the rest is what's next.
  const checklist = [
    {
      title: 'Verify your email',
      note: 'Done — your account is confirmed.',
      state: 'done',
    },
    {
      title: 'Tell us about you',
      note: 'Your name and what you do, so templates fit your work.',
      state: step === 0 ? 'current' : 'done',
    },
    {
      title: 'Connect Instagram',
      note: 'Next, on your dashboard. Uses Instagram\'s official login — we never see your password.',
      state: step === 2 ? 'current' : 'todo',
    },
    {
      title: 'Create your first flow',
      note: 'A flow is your automatic reply setup: pick a keyword, write the DM, done.',
      state: 'todo',
    },
  ] as const;

  return (
    <div className="pgc-auth pgc-page">
      {/* Showcase side: setup checklist */}
      <section className="pgc-auth-showcase" aria-label="Setup checklist">
        <div className="pgc-brand" aria-label="PinGuru">
          <span className="pgc-brand-mark" aria-hidden="true">PG</span>
          <span>PinGuru</span>
        </div>

        <div className="glass pgc-showcase-panel">
          <h2 className="pgc-showcase-title">
            Almost ready to <span className="gradient-text">automate</span>
          </h2>
          <p className="pgc-showcase-copy" style={{ marginTop: 14 }}>
            Two quick questions, then you connect Instagram and create your
            first automatic DM. The whole setup takes a few minutes.
          </p>
        </div>

        <ol className="pgc-checklist glass pgc-showcase-panel">
          {checklist.map((item, i) => (
            <li key={item.title} className={item.state === 'todo' ? '' : item.state}>
              <span className="pgc-check-icon" aria-hidden="true">
                {item.state === 'done' ? <Check size={15} /> : i + 1}
              </span>
              <span>
                <strong>{item.title}</strong>
                <span>{item.note}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      {/* Compact header on mobile */}
      <div className="pgc-auth-mobilehead glass">
        <div className="pgc-brand" aria-label="PinGuru">
          <span className="pgc-brand-mark" aria-hidden="true">PG</span>
          <span>PinGuru</span>
        </div>
        <p className="pgc-showcase-copy" style={{ fontSize: '0.9375rem' }}>
          Almost ready to <span className="gradient-text">automate</span> — two quick questions.
        </p>
      </div>

      {/* Form side */}
      <section className="pgc-auth-formwrap">
        <div className="pgc-auth-card glass">
          <ol
            className="pgc-steps"
            role="progressbar"
            aria-label="Onboarding progress"
            aria-valuemin={1}
            aria-valuemax={3}
            aria-valuenow={step + 1}
          >
            {steps.map((label, i) => {
              const state = i < step ? 'done' : i === step ? 'current' : '';
              return (
                <li key={label} className={`pgc-step ${state}`} aria-current={state === 'current' ? 'step' : undefined}>
                  <span className="pgc-step-dot">
                    {state === 'done' ? <Check size={15} aria-hidden="true" /> : i + 1}
                  </span>
                  <span className="pgc-step-label">{label}</span>
                </li>
              );
            })}
          </ol>

          {step === 0 && (
            <div>
              <h1 className="pgc-auth-heading">What's your name?</h1>
              <p className="pgc-auth-sub">This is how PinGuru will greet you in your dashboard.</p>

              {error && (
                <div className="pgc-alert pgc-alert-error" role="alert">
                  <span>{error}</span>
                </div>
              )}

              <div className="pgc-form">
                <div>
                  <label className="label-text" htmlFor="onb-first-name">
                    First name <span aria-hidden="true">*</span>
                  </label>
                  <div className="pgc-field">
                    <input
                      id="onb-first-name" autoComplete="given-name" type="text"
                      className="input-glass" placeholder="e.g. Priya"
                      value={firstName} onChange={e => setFirstName(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && handleNext()}
                      autoFocus
                    />
                  </div>
                </div>
                <div>
                  <label className="label-text" htmlFor="onb-last-name">Last name (optional)</label>
                  <div className="pgc-field">
                    <input
                      id="onb-last-name" autoComplete="family-name" type="text"
                      className="input-glass" placeholder="e.g. Sharma"
                      value={lastName} onChange={e => setLastName(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && handleNext()}
                    />
                  </div>
                </div>
                <button type="button" onClick={handleNext} className="neon-btn pgc-submit">
                  Continue <ArrowRight size={18} aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          {step === 1 && (
            <div>
              <h1 className="pgc-auth-heading">What kind of work do you do?</h1>
              <p className="pgc-auth-sub">
                This helps us suggest DM templates that fit — like price lists for
                shops or booking links for coaches.
              </p>

              {error && (
                <div className="pgc-alert pgc-alert-error" role="alert">
                  <span>{error}</span>
                </div>
              )}

              <div className="pgc-form">
                <div>
                  <label className="label-text" htmlFor="onb-category">
                    Your category <span aria-hidden="true">*</span>
                  </label>
                  <div className="pgc-field">
                    <select
                      id="onb-category"
                      className="input-glass"
                      value={category}
                      onChange={e => setCategory(e.target.value)}
                    >
                      <option value="">Select your category…</option>
                      {BUSINESS_CATEGORIES.map(c => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <p className="help-text">You can change this later in Settings.</p>
                </div>

                <div className="pgc-actions-row">
                  <button type="button" onClick={() => setStep(0)} className="ghost-btn pgc-back-btn">
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={loading}
                    className="neon-btn pgc-submit"
                  >
                    {loading ? (
                      <>
                        <span className="pgc-spinner" aria-hidden="true" />
                        <span>Saving…</span>
                      </>
                    ) : (
                      <>Finish setup <ArrowRight size={18} aria-hidden="true" /></>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="pgc-center">
              <div className="pgc-success-tile" aria-hidden="true">
                <CheckCircle size={34} />
              </div>
              <h1 className="pgc-auth-heading">You're all set, {firstName}!</h1>
              <p className="pgc-auth-sub" style={{ marginBottom: 8 }}>
                Taking you to your dashboard, where you can connect Instagram
                and create your first flow…
              </p>
              <div
                className="pgc-spinner"
                role="status"
                aria-label="Loading your dashboard"
                style={{ margin: '14px auto 4px', borderColor: 'var(--pgc-track)', borderTopColor: 'var(--pgc-violet)' }}
              />
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default OnboardingPage;
