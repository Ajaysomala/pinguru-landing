import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FlaskConical } from 'lucide-react';
import { fetchSandboxStatus, type SandboxStatus } from './api';
import { BUILD_ENVIRONMENT } from '../lib/environment';
import './sandbox.css';

/**
 * Persistent environment banner. Rendered in normal document flow (sticky,
 * not fixed) so it never covers navigation or content — testers always
 * know they are not on production. Only mounts in non-production builds,
 * and only shows when the backend confirms sandbox mode is active.
 */
const SandboxBanner: React.FC = () => {
  const [status, setStatus] = useState<SandboxStatus | null>(null);

  useEffect(() => {
    let alive = true;
    void fetchSandboxStatus().then((result) => {
      if (alive) setStatus(result);
    });
    return () => { alive = false; };
  }, []);

  if (!status) return null;
  const environment = (status.environment || BUILD_ENVIRONMENT || 'sandbox').toUpperCase();

  return (
    <div className="pg-sandbox-banner" role="status" aria-label={`${environment} sandbox environment`}>
      <span className="pg-sandbox-env">
        <FlaskConical size={13} aria-hidden="true" style={{ verticalAlign: '-2px', marginRight: 5 }} />
        {environment}
      </span>
      <span>Sandbox mode — test accounts only, no real payments, no real DMs.</span>
      <Link to="/sandbox-tools">Open sandbox tools</Link>
    </div>
  );
};

export default SandboxBanner;
