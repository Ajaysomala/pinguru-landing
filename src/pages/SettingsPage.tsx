import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Settings,
  User,
  ShieldCheck,
  CreditCard,
  Check,
  Lock,
  Bell,
  MessageCircle,
  TriangleAlert,
  Instagram,
  LogOut,
  Trash2,
  RefreshCw,
  BadgeCheck,
} from 'lucide-react';
import { useAuth } from '../App';
import { updateProfile, getPlanStatus, logout, requestDataDeletion } from '../lib/api';
import type { PlanStatus } from '../lib/types';
import { useToast } from '../context/ToastContext';
import { storage } from '../lib/storage';
import { fetchPlanFlags } from '../components/automations/featureApi';
import { WhatsAppSettingsCard } from '../components/automations/WhatsAppSettingsCard';
import '../styles/settings.css';

type SettingsTab = 'profile' | 'security' | 'notifications' | 'whatsapp' | 'compliance' | 'billing' | 'danger';

export const SettingsPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, refresh } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<SettingsTab>('profile');
  const [whatsappAvailable, setWhatsappAvailable] = useState(false);

  // Profile form state — sourced from the real user
  const [displayName, setDisplayName] = useState(user?.display_name || '');
  const [firstName, setFirstName] = useState(user?.first_name || '');
  const [lastName, setLastName] = useState(user?.last_name || '');
  const [email] = useState(user?.email || '');
  const [isSaving, setIsSaving] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);

  // Plan status
  const [planStatus, setPlanStatus] = useState<PlanStatus | null>(null);
  const [planError, setPlanError] = useState<string | null>(null);

  // Danger zone
  const [isDeleting, setIsDeleting] = useState(false);
  const [deletionRequested, setDeletionRequested] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    if (user) {
      setDisplayName(user.display_name || '');
      setFirstName(user.first_name || '');
      setLastName(user.last_name || '');
    }
  }, [user]);

  useEffect(() => {
    getPlanStatus()
      .then(setPlanStatus)
      .catch((err: unknown) => setPlanError(err instanceof Error ? err.message : 'Could not load plan status.'));
  }, []);

  // WhatsApp handoff (backend PR #9): tab appears only when /plans says
  // the user's plan includes it. No flag = no tab, no errors.
  const userPlan = user?.plan ?? 'free';
  useEffect(() => {
    let cancelled = false;
    fetchPlanFlags(userPlan).then((flags) => {
      if (!cancelled) setWhatsappAvailable(flags.whatsappHandoff);
    });
    return () => { cancelled = true; };
  }, [userPlan]);

  useEffect(() => {
    if (activeTab === 'whatsapp' && !whatsappAvailable) setActiveTab('profile');
  }, [activeTab, whatsappAvailable]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    setIsSaving(true);
    setProfileSaved(false);
    try {
      await updateProfile({
        display_name: displayName,
        first_name: firstName,
        last_name: lastName,
      });
      await refresh();
      setProfileSaved(true);
      showToast('Profile information updated successfully.');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to update profile';
      showToast(msg, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSignOut = async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);
    try {
      await logout(); // redirects to /login on success
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Sign out failed. Please try again.', 'error');
      setIsSigningOut(false);
    }
  };

  const handleRequestDeletion = async () => {
    if (isDeleting || deletionRequested) return;
    const confirmed = window.confirm(
      'Request deletion of your PinGuru account and data?\n\n'
      + 'This sends a deletion request to our team. Your automations will stop '
      + 'once the request is processed. This cannot be undone.',
    );
    if (!confirmed) return;
    setIsDeleting(true);
    try {
      await requestDataDeletion();
      setDeletionRequested(true);
      showToast('Data deletion requested. We will process it and email you.');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Could not request data deletion.', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const avatarUrl = user?.avatar_url || storage.get('pinguru_user_avatar') || null;
  const initials = (displayName.slice(0, 2) || 'PG').toUpperCase();
  const activePlan = String(planStatus?.current_plan || user?.plan || '').toLowerCase();
  const planSummary = activePlan === 'pro'
    ? { flows: 'Unlimited flows', contacts: 'Unlimited contacts' }
    : activePlan === 'starter'
      ? { flows: '15 automation flows', contacts: 'Unlimited contacts' }
      : activePlan === 'free'
        ? { flows: '5 automation flows', contacts: '500 contacts' }
        : null;

  const tabs: Array<{ id: SettingsTab; label: string; icon: typeof User }> = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'security', label: 'Security', icon: Lock },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    ...(whatsappAvailable
      ? [{ id: 'whatsapp' as SettingsTab, label: 'WhatsApp', icon: MessageCircle }]
      : []),
    { id: 'compliance', label: 'Compliance', icon: ShieldCheck },
    { id: 'billing', label: 'Plan & billing', icon: CreditCard },
    { id: 'danger', label: 'Danger zone', icon: TriangleAlert },
  ];

  const onTabKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const next = (index + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
    setActiveTab(tabs[next].id);
    tabRefs.current[next]?.focus();
  };

  return (
    <div className="settings-page">
      <div className="settings-header">
        <h1 className="page-title settings-title">
          <span className="settings-title-icon"><Settings size={20} aria-hidden="true" /></span>
          Settings
        </h1>
        <p className="page-subtitle">
          Your profile, security, plan and account controls — grouped so you can find things fast.
        </p>
      </div>

      <div className="settings-layout">
        {/* Section nav */}
        <div role="tablist" aria-label="Settings sections" className="glass settings-tablist">
          {tabs.map((tab, index) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => { tabRefs.current[index] = el; }}
                type="button"
                role="tab"
                id={`settings-tab-${tab.id}`}
                aria-selected={isActive}
                aria-controls={`settings-panel-${tab.id}`}
                tabIndex={isActive ? 0 : -1}
                onClick={() => setActiveTab(tab.id)}
                onKeyDown={(e) => onTabKeyDown(e, index)}
                className={`settings-tab ${isActive ? 'is-active' : ''} ${tab.id === 'danger' ? 'is-danger' : ''}`}
              >
                <Icon size={16} aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="settings-panels">
          {/* ── Profile ── */}
          {activeTab === 'profile' && (
            <form
              onSubmit={handleSaveProfile}
              role="tabpanel"
              id="settings-panel-profile"
              aria-labelledby="settings-tab-profile"
              className="glass settings-card"
            >
              <div className="settings-card-head">
                <h2>Profile</h2>
                <p>How you appear across PinGuru.</p>
              </div>

              <div className="settings-avatar-row">
                <div className="settings-avatar">
                  {avatarUrl ? (
                    <img src={avatarUrl} alt={displayName || 'Your profile photo'} />
                  ) : (
                    <span aria-hidden="true">{initials}</span>
                  )}
                </div>
                <div className="settings-avatar-copy">
                  <p className="settings-avatar-title">Profile photo</p>
                  <p className="help-text">Saved on this device only for now — it is not synced to your account yet.</p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/settings/profile')}
                  className="ghost-btn settings-small-btn"
                >
                  Change photo
                </button>
              </div>

              <div className="settings-fields">
                <div>
                  <label htmlFor="settings-display-name" className="label-text">Display name</label>
                  <input
                    type="text"
                    id="settings-display-name"
                    autoComplete="name"
                    value={displayName}
                    onChange={(e) => { setDisplayName(e.target.value); setProfileSaved(false); }}
                    placeholder="e.g. Alex Rivera"
                    className="input-glass settings-input"
                  />
                </div>
                <div className="settings-field-grid">
                  <div>
                    <label htmlFor="settings-first-name" className="label-text">First name</label>
                    <input
                      type="text"
                      id="settings-first-name"
                      autoComplete="given-name"
                      value={firstName}
                      onChange={(e) => { setFirstName(e.target.value); setProfileSaved(false); }}
                      className="input-glass settings-input"
                    />
                  </div>
                  <div>
                    <label htmlFor="settings-last-name" className="label-text">Last name</label>
                    <input
                      type="text"
                      id="settings-last-name"
                      autoComplete="family-name"
                      value={lastName}
                      onChange={(e) => { setLastName(e.target.value); setProfileSaved(false); }}
                      className="input-glass settings-input"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="settings-email" className="label-text">Email address</label>
                  <input
                    type="email"
                    disabled
                    id="settings-email"
                    autoComplete="email"
                    value={email}
                    className="input-glass settings-input is-disabled"
                    aria-describedby="settings-email-help"
                  />
                  <p className="help-text" id="settings-email-help">
                    This is your sign-in email. Contact support to change it.
                  </p>
                </div>
              </div>

              <div className="settings-card-actions">
                {profileSaved && !isSaving && (
                  <span className="settings-saved-note" role="status">
                    <Check size={14} aria-hidden="true" /> Saved
                  </span>
                )}
                <button type="submit" disabled={isSaving} className="neon-btn settings-save-btn">
                  {isSaving
                    ? <RefreshCw size={15} className="animate-spin" aria-hidden="true" />
                    : <Check size={15} aria-hidden="true" />}
                  {isSaving ? 'Saving…' : 'Save profile'}
                </button>
              </div>
            </form>
          )}

          {/* ── Security ── */}
          {activeTab === 'security' && (
            <section
              role="tabpanel"
              id="settings-panel-security"
              aria-labelledby="settings-tab-security"
              className="glass settings-card"
            >
              <div className="settings-card-head">
                <h2>Security</h2>
                <p>Your sign-in and connected accounts.</p>
              </div>
              <ul className="settings-rows">
                <li className="settings-row">
                  <div>
                    <p className="settings-row-title">Email</p>
                    <p className="settings-row-desc">{email || '—'}</p>
                  </div>
                  {user?.email_verified ? (
                    <span className="chip settings-chip-ok">
                      <BadgeCheck size={13} aria-hidden="true" /> Verified
                    </span>
                  ) : (
                    <span className="chip settings-chip-warn">Not verified</span>
                  )}
                </li>
                <li className="settings-row">
                  <div>
                    <p className="settings-row-title">Password</p>
                    <p className="settings-row-desc">
                      We’ll email you a secure reset link — no need to remember the old one.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="ghost-btn settings-small-btn"
                    onClick={() => navigate('/forgot-password')}
                  >
                    Reset password
                  </button>
                </li>
                <li className="settings-row">
                  <div>
                    <p className="settings-row-title">
                      <Instagram size={15} aria-hidden="true" /> Instagram connection
                    </p>
                    <p className="settings-row-desc">
                      {user?.instagram_connected
                        ? `Connected${user.instagram_username ? ` as @${user.instagram_username}` : ''} through Meta. PinGuru never sees your Instagram password.`
                        : 'Not connected. Connect through Meta to start automating — PinGuru never sees your Instagram password.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="ghost-btn settings-small-btn"
                    onClick={() => navigate('/connect')}
                  >
                    {user?.instagram_connected ? 'Manage' : 'Connect'}
                  </button>
                </li>
              </ul>
            </section>
          )}

          {/* ── Notifications (honest: no preferences backend yet) ── */}
          {activeTab === 'notifications' && (
            <section
              role="tabpanel"
              id="settings-panel-notifications"
              aria-labelledby="settings-tab-notifications"
              className="glass settings-card"
            >
              <div className="settings-card-head">
                <h2>Notifications</h2>
                <p>What PinGuru emails you about.</p>
              </div>
              <div className="settings-notice" role="status">
                Notification preferences aren’t available yet — there are no toggles to
                save here, so we don’t pretend otherwise. They’re on the roadmap.
              </div>
              <ul className="settings-bullets">
                <li>Account emails still arrive when needed: email verification, password resets and billing receipts.</li>
                <li>PinGuru does not send marketing email blasts to your contacts — automations only reply to people who message or comment first.</li>
              </ul>
            </section>
          )}

          {/* ── WhatsApp (flag-gated) ── */}
          {activeTab === 'whatsapp' && whatsappAvailable && (
            <section
              role="tabpanel"
              id="settings-panel-whatsapp"
              aria-labelledby="settings-tab-whatsapp"
              className="glass settings-card"
            >
              <WhatsAppSettingsCard onUnavailable={() => setWhatsappAvailable(false)} />
            </section>
          )}

          {/* ── Compliance (honest explainer, preserved) ── */}
          {activeTab === 'compliance' && (
            <section
              role="tabpanel"
              id="settings-panel-compliance"
              aria-labelledby="settings-tab-compliance"
              className="glass settings-card"
            >
              <div className="settings-card-head">
                <h2>Compliance &amp; safety</h2>
                <p>How PinGuru keeps your account within Meta’s messaging rules.</p>
              </div>
              <div className="settings-notice" role="status">
                Custom blocklists and safety-buffer controls are not available yet — nothing
                you set here would be saved, so we don’t pretend otherwise. They’re on the roadmap.
              </div>
              <ul className="settings-bullets">
                <li>Automations only reply to user-initiated triggers (DMs, comments, story replies) inside Meta’s 24-hour messaging window.</li>
                <li>Outbound volume is rate-limited server-side to stay within Instagram hourly limits.</li>
                <li>You can pause any rule instantly from the Automations page if a campaign needs to stop.</li>
              </ul>
              <div className="settings-card-actions">
                <button
                  type="button"
                  onClick={() => navigate('/rules')}
                  className="neon-btn settings-save-btn"
                >
                  Review my automations
                </button>
              </div>
            </section>
          )}

          {/* ── Plan & billing ── */}
          {activeTab === 'billing' && (
            <section
              role="tabpanel"
              id="settings-panel-billing"
              aria-labelledby="settings-tab-billing"
              className="glass settings-card"
            >
              <div className="settings-card-head settings-card-head-row">
                <div>
                  <h2>Plan &amp; billing</h2>
                  <p>Your current plan at a glance.</p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/billing')}
                  className="neon-btn settings-small-btn is-primary"
                >
                  Manage in Billing
                </button>
              </div>
              {planError && (
                <div className="settings-error" role="alert">
                  Couldn’t load live plan status ({planError}). Showing account details only.
                </div>
              )}
              <ul className="settings-rows">
                <li className="settings-row">
                  <span className="settings-row-label">Current plan</span>
                  <span className="settings-row-value">
                    {planSummary ? `${activePlan} plan` : 'Unavailable'}
                  </span>
                </li>
                <li className="settings-row">
                  <span className="settings-row-label">DMs</span>
                  <span className="settings-row-value">Unlimited on every plan</span>
                </li>
                <li className="settings-row">
                  <span className="settings-row-label">Automation flows</span>
                  <span className="settings-row-value">{planSummary?.flows ?? '—'}</span>
                </li>
                <li className="settings-row">
                  <span className="settings-row-label">Contacts</span>
                  <span className="settings-row-value">{planSummary?.contacts ?? '—'}</span>
                </li>
                <li className="settings-row">
                  <span className="settings-row-label">Billing cycle</span>
                  <span className="settings-row-value">
                    {planStatus ? (planStatus.current_billing_cycle || 'Monthly') : '—'}
                  </span>
                </li>
              </ul>
            </section>
          )}

          {/* ── Danger zone ── */}
          {activeTab === 'danger' && (
            <section
              role="tabpanel"
              id="settings-panel-danger"
              aria-labelledby="settings-tab-danger"
              className="glass settings-card settings-danger-card"
            >
              <div className="settings-card-head">
                <h2>Danger zone</h2>
                <p>Actions that are hard or impossible to undo.</p>
              </div>
              <ul className="settings-rows">
                <li className="settings-row">
                  <div>
                    <p className="settings-row-title">Disconnect Instagram</p>
                    <p className="settings-row-desc">
                      Pauses every automation until you reconnect. Your flows and contacts stay saved.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="ghost-btn settings-small-btn"
                    onClick={() => navigate('/connect')}
                  >
                    Go to Connect
                  </button>
                </li>
                <li className="settings-row">
                  <div>
                    <p className="settings-row-title">Sign out</p>
                    <p className="settings-row-desc">Sign out of PinGuru on this device.</p>
                  </div>
                  <button
                    type="button"
                    className="ghost-btn settings-small-btn"
                    onClick={handleSignOut}
                    disabled={isSigningOut}
                  >
                    {isSigningOut
                      ? <RefreshCw size={14} className="animate-spin" aria-hidden="true" />
                      : <LogOut size={14} aria-hidden="true" />}
                    {isSigningOut ? 'Signing out…' : 'Sign out'}
                  </button>
                </li>
                <li className="settings-row">
                  <div>
                    <p className="settings-row-title">Delete account &amp; data</p>
                    <p className="settings-row-desc">
                      {deletionRequested
                        ? 'Deletion requested. We’ll process it and email you when it’s done.'
                        : 'Request permanent deletion of your account, flows and contacts. Read how deletion works on our data deletion page first.'}
                    </p>
                  </div>
                  <div className="settings-danger-actions">
                    <button
                      type="button"
                      className="ghost-btn settings-small-btn"
                      onClick={() => navigate('/data-deletion')}
                    >
                      How it works
                    </button>
                    <button
                      type="button"
                      className="ghost-btn settings-small-btn is-danger"
                      onClick={handleRequestDeletion}
                      disabled={isDeleting || deletionRequested}
                    >
                      {isDeleting
                        ? <RefreshCw size={14} className="animate-spin" aria-hidden="true" />
                        : <Trash2 size={14} aria-hidden="true" />}
                      {deletionRequested ? 'Requested' : isDeleting ? 'Requesting…' : 'Request deletion'}
                    </button>
                  </div>
                </li>
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
