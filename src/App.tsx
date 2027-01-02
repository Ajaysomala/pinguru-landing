import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { getProfile, UNAUTHORIZED_EVENT } from './lib/api';
import { session } from './lib/storage';
import { AppShell } from './components/layout/AppShell';
import { CookieBanner } from './components/ui/CookieBanner';
import { ToastProvider } from './context/ToastContext';
import { ThemeProvider } from './context/ThemeContext';
import type { User } from './lib/types';
import { SEO } from './components/SEO';
import { ROUTE_SEO, FALLBACK_SEO } from './lib/seo';

// Testing-tools UI exists only in non-production builds. The flag is a
// build-time literal (vite.config.ts), so these dynamic imports and the
// route below are dead-code-eliminated from production bundles.
const SandboxBanner = __PG_NON_PRODUCTION_BUILD__
  ? React.lazy(() => import('./sandbox/SandboxBanner'))
  : null;
const SandboxToolsPage = __PG_NON_PRODUCTION_BUILD__
  ? React.lazy(() => import('./sandbox/SandboxToolsPage'))
  : null;

// Head tags for every route except /blog/:slug, which sets its own.
const RouteSEO: React.FC = () => {
  const { pathname } = useLocation();
  if (pathname.startsWith('/blog/')) return null;
  const path = pathname !== '/' ? pathname.replace(/\/$/, '') : '/';
  const entry = ROUTE_SEO[path] ?? FALLBACK_SEO;
  return <SEO {...entry} path={ROUTE_SEO[path] ? path : '/'} />;
};

// Root boundary: last-resort only. Per-route boundaries inside AppShell keep
// the shell/nav alive when a page widget crashes. Never show raw error text.
class AppErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean }> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    console.error('AppErrorBoundary caught error:', error);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="min-h-dvh flex items-center justify-center bg-white px-4 [font-family:'Figtree',system-ui,sans-serif]">
        <div className="max-w-md w-full bg-[#F1F3FB] rounded-[28px] p-8 sm:p-10 text-center">
          <h1 className="text-[32px] leading-[1.1] font-extrabold tracking-[-0.03em] text-[#0E1433] [font-family:'Bricolage_Grotesque','Figtree',system-ui,sans-serif]">Something went wrong</h1>
          <p className="text-[17px] leading-relaxed text-[#434A6B] mt-3 [font-family:'Figtree',system-ui,sans-serif]">The app failed to load. Please reload once — if it keeps happening, contact support.</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 inline-flex items-center justify-center min-h-[52px] px-7 py-3 rounded-[14px] bg-[#1F3FE0] text-white text-[17px] font-bold hover:bg-[#142A9C] transition-colors cursor-pointer focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#1F3FE0]"
          >
            Reload app
          </button>
        </div>
      </div>
    );
  }
}

// Per-route boundary: resets when the route changes so navigating away
// recovers without a full reload; shell and nav stay mounted.
class RouteErrorBoundary extends React.Component<
  { children: React.ReactNode; resetKey: string },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode; resetKey: string }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    console.error('RouteErrorBoundary caught error:', error);
  }

  componentDidUpdate(prev: { resetKey: string }) {
    if (prev.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="bg-[#FDECEA] rounded-[28px] p-8 sm:p-10 text-center max-w-lg mx-auto my-12 [font-family:'Figtree',system-ui,sans-serif]">
        <h2 className="text-[32px] leading-[1.1] font-extrabold tracking-[-0.03em] text-[#0E1433] [font-family:'Bricolage_Grotesque','Figtree',system-ui,sans-serif]">This page hit a problem</h2>
        <p className="text-[17px] leading-relaxed text-[#434A6B] mt-3 [font-family:'Figtree',system-ui,sans-serif]">
          The rest of PinGuru still works — use the navigation, or try loading this page again.
        </p>
        <button
          type="button"
          onClick={() => this.setState({ hasError: false })}
          className="mt-6 inline-flex items-center justify-center min-h-[52px] px-7 py-3 rounded-[14px] bg-[#1F3FE0] text-white text-[17px] font-bold hover:bg-[#142A9C] transition-colors cursor-pointer focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#1F3FE0]"
        >
          Try again
        </button>
      </div>
    );
  }
}

function lazyWithRetry<T extends React.ComponentType<Record<string, unknown>>>(
  importer: () => Promise<{ default: T }>,
) {
  return React.lazy(async () => {
    try {
      const mod = await importer();
      // Clear the retry flag on success so a later deploy in the same tab
      // can retry again (audit A11).
      session.remove('pg_lazy_retry_done');
      return mod;
    } catch (error) {
      const key = 'pg_lazy_retry_done';
      const retried = session.get(key) === '1';
      if (!retried) {
        session.set(key, '1');
        window.location.reload();
      }
      throw error;
    }
  });
}

// ── Auth context ──────────────────────────────────────────────────────────────
// One single /auth/me call at app boot. Every component reads from here —
// no component fetches /auth/me independently.
//
// Status model (audit A2/A3):
//   checking        — first probe in flight
//   ok              — signed in (user set)
//   unauthenticated — server said 401; only this redirects to /login
//   error           — 500/offline/timeout; show retry, never bounce to /login
// refresh() revalidates in the background: it never flips a signed-in user
// back to 'checking' (which unmounted the page) and never ejects them on a
// transient failure. It resolves to the resulting status.

export type AuthStatus = 'checking' | 'ok' | 'unauthenticated' | 'error';

interface AuthContextValue {
  user: User | null;
  status: AuthStatus;
  authError: string | null;
  refresh: () => Promise<AuthStatus>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  status: 'checking',
  authError: null,
  refresh: async () => 'checking',
});

export const useAuth = () => useContext(AuthContext); // eslint-disable-line react-refresh/only-export-components

const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<AuthStatus>('checking');
  const [authError, setAuthError] = useState<string | null>(null);
  const userRef = useRef<User | null>(null);
  const inFlight = useRef<Promise<AuthStatus> | null>(null);
  const lastProbeAt = useRef(0);

  const load = useCallback((): Promise<AuthStatus> => {
    if (inFlight.current) return inFlight.current;
    const run = (async (): Promise<AuthStatus> => {
      // Only the very first probe shows the checking state.
      if (!userRef.current) setStatus((prev) => (prev === 'ok' ? prev : 'checking'));
      try {
        const profile = await getProfile();
        lastProbeAt.current = Date.now();
        if (profile) {
          userRef.current = profile;
          setUser(profile);
          setAuthError(null);
          setStatus('ok');
          return 'ok';
        }
        userRef.current = null;
        setUser(null);
        setAuthError(null);
        setStatus('unauthenticated');
        return 'unauthenticated';
      } catch (err) {
        lastProbeAt.current = Date.now();
        const message = err instanceof Error ? err.message : 'Could not reach PinGuru servers.';
        if (userRef.current) {
          // Already signed in: keep the session and surface a soft error
          // instead of ejecting the user to /login.
          setAuthError(message);
          setStatus('ok');
          return 'ok';
        }
        setAuthError(message);
        setStatus('error');
        return 'error';
      } finally {
        inFlight.current = null;
      }
    })();
    inFlight.current = run;
    return run;
  }, []);

  useEffect(() => { void load(); }, [load]);

  // Central 401 handling: any protected API call returning 401 flips auth
  // state once; RequireAuth then redirects preserving the return path.
  useEffect(() => {
    const onUnauthorized = () => {
      userRef.current = null;
      setUser(null);
      setAuthError(null);
      setStatus('unauthenticated');
    };
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
  }, []);

  // Revalidate on tab focus (throttled) so an expired session is caught
  // without waiting for the next API call to fail.
  useEffect(() => {
    const onFocus = () => {
      if (document.visibilityState !== 'visible') return;
      if (Date.now() - lastProbeAt.current < 60000) return;
      void load();
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, [load]);

  return (
    <AuthContext.Provider value={{ user, status, authError, refresh: load }}>
      {children}
    </AuthContext.Provider>
  );
};

// ── Route guards ──────────────────────────────────────────────────────────────

const Spinner = () => (
  <div className="min-h-dvh flex items-center justify-center bg-white" role="status" aria-label="Loading PinGuru">
    <div className="flex flex-col items-center gap-3">
      <div className="w-10 h-10 border-4 border-[#B9C7FF] border-t-[#1F3FE0] rounded-full animate-spin" />
      <p className="text-[17px] font-semibold text-[#434A6B] [font-family:'Figtree',system-ui,sans-serif]">Loading PinGuru…</p>
    </div>
  </div>
);

const AuthErrorScreen: React.FC = () => {
  const { authError, refresh } = useAuth();
  const [retrying, setRetrying] = useState(false);
  return (
    <div className="min-h-dvh flex items-center justify-center bg-white px-4 [font-family:'Figtree',system-ui,sans-serif]">
      <div className="max-w-md w-full bg-[#F1F3FB] rounded-[28px] p-8 sm:p-10 text-center">
        <h1 className="text-[32px] leading-[1.1] font-extrabold tracking-[-0.03em] text-[#0E1433] [font-family:'Bricolage_Grotesque','Figtree',system-ui,sans-serif]">Can&apos;t reach PinGuru right now</h1>
        <p className="text-[17px] leading-relaxed text-[#434A6B] mt-3 [font-family:'Figtree',system-ui,sans-serif]">
          {authError || 'Our servers did not respond. You have not been signed out — please try again in a moment.'}
        </p>
        <button
          type="button"
          disabled={retrying}
          onClick={async () => { setRetrying(true); await refresh(); setRetrying(false); }}
          className="mt-6 inline-flex items-center justify-center min-h-[52px] px-7 py-3 rounded-[14px] bg-[#1F3FE0] text-white text-[17px] font-bold hover:bg-[#142A9C] transition-colors cursor-pointer focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#1F3FE0] disabled:opacity-60"
        >
          {retrying ? 'Trying again…' : 'Try again'}
        </button>
      </div>
    </div>
  );
};

interface RequireAuthProps {
  children: React.ReactNode;
  shell?: boolean;
  /** Onboarding route itself: don't redirect to /onboarding. */
  allowIncompleteOnboarding?: boolean;
}

const RequireAuth: React.FC<RequireAuthProps> = ({ children, shell = true, allowIncompleteOnboarding = false }) => {
  const { user, status, authError } = useAuth();
  const location = useLocation();
  if (status === 'checking') return <Spinner />;
  if (status === 'error') return <AuthErrorScreen />;
  if (status === 'unauthenticated') {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  // Enforce verification + onboarding (audit A4). Only explicit `false`
  // blocks, so older accounts without these fields are not locked out.
  if (user && user.email_verified === false) {
    return <Navigate to={`/verify?email=${encodeURIComponent(user.email || '')}`} replace />;
  }
  if (user && user.onboarding_complete === false && !allowIncompleteOnboarding) {
    return <Navigate to="/onboarding" replace />;
  }
  if (!shell) return <>{children}</>;
  return (
    <AppShell user={user} authError={authError}>
      <RouteErrorBoundary resetKey={location.pathname}>{children}</RouteErrorBoundary>
    </AppShell>
  );
};

const PublicOnly: React.FC<{ children: React.ReactNode; renderWhileChecking?: boolean }> = ({ children, renderWhileChecking = false }) => {
  const { user, status } = useAuth();
  const location = useLocation();
  if (status === 'checking' && !renderWhileChecking) return <Spinner />;
  if (status === 'ok') {
    // Signed-in users who still owe verification/onboarding go there first.
    if (user && user.email_verified === false) {
      return <Navigate to={`/verify?email=${encodeURIComponent(user.email || '')}`} replace />;
    }
    if (user && user.onboarding_complete === false) {
      return <Navigate to="/onboarding" replace />;
    }
    const from = (location.state as { from?: string } | null)?.from;
    const target = from && from.startsWith('/') && !from.startsWith('//') ? from : '/dashboard';
    return <Navigate to={target} replace />;
  }
  // 'error' also renders the public page: an API outage must not blank the
  // landing page or lock people out of the login form.
  return <>{children}</>;
};

// /verify must stay reachable for a just-verified, signed-in user on their
// way to onboarding — PublicOnly used to bounce them to /dashboard first
// (audit A4). Only fully set-up users are redirected away.
const VerifyRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, status } = useAuth();
  if (status === 'checking') return <Spinner />;
  if (status === 'ok' && user && user.email_verified !== false) {
    return <Navigate to={user.onboarding_complete === false ? '/onboarding' : '/dashboard'} replace />;
  }
  return <>{children}</>;
};

// ── Lazy pages ────────────────────────────────────────────────────────────────

const LandingPage    = lazyWithRetry(() => import('./pages/LandingPage'));
const BlogPage       = lazyWithRetry(() => import('./pages/BlogPage'));
const LoginPage      = lazyWithRetry(() => import('./pages/LoginPage'));
const RegisterPage   = lazyWithRetry(() => import('./pages/RegisterPage'));
const AuthPage       = lazyWithRetry(() => import('./pages/AuthPage'));
const VerifyPage     = lazyWithRetry(() => import('./pages/VerifyEmailPage'));
const OnboardingPage = lazyWithRetry(() => import('./pages/OnboardingPage'));
const ForgotPasswordPage = lazyWithRetry(() => import('./pages/ForgotPasswordPage'));
const DashboardPage  = lazyWithRetry(() => import('./pages/DashboardPage'));
const ConnectPage    = lazyWithRetry(() => import('./pages/ConnectPage'));
const RulesPage      = lazyWithRetry(() => import('./pages/RulesPage'));
const ContactsPage   = lazyWithRetry(() => import('./pages/ContactsPage'));
const AnalyticsPage  = lazyWithRetry(() => import('./pages/AnalyticsPage'));
const BillingPage    = lazyWithRetry(() => import('./pages/BillingPage'));
const SettingsPage   = lazyWithRetry(() => import('./pages/SettingsPage.tsx'));
const SettingsProfileEditPage = lazyWithRetry(() => import('./pages/SettingsProfileEditPage.tsx'));
const RefundPage     = lazyWithRetry(() => import('./pages/RefundPage'));
const PrivacyPage    = lazyWithRetry(() => import('./pages/PrivacyPage'));
const TermsPage      = lazyWithRetry(() => import('./pages/TermsPage'));
const CookiePolicyPage = lazyWithRetry(() => import('./pages/CookiePolicyPage'));
const RefundPolicyPage = lazyWithRetry(() => import('./pages/RefundPolicyPage'));
const DataDeletionPage = lazyWithRetry(() => import('./pages/DataDeletionPage'));
const ContactPage    = lazyWithRetry(() => import('./pages/ContactPage'));
const SupportPage    = lazyWithRetry(() => import('./pages/SupportPage'));

const Page: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  return (
    <RouteErrorBoundary resetKey={location.pathname}>
      <React.Suspense fallback={
        <div className="min-h-[60vh] flex items-center justify-center" role="status" aria-label="Loading page">
          <div className="page-loader" aria-hidden="true" />
        </div>
      }>
        <div key={location.pathname} className="page-enter">{children}</div>
      </React.Suspense>
    </RouteErrorBoundary>
  );
};

// Friendly 404 — clear next steps instead of a silent redirect home.
const NotFoundPage: React.FC = () => (
  <main className="flex min-h-[80dvh] items-center justify-center bg-white px-4 py-16 [font-family:'Figtree',system-ui,sans-serif]">
    <section className="w-full max-w-xl rounded-[32px] bg-[#E9EEFF] p-8 text-center sm:p-12" aria-labelledby="not-found-title">
      <p className="text-7xl font-extrabold tracking-[-0.03em] text-[#1F3FE0] sm:text-8xl [font-family:'Bricolage_Grotesque','Figtree',system-ui,sans-serif]" aria-hidden="true">404</p>
      <h1 id="not-found-title" className="mt-4 text-[36px] leading-[1.08] font-extrabold tracking-[-0.03em] text-[#0E1433] sm:text-[44px] [font-family:'Bricolage_Grotesque','Figtree',system-ui,sans-serif]">This page took a wrong turn</h1>
      <p className="mt-4 text-[18px] leading-relaxed text-[#434A6B]">
        The link may be old, or the page may have moved. Your automations are safe —
        pick a place below to keep going.
      </p>
      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        <Link to="/" className="inline-flex min-h-[52px] items-center justify-center rounded-[14px] bg-[#1F3FE0] px-7 text-[17px] font-bold text-white no-underline transition-colors hover:bg-[#142A9C] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#1F3FE0]">Go to homepage</Link>
        <Link to="/dashboard" className="inline-flex min-h-[52px] items-center justify-center rounded-[14px] bg-white px-7 text-[17px] font-bold text-[#1F3FE0] no-underline transition-colors hover:bg-[#B9C7FF] hover:text-[#142A9C] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#1F3FE0]">Open dashboard</Link>
        <Link to="/support" className="inline-flex min-h-[52px] items-center justify-center rounded-[14px] bg-white px-7 text-[17px] font-bold text-[#1F3FE0] no-underline transition-colors hover:bg-[#B9C7FF] hover:text-[#142A9C] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#1F3FE0]">Get help</Link>
      </div>
    </section>
  </main>
);

const SupportRoute: React.FC = () => {
  const { user, status, authError } = useAuth();
  if (status === 'checking') return <Spinner />;
  if (status === 'ok') {
    return (
      <AppShell user={user} authError={authError}>
        <Page><SupportPage /></Page>
      </AppShell>
    );
  }
  return <Page><SupportPage /></Page>;
};

// ── App ───────────────────────────────────────────────────────────────────────

const App: React.FC = () => (
  <BrowserRouter>
    <ThemeProvider>
      <AppErrorBoundary>
        <AuthProvider>
          <ToastProvider>
            <RouteSEO />
            <div className="aurora-bg" aria-hidden="true" />
            {SandboxBanner && (
              <React.Suspense fallback={null}>
                <SandboxBanner />
              </React.Suspense>
            )}
            <CookieBanner />
            <Routes>
              {/* Public — landing renders immediately, never gated on the auth API */}
              <Route path="/"         element={<PublicOnly renderWhileChecking><Page><LandingPage /></Page></PublicOnly>} />
              <Route path="/login"    element={<PublicOnly><Page><LoginPage /></Page></PublicOnly>} />
              <Route path="/register" element={<PublicOnly><Page><RegisterPage /></Page></PublicOnly>} />
              <Route path="/auth"     element={<PublicOnly><Page><AuthPage /></Page></PublicOnly>} />
              <Route path="/verify"   element={<VerifyRoute><Page><VerifyPage /></Page></VerifyRoute>} />
              <Route path="/forgot-password" element={<Page><ForgotPasswordPage /></Page>} />
              <Route path="/privacy"  element={<Page><PrivacyPage /></Page>} />
              <Route path="/terms"    element={<Page><TermsPage /></Page>} />
              <Route path="/cookies"  element={<Page><CookiePolicyPage /></Page>} />
              <Route path="/refund-policy" element={<Page><RefundPolicyPage /></Page>} />
              <Route path="/data-deletion" element={<Page><DataDeletionPage /></Page>} />
              <Route path="/contact"  element={<Page><ContactPage /></Page>} />
              <Route path="/support"  element={<SupportRoute />} />
              <Route path="/blog"     element={<Page><BlogPage /></Page>} />
              <Route path="/blog/:slug" element={<Page><BlogPage /></Page>} />

              {/* Onboarding — authenticated, no app shell */}
              <Route path="/onboarding" element={
                <RequireAuth shell={false} allowIncompleteOnboarding>
                  <Page><OnboardingPage /></Page>
                </RequireAuth>
              } />

              {/* Protected — user prop flows from context through AppShell */}
              <Route path="/dashboard"    element={<RequireAuth><Page><DashboardPage /></Page></RequireAuth>} />
              <Route path="/connect"      element={<RequireAuth><Page><ConnectPage /></Page></RequireAuth>} />
              <Route path="/connect.html" element={<RequireAuth><Page><ConnectPage /></Page></RequireAuth>} />
              <Route path="/rules"        element={<RequireAuth><Page><RulesPage /></Page></RequireAuth>} />
              <Route path="/automations"  element={<Navigate to="/rules" replace />} />
              <Route path="/contacts"     element={<RequireAuth><Page><ContactsPage /></Page></RequireAuth>} />
              <Route path="/analytics"    element={<RequireAuth><Page><AnalyticsPage /></Page></RequireAuth>} />
              <Route path="/billing"      element={<RequireAuth><Page><BillingPage /></Page></RequireAuth>} />
              <Route path="/settings"     element={<RequireAuth><Page><SettingsPage /></Page></RequireAuth>} />
              <Route path="/settings/profile" element={<RequireAuth><Page><SettingsProfileEditPage /></Page></RequireAuth>} />
              <Route path="/refund"       element={<RequireAuth><Page><RefundPage /></Page></RequireAuth>} />
              {SandboxToolsPage && (
                <Route path="/sandbox-tools" element={<RequireAuth><Page><SandboxToolsPage /></Page></RequireAuth>} />
              )}

              {/* Fallback */}
              <Route path="*" element={<Page><NotFoundPage /></Page>} />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </AppErrorBoundary>
    </ThemeProvider>
  </BrowserRouter>
);

export default App;
