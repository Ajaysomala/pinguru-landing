import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Lock,
  Mail,
  User,
  ShieldCheck,
  Eye,
  EyeOff,
  Briefcase,
  AlertCircle,
  MessageCircle,
  Zap,
} from 'lucide-react';
import { useAuth } from '../App';
import { loginUser, registerUser } from '../lib/api';
import { storage } from '../lib/storage';
import { setPendingRegistrationPassword, clearPendingRegistrationPassword } from '../lib/pendingRegistration';
import '../styles/auth.css';

// Testing-tools hints exist only in non-production builds (build-time
// literal flag; eliminated from production bundles).
const SandboxAuthHints = __PG_NON_PRODUCTION_BUILD__
  ? React.lazy(() => import('../sandbox/AuthHints'))
  : null;

interface AuthPageProps {
  initialMode?: 'login' | 'register';
}

export const AuthPage: React.FC<AuthPageProps> = ({ initialMode = 'login' }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { refresh } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);

  // Login form state - clean defaults
  const [loginEmail, setLoginEmail] = useState(() => {
    const saved = storage.get('pg_verified_email');
    if (saved) {
      storage.remove('pg_verified_email');
      return saved;
    }
    return '';
  });
  const [loginPassword, setLoginPassword] = useState('');

  // Register form state
  const [regFirstName, setRegFirstName] = useState('');
  const [regLastName, setRegLastName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regCategory, setRegCategory] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const calculatePasswordStrength = (pass: string) => {
    let score = 0;
    if (pass.length >= 8) score++;
    if (/[A-Z]/.test(pass)) score++;
    if (/[0-9]/.test(pass)) score++;
    if (/[^A-Za-z0-9]/.test(pass)) score++;
    return score;
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    setErrorMsg(null);
    // Any password held from an earlier registration attempt in this tab
    // is stale once the user goes through sign-in instead; if they are
    // sent to verify, that screen asks them to enter it again.
    clearPendingRegistrationPassword();

    setIsLoading(true);
    try {
      await loginUser(loginEmail, loginPassword);
      const status = await refresh();
      if (status !== 'ok') {
        // Login succeeded but the profile probe failed (500/offline):
        // stay here with an honest message instead of bouncing via /dashboard.
        setErrorMsg('Signed in, but we could not load your workspace. Please try again in a moment.');
        return;
      }
      const from = (location.state as { from?: string } | null)?.from;
      navigate(from && from.startsWith('/') && !from.startsWith('//') ? from : '/dashboard');
    } catch (err: unknown) {
      // Rate limiting (429) and Google-only accounts are enforced by the backend; show its message as-is.
      const msg = err instanceof Error ? err.message : 'Invalid credentials';
      setErrorMsg(msg);
      if (msg.toLowerCase().includes('not verified')) {
        storage.set('pg_verify_email', loginEmail);
        setTimeout(() => navigate(`/verify?email=${encodeURIComponent(loginEmail)}`), 1500);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    setErrorMsg(null);

    if (!regEmail.trim() || !regPassword.trim() || !regFirstName.trim()) {
      setErrorMsg('Please complete all required fields.');
      return;
    }

    if (regPassword.length < 8) {
      setErrorMsg('Password must be at least 8 characters long.');
      return;
    }

    clearPendingRegistrationPassword();
    setIsLoading(true);
    try {
      await registerUser(regEmail, regFirstName.trim(), regLastName.trim(), regCategory);
      // Password stays in memory only (never web storage) and is sent
      // with the OTP verification, where the backend saves it. If the
      // page is refreshed before verifying, the verify screen asks for
      // it again instead of reading it back from storage.
      setPendingRegistrationPassword(regEmail, regPassword);
      storage.set('pg_verify_email', regEmail);
      navigate(`/verify?email=${encodeURIComponent(regEmail)}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Registration failed';
      setErrorMsg(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const strength = calculatePasswordStrength(mode === 'login' ? loginPassword : regPassword);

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
    <div className="pgc-auth pgc-page">
      {/* Showcase side (desktop): animated example of a comment → DM */}
      <section className="pgc-auth-showcase" aria-label="How PinGuru works">
        <Link to="/" className="pgc-brand">
          <span className="pgc-brand-mark" aria-hidden="true">PG</span>
          <span>PinGuru</span>
        </Link>

        <div className="glass pgc-showcase-panel">
          <h2 className="pgc-showcase-title">
            Comments in.{' '}
            <span className="gradient-text">DMs out.</span>
            <br />
            Automatically.
          </h2>
          <p className="pgc-showcase-copy" style={{ marginTop: 14 }}>
            Someone comments a keyword — the word you choose, like “LINK” — and
            PinGuru instantly sends them a DM with your link, price list or offer.
            No manual replying, even while you sleep.
          </p>
        </div>

        <div className="pgc-demo glass-strong" aria-label="Example of an automatic DM">
          <div className="pgc-demo-head">
            <span>See how it works</span>
            <span className="chip">Example</span>
          </div>
          <div className="pgc-bubble pgc-bubble-in pgc-demo-step pgc-demo-step-1">
            LINK please 🙏
            <span className="pgc-bubble-meta">Comment on your reel</span>
          </div>
          <div className="pgc-demo-note pgc-demo-step pgc-demo-step-2">
            <Zap size={16} aria-hidden="true" />
            <span>PinGuru spots the keyword “LINK”</span>
          </div>
          <div className="pgc-bubble pgc-bubble-out pgc-demo-step pgc-demo-step-3">
            Hi! Here is the link you asked for 👇
            <span className="pgc-bubble-meta">Sent automatically as a DM</span>
          </div>
          <div className="pgc-demo-note pgc-demo-step pgc-demo-step-4">
            <MessageCircle size={16} aria-hidden="true" />
            <span>Works with Hinglish and Telugu, Tamil, Kannada &amp; Malayalam keywords too</span>
          </div>
        </div>

        <div className="pgc-feature-row">
          <span className="chip">Comment → DM</span>
          <span className="chip">Ask to follow first</span>
          <span className="chip">WhatsApp handoff</span>
        </div>
      </section>

      {/* Compact header on mobile — form comes first */}
      <div className="pgc-auth-mobilehead glass">
        <Link to="/" className="pgc-brand">
          <span className="pgc-brand-mark" aria-hidden="true">PG</span>
          <span>PinGuru</span>
        </Link>
        <p className="pgc-showcase-copy" style={{ fontSize: '0.9375rem' }}>
          Comments in. <span className="gradient-text">DMs out.</span> Automatically.
        </p>
      </div>

      {/* Form side */}
      <section className="pgc-auth-formwrap">
        <div className="pgc-auth-card glass">
          <h1 className="pgc-auth-heading">
            {mode === 'login' ? 'Welcome back' : 'Create your account'}
          </h1>
          <p className="pgc-auth-sub">
            {mode === 'login'
              ? 'Sign in to see your flows, DMs and results.'
              : 'Set up automatic Instagram DMs in a few minutes. No card needed to start.'}
          </p>

          <div className="pgc-switch" role="group" aria-label="Sign in or create account">
            <button
              type="button"
              aria-pressed={mode === 'login'}
              onClick={() => {
                setMode('login');
                setErrorMsg(null);
              }}
            >
              Sign in
            </button>
            <button
              type="button"
              aria-pressed={mode === 'register'}
              onClick={() => {
                setMode('register');
                setErrorMsg(null);
              }}
            >
              Create account
            </button>
          </div>

          {errorMsg && (
            <div className="pgc-alert pgc-alert-error" role="alert">
              <AlertCircle size={17} aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          {SandboxAuthHints && (
            <React.Suspense fallback={null}>
              <SandboxAuthHints
                onLoggedIn={async () => {
                  const status = await refresh();
                  if (status !== 'ok') {
                    setErrorMsg('Test login worked, but we could not load your workspace. Please try again.');
                    return;
                  }
                  navigate('/dashboard');
                }}
                onFillEmail={(email) => {
                  setLoginEmail(email);
                  setRegEmail(email);
                  setMode('register');
                  setErrorMsg(null);
                }}
              />
            </React.Suspense>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="pgc-form">
              <div>
                <label htmlFor="login-email" className="label-text">Email address</label>
                <div className="pgc-field">
                  <span className="pgc-field-icon" aria-hidden="true"><Mail size={17} /></span>
                  <input
                    type="email"
                    required
                    id="login-email" autoComplete="email" value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="input-glass pgc-has-icon"
                  />
                </div>
              </div>

              <div>
                <div className="pgc-label-row">
                  <label htmlFor="login-password" className="label-text">Password</label>
                  <Link to="/forgot-password" className="pgc-link" style={{ fontSize: '0.875rem' }}>
                    Forgot password?
                  </Link>
                </div>
                <div className="pgc-field">
                  <span className="pgc-field-icon" aria-hidden="true"><Lock size={17} /></span>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    id="login-password" autoComplete="current-password" value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="input-glass pgc-has-icon pgc-has-toggle"
                  />
                  {passwordToggle}
                </div>
              </div>

              <button type="submit" disabled={isLoading} className="neon-btn pgc-submit">
                {isLoading ? (
                  <>
                    <span className="pgc-spinner" aria-hidden="true" />
                    <span>Signing in…</span>
                  </>
                ) : (
                  <>
                    <span>Sign in to dashboard</span>
                    <ArrowRight size={18} aria-hidden="true" />
                  </>
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="pgc-form">
              <div className="pgc-form-row">
                <div>
                  <label htmlFor="reg-first-name" className="label-text">First name</label>
                  <div className="pgc-field">
                    <span className="pgc-field-icon" aria-hidden="true"><User size={17} /></span>
                    <input
                      type="text"
                      required
                      id="reg-first-name" autoComplete="given-name" value={regFirstName}
                      onChange={(e) => setRegFirstName(e.target.value)}
                      placeholder="e.g. Priya"
                      className="input-glass pgc-has-icon"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="reg-last-name" className="label-text">Last name (optional)</label>
                  <div className="pgc-field">
                    <input
                      type="text"
                      id="reg-last-name" autoComplete="family-name" value={regLastName}
                      onChange={(e) => setRegLastName(e.target.value)}
                      placeholder="e.g. Sharma"
                      className="input-glass"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label htmlFor="reg-email" className="label-text">Email address</label>
                <div className="pgc-field">
                  <span className="pgc-field-icon" aria-hidden="true"><Mail size={17} /></span>
                  <input
                    type="email"
                    required
                    id="reg-email" autoComplete="email" value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="you@example.com"
                    aria-describedby="reg-email-help"
                    className="input-glass pgc-has-icon"
                  />
                </div>
                <p id="reg-email-help" className="help-text">
                  We will email you a 6-digit code to verify this address. Your password is saved only after you verify.
                </p>
              </div>

              <div>
                <label htmlFor="reg-password" className="label-text">Create a password</label>
                <div className="pgc-field">
                  <span className="pgc-field-icon" aria-hidden="true"><Lock size={17} /></span>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    id="reg-password" autoComplete="new-password" value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    aria-describedby="reg-password-help"
                    className="input-glass pgc-has-icon pgc-has-toggle"
                  />
                  {passwordToggle}
                </div>
                <div className="pgc-strength" style={{ marginTop: 10 }}>
                  <div className="pgc-strength-head">
                    <span id="reg-password-help">Password strength</span>
                    <strong>{strength <= 1 ? 'Weak' : strength <= 3 ? 'Good' : 'Strong'}</strong>
                  </div>
                  <div className="pgc-strength-bars" aria-hidden="true">
                    {[1, 2, 3, 4].map((step) => (
                      <span key={step} className={strength >= step ? 'on' : ''} />
                    ))}
                  </div>
                  <p className="help-text" style={{ margin: 0 }}>
                    Tip: mix capital letters, numbers and a symbol like @ or #.
                  </p>
                </div>
              </div>

              <div>
                <label htmlFor="reg-category" className="label-text">
                  What do you do? (optional)
                </label>
                <div className="pgc-field">
                  <span className="pgc-field-icon" aria-hidden="true"><Briefcase size={17} /></span>
                  <input
                    type="text"
                    id="reg-category" autoComplete="organization" value={regCategory}
                    onChange={(e) => setRegCategory(e.target.value)}
                    placeholder="e.g. Creator, boutique, fitness coach"
                    className="input-glass pgc-has-icon"
                  />
                </div>
              </div>

              <p className="pgc-terms">
                By creating an account, you agree to the{' '}
                <Link to="/terms">Terms of Service</Link>{' '}
                and{' '}
                <Link to="/privacy">Privacy Policy</Link>.
              </p>

              <button type="submit" disabled={isLoading} className="neon-btn pgc-submit">
                {isLoading ? (
                  <>
                    <span className="pgc-spinner" aria-hidden="true" />
                    <span>Creating your account…</span>
                  </>
                ) : (
                  <>
                    <span>Create account</span>
                    <ArrowRight size={18} aria-hidden="true" />
                  </>
                )}
              </button>
            </form>
          )}

          <p className="pgc-trust">
            <ShieldCheck size={17} aria-hidden="true" />
            <span>Uses Instagram's official API. We never ask for your Instagram password.</span>
          </p>
        </div>
      </section>
    </div>
  );
};

export default AuthPage;
