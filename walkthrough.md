# Security Summary

ShagunShri Phase 1.5 introduces **Secure QR Lock**, separating authoritative recipient UPI payment configuration and transactional OTP authorization from ordinary celebration website editing:

- **Tenant & Role Isolation**: Backend endpoints (`/api/security/*`) restrict private celebration security metadata, audit trails, and simulated dev outbox inspection strictly to the authenticated celebration owner (`ownerEmail`). Cross-tenant hosts, public guests, family co-owners, and ordinary Super Admin operations are blocked from replacing recipient UPI QR destinations. Super Admins may only trigger **Emergency Freeze Gifting** for incident protection.
- **Public API & Cache Isolation**: `GET /api/demo-wedding` strips owner emails, UIDs, full guest lists, contribution ledgers, gift amounts, and UTRs. Unauthenticated calls to `GET /api/security/state/:weddingId` return a sanitized projection with `Cache-Control: no-store`, hiding `activeConfig` (`null`) whenever gifting is frozen.
- **Fresh Authentication, Bound HMAC OTP & 24-Hour Cooling**: Recipient lock activations and replacements require fresh 5-minute Google reauthentication, a 6-digit single-use HMAC-SHA256 OTP (5-minute expiry, 3-attempt lockout, 60-second resend cooldown, and 5/hour + 15/day account/IP rate limits) bound to the proposed UPI `configHash`, and a server-timestamped 24-hour cooling period (`86400000 ms`) with gifting frozen and a mandatory second reauthentication + new OTP post-cooling.
- **Emergency Freeze Gifting**: Immediately disables both Direct UPI Shagun QR rendering and Dedicated Gift Wishlist contribution submissions across UI (`DemoWeddingView.tsx`), context state (`TenantContext.tsx`), backend API (`server.ts`), and Firestore rules (`firestore.rules`).
- **Fail-Closed Email & Production Guarantees**: `RESEND_API_KEY` and `SHAGUNSHRI_OTP_HMAC_SECRET` remain strictly server-side. Production mode blocks simulated OTP issuance (`HTTP 503`), simulated outbox access (`HTTP 403`), and test-mode cooling clock advancement (`HTTP 403`). Quota exhaustion or failed Resend API delivery returns `HTTP 503` without bypassing verification.
- **Firestore & Infrastructure Isolation**: `firestore.rules` protects `secureQrConfigs` and enforces append-only immutability on `securityAuditLogs` (`allow update, delete: if false`). All Firebase, Cloudinary, and Resend resources remain completely isolated from Cotton Nest, and live payments remain disabled (`paymentsActive: false`).

## PoC Verification

- **End-to-End Backend Security Verification Suite (15/15 Checks Passed)**:
  - Verified cross-tenant isolation (`GET /api/security/state`, `/simulated-outbox`, `/reauth`, `/otp/send`) and strict RBAC enforcement (`public_guest`, `wedding_co_owner`, `other_host`, `platform_admin` blocked with `HTTP 403` from QR modification; `platform_admin` freeze succeeds with `HTTP 200`).
  - Verified fresh reauthentication enforcement (`HTTP 401` before `/reauth`, `300000 ms` TTL) and post-cooling reauthentication clearance (`HTTP 401` after cooling until new `/reauth` completes).
  - Verified OTP 5-minute expiry window (`300000 ms`), zero plaintext/HMAC leakage in responses, 60-second resend cooldown (`HTTP 429`), 3-attempt lockout (`attemptsRemaining: 2 -> 1 -> 0, lockedOut: true`), single-use consumption (`HTTP 400` on replay), `5/hour` rate limit (`HTTP 429`), and exact recipient `configHash` binding (`HTTP 400` on mismatched UPI).
  - Verified Security Email bypass prevention (QR OTP routes strictly to `state.securityEmail`; email change requires old+new OTP + 24-hour cooling) and server-side 24-hour cooling enforcement (`86400000 ms`, `HTTP 403` on premature finalization, `v1` archived and `v2` activated post-cooling).
  - Verified fail-closed production & Resend behavior (`NODE_ENV=production` returns `HTTP 403` for outbox/test clock and `HTTP 503` for simulated OTP; quota exhaustion at `10/10` and invalid Resend API key both return `HTTP 503`).
  - Verified `GET /api/demo-wedding` PII/amount/UTR stripping and `Cache-Control: no-store` with `activeConfig: null` under freeze.
- **Static & Build Checks**:
  - `npx eslint firestore.rules`: Passed (`exit 0`, zero warnings/errors).
  - `npm run lint` (`tsc --noEmit`) & Vite production build: Passed cleanly.
  - Client & built bundle (`dist/`) audit: Confirmed zero server secrets (`RESEND_API_KEY`, HMAC secret, Cloudinary secret) and zero Cotton Nest credentials/domains.
- **Environment Boundary Note**:
  - Live Firestore Security Rules Emulator execution (`firebase emulators:exec --only firestore`) could not be executed locally because the Java JRE (`java`) is not installed in this container.
  - Live Resend email delivery is awaiting `RESEND_API_KEY` provisioning and DNS verification (SPF, DKIM, DMARC) for `shagunshri.in`.
