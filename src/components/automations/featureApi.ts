// Local API helpers for backend PR #9 features (WhatsApp handoff +
// multilingual matching). src/lib/api.ts is owned elsewhere in this
// redesign, so these helpers replicate its authFetch pattern exactly:
// same API base resolution, cookie credentials, JSON bodies, 10s timeout,
// CSRF header (via the exported refreshCsrfToken) with one 403 retry, and
// the pg:unauthorized event on 401.
//
// Everything here feature-detects: when /plans carries no flags, or the
// /whatsapp/* endpoints answer 404/501 (frontend deployed before the
// backend), callers hide the UI cleanly instead of showing errors.

import { getCsrfToken, getPlans, getRules, isCsrfRejection, refreshCsrfToken, UNAUTHORIZED_EVENT } from '../../lib/api';
import type {
  PlanFeatureFlags,
  Rule,
  RuleCreatePayload,
  WhatsAppLead,
  WhatsAppSettings,
} from '../../lib/types';

const API = (
  import.meta.env.VITE_API_BASE_URL
  || import.meta.env.VITE_API_URL
  || (import.meta.env.PROD ? 'https://api.pinguru.me' : '/api')
).replace(/\/$/, '');

export class FeatureApiError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.status = status;
  }
}

/** True when the backend simply does not have this feature yet. */
export function isFeatureUnavailable(err: unknown): boolean {
  const status = (err as { status?: number })?.status;
  return status === 404 || status === 501;
}

function errorMessage(data: unknown, fallback: string): string {
  if (!data) return fallback;
  if (typeof data === 'string') return data.length <= 300 && !data.includes('<') ? data : fallback;
  if (Array.isArray(data)) {
    const parts = data
      .map((item) => (item && typeof item === 'object' && typeof (item as Record<string, unknown>).msg === 'string'
        ? (item as Record<string, unknown>).msg as string
        : ''))
      .filter(Boolean);
    return parts.length ? parts.join(', ') : fallback;
  }
  if (typeof data === 'object') {
    const obj = data as Record<string, unknown>;
    const nested = obj.detail ?? obj.message ?? obj.error;
    if (nested && nested !== data) return errorMessage(nested, fallback);
  }
  return fallback;
}

async function featureFetch(path: string, options: RequestInit = {}): Promise<unknown> {
  const method = (options.method || 'GET').toUpperCase();
  const isStateChanging = !['GET', 'HEAD', 'OPTIONS'].includes(method);
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };

  const send = async (): Promise<Response> => {
    let res: Response;
    try {
      res = await fetch(`${API}${path}`, {
        credentials: 'include',
        ...options,
        headers,
        signal: typeof AbortSignal !== 'undefined' && 'timeout' in AbortSignal
          ? AbortSignal.timeout(10000)
          : options.signal,
      });
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      if (name === 'TimeoutError' || name === 'AbortError') {
        throw new FeatureApiError('Request timed out. Please check your connection and try again.');
      }
      throw new FeatureApiError('Could not reach PinGuru servers. Please check your connection and try again.');
    }
    if (res.status === 401 && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT));
    }
    return res;
  };

  let sentToken = '';
  if (isStateChanging) {
    // Reuse the shared in-memory token; only fetch /auth/csrf when
    // none is known yet (host-only cookie after a page reload), not
    // before every request.
    sentToken = getCsrfToken()
      || (await refreshCsrfToken().catch(() => ''))
      || getCsrfToken();
    if (sentToken) headers['X-CSRF-Token'] = sentToken;
  }

  let res = await send();
  if (isStateChanging && (await isCsrfRejection(res))) {
    // Stale/missing token: refresh once, retry once. Other 403s
    // (plan limits, origin) are final and must not replay the request.
    await refreshCsrfToken().catch(() => '');
    const retryToken = getCsrfToken();
    if (retryToken && retryToken !== sentToken) {
      headers['X-CSRF-Token'] = retryToken;
      res = await send();
    }
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new FeatureApiError(errorMessage(data, 'Something went wrong. Please try again.'), res.status);
  }
  return data;
}

// ── /plans feature flags ─────────────────────────────────────────────────────

type PlanId = 'free' | 'starter' | 'pro';

function planIdOf(value: unknown): PlanId | null {
  const raw = String(value ?? '').toLowerCase();
  if (raw.includes('pro')) return 'pro';
  if (raw.includes('starter')) return 'starter';
  if (raw.includes('free')) return 'free';
  return null;
}

function flagValue(source: Record<string, unknown>, key: 'whatsapp_handoff' | 'multilingual_matching'): boolean {
  // Only an explicit boolean flag counts. Marketing copy in a features
  // list (e.g. "Multilingual keywords") must not switch UI on before
  // the backend actually supports the feature.
  if (source[key] === true) return true;
  const features = source.features;
  if (features && typeof features === 'object' && !Array.isArray(features)) {
    if ((features as Record<string, unknown>)[key] === true) return true;
  }
  return false;
}

const EMPTY_FLAGS: PlanFeatureFlags = {
  whatsappHandoff: false,
  multilingualMatching: false,
  byPlan: {},
  priceInrByPlan: {},
};

/**
 * Read feature flags from /plans. Tolerant of shape: top-level booleans,
 * a plans array with per-plan flags, or a plan-keyed object. Anything
 * unrecognised means "flag absent" — the UI stays hidden.
 */
export function parsePlanFlags(data: unknown, currentPlan?: string | null): PlanFeatureFlags {
  if (!data || typeof data !== 'object') return EMPTY_FLAGS;
  const root = data as Record<string, unknown>;
  const flags: PlanFeatureFlags = { whatsappHandoff: false, multilingualMatching: false, byPlan: {}, priceInrByPlan: {} };

  // Top-level flags (apply to the signed-in user).
  flags.whatsappHandoff = flagValue(root, 'whatsapp_handoff');
  flags.multilingualMatching = flagValue(root, 'multilingual_matching');

  // Per-plan entries.
  const entries: Record<string, unknown>[] = [];
  const collect = (value: unknown) => {
    if (Array.isArray(value)) {
      value.forEach((item) => { if (item && typeof item === 'object') entries.push(item as Record<string, unknown>); });
    } else if (value && typeof value === 'object') {
      Object.entries(value as Record<string, unknown>).forEach(([key, item]) => {
        if (item && typeof item === 'object') entries.push({ name: key, ...(item as Record<string, unknown>) });
      });
    }
  };
  collect(root.plans);
  if (entries.length === 0 && Array.isArray(data)) collect(data);
  if (entries.length === 0) {
    // Plan-keyed object at the top level, e.g. { free: {...}, pro: {...} }
    const keyed: Record<string, unknown> = {};
    (['free', 'starter', 'pro'] as PlanId[]).forEach((id) => {
      if (root[id] && typeof root[id] === 'object') keyed[id] = root[id];
    });
    collect(keyed);
  }

  entries.forEach((entry) => {
    const id = planIdOf(entry.name ?? entry.id ?? entry.plan);
    if (!id) return;
    flags.byPlan[id] = {
      whatsappHandoff: flagValue(entry, 'whatsapp_handoff'),
      multilingualMatching: flagValue(entry, 'multilingual_matching'),
    };
    const price = entry.price_inr ?? entry.monthly_price ?? entry.price;
    if (typeof price === 'number' && Number.isFinite(price) && price >= 0) {
      flags.priceInrByPlan[id] = price;
    }
  });

  const mine = planIdOf(currentPlan);
  if (mine && flags.byPlan[mine]) {
    flags.whatsappHandoff = flags.whatsappHandoff || flags.byPlan[mine].whatsappHandoff;
    flags.multilingualMatching = flags.multilingualMatching || flags.byPlan[mine].multilingualMatching;
  }
  return flags;
}

/** Never throws: a failed /plans read means "flags unknown" = UI hidden. */
export async function fetchPlanFlags(currentPlan?: string | null): Promise<PlanFeatureFlags> {
  try {
    return parsePlanFlags(await getPlans(), currentPlan);
  } catch {
    return EMPTY_FLAGS;
  }
}

// ── WhatsApp endpoints (backend PR #9) ───────────────────────────────────────

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? value as Record<string, unknown> : {};
}

function firstString(record: Record<string, unknown>, keys: string[]): string | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'string' && value.trim()) return value;
    if (typeof value === 'number') return String(value);
  }
  return undefined;
}

export async function getWhatsAppSettings(): Promise<WhatsAppSettings> {
  const data = asRecord(await featureFetch('/whatsapp/settings'));
  const inner = asRecord(data.settings ?? data);
  return {
    enabled: inner.enabled === true || inner.is_enabled === true,
    default_message_template: firstString(inner, [
      'default_message_template', 'message_template', 'template', 'default_message', 'message',
    ]) ?? '',
  };
}

export async function updateWhatsAppSettings(settings: WhatsAppSettings): Promise<WhatsAppSettings> {
  const data = asRecord(await featureFetch('/whatsapp/settings', {
    method: 'PUT',
    body: JSON.stringify({
      enabled: settings.enabled,
      default_message_template: settings.default_message_template,
    }),
  }));
  const inner = asRecord(data.settings ?? data);
  // Trust the server echo when it sends one; otherwise keep what we saved.
  return {
    enabled: typeof inner.enabled === 'boolean' ? inner.enabled : settings.enabled,
    default_message_template: firstString(inner, [
      'default_message_template', 'message_template', 'template', 'default_message', 'message',
    ]) ?? settings.default_message_template,
  };
}

export async function getWhatsAppLeads(): Promise<WhatsAppLead[]> {
  const data = await featureFetch('/whatsapp/leads');
  const list = Array.isArray(data)
    ? data
    : (asRecord(data).leads ?? asRecord(data).contacts ?? asRecord(data).data);
  if (!Array.isArray(list)) return [];
  return list
    .map((item): WhatsAppLead | null => {
      const lead = asRecord(item);
      const id = firstString(lead, ['contact_id', 'id', '_id']);
      if (!id) return null;
      const optInRaw = lead.opted_in ?? lead.opt_in ?? lead.whatsapp_opt_in ?? lead.whatsapp_opted_in;
      return {
        id,
        name: firstString(lead, ['display_name', 'name']),
        ig_username: firstString(lead, ['ig_username', 'instagram_username', 'username']),
        phone: firstString(lead, ['whatsapp_number', 'phone', 'phone_number', 'mobile']),
        opted_in: typeof optInRaw === 'boolean' ? optInRaw : undefined,
        status: firstString(lead, ['status', 'handoff_status']),
        created_at: firstString(lead, ['created_at', 'first_seen_at', 'captured_at']),
      };
    })
    .filter((lead): lead is WhatsAppLead => lead !== null);
}

/** Returns an https wa.me (or similar) link the user can open. */
export async function getWhatsAppHandoffLink(contactId: string): Promise<string> {
  const data = asRecord(await featureFetch(
    `/whatsapp/contacts/${encodeURIComponent(contactId)}/handoff-link`,
  ));
  const url = firstString(data, ['url', 'handoff_url', 'link', 'wa_link', 'whatsapp_url']);
  if (!url || !url.startsWith('https://')) {
    throw new FeatureApiError('WhatsApp link was not returned. Please try again.');
  }
  return url;
}

/** Sends the saved default message via the backend. Returns its message, if any. */
export async function sendWhatsAppMessage(contactId: string): Promise<string | undefined> {
  const data = asRecord(await featureFetch(
    `/whatsapp/contacts/${encodeURIComponent(contactId)}/send`,
    { method: 'POST', body: JSON.stringify({}) },
  ));
  return firstString(data, ['message', 'detail']);
}

// ── Rule save with match_mode ────────────────────────────────────────────────
// createRule/updateRule in lib/api.ts do not forward match_mode yet, so a
// rule using Hinglish/multilingual matching (or switching back to
// standard, sent as the backend's 'contains') is saved through here with
// the exact same backend payload mapping, plus match_mode. If the
// backend rejects it, the error surfaces honestly and nothing is faked.

function mapTriggerToBackend(trigger: RuleCreatePayload['trigger_type']): string {
  if (trigger === 'story_mention') return 'story_reply';
  if (trigger === 'comment') return 'post_comment';
  return trigger;
}

export type BackendMatchMode = 'hinglish' | 'multilingual' | 'contains';

export async function saveRuleWithMatchMode(
  editingRuleId: string | null,
  payload: RuleCreatePayload,
  matchMode: BackendMatchMode,
): Promise<Rule> {
  const commentTemplates = payload.public_comment_reply_templates && payload.public_comment_reply_templates.length > 0
    ? payload.public_comment_reply_templates
    : (payload.public_comment_reply_template ? [payload.public_comment_reply_template] : undefined);

  const backendPayload: Record<string, unknown> = {
    name: payload.name,
    trigger_type: mapTriggerToBackend(payload.trigger_type),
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
    match_mode: matchMode,
  };

  const data = asRecord(await featureFetch(
    editingRuleId ? `/automation/rules/${encodeURIComponent(editingRuleId)}` : '/automation/rules',
    { method: editingRuleId ? 'PUT' : 'POST', body: JSON.stringify(backendPayload) },
  ));

  const responseRule = asRecord(data.rule ?? data);
  const savedId = editingRuleId || firstString(responseRule, ['id', '_id']) || '';

  // Reload through the shared mapper so the list shows server truth.
  if (savedId) {
    try {
      const refreshed = await getRules();
      const found = refreshed.rules.find((r) => r.id === savedId);
      if (found) return { ...found, match_mode: matchMode === 'contains' ? 'standard' : matchMode };
    } catch {
      // Fall through to constructing from the payload we just saved.
    }
  }

  if (!savedId) {
    throw new FeatureApiError('Rule saved, but we could not reload it. Please refresh the page.');
  }
  return {
    id: savedId,
    name: payload.name,
    trigger_type: payload.trigger_type,
    keywords: payload.keywords,
    response_template: payload.response_template,
    comment_target_type: payload.comment_target_type,
    comment_media_filter: payload.comment_media_filter,
    comment_media_id: payload.comment_media_id,
    dm_buttons: payload.dm_buttons ?? [],
    capture_email_enabled: payload.capture_email_enabled,
    ask_follow_before_dm: payload.ask_follow_before_dm,
    match_mode: matchMode === 'contains' ? 'standard' : matchMode,
    is_active: typeof responseRule.is_active === 'boolean' ? responseRule.is_active : true,
    created_at: firstString(responseRule, ['created_at']) ?? new Date().toISOString(),
  };
}

/** @deprecated Use saveRuleWithMatchMode with an explicit mode. */
export async function saveRuleWithMultilingual(
  editingRuleId: string | null,
  payload: RuleCreatePayload,
): Promise<Rule> {
  return saveRuleWithMatchMode(editingRuleId, payload, 'multilingual');
}
