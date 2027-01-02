# Testing PinGuru in development, staging and production

This guide covers the frontend half of PinGuru testing: how each
environment is built, how the sandbox (test) UI works, and the checks to
run before anything reaches production. The backend contract lives in the
Pinguru backend repo: `docs/ENVIRONMENTS.md`, `docs/SANDBOX_TESTING.md`
and `docs/INSTAGRAM_TESTING.md`.

**The one rule that matters:** test accounts, the test card and the
simulators exist only in development and staging. Production builds do
not contain that code at all, and the production backend refuses to boot
with sandbox mode on. Nothing in this guide needs a real payment, a real
Instagram DM, or a production secret.

## Environment matrix

| | Development | Staging | Production |
|---|---|---|---|
| Frontend | `npm run dev` (Vite, `http://localhost:5173`) | Preview/staging deploy, e.g. `staging.pinguru.me` | `https://pinguru.me` |
| Frontend build | dev server | `VITE_ENVIRONMENT=staging npm run build` | `npm run build` |
| `VITE_ENVIRONMENT` | `development` (default for the dev server) | `staging` | `production` or unset |
| `VITE_API_BASE_URL` | unset — Vite proxies `/api` to the local backend | staging API host | `https://api.pinguru.me` (default) |
| Backend | local API | separate FastAPI Cloud staging app | FastAPI Cloud production app |
| Backend `ENVIRONMENT` | `development` | `staging` | `production` |
| Backend `SANDBOX_MODE` | `true` | `true` | `false` — the app refuses to boot otherwise |
| Database | `pinguru_dev` | `pinguru_staging` | `pinguru` |
| Payments | sandbox mock provider (empty Razorpay keys) or Razorpay test mode | sandbox mock or Razorpay test mode | Razorpay live only |
| Instagram | simulator, or Meta dev app with tester accounts | simulator, or Meta dev/staging app with tester accounts | live Meta app, real accounts |
| Sandbox UI (banner, test sign-in, test checkout, sandbox tools) | yes, when the backend reports sandbox mode | yes, when the backend reports sandbox mode | **never — the code is eliminated from the bundle** |
| `GET /sandbox/status` | 200 | 200 | 404 |

Each environment has its own database, secrets, Meta webhook config and
Razorpay mode. Never point a staging build at the production API, never
set `VITE_ENVIRONMENT=staging` for the pinguru.me deploy, and never copy
production secrets or production user data into staging — seed demo data
instead.

## How the sandbox UI is gated

Two independent gates must both pass before any test UI appears:

1. **Build gate.** `vite.config.ts` turns `VITE_ENVIRONMENT` into the
   build-time literal `__PG_NON_PRODUCTION_BUILD__` (true only for
   `development`, `staging`, `test`). Every sandbox import is behind that
   literal, so production bundles dead-code-eliminate the whole
   `src/sandbox/` tree — banner, test sign-in card, test checkout,
   sandbox tools page, sidebar/drawer entry and route.
2. **Backend gate.** The UI only renders after `GET /sandbox/status`
   confirms sandbox mode. Outside sandbox mode every `/sandbox/*`
   endpoint returns 404, so a non-production build pointed at a
   production API shows no test UI.

What testers see in development/staging:

- An **environment banner** at the top of every page naming the
  environment and the API base, so it is always obvious which backend
  you are talking to. It sits in normal page flow and never covers the
  sidebar, header, drawer or bottom bar.
- A **test sign-in card** on the login page with one-tap sign-in per plan.
- A **test checkout** on Plan & Billing for test accounts, instead of
  Razorpay.
- **Sandbox tools** in the sidebar (drawer on phones) and at
  `/sandbox-tools`: demo data seed/reset, billing-event and Instagram
  simulators, test account/card reference, and a QA checklist whose
  ticks are stored only in that browser's local storage.

## Environment variables

Frontend (this repo; values are build-time and public — never put a
secret in a `VITE_` variable):

| Variable | Development | Staging | Production |
|---|---|---|---|
| `VITE_ENVIRONMENT` | `development` or unset | `staging` | `production` or unset |
| `VITE_API_BASE_URL` | unset (uses the `/api` dev proxy) | `https://<staging-api-host>` | unset (defaults to `https://api.pinguru.me`) |
| `VITE_API_TARGET` | local backend URL for the dev proxy, if not `http://127.0.0.1:8000` | — | — |

Backend (Pinguru repo, set per environment in FastAPI Cloud or your
local `.env`; see `docs/ENVIRONMENTS.md` there for the full list).
Names only — generate separate values per environment and never copy
production values into staging:

- Identity: `ENVIRONMENT`, `SANDBOX_MODE`, `BASE_URL`, `FRONTEND_URL`,
  `DB_NAME`, `MONGODB_URI`
- Secrets: `JWT_SECRET`, `ENCRYPTION_KEY`, `ADMIN_API_KEY`,
  `ADMIN_PASSWORD_HASH`, `ADMIN_RECOVERY_EMAIL` (required when
  `ADMIN_EMAIL` is set), `DEFAULT_OAUTH_PASSWORD`
- Meta/Instagram: `META_APP_ID`, `META_APP_SECRET` / `IG_APP_SECRET`,
  `META_WEBHOOK_VERIFY_TOKEN` (a different random string per
  environment), `INSTAGRAM_REDIRECT_URI`
- Razorpay: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`,
  `RAZORPAY_WEBHOOK_SECRET`, `RAZORPAY_PLAN_*` — empty keys select the
  sandbox mock provider in dev/staging; `rzp_test_…` for Razorpay test
  mode; `rzp_live_…` only in production (the backend refuses to boot
  with sandbox mode and a live key)
- WhatsApp handoff: keep `WHATSAPP_*` empty until per-user numbers are
  configured; links (`wa.me`) work without Cloud API credentials

## Setting up staging (FastAPI Cloud)

1. Create a **second** FastAPI Cloud app for staging (for example
   `pinguru-api-staging`) pointing at the backend repo. Do not reuse the
   production app.
2. Set its variables: `ENVIRONMENT=staging`, `SANDBOX_MODE=true`,
   `DB_NAME=pinguru_staging`, staging `BASE_URL` and `FRONTEND_URL`,
   staging-only secrets (above), Razorpay empty or test-mode values,
   and a staging `META_WEBHOOK_VERIFY_TOKEN`. Staging gets the same
   strict validation as production, so missing or placeholder secrets
   fail the boot — that is expected; fill them in rather than weakening
   the checks.
3. Use a separate MongoDB database (`pinguru_staging`), ideally with a
   staging-only database user.
4. Deploy the frontend preview with `VITE_ENVIRONMENT=staging` and
   `VITE_API_BASE_URL=https://<staging-api-host>`, and set the backend
   `FRONTEND_URL` to that preview origin (CORS and cookies derive from
   it). Sibling subdomains (for example `staging.pinguru.me` +
   `api-staging.pinguru.me`) keep auth cookies working.
5. Smoke test: `GET /health` is ok, `GET /sandbox/status` returns 200 on
   staging and 404 on production, the staging site shows the amber
   environment banner, and test sign-in works.

## Testing with real Instagram accounts (Meta testers)

The simulator covers automation logic without Instagram. For a real
comment → DM run in dev/staging you need Meta tester accounts:

1. In the Meta developer dashboard, add the Instagram Professional
   accounts you will test with as testers/roles on the dev (or staging)
   Meta app, and accept the invites from those accounts. Sandbox
   simulator testing needs no tester accounts.
2. Point that app's webhook at `https://<staging-api-host>/webhook/instagram`
   with the **staging** `META_WEBHOOK_VERIFY_TOKEN`. One Meta app has one
   webhook URL per object, so use a separate dev/staging Meta app if
   production webhooks must keep flowing to production.
3. Make sure `BASE_URL`, `FRONTEND_URL` and `INSTAGRAM_REDIRECT_URI`
   match the staging hosts exactly — mismatches are the usual cause of
   OAuth failures.
4. Connect a tester Instagram account in the staging app, comment the
   keyword from a second tester account, and confirm the DM arrives.
   Then send `STOP` and confirm later keyword DMs no longer send.
   Full detail: backend `docs/INSTAGRAM_TESTING.md`.

## Test accounts, OTP and test card

Development/staging only. These strings must never appear in a
production bundle (see the grep check below).

| Account | Plan |
|---|---|
| `free@test1234.com` | Free |
| `starter@test1234.com` | Starter |
| `pro@test1234.com` | Pro |

- Sign in with one tap from the test sign-in card, or use any
  `@test1234.com` email in the normal form with OTP **`1234`**.
  Demo automations and contacts are seeded on login.
- Upgrade on Plan & Billing: test accounts get the test checkout.
  Pay with card **`7878 7878 7878 7878`**, expiry **`12/34`**, CVV
  **`123`** (or the "Fill test card" button). The plan activates through
  the real billing webhook handler; no money moves. Any other card
  declines — test that too, and confirm the plan is unchanged.
- Sandbox tools (`/sandbox-tools`) can also seed/reset demo data,
  simulate billing events (`subscription.activated`, `.charged`,
  `.halted`, `.paused`, `.resumed`, `.cancelled`, `.completed`,
  `.expired`) and simulate Instagram comment/DM/story-reply events
  through the real automation pipeline. Only the Instagram send and the
  payment are simulated.

## QA checklist

The same list is on the sandbox tools page, where each tester can tick
items off (ticks persist in that browser only):

- [ ] Environment banner names the right environment and API base;
      production shows no banner
- [ ] Test sign-in works for Free, Starter and Pro; the sidebar shows
      the correct plan for each
- [ ] Seed demo data, then simulate a "LINK please" comment — a
      simulated DM is recorded on Dashboard/Contacts/Analytics
- [ ] Buy a plan with the test card; the plan flips immediately.
      A wrong card declines honestly and the plan is unchanged
- [ ] Upgrade, then send "Halted" — plan drops to Free; "Resumed"
      restores it
- [ ] Simulate a `STOP` DM — the contact is opted out and later keyword
      DMs do not send
- [ ] WhatsApp handoff (Starter/Pro): the simulated DM contains a
      `wa.me` link; no real WhatsApp message is sent
- [ ] Real staging user (non-test email) still gets Razorpay test-mode
      checkout, not the test checkout
- [ ] Phone width (~390px): banner, test sign-in card, test checkout,
      sandbox tools and drawer are all usable, with nothing covered by
      the bottom bar
- [ ] Reset the test account when finished

## Verify a production build is clean (mandatory before release)

```bash
npm run build
grep -riE '7878|test1234|sandbox' dist/ && echo "LEAK — do not deploy" || echo "clean"
```

Expected: no matches. The word check is strict on purpose — the sandbox
module, route, banner, sidebar entry and test strings must all be absent
from production. If anything matches, do not deploy; a sandbox import has
escaped its build-time literal gate.

And confirm a staging build does include the sandbox UI:

```bash
VITE_ENVIRONMENT=staging VITE_API_BASE_URL=https://<staging-api-host> npm run build
grep -rl 'test1234' dist/assets/   # expect the sandbox chunks
```

Also run `npm run lint` (0 errors) before pushing.

## Deploy order

1. **Backend first.** Deploy the backend to staging, confirm
   `/health` and `/sandbox/status`, then deploy the staging frontend
   build that points at it. The frontend is safe to deploy first (the
   banner and tools stay hidden until the backend reports sandbox
   mode), but backend-first makes verification immediate.
2. Run the QA checklist above on staging, including one real
   comment → DM + `STOP` pass with Meta tester accounts if Instagram
   behaviour changed.
3. **Production:** merge, deploy the backend with
   `ENVIRONMENT=production` and `SANDBOX_MODE=false`, then deploy the
   production frontend build after the grep check passes. Verify
   `GET /sandbox/status` returns 404 on production and the live site
   shows no environment banner.

## Known pending items (clear redesign)

- **Binary brand icons** are not yet in `public/` on the
  `redesign/clear` branch: `favicon.ico`, `favicon-48.png`,
  `favicon-96.png`, `apple-touch-icon.png`, `icon-192.png` and
  `icon-512.png` need a manual upload (the push tooling is text-only),
  after which the `<link>` and manifest PNG entries can be re-added —
  see the comment in `index.html`. Until then only `favicon.svg` is
  referenced, so nothing 404s.
- The **og:image banner** likely still shows the old branding and needs
  regenerating with the new logo before the redesign ships.
