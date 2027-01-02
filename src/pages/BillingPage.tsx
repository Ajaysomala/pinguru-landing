import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Check, CreditCard, ExternalLink, AlertCircle, RefreshCw, ReceiptText } from 'lucide-react';
import { cancelPendingCheckout, createPlanCheckout, getContactStats, getCustomerPortalUrl, getDashboardStats, getPlanStatus } from '../lib/api';
import type { DashboardStats, PlanFeatureFlags, PlanStatus } from '../lib/types';
import { fetchPlanFlags } from '../components/automations/featureApi';
import { PlanCard } from '../components/billing/PlanCard';
import { sanitizeApiError } from '../lib/utils';
import '../styles/billing.css';
import { session } from '../lib/storage';

// Mock checkout for testing exists only in non-production builds
// (build-time literal flag; eliminated from production bundles).
const SandboxCheckout = __PG_NON_PRODUCTION_BUILD__
  ? React.lazy(() => import('../sandbox/SandboxCheckout'))
  : null;

interface PlanDef {
  id: 'free' | 'starter' | 'pro';
  name: string;
  description: string;
  monthlyPrice: number;
  features: string[];
  highlight: { rules: string; dms: string; contacts: string };
  popular?: boolean;
}

type StatusBannerKind = 'processing' | 'success' | 'timeout';

interface StatusBanner {
  kind: StatusBannerKind;
  message: string;
}

type BillingCycle = 'monthly' | 'quarterly' | 'yearly';

const BILLING_CYCLE_META: Record<BillingCycle, { label: string; multiplier: number; discount: number; periodLabel: string; billedEvery: string }> = {
  monthly: { label: 'Monthly', multiplier: 1, discount: 0, periodLabel: 'a month', billedEvery: 'billed every month' },
  quarterly: { label: 'Quarterly', multiplier: 3, discount: 0.08, periodLabel: 'every 3 months', billedEvery: 'billed every 3 months' },
  yearly: { label: 'Yearly', multiplier: 12, discount: 0.15, periodLabel: 'a year', billedEvery: 'billed once a year' },
};

const PLANS: PlanDef[] = [
  {
    id: 'free',
    name: 'Free',
    description: 'Start here',
    monthlyPrice: 0,
    highlight: { rules: '5 automations', dms: 'Unlimited DMs', contacts: '500 contacts' },
    features: [
      'Basic results',
      'Email support',
      'Small “© PinGuru” footer in DMs',
    ],
  },
  {
    id: 'starter',
    name: 'Starter',
    description: 'For growing creators',
    monthlyPrice: 199,
    highlight: { rules: '15 automations', dms: 'Unlimited DMs', contacts: 'Unlimited contacts' },
    features: [
      'Detailed results',
      'No PinGuru footer in your DMs',
      'Ask to follow first',
      'Collect emails in DM',
      'Faster email support',
    ],
    popular: true,
  },
  {
    id: 'pro',
    name: 'Pro',
    description: 'For busy creators and shops',
    monthlyPrice: 499,
    highlight: { rules: 'Unlimited automations', dms: 'Unlimited DMs', contacts: 'Unlimited contacts' },
    features: [
      'Detailed results',
      'Faster support, day and night',
      'No PinGuru footer in your DMs',
      'Ask to follow first',
      'Collect emails in DM',
      'Public comment replies and image DMs',
    ],
  },
];

function getCyclePrice(monthlyPrice: number, cycle: BillingCycle): number {
  if (monthlyPrice <= 0) return 0;
  const meta = BILLING_CYCLE_META[cycle];
  const raw = monthlyPrice * meta.multiplier * (1 - meta.discount);
  return Math.round(raw);
}

function getCheckoutErrorMessage(status?: number, fallback?: string): string {
  if (status === 400) return 'Cannot checkout free plan. Only upgrades are allowed.';
  if (status === 409) return 'A checkout is already pending confirmation.';
  if (status === 503) return 'Payments temporarily unavailable. The selected plan is not configured right now.';
  if (status === 502) return 'Failed to create payment session. Please try again in a moment.';
  return fallback || 'Failed to start checkout. Please try again.';
}

function formatProvider(provider: string | null | undefined): string {
  if (!provider) return 'Unknown';
  if (provider.toLowerCase() === 'razorpay') return 'Razorpay';
  return provider;
}

const BILLING_POLL_SUPPRESS_KEY = 'pg_billing_poll_suppressed_until';

function getBillingPollSuppressedUntil(): number {
  const value = session.get(BILLING_POLL_SUPPRESS_KEY);
  if (!value) return 0;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : 0;
}

function loadRazorpayScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined') return resolve();
    if (document.querySelector('script[src*="checkout.razorpay.com"]')) return resolve();
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Razorpay checkout'));
    document.body.appendChild(script);
  });
}

const BillingPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [planStatus, setPlanStatus] = useState<PlanStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [upgrading, setUpgrading] = useState<'starter' | 'pro' | null>(null);
  const [portalLoading, setPortalLoading] = useState(false);
  const [cancelLoading, setCancelLoading] = useState(false);
  const [error, setError] = useState('');
  const [banner, setBanner] = useState<StatusBanner | null>(null);
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('monthly');
  const [pollingSuppressedUntil, setPollingSuppressedUntil] = useState<number>(() => getBillingPollSuppressedUntil());
  const [planFlags, setPlanFlags] = useState<PlanFeatureFlags | null>(null);
  const [usageStats, setUsageStats] = useState<DashboardStats | null>(null);
  const [contactUsage, setContactUsage] = useState<{ total: number; limit: number | null } | null>(null);

  const hasProcessingParam = searchParams.get('payment') === 'processing';
  const isPollingSuppressed = pollingSuppressedUntil > Date.now();

  const clearPaymentParams = useCallback(() => {
    if (searchParams.has('payment') || searchParams.has('provider')) {
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const suppressPolling = useCallback((durationMs: number) => {
    const until = Date.now() + durationMs;
    session.set(BILLING_POLL_SUPPRESS_KEY, String(until));
    setPollingSuppressedUntil(until);
  }, []);

  const clearPollingSuppression = useCallback(() => {
    session.remove(BILLING_POLL_SUPPRESS_KEY);
    setPollingSuppressedUntil(0);
  }, []);

  const statusSeq = useRef(0);
  const fetchStatus = useCallback(async (): Promise<PlanStatus> => {
    const seq = ++statusSeq.current;
    const status = await getPlanStatus();
    if (seq === statusSeq.current) setPlanStatus(status); // ignore stale races
    return status;
  }, []);

  const syncStatusAfterReturn = useCallback(async () => {
    try {
      const latest = await fetchStatus();
      if (latest.is_checkout_pending) {
        setBanner({ kind: 'processing', message: 'Processing payment. Waiting for Razorpay confirmation...' });
      }
      if (!latest.is_checkout_pending && !latest.pending_plan) {
        clearPaymentParams();
      }
    } catch {
      // Keep existing UI state if refresh fails; periodic polling and user actions can retry.
    }
  }, [clearPaymentParams, fetchStatus]);

  useEffect(() => {
    const init = async () => {
      try {
        await fetchStatus();
      } catch (err: unknown) {
        setError(sanitizeApiError(err));
      } finally {
        setLoading(false);
      }
    };

    init();
  }, [fetchStatus]);

  useEffect(() => {
    let cancelled = false;
    fetchPlanFlags(null).then((flags) => { if (!cancelled) setPlanFlags(flags); });
    getDashboardStats()
      .then((stats) => { if (!cancelled && stats) setUsageStats(stats); })
      .catch(() => { /* usage meters simply stay hidden */ });
    getContactStats()
      .then((stats) => { if (!cancelled) setContactUsage(stats); })
      .catch(() => { /* usage meters simply stay hidden */ });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    const onFocus = () => {
      void syncStatusAfterReturn();
    };

    const onPageShow = () => {
      void syncStatusAfterReturn();
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void syncStatusAfterReturn();
      }
    };

    window.addEventListener('focus', onFocus);
    window.addEventListener('pageshow', onPageShow);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('pageshow', onPageShow);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [syncStatusAfterReturn]);

  const shouldPoll = !isPollingSuppressed && (hasProcessingParam || Boolean(planStatus?.is_checkout_pending));

  useEffect(() => {
    if (!shouldPoll) return;

    let active = true;
    const startedAt = Date.now();
    const intervalMs = 4000;
    const timeoutMs = 90000;

    setBanner({ kind: 'processing', message: 'Processing payment. Waiting for Razorpay confirmation...' });

    const poll = async () => {
      if (!active) return;
      const elapsedMs = Date.now() - startedAt;

      try {
        const latest = await fetchStatus();
        const paidActivated = latest.is_active_paid && (latest.current_plan === 'starter' || latest.current_plan === 'pro');

        if (paidActivated) {
          setBanner({ kind: 'success', message: `Payment confirmed. Your ${latest.current_plan} plan is now active.` });
          clearPaymentParams();
          clearPollingSuppression();
          active = false;
          return;
        }

        if (elapsedMs >= timeoutMs) {
          setBanner({ kind: 'timeout', message: 'Payment is still processing. Please refresh again in a few minutes.' });
          clearPaymentParams();
          suppressPolling(10 * 60 * 1000);
          active = false;
        }
      } catch {
        if (elapsedMs >= timeoutMs) {
          setBanner({ kind: 'timeout', message: 'Payment status check timed out. Please refresh again in a few minutes.' });
          clearPaymentParams();
          suppressPolling(10 * 60 * 1000);
          active = false;
        }
      }
    };

    const id = window.setInterval(() => {
      void poll();
    }, intervalMs);

    void poll();

    return () => {
      active = false;
      window.clearInterval(id);
    };
  }, [clearPaymentParams, clearPollingSuppression, fetchStatus, hasProcessingParam, shouldPoll, suppressPolling]);

  const currentPlan = planStatus?.current_plan ?? null; // unknown until loaded — never assume Free
  const pendingPlan = planStatus?.pending_plan;

  const isCurrent = (planId: PlanDef['id']) => currentPlan !== null && planId === currentPlan;

  const isUpgrade = useMemo(() => {
    const order = { free: 0, starter: 1, pro: 2 };
    return (planId: PlanDef['id']) => {
      if (currentPlan === null) return false;
      return (order[planId] ?? 0) > (order[currentPlan] ?? 0);
    };
  }, [currentPlan]);

  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [sandboxCheckout, setSandboxCheckout] = useState<{
    subscriptionId: string;
    planName: string;
    billingCycle: BillingCycle;
  } | null>(null);
  const handleUpgrade = async (plan: PlanDef) => {
    if (upgrading || checkoutOpen) return; // double-checkout guard
    if (!planStatus) { setError('Plan status has not loaded yet. Please retry.'); return; }
    if (plan.id === 'free') {
      setError('Cannot checkout free plan. Only upgrades are allowed.');
      return;
    }
    if (planStatus?.is_checkout_pending) {
      setError('A checkout is already pending confirmation. Please wait for it to complete.');
      return;
    }

    setUpgrading(plan.id);
    setError('');

    try {
      const session = await createPlanCheckout(plan.id, billingCycle);

      // Non-production builds: a mock-provider checkout (test accounts on a
      // sandbox backend) opens the in-app test checkout instead of Razorpay.
      if (SandboxCheckout && session.provider && session.provider !== 'razorpay') {
        setSandboxCheckout({
          subscriptionId: session.subscription_id,
          planName: plan.name,
          billingCycle,
        });
        return;
      }

      if (session.subscription_id && session.key_id && typeof window !== 'undefined') {
        await loadRazorpayScript();
        const razorpayCtor = (window as Window & { Razorpay?: new (options: Record<string, unknown>) => { open: () => void; on: (event: string, callback: (response: Record<string, unknown>) => void) => void } }).Razorpay;
        if (razorpayCtor) {
          const rzp = new razorpayCtor({
            key: session.key_id,
            subscription_id: session.subscription_id,
            name: 'PinGuru',
            description: `${plan.name} Plan (${billingCycle})`,
            prefill: { email: session.prefill_email },
            theme: { color: '#1F3FE0' },
            handler: () => {
              setCheckoutOpen(false);
              setBanner({ kind: 'processing', message: 'Payment received. Activating your plan...' });
              navigate('/billing?payment=processing&provider=razorpay', { replace: true });
            },
            modal: {
              ondismiss: () => {
                setCheckoutOpen(false);
                setError('Payment was cancelled. You can try again anytime.');
                void syncStatusAfterReturn();
              },
            },
          });

          rzp.on('payment.failed', (response: Record<string, unknown>) => {
            setCheckoutOpen(false);
            const description = typeof response?.error === 'object' && response.error && 'description' in response.error ? String((response.error as { description?: string }).description) : '';
            setError(`Payment failed: ${description || 'Please try again.'}`);
          });

          setCheckoutOpen(true);
          rzp.open();
          return;
        }
      }

      if (!session.checkout_url) {
        setError('Payment session is missing a checkout URL. Please try again.');
        return;
      }

      window.location.href = session.checkout_url;
    } catch (err: unknown) {
      setError(getCheckoutErrorMessage((err as { status?: number })?.status, sanitizeApiError(err)));
    } finally {
      setUpgrading(null);
    }
  };

  const handleManagePortal = async () => {
    if (portalLoading) return;
    setPortalLoading(true);
    setError('');
    try {
      const { portal_url } = await getCustomerPortalUrl();
      window.open(portal_url, '_blank', 'noopener,noreferrer');
    } catch (err: unknown) {
      setError(sanitizeApiError(err, 'Failed to open billing portal.'));
    } finally {
      setPortalLoading(false);
    }
  };

  const handleCancelPending = async () => {
    if (cancelLoading) return;
    setCancelLoading(true);
    setError('');
    try {
      await cancelPendingCheckout();
      const latest = await fetchStatus();
      setPlanStatus(latest);
      clearPaymentParams();
      clearPollingSuppression();
      setBanner({ kind: 'timeout', message: 'Pending checkout was cancelled. You can start a new upgrade anytime.' });
    } catch (err: unknown) {
      setError(sanitizeApiError(err, 'Failed to cancel pending checkout.'));
    } finally {
      setCancelLoading(false);
    }
  };

  const bannerClass = banner ? `billing-banner ${banner.kind}` : '';

  // Prices and feature flags come from /plans when the backend reports
  // them; otherwise the known plan definitions above are used.
  const planMonthlyPrice = (plan: PlanDef): number =>
    planFlags?.priceInrByPlan[plan.id] ?? plan.monthlyPrice;
  const planFeatures = (plan: PlanDef): string[] => {
    const features = [...plan.features];
    const flags = planFlags?.byPlan[plan.id];
    if (flags?.multilingualMatching) {
      features.push('Multilingual word matching (Hinglish + Telugu/Tamil/Kannada/Malayalam)');
    }
    if (flags?.whatsappHandoff) {
      features.push('WhatsApp handoff for leads');
    }
    return features;
  };
  const ruleLimitFor = (planId: string | null): number | null =>
    planId === 'free' ? 5 : planId === 'starter' ? 15 : null;

  const ruleLimit = ruleLimitFor(currentPlan);
  const usageMeters: Array<{ label: string; used: number; limit: number | null; note: string }> = [];
  if (usageStats) {
    usageMeters.push({
      label: 'Automations',
      used: usageStats.active_rules,
      limit: ruleLimit,
      note: ruleLimit === null
        ? 'Unlimited automations on your plan'
        : `${usageStats.active_rules} of ${ruleLimit} automations used`,
    });
    usageMeters.push({
      label: 'DMs sent this month',
      used: usageStats.dms_sent_this_month,
      limit: usageStats.dm_limit ?? null,
      note: usageStats.dm_limit ? `${usageStats.dms_sent_this_month} of ${usageStats.dm_limit}` : 'Every plan sends unlimited DMs.',
    });
  }
  if (contactUsage) {
    usageMeters.push({
      label: 'Contacts',
      used: contactUsage.total,
      limit: contactUsage.limit,
      note: contactUsage.limit ? `${contactUsage.total} of ${contactUsage.limit}` : 'Unlimited contacts on your plan',
    });
  }

  return (
    <div className="billing-page">
      <div className="billing-header">
        <h1 className="page-title billing-title">
          {planStatus
            ? `You are on ${planStatus.current_plan.charAt(0).toUpperCase()}${planStatus.current_plan.slice(1)}`
            : 'Your plan'}
        </h1>
      </div>

      {error && (
        <div className="billing-error" role="alert">
          <AlertCircle size={16} aria-hidden="true" /> <span>{error}</span>
        </div>
      )}

      {banner && (
        <div className={bannerClass} role="status" aria-live="polite">
          {banner.kind === 'success'
            ? <Check size={16} aria-hidden="true" />
            : <RefreshCw size={16} className={banner.kind === 'processing' ? 'animate-spin' : ''} aria-hidden="true" />}
          <span>{banner.message}</span>
        </div>
      )}

      {/* Current plan — never guessed while loading */}
      {loading && (
        <div className="glass billing-current-card" role="status" aria-label="Loading your current plan">
          <div className="skeleton billing-current-skeleton" />
        </div>
      )}
      {!loading && !planStatus && (
        <div className="billing-error" role="alert">
          <AlertCircle size={16} aria-hidden="true" />
          <span>We couldn&apos;t load your current plan, so upgrades are paused.</span>
          <button
            type="button"
            className="ghost-btn billing-retry-btn"
            onClick={() => { setLoading(true); fetchStatus().then(() => setError('')).catch((err: unknown) => setError(sanitizeApiError(err))).finally(() => setLoading(false)); }}
          >
            Try again
          </button>
        </div>
      )}
      {!loading && planStatus && (
        <section className="glass billing-current-card" aria-label="Your current subscription">
          <div className="billing-current-icon"><CreditCard size={19} aria-hidden="true" /></div>
          <div className="billing-current-copy">
            <p className="billing-current-eyebrow">Your plan</p>
            <p className="billing-current-headline">
              <span className="billing-current-plan gradient-text">{planStatus.current_plan}</span>
              <span> · {planStatus.current_billing_cycle || 'monthly'}</span>
              {planStatus.pending_plan && (
                <span className="chip billing-pending-chip">Pending: {planStatus.pending_plan}</span>
              )}
            </p>
            <p className="billing-current-meta">
              Paid via {formatProvider(planStatus.payment_provider)}
              {planStatus.subscription_id ? ` · Subscription ${planStatus.subscription_id}` : ''}
              {planStatus.pending_billing_cycle ? ` · Pending cycle: ${planStatus.pending_billing_cycle}` : ''}
            </p>
          </div>
          <div className="billing-current-actions">
            <button type="button" onClick={handleManagePortal} disabled={portalLoading} className="ghost-btn billing-manage-btn">
              {portalLoading
                ? <RefreshCw size={14} className="animate-spin" aria-hidden="true" />
                : <ExternalLink size={14} aria-hidden="true" />}
              Manage subscription
            </button>
            {planStatus.is_checkout_pending && (
              <button type="button" onClick={handleCancelPending} disabled={cancelLoading} className="ghost-btn billing-manage-btn is-danger">
                {cancelLoading && <RefreshCw size={14} className="animate-spin" aria-hidden="true" />}
                Cancel pending checkout
              </button>
            )}
          </div>
        </section>
      )}

      {/* Usage meters (real numbers only) */}
      {usageMeters.length > 0 && (
        <section className="glass billing-usage-card" aria-label="Your usage">
          <h2 className="billing-section-title">Your usage</h2>
          <div className="billing-usage-grid">
            {usageMeters.map((meter) => {
              const pct = meter.limit && meter.limit > 0
                ? Math.min(100, Math.round((meter.used / meter.limit) * 100))
                : null;
              return (
                <div key={meter.label} className="billing-meter">
                  <div className="billing-meter-head">
                    <span className="billing-meter-label">{meter.label}</span>
                    <span className="billing-meter-value">{meter.used.toLocaleString('en-IN')}</span>
                  </div>
                  {meter.label === 'Automations' && meter.limit !== null && meter.limit > 0 && meter.limit <= 20 ? (
                    <div className="billing-segments" role="img" aria-label={meter.note}>
                      {Array.from({ length: meter.limit }, (_, i) => (
                        <span
                          key={i}
                          aria-hidden="true"
                          className={`billing-segment ${i < Math.min(meter.used, meter.limit ?? 0) ? 'is-used' : ''}`}
                        />
                      ))}
                    </div>
                  ) : pct !== null ? (
                    <div
                      className="billing-meter-track"
                      role="progressbar"
                      aria-valuenow={pct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`${meter.label}: ${meter.note}`}
                    >
                      <div className="billing-meter-fill" style={{ width: `${pct}%` }} />
                    </div>
                  ) : null}
                  <p className="billing-meter-note">{meter.note}</p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Billing cycle switch */}
      <div className="billing-cycle-switch" role="group" aria-label="Billing cycle">
        {(Object.keys(BILLING_CYCLE_META) as BillingCycle[]).map((cycle) => (
          <button
            key={cycle}
            type="button"
            onClick={() => setBillingCycle(cycle)}
            aria-pressed={billingCycle === cycle}
            className={`chip billing-cycle-btn ${billingCycle === cycle ? 'chip-active' : ''}`}
          >
            {BILLING_CYCLE_META[cycle].label}
            {BILLING_CYCLE_META[cycle].discount > 0 && (
              <span className="billing-cycle-save">−{Math.round(BILLING_CYCLE_META[cycle].discount * 100)}%</span>
            )}
          </button>
        ))}
      </div>

      {/* Plans */}
      <div className="billing-grid">
        {PLANS.map((plan) => {
          const monthlyPrice = planMonthlyPrice(plan);
          const cyclePrice = getCyclePrice(monthlyPrice, billingCycle);
          const cycleMeta = BILLING_CYCLE_META[billingCycle];
          return (
            <PlanCard
              key={plan.id}
              plan={{
                id: plan.id,
                name: plan.name,
                priceInr: monthlyPrice,
                description: plan.description,
                dmLimit: plan.highlight.dms,
                ruleLimit: plan.highlight.rules,
                features: planFeatures(plan),
                popular: plan.popular,
              }}
              contactsLimit={plan.highlight.contacts}
              cyclePrice={cyclePrice}
              periodLabel={cycleMeta.periodLabel}
              billedEvery={monthlyPrice > 0 ? cycleMeta.billedEvery : undefined}
              savingsNote={
                billingCycle !== 'monthly' && cycleMeta.discount > 0 && monthlyPrice > 0
                  ? `Save ${Math.round(cycleMeta.discount * 100)}% vs monthly`
                  : undefined
              }
              isCurrent={isCurrent(plan.id)}
              isUpgrade={isUpgrade(plan.id)}
              upgrading={upgrading === plan.id}
              pending={pendingPlan === plan.id}
              checkoutPending={Boolean(planStatus?.is_checkout_pending) || checkoutOpen || Boolean(upgrading) || Boolean(sandboxCheckout)}
              planUnknown={!planStatus}
              unknownLabel={loading ? 'Loading your plan…' : 'Plan unavailable'}
              onUpgrade={() => handleUpgrade(plan)}
              onManage={handleManagePortal}
            />
          );
        })}
      </div>

      <p className="billing-unlimited">Every plan sends unlimited DMs.</p>

      <section className="glass billing-common-card" aria-label="Included in every plan">
        <h2 className="billing-section-title">Every plan includes</h2>
        <div className="billing-common-grid">
          {[
            'Replies inside Meta’s 24-hour messaging window',
            'Safe sending limits that protect your account',
            'Comments and DMs picked up instantly through Meta',
            'Results that update as DMs go out',
          ].map((feature) => (
            <div key={feature} className="billing-common-item">
              <Check size={14} aria-hidden="true" />
              {feature}
            </div>
          ))}
        </div>
        <div className="billing-invoices-row">
          <p>
            <ReceiptText size={15} aria-hidden="true" />
            Invoices, payment history, downgrades and cancellation live in the secure billing portal.
          </p>
          <button type="button" onClick={handleManagePortal} disabled={portalLoading} className="ghost-btn billing-manage-btn">
            {portalLoading
              ? <RefreshCw size={14} className="animate-spin" aria-hidden="true" />
              : <ExternalLink size={14} aria-hidden="true" />}
            Open billing portal
          </button>
        </div>
        <div className="billing-refund-links">
          <Link to="/refund">Ask for a refund</Link>
          <Link to="/refund-policy">Read the refund policy</Link>
        </div>
      </section>

      {SandboxCheckout && sandboxCheckout && (
        <React.Suspense fallback={null}>
          <SandboxCheckout
            open
            subscriptionId={sandboxCheckout.subscriptionId}
            planName={sandboxCheckout.planName}
            billingCycle={sandboxCheckout.billingCycle}
            onClose={() => {
              setSandboxCheckout(null);
              void syncStatusAfterReturn();
            }}
            onPaid={async () => {
              const latest = await fetchStatus();
              setSandboxCheckout(null);
              setBanner({
                kind: 'success',
                message: `Test payment confirmed. Your ${latest.current_plan} plan is now active.`,
              });
              clearPaymentParams();
              clearPollingSuppression();
            }}
          />
        </React.Suspense>
      )}
    </div>
  );
};

export default BillingPage;
