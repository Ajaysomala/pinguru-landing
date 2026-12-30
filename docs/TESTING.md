# Frontend testing & environments

How to run PinGuru frontend in development, staging, and production, and
how the sandbox testing UI works. Backend contract and setup live in the
Pinguru backend repo: `docs/ENVIRONMENTS.md`, `docs/SANDBOX_TESTING.md`,
`docs/INSTAGRAM_TESTING.md` (backend PR #11).

## Environments

| | Development | Staging | Production |
|---|---|---|---|
| Build | `npm run dev` | `VITE_ENVIRONMENT=staging npm run build` | `npm run build` |
| `VITE_ENVIRONMENT` | `development` | `staging` | `production` (or unset) |
| `VITE_API_BASE_URL` | `/api` (Vite proxy) | staging API host | `https://api.pinguru.me` |
| Backend | local API, `ENVIRONMENT=development`, `SANDBOX_MODE=true` | FastAPI Cloud staging app, `ENVIRONMENT=staging`, `SANDBOX_MODE=true` | FastAPI Cloud prod, `ENVIRONMENT=production`, sandbox **off** |
| Sandbox UI | yes, if backend sandbox is on | yes, if backend sandbox is on | **never — code is eliminated from the bundle** |

Rules that keep production safe:

- Sandbox UI shows only when **both** are true: the build is
  non-production (`VITE_ENVIRONMENT` is `development`/`staging`/`test`)
  **and** the backend answers `GET /sandbox/status` (it 404s otherwise).
- The whole `src/sandbox/` module tree is behind a build-time literal
  flag (`__PG_NON_PRODUCTION_BUILD__`, set in `vite.config.ts`), so
  production bundles dead-code-eliminate it entirely.
- Never point a staging build at the production API, and never set
  `VITE_ENVIRONMENT=staging` for the pinguru.me deploy.

## Verify a production build is clean (mandatory before release)

```bash
npm run build
grep -riE '7878|test1234|sandbox' dist/ && echo "LEAK — do not deploy" || echo "clean"
```

Expected: no matches. (The word check is strict on purpose: the sandbox
module, route, banner, and test strings must all be absent.)

And confirm a staging build does include the sandbox UI:

```bash
VITE_ENVIRONMENT=staging VITE_API_BASE_URL=https://<staging-api-host> npm run build
grep -rl 'test1234' dist/assets/   # expect the sandbox chunk(s)
```

## Test accounts & test card (sandbox only)

- Sign in from the auth page sandbox card (one tap), or register with a
  test email and enter OTP **1234**:
  - `free@test1234.com` → Free plan
  - `starter@test1234.com` → Starter plan
  - `pro@test1234.com` → Pro plan
- Demo rules/contacts are seeded on login.
- Upgrade on Billing: test accounts get the sandbox checkout. Pay with
  card **7878 7878 7878 7878**, expiry **12/34**, CVV **123** (or the
  “Fill test card” button). Any other card declines with 402.
- **Sandbox tools** (banner link or `/sandbox-tools`): seed/reset demo
  data, simulate Razorpay billing events (activated/charged/halted/
  paused/resumed/cancelled/completed/expired), and simulate Instagram
  comment/DM/story-reply events through the real automation pipeline.

## QA checklist (frontend pass)

- [ ] Staging build shows the environment banner; production build has none
- [ ] Production `dist/` grep above is clean
- [ ] One-tap test login works for free/starter/pro; correct plan shown
- [ ] Free test account upgrades with the test card; plan flips without reload hacks
- [ ] Wrong card shows an honest decline; plan unchanged
- [ ] Sandbox tools: seed, Instagram “LINK please” comment, billing halted → resumed
- [ ] Real staging user (non-test email) still gets Razorpay test-mode checkout
- [ ] Mobile 360px: banner, auth card, checkout modal, tools page all usable

Full backend + Instagram QA checklists: backend repo
`docs/SANDBOX_TESTING.md` and `docs/INSTAGRAM_TESTING.md`.
