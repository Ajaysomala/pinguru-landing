import React, { useState } from 'react';
import { Send, RefreshCw, Sparkles, CheckCircle2 } from 'lucide-react';
import type { Rule } from '../../lib/types';
import '../../styles/dashboard.css';

interface TriggerSimulatorProps {
  rules?: Rule[];
  instagramUsername?: string;
}

/**
 * Demo phone mockup: type a keyword (the word people comment or DM)
 * and see which of your active flows would reply. Nothing is sent
 * to Instagram — matching happens locally against your real rules.
 */
export const TriggerSimulator: React.FC<TriggerSimulatorProps> = ({
  rules = [],
  instagramUsername = 'yourbrand',
}) => {
  const [messages, setMessages] = useState<Array<{ sender: 'user' | 'bot'; text: string; timestamp: string }>>([
    {
      sender: 'user',
      text: 'START',
      timestamp: 'Just now',
    },
    {
      sender: 'bot',
      text: 'Welcome! This demo lets you test how PinGuru will reply to real Instagram messages. Try one of your keywords below.',
      timestamp: 'Just now',
    },
  ]);

  const [inputVal, setInputVal] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [lastMatchResult, setLastMatchResult] = useState<string | null>(null);

  const activeRules = rules.filter((r) => r.is_active);

  const handleSend = () => {
    const text = inputVal.trim();
    if (!text) return;

    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMsg = { sender: 'user' as const, text, timestamp: time };
    setMessages((prev) => [...prev, userMsg]);
    setInputVal('');
    setIsTyping(true);

    setTimeout(() => {
      setIsTyping(false);
      const normalized = text.toLowerCase();
      const matched = activeRules.find((r) =>
        (r.keywords || []).some((kw) => normalized.includes(kw.toLowerCase().trim()))
      );

      if (matched) {
        setLastMatchResult(`Matched your flow: "${matched.name}"`);
        setMessages((prev) => [
          ...prev,
          {
            sender: 'bot',
            text: matched.response_template || 'Automated response dispatched!',
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
      } else {
        setLastMatchResult(null);
        setMessages((prev) => [
          ...prev,
          {
            sender: 'bot',
            text: `(No active flow matched "${text}". Try one of your active keywords.)`,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
      }
    }, 450);
  };

  const handleQuickKeyword = (kw: string) => {
    setInputVal(kw);
  };

  const handleResetChat = () => {
    setMessages([]);
    setLastMatchResult(null);
  };

  const activeKeywords = activeRules
    .flatMap((a) => a.keywords || [])
    .slice(0, 6);

  return (
    <div className="pgc-sim-wrap">
      <div className="pgc-sim">
        <div className="pgc-sim-screen">
          <div className="pgc-sim-notch" aria-hidden="true">
            <span />
            <span />
          </div>

          {/* Instagram-style header */}
          <div className="pgc-sim-head">
            <div className="pgc-sim-user">
              <div className="pgc-sim-avatar" aria-hidden="true">
                <div>PG</div>
              </div>
              <div style={{ minWidth: 0 }}>
                <div className="pgc-sim-name">@{instagramUsername}</div>
                <div className="pgc-sim-sub">Instagram DM demo — nothing is sent</div>
              </div>
            </div>
            <span className="chip" aria-label="Demo preview">Demo</span>
            <button type="button" onClick={handleResetChat} className="pgc-sim-reset">
              <RefreshCw size={14} />
              <span>Reset</span>
            </button>
          </div>

          {/* Quick keywords from real active flows */}
          {activeKeywords.length > 0 && (
            <div className="pgc-sim-kws">
              <span className="pgc-sim-kws-label">Your keywords:</span>
              {activeKeywords.map((kw) => (
                <button
                  key={kw}
                  type="button"
                  onClick={() => handleQuickKeyword(kw)}
                  className="pgc-sim-kw"
                >
                  {kw}
                </button>
              ))}
            </div>
          )}

          {/* Chat body */}
          <div className="pgc-sim-chat" aria-live="polite">
            {messages.length === 0 ? (
              <div className="pgc-sim-empty">
                <Sparkles size={26} aria-hidden="true" />
                <p style={{ margin: 0 }}>
                  Type a keyword below — the word people comment or DM you —
                  to see which flow would reply.
                </p>
              </div>
            ) : (
              messages.map((m, idx) => (
                <div key={idx} className={`pgc-sim-msg ${m.sender}`}>
                  <div className="pgc-sim-bubble">{m.text}</div>
                  <span className="pgc-sim-time">{m.timestamp}</span>
                </div>
              ))
            )}

            {isTyping && (
              <div className="pgc-sim-typing" aria-label="PinGuru is typing">
                <span />
                <span />
                <span />
              </div>
            )}
          </div>

          {lastMatchResult && (
            <div className="pgc-sim-match" role="status">
              <CheckCircle2 size={15} style={{ flexShrink: 0 }} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{lastMatchResult}</span>
            </div>
          )}

          {/* Input bar */}
          <div className="pgc-sim-inputbar">
            <input
              type="text"
              aria-label="Test message"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Type a keyword, e.g. LINK"
              className="input-glass"
            />
            <button
              type="button"
              aria-label="Send test message"
              onClick={handleSend}
              disabled={!inputVal.trim()}
              className="neon-btn pgc-sim-send"
            >
              <Send size={17} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TriggerSimulator;
