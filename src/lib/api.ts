import type { User, DashboardStats, Rule, RuleCreatePayload, AnalyticsData, PlanStatus, InstagramMediaResponse, RuleButton } from './types';

// VITE_API_BASE_URL is the current name; VITE_API_URL is still read for older .env files.
const API = (
  import.meta.env.VITE_API_BASE_URL
  || import.meta.env.VITE_API_URL
  || (import.meta.env.PROD ? 'https://api.pinguru.me' : '/api')
).replace(/\/$/, '');

/** API base this build talks to (shown in non-production testing UI). */
export const API_BASE_URL = API;

type BackendRule = {
  _id?: string;
  id?: string;
  name: string;
  trigger_type: string;
  keywords?: string[];
  reply_message?: string;
  response_template?: string;
  is_active: boolean;
  created_at?: string;
  sent_count?: number;
  comment_target_type?: 'specific' | 'any';
  comment_media_filter?: 'post' | 'reel' | 'all';
  comment_media_id?: string;
  comment_media_permalink?: string;
  comment_media_caption?: string;
  comment_media_type?: string;
  dm_attachment_url?: string;
  dm_attachment_type?: string;
  any_comment_keyword?: boolean;
  public_comment_reply_enabled?: boolean;
  public_comment_reply_template?: string;
  public_comment_reply_templates?: string[];
  dm_buttons?: RuleButton[];
  capture_email_enabled?: boolean;
  email_capture_prompt?: string;
  email_capture_success_message?: string;
  reply_delay_seconds?: number;
  ask_follow_before_dm?: boolean;
  match_mode?: string;
  analytics?: {
    triggers: number;
    dms_sent: number;
    follows_unlocked: number;
    emails_captured: number;
    conversion_rate: number;
  };
};

function mapBackendTriggerToUi(trigger: string): Rule['trigger_type'] {
  if (trigger === 'story_reply' || trigger === 'story_mention') return 'story_mention';
  if (trigger === 'post_comment' || trigger === 'reel_comment' || trigger === 'comment') return 'comment';
  if (trigger === 'new_dm') return 'new_dm';
  return 'keyword';
}

function mapUiTriggerToBackend(trigger: RuleCreatePayload['trigger_type']): string {
  if (trigger === 'story_mention') return 'story_reply';
  if (trigger === 'comment') return 'post_comment';
  return trigger;
}

function mapRule(input: BackendRule): Rule {
  // Backend payloads are not trusted: a null/malformed rule must not crash
  // list rendering or search (audit A9).
  const rule = (input && typeof input === 'object' ? input : {}) as BackendRule;
  const commentTemplates = Array.isArray(rule.public_comment_reply_templates) && rule.public_comment_reply_templates.length > 0
    ? rule.public_comment_reply_templates.filter((t): t is string => typeof t === 'string')
    : (typeof rule.public_comment_reply_template === 'string' && rule.public_comment_reply_template ? [rule.public_comment_reply_template] : []);

  return {
    id: String(rule.id ?? rule._id ?? ''),
    name: typeof rule.name === 'string' && rule.name ? rule.name : 'Untitled rule',
    trigger_type: mapBackendTriggerToUi(typeof rule.trigger_type === 'string' ? rule.trigger_type : ''),
    keywords: Array.isArray(rule.keywords) ? rule.keywords.filter((k): k is string => typeof k === 'string') : [],
    response_template: typeof rule.response_template === 'string' ? rule.response_template : typeof rule.reply_message === 'string' ? rule.reply_message : '',
    comment_target_type: rule.comment_target_type,
    comment_media_filter: rule.comment_media_filter,
    comment_media_id: rule.comment_media_id,
    comment_media_permalink: rule.comment_media_permalink,
    comment_media_caption: rule.comment_media_caption,
    comment_media_type: rule.comment_media_type,
    dm_attachment_url: rule.dm_attachment_url,
    dm_attachment_type: rule.dm_attachment_type,
    any_comment_keyword: rule.any_comment_keyword,
    public_comment_reply_enabled: rule.public_comment_reply_enabled,
    public_comment_reply_template: rule.public_comment_reply_template ?? commentTemplates[0],
    public_comment_reply_templates: commentTemplates,
    dm_buttons: Array.isArray(rule.dm_buttons) ? rule.dm_buttons : [],
    capture_email_enabled: Boolean(rule.capture_email_enabled),
    email_capture_prompt: rule.email_capture_prompt,
    email_capture_success_message: rule.email_capture_success_message,
    reply_delay_seconds: typeof rule.reply_delay_seconds === 'number' ? rule.reply_delay_seconds : 0,
    ask_follow_before_dm: rule.ask_follow_before_dm,
    // Preserve the backend match mode so editing a Hinglish/multilingual
    // rule does not silently present (or save) it as standard matching.
    match_mode: rule.match_mode === 'hinglish' || rule.match_mode === 'multilingual'
      ? rule.match_mode
      : rule.match_mode
        ? 'standard'
        : undefined,
    is_active: Boolean(rule.is_active),
    created_at: rule.created_at ?? new Date().toISOString(),
    dm_count: rule.sent_count,
    analytics: rule.analytics,
  };
}

function asErrorMessage(input: unknown, fallback: string): string {
  if (!input) return fallback;
  if (typeof input === 'string') return input;
  if (Array.isArray(input)) {
    const parts = input.map((item) => {
      // FastAPI 422 entries look like { loc: [...], msg: '...', type: '...' }
      if (item && typeof item === 'object' && typeof (item as Record<string, unknown>).msg === 'string') {
        return (item as Record<string, unknown>).msg as string;
      }
      return asErrorMessage(item, '');
    }).filter(Boolean);
    return parts.length > 0 ? parts.join(', ') : fallback;
  }
  if (typeof input === 'object') {
    const obj = input as Record<string, unknown>;
    const nested = obj.detail ?? obj.message ?? obj.error;
    if (nested && nested !== input) return asErrorMessage(nested, fallback);
    return fallback;
  }
  return fallback;
}

function sanitizeErrorText(message: string, fallback: string): string {
  if (!message) return fallback;
  if (message.includes('<!DOCTYPE') || message.includes('<html') || message.includes('<body') || message.includes('via_upstream')) {
    return fallback;
  }
  if (message.includes('502') || message.includes('503') || message.includes('504')) {
    return fallback;
  }
  if (message.length > 500) return fallback;
  return message;
}

type ApiRequestError = Error & { status?: number };

function readCookie(name: string): string {
  if (typeof document === 'undefined') return '';
  const found = document.cookie
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));
  if (!found) return '';
  return decodeURIComponent(found.slice(name.length + 1));
}

function createApiRequestError(status: number, detail: unknown, fallback: string): ApiRequestError {
  const err = new Error(sanitizeErrorText(asErrorMessage(detail, fallback), fallback)) as ApiRequestError;
  err.status = status;
  return err;
}

// ── CSRF ──────────────────────────────────────────────────────────────────────
// Coordinated with backend salvage PR 4 (CSRF + trusted client IP): the
// backend returns `csrf_token` from login, verify-email, the Google
// callback, sandbox test-login and GET /auth/csrf. Once the backend's
// LEGACY_SHARED_COOKIES flag is off, the CSRF cookie is __Host-
// host-only on the API host and not readable from JS, so the token is
// kept in memory (never in storage) and sent as X-CSRF-Token. While
// the flag is still on (rollout), the readable shared pg_csrf cookie
// is the fallback. Deploy order: backend with the flag on -> this
// frontend -> flag off. See backend docs/CSRF_TRUSTED_IP_ROLLOUT.md.

let csrfToken = '';
let csrfRefresh: Promise<string> | null = null;

export function setCsrfToken(token: unknown): void {
  if (typeof token === 'string' && token) csrfToken = token;
}

function captureCsrfToken(data: unknown): void {
  if (data && typeof data === 'object') setCsrfToken((data as Record<string, unknown>).csrf_token);
}

function currentCsrfToken(): string {
  // User routes only: the admin CSRF cookie must never be sent here
  // (the backend checks the route-relevant cookie), so no admin
  // fallback. Legacy mode: pg_csrf is readable on the shared domain.
  return csrfToken || readCookie('pg_csrf');
}

/** Current in-memory/legacy-cookie CSRF token, '' when none is known. */
export function getCsrfToken(): string {
  return currentCsrfToken();
}

/** True only for the backend's double-submit rejection, not any 403. */
export async function isCsrfRejection(res: Response): Promise<boolean> {
  if (res.status !== 403) return false;
  try {
    const data = await res.clone().json().catch(() => null);
    return Boolean(
      data && typeof data === 'object'
      && (data as Record<string, unknown>).detail === 'Invalid CSRF token',
    );
  } catch {
    return false;
  }
}

/** Fetch a fresh CSRF token. Resolves to '' when unsupported (404) or offline. */
export function refreshCsrfToken(): Promise<string> {
  if (!csrfRefresh) {
    csrfRefresh = (async () => {
      try {
        const res = await fetch(`${API}/auth/csrf`, { credentials: 'include', signal: timeoutSignal() });
        if (!res.ok) {
          // Session gone (logout elsewhere, LEGACY_SHARED_COOKIES flip):
          // drop the stale token so callers do not keep sending it.
          // Transient failures keep it; the retry logic compares values.
          if (res.status === 401 || res.status === 403) csrfToken = '';
          return '';
        }
        captureCsrfToken(await res.json().catch(() => null));
        return csrfToken;
      } catch {
        return '';
      } finally {
        csrfRefresh = null;
      }
    })();
  }
  return csrfRefresh;
}

// ── Request timeout + central 401 handling ────────────────────────────────────
// Every request gets a hard timeout so a hung API can never leave the app on
// a permanent spinner (audit A1). A 401 from a protected endpoint dispatches
// one `pg:unauthorized` event; App listens, flips auth state, and the route
// guard redirects to /login preserving the return path (audit A5). Public
// auth endpoints (login/register/verify/...) and the /auth/me probe are
// excluded — their callers handle 401 themselves.

export const UNAUTHORIZED_EVENT = 'pg:unauthorized';
const REQUEST_TIMEOUT_MS = 10000;
const PUBLIC_AUTH_PATHS = ['/auth/login', '/auth/register', '/auth/verify-email', '/auth/resend-otp', '/auth/forgot-password', '/auth/csrf', '/auth/me', '/auth/logout'];
// Mirrors the backend's pre-auth + logout CSRF exemptions. The testing
// test-login path is added only in non-production builds (build-time
// literal), so no testing endpoint string ships in production bundles.
const CSRF_EXEMPT_PATHS = [
  '/auth/login', '/auth/register', '/auth/verify-email', '/auth/resend-otp',
  '/auth/forgot-password', '/auth/google/callback', '/auth/logout',
  ...(__PG_NON_PRODUCTION_BUILD__ ? ['/sandbox/test-login'] : []),
];
let unauthorizedDispatchedAt = 0;

function timeoutSignal(callerSignal?: AbortSignal | null): AbortSignal {
  const timeout = typeof AbortSignal !== 'undefined' && 'timeout' in AbortSignal
    ? AbortSignal.timeout(REQUEST_TIMEOUT_MS)
    : (() => { const c = new AbortController(); setTimeout(() => c.abort(new Error('Request timed out')), REQUEST_TIMEOUT_MS); return c.signal; })();
  if (callerSignal && typeof AbortSignal !== 'undefined' && 'any' in AbortSignal) {
    return AbortSignal.any([callerSignal, timeout]);
  }
  return callerSignal ?? timeout;
}

function notifyUnauthorized(path: string): void {
  if (PUBLIC_AUTH_PATHS.some((p) => path.startsWith(p))) return;
  const now = Date.now();
  if (now - unauthorizedDispatchedAt < 2000) return; // one redirect, not a storm
  unauthorizedDispatchedAt = now;
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT));
}

type AuthFetchOptions = RequestInit & {
  /** Public auth-style endpoints handle 401 themselves; don't flip global auth state. */
  skipUnauthorizedEvent?: boolean;
};

async function authFetch(path: string, options: AuthFetchOptions = {}): Promise<Response> {
  const method = (options.method || 'GET').toUpperCase();
  const isStateChanging = !['GET', 'HEAD', 'OPTIONS', 'TRACE'].includes(method);
  const headers: Record<string, string> = {
    ...((options.headers as Record<string, string>) || {}),
  };
  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const send = async (): Promise<Response> => {
    let res: Response;
    try {
      res = await fetch(`${API}${path}`, {
        credentials: 'include',
        ...options,
        headers,
        signal: timeoutSignal(options.signal),
      });
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      if (name === 'TimeoutError' || name === 'AbortError') {
        if (options.signal?.aborted) throw err; // caller aborted on purpose
        throw new Error('Request timed out. Please check your connection and try again.');
      }
      throw new Error('Could not reach PinGuru servers. Please check your connection and try again.');
    }
    if (res.status === 401 && !options.skipUnauthorizedEvent) notifyUnauthorized(path);
    return res;
  };

  if (!isStateChanging) return send();

  // Pre-auth + logout routes are CSRF-exempt on the backend; never
  // pre-fetch or retry for them (a 403 there is a real answer, e.g.
  // deactivated account, and /auth/csrf would 401 while signed out).
  const csrfExempt = CSRF_EXEMPT_PATHS.some((p) => path.startsWith(p));

  // Don't race a token refresh that is already in flight (e.g. app startup).
  if (csrfRefresh) await csrfRefresh;
  let sentToken = currentCsrfToken();
  if (!sentToken && !csrfExempt) {
    // Page reload with a host-only cookie (or startup refresh failed):
    // fetch the token before the first attempt instead of burning a
    // guaranteed 403 + retry on every first state-changing request.
    sentToken = (await refreshCsrfToken().catch(() => '')) || currentCsrfToken();
  }
  if (sentToken) headers['X-CSRF-Token'] = sentToken;

  const res = await send();
  if (csrfExempt || !(await isCsrfRejection(res))) return res;

  // Token was stale/missing: refresh once and retry once. Only a CSRF
  // 403 retries — plan-limit/origin/deactivated 403s are final, and
  // non-idempotent requests must not be replayed for them.
  await refreshCsrfToken();
  const retryToken = currentCsrfToken();
  if (!retryToken || retryToken === sentToken) return res;
  headers['X-CSRF-Token'] = retryToken;
  return send();
}

async function readJson(res: Response): Promise<Record<string, unknown> | null> {
  return res.json().catch(() => null);
}

function rateLimitAwareMessage(res: Response, data: unknown, fallback: string): string {
  if (res.status === 429 && !data) return 'Too many attempts. Please wait a few minutes and try again.';
  return asErrorMessage(data, fallback);
}

export async function submitRefundRequest(formData: FormData): Promise<{ message: string }> {
  const res = await authFetch('/billing/refund', {
    method: 'POST',
    body: formData,
  });
  const data = await readJson(res);
  if (!res.ok) throw new Error(asErrorMessage(data, 'Failed to submit refund request'));
  return { message: typeof data?.message === 'string' ? data.message : 'Refund request submitted' };
}

export async function loginUser(email: string, password: string) {
  const res = await authFetch('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
  const data = await readJson(res);
  if (!res.ok) throw createApiRequestError(res.status, rateLimitAwareMessage(res, data, 'Login failed'), 'Login failed');
  captureCsrfToken(data);
  return data;
}

export const login = loginUser;

export async function registerUser(
  email: string,
  firstName: string = '',
  lastName: string = '',
  businessCategory: string = '',
) {
  // The password is intentionally not sent here: the backend only saves
  // it when the email OTP is verified (see verifyEmailOtp), so a pending
  // account can never carry a password planted before verification.
  const res = await authFetch('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, first_name: firstName, last_name: lastName, business_category: businessCategory }),
  });
  const data = await readJson(res);
  if (!res.ok) throw createApiRequestError(res.status, data, 'Registration failed');
}

export const register = registerUser;

export async function verifyEmailOtp(email: string, otp: string, password: string) {
  // Customer endpoint only. The backend requires the password here and
  // saves it at verification; verifying without one is rejected.
  const res = await authFetch('/auth/verify-email', { method: 'POST', body: JSON.stringify({ email, otp, password }) });
  const data = await readJson(res);
  if (!res.ok) throw createApiRequestError(res.status, rateLimitAwareMessage(res, data, 'OTP verification failed'), 'OTP verification failed');
  captureCsrfToken(data);
}

export async function resendEmailOtp(email: string) {
  const res = await authFetch('/auth/resend-otp', { method: 'POST', body: JSON.stringify({ email }) });
  const data = await readJson(res);
  if (!res.ok) throw createApiRequestError(res.status, data, 'Failed to resend OTP');
}

export async function requestPasswordReset(email: string): Promise<{ message: string }> {
  const res = await authFetch('/auth/forgot-password/request', { method: 'POST', body: JSON.stringify({ email }) });
  const data = await readJson(res);
  if (!res.ok) throw createApiRequestError(res.status, data, 'Failed to request password reset');
  return { message: typeof data?.message === 'string' ? data.message : 'If an account exists, a reset code has been sent.' };
}

export async function resetPassword(email: string, resetToken: string, newPassword: string): Promise<{ message: string }> {
  const res = await authFetch('/auth/forgot-password/reset', {
    method: 'POST',
    body: JSON.stringify({ email, reset_token: resetToken, new_password: newPassword }),
  });
  const data = await readJson(res);
  if (!res.ok) throw createApiRequestError(res.status, data, 'Failed to reset password');
  return { message: typeof data?.message === 'string' ? data.message : 'Password reset successful.' };
}

export async function logout(): Promise<void> {
  let ok = false;
  try {
    const res = await authFetch('/auth/logout', { method: 'POST' });
    ok = res.ok || res.status === 401; // already signed out server-side
  } catch {
    ok = false;
  }
  if (!ok) {
    // Do not redirect to /login while the session cookie may still be valid:
    // PublicOnly would bounce straight back to the dashboard (audit A12).
    throw new Error('Sign out failed. Please check your connection and try again.');
  }
  csrfToken = '';
  window.location.href = '/login';
}

export async function requireAuth(): Promise<boolean> {
  try {
    const res = await authFetch('/auth/me');
    return res.ok;
  } catch {
    return false;
  }
}

export const getMe = async () => getProfile();

export async function getProfile(): Promise<User | null> {
  const res = await authFetch('/auth/me');
  // Return unauthenticated state for route guards to handle without full-page reload loops.
  if (res.status === 401) return null;
  const data = await readJson(res);
  if (!res.ok) throw createApiRequestError(res.status, data, 'Failed to get profile');
  if (!data || typeof data !== 'object') throw new Error('Unexpected response from server. Please try again.');
  const rawPlan = String(data.plan || 'free').toLowerCase();
  const normalizedPlan: 'free' | 'starter' | 'pro' =
    rawPlan.includes('pro') ? 'pro' :
    rawPlan.includes('starter') ? 'starter' : 'free';
  return {
    ...(data as unknown as User),
    plan: normalizedPlan,
  };
}

export async function updateOnboarding(payload: { first_name: string; last_name: string; business_category: string }) {
  const displayName = [payload.first_name, payload.last_name].filter(Boolean).join(' ').trim();
  const res = await authFetch('/auth/profile', { method: 'PATCH', body: JSON.stringify({ ...payload, display_name: displayName || payload.first_name, onboarding_complete: true }) });
  const data = await readJson(res);
  if (!res.ok) throw createApiRequestError(res.status, data, 'Failed to update profile');
  return (data ?? {}) as unknown as User;
}

export async function updateProfile(payload: Partial<User>) {
  const displayName = [payload.first_name, payload.last_name].filter(Boolean).join(' ').trim();
  const body: Record<string, unknown> = { ...payload };
  if (displayName) body.display_name = displayName;
  const res = await authFetch('/auth/profile', { method: 'PATCH', body: JSON.stringify(body) });
  const data = await readJson(res);
  if (!res.ok) throw createApiRequestError(res.status, data, 'Failed to update profile');
  return (data ?? {}) as unknown as User;
}

export async function requestDataDeletion() {
  const res = await authFetch('/auth/data-deletion', { method: 'POST' });
  const data = await readJson(res);
  if (!res.ok) throw createApiRequestError(res.status, data, 'Failed to request data deletion');
}

export async function getDashboardStats(): Promise<DashboardStats | null> {
  const res = await authFetch('/dashboard/stats');
  if (res.status === 401) return null;
  const data = await readJson(res);
  if (!res.ok) throw createApiRequestError(res.status, data, 'Failed to get stats');
  if (!data) throw new Error('Unexpected response from server. Please try again.');
  const dmLimit = typeof data.dm_limit === 'number' ? data.dm_limit : null;
  const dmRemaining = typeof data.dm_remaining === 'number' ? data.dm_remaining : null;
  const apiSent = typeof data.dms_sent_this_month === 'number'
    ? data.dms_sent_this_month
    : typeof data.dm_sent_this_month === 'number'
      ? data.dm_sent_this_month
      : null;
  const derivedSent = apiSent ?? ((typeof dmLimit === 'number' && dmLimit > 0 && typeof dmRemaining === 'number') ? Math.max(0, dmLimit - dmRemaining) : 0);
  return {
    dms_sent_this_month: derivedSent,
    active_rules: typeof data.active_rules === 'number' ? data.active_rules : 0,
    dm_limit: dmLimit,
    dm_remaining: dmRemaining,
    plan: String(data.plan ?? 'free').toLowerCase(),
    total_dms_sent: typeof data.total_dms_sent === 'number' ? data.total_dms_sent : undefined,
    success_rate: typeof data.success_rate === 'number' ? data.success_rate : null,
    analytics_tier: data.analytics_tier === 'premium' ? 'premium' : 'basic',
    premium_analytics_enabled: Boolean(data.premium_analytics_enabled),
    avg_dms_per_day_30d: typeof data.avg_dms_per_day_30d === 'number' ? data.avg_dms_per_day_30d : null,
    best_day_30d: data.best_day_30d && typeof data.best_day_30d === 'object' && typeof (data.best_day_30d as Record<string, unknown>).date === 'string' && typeof (data.best_day_30d as Record<string, unknown>).sent === 'number' ? data.best_day_30d as { date: string; sent: number } : null,
    dm_failed_this_month: typeof data.dm_failed_this_month === 'number' ? data.dm_failed_this_month : undefined,
    peak_hour_utc: typeof data.peak_hour_utc === 'number' ? data.peak_hour_utc : null,
    busiest_weekday: typeof data.busiest_weekday === 'string' ? data.busiest_weekday : null,
  };
}

export const getStats = getDashboardStats;

export async function getRules(): Promise<{ rules: Rule[] }> {
  const res = await authFetch('/automation/rules');
  const data = await readJson(res);
  if (!res.ok) throw createApiRequestError(res.status, data, 'Failed to get rules');
  const rules = Array.isArray(data?.rules) ? data.rules.map((r: BackendRule) => mapRule(r)) : [];
  return { rules };
}

export async function createRule(payload: RuleCreatePayload): Promise<Rule> {
  const commentTemplates = payload.public_comment_reply_templates && payload.public_comment_reply_templates.length > 0
    ? payload.public_comment_reply_templates
    : (payload.public_comment_reply_template ? [payload.public_comment_reply_template] : undefined);

  const backendPayload = {
    name: payload.name,
    trigger_type: mapUiTriggerToBackend(payload.trigger_type),
    keywords: payload.keywords,
    reply_message: payload.response_template,
    comment_target_type: payload.comment_target_type,
    comment_media_filter: payload.comment_media_filter,
    comment_media_id: payload.comment_media_id,
    comment_media_permalink: payload.comment_media_permalink,
    comment_media_caption: payload.comment_media_caption,
    comment_media_type: payload.comment_media_type,
    dm_attachment_url: payload.dm_attachment_url,
    dm_attachment_type: payload.dm_attachment_type,
    any_comment_keyword: payload.any_comment_keyword,
    public_comment_reply_enabled: payload.public_comment_reply_enabled,
    public_comment_reply_template: payload.public_comment_reply_template ?? (commentTemplates ? commentTemplates[0] : undefined),
    public_comment_reply_templates: commentTemplates,
    dm_buttons: payload.dm_buttons,
    capture_email_enabled: payload.capture_email_enabled,
    email_capture_prompt: payload.email_capture_prompt,
    email_capture_success_message: payload.email_capture_success_message,
    reply_delay_seconds: payload.reply_delay_seconds,
    ask_follow_before_dm: payload.ask_follow_before_dm,
  };
  const res = await authFetch('/automation/rules', { method: 'POST', body: JSON.stringify(backendPayload) });
  const data = await readJson(res);
  if (!res.ok) throw new Error(asErrorMessage(data, 'Failed to create rule'));
  if (!data) throw new Error('Unexpected response from server. Please try again.');
  return mapRule(((data as Record<string, unknown>).rule ?? data) as BackendRule);
}

export async function updateRule(ruleId: string, payload: Partial<RuleCreatePayload>): Promise<Rule> {
  const backendPayload: Record<string, unknown> = {};
  if (payload.name !== undefined) backendPayload.name = payload.name;
  if (payload.trigger_type !== undefined) backendPayload.trigger_type = mapUiTriggerToBackend(payload.trigger_type);
  if (payload.keywords !== undefined) backendPayload.keywords = payload.keywords;
  if (payload.response_template !== undefined) backendPayload.reply_message = payload.response_template;
  if (payload.comment_target_type !== undefined) backendPayload.comment_target_type = payload.comment_target_type;
  if (payload.comment_media_filter !== undefined) backendPayload.comment_media_filter = payload.comment_media_filter;
  if (payload.comment_media_id !== undefined) backendPayload.comment_media_id = payload.comment_media_id;
  if (payload.comment_media_permalink !== undefined) backendPayload.comment_media_permalink = payload.comment_media_permalink;
  if (payload.comment_media_caption !== undefined) backendPayload.comment_media_caption = payload.comment_media_caption;
  if (payload.comment_media_type !== undefined) backendPayload.comment_media_type = payload.comment_media_type;
  if (payload.dm_attachment_url !== undefined) backendPayload.dm_attachment_url = payload.dm_attachment_url;
  if (payload.dm_attachment_type !== undefined) backendPayload.dm_attachment_type = payload.dm_attachment_type;
  if (payload.any_comment_keyword !== undefined) backendPayload.any_comment_keyword = payload.any_comment_keyword;
  if (payload.public_comment_reply_enabled !== undefined) backendPayload.public_comment_reply_enabled = payload.public_comment_reply_enabled;
  if (payload.public_comment_reply_template !== undefined) backendPayload.public_comment_reply_template = payload.public_comment_reply_template;
  if (payload.public_comment_reply_templates !== undefined) {
    backendPayload.public_comment_reply_templates = payload.public_comment_reply_templates;
    if (!backendPayload.public_comment_reply_template && payload.public_comment_reply_templates.length > 0) {
      backendPayload.public_comment_reply_template = payload.public_comment_reply_templates[0];
    }
  }
  if (payload.dm_buttons !== undefined) backendPayload.dm_buttons = payload.dm_buttons;
  if (payload.capture_email_enabled !== undefined) backendPayload.capture_email_enabled = payload.capture_email_enabled;
  if (payload.email_capture_prompt !== undefined) backendPayload.email_capture_prompt = payload.email_capture_prompt;
  if (payload.email_capture_success_message !== undefined) backendPayload.email_capture_success_message = payload.email_capture_success_message;
  if (payload.reply_delay_seconds !== undefined) backendPayload.reply_delay_seconds = payload.reply_delay_seconds;
  if (payload.ask_follow_before_dm !== undefined) backendPayload.ask_follow_before_dm = payload.ask_follow_before_dm;

  const res = await authFetch(`/automation/rules/${ruleId}`, { method: 'PUT', body: JSON.stringify(backendPayload) });
  const data = await readJson(res);
  if (!res.ok) throw createApiRequestError(res.status, data, 'Failed to update rule');
  const refreshed = await getRules();
  const found = refreshed.rules.find((r) => r.id === ruleId);
  if (!found) throw new Error('Rule updated but could not refresh latest state');
  return found;
}

export async function toggleRule(ruleId: string): Promise<{ rule_id: string; is_active: boolean }> {
  const res = await authFetch(`/automation/rules/${ruleId}/toggle`, { method: 'PATCH' });
  const data = await readJson(res);
  if (!res.ok) throw createApiRequestError(res.status, data, 'Failed to toggle rule');
  return {
    rule_id: String(data?.rule_id ?? ruleId),
    is_active: Boolean(data?.is_active),
  };
}

export async function deleteRule(ruleId: string): Promise<void> {
  const res = await authFetch(`/automation/rules/${ruleId}`, { method: 'DELETE' });
  if (!res.ok) {
    const data = await readJson(res);
    throw createApiRequestError(res.status, data, 'Failed to delete rule');
  }
}

export async function getAnalytics(days: 7 | 30 = 7): Promise<AnalyticsData[]> {
  const res = await authFetch('/dashboard/dm-logs?limit=500');
  const data = await readJson(res);
  if (!res.ok) throw createApiRequestError(res.status, data, 'Failed to get analytics');
  const logs = Array.isArray(data?.logs) ? data.logs : [];

  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - (days - 1));
  cutoff.setHours(0, 0, 0, 0);

  const daily = new Map<string, { dms_sent: number; success_count: number }>();
  for (const log of logs) {
    const sentAt = new Date(log.sent_at || log.created_at || Date.now());
    if (Number.isNaN(sentAt.getTime()) || sentAt < cutoff) continue;

    const key = sentAt.toISOString().slice(0, 10);
    const entry = daily.get(key) ?? { dms_sent: 0, success_count: 0 };
    entry.dms_sent += 1;
    if (String(log.status).toLowerCase() === 'sent') entry.success_count += 1;
    daily.set(key, entry);
  }

  const points: AnalyticsData[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const entry = daily.get(key) ?? { dms_sent: 0, success_count: 0 };
    points.push({ date: key, dms_sent: entry.dms_sent, success_count: entry.success_count });
  }

  return points;
}

export async function getPlans() {
  const res = await authFetch('/plans');
  const data = await readJson(res);
  if (!res.ok) throw createApiRequestError(res.status, data, 'Failed to get plans');
  return data ?? {};
}

export async function getPlanStatus(): Promise<PlanStatus> {
  const res = await authFetch('/plans/status', { method: 'GET' });
  const data = await readJson(res);
  if (!res.ok) {
    throw createApiRequestError(res.status, data, 'Failed to fetch plan status');
  }
  if (!data) throw new Error('Unexpected response from server. Please try again.');
  return data as unknown as PlanStatus;
}

type CheckoutSession = {
  subscription_id?: string;
  checkout_url?: string;
  key_id?: string;
  prefill_email?: string;
  plan?: string;
  billing_cycle?: string;
  provider?: string;
  pay_endpoint?: string;
};

export async function createPlanCheckout(
  plan: 'starter' | 'pro',
  billingCycle: 'monthly' | 'quarterly' | 'yearly' = 'monthly',
): Promise<{
  subscription_id: string;
  checkout_url: string;
  key_id: string;
  prefill_email: string;
  plan: string;
  billing_cycle: string;
  provider: string;
  pay_endpoint: string;
}> {
  const res = await authFetch('/billing/create-checkout', {
    method: 'POST',
    body: JSON.stringify({ plan, billing_cycle: billingCycle }),
  });

  let data: CheckoutSession | null = null;
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await readJson(res) as CheckoutSession | null;
  } else {
    const text = await res.text();
    if (!res.ok) {
      throw createApiRequestError(res.status, text || 'Unexpected non-JSON response', 'Failed to create payment session');
    }
    throw new Error('Payment service returned an unexpected response format.');
  }

  if (!res.ok) {
    throw createApiRequestError(res.status, data, 'Failed to create payment session');
  }
  if (!data?.checkout_url && !data?.subscription_id) {
    throw new Error('Payment session returned invalid data. Please try again.');
  }

  return {
    subscription_id: data?.subscription_id ?? '',
    checkout_url: data?.checkout_url ?? '',
    key_id: data?.key_id ?? '',
    prefill_email: data?.prefill_email ?? '',
    plan: data?.plan ?? plan,
    billing_cycle: data?.billing_cycle ?? billingCycle,
    provider: data?.provider ?? '',
    pay_endpoint: data?.pay_endpoint ?? '',
  };
}

export async function getCustomerPortalUrl(): Promise<{ portal_url: string }> {
  const res = await authFetch('/billing/portal', { method: 'POST' });
  const data = await readJson(res);
  if (!res.ok || typeof data?.portal_url !== 'string') throw createApiRequestError(res.status, data, 'Failed to get portal URL');
  return { portal_url: data.portal_url };
}

export async function cancelPendingCheckout(): Promise<{ cancelled: boolean; message?: string }> {
  const res = await authFetch('/billing/cancel-pending', { method: 'POST' });
  const data = await readJson(res);
  if (!res.ok) throw createApiRequestError(res.status, data, 'Failed to cancel pending checkout');
  return { cancelled: Boolean(data?.cancelled), message: typeof data?.message === 'string' ? data.message : undefined };
}

export async function requestRefund(reason: string, paymentId?: string): Promise<{ message: string }> {
  const res = await authFetch('/billing/refund', { method: 'POST', body: JSON.stringify({ reason, payment_id: paymentId || null }) });
  const data = await readJson(res);
  if (!res.ok) throw createApiRequestError(res.status, data, 'Failed to submit refund request');
  return { message: typeof data?.message === 'string' ? data.message : 'Refund request submitted.' };
}

export async function getInstagramStatus() {
  const [meRes, statsRes] = await Promise.all([
    authFetch('/auth/me'),
    authFetch('/dashboard/stats'),
  ]);

  if (meRes.status === 401) return null;
  const me = await readJson(meRes);
  if (!meRes.ok || !me) {
    throw createApiRequestError(meRes.status, me, 'Failed to retrieve Instagram status');
  }
  const stats = statsRes.ok ? await readJson(statsRes) : null;

  return {
    connected: Boolean(me.instagram_connected),
    username: typeof me.instagram_username === 'string' ? me.instagram_username : undefined,
    user_id: typeof me.instagram_user_id === 'string' ? me.instagram_user_id : undefined,
    profile_picture: typeof me.profile_picture === 'string' ? me.profile_picture : undefined,
    token_expires_at: typeof stats?.ig_token_expires_at === 'string' ? stats.ig_token_expires_at : undefined,
  };
}

export async function getInstagramMedia(mediaType: 'all' | 'post' | 'reel' = 'all', limit: number = 24): Promise<InstagramMediaResponse> {
  const safeLimit = Math.min(Math.max(limit, 1), 50);
  const res = await authFetch(`/auth/instagram/media?media_type=${mediaType}&limit=${safeLimit}`);
  if (res.status === 401) return { media: [], source: 'unavailable' };
  const data = await readJson(res);
  if (!res.ok) throw new Error(asErrorMessage(data, 'Failed to load Instagram media'));
  const rawSource = String(data?.source ?? '').toLowerCase();
  const source: InstagramMediaResponse['source'] = rawSource === 'instagram' ? 'instagram' : rawSource === 'fallback' ? 'fallback' : 'unavailable';
  const media = Array.isArray(data?.media) ? data.media : [];
  return { media, source };
}

export async function getInstagramAuthUrl(): Promise<string> {
  const res = await authFetch('/auth/instagram/initiate');
  const data = await readJson(res);
  if (!res.ok || !data?.auth_url) {
    throw new Error(asErrorMessage(data, 'Failed to start Instagram connection'));
  }
  return data.auth_url as string;
}

export const getInstagramConnectUrl = getInstagramAuthUrl;

export async function refreshInstagramToken(): Promise<{ refreshed: boolean; expires_at: string; message: string }> {
  const res = await authFetch('/auth/instagram/refresh-token', { method: 'POST' });
  const data = await readJson(res);
  if (!res.ok) throw new Error(asErrorMessage(data, 'Failed to refresh Instagram token'));
  return {
    refreshed: Boolean(data?.refreshed),
    expires_at: typeof data?.expires_at === 'string' ? data.expires_at : '',
    message: typeof data?.message === 'string' ? data.message : 'Token refreshed.',
  };
}

export async function disconnectInstagram() {
  const res = await authFetch('/auth/instagram/disconnect', { method: 'POST' });
  const data = await readJson(res);
  if (!res.ok) throw new Error(asErrorMessage(data, 'Failed to disconnect Instagram'));
  return data;
}

export async function injectInstagramToken(_token: string, _igUserId: string) {
  throw new Error('Direct token injection is disabled. Use the Instagram connect flow.');
}

export async function getContacts(page: number = 1): Promise<{ contacts: any[]; total: number }> {
  const res = await authFetch(`/dashboard/contacts?page=${page}&limit=20`);
  const data = await readJson(res);
  if (!res.ok) throw createApiRequestError(res.status, data, 'Failed to get contacts');
  return {
    contacts: Array.isArray(data?.contacts) ? data.contacts.filter((c: unknown) => c && typeof c === 'object') : [],
    total: typeof data?.total === 'number' ? data.total : 0,
  };
}

export async function getContactStats(): Promise<{ total: number; limit: number | null }> {
  const res = await authFetch('/dashboard/contact-stats');
  const data = await readJson(res);
  if (!res.ok) throw createApiRequestError(res.status, data, 'Failed to get contact stats');
  return {
    total: typeof data?.total === 'number' ? data.total : 0,
    limit: typeof data?.limit === 'number' ? data.limit : null,
  };
}

export async function apiRequestBlob(path: string, options: RequestInit = {}): Promise<Blob> {
  const res = await authFetch(path, options);
  if (!res.ok) {
    if (res.status === 404 && path.startsWith('/contacts/')) {
      const fallbackRes = await authFetch(`/dashboard${path}`, options);
      if (fallbackRes.ok) {
        return await fallbackRes.blob();
      }
    }
    const data = await readJson(res);
    throw new Error(asErrorMessage(data, `Failed to download file (${res.status})`));
  }
  return await res.blob();
}

/**
 * Generic JSON request through the same timeout/CSRF/401 pipeline as every
 * other call. Used by lazily-loaded feature modules so they don't need
 * their own fetch plumbing. Throws an Error with `.status` on failure.
 */
export async function apiRequest(
  path: string,
  options: AuthFetchOptions = {},
): Promise<Record<string, unknown>> {
  const res = await authFetch(path, options);
  const data = await readJson(res);
  if (!res.ok) throw createApiRequestError(res.status, data, 'Request failed. Please try again.');
  captureCsrfToken(data);
  return data ?? {};
}

export async function exportContactsCsv(): Promise<Blob> {
  const res = await apiRequestBlob('/contacts/export-csv');
  return res;
}