import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Zap, ShieldCheck, BarChart2, MessageSquare, MessageCircle,
  Check, CheckCheck, ArrowRight, Instagram, ChevronDown,
  Menu, X, BookOpen, Mail, Github, Globe, Linkedin,
  Sparkles, Clock, UserPlus, Languages, RotateCcw, Send,
  BadgeCheck, MousePointerClick, AtSign,
} from 'lucide-react';
import { EXTERNAL_LINK_PROPS, SOCIAL_LINKS, SUPPORT_EMAIL } from '../lib/links';
import { getPlans } from '../lib/api';
import PinGuruMark from '../components/PinGuruMark';
import { fetchPlanFlags } from '../components/automations/featureApi';
import '../styles/landing.css';

/* Restored pre-clear landing structure (hero, demo, trust strip,
   how-it-works, features, languages, WhatsApp, pricing, blog, FAQ,
   final CTA, footer + honest mailto newsletter) in the clear flat
   light theme with the new logo. Light only: no theme toggle.
   WhatsApp/multilingual copy is feature-detected from /plans flags
   (featureApi) exactly like the app pages; Hinglish is a Pro feature. */

/* ── Scroll reveal ─────────────────────────────────────────────────────────
   Uses the shared .reveal class (Agent A / base.css); JS only adds
   .is-visible. Reduced motion (or no IntersectionObserver) = visible. */
const Reveal: React.FC<{
  children: React.ReactNode;
  className?: string;
  delay?: number;
}> = ({ children, className = '', delay = 0 }) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(
    () => typeof window !== 'undefined'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  useEffect(() => {
    if (visible) return;
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      }),
      { threshold: 0.08, rootMargin: '0px 0px -6% 0px' },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [visible]);

  return (
    <div
      ref={ref}
      className={`reveal ${visible ? 'is-visible' : ''} ${className}`}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </div>
  );
};

/* ── Navbar ─────────────────────────────────────────────────────────────── */
const NAV_LINKS = [
  { href: '#features', label: 'Features' },
  { href: '#how-it-works', label: 'How it works' },
  { href: '#languages', label: 'Languages' },
  { href: '#pricing', label: 'Pricing' },
  { href: '#faq', label: 'FAQ' },
];

const Navbar: React.FC = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <nav className={`landing-nav ${scrolled ? 'scrolled' : ''}`} aria-label="Main">
      <div className="landing-nav-inner glass lp-nav-glass">
        <Link to="/" className="landing-nav-logo" aria-label="PinGuru home">
          <PinGuruMark size={38} />
          <span className="landing-nav-logo-text">PinGuru</span>
        </Link>

        <div className="landing-nav-links">
          {NAV_LINKS.map((l) => (
            <a key={l.href} href={l.href} className="landing-nav-link">{l.label}</a>
          ))}
          <Link to="/blog" className="landing-nav-link">Blog</Link>
          <Link to="/support" className="landing-nav-link">Support</Link>
        </div>

        <div className="landing-nav-ctas">
          <Link to="/login" className="landing-nav-link">Log in</Link>
          <Link to="/register" className="neon-btn lp-btn-primary lp-btn-sm">
            Get started free <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>

        <button
          type="button"
          className="landing-hamburger"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          aria-controls="landing-mobile-menu"
        >
          {menuOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
        </button>
      </div>

      <div id="landing-mobile-menu" className={`landing-mobile-menu glass lp-nav-glass ${menuOpen ? 'open' : ''}`}>
        {NAV_LINKS.map((l) => (
          <a key={l.href} href={l.href} className="mobile-nav-link" onClick={() => setMenuOpen(false)}>{l.label}</a>
        ))}
        <Link to="/blog" className="mobile-nav-link" onClick={() => setMenuOpen(false)}>Blog</Link>
        <Link to="/support" className="mobile-nav-link" onClick={() => setMenuOpen(false)}>Support</Link>
        <div className="mobile-nav-divider" />
        <Link to="/login" className="mobile-nav-link" onClick={() => setMenuOpen(false)}>Log in</Link>
        <Link
          to="/register"
          className="neon-btn lp-btn-primary lp-btn-block"
          onClick={() => setMenuOpen(false)}
        >
          Get started free
        </Link>
      </div>
    </nav>
  );
};

/* ── Live-feeling DM automation demo ────────────────────────────────────── */
type Scenario = {
  id: string;
  chip: string;
  commenter: string;
  comment: string;
  matched: string;
  dm: string;
  followUp?: string;
};

const SCENARIOS: Scenario[] = [
  {
    id: 'link',
    chip: 'Comment “LINK”',
    commenter: '@priya.creates',
    comment: 'LINK',
    matched: 'Keyword “LINK” matched',
    dm: 'Hi Priya! Here’s the link you asked for 👇\nyourstore.in/new-drop',
    followUp: 'Want offers on WhatsApp too? Reply with your number.',
  },
  {
    id: 'hinglish',
    chip: '“bhai link bhejo”',
    commenter: '@rohan.fits',
    comment: 'bhai link bhejo please 🙏',
    matched: 'Hinglish match — “link bhejo” understood',
    dm: 'Bhai, ye raha link 👇\nyourstore.in/new-drop\nKoi doubt ho toh yahin reply kar dena!',
  },
  {
    id: 'price',
    chip: 'DM “price”',
    commenter: '@sneha.styles',
    comment: 'price?',
    matched: 'Keyword “price” matched',
    dm: 'Hi Sneha! It’s ₹999, with free delivery across India.\nOrder here: yourstore.in/item',
    followUp: 'Share your email and we’ll send the full price list.',
  },
];

const DemoSimulator: React.FC = () => {
  const [scenarioId, setScenarioId] = useState(SCENARIOS[0].id);
  const [step, setStep] = useState(0); // 0 comment, 1 matched, 2 typing, 3 DM, 4 follow-up
  const [runId, setRunId] = useState(0);
  const reduced = useRef(
    typeof window !== 'undefined'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const scenario = SCENARIOS.find((s) => s.id === scenarioId) ?? SCENARIOS[0];
  const lastStep = scenario.followUp ? 4 : 3;

  useEffect(() => {
    if (reduced.current) {
      setStep(lastStep);
      return;
    }
    setStep(0);
    const timers = [650, 1350, 2150, 3050].map((ms, i) =>
      window.setTimeout(() => setStep(i + 1), ms));
    return () => timers.forEach((t) => window.clearTimeout(t));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scenarioId, runId]);

  const status = step >= 3
    ? `Demo: ${scenario.matched}. DM delivered automatically.`
    : `Demo playing: a follower comments ${scenario.comment}.`;

  return (
    <div className="lp-demo">
      <div className="lp-demo-chips" role="group" aria-label="Try a demo scenario">
        {SCENARIOS.map((s) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={s.id === scenarioId}
            className={`chip lp-chip ${s.id === scenarioId ? 'chip-active lp-chip-active' : ''}`}
            onClick={() => setScenarioId(s.id)}
          >
            {s.chip}
          </button>
        ))}
        <button
          type="button"
          className="chip lp-chip lp-chip-replay"
          onClick={() => setRunId((n) => n + 1)}
          aria-label="Replay demo"
        >
          <RotateCcw size={14} aria-hidden="true" /> Replay
        </button>
      </div>

      <p className="lp-sr-only" role="status" aria-live="polite">{status}</p>

      <div className="lp-phone glass-strong lp-glass-strong" aria-hidden="true">
        <div className="lp-phone-notch" />
        <div className="lp-phone-head">
          <span className="lp-avatar lp-avatar-brand"><PinGuruMark size={34} /></span>
          <span className="lp-phone-head-text">
            <strong>@yourbrand</strong>
            <small><span className="lp-live-dot" /> Automation on</small>
          </span>
          <Instagram size={18} className="lp-phone-head-icon" />
        </div>

        <div className="lp-phone-body">
          <div className="lp-comment-row lp-anim-in" key={`${scenario.id}-${runId}`}>
            <span className="lp-avatar">{scenario.commenter.slice(1, 3).toUpperCase()}</span>
            <div className="lp-comment">
              <strong>{scenario.commenter}</strong>
              <span>{scenario.comment}</span>
            </div>
          </div>

          {step >= 1 && (
            <div className="lp-match-pill lp-anim-in">
              <Zap size={13} /> {scenario.matched}
            </div>
          )}

          {step === 2 && (
            <div className="lp-typing lp-anim-in">
              <span /><span /><span />
            </div>
          )}

          {step >= 3 && (
            <div className="lp-dm lp-anim-in">
              {scenario.dm.split('\n').map((line) => (
                <span key={line} className="lp-dm-line">{line}</span>
              ))}
              <span className="lp-dm-meta">Delivered instantly <CheckCheck size={13} /></span>
            </div>
          )}

          {step >= 4 && scenario.followUp && (
            <div className="lp-dm lp-dm-soft lp-anim-in">
              <span className="lp-dm-line">{scenario.followUp}</span>
              <span className="lp-dm-meta">Lead capture — saved to your contacts</span>
            </div>
          )}
        </div>

        <div className="lp-phone-foot">
          <span className="lp-phone-input">Message…</span>
          <Send size={16} />
        </div>
      </div>

      <div className="lp-demo-badges" aria-hidden="true">
        <span className="glass lp-float-badge"><span className="lp-live-dot" /> DM sent — no manual reply</span>
        <span className="glass lp-float-badge"><UserPlus size={14} /> Follow-gate ready</span>
      </div>
    </div>
  );
};

/* ── Hero ───────────────────────────────────────────────────────────────── */
const Hero: React.FC = () => (
  <section className="lp-hero">
    <div className="page-shell lp-shell lp-hero-grid">
      <div className="lp-hero-copy">
        <p className="chip lp-chip lp-hero-badge">
          <Instagram size={14} aria-hidden="true" /> Instagram DM automation for Indian creators &amp; brands
        </p>
        <h1 className="lp-hero-title">
          They comment <span className="gradient-text lp-gradient">“LINK”.</span>
          <br />
          PinGuru sends the DM.
        </h1>
        <p className="lp-hero-desc">
          Post your reel, ask people to comment a keyword — the word they type,
          like <strong>LINK</strong> or <strong>price</strong> — and PinGuru instantly DMs them your
          link, price or offer. Even when they type it the way India actually
          types: <em>“bhai link bhejo”</em>.
        </p>
        <div className="lp-hero-actions">
          <Link to="/register" className="neon-btn lp-btn-primary">
            Start free <ArrowRight size={16} aria-hidden="true" />
          </Link>
          <a href="#how-it-works" className="ghost-btn lp-btn-ghost">
            See how it works <ChevronDown size={15} aria-hidden="true" />
          </a>
        </div>
        <ul className="lp-hero-trust">
          <li><ShieldCheck size={15} aria-hidden="true" /> Built around Meta’s messaging rules</li>
          <li><BadgeCheck size={15} aria-hidden="true" /> No credit card to start</li>
          <li><Clock size={15} aria-hidden="true" /> Set up in minutes, no code</li>
        </ul>
      </div>
      <DemoSimulator />
    </div>
  </section>
);

/* ── Trust strip (honest proof, no invented numbers) ────────────────────── */
const TRUST = [
  { icon: <MousePointerClick size={18} aria-hidden="true" />, title: 'Comment → DM, automatically', desc: 'Every matching comment gets your link in their inbox — you don’t reply one by one.' },
  { icon: <Languages size={18} aria-hidden="true" />, title: 'Understands Hinglish (Pro)', desc: '“link bhejo”, “price kya hai” — matched, not missed, on the Pro plan.' },
  { icon: <ShieldCheck size={18} aria-hidden="true" />, title: 'Meta-rule friendly', desc: 'Replies only to people who interacted first, inside Meta’s messaging window.' },
  { icon: <BadgeCheck size={18} aria-hidden="true" />, title: 'Free to start', desc: 'Free plan with unlimited DMs. Upgrade only when you outgrow it.' },
];

const TrustStrip: React.FC = () => (
  <section className="lp-section lp-section-tight" aria-label="Why creators use PinGuru">
    <div className="page-shell lp-shell">
      <div className="lp-trust-grid">
        {TRUST.map((t, i) => (
          <Reveal key={t.title} delay={i * 70}>
            <article className="glass glass-hover lp-card lp-trust-card">
              <span className="lp-icon-tile">{t.icon}</span>
              <h2>{t.title}</h2>
              <p>{t.desc}</p>
            </article>
          </Reveal>
        ))}
      </div>
    </div>
  </section>
);

/* ── How it works ───────────────────────────────────────────────────────── */
const STEPS = [
  {
    n: '1',
    title: 'Connect your Instagram',
    desc: 'Sign up free and connect your Instagram Business or Creator account with Meta’s official login. No password sharing, no code.',
  },
  {
    n: '2',
    title: 'Pick a keyword & write your DM',
    desc: 'A “flow” is just your automatic reply setup: choose the word people comment (LINK, price, guide) and write the DM they should receive.',
  },
  {
    n: '3',
    title: 'Post, and DMs send themselves',
    desc: 'Say “comment LINK” in your reel. PinGuru DMs every matching commenter instantly — and can ask them to follow you first.',
  },
];

const HowItWorks: React.FC = () => (
  <section className="lp-section" id="how-it-works">
    <div className="page-shell lp-shell">
      <Reveal className="lp-heading">
        <p className="lp-eyebrow"><Clock size={13} aria-hidden="true" /> Simple setup</p>
        <h2 className="lp-section-title">Live in three plain steps</h2>
        <p className="lp-section-desc">No developer, no Zapier, no API keys to manage.</p>
      </Reveal>
      <div className="lp-steps">
        {STEPS.map((s, i) => (
          <Reveal key={s.n} delay={i * 90}>
            <article className="glass glass-hover lp-card lp-step">
              <span className="lp-step-num" aria-hidden="true">{s.n}</span>
              <h3>{s.title}</h3>
              <p>{s.desc}</p>
            </article>
          </Reveal>
        ))}
      </div>
    </div>
  </section>
);

/* ── Features bento ─────────────────────────────────────────────────────── */
const Features: React.FC = () => (
  <section className="lp-section" id="features">
    <div className="page-shell lp-shell">
      <Reveal className="lp-heading">
        <p className="lp-eyebrow"><Sparkles size={13} aria-hidden="true" /> Features</p>
        <h2 className="lp-section-title">Everything between a comment<br className="lp-br-desktop" /> and a customer</h2>
        <p className="lp-section-desc">
          One tool for the full journey: catch the comment, send the DM,
          grow the follower count, and keep the lead.
        </p>
      </Reveal>

      <div className="lp-bento">
        <Reveal className="lp-bento-wide">
          <article className="glass glass-hover lp-card lp-feature lp-feature-hero">
            <span className="lp-icon-tile"><Zap size={20} aria-hidden="true" /></span>
            <h3>Comment-to-DM keyword triggers</h3>
            <p>
              Someone comments your keyword on a post or reel and PinGuru DMs
              them automatically — your link, coupon, price list or booking page.
              Works for DM keywords and story mentions too.
            </p>
            <div className="lp-feature-demo" aria-hidden="true">
              <span className="lp-mini-comment"><AtSign size={13} /> fan comments “LINK”</span>
              <ArrowRight size={15} />
              <span className="lp-mini-dm"><MessageCircle size={13} /> DM delivered</span>
            </div>
          </article>
        </Reveal>

        <Reveal delay={80}>
          <article className="glass glass-hover lp-card lp-feature">
            <span className="lp-icon-tile lp-icon-pink"><UserPlus size={20} aria-hidden="true" /></span>
            <h3>Follow before DM</h3>
            <p>
              The “follow-gate”: ask people to follow your account before the
              link unlocks. Turn viral reach into followers, not just clicks.
            </p>
          </article>
        </Reveal>

        <Reveal delay={120}>
          <article className="glass glass-hover lp-card lp-feature">
            <span className="lp-icon-tile lp-icon-cyan"><Mail size={20} aria-hidden="true" /></span>
            <h3>Lead capture inside the DM</h3>
            <p>
              Ask for a phone number or email right in the chat. Answers are
              saved to your PinGuru contacts, ready to export and follow up.
            </p>
          </article>
        </Reveal>

        <Reveal delay={60}>
          <article className="glass glass-hover lp-card lp-feature">
            <span className="lp-icon-tile"><MessageSquare size={20} aria-hidden="true" /></span>
            <h3>Personal, not robotic</h3>
            <p>
              Use {'{name}'} and {'{keyword}'} in your template so every DM reads
              like you typed it — “Hi Priya, here’s your LINK”.
            </p>
          </article>
        </Reveal>

        <Reveal delay={100}>
          <article className="glass glass-hover lp-card lp-feature">
            <span className="lp-icon-tile lp-icon-pink"><BarChart2 size={20} aria-hidden="true" /></span>
            <h3>Analytics that answer questions</h3>
            <p>
              See DM volume, delivery success and which keyword actually brings
              replies — over 7 or 30 days, in plain charts.
            </p>
          </article>
        </Reveal>

        <Reveal delay={140}>
          <article className="glass glass-hover lp-card lp-feature">
            <span className="lp-icon-tile lp-icon-cyan"><ShieldCheck size={20} aria-hidden="true" /></span>
            <h3>Compliance built in</h3>
            <p>
              PinGuru only replies to people who messaged, commented or
              mentioned you first, respects Meta’s 24-hour window and rate
              limits, and supports data deletion requests.
            </p>
          </article>
        </Reveal>
      </div>
    </div>
  </section>
);

/* ── Languages ──────────────────────────────────────────────────────────── */
const LANGUAGE_EXAMPLES = [
  { lang: 'Hinglish', text: '“bhai link bhejo”', state: 'Live · Pro', live: true },
  { lang: 'Telugu', text: '“link pampandi” · లింక్ పంపండి', state: 'Rolling out · Pro', live: false },
  { lang: 'Tamil', text: '“link anuppunga” · லிங்க் அனுப்புங்க', state: 'Rolling out · Pro', live: false },
  { lang: 'Kannada', text: '“link kalisi” · ಲಿಂಕ್ ಕಳಿಸಿ', state: 'Rolling out · Pro', live: false },
  { lang: 'Malayalam', text: '“link ayakkamo” · ലിങ്ക് അയക്കാമോ', state: 'Rolling out · Pro', live: false },
];

const LanguagesSection: React.FC<{ multilingualLive: boolean }> = ({ multilingualLive }) => (
  <section className="lp-section" id="languages">
    <div className="page-shell lp-shell lp-split">
      <Reveal>
        <p className="lp-eyebrow"><Languages size={13} aria-hidden="true" /> Made for India</p>
        <h2 className="lp-section-title lp-align-left">
          Your audience doesn’t type<br />perfect English. <span className="gradient-text lp-gradient">PinGuru gets it.</span>
        </h2>
        <p className="lp-section-desc lp-align-left">
          Most tools only match the exact keyword. PinGuru’s Hinglish matching
          (a Pro feature) understands the way people actually comment, so fewer
          buyers slip through. {multilingualLive
            ? 'Telugu, Tamil, Kannada and Malayalam matching — in native script and Roman typing — is live for Pro too.'
            : 'Telugu, Tamil, Kannada and Malayalam matching — in native script and Roman typing — is rolling out for Pro.'}
        </p>
        <a href="#pricing" className="ghost-btn lp-btn-ghost lp-split-cta">
          See Pro pricing <ArrowRight size={15} aria-hidden="true" />
        </a>
      </Reveal>
      <Reveal delay={100}>
        <ul className="glass lp-card lp-lang-list">
          {LANGUAGE_EXAMPLES.map((l) => (
            <li key={l.lang} className="lp-lang-row">
              <span className="lp-lang-text">
                <strong>{l.lang}</strong>
                <span>{l.text}</span>
              </span>
              <span className={`chip lp-chip lp-lang-state ${l.live || multilingualLive ? 'lp-state-live' : ''}`}>
                {l.live ? 'Live · Pro' : multilingualLive ? 'Live · Pro' : l.state}
              </span>
            </li>
          ))}
        </ul>
      </Reveal>
    </div>
  </section>
);

/* ── WhatsApp handoff ───────────────────────────────────────────────────── */
/* Rendered only when the /plans whatsapp_handoff flag is on for a plan. */
const WhatsAppSection: React.FC = () => (
  <section className="lp-section lp-section-tight" id="whatsapp">
    <div className="page-shell lp-shell">
      <Reveal>
        <article className="glass lp-card lp-whatsapp">
          <div className="lp-whatsapp-copy">
            <p className="lp-eyebrow">
              <MessageCircle size={13} aria-hidden="true" /> WhatsApp handoff
              <span className="chip lp-chip lp-state-live">Starter &amp; Pro</span>
            </p>
            <h2 className="lp-section-title lp-align-left">Start on Instagram.<br />Close on WhatsApp.</h2>
            <p className="lp-section-desc lp-align-left">
              When a follower is ready to buy, move the conversation to where
              India actually chats. PinGuru adds a WhatsApp handoff inside
              your DM flow, so hot leads land in your WhatsApp with context —
              not lost in a busy Instagram inbox.
            </p>
            <ul className="lp-check-list">
              <li><Check size={15} aria-hidden="true" /> One tap from DM to WhatsApp chat</li>
              <li><Check size={15} aria-hidden="true" /> Lead details captured before the handoff</li>
              <li><Check size={15} aria-hidden="true" /> Works alongside your existing keyword flows</li>
            </ul>
          </div>
          <div className="lp-whatsapp-visual" aria-hidden="true">
            <div className="lp-wa-bubble lp-wa-in">Hi! I saw your reel — is this still available?</div>
            <div className="lp-wa-arrow"><ArrowRight size={18} /></div>
            <div className="lp-wa-bubble lp-wa-out">
              <MessageCircle size={15} /> Continue on WhatsApp
              <small>Lead saved · context attached</small>
            </div>
          </div>
        </article>
      </Reveal>
    </div>
  </section>
);

/* ── Pricing (live from backend /plans) ─────────────────────────────────── */
type DisplayPlan = {
  id: string;
  name: string;
  price: number;
  desc: string;
  features: string[];
  cta: string;
  popular: boolean;
};

/* Published plan copy, used only if /plans cannot be reached so the page
   never shows invented or blank pricing. Prices are re-fetched live first. */
const FALLBACK_PLANS: DisplayPlan[] = [
  {
    id: 'free', name: 'Free', price: 0, desc: 'Perfect for testing',
    features: ['5 automation flows', 'Unlimited DMs', '500 contacts', 'Basic analytics', 'Email support', 'DM footer: © PinGuru'],
    cta: 'Start free', popular: false,
  },
  {
    id: 'starter', name: 'Starter', price: 199, desc: 'For growing creators',
    features: ['15 automation flows', 'Unlimited DMs', 'Unlimited contacts', 'Premium analytics', 'Ask-to-follow before DM', 'No DM footer branding', 'Priority email support'],
    cta: 'Start Starter', popular: true,
  },
  {
    id: 'pro', name: 'Pro', price: 499, desc: 'Scale without limits',
    features: ['Unlimited automation flows', 'Unlimited DMs', 'Unlimited contacts', 'Premium analytics', 'Ask-to-follow before DM', 'No DM footer branding', 'Hinglish keyword matching', '24/7 priority support'],
    cta: 'Start Pro', popular: false,
  },
];

const PLAN_META: Record<string, { desc: string; cta: string; popular: boolean }> = {
  free: { desc: 'Perfect for testing', cta: 'Start free', popular: false },
  starter: { desc: 'For growing creators', cta: 'Start Starter', popular: true },
  pro: { desc: 'Scale without limits', cta: 'Start Pro', popular: false },
};

function normalizePlans(data: unknown): DisplayPlan[] | null {
  const root = data as Record<string, unknown> | unknown[] | null;
  const list: unknown[] | null = Array.isArray(root)
    ? root
    : Array.isArray((root as Record<string, unknown>)?.plans)
      ? ((root as Record<string, unknown>).plans as unknown[])
      : Array.isArray((root as Record<string, unknown>)?.data)
        ? ((root as Record<string, unknown>).data as unknown[])
        : null;
  if (!list || list.length === 0) return null;

  const plans = list.flatMap((raw): DisplayPlan[] => {
    if (!raw || typeof raw !== 'object') return [];
    const p = raw as Record<string, unknown>;
    const id = String(p.name ?? p.id ?? '').toLowerCase();
    const price = Number(p.price_inr ?? p.price ?? NaN);
    if (!id || Number.isNaN(price)) return [];
    const meta = PLAN_META[id] ?? { desc: '', cta: 'Get started', popular: false };
    const features = Array.isArray(p.features)
      ? p.features.filter((f): f is string => typeof f === 'string')
      : [];
    return [{
      id,
      name: typeof p.display_name === 'string' && p.display_name
        ? p.display_name
        : id.charAt(0).toUpperCase() + id.slice(1),
      price,
      desc: meta.desc,
      features: features.length > 0
        ? features
        : (FALLBACK_PLANS.find((f) => f.id === id)?.features ?? []),
      cta: meta.cta,
      popular: meta.popular,
    }];
  });

  if (plans.length === 0) return null;
  const order = ['free', 'starter', 'pro'];
  return plans.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
}

const Pricing: React.FC = () => {
  const [plans, setPlans] = useState<DisplayPlan[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    getPlans()
      .then((data) => {
        if (!cancelled) setPlans(normalizePlans(data) ?? FALLBACK_PLANS);
      })
      .catch(() => {
        if (!cancelled) setPlans(FALLBACK_PLANS);
      });
    return () => { cancelled = true; };
  }, []);

  return (
    <section className="lp-section" id="pricing">
      <div className="page-shell lp-shell">
        <Reveal className="lp-heading">
          <p className="lp-eyebrow">Simple pricing</p>
          <h2 className="lp-section-title">Start free, scale when you need to</h2>
          <p className="lp-section-desc">
            All prices in Indian Rupees, unlimited DMs on every plan.
            Cancel anytime, no lock-in.
          </p>
        </Reveal>

        {plans === null ? (
          <div className="lp-pricing-grid" aria-busy="true" aria-label="Loading plans">
            {[0, 1, 2].map((i) => (
              <div key={i} className="glass lp-card lp-plan lp-plan-skeleton">
                <div className="skeleton lp-skeleton lp-skel-title" />
                <div className="skeleton lp-skeleton lp-skel-price" />
                <div className="skeleton lp-skeleton" />
                <div className="skeleton lp-skeleton" />
                <div className="skeleton lp-skeleton lp-skel-short" />
              </div>
            ))}
          </div>
        ) : (
          <div className="lp-pricing-grid">
            {plans.map((plan, i) => (
              <Reveal key={plan.id} delay={i * 90}>
                <article className={`glass glass-hover lp-card lp-plan ${plan.popular ? 'lp-plan-popular' : ''}`}>
                  {plan.popular && (
                    <span className="lp-plan-badge"><Zap size={12} aria-hidden="true" /> Most popular</span>
                  )}
                  <h3 className="lp-plan-name">{plan.name}</h3>
                  <p className="lp-plan-desc">{plan.desc}</p>
                  <p className="lp-plan-price">
                    <span className="lp-plan-amount">₹{plan.price}</span>
                    <span className="lp-plan-period">{plan.price === 0 ? ' forever' : '/month'}</span>
                  </p>
                  <ul className="lp-plan-features">
                    {plan.features.map((f) => (
                      <li key={f}>
                        <span className="lp-plan-check"><Check size={11} aria-hidden="true" /></span>
                        {f}
                      </li>
                    ))}
                  </ul>
                  <Link
                    to="/register"
                    className={plan.popular ? 'neon-btn lp-btn-primary lp-btn-block' : 'ghost-btn lp-btn-ghost lp-btn-block'}
                  >
                    {plan.cta} <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                </article>
              </Reveal>
            ))}
          </div>
        )}
        <p className="lp-pricing-note">
          Paid plans are billed through Razorpay in INR. See the{' '}
          <Link to="/refund-policy">Refund Policy</Link> for the 7-day refund window.
        </p>
      </div>
    </section>
  );
};

/* ── FAQ ────────────────────────────────────────────────────────────────── */
const FAQS = [
  {
    q: 'What exactly is a “keyword” and a “flow”?',
    a: 'A keyword is the word people comment or DM you — like LINK, price or guide. A flow is your automatic reply setup: “when someone comments LINK, send them this DM”. You write it once; PinGuru sends it every time.',
  },
  {
    q: 'Will this get my Instagram account banned?',
    a: 'PinGuru is built around Meta’s platform rules: it only replies to people who interacted with you first (comment, DM or story mention), respects the 24-hour messaging window and rate limits, and never sends unsolicited bulk DMs. You stay responsible for keeping your message content honest and policy-friendly.',
  },
  {
    q: 'What is the follow-gate?',
    a: 'It’s an optional step that asks someone to follow your account before your link or offer is sent. It turns commenters from a viral reel into followers first, then delivers what you promised.',
  },
  {
    q: 'Does it understand Hinglish and Indian languages?',
    a: 'Yes — Hinglish matching (Pro) understands comments like “bhai link bhejo” or “price kya hai”, not just exact English keywords. Telugu, Tamil, Kannada and Malayalam matching (native script and Roman typing) is rolling out for Pro.',
  },
  {
    q: 'What do I need to get started?',
    a: 'An Instagram Business or Creator account and a free PinGuru account. Connect Instagram with Meta’s official login, create your first flow, and post. No credit card and no code needed.',
  },
  {
    q: 'Can I collect phone numbers or emails?',
    a: 'Yes. Lead capture asks for a phone number or email inside the DM and saves the answer to your PinGuru contacts, so you can follow up outside Instagram too.',
  },
];

const Faq: React.FC = () => {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section className="lp-section" id="faq">
      <div className="page-shell lp-shell lp-faq-shell">
        <Reveal className="lp-heading">
          <p className="lp-eyebrow"><MessageCircle size={13} aria-hidden="true" /> FAQ</p>
          <h2 className="lp-section-title">Questions, answered plainly</h2>
        </Reveal>
        <div className="lp-faq-list">
          {FAQS.map((item, i) => {
            const isOpen = open === i;
            return (
              <Reveal key={item.q} delay={i * 50}>
                <div className={`glass lp-card lp-faq-item ${isOpen ? 'open' : ''}`}>
                  <h3>
                    <button
                      type="button"
                      className="lp-faq-trigger"
                      aria-expanded={isOpen}
                      aria-controls={`lp-faq-panel-${i}`}
                      id={`lp-faq-button-${i}`}
                      onClick={() => setOpen(isOpen ? null : i)}
                    >
                      <span>{item.q}</span>
                      <ChevronDown size={18} aria-hidden="true" className="lp-faq-chevron" />
                    </button>
                  </h3>
                  {isOpen && (
                    <div
                      className="lp-faq-panel"
                      id={`lp-faq-panel-${i}`}
                      role="region"
                      aria-labelledby={`lp-faq-button-${i}`}
                    >
                      <p>{item.a}</p>
                    </div>
                  )}
                </div>
              </Reveal>
            );
          })}
        </div>
        <p className="lp-faq-more">
          Still unsure? <Link to="/support">Visit the Support Center</Link> or email{' '}
          <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
        </p>
      </div>
    </section>
  );
};

/* ── Blog preview ───────────────────────────────────────────────────────── */
const BLOG_POSTS = [
  {
    icon: <Instagram size={30} aria-hidden="true" />,
    tone: 'lp-thumb-violet',
    tag: 'Tutorial',
    title: 'How to set up your first Instagram DM automation in 5 minutes',
    excerpt: 'A step-by-step walkthrough for creators who want instant DM responses without any coding.',
    date: 'Apr 10, 2025',
    readTime: '4 min read',
    slug: 'first-automation',
  },
  {
    icon: <BarChart2 size={30} aria-hidden="true" />,
    tone: 'lp-thumb-cyan',
    tag: 'Strategy',
    title: 'The Instagram DM funnel: how top creators convert followers into customers',
    excerpt: 'How a clear comment prompt, an instant DM and one good next step turn followers into buyers.',
    date: 'Mar 28, 2025',
    readTime: '7 min read',
    slug: 'dm-funnel-strategy',
  },
  {
    icon: <ShieldCheck size={30} aria-hidden="true" />,
    tone: 'lp-thumb-pink',
    tag: 'Compliance',
    title: "Meta's Instagram Messaging Policy: what every creator needs to know",
    excerpt: 'A plain-English breakdown of the 24-hour window rule and how PinGuru keeps your automations within Meta’s rules.',
    date: 'Mar 14, 2025',
    readTime: '5 min read',
    slug: 'meta-policy-guide',
  },
];

const BlogPreview: React.FC = () => (
  <section className="lp-section lp-section-tight">
    <div className="page-shell lp-shell">
      <Reveal>
        <div className="lp-blog-head">
          <div>
            <p className="lp-eyebrow"><BookOpen size={13} aria-hidden="true" /> From the blog</p>
            <h2 className="lp-section-title lp-align-left">Tips, guides &amp; strategies</h2>
          </div>
          <Link to="/blog" className="lp-text-link">
            View all posts <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </Reveal>
      <div className="lp-blog-grid">
        {BLOG_POSTS.map((post, i) => (
          <Reveal key={post.slug} delay={i * 80}>
            <Link to={`/blog/${post.slug}`} className="glass glass-hover lp-card lp-blog-card">
              <span className={`lp-blog-thumb ${post.tone}`}>{post.icon}</span>
              <span className="lp-blog-body">
                <span className="chip lp-chip lp-blog-tag">{post.tag}</span>
                <span className="lp-blog-title">{post.title}</span>
                <span className="lp-blog-excerpt">{post.excerpt}</span>
                <span className="lp-blog-meta">
                  <Clock size={12} aria-hidden="true" /> {post.readTime} · {post.date}
                </span>
              </span>
            </Link>
          </Reveal>
        ))}
      </div>
    </div>
  </section>
);

/* ── Final CTA + footer ─────────────────────────────────────────────────── */
const FinalCta: React.FC = () => (
  <section className="lp-section lp-section-tight">
    <div className="page-shell lp-shell">
      <Reveal>
        <div className="glass-strong lp-glass-strong lp-final-cta">
          <h2>Your next reel could<br />reply to everyone. <span className="gradient-text lp-gradient">Automatically.</span></h2>
          <p>
            Create your free account, connect Instagram, and let PinGuru send
            the link while you make the next video.
          </p>
          <Link to="/register" className="neon-btn lp-btn-primary lp-btn-lg">
            Get started free <ArrowRight size={16} aria-hidden="true" />
          </Link>
          <small>No credit card required · Cancel anytime</small>
        </div>
      </Reveal>
    </div>
  </section>
);

const Footer: React.FC = () => {
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterState, setNewsletterState] = useState<'idle' | 'success' | 'error'>('idle');
  const [newsletterMessage, setNewsletterMessage] = useState('');

  const handleNewsletterSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const email = newsletterEmail.trim();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setNewsletterState('error');
      setNewsletterMessage('Please enter a valid email address.');
      return;
    }

    // There is no newsletter backend yet. Instead of faking a subscription,
    // open the visitor's mail app addressed to support — they stay in
    // control and nothing is silently discarded.
    setNewsletterState('success');
    setNewsletterMessage('Opening your email app — send the pre-filled message and we will add you to product updates.');
    window.location.href = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Subscribe to PinGuru updates')}&body=${encodeURIComponent(`Please add ${email} to PinGuru product updates.`)}`;
  };

  return (
    <footer className="landing-footer">
      <div className="page-shell lp-shell">
        <div className="glass lp-card lp-footer-card">
          <div className="footer-top">
            <div className="footer-brand">
              <Link to="/" className="footer-logo" aria-label="PinGuru home">
                <PinGuruMark size={38} />
                <span className="footer-logo-text">PinGuru</span>
              </Link>
              <p className="footer-tagline">
                Instagram DM automation for Indian creators and brands —
                comment a keyword, get the DM, in the language your audience speaks.
              </p>
              <div className="footer-social">
                <a href={SOCIAL_LINKS.github} {...EXTERNAL_LINK_PROPS} className="footer-social-link" aria-label="GitHub (opens in a new tab)">
                  <Github size={16} aria-hidden="true" />
                </a>
                <a href={SOCIAL_LINKS.linkedin} {...EXTERNAL_LINK_PROPS} className="footer-social-link" aria-label="LinkedIn (opens in a new tab)">
                  <Linkedin size={16} aria-hidden="true" />
                </a>
                <a href={SOCIAL_LINKS.portfolio} {...EXTERNAL_LINK_PROPS} className="footer-social-link" aria-label="Portfolio (opens in a new tab)">
                  <Globe size={16} aria-hidden="true" />
                </a>
                <a href={`mailto:${SUPPORT_EMAIL}`} className="footer-social-link" aria-label="Email support">
                  <Mail size={16} aria-hidden="true" />
                </a>
              </div>
            </div>

            <nav aria-label="Product">
              <h2 className="footer-col-title">Product</h2>
              <div className="footer-col-links">
                <a href="#features" className="footer-col-link">Features</a>
                <a href="#how-it-works" className="footer-col-link">How it works</a>
                <a href="#languages" className="footer-col-link">Languages</a>
                <a href="#pricing" className="footer-col-link">Pricing</a>
                <a href="#faq" className="footer-col-link">FAQ</a>
                <Link to="/register" className="footer-col-link">Get started</Link>
                <Link to="/login" className="footer-col-link">Sign in</Link>
              </div>
            </nav>

            <nav aria-label="Company">
              <h2 className="footer-col-title">Company</h2>
              <div className="footer-col-links">
                <Link to="/blog" className="footer-col-link">Blog</Link>
                <Link to="/support" className="footer-col-link">Support Center</Link>
                <Link to="/contact" className="footer-col-link">Contact</Link>
                <a href="mailto:hello@pinguru.me" className="footer-col-link">hello@pinguru.me</a>
                <a href="mailto:partners@pinguru.me" className="footer-col-link">Partnerships</a>
              </div>
            </nav>

            <div>
              <nav aria-label="Legal">
                <h2 className="footer-col-title">Legal</h2>
                <div className="footer-col-links">
                  <Link to="/privacy" className="footer-col-link">Privacy Policy</Link>
                  <Link to="/terms" className="footer-col-link">Terms of Service</Link>
                  <Link to="/cookies" className="footer-col-link">Cookie Policy</Link>
                  <Link to="/refund-policy" className="footer-col-link">Refund Policy</Link>
                  <Link to="/data-deletion" className="footer-col-link">Data Deletion</Link>
                </div>
              </nav>

              <form className="footer-newsletter" onSubmit={handleNewsletterSubmit} noValidate>
                <h2 className="footer-newsletter-title">Stay in the loop</h2>
                <p className="footer-newsletter-desc">
                  Product updates by email. Submitting opens your email app —
                  nothing is sent until you press send.
                </p>
                <div className="footer-newsletter-form">
                  <input
                    type="email"
                    className="input-glass lp-input footer-newsletter-input"
                    value={newsletterEmail}
                    onChange={(event) => setNewsletterEmail(event.target.value)}
                    aria-label="Email address for product updates"
                    placeholder="you@email.com"
                    autoComplete="email"
                  />
                  <button type="submit" className="neon-btn lp-btn-primary footer-newsletter-btn" aria-label="Subscribe to updates">
                    <ArrowRight size={16} aria-hidden="true" />
                  </button>
                </div>
                {newsletterMessage && (
                  <p className={`footer-newsletter-status ${newsletterState}`} role="status" aria-live="polite">
                    {newsletterMessage}
                  </p>
                )}
              </form>
            </div>
          </div>

          <div className="footer-bottom">
            <p className="footer-copyright">
              © {new Date().getFullYear()} PinGuru. All rights reserved. Made in India.
            </p>
            <div className="footer-bottom-links">
              <Link to="/privacy" className="footer-bottom-link">Privacy</Link>
              <Link to="/terms" className="footer-bottom-link">Terms</Link>
              <Link to="/support" className="footer-bottom-link">Support</Link>
              <a href={`mailto:${SUPPORT_EMAIL}`} className="footer-bottom-link">{SUPPORT_EMAIL}</a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

/* ── LandingPage ────────────────────────────────────────────────────────── */
const LandingPage: React.FC = () => {
  // Feature-detect WhatsApp/multilingual from /plans flags, same as the
  // app pages. Unknown/absent flags keep the WhatsApp section hidden and
  // the extra languages labelled "rolling out" — nothing is over-claimed.
  const [whatsappLive, setWhatsappLive] = useState(false);
  const [multilingualLive, setMultilingualLive] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchPlanFlags()
      .then((flags) => {
        if (cancelled) return;
        const byPlan = Object.values(flags.byPlan);
        setWhatsappLive(flags.whatsappHandoff || byPlan.some((f) => f.whatsappHandoff));
        setMultilingualLive(flags.multilingualMatching || byPlan.some((f) => f.multilingualMatching));
      })
      .catch(() => { /* flags stay off: sections stay honest */ });
    return () => { cancelled = true; };
  }, []);

  return (
    <div className="landing-page lp">
      <Navbar />
      <main>
        <Hero />
        <TrustStrip />
        <HowItWorks />
        <Features />
        <LanguagesSection multilingualLive={multilingualLive} />
        {whatsappLive && <WhatsAppSection />}
        <Pricing />
        <BlogPreview />
        <Faq />
        <FinalCta />
      </main>
      <Footer />
    </div>
  );
};

export default LandingPage;
