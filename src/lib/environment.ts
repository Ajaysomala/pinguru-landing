// Build-time environment identity.
//
// The testing-tools module tree is guarded at each use site by the
// __PG_NON_PRODUCTION_BUILD__ literal injected via `define` in
// vite.config.ts (driven by VITE_ENVIRONMENT). Guarding with the literal
// directly — not an imported constant — is deliberate: it lets the
// bundler dead-code-eliminate the whole tree from production bundles, so
// no test accounts, test card numbers, or testing endpoints can ship to
// real users. A production build must never contain those strings;
// docs/TESTING.md describes how to verify that.

export const BUILD_ENVIRONMENT: string = (
  import.meta.env.VITE_ENVIRONMENT
  || (import.meta.env.PROD ? 'production' : 'development')
).toLowerCase();
