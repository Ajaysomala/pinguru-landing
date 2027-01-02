import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import { getPlans } from '../lib/api';
import '../styles/landing.css';

/* Landing — "clear" redesign (1-landing).
   Header, hero + live demo, three picture steps, Hinglish band,
   three plans, small footer. Nothing else.
   SEO is applied by App.tsx (RouteSEO); there is no auth-aware CTA
   logic on this page — CTAs go to /register as before. */

const Logo: React.FC = () => (
  <Link to="/" className="pgc-l-logo" aria-label="PinGuru home">
    <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
      <path d="M4 6a4 4 0 0 1 4-4h18a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4H14l-8 8v-8.5A4 4 0 0 1 4 20z" fill="currentColor" className="pgc-l-logo-bubble" />
      <path d="M11 13l4.5 4.5L24 9" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
    PinGuru
  </Link>
);

const Header: React.FC = () => (
  <header className="pgc-l-header">
    <Logo />
    <nav aria-label="Main" className="pgc-l-nav">
      <a href="#how">How it works</a>
      <a href="#pricing">Pricing</a>
      <Link to="/login">Log in</Link>
    </nav>
    <Link to="/register" className="pgc-l-btn pgc-l-btn-ink pgc-l-btn-sm">Start free</Link>
  </header>
);

/* ── Live demo ──────────────────────────────────────────────────────────────
   Behaviour from 1-landing.source.html: comment card is shown, then
   "PinGuru replies" at ~500ms, then the DM pops in at ~1150ms. Tapping a
   comment (including the one already chosen) replays it. On first load the
   final state shows, then it plays once after ~900ms. With reduced motion
   the final state is shown at once and never animates. */
type Scenario = {
  label: string;
  initial: string;
  who: string;
  comment: string;
  dm: string;
  cta: string;
  avatarClass: string;
};

const SCENARIOS: Scenario[] = [
  { label: 'LINK', initial: 'P', who: 'priya.creates', comment: 'LINK', dm: 'Hi Priya! Here it is.', cta: 'Open link', avatarClass: 'pgc-l-avatar-pink' },
  { label: 'bhai link bhejo', initial: 'R', who: 'rohan.fits', comment: 'bhai link bhejo', dm: 'Bhai, ye raha link.', cta: 'Link kholo', avatarClass: 'pgc-l-avatar-amber' },
  { label: 'price?', initial: 'S', who: 'sneha.styles', comment: 'price?', dm: 'Hi Sneha! It is ₹999, delivery free.', cta: 'Order now', avatarClass: 'pgc-l-avatar-blue' },
];

const Demo: React.FC = () => {
  const [index, setIndex] = useState(0);
  const [step, setStep] = useState(2); // 0 comment, 1 replies, 2 DM
  const timers = useRef<number[]>([]);
  const now = SCENARIOS[index];

  const play = (k: number) => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    setIndex(k);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setStep(2);
      return;
    }
    setStep(0);
    timers.current = [
      window.setTimeout(() => setStep(1), 500),
      window.setTimeout(() => setStep(2), 1150),
    ];
  };

  useEffect(() => {
    const t = window.setTimeout(() => play(0), 900);
    return () => {
      window.clearTimeout(t);
      timers.current.forEach((x) => window.clearTimeout(x));
    };
  }, []);

  const status = step >= 2
    ? `Example: ${now.who} comments “${now.comment}” and PinGuru sends the DM “${now.dm}” automatically.`
    : `Example playing: ${now.who} comments “${now.comment}”.`;

  return (
    <div className="pgc-l-demo">
      <div className="pgc-l-demo-picks" role="group" aria-label="Try a comment">
        <span className="pgc-l-demo-picks-label" aria-hidden="true">Try a comment:</span>
        {SCENARIOS.map((s, i) => (
          <button
            key={s.label}
            type="button"
            aria-pressed={i === index}
            className={`pgc-l-chip${i === index ? ' pgc-l-chip-on' : ''}`}
            onClick={() => play(i)}
          >
            {s.label}
          </button>
        ))}
      </div>

      <p className="pgc-l-sr-only" role="status" aria-live="polite">{status}</p>

      <div className="pgc-l-demo-flow" aria-hidden="true">
        <div className="pgc-l-comment-card">
          <svg viewBox="0 0 288 200" className="pgc-l-reel" role="img" aria-label="Your reel, showing a pair of trainers">
            <rect width="288" height="200" fill="#FFB84D" />
            <circle cx="226" cy="52" r="74" fill="#FF8A3D" />
            <path d="M40 138c26 0 44-18 58-44 10 12 26 16 42 10 14 24 42 36 84 40 14 2 22 10 22 22H40z" fill="#FFFFFF" />
            <path d="M36 158h214v10a8 8 0 0 1-8 8H44a8 8 0 0 1-8-8z" fill="#0E1433" />
            <path d="M110 110l20 14M126 112l16 14M146 116l14 14" stroke="#1F3FE0" strokeWidth="5" strokeLinecap="round" />
          </svg>
          <div className="pgc-l-comment-row">
            <span className={`pgc-l-avatar ${now.avatarClass}`}>{now.initial}</span>
            <span className="pgc-l-comment-text">
              <span className="pgc-l-comment-who">{now.who}</span>
              <strong>{now.comment}</strong>
            </span>
          </div>
        </div>

        <div className={`pgc-l-demo-mid${step >= 1 ? ' pgc-l-show' : ''}`}>
          <svg viewBox="0 0 220 60" className="pgc-l-demo-arrow" aria-hidden="true">
            <path d="M6 44C60 4 150 4 204 36" fill="none" stroke="#1F3FE0" strokeWidth="4" strokeDasharray="2 12" strokeLinecap="round" />
            <path d="M190 20l16 17-22 6" fill="none" stroke="#1F3FE0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="pgc-l-replies-pill">PinGuru replies</span>
        </div>

        <div className="pgc-l-dm-card">
          <span className="pgc-l-dm-label">Direct message</span>
          <div className={`pgc-l-dm-bubble${step >= 2 ? ' pgc-l-show' : ''}`}>
            <span>{now.dm}</span>
            <span className="pgc-l-dm-cta">{now.cta}</span>
          </div>
          <span className={`pgc-l-dm-sent${step >= 2 ? ' pgc-l-show' : ''}`}>Sent automatically</span>
        </div>
      </div>
    </div>
  );
};

const Hero: React.FC = () => (
  <section className="pgc-l-hero">
    <h1>Comment in.<br />Link out.</h1>
    <p className="pgc-l-hero-sub">PinGuru sends your Instagram DMs the second someone comments.</p>
    <Link to="/register" className="pgc-l-btn pgc-l-btn-blue pgc-l-btn-lg">Start free</Link>
    <Demo />
  </section>
);

/* ── Three picture steps ────────────────────────────────────────────────── */
const Steps: React.FC = () => (
  <section id="how" className="pgc-l-steps" aria-labelledby="pgc-l-how-title">
    <h2 id="pgc-l-how-title">Ready before your next reel</h2>
    <ol className="pgc-l-steps-grid">
      <li>
        <div className="pgc-l-step-pic pgc-l-pic-pink" aria-hidden="true">
          <div className="pgc-l-pic-card pgc-l-pic-connect">
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="#C2185B" strokeWidth="3">
              <rect x="4" y="4" width="24" height="24" rx="7" />
              <circle cx="16" cy="16" r="5.5" />
            </svg>
            @yourbrand <span className="pgc-l-connected">Connected</span>
          </div>
        </div>
        <h3>1. Connect Instagram</h3>
      </li>
      <li>
        <div className="pgc-l-step-pic pgc-l-pic-amber" aria-hidden="true">
          <div className="pgc-l-pic-card pgc-l-pic-word">
            <span className="pgc-l-pic-small">When someone comments</span>
            <span className="pgc-l-word-box">LINK</span>
          </div>
        </div>
        <h3>2. Choose a word</h3>
      </li>
      <li>
        <div className="pgc-l-step-pic pgc-l-pic-green" aria-hidden="true">
          <div className="pgc-l-pic-bubble">Here&apos;s your link</div>
        </div>
        <h3>3. Write the reply</h3>
      </li>
    </ol>
  </section>
);

/* ── Hinglish band ──────────────────────────────────────────────────────── */
const HINGLISH_CHIPS = [
  { text: 'link bhejo', className: 'pgc-l-hchip-amber' },
  { text: 'price kya hai', className: 'pgc-l-hchip-white' },
  { text: 'LINK pls', className: 'pgc-l-hchip-blue' },
  { text: 'send link', className: 'pgc-l-hchip-pink' },
];

const HinglishBand: React.FC = () => (
  <section className="pgc-l-band" aria-labelledby="pgc-l-band-title">
    <div className="pgc-l-band-inner">
      <div>
        <h2 id="pgc-l-band-title">It understands “bhai link bhejo”</h2>
        <p className="pgc-l-band-note">Hinglish matching is a Pro feature.</p>
      </div>
      <ul className="pgc-l-band-chips">
        {HINGLISH_CHIPS.map((c) => (
          <li key={c.text} className={c.className}>{c.text}</li>
        ))}
      </ul>
    </div>
  </section>
);

/* ── Pricing (live from backend /plans, existing fallback) ──────────────── */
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

/* Plain-words display only: "automation", not "flow"; "word", not "keyword".
   The limits themselves are unchanged. */
function plainFeature(feature: string): string {
  return feature
    .replace(/automation flows/gi, 'automations')
    .replace(/keyword matching/gi, 'matching')
    .replace(/Ask-to-follow before DM/gi, 'Ask to follow first');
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
    <section id="pricing" className="pgc-l-pricing" aria-labelledby="pgc-l-pricing-title">
      <h2 id="pgc-l-pricing-title">Unlimited DMs on every plan</h2>
      {plans === null ? (
        <div className="pgc-l-plans" aria-busy="true" aria-label="Loading plans">
          {[0, 1, 2].map((i) => (
            <div key={i} className="pgc-l-plan pgc-l-plan-loading" aria-hidden="true">
              <span className="pgc-l-skel pgc-l-skel-name" />
              <span className="pgc-l-skel pgc-l-skel-price" />
              <span className="pgc-l-skel" />
              <span className="pgc-l-skel" />
              <span className="pgc-l-skel pgc-l-skel-short" />
            </div>
          ))}
        </div>
      ) : (
        <div className="pgc-l-plans">
          {plans.map((plan) => (
            <article key={plan.id} className={`pgc-l-plan${plan.popular ? ' pgc-l-plan-popular' : ''}`}>
              <h3>{plan.name}</h3>
              <p className="pgc-l-price">
                ₹{plan.price}
                <span>{plan.price === 0 ? ' forever' : ' a month'}</span>
              </p>
              <ul className="pgc-l-plan-features">
                {plan.features.map((f) => (
                  <li key={f}>
                    <Check size={18} aria-hidden="true" />
                    <span>{plainFeature(f)}</span>
                  </li>
                ))}
              </ul>
              <Link
                to="/register"
                className={`pgc-l-btn pgc-l-plan-btn ${plan.popular ? 'pgc-l-btn-white' : 'pgc-l-btn-ink'}`}
                aria-label={plan.price === 0 ? 'Start free' : `Choose ${plan.name}, ₹${plan.price} a month`}
              >
                {plan.price === 0 ? 'Start free' : `Choose ${plan.name}`}
              </Link>
            </article>
          ))}
        </div>
      )}
      <p className="pgc-l-pricing-note">
        Prices in Indian Rupees. Paid plans are billed through Razorpay — see the{' '}
        <Link to="/refund-policy">Refund Policy</Link>.
      </p>
    </section>
  );
};

/* ── Footer ─────────────────────────────────────────────────────────────── */
const Footer: React.FC = () => (
  <footer className="pgc-l-footer">
    <div className="pgc-l-footer-inner">
      <span className="pgc-l-footer-made">PinGuru, made in India</span>
      <nav aria-label="Footer" className="pgc-l-footer-links">
        <Link to="/blog">Blog</Link>
        <Link to="/support">Support</Link>
        <Link to="/contact">Contact</Link>
        <Link to="/privacy">Privacy</Link>
        <Link to="/terms">Terms</Link>
        <Link to="/cookies">Cookies</Link>
        <Link to="/refund-policy">Refunds</Link>
        <Link to="/data-deletion">Data deletion</Link>
      </nav>
    </div>
  </footer>
);

/* FAQ lives on /support (SupportPage already has it); it is not repeated here. */
const LandingPage: React.FC = () => (
  <div className="pgc-landing">
    <Header />
    <main>
      <Hero />
      <Steps />
      <HinglishBand />
      <Pricing />
    </main>
    <Footer />
  </div>
);

export default LandingPage;
