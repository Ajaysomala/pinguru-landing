import React, { useState, useEffect, useCallback } from 'react';
import {
  Instagram,
  CheckCircle2,
  RefreshCw,
  ShieldCheck,
  Unlink,
  AlertCircle,
  ArrowRight,
  MessageSquare,
  AtSign,
  UserRound,
  Webhook,
} from 'lucide-react';
import { getInstagramStatus, getInstagramAuthUrl, disconnectInstagram, refreshInstagramToken } from '../lib/api';
import { useToast } from '../context/ToastContext';
import '../styles/connect.css';

const PERMISSIONS = [
  {
    scope: 'instagram_manage_messages',
    title: 'Send & receive DMs',
    description: 'So PinGuru can reply to DMs and comments for you, automatically.',
    icon: <MessageSquare size={17} aria-hidden="true" />,
  },
  {
    scope: 'pages_read_engagement',
    title: 'Read comments & story replies',
    description: 'So a comment like “LINK” or a story reply can start your automation.',
    icon: <AtSign size={17} aria-hidden="true" />,
  },
  {
    scope: 'pages_manage_metadata',
    title: 'Get notified instantly',
    description: 'Meta pings PinGuru the moment something happens, so replies go out in seconds.',
    icon: <Webhook size={17} aria-hidden="true" />,
  },
  {
    scope: 'instagram_basic',
    title: 'See your profile basics',
    description: 'Your username and profile photo, so you can confirm the right account is connected.',
    icon: <UserRound size={17} aria-hidden="true" />,
  },
];

export const ConnectPage: React.FC = () => {
  const { showToast } = useToast();

  const [status, setStatus] = useState<{
    connected: boolean;
    username?: string;
    user_id?: string;
    profile_picture?: string;
    token_expires_at?: string;
  } | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isActionLoading, setIsActionLoading] = useState(false);

  const fetchStatus = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getInstagramStatus();
      if (!data) throw new Error('Session expired. Please sign in again.');
      setStatus(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to retrieve Instagram status');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  const handleConnect = async () => {
    setIsActionLoading(true);
    try {
      const url = await getInstagramAuthUrl();
      if (url) {
        window.location.href = url;
        return;
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to initiate Meta OAuth';
      showToast(msg, 'error');
      setIsActionLoading(false);
    }
  };

  const handleDisconnect = async () => {
    if (!window.confirm('Are you sure you want to disconnect this Instagram account? Active automations will be paused.')) {
      return;
    }
    setIsActionLoading(true);
    try {
      await disconnectInstagram();
      showToast('Instagram account disconnected.');
      await fetchStatus();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to disconnect account';
      showToast(msg, 'error');
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleRefreshToken = async () => {
    setIsActionLoading(true);
    try {
      const res = await refreshInstagramToken();
      showToast(res.message || 'Meta OAuth access token refreshed successfully.');
      await fetchStatus();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to refresh token';
      showToast(msg, 'error');
    } finally {
      setIsActionLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="connect-page" role="status" aria-label="Loading Instagram status">
        <div className="skeleton connect-skeleton-hero" />
        <div className="skeleton connect-skeleton-card" />
      </div>
    );
  }

  if (error && !status) {
    return (
      <div className="connect-page">
        <div className="glass connect-error-card" role="alert">
          <AlertCircle size={36} aria-hidden="true" />
          <h2>Couldn&apos;t check your Instagram connection</h2>
          <p>{error}</p>
          <button type="button" onClick={fetchStatus} className="neon-btn connect-retry-btn">
            Try again
          </button>
        </div>
      </div>
    );
  }

  const connected = Boolean(status?.connected);
  const tokenExpiry = (() => {
    if (!status?.token_expires_at) return null;
    const date = new Date(status.token_expires_at);
    return Number.isNaN(date.getTime())
      ? status.token_expires_at
      : date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  })();

  const steps = [
    {
      title: 'Use a Creator or Business account',
      desc: 'In the Instagram app: Settings → Account type. Personal accounts can’t use automation — switching is free and takes a minute.',
      done: connected,
    },
    {
      title: 'Approve on Meta',
      desc: 'Tap connect below. Meta (Instagram’s parent company) asks you to approve — PinGuru never sees your password.',
      done: connected,
    },
    {
      title: 'Your automations go live',
      desc: 'Come back here, create a flow, and PinGuru starts replying to comments and DMs for you.',
      done: connected,
    },
  ];

  return (
    <div className="connect-page">
      <div className="connect-header">
        <div>
          <h1 className="page-title connect-title">
            <span className="connect-title-icon"><Instagram size={20} aria-hidden="true" /></span>
            Connect Instagram
          </h1>
          <p className="page-subtitle">
            One secure connection through Meta, and PinGuru can reply to your
            comments and DMs automatically.
          </p>
        </div>
        <span className={`chip connect-status-chip ${connected ? 'is-connected' : ''}`}>
          {connected ? '● Connected' : 'Not connected'}
        </span>
      </div>

      {error && (
        <div className="connect-inline-error" role="alert">
          <AlertCircle size={16} aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Account card */}
      <section className="glass connect-account-card" aria-label="Instagram account status">
        <div className="connect-account-main">
          <div className="connect-avatar-ring">
            <div className="connect-avatar">
              {status?.profile_picture ? (
                <img
                  src={status.profile_picture}
                  alt={status.username ? `@${status.username} profile picture` : 'Instagram profile picture'}
                />
              ) : status?.username ? status.username.slice(0, 2).toUpperCase() : 'IG'}
            </div>
          </div>
          <div className="connect-account-copy">
            <h2 className="connect-username">
              {connected
                ? (status?.username ? `@${status.username}` : 'Instagram account connected')
                : 'No account connected yet'}
            </h2>
            <p className="connect-account-meta">
              {connected
                ? `Account ID: ${status?.user_id || 'not reported by Meta'}`
                : 'Connect below to start automating comments and DMs.'}
            </p>
            {connected && (
              <p className="connect-account-meta">
                Connection valid until: {tokenExpiry || 'not reported by Meta'}
              </p>
            )}
          </div>
        </div>

        <div className="connect-actions">
          {connected ? (
            <>
              <button
                type="button"
                onClick={handleRefreshToken}
                disabled={isActionLoading}
                className="ghost-btn connect-action-btn"
              >
                <RefreshCw size={15} className={isActionLoading ? 'animate-spin' : ''} aria-hidden="true" />
                <span>Refresh connection</span>
              </button>
              <button
                type="button"
                onClick={handleConnect}
                disabled={isActionLoading}
                className="ghost-btn connect-action-btn"
              >
                <Instagram size={15} aria-hidden="true" />
                <span>{isActionLoading ? 'Opening Meta…' : 'Reconnect'}</span>
              </button>
              <button
                type="button"
                onClick={handleDisconnect}
                disabled={isActionLoading}
                className="ghost-btn connect-action-btn is-danger"
              >
                <Unlink size={15} aria-hidden="true" />
                <span>Disconnect</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handleConnect}
              disabled={isActionLoading}
              className="neon-btn connect-cta-btn"
            >
              <Instagram size={16} aria-hidden="true" />
              <span>{isActionLoading ? 'Opening Meta…' : 'Connect Instagram account'}</span>
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          )}
        </div>
        {connected && (
          <p className="help-text connect-disconnect-note">
            Disconnecting pauses every automation until you reconnect. Your flows and contacts stay saved.
          </p>
        )}
      </section>

      {/* How it works */}
      <section className="glass connect-steps-card" aria-label="How connecting works">
        <h2 className="connect-section-title">How it works</h2>
        <ol className="connect-steps">
          {steps.map((step, index) => (
            <li key={step.title} className={`connect-step ${step.done ? 'is-done' : ''}`}>
              <span className="connect-step-number" aria-hidden="true">
                {step.done ? <CheckCircle2 size={17} /> : index + 1}
              </span>
              <div>
                <p className="connect-step-title">
                  {step.title}
                  {step.done && <span className="connect-step-done-label">Done</span>}
                </p>
                <p className="connect-step-desc">{step.desc}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Permissions, in plain words */}
      <section className="glass connect-permissions-card" aria-label="Permissions PinGuru asks Meta for">
        <div className="connect-permissions-head">
          <h2 className="connect-section-title">What you approve on Meta</h2>
          <span className="chip">{connected ? 'Approved' : 'Asked during connect'}</span>
        </div>
        <p className="connect-permissions-intro">
          {connected
            ? 'These are the permissions your account has granted. You can remove them anytime from Instagram settings.'
            : 'Meta will show you these four permissions before anything is connected. Nothing is granted until you tap approve.'}
        </p>
        <div className="connect-permissions-grid">
          {PERMISSIONS.map((permission) => (
            <div key={permission.scope} className="connect-permission">
              <div className="connect-permission-head">
                <span className="connect-permission-icon">{permission.icon}</span>
                <p className="connect-permission-title">{permission.title}</p>
                {connected && <CheckCircle2 size={16} className="connect-permission-check" aria-label="Approved" />}
              </div>
              <p className="connect-permission-desc">{permission.description}</p>
              <p className="connect-permission-scope">{permission.scope}</p>
            </div>
          ))}
        </div>
        <p className="connect-security-note">
          <ShieldCheck size={15} aria-hidden="true" />
          <span>
            Official Meta connection — no password sharing, no unofficial tools.
            Automations only reply inside Meta’s 24-hour messaging window.
          </span>
        </p>
      </section>
    </div>
  );
};

export default ConnectPage;
