import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Check } from 'lucide-react';
import { useAuth } from '../App';
import {
  getAnalytics,
  getContacts,
  getDashboardStats,
  getInstagramStatus,
  getRules,
  toggleRule,
} from '../lib/api';
import type { AnalyticsData, DashboardStats, Rule } from '../lib/types';
import { TriggerSimulator } from '../components/dashboard/TriggerSimulator';
import { AnimatedCounter } from '../components/dashboard/AnimatedCounter';
import { useToast } from '../context/ToastContext';
import '../styles/dashboard.css';

interface HomeContact {
  id?: string;
  ig_user_id?: string;
  ig_username?: string;
  display_name?: string;
  last_seen_at?: string;
}

const TINTS = ['is-blue', 'is-amber', 'is-pink'] as const;

function triggerSentence(rule: Rule): string {
  switch (rule.trigger_type) {
    case 'comment':
      return rule.any_comment_keyword
        ? 'Replies to any comment on your post'
        : 'When someone comments on your post';
    case 'story_mention':
      return 'When someone replies to your story';
    case 'new_dm':
      return 'When someone sends you any message';
    default:
      return 'When someone sends you a DM';
  }
}

function wordLabel(rule: Rule): string {
  const words = Array.isArray(rule.keywords) ? rule.keywords.filter(Boolean) : [];
  if (words.length > 0) return words[0];
  if (rule.trigger_type === 'comment' && rule.any_comment_keyword) return 'Any word';
  if (rule.trigger_type === 'new_dm') return 'Any message';
  if (rule.trigger_type === 'story_mention') return 'Story reply';
  return 'No word yet';
}

function sentCount(rule: Rule): number | null {
  if (typeof rule.analytics?.dms_sent === 'number') return rule.analytics.dms_sent;
  if (typeof rule.dm_count === 'number') return rule.dm_count;
  return null;
}

function lastMessagedLabel(iso?: string): string {
  if (!iso) return 'Last messaged time not available';
  const then = new Date(iso);
  if (Number.isNaN(then.getTime())) return 'Last messaged time not available';
  const diffMs = Date.now() - then.getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'Last messaged just now';
  if (minutes < 60) return `Last messaged ${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Last messaged ${hours} ${hours === 1 ? 'hour' : 'hours'} ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `Last messaged ${days} ${days === 1 ? 'day' : 'days'} ago`;
  return `Last messaged ${then.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })}`;
}

function dayLabel(date: string, style: 'short' | 'long'): string {
  const parsed = new Date(`${date}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return date;
  return parsed.toLocaleDateString('en-IN', { weekday: style });
}

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [rules, setRules] = useState<Rule[]>([]);
  const [contacts, setContacts] = useState<HomeContact[]>([]);
  const [week, setWeek] = useState<AnalyticsData[]>([]);
  const [igStatus, setIgStatus] = useState<{ connected: boolean; username?: string } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [contactsError, setContactsError] = useState(false);
  const [weekError, setWeekError] = useState(false);
  const [togglingIds, setTogglingIds] = useState<Set<string>>(new Set());
  const [toggleError, setToggleError] = useState<string | null>(null);

  const loadDashboardData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setContactsError(false);
    setWeekError(false);
    // Each fetch reports its own failure: a failed call must show an
    // error state, never invented zeros or people.
    const [statsResult, rulesResult, statusResult, contactsResult, weekResult] =
      await Promise.allSettled([
        getDashboardStats(),
        getRules(),
        getInstagramStatus(),
        getContacts(1),
        getAnalytics(7),
      ]);
    const failures: string[] = [];
    if (statsResult.status === 'fulfilled' && statsResult.value) setStats(statsResult.value);
    else {
      setStats(null);
      failures.push('DM count');
    }
    if (rulesResult.status === 'fulfilled') {
      setRules(Array.isArray(rulesResult.value?.rules) ? rulesResult.value.rules : []);
    } else failures.push('automations');
    if (statusResult.status === 'fulfilled' && statusResult.value) setIgStatus(statusResult.value);
    else {
      setIgStatus(null);
      failures.push('Instagram status');
    }
    if (contactsResult.status === 'fulfilled') {
      setContacts(
        (Array.isArray(contactsResult.value?.contacts) ? contactsResult.value.contacts : [])
          .filter((c): c is HomeContact => Boolean(c) && typeof c === 'object')
          .slice()
          .sort((a, b) => String(b.last_seen_at || '').localeCompare(String(a.last_seen_at || '')))
          .slice(0, 4),
      );
    } else {
      setContacts([]);
      setContactsError(true);
    }
    if (weekResult.status === 'fulfilled') {
      setWeek(Array.isArray(weekResult.value) ? weekResult.value.slice(-7) : []);
    } else {
      setWeek([]);
      setWeekError(true);
    }
    if (failures.length > 0) {
      setError(`Could not load your ${failures.join(', ')}. Your data is safe.`);
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const handleToggleRule = async (rule: Rule) => {
    if (togglingIds.has(rule.id)) return;
    const previous = rule.is_active;
    setToggleError(null);
    setTogglingIds((prev) => new Set(prev).add(rule.id));
    // Move the switch at once, then put it back if saving fails.
    setRules((prev) => prev.map((r) => (r.id === rule.id ? { ...r, is_active: !previous } : r)));
    try {
      const res = await toggleRule(rule.id);
      setRules((prev) => prev.map((r) => (r.id === rule.id ? { ...r, is_active: res.is_active } : r)));
      showToast(`Automation for ${wordLabel(rule)} is now ${res.is_active ? 'on' : 'paused'}.`);
    } catch {
      setRules((prev) => prev.map((r) => (r.id === rule.id ? { ...r, is_active: previous } : r)));
      setToggleError(
        `Could not ${previous ? 'pause' : 'turn on'} the automation for ${wordLabel(rule)}. It is still ${previous ? 'on' : 'paused'}. Please try again.`,
      );
      showToast('Could not change that automation. Please try again.', 'error');
    } finally {
      setTogglingIds((prev) => {
        const next = new Set(prev);
        next.delete(rule.id);
        return next;
      });
    }
  };

  const igConnected = Boolean(igStatus?.connected);
  const igUsername = igStatus?.username || user?.instagram_username;
  const dmsSent = stats?.dms_sent_this_month ?? 0;
  const dmLimit = stats?.dm_limit ?? null;
  const quotaRemaining = stats?.dm_remaining;
  const usagePct =
    stats && dmLimit !== null && dmLimit > 0
      ? Math.min(100, Math.round((dmsSent / dmLimit) * 100))
      : null;
  const planName = stats?.plan
    ? stats.plan.charAt(0).toUpperCase() + stats.plan.slice(1)
    : null;
  const showUpgrade =
    Boolean(stats) &&
    (stats!.plan?.toLowerCase() === 'free' ||
      stats!.plan?.toLowerCase() === 'starter' ||
      (usagePct !== null && usagePct >= 80));
  const weekTotal = week.reduce((sum, day) => sum + (day.dms_sent || 0), 0);
  const weekMax = week.reduce((max, day) => Math.max(max, day.dms_sent || 0), 0);
  const bestDay = weekMax > 0 ? week.find((day) => day.dms_sent === weekMax) : undefined;
  const isNewUser =
    !error &&
    !contactsError &&
    !weekError &&
    Boolean(stats) &&
    !igConnected &&
    rules.length === 0 &&
    contacts.length === 0 &&
    dmsSent === 0 &&
    weekTotal === 0;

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
      note: `On ${stats.best_day_30d.date}, your busiest day in the last 30 days`,
    });
  }
  if (stats?.busiest_weekday) {
    insights.push({
      label: 'Busiest day of the week',
      value: stats.busiest_weekday,
      note: 'People message you most on this day. A good day to post.',
    });
  }
  if (stats?.peak_hour_utc !== null && stats?.peak_hour_utc !== undefined) {
    const istMinutes = (stats.peak_hour_utc * 60 + 330) % (24 * 60);
    const istHour24 = Math.floor(istMinutes / 60);
    const istMinute = istMinutes % 60;
    const suffix = istHour24 >= 12 ? 'PM' : 'AM';
    const istHour12 = istHour24 % 12 === 0 ? 12 : istHour24 % 12;
    insights.push({
      label: 'Busiest time of day',
      value: `${istHour12}:${String(istMinute).padStart(2, '0')} ${suffix}`,
      note: 'Around this time (IST) people use your words most',
    });
  }

  if (isLoading) {
    return (
      <div className="pg-home" aria-busy="true" aria-label="Loading your home page">
        <p className="pg-home-loading" role="status">Loading your home page…</p>
        <div className="pg-home-skel pg-home-skel-hero" aria-hidden="true" />
        <div className="pg-home-skel-grid" aria-hidden="true">
          {[1, 2, 3].map((i) => (
            <div key={i} className="pg-home-skel pg-home-skel-card" />
          ))}
        </div>
      </div>
    );
  }

  if (error && !stats && rules.length === 0 && !igStatus) {
    return (
      <div className="pg-home">
        <div className="pg-home-error" role="alert">
          <AlertCircle size={36} aria-hidden="true" />
          <h1>We could not load your home page</h1>
          <p>{error}</p>
          <button type="button" onClick={loadDashboardData} className="pg-home-btn">
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="pg-home">
      {error && (
        <div className="pg-home-alert" role="alert">
          <AlertCircle size={20} aria-hidden="true" />
          <span>{error}</span>
          <button type="button" onClick={loadDashboardData} className="pg-home-btn is-small">
            Try again
          </button>
        </div>
      )}
      {toggleError && (
        <div className="pg-home-alert" role="alert">
          <AlertCircle size={20} aria-hidden="true" />
          <span>{toggleError}</span>
        </div>
      )}

      {/* Status + big number */}
      <section className="pg-home-hero" aria-label="Your DMs this month">
        <div className="pg-home-hero-copy">
          {igConnected ? (
            <p className="pg-home-live">
              <span className="pg-home-live-dot" aria-hidden="true">
                <span className="pg-home-live-ring" />
                <span className="pg-home-live-core" />
              </span>
              {igUsername ? `@${igUsername} is live` : 'Your Instagram is live'}
            </p>
          ) : (
            <div className="pg-home-connect">
              <h2>Connect Instagram</h2>
              <p>
                Link your Creator or Business account so PinGuru can send your
                DMs for you.
              </p>
              <Link to="/connect" className="pg-home-btn">
                Connect Instagram
              </Link>
            </div>
          )}
          {!isNewUser && (
            <h1 className="pg-home-big">
              {stats ? (
                <>
                  <AnimatedCounter value={dmsSent} /> {dmsSent === 1 ? 'DM' : 'DMs'} sent
                  <br />
                  this month
                </>
              ) : (
                'Your DMs this month could not be loaded'
              )}
            </h1>
          )}
          {isNewUser && <h1 className="pg-home-big">Let&apos;s get your first DM sent</h1>}
        </div>
        {!isNewUser && (
          <Link to="/rules?create=1" className="pg-home-btn is-large">
            New automation
          </Link>
        )}
      </section>

      {isNewUser ? (
        <section className="pg-home-steps" aria-labelledby="pg-home-steps-title">
          <h2 id="pg-home-steps-title">Three steps to start</h2>
          <ol>
            <li>
              <span className="pg-home-step-num" aria-hidden="true">1</span>
              <div>
                <strong>Connect Instagram</strong>
                <p>Use Instagram&apos;s official login to link your account.</p>
              </div>
              <Link to="/connect" className="pg-home-btn">Connect</Link>
            </li>
            <li>
              <span className="pg-home-step-num" aria-hidden="true">2</span>
              <div>
                <strong>Create your first automation</strong>
                <p>Pick a word people comment, like LINK, and write the DM they get.</p>
              </div>
              <Link to="/rules?create=1" className="pg-home-btn is-plain">Create</Link>
            </li>
            <li>
              <span className="pg-home-step-num" aria-hidden="true">3</span>
              <div>
                <strong>Test it</strong>
                <p>Try your word in the test phone below. Nothing is sent to Instagram.</p>
              </div>
              <a href="#pg-home-test" className="pg-home-btn is-plain">Try the test phone</a>
            </li>
          </ol>
        </section>
      ) : (
        <>
          {/* Your automations */}
          <section aria-labelledby="pg-home-autos-title">
            <div className="pg-home-section-head">
              <h2 id="pg-home-autos-title">Your automations</h2>
              {rules.length > 3 && (
                <Link to="/rules" className="pg-home-text-link">
                  See all {rules.length} automations
                </Link>
              )}
            </div>
            {rules.length === 0 ? (
              <div className="pg-home-empty">
                <p>No automations yet. Create one and PinGuru will send the DM for you.</p>
                <Link to="/rules?create=1" className="pg-home-btn">New automation</Link>
              </div>
            ) : (
              <div className="pg-home-auto-grid">
                {rules.slice(0, 3).map((rule, index) => {
                  const word = wordLabel(rule);
                  const extraWords = Math.max(0, (rule.keywords?.length || 0) - 1);
                  const sent = sentCount(rule);
                  const description =
                    rule.name && rule.name.trim().toLowerCase() !== word.toLowerCase()
                      ? rule.name
                      : triggerSentence(rule);
                  return (
                    <article
                      key={rule.id}
                      className={`pg-home-auto ${rule.is_active ? TINTS[index % TINTS.length] : 'is-paused'}`}
                    >
                      <div className="pg-home-auto-top">
                        <span className="pg-home-word">
                          {word}
                          {extraWords > 0 && <span className="pg-home-word-more"> +{extraWords} more</span>}
                        </span>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={rule.is_active}
                          aria-label={`Automation for ${word}`}
                          disabled={togglingIds.has(rule.id)}
                          onClick={() => handleToggleRule(rule)}
                          className={`pg-switch ${rule.is_active ? 'is-on' : ''}`}
                        >
                          <span className="pg-switch-track" aria-hidden="true">
                            <span className="pg-switch-knob" />
                          </span>
                        </button>
                      </div>
                      <div className="pg-home-auto-copy">
                        <span className="pg-home-auto-desc">{description}</span>
                        <span className="pg-home-auto-stat">
                          {!rule.is_active
                            ? sent !== null
                              ? `Paused · ${sent.toLocaleString('en-IN')} sent`
                              : 'Paused'
                            : sent !== null
                              ? `${sent.toLocaleString('en-IN')} sent`
                              : 'On'}
                        </span>
                      </div>
                      <Link
                        to={`/rules?edit=${encodeURIComponent(rule.id)}`}
                        className="pg-home-edit"
                        aria-label={`Edit automation for ${word}`}
                      >
                        Edit
                      </Link>
                    </article>
                  );
                })}
              </div>
            )}
            {rules.length > 0 && rules.length <= 3 && (
              <p className="pg-home-all-link">
                <Link to="/rules" className="pg-home-text-link">See all automations</Link>
              </p>
            )}
          </section>

          {/* Just now + This week */}
          <div className="pg-home-two">
            <section aria-labelledby="pg-home-just-title">
              <h2 id="pg-home-just-title">Just now</h2>
              {contactsError ? (
                <div className="pg-home-inline-error" role="alert">
                  <p>We could not load who messaged you.</p>
                  <button type="button" onClick={loadDashboardData} className="pg-home-btn is-plain">
                    Try again
                  </button>
                </div>
              ) : contacts.length === 0 ? (
                <p className="pg-home-empty-text">
                  No one has messaged through PinGuru yet. When they do, they will
                  show up here.
                </p>
              ) : (
                <ul className="pg-home-people">
                  {contacts.map((contact, index) => {
                    const name = contact.ig_username
                      ? `@${contact.ig_username}`
                      : contact.display_name || 'Instagram user';
                    const initial = (contact.ig_username || contact.display_name || '?')
                      .charAt(0)
                      .toUpperCase();
                    return (
                      <li key={contact.id || contact.ig_user_id || `${name}-${index}`}>
                        <span className={`pg-home-avatar ${TINTS[index % TINTS.length]}`} aria-hidden="true">
                          {initial}
                        </span>
                        <span className="pg-home-person">
                          <strong>{name}</strong>
                          <span>{lastMessagedLabel(contact.last_seen_at)}</span>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
              <p className="pg-home-all-link">
                <Link to="/contacts" className="pg-home-text-link">See all people</Link>
              </p>
            </section>

            <section aria-labelledby="pg-home-week-title">
              <h2 id="pg-home-week-title">This week</h2>
              {weekError ? (
                <div className="pg-home-inline-error" role="alert">
                  <p>We could not load this week&apos;s DMs.</p>
                  <button type="button" onClick={loadDashboardData} className="pg-home-btn is-plain">
                    Try again
                  </button>
                </div>
              ) : week.length === 0 ? (
                <p className="pg-home-empty-text">No DM results for the last 7 days yet.</p>
              ) : (
                <>
                  <p className="sr-only">
                    DMs sent each day for the last 7 days.{' '}
                    {week
                      .map((day) => `${dayLabel(day.date, 'long')} ${day.dms_sent}`)
                      .join(', ')}
                    .
                    {bestDay
                      ? ` ${dayLabel(bestDay.date, 'long')} was the best day with ${bestDay.dms_sent} DMs.`
                      : ' No DMs were sent this week.'}
                  </p>
                  <div className="pg-home-chart" aria-hidden="true">
                    {week.map((day) => (
                      <div key={day.date} className="pg-home-bar-col">
                        <span className="pg-home-bar-num">{day.dms_sent}</span>
                        <div
                          className={`pg-home-bar ${bestDay && day.date === bestDay.date ? 'is-best' : ''}`}
                          style={{
                            height: `${weekMax > 0 ? Math.max(6, Math.round((day.dms_sent / weekMax) * 180)) : 6}px`,
                          }}
                        />
                        <span className="pg-home-bar-day">{dayLabel(day.date, 'short')}</span>
                      </div>
                    ))}
                  </div>
                  {weekTotal === 0 && (
                    <p className="pg-home-empty-text">No DMs sent in the last 7 days yet.</p>
                  )}
                </>
              )}
            </section>
          </div>
        </>
      )}

      {/* Lower: test phone, plan usage, insights */}
      <div className="pg-home-two pg-home-lower">
        <section id="pg-home-test" aria-labelledby="pg-home-test-title">
          <h2 id="pg-home-test-title">Test your automations</h2>
          <p className="pg-home-section-sub">
            Type a word in this demo phone and see the DM people would get.
            Nothing is sent to Instagram.
          </p>
          <TriggerSimulator
            rules={rules}
            instagramUsername={igUsername || 'yourbrand'}
          />
        </section>

        <div className="pg-home-lower-side">
          <section className="pg-home-plan" aria-labelledby="pg-home-plan-title">
            <h2 id="pg-home-plan-title">{planName ? `${planName} plan` : 'Your plan'}</h2>
            {!stats ? (
              <p>We could not load your plan usage.</p>
            ) : dmLimit === null ? (
              <>
                <p className="pg-home-plan-big">Unlimited DMs</p>
                <p>
                  You have sent {dmsSent.toLocaleString('en-IN')} DMs this month,
                  with no monthly cap on your plan.
                </p>
              </>
            ) : (
              <>
                <p className="pg-home-plan-big">
                  {dmsSent.toLocaleString('en-IN')} of {dmLimit.toLocaleString('en-IN')} DMs used
                </p>
                <div
                  className="pg-home-usage"
                  role="progressbar"
                  aria-label="DMs used this month"
                  aria-valuemin={0}
                  aria-valuemax={dmLimit}
                  aria-valuenow={Math.min(dmsSent, dmLimit)}
                >
                  <div style={{ width: `${usagePct ?? 0}%` }} />
                </div>
                <p>
                  {quotaRemaining !== null && quotaRemaining !== undefined
                    ? `${quotaRemaining.toLocaleString('en-IN')} DMs left this month.`
                    : 'Your remaining DMs will show here.'}
                  {usagePct !== null && usagePct >= 80
                    ? ' You are close to your limit. Upgrading keeps your DMs flowing.'
                    : ''}
                </p>
              </>
            )}
            {stats && (
              <dl className="pg-home-plan-stats">
                <div>
                  <dt>Automations on</dt>
                  <dd>{(stats.active_rules ?? rules.filter((r) => r.is_active).length).toLocaleString('en-IN')}</dd>
                </div>
                <div>
                  <dt>DMs left</dt>
                  <dd>
                    {quotaRemaining !== null && quotaRemaining !== undefined
                      ? quotaRemaining.toLocaleString('en-IN')
                      : 'Unlimited'}
                  </dd>
                </div>
                <div>
                  <dt>Delivery rate</dt>
                  <dd>
                    {stats.success_rate !== null && stats.success_rate !== undefined
                      ? `${stats.success_rate}%`
                      : 'No data yet'}
                  </dd>
                </div>
              </dl>
            )}
            {stats && (
              <button
                type="button"
                onClick={() => navigate('/billing')}
                className={`pg-home-btn ${showUpgrade ? '' : 'is-plain'}`}
              >
                {showUpgrade ? 'Upgrade plan' : 'Manage plan'}
              </button>
            )}
          </section>

          {insights.length > 0 && (
            <section aria-labelledby="pg-home-insights-title">
              <h2 id="pg-home-insights-title">Good to know</h2>
              <div className="pg-home-insights">
                {insights.map((insight) => (
                  <div key={insight.label} className="pg-home-insight">
                    <span>{insight.label}</span>
                    <strong>{insight.value}</strong>
                    <p>{insight.note}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          <nav className="pg-home-more" aria-label="More pages">
            <Link to="/analytics">See results</Link>
            <Link to="/contacts">Your people</Link>
            <Link to="/connect">{igConnected ? 'Instagram account' : 'Connect Instagram'}</Link>
            <Link to="/billing">Plan and billing</Link>
          </nav>

          {igConnected && rules.length > 0 && (
            <p className="pg-home-live-note">
              <Check size={18} aria-hidden="true" />
              You are live. Post a reel, ask people to comment your word, and
              watch the DMs land here.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
