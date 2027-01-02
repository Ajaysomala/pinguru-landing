// Sandbox/testing API client.
//
// This whole module tree is only ever loaded in non-production builds
// (see lib/environment.ts + vite.config.ts `define`): production bundles
// dead-code-eliminate it, so test accounts and the test card below can
// never ship to real users. The backend independently 404s every
// /sandbox/* endpoint outside sandbox mode (Pinguru PR #11).

import { apiRequest, API_BASE_URL } from '../lib/api';

export const TEST_EMAIL_DOMAIN = 'test1234.com';
export const TEST_OTP = '1234';
export const TEST_CARD = {
  number: '7878 7878 7878 7878',
  expiry: '12/34',
  cvv: '123',
  name: 'Sandbox Tester',
} as const;

export interface SandboxStatus {
  sandbox: boolean;
  environment: string;
  test_email_domain?: string;
  test_accounts?: Array<{ email: string; plan: string }>;
  payment_provider?: string;
  test_card_last4?: string;
}

let statusPromise: Promise<SandboxStatus | null> | null = null;

/** Probe the backend once; resolves null when sandbox is inactive (404). */
export function fetchSandboxStatus(): Promise<SandboxStatus | null> {
  if (!statusPromise) {
    statusPromise = apiRequest('/sandbox/status', { skipUnauthorizedEvent: true })
      .then((data) => (data.sandbox === true ? (data as unknown as SandboxStatus) : null))
      .catch(() => null);
  }
  return statusPromise;
}

export function sandboxTestLogin(email: string, otp: string) {
  return apiRequest('/sandbox/test-login', {
    method: 'POST',
    body: JSON.stringify({ email, otp }),
    skipUnauthorizedEvent: true,
  });
}

export function sandboxSeed() {
  return apiRequest('/sandbox/seed', { method: 'POST' });
}

export function sandboxReset() {
  return apiRequest('/sandbox/reset', { method: 'POST' });
}

export function sandboxPay(payload: {
  subscription_id?: string;
  card_number: string;
  expiry: string;
  cvv: string;
  cardholder_name?: string;
}) {
  return apiRequest('/sandbox/pay', { method: 'POST', body: JSON.stringify(payload) });
}

export type SandboxBillingEvent =
  | 'subscription.activated'
  | 'subscription.charged'
  | 'subscription.halted'
  | 'subscription.paused'
  | 'subscription.resumed'
  | 'subscription.cancelled'
  | 'subscription.completed'
  | 'subscription.expired';

export function sandboxSimulateBilling(eventType: SandboxBillingEvent, plan?: string) {
  return apiRequest('/sandbox/billing/simulate-webhook', {
    method: 'POST',
    body: JSON.stringify({ event_type: eventType, ...(plan ? { plan } : {}) }),
  });
}

export type SandboxInstagramEvent = 'comment' | 'dm' | 'story_reply';

export function sandboxSimulateInstagram(eventType: SandboxInstagramEvent, text: string) {
  return apiRequest('/sandbox/instagram/simulate', {
    method: 'POST',
    body: JSON.stringify({ event_type: eventType, text }),
  });
}

/** API base this build points at — shown to testers, never a secret. */
export const SANDBOX_API_BASE = API_BASE_URL;

/** Sentence-case environment name for headings, e.g. "Staging". */
export function environmentLabel(environment: string | undefined): string {
  const value = (environment || 'sandbox').trim().toLowerCase();
  if (value === 'development' || value === 'dev') return 'Development';
  if (value === 'staging') return 'Staging';
  if (value === 'test') return 'Test';
  return value.charAt(0).toUpperCase() + value.slice(1);
}
