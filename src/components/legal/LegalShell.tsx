import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ListTree } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ThemeToggle } from '../ui/ThemeToggle';
import '../../styles/landing.css';
import '../../styles/legal.css';

const LEGAL_LINKS = [
  { to: '/privacy', label: 'Privacy' },
  { to: '/terms', label: 'Terms' },
  { to: '/cookies', label: 'Cookies' },
  { to: '/refund-policy', label: 'Refunds' },
  { to: '/data-deletion', label: 'Data deletion' },
  { to: '/contact', label: 'Contact' },
  { to: '/support', label: 'Support' },
  { to: '/blog', label: 'Blog' },
];

export const LegalFooter: React.FC = () => (
  <footer className="landing-footer legal-footer">
    <div className="footer-inner">
      <div className="glass lp-card lp-footer-card legal-footer-card">
        <div className="footer-bottom legal-footer-bottom">
          <p className="footer-copyright">© {new Date().getFullYear()} PinGuru. All rights reserved. Made in India.</p>
          <nav className="footer-bottom-links" aria-label="Legal">
            {LEGAL_LINKS.map((link) => (
              <Link key={link.to} to={link.to} className="footer-bottom-link">{link.label}</Link>
            ))}
          </nav>
        </div>
      </div>
    </div>
  </footer>
);

interface LegalShellProps {
  icon: React.ReactNode;
  title: string;
  lastUpdated: string;
  intro: React.ReactNode;
  children: React.ReactNode;
}

type TocItem = { id: string; label: string };

function slugify(text: string, index: number): string {
  const base = text
    .toLowerCase()
    .replace(/^\d+\.\s*/, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base ? `section-${base}` : `section-${index + 1}`;
}

/** Page frame shared by the legal and compliance pages. */
export const LegalShell: React.FC<LegalShellProps> = ({ icon, title, lastUpdated, intro, children }) => {
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const [toc, setToc] = useState<TocItem[]>([]);

  // Build a table of contents from the page's own <h2> headings so every
  // legal page gets one without duplicating its section list in code.
  useEffect(() => {
    const root = bodyRef.current;
    if (!root) return;
    const headings = Array.from(root.querySelectorAll<HTMLHeadingElement>('.legal-section > h2'));
    const seen = new Set<string>();
    const items = headings.map((h, i) => {
      let id = h.id || slugify(h.textContent ?? '', i);
      if (seen.has(id)) id = `${id}-${i + 1}`;
      seen.add(id);
      h.id = id;
      return { id, label: (h.textContent ?? '').trim() };
    });
    setToc(items);
  }, [children]);

  return (
    <div className="landing-page lp legal-shell">
      <nav className="landing-nav" aria-label="Main">
        <div className="landing-nav-inner glass lp-nav-glass">
          <Link to="/" className="landing-nav-logo" aria-label="PinGuru home">
            <span className="landing-nav-logo-mark" aria-hidden="true">PG</span>
            <span className="landing-nav-logo-text">PinGuru</span>
          </Link>
          <div className="legal-nav-actions">
            <ThemeToggle />
            <Link to="/" className="landing-nav-link">
              <ArrowLeft size={15} aria-hidden="true" /> Back to home
            </Link>
          </div>
        </div>
      </nav>

      <main className="legal-page">
        <header className="legal-header">
          <div className="legal-header-icon" aria-hidden="true">{icon}</div>
          <div>
            <h1 className="legal-title">{title}</h1>
            <p className="legal-meta">Last updated: {lastUpdated}</p>
          </div>
        </header>

        <div className="legal-layout">
          {toc.length > 1 && (
            <aside className="legal-toc-wrap">
              <nav className="glass lp-card legal-toc" aria-label="On this page">
                <p className="legal-toc-title">
                  <ListTree size={15} aria-hidden="true" /> On this page
                </p>
                <ol>
                  {toc.map((item) => (
                    <li key={item.id}>
                      <a href={`#${item.id}`}>{item.label}</a>
                    </li>
                  ))}
                </ol>
              </nav>
            </aside>
          )}

          <div className="legal-main">
            <div className="glass lp-card legal-intro">{intro}</div>
            <div className="glass lp-card legal-body" ref={bodyRef}>{children}</div>
          </div>
        </div>
      </main>

      <LegalFooter />
    </div>
  );
};
