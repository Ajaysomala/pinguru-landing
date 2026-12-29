import React, { useState } from 'react';
import { ArrowRight, CreditCard, LifeBuoy, Mail, Send, ShieldCheck, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { LegalShell } from '../components/legal/LegalShell';
import { LEGAL_EMAIL, SUPPORT_EMAIL } from '../lib/links';

const LAST_UPDATED = 'October 11, 2026';

const TOPICS = [
  'Account & sign-in help',
  'Instagram connection',
  'DM automation setup',
  'Billing & refunds',
  'Privacy & data deletion',
  'Something else',
];

const ContactForm: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState(TOPICS[0]);
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [statusMessage, setStatusMessage] = useState('');

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setStatus('error');
      setStatusMessage('Please enter a valid email address so we can reply to you.');
      return;
    }
    if (!message.trim()) {
      setStatus('error');
      setStatusMessage('Please write a short message describing what you need help with.');
      return;
    }
    // No contact-form backend: compose the email in the visitor's own mail
    // app instead of pretending the message was sent from here.
    const subject = `PinGuru support — ${topic}`;
    const body = [
      name.trim() ? `Name: ${name.trim()}` : null,
      `Reply to: ${email.trim()}`,
      '',
      message.trim(),
    ].filter(Boolean).join('\n');
    setStatus('success');
    setStatusMessage('Opening your email app with the message pre-filled — press send there and we will reply within 24 hours on weekdays.');
    window.location.href = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  return (
    <form className="contact-form" onSubmit={handleSubmit} noValidate>
      <div className="contact-form-grid">
        <div className="contact-field">
          <label htmlFor="contact-name">Your name <span aria-hidden="true">(optional)</span></label>
          <input
            id="contact-name"
            type="text"
            className="input-glass lp-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
            placeholder="Priya Sharma"
          />
        </div>
        <div className="contact-field">
          <label htmlFor="contact-email">Account email</label>
          <input
            id="contact-email"
            type="email"
            className="input-glass lp-input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            placeholder="you@email.com"
            required
          />
        </div>
      </div>
      <div className="contact-field">
        <label htmlFor="contact-topic">What is this about?</label>
        <select
          id="contact-topic"
          className="input-glass lp-input"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
        >
          {TOPICS.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>
      <div className="contact-field">
        <label htmlFor="contact-message">Message</label>
        <textarea
          id="contact-message"
          className="input-glass lp-input"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Tell us what happened. Include your Instagram handle if it is about your automations."
          required
        />
      </div>
      <p className="contact-form-note">
        Submitting opens your email app addressed to {SUPPORT_EMAIL} with this
        message pre-filled. Nothing is sent until you press send there.
      </p>
      {statusMessage && (
        <p className={`contact-form-status ${status}`} role="status" aria-live="polite">
          {statusMessage}
        </p>
      )}
      <div>
        <button type="submit" className="neon-btn lp-btn-primary">
          <Send size={15} aria-hidden="true" /> Write to support
        </button>
      </div>
    </form>
  );
};

const ContactPage: React.FC = () => (
  <LegalShell
    icon={<Mail size={24} />}
    title="Contact"
    lastUpdated={LAST_UPDATED}
    intro="How to reach PinGuru for support, billing, privacy and grievances."
  >
    <section className="legal-section">
      <h2>1. Fastest paths</h2>
      <p>Pick the path that matches your problem — most answers are already written down.</p>
      <div className="contact-paths">
        <Link to="/support" className="glass glass-hover lp-card contact-path">
          <LifeBuoy size={20} aria-hidden="true" />
          <strong>Support Center</strong>
          <span>Setup guides, troubleshooting and common questions.</span>
        </Link>
        <Link to="/refund-policy" className="glass glass-hover lp-card contact-path">
          <CreditCard size={20} aria-hidden="true" />
          <strong>Billing &amp; refunds</strong>
          <span>Plan questions, cancellations and the 7-day refund window.</span>
        </Link>
        <Link to="/data-deletion" className="glass glass-hover lp-card contact-path">
          <Trash2 size={20} aria-hidden="true" />
          <strong>Delete my data</strong>
          <span>Disconnect Instagram and delete your account and data.</span>
        </Link>
      </div>
    </section>

    <section className="legal-section">
      <h2>2. Message support</h2>
      <p>Email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> for help with your account, Instagram connection, automations or billing.</p>
      <p>Include your account email, your Instagram handle and a short description of the problem. Screenshots help.</p>
      <ContactForm />
    </section>

    <section className="legal-section">
      <h2>3. Response time</h2>
      <p>We usually reply within 24 hours on weekdays. Sign-in and billing problems are handled first.</p>
      <p>Common questions are answered in the <Link to="/support">Support Center</Link>.</p>
    </section>

    <section className="legal-section">
      <h2>4. Privacy and data deletion</h2>
      <p>To delete your data, follow the steps on the <Link to="/data-deletion">Data Deletion</Link> page. For other privacy questions, email <a href={`mailto:${LEGAL_EMAIL}`}>{LEGAL_EMAIL}</a>.</p>
    </section>

    <section className="legal-section">
      <h2>5. Grievance officer</h2>
      <p>If you have a complaint about the service or how we handle your personal data, write to our Grievance Officer at <a href={`mailto:${LEGAL_EMAIL}`}>{LEGAL_EMAIL}</a> with the subject &quot;Grievance&quot;. Include your account email and a description of the issue.</p>
      <p>
        <ShieldCheck size={15} aria-hidden="true" />{' '}
        Prefer email directly? <a href={`mailto:${LEGAL_EMAIL}?subject=Grievance`}>Write to the Grievance Officer <ArrowRight size={13} aria-hidden="true" /></a>
      </p>
    </section>
  </LegalShell>
);

export default ContactPage;
