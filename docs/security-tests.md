# Security Test Pack

## CSRF

Coordinated with backend salvage PR 4. Rollout: backend deployed with
`LEGACY_SHARED_COOKIES=true` -> this frontend live everywhere ->
backend flag set to `false` (cookies become `__Host-` host-only on the
API host; everyone signs in once more). Full guide in the backend
repo: `docs/CSRF_TRUSTED_IP_ROLLOUT.md`.

1. Login; the response carries `csrf_token` and the app sends it as
   `X-CSRF-Token` on state-changing requests (in memory only, never
   storage). After a page reload it re-fetches `GET /auth/csrf`.
2. Send state-changing API request without `X-CSRF-Token`.
3. Expect `403 Invalid CSRF token`; the app refreshes the token and
   retries once, only for this rejection (not other 403s).
4. Send same request with the valid header.
5. Expect success.
6. Webhooks and Bearer-token calls need no CSRF token.

## Origin Validation

1. Send cookie-auth state-changing request with invalid `Origin`.
2. Expect `403 Invalid request origin`.
3. Repeat with allowed origin.
4. Expect success.

## Webhook Signature

1. POST Meta webhook payload with invalid signature.
2. Expect `403`.
3. POST Razorpay webhook payload with invalid signature.
4. Expect `400`.

## Plan Contract

1. Free user creates 6th automation rule.
2. Expect `403 Rule limit reached`.
3. Free user reaches 500 contacts, then new contact trigger.
4. Expect `403 Free plan contact limit reached`.

## Rate Limiting

1. Burst invalid login requests.
2. Expect `429` after threshold.

## Session Cookies

1. Verify auth/admin cookies are `HttpOnly`.
2. Verify `Secure` in production.
3. With `LEGACY_SHARED_COOKIES=false`, verify `__Host-pg_token` /
   `__Host-pg_csrf` are host-only: `Secure`, `Path=/`, no `Domain`.
4. Verify logout clears auth and CSRF cookies (all variants).
