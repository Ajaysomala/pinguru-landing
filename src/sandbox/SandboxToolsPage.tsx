import React, { useCallback, useEffect, useState } from 'react';
import { FlaskConical, RefreshCw } from 'lucide-react';
import {
  fetchSandboxStatus,
  sandboxReset,
  sandboxSeed,
  sandboxSimulateBilling,
  sandboxSimulateInstagram,
  TEST_CARD,
  TEST_EMAIL_DOMAIN,
  TEST_OTP,
  type SandboxBillingEvent,
  type SandboxInstagramEvent,
  type SandboxStatus,
} from './api';
import './sandbox.css';

type Result = { ok: boolean; text: string } | null;

const BILLING_EVENTS: Array<{ value: SandboxBillingEvent; label: string; hint: string }> = [
  { value: 'subscription.activated', label: 'Activated', hint: 'Plan turns on (uses pending checkout or chosen plan)' },
  { value: 'subscription.charged', label: 'Charged (renewal)', hint: 'Renewal payment succeeded, plan stays on' },
  { value: 'subscription.halted', label: 'Halted', hint: 'Payment failed repeatedly — plan drops to Free' },
  { value: 'subscription.paused', label: 'Paused', hint: 'Subscription paused — plan drops to Free' },
  { value: 'subscription.resumed', label: 'Resumed', hint: 'Plan restored after halt/pause' },
  { value: 'subscription.cancelled', label: 'Cancelled', hint: 'Plan drops to Free, cannot be replayed back' },
  { value: 'subscription.completed', label: 'Completed', hint: 'All billing cycles finished — plan drops to Free' },
  { value: 'subscription.expired', label: 'Expired', hint: 'Subscription expired — plan drops to Free' },
];

function summarize(data: Record<string, unknown>): string {
  try {
    return JSON.stringify(data, null, 2).slice(0, 1800);
  } catch {
    return 'Done.';
  }
}

/**
 * Sandbox tools: seed/reset demo data, simulate billing webhooks and
 * Instagram events through the real backend pipeline. Only routed in
 * non-production builds; the backend 404s everything outside sandbox.
 */
const SandboxToolsPage: React.FC = () => {
  const [status, setStatus] = useState<SandboxStatus | null | undefined>(undefined);
  const [busy, setBusy] = useState<string | null>(null);
  const [result, setResult] = useState<Result>(null);
  const [billingEvent, setBillingEvent] = useState<SandboxBillingEvent>('subscription.charged');
  const [billingPlan, setBillingPlan] = useState('');
  const [igEvent, setIgEvent] = useState<SandboxInstagramEvent>('comment');
  const [igText, setIgText] = useState('LINK please');

  useEffect(() => {
    let alive = true;
    void fetchSandboxStatus().then((value) => {
      if (alive) setStatus(value);
    });
    return () => { alive = false; };
  }, []);

  const run = useCallback(async (key: string, action: () => Promise<Record<string, unknown>>, doneText: string) => {
    if (busy) return;
    setBusy(key);
    setResult(null);
    try {
      const data = await action();
      setResult({ ok: true, text: `${doneText}\n${summarize(data)}` });
    } catch (err) {
      setResult({
        ok: false,
        text: err instanceof Error ? err.message : 'Something failed. Check the backend is in sandbox mode.',
      });
    } finally {
      setBusy(null);
    }
  }, [busy]);

  if (status === undefined) {
    return (
      <div className="page-shell" role="status" aria-label="Checking sandbox status">
        <div className="page-loader" aria-hidden="true" />
      </div>
    );
  }

  if (!status) {
    return (
      <main className="page-shell">
        <section className="glass rounded-3xl p-8 max-w-xl mx-auto text-center">
          <h1 className="page-title">Sandbox is not active</h1>
          <p className="page-subtitle" style={{ marginTop: 10 }}>
            The backend did not report sandbox mode. Check that this build points at a
            development/staging API with sandbox mode enabled, then reload.
          </p>
        </section>
      </main>
    );
  }

  const busyButton = (key: string) => busy === key
    ? <RefreshCw size={14} className="animate-spin" aria-hidden="true" />
    : null;

  return (
    <main className="page-shell">
      <header style={{ marginBottom: 20 }}>
        <h1 className="page-title">
          <FlaskConical size={22} aria-hidden="true" style={{ verticalAlign: '-4px', marginRight: 8 }} />
          Sandbox tools
        </h1>
        <p className="page-subtitle" style={{ marginTop: 8 }}>
          Environment: <strong>{status.environment}</strong>. Everything here runs through the
          real backend pipeline with simulated sends — no real payments, no real DMs.
          Test accounts: free@ / starter@ / pro@{TEST_EMAIL_DOMAIN}, OTP {TEST_OTP}.
          Test card {TEST_CARD.number}, expiry {TEST_CARD.expiry}, CVV {TEST_CARD.cvv}.
        </p>
      </header>

      {result && (
        <div
          className={`pg-sandbox-result ${result.ok ? 'is-ok' : 'is-error'}`}
          role={result.ok ? 'status' : 'alert'}
          style={{ marginBottom: 16 }}
        >
          {result.text}
        </div>
      )}

      <div className="pg-sandbox-grid">
        <section className="glass rounded-3xl p-6" aria-labelledby="sandbox-data-title">
          <h2 id="sandbox-data-title" className="page-title" style={{ fontSize: '1.15rem' }}>Demo data</h2>
          <p className="page-subtitle" style={{ marginTop: 6 }}>
            Seed adds demo rules and contacts to your test account. Reset also puts your
            plan back to the one implied by your test email.
          </p>
          <div className="pg-sandbox-actions">
            <button
              type="button"
              className="neon-btn"
              disabled={busy !== null}
              onClick={() => void run('seed', sandboxSeed, 'Demo data seeded.')}
            >
              {busyButton('seed')} Seed demo data
            </button>
            <button
              type="button"
              className="ghost-btn"
              disabled={busy !== null}
              onClick={() => void run('reset', sandboxReset, 'Test account reset.')}
            >
              {busyButton('reset')} Reset test account
            </button>
          </div>
        </section>

        <section className="glass rounded-3xl p-6" aria-labelledby="sandbox-billing-title">
          <h2 id="sandbox-billing-title" className="page-title" style={{ fontSize: '1.15rem' }}>Simulate a payment event</h2>
          <p className="page-subtitle" style={{ marginTop: 6 }}>
            Fires a Razorpay-style webhook through the real billing handler, so plan
            changes behave exactly like production.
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
              <option value="">Use pending checkout / default</option>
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
                `Payment event sent: ${billingEvent}. Check Billing to see your plan.`,
              )}
            >
              {busyButton('billing')} Send payment event
            </button>
          </div>
        </section>

        <section className="glass rounded-3xl p-6" aria-labelledby="sandbox-ig-title">
          <h2 id="sandbox-ig-title" className="page-title" style={{ fontSize: '1.15rem' }}>Simulate an Instagram event</h2>
          <p className="page-subtitle" style={{ marginTop: 6 }}>
            Sends a fake comment, DM, or story reply into your real automation rules.
            Keyword matching, follow-gate, and lead capture run for real; only the
            Instagram send is simulated.
          </p>
          <div className="pg-sandbox-field">
            <label htmlFor="sandbox-ig-event" className="label-text">Event type</label>
            <select
              id="sandbox-ig-event"
              className="input-glass"
              value={igEvent}
              onChange={(e) => setIgEvent(e.target.value as SandboxInstagramEvent)}
            >
              <option value="comment">Comment on a post/reel</option>
              <option value="dm">Direct message</option>
              <option value="story_reply">Story reply</option>
            </select>
          </div>
          <div className="pg-sandbox-field">
            <label htmlFor="sandbox-ig-text" className="label-text">Message text (include your keyword)</label>
            <input
              id="sandbox-ig-text"
              className="input-glass"
              value={igText}
              onChange={(e) => setIgText(e.target.value)}
              placeholder="LINK please"
            />
          </div>
          <div className="pg-sandbox-actions">
            <button
              type="button"
              className="neon-btn"
              disabled={busy !== null || !igText.trim()}
              onClick={() => void run(
                'instagram',
                () => sandboxSimulateInstagram(igEvent, igText.trim()),
                'Instagram event processed. Check Dashboard, Contacts, and Analytics.',
              )}
            >
              {busyButton('instagram')} Send Instagram event
            </button>
          </div>
        </section>

        <section className="glass rounded-3xl p-6" aria-labelledby="sandbox-qa-title">
          <h2 id="sandbox-qa-title" className="page-title" style={{ fontSize: '1.15rem' }}>Quick QA path</h2>
          <ol className="page-subtitle" style={{ marginTop: 8, paddingLeft: 20, display: 'grid', gap: 6 }}>
            <li>Sign in as free@{TEST_EMAIL_DOMAIN} (OTP {TEST_OTP}).</li>
            <li>Seed demo data, then simulate a “LINK please” comment.</li>
            <li>Upgrade on Billing and pay with the test card.</li>
            <li>Simulate “Halted”, check the plan drops, then “Resumed”.</li>
            <li>Reset the test account when you are done.</li>
          </ol>
        </section>
      </div>
    </main>
  );
};

export default SandboxToolsPage;
