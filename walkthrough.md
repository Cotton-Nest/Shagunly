# Security Summary

ShagunShri Option A security hardening aligns the platform with the AI Studio Starter Tier environment boundary while preserving all existing membership plans, celebration management features, Digital Bahi-Khata, wedding cards, Direct UPI Gifting, and Dedicated Gift Wishlists at 0% commission:

- **Cryptographic Firebase ID Token Verification & Freshness**: Sensitive backend routes (`/api/admin/verify`, `/api/security/*`) verify `Authorization: Bearer` Firebase ID tokens via `firebase-admin/auth`, checking signature validity, expiration, project audience (`gen-lang-client-0838797128`), verified email, and `auth_time` freshness within the previous 5 minutes (`<= 300s`). Client-supplied `actorRole`, `ownerEmail`, `ownerUserId`, email strings, and reauthentication flags are ignored.
- **Strict Demonstration Sandbox Isolation**: Demonstration sessions and simulated OTP flows operate exclusively in non-production development mode (`!isProduction && SHAGUNSHRI_ALLOW_DEMO_SANDBOX !== 'false'`) against synthetic demo fixture IDs using HMAC-signed server tokens (`demo.*`). Genuine Firebase accounts are rejected on demo fixtures, demo tokens are rejected on `/api/admin/verify`, and demo session issuance returns `HTTP 403` in production.
- **Starter Tier Ownership & Production Fail-Closed Guarantee**: Because the Starter Tier runtime service account is denied server-side Firestore access (`7 PERMISSION_DENIED`), authoritative server-side celebration ownership verification is not claimed in Option A. Non-demo celebrations and production builds fail closed (`HTTP 503` for QR mutations, `giftingFrozen: true` / `activeConfig: null` on security state checks, `paymentsActive: false`, `livePaymentsEnabled: false`, and `productionQrMutationsEnabled: false`).
- **Fail-Closed Guest Payment & Already-Open Tab Protection**: Guest modals (`DemoWeddingView.tsx`) re-fetch `GET /api/security/state/:weddingId` (`Cache-Control: no-store`) on open, on window `focus`, and on tab `visibilitychange`, purging any local UPI config if frozen or unreachable (`failClosed` on error) and hiding payment details (`CoupleDashboard.tsx` and `DemoWeddingView.tsx` never fall back to draft UPI strings). Emergency Freeze cannot remotely invalidate QR images already downloaded, printed, or shared outside ShagunShri.
- **Hardened Firestore Security Rules**: `firestore.rules` enforces owner-scoped private access on celebrations, contributions, guests, and memberships, makes `secureQrConfigs` and `securityAuditLogs` immutable to all client writes (`allow create, update, delete: if false`), and blocks all client reads/writes on backend-only collections (`otpChallenges`, `otpRateLimits`, `securitySecrets`) while restricting `emailQuotaMetrics` to verified admin reads.

## Verification

- **Static Build & Type Checks**:
  - Vite production build (`compile_applet`): Passed cleanly.
  - TypeScript type-check (`lint_applet` / `tsc --noEmit`, including `server.ts`, `src/`, and `firestore.rules.test.ts`): Passed with zero errors.
  - Security Rules Lint (`npx eslint firestore.rules`): Passed (`exit 0`).
- **Backend Option A Security Verification Suite**:
  - Production vs. dev flags (`/api/config`): Verified `paymentsActive: false`, `livePaymentsEnabled: false`, `productionQrMutationsEnabled: false`, and `demoSandboxEnabled: false` under `NODE_ENV=production`.
  - Token verification & spoofed claims (`/api/admin/verify`, `/api/security/*`): Verified rejection (`HTTP 401`) of missing tokens, malformed/forged RS256 JWTs, spoofed body fields, and demo tokens attempting admin access.
  - Production & Starter Tier fail-closed checks: Verified `NODE_ENV=production` returns `HTTP 403` for `/api/demo/session` and test-mode clock advancement, `HTTP 503` for mutations, and `failClosed: true` (`giftingFrozen: true`, `activeConfig: null`) on security state endpoints; verified non-demo celebration IDs return `HTTP 503` on security mutations in dev mode.
  - Dev sandbox Secure QR Lock lifecycle: Verified `HTTP 403` on co-owner/cross-host role spoofing, `HTTP 401` before reauth, `HTTP 429` OTP resend cooldown, 3-attempt OTP lockout, single-use OTP replay rejection (`HTTP 400`), `configHash` binding rejection (`HTTP 400`), 24-hour cooling premature finalize rejection (`HTTP 403`), mandatory post-cooling fresh reauthentication (`HTTP 401` before reauth -> `HTTP 200` after), post-cooling promotion to `v2`, and immediate Super Admin Emergency Freeze (`Cache-Control: no-store`, `activeConfig: null`).
- **Not Executed Headlessly (Documented Boundaries)**:
  - Live Firestore Emulator runtime test execution (`firestore.rules.test.ts`) was not executed in this container because Java (`java`) is not installed.
  - Live interactive Google OAuth popup signature with `auth_time <= 300s` requires an interactive browser session and was not executed headlessly (negative cryptographic validation against forged/missing/malformed tokens passed).

# Phase 2 — Multi-Celebration Architecture

ShagunShri has been expanded across all **13 celebration categories** while keeping Option C deferred on the existing AI Studio Starter Tier project and keeping real payments disabled at **0% platform commission**:

- **Canonical 13-Category Profiles (`/src/data/celebrationProfiles.ts`)**: Unified profile definitions (`wedding`, `engagement`, `anniversary`, `birthday`, `baby_shower`, `naming_ceremony`, `housewarming`, `mundan`, `thread_ceremony`, `retirement`, `graduation`, `festival_pooja`, `custom_celebration`) supplying honoree role labels (`partnerOneLabel`/`partnerTwoLabel`), `requireSecondHonoree` flag, occasion-specific starter event schedules, wishlist goals, and `formatHonoreeDisplayNames`.
- **Repository Separation (`/src/repositories/celebrationRepository.ts`)**: `ShagunShriDataRepository` separates UI/business logic (`TenantContext`) from Starter Tier local/Firestore persistence so future Option C migration swaps only the repository adapter without touching components. Option C backend files (`/server/firestoreSecurityStore.ts`, `/firestore.indexes.json`, `/firebase.json`) remain dormant (`SHAGUNSHRI_OPTION_C_STORAGE=memory`).
- **Multi-Celebration Demos, Onboarding, Routing & Card Studio**:
  - 4 seeded live demos (`aarav-ananya` Wedding, `rahul-priya` Engagement, `aman-riya` Griha Pravesh, `kavya-50th` 50th Birthday single-honoree).
  - `/c/:slug` and `/w/:slug` routing (`App.tsx`, `slugEngine.ts`, `seoRoutes.ts`) with category-preselected onboarding (`CreateWeddingModal.tsx`), category showcase (`LandingSections.tsx`), and occasion-aware/single-honoree-safe invitation rendering (`DemoWeddingView.tsx`, `WeddingCardCanvasPreview.tsx`, `PublicWeddingCardView.tsx`, `WeddingCardStudio.tsx`).
- **Development vs. Option C Boundary**:
  - **Working in Starter Tier Development**: All 13 celebration profiles, multi-celebration onboarding, `/c/:slug` & `/w/:slug` public pages, Digital Invitation Card Studio, Digital Bahi-Khata, Direct UPI / Wishlist UI previews (0% commission), 7-plan entitlement definitions, and dev sandbox Secure QR Lock + simulated Email OTP flow.
  - **Requires Option C Production Infrastructure**: Authoritative server-side Firestore ownership verification, persistent `secureQrConfigs` / `otpChallenges` / `otpRateLimits` / `securitySecrets` / `securityAuditLogs`, real email delivery quotas, and live production UPI / membership checkout activation.

