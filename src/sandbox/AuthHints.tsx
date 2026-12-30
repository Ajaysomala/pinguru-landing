import React, { useEffect, useState } from 'react';
import { FlaskConical, RefreshCw } from 'lucide-react';
import { fetchSandboxStatus, sandboxTestLogin, TEST_EMAIL_DOMAIN, TEST_OTP, type SandboxStatus } from './api';
import './sandbox.css';

interface AuthHintsProps {
  /** Called after a successful test login so the auth page can refresh + navigate. */
  onLoggedIn: () => void | Promise<void>;
  /** Fill the normal form instead of one-tap login (register → verify flow). */
  onFillEmail?: (email: string) => void;
}

const TEST_ACCOUNTS = [
  { email: `free@${TEST_EMAIL_DOMAIN}`, label: 'Free plan' },
  { email: `starter@${TEST_EMAIL_DOMAIN}`, label: 'Starter plan' },
  { email: `pro@${TEST_EMAIL_DOMAIN}`, label: 'Pro plan' },
];

/**
 * Sandbox test-login card for the auth page. Only loaded in
 * non-production builds and only shown when the backend confirms
 * sandbox mode. One tap signs in as a seeded test account.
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

  const handleTestLogin = async (email: string) => {
    if (busyEmail) return;
    setBusyEmail(email);
    setError('');
    try {
      await sandboxTestLogin(email, TEST_OTP);
      await onLoggedIn();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Test login failed. Is the sandbox backend running?');
    } finally {
      setBusyEmail(null);
    }
  };

  return (
    <section className="pg-sandbox-card" aria-label="Sandbox test accounts">
      <h2>
        <FlaskConical size={16} aria-hidden="true" style={{ verticalAlign: '-3px', marginRight: 6 }} />
        Sandbox test accounts
      </h2>
      <p>
        One tap signs you in with demo data. Or use any{' '}
        <strong>@{TEST_EMAIL_DOMAIN}</strong> email in the normal form with OTP{' '}
        <strong>{TEST_OTP}</strong>.
      </p>
      <div className="pg-sandbox-actions">
        {TEST_ACCOUNTS.map((account) => (
          <button
            key={account.email}
            type="button"
            className="ghost-btn"
            disabled={busyEmail !== null}
            onClick={() => void handleTestLogin(account.email)}
            aria-label={`Sign in as ${account.email} (${account.label})`}
          >
            {busyEmail === account.email
              ? <RefreshCw size={14} className="animate-spin" aria-hidden="true" />
              : null}
            {account.label}
          </button>
        ))}
        {onFillEmail && (
          <button
            type="button"
            className="ghost-btn"
            disabled={busyEmail !== null}
            onClick={() => onFillEmail(`pro@${TEST_EMAIL_DOMAIN}`)}
          >
            Fill test email instead
          </button>
        )}
      </div>
      <p style={{ marginTop: 10, fontSize: '0.8125rem' }}>
        {TEST_ACCOUNTS.map((a) => a.email).join(' · ')} — OTP {TEST_OTP}
      </p>
      {error && (
        <div className="pg-sandbox-result is-error" role="alert">{error}</div>
      )}
    </section>
  );
};

export default AuthHints;
