import React, { useState } from 'react';
import { Send, RefreshCw, CheckCircle2 } from 'lucide-react';
import type { Rule } from '../../lib/types';
import PinGuruMark from '../PinGuruMark';
import '../../styles/dashboard.css';

interface TriggerSimulatorProps {
  rules?: Rule[];
  instagramUsername?: string;
}

/**
 * Demo phone: type a word (what people comment or DM) and see which
 * of your automations that are on would reply. Nothing is sent to
 * Instagram — matching happens locally against your real automations.
 */
export const TriggerSimulator: React.FC<TriggerSimulatorProps> = ({
  rules = [],
  instagramUsername = 'yourbrand',
}) => {
  const [messages, setMessages] = useState<Array<{ sender: 'user' | 'bot'; text: string; timestamp: string }>>([
    { sender: 'user', text: 'START', timestamp: 'Just now' },
    {
      sender: 'bot',
      text: 'This demo shows how PinGuru will reply to real Instagram messages. Try one of your words below.',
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
    setMessages((prev) => [...prev, { sender: 'user', text, timestamp: time }]);
    setInputVal('');
    setIsTyping(true);

    setTimeout(() => {
      setIsTyping(false);
      const normalized = text.toLowerCase();
      const matched = activeRules.find((r) =>
        (r.keywords || []).some((kw) => normalized.includes(kw.toLowerCase().trim())),
      );
      if (matched) {
        setLastMatchResult(`Matched your automation: "${matched.name}"`);
        setMessages((prev) => [
          ...prev,
          {
            sender: 'bot',
            text: matched.response_template || 'Your DM would be sent now.',
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
      } else {
        setLastMatchResult(null);
        setMessages((prev) => [
          ...prev,
          {
            sender: 'bot',
            text: `(No automation that is on matched "${text}". Try one of your words.)`,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
      }
    }, 450);
  };

  const handleResetChat = () => {
    setMessages([]);
    setLastMatchResult(null);
  };

  const activeKeywords = activeRules.flatMap((a) => a.keywords || []).slice(0, 6);

  return (
    <div className="pg-sim">
      <div className="pg-sim-head">
        <PinGuruMark size={44} />
        <div className="pg-sim-head-copy">
          <span className="pg-sim-name">@{instagramUsername}</span>
          <span className="pg-sim-sub">Instagram DM demo. Nothing is sent.</span>
        </div>
        <span className="pg-sim-demo">Demo</span>
        <button type="button" onClick={handleResetChat} className="pg-sim-reset">
          <RefreshCw size={15} aria-hidden="true" />
          <span>Reset</span>
        </button>
      </div>

      {activeKeywords.length > 0 && (
        <div className="pg-sim-words">
          <span>Your words:</span>
          {activeKeywords.map((kw) => (
            <button key={kw} type="button" onClick={() => setInputVal(kw)} className="pg-sim-word">
              {kw}
            </button>
          ))}
        </div>
      )}

      <div className="pg-sim-chat" aria-live="polite">
        {messages.length === 0 ? (
          <p className="pg-sim-empty">
            Type a word below — the word people comment or DM you — to see
            which automation would reply.
          </p>
        ) : (
          messages.map((m, idx) => (
            <div key={idx} className={`pg-sim-msg is-${m.sender}`}>
              <div className="pg-sim-bubble">{m.text}</div>
              <span className="pg-sim-time">{m.timestamp}</span>
            </div>
          ))
        )}
        {isTyping && (
          <div className="pg-sim-typing" aria-label="PinGuru is typing">
            <span />
            <span />
            <span />
          </div>
        )}
      </div>

      {lastMatchResult && (
        <p className="pg-sim-match" role="status">
          <CheckCircle2 size={16} aria-hidden="true" />
          <span>{lastMatchResult}</span>
        </p>
      )}

      <div className="pg-sim-inputbar">
        <label className="sr-only" htmlFor="pg-sim-input">Test message</label>
        <input
          id="pg-sim-input"
          type="text"
          value={inputVal}
          onChange={(e) => setInputVal(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          placeholder="Type a word, e.g. LINK"
        />
        <button
          type="button"
          aria-label="Send test message"
          onClick={handleSend}
          disabled={!inputVal.trim()}
          className="pg-sim-send"
        >
          <Send size={18} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};

export default TriggerSimulator;
