import React, { useCallback, useEffect, useRef, useState } from 'react';
import { MessageCircle, ExternalLink, RefreshCw, CheckCircle2, AlertCircle } from 'lucide-react';
import type { WhatsAppLead } from '../../lib/types';
import {
  getWhatsAppLeads,
  getWhatsAppHandoffLink,
  sendWhatsAppMessage,
  isFeatureUnavailable,
} from './featureApi';

/**
 * Leads ready for WhatsApp handoff. Rendered only when the /plans
 * whatsapp_handoff flag is true; if the endpoint still 404s (frontend
 * ahead of backend) it asks the parent to hide the section silently.
 */
export const WhatsAppLeads: React.FC<{ onUnavailable?: () => void }> = ({ onUnavailable }) => {
  const onUnavailableRef = useRef(onUnavailable);
  onUnavailableRef.current = onUnavailable;
  const [leads, setLeads] = useState<WhatsAppLead[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [results, setResults] = useState<Record<string, { ok: boolean; text: string }>>({});

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      setLeads(await getWhatsAppLeads());
    } catch (err) {
      if (isFeatureUnavailable(err)) {
        onUnavailableRef.current?.();
        return;
      }
      setLoadError(err instanceof Error ? err.message : 'Could not load WhatsApp leads.');
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const handleSend = async (lead: WhatsAppLead) => {
    if (busyId) return;
    setBusyId(lead.id);
    setResults((prev) => ({ ...prev, [lead.id]: { ok: true, text: 'Sending…' } }));
    try {
      const message = await sendWhatsAppMessage(lead.id);
      setResults((prev) => ({
        ...prev,
        [lead.id]: { ok: true, text: message || 'WhatsApp message sent.' },
      }));
    } catch (err) {
      if (isFeatureUnavailable(err)) {
        onUnavailableRef.current?.();
        return;
      }
      setResults((prev) => ({
        ...prev,
        [lead.id]: {
          ok: false,
          text: err instanceof Error ? err.message : 'Could not send. Please try again.',
        },
      }));
    } finally {
      setBusyId(null);
    }
  };

  const handleOpenChat = async (lead: WhatsAppLead) => {
    if (busyId) return;
    setBusyId(lead.id);
    try {
      const url = await getWhatsAppHandoffLink(lead.id);
      window.open(url, '_blank', 'noopener,noreferrer');
      setResults((prev) => ({
        ...prev,
        [lead.id]: { ok: true, text: 'Chat opened in WhatsApp. The message sends only when you tap send there.' },
      }));
    } catch (err) {
      if (isFeatureUnavailable(err)) {
        onUnavailableRef.current?.();
        return;
      }
      setResults((prev) => ({
        ...prev,
        [lead.id]: {
          ok: false,
          text: err instanceof Error ? err.message : 'Could not open WhatsApp chat.',
        },
      }));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="glass wa-leads" aria-label="WhatsApp leads">
      <div className="wa-leads-head">
        <div>
          <h2 className="wa-leads-title">
            <MessageCircle size={18} aria-hidden="true" /> WhatsApp leads
          </h2>
          <p className="wa-leads-sub">
            People who shared their number and are ready to continue on WhatsApp.
          </p>
        </div>
        {leads !== null && (
          <span className="chip">{leads.length} ready</span>
        )}
      </div>

      {leads === null && !loadError && (
        <div className="wa-leads-skeletons" role="status" aria-label="Loading WhatsApp leads">
          <div className="skeleton wa-lead-skeleton" />
          <div className="skeleton wa-lead-skeleton" />
        </div>
      )}

      {loadError && (
        <div className="wa-leads-error" role="alert">
          <AlertCircle size={16} aria-hidden="true" />
          <span>{loadError}</span>
          <button type="button" className="ghost-btn wa-retry-btn" onClick={() => void load()}>
            <RefreshCw size={14} aria-hidden="true" /> Retry
          </button>
        </div>
      )}

      {leads !== null && leads.length === 0 && (
        <div className="empty-state wa-leads-empty">
          <p><strong>No WhatsApp leads yet.</strong></p>
          <p>
            When a follower shares their WhatsApp number through your automations,
            they will appear here, ready for a handoff.
          </p>
        </div>
      )}

      {leads !== null && leads.length > 0 && (
        <ul className="wa-leads-list">
          {leads.map((lead) => {
            const label = lead.name || (lead.ig_username ? `@${lead.ig_username}` : 'Instagram contact');
            const initials = (lead.name || lead.ig_username || 'WA').slice(0, 2).toUpperCase();
            const result = results[lead.id];
            const notOptedIn = lead.opted_in === false;
            return (
              <li key={lead.id} className="wa-lead-card">
                <div className="wa-lead-main">
                  <div className="wa-lead-avatar" aria-hidden="true">{initials}</div>
                  <div className="wa-lead-copy">
                    <p className="wa-lead-name">{label}</p>
                    <p className="wa-lead-meta">
                      {lead.ig_username && lead.name ? `@${lead.ig_username} · ` : ''}
                      {lead.phone || 'Number on file'}
                    </p>
                    <div className="wa-lead-chips">
                      {lead.opted_in === true && <span className="chip wa-chip-ok">Opted in</span>}
                      {notOptedIn && <span className="chip wa-chip-warn">Not opted in</span>}
                      {lead.opted_in === undefined && <span className="chip">Opt-in not reported</span>}
                      {lead.status && <span className="chip">{lead.status}</span>}
                    </div>
                  </div>
                </div>
                <div className="wa-lead-actions">
                  <button
                    type="button"
                    className="neon-btn wa-action-btn"
                    disabled={busyId === lead.id || notOptedIn}
                    onClick={() => void handleSend(lead)}
                    aria-label={`Send WhatsApp message to ${label}`}
                  >
                    {busyId === lead.id
                      ? <RefreshCw size={15} className="animate-spin" aria-hidden="true" />
                      : <MessageCircle size={15} aria-hidden="true" />}
                    Send on WhatsApp
                  </button>
                  <button
                    type="button"
                    className="ghost-btn wa-action-btn"
                    disabled={busyId === lead.id}
                    onClick={() => void handleOpenChat(lead)}
                    aria-label={`Open WhatsApp chat with ${label}`}
                  >
                    <ExternalLink size={15} aria-hidden="true" /> Open chat
                  </button>
                </div>
                {notOptedIn && (
                  <p className="help-text wa-lead-note">
                    This person has not opted in to WhatsApp messages, so sending is off.
                    You can still open a chat and message them yourself.
                  </p>
                )}
                {result && (
                  <p
                    className={result.ok ? 'wa-result ok' : 'wa-result error'}
                    role={result.ok ? 'status' : 'alert'}
                  >
                    {result.ok
                      ? <CheckCircle2 size={14} aria-hidden="true" />
                      : <AlertCircle size={14} aria-hidden="true" />}
                    {result.text}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};

export default WhatsAppLeads;
