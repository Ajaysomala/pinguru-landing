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
    a: 'Yes! We can guide you through rule setup, trigger mapping, and response templates while staying within Meta policy limits.' },
  { q: 'How do I request data deletion?',
    a: 'Follow the steps on our Data Deletion page (pinguru.me/data-deletion): disconnect Instagram from the Connect page, then email support from your account address to delete your account and data.' },
  { q: 'Why are my automations not triggering?',
    a: 'Check that your Instagram account is connected and your token is valid (Dashboard → Instagram card). Also verify your rule is set to Active.' },
  { q: 'Is PinGuru compliant with Meta policies?',
    a: 'PinGuru is built around Meta Platform Policy — including the 24-hour messaging window, rate limits, and data deletion requirements. Your message content still needs to stay honest and policy-friendly.' },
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
    title: 'Policy & compliance',
    desc: 'Meta-compliant automation guidance and your rights.',
    action: (
      <div className="support-link-stack">
        <Link to="/privacy">Privacy Policy <ArrowRight size={13} aria-hidden="true" /></Link>
        <Link to="/refund-policy">Refund Policy <ArrowRight size={13} aria-hidden="true" /></Link>
        <Link to="/data-deletion">Data Deletion <ArrowRight size={13} aria-hidden="true" /></Link>
      </div>
    ),
  },
];

const quickLinks = [
  { label: 'Create an automation flow', hint: 'Keyword → automatic DM', href: '/rules', icon: <Zap size={17} aria-hidden="true" />, tone: 'violet' },
  { label: 'Connect Instagram', hint: 'Fix a disconnected account', href: '/connect', icon: <MessageSquare size={17} aria-hidden="true" />, tone: 'pink' },
  { label: 'Billing & plans', hint: 'Upgrade, cancel or refund', href: '/billing', icon: <CreditCard size={17} aria-hidden="true" />, tone: 'cyan' },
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
      <p className="support-kicker"><LifeBuoy size={14} aria-hidden="true" /> Support Center</p>
      <h1 className="page-title support-title">Get help <span className="gradient-text lp-gradient">quickly</span></h1>
      <p className="page-subtitle support-subtitle">
        Find answers, contact support, and resolve account or automation
        issues without delay.
      </p>
      <div className="support-hero-actions">
        <a href={`mailto:${SUPPORT_EMAIL}?subject=PinGuru%20Support%20Request`} className="neon-btn lp-btn-primary">
          <Mail size={16} aria-hidden="true" /> Email support
        </a>
        <Link to="/contact" className="ghost-btn lp-btn-ghost">
          Contact options <ArrowRight size={15} aria-hidden="true" />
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
      <h2>Quick access</h2>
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

    <section className="support-section">
      <h2>Frequently asked questions</h2>
      <div className="support-faq-list">
        {faqs.map((item, i) => <FaqItem key={item.q} {...item} index={i} />)}
      </div>
    </section>

    <section className="glass-strong lp-glass-strong support-cta">
      <h2>Still stuck? We&apos;ve got you.</h2>
      <p>Send us your account email and issue details — we&apos;ll unblock you fast.</p>
      <div className="support-cta-actions">
        <a href={`mailto:${SUPPORT_EMAIL}?subject=PinGuru%20Support%20Request`} className="neon-btn lp-btn-primary">
          <Mail size={16} aria-hidden="true" /> Contact support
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
