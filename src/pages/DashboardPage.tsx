import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Zap,
  MessageSquare,
  Plus,
  CheckCircle2,
  ChevronRight,
  Instagram,
  Sparkles,
  AlertCircle,
  BarChart3,
  Users,
  Check,
  Gauge,
  CalendarDays,
  Clock3,
} from 'lucide-react';
import { useAuth } from '../App';
import { getDashboardStats, getRules, getInstagramStatus, toggleRule } from '../lib/api';
import type { DashboardStats, Rule } from '../lib/types';
import { TriggerSimulator } from '../components/dashboard/TriggerSimulator';
import { AnimatedCounter } from '../components/dashboard/AnimatedCounter';
import { useToast } from '../context/ToastContext';
import '../styles/dashboard.css';

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [rules, setRules] = useState<Rule[]>([]);
  const [igStatus, setIgStatus] = useState<{ connected: boolean; username?: string } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboardData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    // Each fetch reports its own failure: a failed stats call must show an
    // error state, never fake 0 DMs / Unlimited quota / 100% delivery.
    const [statsResult, rulesResult, statusResult] = await Promise.allSettled([
      getDashboardStats(),
      getRules(),
      getInstagramStatus(),
    ]);
    const failures: string[] = [];
    if (statsResult.status === 'fulfilled' && statsResult.value) setStats(statsResult.value);
    else { setStats(null); failures.push('stats'); }
    if (rulesResult.status === 'fulfilled') setRules(Array.isArray(rulesResult.value?.rules) ? rulesResult.value.rules : []);
    else failures.push('rules');
    if (statusResult.status === 'fulfilled') setIgStatus(statusResult.value);
    else failures.push('Instagram status');
    if (failures.length > 0) {
      setError(`Could not load your ${failures.join(', ')}. Your data is safe — please retry.`);
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const [togglingIds, setTogglingIds] = useState<Set<string>>(new Set());
  const handleToggleRule = async (ruleId: string) => {
    if (togglingIds.has(ruleId)) return; // double-submit / race guard
    setTogglingIds((prev) => new Set(prev).add(ruleId));
    try {
      const res = await toggleRule(ruleId);
      setRules((prev) =>
        prev.map((r) => (r.id === ruleId ? { ...r, is_active: res.is_active } : r))
      );
      showToast(`Automation rule is now ${res.is_active ? 'Active' : 'Paused'}.`);
    } catch {
      showToast('Failed to update rule status. Please try again.', 'error');
    } finally {
      setTogglingIds((prev) => { const next = new Set(prev); next.delete(ruleId); return next; });
    }
  };

  const displayName = user?.display_name || user?.first_name || (user?.email ? user.email.split('@')[0] : 'Creator');
  const activeRulesCount = stats?.active_rules ?? rules.filter((r) => r.is_active).length;
  const dmsSent = stats?.dms_sent_this_month ?? 0;
  const quotaRemaining = stats?.dm_remaining;
  const successRate = stats?.success_rate !== null && stats?.success_rate !== undefined ? stats.success_rate : null;

  const igConnected = Boolean(igStatus?.connected);
  const igUsername = igStatus?.username || user?.instagram_username;
  const setupComplete = igConnected && rules.length > 0;

  // Plan usage — only from real stats fields; "—" when stats failed to load.
  const dmLimit = stats?.dm_limit ?? null;
  const usagePct =
    stats && dmLimit !== null && dmLimit > 0
      ? Math.min(100, Math.round((dmsSent / dmLimit) * 100))
      : null;
  const planName = stats?.plan ? stats.plan.charAt(0).toUpperCase() + stats.plan.slice(1) : null;
  const showUpgrade =
    Boolean(stats) &&
    (stats!.plan?.toLowerCase() === 'free' ||
      stats!.plan?.toLowerCase() === 'starter' ||
      (usagePct !== null && usagePct >= 80));

  // Insights — rendered only when the backend actually sent the field.
  const insights: Array<{ label: string; value: React.ReactNode; note: string }> = [];
  if (stats?.avg_dms_per_day_30d !== null && stats?.avg_dms_per_day_30d !== undefined) {
    insights.push({
      label: 'Average DMs a day',
      value: <AnimatedCounter value={stats.avg_dms_per_day_30d} decimals={1} />,
      note: 'Over the last 30 days',
    });
  }
  if (stats?.best_day_30d) {
    insights.push({
      label: 'Your best day',
      value: `${stats.best_day_30d.sent.toLocaleString('en-IN')} DMs`,
      note: `On ${stats.best_day_30d.date} — your busiest day in the last 30 days`,
    });
  }
  if (stats?.busiest_weekday) {
    insights.push({
      label: 'Busiest day of the week',
      value: stats.busiest_weekday,
      note: 'People message you most on this day — good day to post',
    });
  }
  if (stats?.peak_hour_utc !== null && stats?.peak_hour_utc !== undefined) {
    // Backend reports the peak hour in UTC; show it in IST for Indian creators.
    const istMinutes = (stats.peak_hour_utc * 60 + 330) % (24 * 60);
    const istHour24 = Math.floor(istMinutes / 60);
    const istMinute = istMinutes % 60;
    const suffix = istHour24 >= 12 ? 'PM' : 'AM';
    const istHour12 = istHour24 % 12 === 0 ? 12 : istHour24 % 12;
    insights.push({
      label: 'Busiest time of day',
      value: `${istHour12}:${String(istMinute).padStart(2, '0')} ${suffix}`,
      note: 'Around this time (IST) people trigger your keywords most',
    });
  }

  if (isLoading) {
    return (
      <div className="pgc-dash" aria-busy="true" aria-label="Loading your dashboard">
        <div className="skeleton pgc-skel-hero" />
        <div className="pgc-kpi-grid">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="skeleton pgc-skel-kpi" />
          ))}
        </div>
        <div className="pgc-dash-grid">
          <div className="skeleton pgc-skel-panel" />
          <div className="skeleton pgc-skel-panel" />
        </div>
      </div>
    );
  }

  if (error && !stats && rules.length === 0) {
    return (
      <div className="pgc-error-card glass" role="alert">
        <AlertCircle size={40} className="pgc-error-icon" aria-hidden="true" />
        <h2>We could not load your dashboard</h2>
        <p>{error}</p>
        <button type="button" onClick={loadDashboardData} className="neon-btn">
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="pgc-dash pgc-page">
      {error && (
        <div className="pgc-alert pgc-alert-error" role="alert">
          <AlertCircle size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
          <span style={{ flex: 1, minWidth: 200 }}>{error}</span>
          <button type="button" onClick={loadDashboardData} className="ghost-btn">
            Retry
          </button>
        </div>
      )}

      {/* Greeting header */}
      <header className="pgc-hero glass">
        <div className="pgc-hero-copy">
          <span className="chip pgc-status-chip">
            <span className={`pgc-status-dot ${igConnected ? '' : 'off'}`} aria-hidden="true" />
            {igConnected
              ? `Instagram connected${igUsername ? ` · @${igUsername}` : ''}`
              : 'Instagram not connected yet'}
          </span>
          <h1 className="pgc-hero-title">
            Welcome back, <span className="gradient-text">{displayName}</span>
          </h1>
          <p className="pgc-hero-sub">
            {igConnected ? (
              <>
                When someone comments your keyword on{' '}
                <strong>@{igUsername || 'your account'}</strong>, PinGuru sends
                them a DM automatically. Here's how it's going.
              </>
            ) : (
              <>
                Connect your Instagram Creator or Business account and PinGuru
                will reply to keyword comments with an automatic DM — no manual
                replying.
              </>
            )}
          </p>
        </div>
        <div className="pgc-hero-actions">
          {igConnected ? (
            <>
              <button type="button" onClick={() => navigate('/connect')} className="ghost-btn">
                <Instagram size={17} aria-hidden="true" />
                <span>{igUsername ? `@${igUsername}` : 'Instagram'}</span>
              </button>
              <button type="button" onClick={() => navigate('/rules')} className="neon-btn">
                <Plus size={17} aria-hidden="true" />
                <span>New flow</span>
              </button>
            </>
          ) : (
            <>
              <button type="button" onClick={() => navigate('/rules')} className="ghost-btn">
                <Plus size={17} aria-hidden="true" />
                <span>New flow</span>
              </button>
              <button type="button" onClick={() => navigate('/connect')} className="neon-btn">
                <Instagram size={17} aria-hidden="true" />
                <span>Connect Instagram</span>
              </button>
            </>
          )}
        </div>
      </header>

      {/* KPI cards — real data only, honest "—" when stats failed */}
      <section className="pgc-kpi-grid" aria-label="Your numbers this month">
        <article className="stat-card glass glass-hover pgc-kpi">
          <div className="pgc-kpi-head">
            <span className="pgc-kpi-label">DMs sent this month</span>
            <span className="pgc-icon-tile pgc-tile-violet" aria-hidden="true">
              <MessageSquare size={19} />
            </span>
          </div>
          <div className="pgc-kpi-value">
            {stats ? <AnimatedCounter value={dmsSent} /> : '—'}
          </div>
          <p className="pgc-kpi-note">
            {stats
              ? 'Automatic DMs PinGuru sent for you this billing cycle.'
              : 'Could not load this number. Please retry above.'}
          </p>
        </article>

        <article className="stat-card glass glass-hover pgc-kpi">
          <div className="pgc-kpi-head">
            <span className="pgc-kpi-label">Active flows</span>
            <span className="pgc-icon-tile pgc-tile-pink" aria-hidden="true">
              <Zap size={19} />
            </span>
          </div>
          <div className="pgc-kpi-value">
            <AnimatedCounter value={activeRulesCount} />
          </div>
          <p className="pgc-kpi-note">
            A flow is an automatic reply setup. {rules.length} created in total.
          </p>
        </article>

        <article className="stat-card glass glass-hover pgc-kpi">
          <div className="pgc-kpi-head">
            <span className="pgc-kpi-label">DMs left this month</span>
            <span className="pgc-icon-tile pgc-tile-cyan" aria-hidden="true">
              <Gauge size={19} />
            </span>
          </div>
          <div className="pgc-kpi-value">
            {!stats
              ? '—'
              : quotaRemaining !== null && quotaRemaining !== undefined
                ? <AnimatedCounter value={quotaRemaining} />
                : 'Unlimited'}
          </div>
          <p className="pgc-kpi-note">
            {stats
              ? planName
                ? `On your ${planName} plan.`
                : 'On your current plan.'
              : 'Could not load your plan usage. Please retry above.'}
          </p>
        </article>

        <article className="stat-card glass glass-hover pgc-kpi">
          <div className="pgc-kpi-head">
            <span className="pgc-kpi-label">Delivery rate</span>
            <span className="pgc-icon-tile pgc-tile-green" aria-hidden="true">
              <CheckCircle2 size={19} />
            </span>
          </div>
          <div className="pgc-kpi-value">
            {successRate !== null ? <AnimatedCounter value={successRate} suffix="%" /> : '—'}
          </div>
          <p className="pgc-kpi-note">
            {successRate !== null
              ? 'Share of your DMs that reached people\'s inbox.'
              : 'No delivery data yet — it appears after your first DMs.'}
          </p>
        </article>
      </section>

      {/* Setup / insights + plan usage | quick actions */}
      <div className="pgc-dash-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}>
          {!setupComplete ? (
            <section className="pgc-panel glass" aria-label="Finish setting up">
              <div className="pgc-panel-head">
                <h2 className="pgc-panel-title">Finish setting up</h2>
                <p className="pgc-panel-sub">
                  Three small steps and your DMs start sending themselves.
                </p>
              </div>
              <ol className="pgc-setup">
                <li className={igConnected ? 'done' : 'next'}>
                  <span className="pgc-setup-icon" aria-hidden="true">
                    {igConnected ? <Check size={16} /> : '1'}
                  </span>
                  <span className="pgc-setup-body">
                    <strong>Connect Instagram</strong>
                    <span>
                      {igConnected
                        ? `Connected as @${igUsername || 'your account'}.`
                        : 'Link your Creator or Business account using Instagram\'s official login.'}
                    </span>
                  </span>
                  {!igConnected && (
                    <button type="button" onClick={() => navigate('/connect')} className="neon-btn">
                      Connect
                    </button>
                  )}
                </li>
                <li className={rules.length > 0 ? 'done' : igConnected ? 'next' : ''}>
                  <span className="pgc-setup-icon" aria-hidden="true">
                    {rules.length > 0 ? <Check size={16} /> : '2'}
                  </span>
                  <span className="pgc-setup-body">
                    <strong>Create your first flow</strong>
                    <span>
                      {rules.length > 0
                        ? `You have ${rules.length} flow${rules.length === 1 ? '' : 's'} ready.`
                        : 'Pick a keyword people comment — like LINK — and write the DM they receive.'}
                    </span>
                  </span>
                  {rules.length === 0 && (
                    <button
                      type="button"
                      onClick={() => navigate('/rules')}
                      className={igConnected ? 'neon-btn' : 'ghost-btn'}
                    >
                      Create flow
                    </button>
                  )}
                </li>
                <li>
                  <span className="pgc-setup-icon" aria-hidden="true">3</span>
                  <span className="pgc-setup-body">
                    <strong>Test it in the demo</strong>
                    <span>
                      Try your keyword in the phone demo below to see the exact
                      DM people will get.
                    </span>
                  </span>
                  <a href="#pgc-simulator" className="ghost-btn" style={{ textDecoration: 'none' }}>
                    Try demo
                  </a>
                </li>
              </ol>
            </section>
          ) : insights.length > 0 ? (
            <section className="pgc-panel glass" aria-label="Your automation at a glance">
              <div className="pgc-panel-head">
                <h2 className="pgc-panel-title">
                  <Sparkles size={19} aria-hidden="true" />
                  Your automation at a glance
                </h2>
                <p className="pgc-panel-sub">
                  Patterns from your real DM activity over the last 30 days.
                </p>
              </div>
              <div className="pgc-insight-grid">
                {insights.map((insight) => (
                  <div key={insight.label} className="pgc-insight">
                    <div className="pgc-insight-label">{insight.label}</div>
                    <div className="pgc-insight-value">{insight.value}</div>
                    <div className="pgc-insight-note">{insight.note}</div>
                  </div>
                ))}
              </div>
            </section>
          ) : (
            <section className="pgc-panel glass" aria-label="You are live">
              <div className="pgc-panel-head" style={{ marginBottom: 0 }}>
                <h2 className="pgc-panel-title">
                  <CheckCircle2 size={19} aria-hidden="true" />
                  You're live
                </h2>
                <p className="pgc-panel-sub">
                  Instagram is connected and your flow is ready. When people
                  comment your keyword, PinGuru sends the DM for you. Results
                  will appear in Analytics.
                </p>
              </div>
            </section>
          )}

          {/* Plan usage */}
          <section className="pgc-panel glass" aria-label="Plan usage">
            <div className="pgc-panel-head">
              <h2 className="pgc-panel-title">
                {planName ? `${planName} plan` : 'Your plan'}
              </h2>
              <p className="pgc-panel-sub">DMs used this billing cycle.</p>
            </div>
            {!stats ? (
              <p className="pgc-usage-note" style={{ marginTop: 0 }}>
                — We could not load your plan usage. Please retry above.
              </p>
            ) : dmLimit === null ? (
              <>
                <div className="pgc-usage-big">Unlimited DMs</div>
                <p className="pgc-usage-note">
                  You've sent {dmsSent.toLocaleString('en-IN')} DMs this month,
                  with no monthly cap on your plan.
                </p>
              </>
            ) : (
              <>
                <div className="pgc-usage-head">
                  <span className="pgc-usage-big">
                    {dmsSent.toLocaleString('en-IN')} of {dmLimit.toLocaleString('en-IN')} DMs
                  </span>
                  <span className="chip">{usagePct}% used</span>
                </div>
                <div
                  className="usage-bar-bg"
                  role="progressbar"
                  aria-label="DMs used this month"
                  aria-valuemin={0}
                  aria-valuemax={dmLimit}
                  aria-valuenow={Math.min(dmsSent, dmLimit)}
                >
                  <div className="usage-bar-fill" style={{ width: `${usagePct ?? 0}%` }} />
                </div>
                <p className="pgc-usage-note">
                  {quotaRemaining !== null && quotaRemaining !== undefined
                    ? `${quotaRemaining.toLocaleString('en-IN')} DMs left this month.`
                    : 'Your remaining DMs will show here.'}
                  {usagePct !== null && usagePct >= 80
                    ? ' You are close to your limit — upgrading keeps your DMs flowing.'
                    : ''}
                </p>
              </>
            )}
            {stats && (
              <div className="pgc-usage-cta">
                {showUpgrade ? (
                  <button type="button" onClick={() => navigate('/billing')} className="neon-btn">
                    Upgrade plan
                  </button>
                ) : (
                  <button type="button" onClick={() => navigate('/billing')} className="ghost-btn">
                    Manage plan
                  </button>
                )}
              </div>
            )}
          </section>
        </div>

        {/* Quick actions */}
        <section className="pgc-panel glass" aria-label="Quick actions">
          <div className="pgc-panel-head">
            <h2 className="pgc-panel-title">Quick actions</h2>
            <p className="pgc-panel-sub">The things you'll do most, one tap away.</p>
          </div>
          <div className="pgc-quick-grid">
            <button type="button" className="pgc-quick" onClick={() => navigate('/rules')}>
              <span className="pgc-icon-tile pgc-tile-violet" aria-hidden="true">
                <Plus size={19} />
              </span>
              <strong>New flow</strong>
              <span>Keyword in, automatic DM out.</span>
            </button>
            <button type="button" className="pgc-quick" onClick={() => navigate('/connect')}>
              <span className="pgc-icon-tile pgc-tile-pink" aria-hidden="true">
                <Instagram size={19} />
              </span>
              <strong>{igConnected ? 'Instagram account' : 'Connect Instagram'}</strong>
              <span>
                {igConnected
                  ? `Connected as @${igUsername || 'your account'}.`
                  : 'Link your account to start sending.'}
              </span>
            </button>
            <button type="button" className="pgc-quick" onClick={() => navigate('/analytics')}>
              <span className="pgc-icon-tile pgc-tile-cyan" aria-hidden="true">
                <BarChart3 size={19} />
              </span>
              <strong>See results</strong>
              <span>DMs sent and delivered, day by day.</span>
            </button>
            <button type="button" className="pgc-quick" onClick={() => navigate('/contacts')}>
              <span className="pgc-icon-tile pgc-tile-green" aria-hidden="true">
                <Users size={19} />
              </span>
              <strong>Your contacts</strong>
              <span>People who messaged you through PinGuru.</span>
            </button>
          </div>

          {setupComplete && insights.length > 0 && (
            <div style={{ marginTop: 18 }}>
              <div className="pgc-insight">
                <div className="pgc-insight-label" style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  <CalendarDays size={15} aria-hidden="true" /> Next step
                </div>
                <div className="pgc-insight-note" style={{ marginTop: 0, fontSize: '0.875rem' }}>
                  Post a reel and ask people to comment your keyword — then
                  watch the DMs land in Analytics.
                </div>
              </div>
            </div>
          )}
          {setupComplete && insights.length === 0 && (
            <div style={{ marginTop: 18 }}>
              <div className="pgc-insight">
                <div className="pgc-insight-label" style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  <Clock3 size={15} aria-hidden="true" /> Waiting for your first DMs
                </div>
                <div className="pgc-insight-note" style={{ marginTop: 0, fontSize: '0.875rem' }}>
                  Insights like your busiest day appear here once people start
                  triggering your keywords.
                </div>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Simulator + flows */}
      <div className="pgc-dash-grid">
        <section id="pgc-simulator" aria-label="Test your flows in the demo">
          <div className="pgc-section-head glass">
            <div>
              <h2 className="pgc-panel-title">
                <Sparkles size={19} aria-hidden="true" />
                Test your flows
              </h2>
              <p className="pgc-panel-sub">
                A demo phone — type a keyword and see the DM people would get.
                Nothing is sent to Instagram.
              </p>
            </div>
            <span className="chip">Demo</span>
          </div>
          <TriggerSimulator
            rules={rules}
            instagramUsername={igStatus?.username || user?.instagram_username || 'yourbrand'}
          />
        </section>

        <section aria-label="Your flows">
          <div className="pgc-section-head glass">
            <div>
              <h2 className="pgc-panel-title">
                <Zap size={19} aria-hidden="true" />
                Your flows
              </h2>
              <p className="pgc-panel-sub">
                Switch a flow on or off. Paused flows stop replying until you
                turn them back on.
              </p>
            </div>
            <button type="button" onClick={() => navigate('/rules')} className="pgc-manage-link">
              Manage all ({rules.length}) <ChevronRight size={16} aria-hidden="true" />
            </button>
          </div>

          <div className="pgc-panel glass">
            {rules.length === 0 ? (
              <div className="empty-state" style={{ textAlign: 'center', padding: '28px 16px' }}>
                <span
                  className="pgc-icon-tile pgc-tile-violet"
                  aria-hidden="true"
                  style={{ margin: '0 auto 14px', width: 52, height: 52, borderRadius: 16 }}
                >
                  <Zap size={24} />
                </span>
                <h3 style={{ margin: '0 0 8px', fontSize: '1.0625rem', fontWeight: 800 }}>
                  No flows yet
                </h3>
                <p className="pgc-panel-sub" style={{ maxWidth: '38ch', margin: '0 auto 18px' }}>
                  Create your first flow: choose a keyword like LINK, write the
                  DM, and PinGuru sends it automatically.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/rules')}
                  className="neon-btn"
                  style={{ minHeight: 48, padding: '0 20px', justifyContent: 'center' }}
                >
                  <Plus size={17} aria-hidden="true" /> Create your first flow
                </button>
              </div>
            ) : (
              <div className="pgc-flow-list">
                {rules.slice(0, 5).map((rule) => (
                  <div key={rule.id} className="pgc-flow-row">
                    <div className="pgc-flow-body">
                      <div className="pgc-flow-name">
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{rule.name}</span>
                        <span className="chip" style={{ flexShrink: 0, textTransform: 'capitalize' }}>
                          {rule.trigger_type.replace('_', ' ')}
                        </span>
                      </div>
                      <div className="pgc-flow-kws">
                        {(rule.keywords || []).slice(0, 3).map((kw) => (
                          <span key={kw} className="pgc-kw">{kw}</span>
                        ))}
                        {(rule.keywords || []).length > 3 && (
                          <span className="pgc-kw">+{(rule.keywords || []).length - 3} more</span>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={rule.is_active}
                      aria-label={`${rule.is_active ? 'Pause' : 'Activate'} flow ${rule.name}`}
                      disabled={togglingIds.has(rule.id)}
                      onClick={() => handleToggleRule(rule.id)}
                      className="pgc-switch-btn"
                    >
                      <span className={`pgc-switch-track ${rule.is_active ? 'on' : ''}`} aria-hidden="true">
                        <span className="pgc-switch-thumb" />
                      </span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

export default DashboardPage;
