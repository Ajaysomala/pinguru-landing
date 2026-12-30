import React, { useCallback, useEffect, useRef, useState } from 'react';
import { MessageCircle, RefreshCw, CheckCircle2, AlertCircle, Save } from 'lucide-react';
import {
  getWhatsAppSettings,
  updateWhatsAppSettings,
  isFeatureUnavailable,
} from './featureApi';

/**
 * WhatsApp handoff settings. Rendered only when the /plans
 * whatsapp_handoff flag is true; a 404 from the endpoint (frontend ahead
 * of backend) asks the parent to hide the section silently.
 */
export const WhatsAppSettingsCard: React.FC<{ onUnavailable?: () => void }> = ({ onUnavailable }) => {
  const onUnavailableRef = useRef(onUnavailable);
  onUnavailableRef.current = onUnavailable;
  const [loaded, setLoaded] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [template, setTemplate] = useState('');
  const [savedSnapshot, setSavedSnapshot] = useState<{ enabled: boolean; template: string } | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedNote, setSavedNote] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const settings = await getWhatsAppSettings();
      setEnabled(settings.enabled);
      setTemplate(settings.default_message_template);
      setSavedSnapshot({ enabled: settings.enabled, template: settings.default_message_template });
      setLoaded(true);
    } catch (err) {
      if (isFeatureUnavailable(err)) {
        onUnavailableRef.current?.();
        return;
      }
      setLoadError(err instanceof Error ? err.message : 'Could not load WhatsApp settings.');
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const isDirty = savedSnapshot !== null
    && (savedSnapshot.enabled !== enabled || savedSnapshot.template !== template);

  const handleSave = async () => {
    if (saving || !loaded) return;
    setSaving(true);
    setSaveError(null);
    setSavedNote(null);
    try {
      const saved = await updateWhatsAppSettings({
        enabled,
        default_message_template: template.trim(),
      });
      setEnabled(saved.enabled);
      setTemplate(saved.default_message_template);
      setSavedSnapshot({ enabled: saved.enabled, template: saved.default_message_template });
      setSavedNote('WhatsApp settings saved.');
    } catch (err) {
      if (isFeatureUnavailable(err)) {
        onUnavailableRef.current?.();
        return;
      }
      setSaveError(err instanceof Error ? err.message : 'Could not save WhatsApp settings. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="wa-settings">
      <div className="wa-settings-head">
        <div>
          <h2 className="wa-settings-title">
            <MessageCircle size={18} aria-hidden="true" /> WhatsApp handoff
          </h2>
          <p className="wa-settings-sub">
            Move hot leads from Instagram DMs to WhatsApp, where closing a sale is easier.
            Leads who opt in appear on your Contacts page, ready to message.
          </p>
        </div>
        {loaded && (
          <span className={`chip ${enabled ? 'wa-chip-ok' : ''}`}>{enabled ? 'On' : 'Off'}</span>
        )}
      </div>

      {!loaded && !loadError && (
        <div role="status" aria-label="Loading WhatsApp settings">
          <div className="skeleton wa-settings-skeleton" />
          <div className="skeleton wa-settings-skeleton short" />
        </div>
      )}

      {loadError && (
        <div className="wa-settings-error" role="alert">
          <AlertCircle size={16} aria-hidden="true" />
          <span>{loadError}</span>
          <button type="button" className="ghost-btn wa-retry-btn" onClick={() => void load()}>
            <RefreshCw size={14} aria-hidden="true" /> Retry
          </button>
        </div>
      )}

      {loaded && (
        <>
          <div className="wa-toggle-row">
            <div>
              <p className="wa-toggle-label" id="wa-enabled-label">Collect WhatsApp leads</p>
              <p className="help-text">
                When on, your automations can ask followers for their WhatsApp number
                and list them for handoff on the Contacts page.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={enabled}
              aria-labelledby="wa-enabled-label"
              className={`wa-switch ${enabled ? 'on' : ''}`}
              onClick={() => { setEnabled((prev) => !prev); setSavedNote(null); }}
            >
              <span />
            </button>
          </div>

          <div className="wa-template-field">
            <label className="label-text" htmlFor="wa-default-template">
              Default WhatsApp message
            </label>
            <textarea
              id="wa-default-template"
              className="input-glass wa-template-input"
              rows={4}
              maxLength={1000}
              placeholder="Hi! Thanks for your interest. Sharing the details you asked for here…"
              value={template}
              onChange={(e) => { setTemplate(e.target.value); setSavedNote(null); }}
              aria-describedby="wa-template-help"
            />
            <p className="help-text" id="wa-template-help">
              This is the first message sent when you tap “Send on WhatsApp” for a lead.
              Keep it short and personal — it lands in their personal chats.
              {' '}{template.length}/1000
            </p>
          </div>

          {saveError && (
            <p className="error-text wa-save-error" role="alert">
              <AlertCircle size={14} aria-hidden="true" /> {saveError}
            </p>
          )}
          {savedNote && !isDirty && (
            <p className="wa-saved-note" role="status">
              <CheckCircle2 size={14} aria-hidden="true" /> {savedNote}
            </p>
          )}

          <div className="wa-settings-actions">
            <button
              type="button"
              className="neon-btn wa-save-btn"
              disabled={saving || !isDirty}
              onClick={() => void handleSave()}
            >
              {saving
                ? <RefreshCw size={15} className="animate-spin" aria-hidden="true" />
                : <Save size={15} aria-hidden="true" />}
              {saving ? 'Saving…' : isDirty ? 'Save WhatsApp settings' : 'Saved'}
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default WhatsAppSettingsCard;
