import React, { useEffect, useState } from 'react';
import { ArrowRight, FlaskConical, RefreshCw } from 'lucide-react';
import {
  fetchSandboxStatus,
  sandboxTestLogin,
  environmentLabel,
  TEST_EMAIL_DOMAIN,
  TEST_OTP,
  type SandboxStatus,
} from './api';
import './sandbox.css';

interface AuthHintsProps {
  /** Called after a successful test login so the auth page can refresh + navigate. */
  onLoggedIn: () => void | Promise<void>;
  /** Fill the normal form instead of one-tap login (register → verify flow). */
  onFillEmail?: (email: string) => void;
}

const FALLBACK_ACCOUNTS = [
  { email: `free@${TEST_EMAIL_DOMAIN}`, plan: 'free' },
  { email: `starter@${TEST_EMAIL_DOMAIN}`, plan: 'starter' },
  { email: `pro@${TEST_EMAIL_DOMAIN}`, plan: 'pro' },
];

function planLabel(plan: string): string {
  const value = plan.trim().toLowerCase();
  return `${value.charAt(0).toUpperCase()}${value.slice(1)} plan`;
}

/**
 * Test sign-in card for the auth page. Only loaded in non-production
 * builds and only shown when the backend confirms sandbox mode.
 * One tap signs in as a seeded test account on that plan — no real
 * account, payment or Instagram connection is involved.
 */
const AuthHints: React.FC<AuthHintsProps> = ({ onLoggedIn, onFillEmail }) => {
  const [status, setStatus] = useState<SandboxStatus | null>(null);
  const [busyEmail, setBusyEmail] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    void fetchSandboxStatus().then((result) => {
      if (alive) setStatus(result);
    });
    return () => { alive = false; };
  }, []);

  if (!status) return null;

  const accounts = status.test_accounts && status.test_accounts.length > 0
    ? status.test_accounts
    : FALLBACK_ACCOUNTS;
  const environment = environmentLabel(status.environment);

  const handleTestLogin = async (email: string) => {
    if (busyEmail) return;
    setBusyEmail(email);
    setError('');
    try {
      await sandboxTestLogin(email, TEST_OTP);
      await onLoggedIn();
    } catch (err) {
      setError(
        err instanceof Error
          ? `${err.message} Check the ${environment.toLowerCase()} backend is running with sandbox mode on, then try again.`
          : `Test sign-in failed. Check the ${environment.toLowerCase()} backend is running with sandbox mode on, then try again.`,
      );
    } finally {
      setBusyEmail(null);
    }
  };

  return (
    <section className="pg-sandbox-card" aria-label="Test sign-in">
      <h2>
        <FlaskConical size={17} aria-hidden="true" />
        Test sign-in
        <span className="pg-sandbox-env-chip">{environment}</span>
      </h2>
      <p>
        Pick a plan to sign in instantly with demo automations and contacts.
        These are test accounts only — nothing here touches production.
      </p>
      <div className="pg-sandbox-plan-list">
        {accounts.map((account) => (
          <button
            key={account.email}
            type="button"
            className="pg-sandbox-plan-btn"
            disabled={busyEmail !== null}
            onClick={() => void handleTestLogin(account.email)}
            aria-label={`Sign in as ${account.email} on the ${planLabel(account.plan)}`}
          >
            <span>
              <span className="pg-sandbox-plan-name">{planLabel(account.plan)}</span>
              <span className="pg-sandbox-plan-email">{account.email}</span>
            </span>
            <span className="pg-sandbox-plan-go" aria-hidden="true">
              {busyEmail === account.email
                ? <RefreshCw size={16} className="animate-spin" />
                : <>Sign in <ArrowRight size={16} /></>}
            </span>
          </button>
        ))}
      </div>
      <p style={{ marginTop: 12 }}>
        Prefer the normal form? Use any <strong>@{TEST_EMAIL_DOMAIN}</strong> email
        with OTP <strong>{TEST_OTP}</strong>.
      </p>
      {onFillEmail && (
        <div className="pg-sandbox-actions">
          <button
            type="button"
            className="ghost-btn"
            disabled={busyEmail !== null}
            onClick={() => onFillEmail(`pro@${TEST_EMAIL_DOMAIN}`)}
          >
            Fill a test email instead
          </button>
        </div>
      )}
      {error && (
        <div className="pg-sandbox-result is-error" role="alert">
          <span className="pg-sandbox-result-title">Test sign-in did not work</span>
          <p className="pg-sandbox-result-next">{error}</p>
        </div>
      )}
    </section>
  );
};

export default AuthHints;
