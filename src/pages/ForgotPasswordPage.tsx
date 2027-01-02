import React, { useEffect, useMemo, useState } from 'react';
import PinGuruMark from '../components/PinGuruMark';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle, ArrowLeft, KeyRound, Mail, Eye, EyeOff, Check } from 'lucide-react';
import { requestPasswordReset, resetPassword } from '../lib/api';
import '../styles/auth.css';
import '../styles/connect.css';

const ForgotPasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const emailParam = useMemo(() => searchParams.get('email') || '', [searchParams]);

  const [email, setEmail] = useState(emailParam);
  // Read the emailed reset token once; it is removed from the URL below so it
  // doesn't linger in history, screenshots or Referer headers.
  const [resetToken] = useState(() => searchParams.get('token') || '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [requested, setRequested] = useState(false);

  useEffect(() => {
    if (emailParam) setEmail(emailParam);
  }, [emailParam]);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has('token')) return;
    url.searchParams.delete('token');
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);
  }, []);

  const isResetMode = Boolean(resetToken);

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return; // double-submit guard, same as other auth forms
    setLoading(true);
    setError('');
    setMessage('');

    try {
      const response = await requestPasswordReset(email.trim());
      setRequested(true);
      setMessage(response.message);
      // Token arrives only via the email link — never extract from response body
    } catch (err: unknown) {
      setError((err instanceof Error ? err.message : '') || 'Failed to request password reset');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return; // double-submit guard, same as other auth forms
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    setError('');
    setMessage('');

    try {
      const response = await resetPassword(email.trim(), resetToken.trim(), newPassword);
      setMessage(response.message);
      setTimeout(() => navigate('/login', { replace: true }), 1800);
    } catch (err: unknown) {
      setError((err instanceof Error ? err.message : '') || 'Failed to reset password');
    } finally {
      setLoading(false);
    }
  };

  // Step indicator: 1 email → 2 check inbox → 3 new password
  const currentStep = isResetMode ? 3 : requested ? 2 : 1;
  const stepLabels = ['Your email', 'Check inbox', 'New password'];

  const passwordToggle = (
    <button
      type="button"
      onClick={() => setShowPassword(!showPassword)}
      aria-label={showPassword ? 'Hide password' : 'Show password'}
      aria-pressed={showPassword}
      className="pgc-icon-btn"
    >
      {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
    </button>
  );

  return (
    <div className="pgc-auth-centered pgc-page clear-auth">
      <div className="pgc-auth-card glass">
        <Link to="/" className="pgc-brand" style={{ marginBottom: 20 }}>
          <PinGuruMark size={40} />
          <span>PinGuru</span>
        </Link>

        <ol className="pgc-steps" aria-label="Password reset progress">
          {stepLabels.map((label, i) => {
            const stepNo = i + 1;
            const state = stepNo < currentStep ? 'done' : stepNo === currentStep ? 'current' : '';
            return (
              <li
                key={label}
                className={`pgc-step ${state}`}
                aria-current={state === 'current' ? 'step' : undefined}
              >
                <span className="pgc-step-dot">
                  {state === 'done' ? <Check size={15} aria-hidden="true" /> : stepNo}
                </span>
                <span className="pgc-step-label">{label}</span>
              </li>
            );
          })}
        </ol>

        <h1 className="pgc-auth-heading">
          {isResetMode ? 'Set a new password' : 'Forgot your password?'}
        </h1>
        <p className="pgc-auth-sub">
          {isResetMode
            ? 'Choose a new password for your PinGuru account. You will sign in with it right after.'
            : 'No problem. Enter the email you signed up with and we will send you a secure link to set a new password.'}
        </p>

        {error && (
          <div className="pgc-alert pgc-alert-error" role="alert">
            <AlertCircle size={17} aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {message && !error && (
          <div className="pgc-alert pgc-alert-success" role="status">
            <CheckCircle size={17} aria-hidden="true" />
            <span>{message}</span>
          </div>
        )}

        {isResetMode ? (
          <form className="pgc-form" onSubmit={handleReset}>
            <div>
              <label className="label-text" htmlFor="email">Email address</label>
              <div className="pgc-field">
                <span className="pgc-field-icon" aria-hidden="true"><Mail size={17} /></span>
                <input
                  id="email"
                  className="input-glass pgc-has-icon"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                />
              </div>
            </div>

            <div>
              <label className="label-text" htmlFor="newPassword">New password</label>
              <div className="pgc-field">
                <span className="pgc-field-icon" aria-hidden="true"><KeyRound size={17} /></span>
                <input
                  id="newPassword"
                  className="input-glass pgc-has-icon pgc-has-toggle"
                  type={showPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
                  aria-describedby="new-password-help"
                />
                {passwordToggle}
              </div>
              <p id="new-password-help" className="help-text">
                Use at least 8 characters. A mix of letters, numbers and a symbol is stronger.
              </p>
            </div>

            <div>
              <label className="label-text" htmlFor="confirmPassword">Type it again</label>
              <div className="pgc-field">
                <span className="pgc-field-icon" aria-hidden="true"><KeyRound size={17} /></span>
                <input
                  id="confirmPassword"
                  className="input-glass pgc-has-icon pgc-has-toggle"
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  autoComplete="new-password"
                  placeholder="Repeat your new password"
                />
              </div>
            </div>

            <button type="submit" disabled={loading} className="neon-btn pgc-submit">
              {loading ? (
                <>
                  <span className="pgc-spinner" aria-hidden="true" />
                  <span>Updating password…</span>
                </>
              ) : (
                'Set new password'
              )}
            </button>
          </form>
        ) : (
          <form className="pgc-form" onSubmit={handleRequest}>
            <div>
              <label className="label-text" htmlFor="email">Email address</label>
              <div className="pgc-field">
                <span className="pgc-field-icon" aria-hidden="true"><Mail size={17} /></span>
                <input
                  id="email"
                  className="input-glass pgc-has-icon"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                  placeholder="you@example.com"
                />
              </div>
            </div>

            <button type="submit" disabled={loading} className="neon-btn pgc-submit">
              {loading ? (
                <>
                  <span className="pgc-spinner" aria-hidden="true" />
                  <span>Sending reset link…</span>
                </>
              ) : (
                'Email me a reset link'
              )}
            </button>

            {requested && (
              <p className="help-text" style={{ margin: 0 }}>
                If an account exists for this email, the reset link is on its way.
                It can take a minute — check your spam folder too.
              </p>
            )}
          </form>
        )}

        <p className="pgc-footer-note">
          <Link to="/login" className="pgc-link">
            <ArrowLeft size={16} aria-hidden="true" style={{ marginRight: 6 }} />
            Back to sign in
          </Link>
        </p>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;
