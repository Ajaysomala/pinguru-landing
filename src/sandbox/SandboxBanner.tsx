import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FlaskConical } from 'lucide-react';
import { fetchSandboxStatus, environmentLabel, SANDBOX_API_BASE, type SandboxStatus } from './api';
import { BUILD_ENVIRONMENT } from '../lib/environment';
import './sandbox.css';

/**
 * Environment banner for development/staging builds.
 *
 * Rendered in normal document flow (sticky, not fixed) above every
 * route, so it can never cover the sidebar, header, mobile drawer or
 * bottom bar. It publishes its height as --pg-env-banner-height so
 * the app shell sizes to the remaining viewport instead of
 * overflowing under it. Only mounts in non-production builds, and
 * only shows when the backend confirms sandbox mode is active
 * (GET /sandbox/status; production backends return 404).
 */
const SandboxBanner: React.FC = () => {
  const [status, setStatus] = useState<SandboxStatus | null>(null);
  const bannerRef = useRef<HTMLDivElement | null>(null);
  const location = useLocation();

  useEffect(() => {
    let alive = true;
    void fetchSandboxStatus().then((result) => {
      if (alive) setStatus(result);
    });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    const el = bannerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const publish = () => {
      document.documentElement.style.setProperty(
        '--pg-env-banner-height',
        `${el.offsetHeight}px`,
      );
    };
    publish();
    const observer = new ResizeObserver(publish);
    observer.observe(el);
    return () => {
      observer.disconnect();
      document.documentElement.style.removeProperty('--pg-env-banner-height');
    };
  }, [status]);

  if (!status) return null;
  const environment = environmentLabel(status.environment || BUILD_ENVIRONMENT);
  const onAuthPage = ['/login', '/register', '/auth'].includes(location.pathname);
  const onToolsPage = location.pathname === '/sandbox-tools';

  return (
    <div
      ref={bannerRef}
      className="pg-sandbox-banner"
      role="status"
      aria-label={`${environment} test environment. No real payments or DMs.`}
    >
      <span className="pg-sandbox-banner-env">
        <FlaskConical size={15} aria-hidden="true" />
        {environment}
      </span>
      <span className="pg-sandbox-banner-text">
        No real payments, no real DMs.
      </span>
      <span className="pg-sandbox-banner-api">API: {SANDBOX_API_BASE}</span>
      {!onAuthPage && !onToolsPage && (
        <Link to="/sandbox-tools">Open sandbox tools</Link>
      )}
    </div>
  );
};

export default SandboxBanner;
