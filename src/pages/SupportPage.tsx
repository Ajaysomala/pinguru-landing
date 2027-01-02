import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Mail, LifeBuoy, ArrowRight, ShieldCheck, Clock3,
  ChevronDown, MessageSquare, BookOpen, Zap, CreditCard,
  CheckCircle, Trash2, Settings,
} from 'lucide-react';
import { SUPPORT_EMAIL } from '../lib/links';
import { BuiltByCard } from '../components/BuiltByCard';
import '../styles/landing.css';
import '../styles/support.css';

const faqs = [
  { q: 'How fast can I get help?',
    a: 'We typically respond within 24 hours on weekdays. Billing and account access issues are prioritized and handled faster.' },
  { q: 'What should I include in a support request?',
    a: 'Share your account email, Instagram handle, a brief issue summary, and screenshots if possible. This helps us resolve issues much faster.' },
  { q: 'Can you help with DM automation setup?',
    a: 'Yes. We can guide you through setting up an automation, choosing your word, and writing the DM, while staying within Meta policy limits.' },
  { q: 'How do I request data deletion?',
    a: 'Follow the steps on our Data Deletion page (pinguru.me/data-deletion): disconnect Instagram from the Connect page, then email support from your account address to delete your account and data.' },
  { q: 'Why are my automations not replying?',
    a: 'Check that your Instagram account is connected on the Connect page, and that the automation is turned on.' },
  { q: 'Is PinGuru compliant with Meta policies?',
    a: 'PinGuru is built around Meta Platform Policy — including the 24-hour messaging window, rate limits, and data deletion requirements. Your message content still needs to stay honest and policy-friendly.' },
  // Moved from the landing page FAQ (same answers, plain wording).
  { q: 'What exactly is a “word” and an “automation”?',
    a: 'A word is what people comment or DM you — like LINK, price or guide. An automation is your automatic reply setup: “when someone comments LINK, send them this DM”. You write it once; PinGuru sends it every time.' },
  { q: 'Will this get my Instagram account banned?',
    a: 'PinGuru is built around Meta’s platform rules: it only replies to people who interacted with you first (comment, DM or story mention), respects the 24-hour messaging window and rate limits, and never sends unsolicited bulk DMs. You stay responsible for keeping your message content honest and policy-friendly.' },
  { q: 'What is ask to follow first?',
    a: 'It’s an optional step that asks someone to follow your account before your link or offer is sent. It turns commenters from a viral reel into followers first, then delivers what you promised.' },
  { q: 'Does it understand Hinglish and Indian languages?',
    a: 'Yes — Hinglish matching understands comments like “bhai link bhejo” or “price kya hai”, not just exact English words. Telugu, Tamil, Kannada and Malayalam matching (native script and Roman typing) is rolling out for Pro.' },
  { q: 'What do I need to get started?',
    a: 'An Instagram Business or Creator account and a free PinGuru account. Connect Instagram with Meta’s official login, create your first automation, and post. No credit card and no code needed.' },
  { q: 'Can I collect phone numbers or emails?',
    a: 'Yes. Lead capture asks for a phone number or email inside the DM and saves the answer to your PinGuru people, so you can follow up outside Instagram too.' },
];

const contactCards = [
  {
    icon: <Mail size={19} aria-hidden="true" />,
    tone: 'violet',
    title: 'Email support',
    desc: 'Best for account, billing, and policy questions.',
    action: (
      <a href={`mailto:${SUPPORT_EMAIL}`} className="support-card-link">
        {SUPPORT_EMAIL} <ArrowRight size={14} aria-hidden="true" />
      </a>
    ),
  },
  {
    icon: <Clock3 size={19} aria-hidden="true" />,
    tone: 'green',
    title: 'Response time',
    desc: 'Usually within 24 hours on weekdays.',
    action: (
      <div className="support-response-note">
        <div><CheckCircle size={14} aria-hidden="true" /> Priority for login &amp; billing</div>
        <span>Normal queue within 24 hours</span>
      </div>
    ),
  },
  {
    icon: <ShieldCheck size={19} aria-hidden="true" />,
    tone: 'pink',
    title: 'Policy and compliance',
    desc: 'Meta-compliant automation guidance and your rights.',
    action: (
      <div className="support-link-stack">
        <Link to="/privacy">Privacy policy <ArrowRight size={13} aria-hidden="true" /></Link>
        <Link to="/refund-policy">Refund policy <ArrowRight size={13} aria-hidden="true" /></Link>
        <Link to="/data-deletion">Data deletion <ArrowRight size={13} aria-hidden="true" /></Link>
      </div>
    ),
  },
];

const quickLinks = [
  { label: 'Create an automation', hint: 'A word in, a DM out', href: '/rules', icon: <Zap size={17} aria-hidden="true" />, tone: 'violet' },
  { label: 'Connect Instagram', hint: 'Fix a disconnected account', href: '/connect', icon: <MessageSquare size={17} aria-hidden="true" />, tone: 'pink' },
  { label: 'Plan and billing', hint: 'Move plans, cancel or refund', href: '/billing', icon: <CreditCard size={17} aria-hidden="true" />, tone: 'cyan' },
  { label: 'Account settings', hint: 'Profile and preferences', href: '/settings', icon: <Settings size={17} aria-hidden="true" />, tone: 'violet' },
  { label: 'Delete my data', hint: 'Disconnect and erase everything', href: '/data-deletion', icon: <Trash2 size={17} aria-hidden="true" />, tone: 'pink' },
  { label: 'Read the blog', hint: 'Guides in plain language', href: '/blog', icon: <BookOpen size={17} aria-hidden="true" />, tone: 'cyan' },
];

const FaqItem: React.FC<{ q: string; a: string; index: number }> = ({ q, a, index }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className={`glass lp-card support-faq-item ${open ? 'open' : ''}`}>
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={`support-faq-panel-${index}`}
          id={`support-faq-button-${index}`}
          onClick={() => setOpen((p) => !p)}
          className="support-faq-trigger"
        >
          <span>{q}</span>
          <ChevronDown size={19} aria-hidden="true" className="support-faq-chevron" />
        </button>
      </h3>
      {open && (
        <div
          className="support-faq-answer"
          id={`support-faq-panel-${index}`}
          role="region"
          aria-labelledby={`support-faq-button-${index}`}
        >
          <p>{a}</p>
        </div>
      )}
    </div>
  );
};

const SupportPage: React.FC = () => (
  <div className="page-shell support-page">
    <section className="glass-strong lp-glass-strong support-hero">
      <p className="support-kicker"><LifeBuoy size={14} aria-hidden="true" /> Support</p>
      <h1 className="page-title support-title">How can we help?</h1>
      <p className="page-subtitle support-subtitle">
Answers first. A person if you still need one.
      </p>
      <div className="support-hero-actions">
        <a href={`mailto:${SUPPORT_EMAIL}?subject=PinGuru%20Support%20Request`} className="neon-btn lp-btn-primary">
          <Mail size={16} aria-hidden="true" /> Email support
        </a>
        <Link to="/contact" className="ghost-btn lp-btn-ghost">
          Contact us <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>
    </section>

    <section className="support-contact-grid" aria-label="Ways to get help">
      {contactCards.map((card) => (
        <article key={card.title} className="glass glass-hover lp-card support-contact-card">
          <span className={`support-card-icon ${card.tone}`}>{card.icon}</span>
          <h2>{card.title}</h2>
          <p>{card.desc}</p>
          {card.action}
        </article>
      ))}
    </section>

    <section className="support-section">
      <h2>Go straight there</h2>
      <div className="support-quick-grid">
        {quickLinks.map((item) => (
          <Link key={item.href} to={item.href} className={`glass glass-hover lp-card support-quick-link ${item.tone}`}>
            <span className="support-quick-icon">{item.icon}</span>
            <span className="support-quick-text">
              <strong>{item.label}</strong>
              <small>{item.hint}</small>
            </span>
            <ArrowRight size={16} aria-hidden="true" className="support-quick-arrow" />
          </Link>
        ))}
      </div>
    </section>

    <section className="support-section" id="faq">
      <h2>Questions people ask</h2>
      <div className="support-faq-list">
        {faqs.map((item, i) => <FaqItem key={item.q} {...item} index={i} />)}
      </div>
    </section>

    <section className="glass-strong lp-glass-strong support-cta">
      <h2>Still stuck?</h2>
      <p>Email us your account email and what happened. We reply within 24 hours on weekdays.</p>
      <div className="support-cta-actions">
        <a href={`mailto:${SUPPORT_EMAIL}?subject=PinGuru%20Support%20Request`} className="neon-btn lp-btn-primary">
          <Mail size={16} aria-hidden="true" /> Email support
        </a>
        <Link to="/settings" className="ghost-btn lp-btn-ghost">
          Account settings
        </Link>
      </div>
    </section>

    <BuiltByCard />
  </div>
);

export default SupportPage;
