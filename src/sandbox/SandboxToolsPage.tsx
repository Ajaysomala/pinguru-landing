import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Copy,
  CreditCard,
  Database,
  FlaskConical,
  Instagram,
  RefreshCw,
  TriangleAlert,
} from 'lucide-react';
import {
  fetchSandboxStatus,
  sandboxReset,
  sandboxSeed,
  sandboxSimulateBilling,
  sandboxSimulateInstagram,
  environmentLabel,
  SANDBOX_API_BASE,
  TEST_CARD,
  TEST_EMAIL_DOMAIN,
  TEST_OTP,
  type SandboxBillingEvent,
  type SandboxInstagramEvent,
  type SandboxStatus,
} from './api';
import './sandbox.css';

type Result = {
  ok: boolean;
  title: string;
  next: string;
  detail?: string;
} | null;

const BILLING_EVENTS: Array<{ value: SandboxBillingEvent; label: string; hint: string }> = [
  { value: 'subscription.activated', label: 'Activated', hint: 'The plan turns on, using your pending checkout or the plan you pick below.' },
  { value: 'subscription.charged', label: 'Charged (renewal)', hint: 'A renewal payment succeeded and the plan stays on.' },
  { value: 'subscription.halted', label: 'Halted', hint: 'Payments kept failing, so the plan drops back to Free.' },
  { value: 'subscription.paused', label: 'Paused', hint: 'The subscription is paused, so the plan drops back to Free.' },
  { value: 'subscription.resumed', label: 'Resumed', hint: 'The plan is restored after a halt or pause.' },
  { value: 'subscription.cancelled', label: 'Cancelled', hint: 'The plan drops back to Free and cannot be replayed back on.' },
  { value: 'subscription.completed', label: 'Completed', hint: 'All billing cycles finished, so the plan drops back to Free.' },
  { value: 'subscription.expired', label: 'Expired', hint: 'The subscription expired, so the plan drops back to Free.' },
];

const QA_ITEMS: Array<{ id: string; label: string; hint: string }> = [
  { id: 'login-free', label: 'Sign in as the Free test account', hint: `free@${TEST_EMAIL_DOMAIN} from the test sign-in card, or OTP ${TEST_OTP}. The sidebar should show the Free plan.` },
  { id: 'login-starter', label: 'Sign in as the Starter test account', hint: `starter@${TEST_EMAIL_DOMAIN}. WhatsApp handoff should be available on automations.` },
  { id: 'login-pro', label: 'Sign in as the Pro test account', hint: `pro@${TEST_EMAIL_DOMAIN}. Regional-language keyword matching should be available.` },
  { id: 'seed-comment-dm', label: 'Seed demo data, then simulate a “LINK please” comment', hint: 'Use Demo data above, then the Instagram simulator. A DM should appear in the results, Dashboard and Analytics — no real DM is sent.' },
  { id: 'purchase-test-card', label: 'Buy a plan with the test card', hint: `On Plan & Billing, upgrade and pay with ${TEST_CARD.number}. The plan should flip straight away. A wrong card should decline honestly.` },
  { id: 'upgrade-downgrade', label: 'Upgrade, then downgrade with a billing event', hint: 'Send “Halted” below and check the plan drops to Free, then “Resumed” and check it comes back.' },
  { id: 'stop-optout', label: 'Simulate a STOP message', hint: 'Send STOP as a direct message in the Instagram simulator. That contact should be opted out and later keyword DMs should not send.' },
  { id: 'whatsapp-link', label: 'Check the WhatsApp handoff link', hint: 'On a Starter or Pro automation with WhatsApp handoff on, trigger the keyword and confirm the simulated DM contains a wa.me link. No real WhatsApp message is sent.' },
  { id: 'reset-cleanup', label: 'Reset the test account when you finish', hint: 'Demo data goes back to a clean state and the plan returns to the one implied by your test email.' },
];

const QA_STORAGE_KEY = 'pg-sandbox-qa-checklist-v1';

function loadChecklist(): Record<string, boolean> {
  try {
    const raw = window.localStorage.getItem(QA_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    return Object.fromEntries(
      Object.entries(parsed as Record<string, unknown>).filter(([, v]) => v === true),
    ) as Record<string, boolean>;
  } catch {
    return {};
  }
}

function summarize(data: Record<string, unknown>): string {
  try {
    return JSON.stringify(data, null, 2).slice(0, 1800);
  } catch {
    return '';
  }
}

/**
 * Sandbox tools for development/staging: seed/reset demo data and
 * simulate billing and Instagram events through the real backend
 * pipeline. Only routed in non-production builds; the backend 404s
 * every endpoint outside sandbox mode. Nothing here takes a real
 * payment or sends a real DM.
 */
const SandboxToolsPage: React.FC = () => {
  const [status, setStatus] = useState<SandboxStatus | null | undefined>(undefined);
  const [busy, setBusy] = useState<string | null>(null);
  const [result, setResult] = useState<Result>(null);
  const [billingEvent, setBillingEvent] = useState<SandboxBillingEvent>('subscription.charged');
  const [billingPlan, setBillingPlan] = useState('');
  const [igEvent, setIgEvent] = useState<SandboxInstagramEvent>('comment');
  const [igText, setIgText] = useState('LINK please');
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [copied, setCopied] = useState('');
  const [checklist, setChecklist] = useState<Record<string, boolean>>(loadChecklist);
  const resultRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let alive = true;
    void fetchSandboxStatus().then((value) => {
      if (alive) setStatus(value);
    });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(QA_STORAGE_KEY, JSON.stringify(checklist));
    } catch {
      // Checklist persistence is a convenience only; ignore storage errors.
    }
  }, [checklist]);

  useEffect(() => {
    if (result) resultRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [result]);

  const run = useCallback(async (
    key: string,
    action: () => Promise<Record<string, unknown>>,
    doneTitle: string,
    nextStep: string,
  ) => {
    if (busy) return;
    setBusy(key);
    setResult(null);
    try {
      const data = await action();
      setResult({ ok: true, title: doneTitle, next: nextStep, detail: summarize(data) });
    } catch (err) {
      setResult({
        ok: false,
        title: 'That did not work',
        next: err instanceof Error
          ? `${err.message} Check the backend is running in sandbox mode for this environment, then try again. Nothing was changed.`
          : 'Check the backend is running in sandbox mode for this environment, then try again. Nothing was changed.',
      });
    } finally {
      setBusy(null);
    }
  }, [busy]);

  const copyValue = useCallback(async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(label);
      window.setTimeout(() => setCopied(''), 2000);
    } catch {
      setCopied('');
    }
  }, []);

  if (status === undefined) {
    return (
      <div className="page-shell" role="status" aria-label="Checking sandbox status">
        <div className="page-loader" aria-hidden="true" />
      </div>
    );
  }

  if (!status) {
    return (
      <main className="page-shell pg-sandbox-page">
        <section className="pg-sandbox-panel" style={{ maxWidth: 640, marginInline: 'auto' }}>
          <h1 className="page-title" style={{ fontSize: '1.75rem' }}>Sandbox is not active</h1>
          <p className="pg-sandbox-panel-intro">
            This build is non-production, but the API at{' '}
            <strong>{SANDBOX_API_BASE}</strong> did not report sandbox mode.
            Point the build at a development or staging API with{' '}
            <code>ENVIRONMENT</code> set to development/staging and{' '}
            <code>SANDBOX_MODE=true</code>, then reload this page.
            See <code>docs/TESTING.md</code> for the full setup.
          </p>
        </section>
      </main>
    );
  }

  const environment = environmentLabel(status.environment);
  const accounts = status.test_accounts && status.test_accounts.length > 0
    ? status.test_accounts
    : [
      { email: `free@${TEST_EMAIL_DOMAIN}`, plan: 'free' },
      { email: `starter@${TEST_EMAIL_DOMAIN}`, plan: 'starter' },
      { email: `pro@${TEST_EMAIL_DOMAIN}`, plan: 'pro' },
    ];
  const doneCount = QA_ITEMS.filter((item) => checklist[item.id]).length;

  const busyIcon = (key: string) => (busy === key
    ? <RefreshCw size={16} className="animate-spin" aria-hidden="true" />
    : null);

  return (
    <main className="page-shell pg-sandbox-page">
      <header style={{ marginBottom: 20 }}>
        <p style={{ margin: '0 0 10px' }}>
          <span className="pg-sandbox-env-chip">
            <FlaskConical size={14} aria-hidden="true" style={{ marginRight: 5 }} />
            {environment} test environment
          </span>
        </p>
        <h1 className="page-title">Sandbox tools</h1>
        <p className="page-subtitle">
          Test the full product safely: demo data, plan changes and Instagram
          automations run through the real backend, but no real payment is
          taken and no real DM is sent.
        </p>
      </header>

      <ul className="pg-sandbox-status-strip" aria-label="Environment details">
        <li>
          <span className="pg-sandbox-stat-label">Environment</span>
          <span className="pg-sandbox-stat-value">{environment}</span>
        </li>
        <li>
          <span className="pg-sandbox-stat-label">API base</span>
          <span className="pg-sandbox-stat-value is-mono">{SANDBOX_API_BASE}</span>
        </li>
        <li>
          <span className="pg-sandbox-stat-label">Payment provider</span>
          <span className="pg-sandbox-stat-value">{status.payment_provider || 'Sandbox mock'}</span>
        </li>
        <li>
          <span className="pg-sandbox-stat-label">Test email domain</span>
          <span className="pg-sandbox-stat-value is-mono">@{status.test_email_domain || TEST_EMAIL_DOMAIN}</span>
        </li>
      </ul>

      {result && (
        <div
          ref={resultRef}
          className={`pg-sandbox-result ${result.ok ? 'is-ok' : 'is-error'}`}
          role={result.ok ? 'status' : 'alert'}
          style={{ margin: '0 0 16px' }}
        >
          <span className="pg-sandbox-result-title">
            {result.ok
              ? <CheckCircle2 size={18} aria-hidden="true" />
              : <TriangleAlert size={18} aria-hidden="true" />}
            {result.title}
          </span>
          <p className="pg-sandbox-result-next">{result.next}</p>
          {result.detail && (
            <details>
              <summary>Raw response from the backend</summary>
              <pre>{result.detail}</pre>
            </details>
          )}
        </div>
      )}

      <div className="pg-sandbox-grid">
        <section className="pg-sandbox-panel" aria-labelledby="sandbox-data-title">
          <h2 id="sandbox-data-title">
            <Database size={20} aria-hidden="true" /> Demo data
          </h2>
          <p className="pg-sandbox-panel-intro">
            Seed adds demo automations and contacts to the test account you are
            signed in as, so you can test straight away. Reset clears that demo
            data and puts your plan back to the one implied by your test email.
          </p>
          <p className="pg-sandbox-expect">
            <strong>Expected:</strong> seeded automations appear under Automations
            and demo contacts under Contacts. Only your test account changes.
          </p>
          <div className="pg-sandbox-actions">
            <button
              type="button"
              className="neon-btn"
              disabled={busy !== null}
              onClick={() => void run(
                'seed',
                sandboxSeed,
                'Demo data seeded',
                'Next: open Automations to see the demo rules, or simulate a “LINK please” comment below.',
              )}
            >
              {busyIcon('seed')} Seed demo data
            </button>
            {!confirmingReset ? (
              <button
                type="button"
                className="ghost-btn"
                disabled={busy !== null}
                onClick={() => setConfirmingReset(true)}
              >
                Reset test account
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="ghost-btn"
                  disabled={busy !== null}
                  onClick={() => {
                    setConfirmingReset(false);
                    void run(
                      'reset',
                      sandboxReset,
                      'Test account reset',
                      'Next: seed demo data again, or sign in as another test account to check a different plan.',
                    );
                  }}
                >
                  {busyIcon('reset')} Yes, reset my test data
                </button>
                <button
                  type="button"
                  className="ghost-btn"
                  disabled={busy !== null}
                  onClick={() => setConfirmingReset(false)}
                >
                  Keep my data
                </button>
              </>
            )}
          </div>
          {confirmingReset && (
            <p className="pg-sandbox-expect" role="status">
              Reset removes this test account&rsquo;s demo automations, contacts
              and plan changes. It never touches production or other testers.
            </p>
          )}
        </section>

        <section className="pg-sandbox-panel" aria-labelledby="sandbox-reference-title">
          <h2 id="sandbox-reference-title">
            <CreditCard size={20} aria-hidden="true" /> Test accounts and card
          </h2>
          <p className="pg-sandbox-panel-intro">
            These only work in development and staging. Sign in from the test
            sign-in card on the login page, or use a test email with OTP{' '}
            <strong>{TEST_OTP}</strong>.
          </p>
          <ul className="pg-sandbox-reference-list">
            {accounts.map((account) => (
              <li key={account.email}>
                <span>
                  <span className="pg-sandbox-ref-label">
                    {account.plan.charAt(0).toUpperCase()}{account.plan.slice(1)} plan
                  </span>{' '}
                  <span className="pg-sandbox-ref-value">{account.email}</span>
                </span>
                <button
                  type="button"
                  className="pg-sandbox-copy-btn"
                  onClick={() => void copyValue(account.email, account.email)}
                >
                  <Copy size={15} aria-hidden="true" />
                  {copied === account.email ? 'Copied' : 'Copy email'}
                </button>
              </li>
            ))}
            <li>
              <span>
                <span className="pg-sandbox-ref-label">Test card</span>{' '}
                <span className="pg-sandbox-ref-value">
                  {TEST_CARD.number} · {TEST_CARD.expiry} · CVV {TEST_CARD.cvv}
                </span>
              </span>
              <button
                type="button"
                className="pg-sandbox-copy-btn"
                onClick={() => void copyValue('card', TEST_CARD.number.replace(/\s/g, ''))}
              >
                <Copy size={15} aria-hidden="true" />
                {copied === 'card' ? 'Copied' : 'Copy card number'}
              </button>
            </li>
          </ul>
          <p className="pg-sandbox-expect">
            <strong>Expected:</strong> the test card activates the plan on
            Plan &amp; Billing with no real charge. Any other card declines.
          </p>
        </section>

        <section className="pg-sandbox-panel" aria-labelledby="sandbox-billing-title">
          <h2 id="sandbox-billing-title">
            <CreditCard size={20} aria-hidden="true" /> Simulate a payment event
          </h2>
          <p className="pg-sandbox-panel-intro">
            Sends a Razorpay-style webhook through the real billing handler, so
            upgrades, renewals, failures and cancellations behave exactly like
            production — without a real payment.
          </p>
          <div className="pg-sandbox-field">
            <label htmlFor="sandbox-billing-event" className="label-text">Payment event</label>
            <select
              id="sandbox-billing-event"
              className="input-glass"
              value={billingEvent}
              onChange={(e) => setBillingEvent(e.target.value as SandboxBillingEvent)}
            >
              {BILLING_EVENTS.map((event) => (
                <option key={event.value} value={event.value}>{event.label}</option>
              ))}
            </select>
            <p className="help-text">
              {BILLING_EVENTS.find((e) => e.value === billingEvent)?.hint}
            </p>
          </div>
          <div className="pg-sandbox-field">
            <label htmlFor="sandbox-billing-plan" className="label-text">
              Plan for activation (optional)
            </label>
            <select
              id="sandbox-billing-plan"
              className="input-glass"
              value={billingPlan}
              onChange={(e) => setBillingPlan(e.target.value)}
            >
              <option value="">Use pending checkout or default</option>
              <option value="starter">Starter</option>
              <option value="pro">Pro</option>
            </select>
          </div>
          <div className="pg-sandbox-actions">
            <button
              type="button"
              className="neon-btn"
              disabled={busy !== null}
              onClick={() => void run(
                'billing',
                () => sandboxSimulateBilling(billingEvent, billingPlan || undefined),
                `Payment event sent: ${BILLING_EVENTS.find((e) => e.value === billingEvent)?.label}`,
                'Next: open Plan & Billing and check the plan matches the event you sent.',
              )}
            >
              {busyIcon('billing')} Send payment event
            </button>
          </div>
        </section>

        <section className="pg-sandbox-panel" aria-labelledby="sandbox-ig-title">
          <h2 id="sandbox-ig-title">
            <Instagram size={20} aria-hidden="true" /> Simulate an Instagram event
          </h2>
          <p className="pg-sandbox-panel-intro">
            Sends a fake comment, DM or story reply into your real automations.
            Keyword matching, follow-before-DM and lead capture run for real;
            only the Instagram send is simulated, so no real DM goes out.
          </p>
          <div className="pg-sandbox-field">
            <label htmlFor="sandbox-ig-event" className="label-text">Event type</label>
            <select
              id="sandbox-ig-event"
              className="input-glass"
              value={igEvent}
              onChange={(e) => setIgEvent(e.target.value as SandboxInstagramEvent)}
            >
              <option value="comment">Comment on a post or reel</option>
              <option value="dm">Direct message</option>
              <option value="story_reply">Story reply</option>
            </select>
          </div>
          <div className="pg-sandbox-field">
            <label htmlFor="sandbox-ig-text" className="label-text">
              Message text (include your automation keyword)
            </label>
            <input
              id="sandbox-ig-text"
              className="input-glass"
              value={igText}
              onChange={(e) => setIgText(e.target.value)}
              placeholder="LINK please"
            />
          </div>
          <div className="pg-sandbox-actions" aria-label="Quick message examples">
            <button
              type="button"
              className="pg-sandbox-chip-btn"
              onClick={() => { setIgEvent('comment'); setIgText('LINK please'); }}
            >
              Comment: LINK please
            </button>
            <button
              type="button"
              className="pg-sandbox-chip-btn"
              onClick={() => { setIgEvent('dm'); setIgText('STOP'); }}
            >
              DM: STOP (opt out)
            </button>
          </div>
          <p className="pg-sandbox-expect">
            <strong>Expected:</strong> a matching keyword records a simulated DM
            you can verify on Dashboard, Contacts and Analytics. STOP opts the
            contact out. If nothing matches, check the automation is active and
            the keyword is spelled the same way.
          </p>
          <div className="pg-sandbox-actions">
            <button
              type="button"
              className="neon-btn"
              disabled={busy !== null || !igText.trim()}
              onClick={() => void run(
                'instagram',
                () => sandboxSimulateInstagram(igEvent, igText.trim()),
                'Instagram event processed',
                'Next: check Dashboard, Contacts and Analytics for the simulated DM or opt-out.',
              )}
            >
              {busyIcon('instagram')} Send Instagram event
            </button>
          </div>
        </section>

        <section
          className="pg-sandbox-panel pg-sandbox-panel-wide"
          aria-labelledby="sandbox-qa-title"
        >
          <h2 id="sandbox-qa-title">
            <ClipboardCheck size={20} aria-hidden="true" /> QA checklist
          </h2>
          <p className="pg-sandbox-panel-intro">
            Work through these before calling a build ready. Ticks are saved
            only in this browser, so each tester keeps their own progress.
          </p>
          <p className="pg-sandbox-expect" role="status">
            <strong>{doneCount} of {QA_ITEMS.length} done.</strong>{' '}
            {doneCount === QA_ITEMS.length
              ? 'All checks passed in this browser. Reset the test account and you are ready to report back.'
              : 'Tick each item as you verify it in this environment.'}
          </p>
          <div
            className="pg-sandbox-progress"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={QA_ITEMS.length}
            aria-valuenow={doneCount}
            aria-label="QA checklist progress"
          >
            <div
              className="pg-sandbox-progress-bar"
              style={{ width: `${(doneCount / QA_ITEMS.length) * 100}%` }}
            />
          </div>
          <ul className="pg-sandbox-checklist">
            {QA_ITEMS.map((item) => (
              <li key={item.id} className={checklist[item.id] ? 'is-done' : undefined}>
                <label>
                  <input
                    type="checkbox"
                    checked={Boolean(checklist[item.id])}
                    onChange={(e) => setChecklist((prev) => ({
                      ...prev,
                      [item.id]: e.target.checked,
                    }))}
                  />
                  <span>
                    <span className="pg-sandbox-check-label">{item.label}</span>
                    <span className="pg-sandbox-check-hint">{item.hint}</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
          <div className="pg-sandbox-actions">
            <button
              type="button"
              className="ghost-btn"
              disabled={doneCount === 0}
              onClick={() => setChecklist({})}
            >
              Clear checklist ticks
            </button>
          </div>
        </section>
      </div>
    </main>
  );
};

export default SandboxToolsPage;
