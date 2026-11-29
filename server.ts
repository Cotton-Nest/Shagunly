import 'dotenv/config';
import express from 'express';
import crypto from 'crypto';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';
import {
  INITIAL_AARAV_ANANYA_DEMO,
  INITIAL_SEEDED_WEDDINGS,
  SHAGUNLY_BRAND,
  SHAGUNLY_FAQS,
  WEDDING_THEMES,
} from './src/data/shagunlyData';
import {
  SecureQrConfigState,
  SecurityOtpActionType,
  SecurityActorRole,
  SecurityAuditRecord,
  SimulatedTransactionalEmailMessage,
  EmailQuotaMetrics,
  parseAndValidateUpiQrPayload,
  buildShagunShriOtpEmailTemplate,
  computeRecipientConfigHashClient,
} from './src/data/secureQrLock';
import { calculatePackageBuilderSummary } from './src/data/membershipArchitecture';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = parseInt(process.env.PORT || '3000', 10);
const FIREBASE_PROJECT_ID =
  (process.env.VITE_SHAGUNLY_FIREBASE_PROJECT_ID || '').trim() || 'gen-lang-client-0838797128';
const FIRESTORE_DATABASE_ID =
  (process.env.VITE_SHAGUNLY_FIRESTORE_DATABASE_ID || '').trim() ||
  'ai-studio-shugunly-2c225eb2-965b-40b1-9f37-63b5c34d431a';
const isServerlessRuntime = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const isProduction =
  process.env.NODE_ENV === 'production' ||
  process.env.VERCEL_ENV === 'production' ||
  isServerlessRuntime;

// Explicit non-production dev sandbox toggle — NEVER enabled in production or serverless memory
const isDemoSandboxEnabled =
  !isProduction &&
  !isServerlessRuntime &&
  process.env.SHAGUNSHRI_ALLOW_DEMO_SANDBOX !== 'false';

// Fixed, isolated synthetic demonstration fixture IDs
const DEMO_WEDDING_FIXTURE_IDS = new Set<string>(
  INITIAL_SEEDED_WEDDINGS.map((w) => w.id || 'wedding_aarav_ananya')
);

// Initialize Firebase Admin Auth ONLY (Starter Tier blocks firebase-admin/firestore & IAM user lookups)
const adminApp =
  getApps().length > 0
    ? getApp()
    : initializeApp({ projectId: FIREBASE_PROJECT_ID });
const adminAuth = getAuth(adminApp);

// Server-side trusted administrator registry (real Google-verified admin accounts only)
const TRUSTED_SUPER_ADMIN_EMAILS = new Set<string>([
  'adityaa.451485@gmail.com',
  'founder@shagunly.in',
  ...(process.env.SHAGUNLY_SUPER_ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean),
]);

const ALLOWED_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB strict ceiling

// =============================================================================
// PHASE 1.5 — MANDATORY SECURITY & DATA PROTECTION ENGINE
// Cryptographic Firebase ID Token Verification, Isolated Dev Demo Tokens,
// Authoritative Secure QR Lock, Keyed HMAC OTP Engine, and Resend Quota Guard
// =============================================================================

const SERVER_OTP_HMAC_SECRET =
  (process.env.SHAGUNSHRI_OTP_HMAC_SECRET || '').trim() ||
  crypto.randomBytes(32).toString('hex');

const DEMO_SANDBOX_HMAC_SECRET =
  (process.env.SHAGUNSHRI_DEMO_SANDBOX_SECRET || '').trim() ||
  crypto.randomBytes(32).toString('hex');

const RESEND_API_KEY = (process.env.RESEND_API_KEY || '').trim();
const SECURITY_FROM_EMAIL =
  (process.env.SHAGUNSHRI_SECURITY_FROM_EMAIL || 'security@shagunshri.in').trim();

// Guard against Cotton Nest sender reuse
const isResendLiveConfigured =
  Boolean(RESEND_API_KEY) &&
  !SECURITY_FROM_EMAIL.toLowerCase().includes('cotton');

const DAILY_EMAIL_LIMIT = Math.max(
  10,
  parseInt(process.env.SHAGUNSHRI_RESEND_DAILY_QUOTA || '100', 10)
);
const MONTHLY_EMAIL_LIMIT = Math.max(
  100,
  parseInt(process.env.SHAGUNSHRI_RESEND_MONTHLY_QUOTA || '3000', 10)
);
const DAILY_SECURITY_RESERVED = 25; // Reserved daily capacity for security-critical OTPs

// OTP Security Constants (Section 6)
const OTP_EXPIRY_MS = 5 * 60 * 1000; // 5-minute expiry
const OTP_MAX_ATTEMPTS = 3; // Maximum 3 incorrect attempts
const OTP_RESEND_COOLDOWN_MS = 60 * 1000; // Minimum 60-second resend cooldown
const OTP_HOURLY_LIMIT = 5; // Configurable hourly request limit per account/IP
const OTP_DAILY_LIMIT = 15; // Configurable daily request limit per account/IP
const FRESH_GOOGLE_AUTH_WINDOW_MS = 5 * 60 * 1000; // 5-minute fresh Google reauth window
const COOLING_PERIOD_24H_MS = 24 * 60 * 60 * 1000; // Strict 24-hour cooling period

interface ServerOtpChallengeRecord {
  challengeId: string;
  weddingId: string;
  ownerEmail: string;
  targetEmail: string;
  actionType: SecurityOtpActionType;
  configHash: string;
  targetVersion: number;
  hmacDigestHex: string; // Keyed HMAC-SHA256 digest — plaintext OTP is NEVER stored here
  issuedAtMs: number;
  expiresAtMs: number;
  failedAttempts: number;
  consumed: boolean;
  invalidated: boolean;
  deliveryMode: 'resend_live' | 'simulated_isolated_outbox';
}

interface VerifiedActionAuthorizationGrant {
  grantToken: string;
  weddingId: string;
  ownerEmail: string;
  actionType: SecurityOtpActionType;
  configHash: string;
  targetVersion: number;
  verifiedAtMs: number;
  expiresAtMs: number;
  consumed: boolean;
  deliveryMode: 'resend_live' | 'simulated_isolated_outbox';
}

// Authoritative Backend Stores
const secureQrStateByWeddingId = new Map<string, SecureQrConfigState>();
const activeOtpChallengesByKey = new Map<string, ServerOtpChallengeRecord>(); // key: `${weddingId}:${actionType}`
const verifiedActionGrants = new Map<string, VerifiedActionAuthorizationGrant>(); // key: grantToken
const freshGoogleReauthByKey = new Map<string, number>(); // key: `${weddingId}:${email.toLowerCase()}` -> timestampMs
const simulatedEmailOutboxByWedding = new Map<string, SimulatedTransactionalEmailMessage[]>();
const otpRequestTimestampsByActor = new Map<string, number[]>(); // key: account or IP -> list of request epoch ms

let emailSentTodayCount = 3;
let emailSentMonthCount = 24;

function formatDisplayTime(ms: number): string {
  return new Date(ms).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function computeOtpHmacDigest(params: {
  challengeId: string;
  weddingId: string;
  ownerEmail: string;
  actionType: SecurityOtpActionType;
  configHash: string;
  targetVersion: number;
  expiresAtMs: number;
  otpCode: string;
}): string {
  const payload = [
    params.challengeId,
    params.weddingId,
    params.ownerEmail.toLowerCase(),
    params.actionType,
    params.configHash,
    String(params.targetVersion),
    String(params.expiresAtMs),
    params.otpCode,
  ].join(':');
  return crypto
    .createHmac('sha256', SERVER_OTP_HMAC_SECRET)
    .update(payload)
    .digest('hex');
}

function initializeAuthoritativeSecureQrStore() {
  const nowMs = Date.now();
  const initialLockedAtMs = nowMs - 3 * 24 * 60 * 60 * 1000;
  const initialLockedAtIso = new Date(initialLockedAtMs).toISOString();

  for (const w of INITIAL_SEEDED_WEDDINGS) {
    const weddingId = w.id || 'wedding_aarav_ananya';
    const ownerEmail = (w.ownerEmail || 'aarav.ananya@demo.shagunly.in').toLowerCase();
    const upiId = `simulated.nonpayable.${w.slug.replace(/-/g, '.')}@shagunshri-demo`;
    const recipientName = `${w.recipientAccountHolder || w.coupleNames} (Synthetic Demo — Non-Payable)`;
    const configHash = computeRecipientConfigHashClient(upiId, recipientName);
    const demoQrPayload = `shagunshri-sim-nonpayable://demo-qr?weddingId=${encodeURIComponent(
      weddingId
    )}&configHash=${encodeURIComponent(configHash)}&payable=false`;
    const defaultSecurityEmail = `security.${w.slug.replace(/-/g, '.')}@shagunshri-vault.in`;

    const initialState: SecureQrConfigState = {
      weddingId,
      coupleNames: w.coupleNames,
      slug: w.slug,
      ownerUserId: w.ownerUserId || `user_${weddingId}`,
      ownerEmail,
      securityEmail: defaultSecurityEmail,
      securityEmailVerified: true,
      securityEmailVerifiedAtIso: initialLockedAtIso,
      isSecurityEmailSameAsGoogleLogin: defaultSecurityEmail.toLowerCase() === ownerEmail,
      pendingSecurityEmailChange: null,
      lockStatus: 'locked_active',
      giftingFrozen: false,
      activeConfig: {
        version: 1,
        recipientName,
        upiId,
        configHash,
        demoQrPayload,
        lockedAtMs: initialLockedAtMs,
        lockedAtIso: initialLockedAtIso,
        lockedAtDisplay: formatDisplayTime(initialLockedAtMs),
        approvedByEmail: ownerEmail,
        approvedViaSecurityEmail: defaultSecurityEmail,
      },
      pendingReplacement: null,
      configHistory: [],
      securityAuditTrail: [
        {
          id: `sec_audit_init_${weddingId}_1`,
          weddingId,
          timestampMs: initialLockedAtMs,
          timestampIso: initialLockedAtIso,
          displayTime: formatDisplayTime(initialLockedAtMs),
          actorEmail: ownerEmail,
          actorRole: 'wedding_owner',
          eventType: 'SECURITY_EMAIL_VERIFIED',
          summary: `Verified dedicated Registered Security Email (${defaultSecurityEmail}) separate from Google login account.`,
        },
        {
          id: `sec_audit_init_${weddingId}_2`,
          weddingId,
          timestampMs: initialLockedAtMs + 60000,
          timestampIso: new Date(initialLockedAtMs + 60000).toISOString(),
          displayTime: formatDisplayTime(initialLockedAtMs + 60000),
          actorEmail: ownerEmail,
          actorRole: 'wedding_owner',
          eventType: 'INITIAL_QR_LOCKED',
          summary: `Locked Secure QR Configuration v1 for ${recipientName} (${upiId}) after fresh Google Reauthentication and Email OTP verification.`,
          configVersion: 1,
          configHash,
        },
      ],
      updatedAtMs: initialLockedAtMs,
      updatedAtIso: initialLockedAtIso,
    };

    secureQrStateByWeddingId.set(weddingId, initialState);
    simulatedEmailOutboxByWedding.set(weddingId, [
      {
        id: `sim_email_init_${weddingId}`,
        weddingId,
        toEmail: defaultSecurityEmail,
        fromEmail: SECURITY_FROM_EMAIL,
        subject: 'ShagunShri — Secure QR Lock v1 Activated',
        bodyText: `Namaste,\n\nYour ShagunShri Secure QR Lock (v1) has been activated for ${w.coupleNames}.\n\nLocked Recipient Name: ${recipientName}\nLocked UPI ID: ${upiId}\nConfiguration Hash: ${configHash}\n\nNormal website editing cannot modify this payment destination. Any future QR replacement requires fresh Google Reauthentication, Email OTP verification, a 24-hour cooling period with gifting frozen, and final OTP confirmation.\n\nWarm regards,\nShagunShri Security Team\nShagun se sapno tak...`,
        category: 'security_notification',
        sentAtMs: initialLockedAtMs + 60000,
        sentAtDisplay: formatDisplayTime(initialLockedAtMs + 60000),
        deliveryMode: 'simulated_isolated_outbox',
      },
    ]);
  }
}

initializeAuthoritativeSecureQrStore();

function getOrCreateSecureQrState(
  weddingId: string,
  fallbackMeta?: { coupleNames?: string; slug?: string; ownerEmail?: string; ownerUserId?: string }
): SecureQrConfigState {
  const existing = secureQrStateByWeddingId.get(weddingId);
  if (existing) {
    // Evaluate if 24-hour cooling period has elapsed based on trusted server timestamp
    const nowMs = Date.now();
    if (
      existing.pendingReplacement &&
      existing.pendingReplacement.status === 'cooling_24h' &&
      nowMs >= existing.pendingReplacement.coolingEndsAtMs
    ) {
      existing.pendingReplacement.status = 'ready_for_final_unlock';
    }
    if (
      existing.pendingSecurityEmailChange &&
      existing.pendingSecurityEmailChange.status === 'cooling_24h' &&
      nowMs >= existing.pendingSecurityEmailChange.coolingEndsAtMs
    ) {
      existing.pendingSecurityEmailChange.status = 'ready_to_finalize';
    }
    return existing;
  }

  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const ownerEmail = (fallbackMeta?.ownerEmail || 'host@shagunshri.in').toLowerCase();
  const newState: SecureQrConfigState = {
    weddingId,
    coupleNames: fallbackMeta?.coupleNames || 'Celebration Host',
    slug: fallbackMeta?.slug || weddingId,
    ownerUserId: fallbackMeta?.ownerUserId || `user_${weddingId}`,
    ownerEmail,
    securityEmail: null,
    securityEmailVerified: false,
    isSecurityEmailSameAsGoogleLogin: false,
    pendingSecurityEmailChange: null,
    lockStatus: 'unregistered',
    giftingFrozen: false,
    activeConfig: null,
    pendingReplacement: null,
    configHistory: [],
    securityAuditTrail: [],
    updatedAtMs: nowMs,
    updatedAtIso: nowIso,
  };
  secureQrStateByWeddingId.set(weddingId, newState);
  if (!simulatedEmailOutboxByWedding.has(weddingId)) {
    simulatedEmailOutboxByWedding.set(weddingId, []);
  }
  return newState;
}

function appendSecurityAudit(
  state: SecureQrConfigState,
  params: {
    actorEmail: string;
    actorRole: SecurityActorRole;
    eventType: SecurityAuditRecord['eventType'];
    summary: string;
    configVersion?: number;
    configHash?: string;
  }
) {
  const nowMs = Date.now();
  const entry: SecurityAuditRecord = {
    id: `sec_audit_${nowMs}_${crypto.randomBytes(3).toString('hex')}`,
    weddingId: state.weddingId,
    timestampMs: nowMs,
    timestampIso: new Date(nowMs).toISOString(),
    displayTime: formatDisplayTime(nowMs),
    actorEmail: params.actorEmail,
    actorRole: params.actorRole,
    eventType: params.eventType,
    summary: params.summary,
    configVersion: params.configVersion,
    configHash: params.configHash,
  };
  state.securityAuditTrail = [entry, ...state.securityAuditTrail].slice(0, 100);
  state.updatedAtMs = nowMs;
  state.updatedAtIso = entry.timestampIso;
}

async function deliverSecurityEmail(params: {
  weddingId: string;
  toEmail: string;
  subject: string;
  bodyText: string;
  category: 'otp_verification' | 'security_notification';
  actionType?: SecurityOtpActionType;
}): Promise<{ delivered: boolean; error?: string; mode: 'resend_live' | 'simulated_isolated_outbox' }> {
  // Check quota limits (Section 4)
  if (emailSentTodayCount >= DAILY_EMAIL_LIMIT || emailSentMonthCount >= MONTHLY_EMAIL_LIMIT) {
    return {
      delivered: false,
      mode: isResendLiveConfigured ? 'resend_live' : 'simulated_isolated_outbox',
      error:
        'Transactional email allowance is currently exhausted. For your protection, ShagunShri never bypasses OTP verification when email delivery is unavailable. Please try again after quota reset.',
    };
  }

  // Reserve capacity for security-sensitive OTP operations when approaching daily limit
  const remainingDaily = DAILY_EMAIL_LIMIT - emailSentTodayCount;
  if (params.category !== 'otp_verification' && remainingDaily <= DAILY_SECURITY_RESERVED) {
    return {
      delivered: false,
      mode: isResendLiveConfigured ? 'resend_live' : 'simulated_isolated_outbox',
      error: 'Non-critical email paused to preserve reserved daily security OTP capacity.',
    };
  }

  const nowMs = Date.now();
  if (isResendLiveConfigured) {
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: `ShagunShri Security <${SECURITY_FROM_EMAIL}>`,
          to: [params.toEmail],
          subject: params.subject,
          text: params.bodyText,
        }),
      });
      if (!response.ok) {
        return {
          delivered: false,
          mode: 'resend_live',
          error:
            'Email delivery via Resend failed. Security-sensitive operation is temporarily blocked — OTP verification is never bypassed.',
        };
      }
      emailSentTodayCount += 1;
      emailSentMonthCount += 1;
      return { delivered: true, mode: 'resend_live' };
    } catch {
      return {
        delivered: false,
        mode: 'resend_live',
        error:
          'Unable to reach transactional email service. Security-sensitive operation is temporarily blocked — OTP verification is never bypassed.',
      };
    }
  }

  // Simulated isolated email delivery (Section 4: until Resend configuration and domain verification are complete)
  emailSentTodayCount += 1;
  emailSentMonthCount += 1;
  const list = simulatedEmailOutboxByWedding.get(params.weddingId) || [];
  const msg: SimulatedTransactionalEmailMessage = {
    id: `sim_email_${nowMs}_${crypto.randomBytes(3).toString('hex')}`,
    weddingId: params.weddingId,
    toEmail: params.toEmail,
    fromEmail: SECURITY_FROM_EMAIL,
    subject: params.subject,
    bodyText: params.bodyText,
    category: params.category,
    actionType: params.actionType,
    sentAtMs: nowMs,
    sentAtDisplay: formatDisplayTime(nowMs),
    deliveryMode: 'simulated_isolated_outbox',
  };
  simulatedEmailOutboxByWedding.set(params.weddingId, [msg, ...list].slice(0, 30));
  return { delivered: true, mode: 'simulated_isolated_outbox' };
}

function getEmailQuotaMetrics(): EmailQuotaMetrics {
  return {
    provider: 'Resend Transactional Email (Free Plan)',
    mode: isResendLiveConfigured ? 'resend_live' : 'simulated_isolated',
    fromAddress: SECURITY_FROM_EMAIL,
    dailySent: emailSentTodayCount,
    dailyLimit: DAILY_EMAIL_LIMIT,
    dailyReservedForSecurity: DAILY_SECURITY_RESERVED,
    monthlySent: emailSentMonthCount,
    monthlyLimit: MONTHLY_EMAIL_LIMIT,
    isQuotaExhausted:
      emailSentTodayCount >= DAILY_EMAIL_LIMIT || emailSentMonthCount >= MONTHLY_EMAIL_LIMIT,
  };
}

function checkRateLimitForOtp(actorKey: string, nowMs: number): { allowed: boolean; reason?: string } {
  const history = (otpRequestTimestampsByActor.get(actorKey) || []).filter(
    (ts) => nowMs - ts < 24 * 60 * 60 * 1000
  );
  const lastHour = history.filter((ts) => nowMs - ts < 60 * 60 * 1000);
  if (lastHour.length >= OTP_HOURLY_LIMIT) {
    return {
      allowed: false,
      reason: `Hourly OTP request limit reached (${OTP_HOURLY_LIMIT}/hour). Please wait before requesting another code.`,
    };
  }
  if (history.length >= OTP_DAILY_LIMIT) {
    return {
      allowed: false,
      reason: `Daily OTP request limit reached (${OTP_DAILY_LIMIT}/day). Please try again tomorrow.`,
    };
  }
  return { allowed: true };
}

function recordOtpRateLimitHit(actorKey: string, nowMs: number) {
  const history = (otpRequestTimestampsByActor.get(actorKey) || []).filter(
    (ts) => nowMs - ts < 24 * 60 * 60 * 1000
  );
  history.push(nowMs);
  otpRequestTimestampsByActor.set(actorKey, history);
}

type DemoSandboxPersona =
  | 'wedding_owner'
  | 'wedding_co_owner'
  | 'other_host'
  | 'public_guest'
  | 'platform_admin_demo'
  | 'dev_super_admin';

interface VerifiedFirebaseCaller {
  kind: 'firebase';
  uid: string;
  email: string;
  emailVerified: true;
  authTimeMs: number;
  isFreshAuth: boolean;
  validUntilMs: number;
  decoded: DecodedIdToken;
}

interface VerifiedDemoCaller {
  kind: 'demo';
  uid: string;
  email: string;
  persona: DemoSandboxPersona;
  role: SecurityActorRole;
  boundWeddingId: string;
  authTimeMs: number;
  isFreshAuth: boolean;
  validUntilMs: number;
}

type ResolvedCallerAuth =
  | { kind: 'anonymous' }
  | { kind: 'invalid'; status: number; reason: string }
  | VerifiedFirebaseCaller
  | VerifiedDemoCaller;

function signDemoSandboxToken(payload: {
  uid: string;
  email: string;
  persona: DemoSandboxPersona;
  role: SecurityActorRole;
  boundWeddingId: string;
  authTimeMs: number;
  expMs: number;
}): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', DEMO_SANDBOX_HMAC_SECRET)
    .update(encoded)
    .digest('base64url');
  return `demo.${encoded}.${sig}`;
}

function verifyDemoSandboxToken(token: string): ResolvedCallerAuth {
  if (!isDemoSandboxEnabled) {
    return {
      kind: 'invalid',
      status: 403,
      reason: 'Demonstration authentication tokens are strictly rejected in production.',
    };
  }
  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== 'demo') {
    return { kind: 'invalid', status: 401, reason: 'Malformed demonstration session token.' };
  }
  const [, encoded, providedSig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', DEMO_SANDBOX_HMAC_SECRET)
    .update(encoded)
    .digest('base64url');
  const a = Buffer.from(providedSig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { kind: 'invalid', status: 401, reason: 'Invalid demonstration token signature.' };
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    const nowMs = Date.now();
    if (!parsed.expMs || nowMs > Number(parsed.expMs)) {
      return { kind: 'invalid', status: 401, reason: 'Demonstration session token expired.' };
    }
    const authTimeMs = Number(parsed.authTimeMs || 0);
    const validUntilMs = authTimeMs + FRESH_GOOGLE_AUTH_WINDOW_MS;
    const isFreshAuth = authTimeMs > 0 && nowMs <= validUntilMs;
    return {
      kind: 'demo',
      uid: String(parsed.uid || ''),
      email: String(parsed.email || '').toLowerCase(),
      persona: parsed.persona as DemoSandboxPersona,
      role: parsed.role as SecurityActorRole,
      boundWeddingId: String(parsed.boundWeddingId || ''),
      authTimeMs,
      isFreshAuth,
      validUntilMs: authTimeMs > 0 ? validUntilMs : 0,
    };
  } catch {
    return { kind: 'invalid', status: 401, reason: 'Corrupted demonstration session token.' };
  }
}

async function resolveCallerAuth(req: express.Request): Promise<ResolvedCallerAuth> {
  const authHeader = String(req.headers.authorization || '').trim();
  if (!authHeader) {
    return { kind: 'anonymous' };
  }
  if (!authHeader.startsWith('Bearer ')) {
    return { kind: 'invalid', status: 401, reason: 'Unsupported Authorization header format.' };
  }
  const token = authHeader.slice(7).trim();
  if (!token) {
    return { kind: 'invalid', status: 401, reason: 'Empty Bearer token.' };
  }

  if (token.startsWith('demo.')) {
    return verifyDemoSandboxToken(token);
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    if (decoded.aud !== FIREBASE_PROJECT_ID) {
      return {
        kind: 'invalid',
        status: 401,
        reason: 'Firebase ID token does not belong to the ShagunShri Firebase project.',
      };
    }
    const email = String(decoded.email || '').trim().toLowerCase();
    if (!decoded.uid || !email || decoded.email_verified !== true) {
      return {
        kind: 'invalid',
        status: 401,
        reason: 'Verified Firebase account with confirmed email_verified claim is required.',
      };
    }
    const authTimeSec = Number(decoded.auth_time || 0);
    const nowSec = Math.floor(Date.now() / 1000);
    const authAgeSec = nowSec - authTimeSec;
    const isFreshAuth = authTimeSec > 0 && authAgeSec >= -30 && authAgeSec <= 300;
    const authTimeMs = authTimeSec * 1000;
    return {
      kind: 'firebase',
      uid: decoded.uid,
      email,
      emailVerified: true,
      authTimeMs,
      isFreshAuth,
      validUntilMs: authTimeMs > 0 ? authTimeMs + FRESH_GOOGLE_AUTH_WINDOW_MS : 0,
      decoded,
    };
  } catch {
    return {
      kind: 'invalid',
      status: 401,
      reason: 'Invalid, malformed, or expired Firebase ID token.',
    };
  }
}

function getDemoReauthWindow(weddingId: string, actorEmail: string): { isFresh: boolean; validUntilMs: number } {
  const key = `${weddingId}:${actorEmail.toLowerCase()}`;
  const lastAuthMs = freshGoogleReauthByKey.get(key) || 0;
  const nowMs = Date.now();
  const validUntilMs = lastAuthMs + FRESH_GOOGLE_AUTH_WINDOW_MS;
  return {
    isFresh: lastAuthMs > 0 && nowMs <= validUntilMs,
    validUntilMs: lastAuthMs > 0 ? validUntilMs : 0,
  };
}

function authorizeDemoOwnerAction(params: {
  caller: ResolvedCallerAuth;
  weddingId: string;
  requireFreshReauth: boolean;
}):
  | { ok: true; state: SecureQrConfigState; actorEmail: string; validUntilMs: number }
  | { ok: false; status: number; error: string } {
  if (isProduction || !isDemoSandboxEnabled) {
    return {
      ok: false,
      status: 503,
      error:
        'Production QR modifications, OTP approvals, and live gifting are disabled in this Starter Tier environment. Upgrade to Option C (user-managed Firebase Spark) with authoritative Firestore ownership verification before enabling production QR persistence.',
    };
  }

  if (params.caller.kind === 'anonymous') {
    return {
      ok: false,
      status: 401,
      error: 'Authentication required: Provide a valid Bearer token.',
    };
  }
  if (params.caller.kind === 'invalid') {
    return {
      ok: false,
      status: params.caller.status,
      error: params.caller.reason,
    };
  }

  if (!DEMO_WEDDING_FIXTURE_IDS.has(params.weddingId)) {
    return {
      ok: false,
      status: 503,
      error:
        'Authoritative server-side celebration ownership verification is unavailable on AI Studio Starter Tier (backend Firestore access denied). Real celebration QR modifications are disabled until Option C migration.',
    };
  }

  if (params.caller.kind === 'firebase') {
    // Verified Firebase user on a synthetic dev demo wedding cannot impersonate synthetic demo hosts
    return {
      ok: false,
      status: 403,
      error:
        'Access denied: Genuine Firebase accounts cannot modify isolated demonstration wedding fixtures, and server-side ownership verification for user-created celebrations requires Option C.',
    };
  }

  const state = secureQrStateByWeddingId.get(params.weddingId);
  if (!state) {
    return {
      ok: false,
      status: 404,
      error: 'Demonstration celebration fixture not found.',
    };
  }

  if (
    params.caller.persona !== 'wedding_owner' ||
    params.caller.boundWeddingId !== params.weddingId ||
    params.caller.email !== state.ownerEmail.toLowerCase()
  ) {
    appendSecurityAudit(state, {
      actorEmail: params.caller.email || 'unauthorised',
      actorRole: params.caller.role,
      eventType: 'UNAUTHORIZED_ACTION_BLOCKED',
      summary: `Blocked security mutation attempt by ${params.caller.role} (${params.caller.email}). Only the verified primary demo host (${state.ownerEmail}) is permitted.`,
    });
    return {
      ok: false,
      status: 403,
      error: `Access denied for role "${params.caller.role}": Only the verified primary host (${state.ownerEmail}) for this celebration is authorised.`,
    };
  }

  const reauthState = getDemoReauthWindow(params.weddingId, state.ownerEmail);
  const isFresh = params.caller.isFreshAuth && reauthState.isFresh;
  if (params.requireFreshReauth && !isFresh) {
    return {
      ok: false,
      status: 401,
      error:
        'Fresh reauthentication within the previous 5 minutes is required before performing this security-sensitive operation.',
    };
  }

  return {
    ok: true,
    state,
    actorEmail: state.ownerEmail.toLowerCase(),
    validUntilMs: Math.min(params.caller.validUntilMs, reauthState.validUntilMs || params.caller.validUntilMs),
  };
}

export function buildStatelessSyntheticDemoQrState(weddingId: string): SecureQrConfigState | null {
  const w = INITIAL_SEEDED_WEDDINGS.find((item) => (item.id || 'wedding_aarav_ananya') === weddingId);
  if (!w) return null;
  const fixedLockedAtMs = Date.UTC(2026, 10, 25, 10, 0, 0);
  const fixedLockedAtIso = new Date(fixedLockedAtMs).toISOString();
  const upiId = `simulated.nonpayable.${w.slug.replace(/-/g, '.')}@shagunshri-demo`;
  const recipientName = `${w.recipientAccountHolder || w.coupleNames} (Synthetic Demo — Non-Payable)`;
  const configHash = computeRecipientConfigHashClient(upiId, recipientName);
  const demoQrPayload = `shagunshri-sim-nonpayable://demo-qr?weddingId=${encodeURIComponent(
    weddingId
  )}&configHash=${encodeURIComponent(configHash)}&payable=false`;

  return {
    weddingId,
    coupleNames: w.coupleNames,
    slug: w.slug,
    ownerUserId: '',
    ownerEmail: '',
    securityEmail: null,
    securityEmailVerified: true,
    securityEmailVerifiedAtIso: fixedLockedAtIso,
    isSecurityEmailSameAsGoogleLogin: false,
    pendingSecurityEmailChange: null,
    lockStatus: 'locked_active',
    giftingFrozen: false,
    activeConfig: {
      version: 1,
      recipientName,
      upiId,
      configHash,
      demoQrPayload,
      lockedAtMs: fixedLockedAtMs,
      lockedAtIso: fixedLockedAtIso,
      lockedAtDisplay: formatDisplayTime(fixedLockedAtMs),
      approvedByEmail: '',
      approvedViaSecurityEmail: '',
    },
    pendingReplacement: null,
    configHistory: [],
    securityAuditTrail: [],
    freshGoogleAuthValidUntilMs: 0,
    updatedAtMs: fixedLockedAtMs,
    updatedAtIso: fixedLockedAtIso,
  };
}

export function createShagunShriApiApp() {
  const app = express();

  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // Prevent search engine indexing of all API responses in preview deployment
  app.use((_req, res, next) => {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive, nosnippet');
    next();
  });

  const IMAGES_DIR = path.join(__dirname, 'public', 'images');
  const ASSETS_IMAGES_DIR = path.join(__dirname, 'src', 'assets', 'images');

  if (fs.existsSync(IMAGES_DIR)) {
    app.use('/images', express.static(IMAGES_DIR));
  }
  if (fs.existsSync(ASSETS_IMAGES_DIR)) {
    app.use('/src/assets/images', express.static(ASSETS_IMAGES_DIR));
    app.use('/images', express.static(ASSETS_IMAGES_DIR));
  }

  const shagunlyCloudinaryCloudName = (process.env.SHAGUNLY_CLOUDINARY_CLOUD_NAME || '').trim();
  const shagunlyCloudinaryApiKey = (process.env.SHAGUNLY_CLOUDINARY_API_KEY || '').trim();
  const shagunlyCloudinaryApiSecret = (process.env.SHAGUNLY_CLOUDINARY_API_SECRET || '').trim();
  const shagunlyCloudinaryPreset = (process.env.SHAGUNLY_CLOUDINARY_UPLOAD_PRESET || 'shagunly_weddings_signed').trim();

  // Guard: Refuse any legacy Cotton Nest Cloudinary preset or cloud name
  const isCloudinaryIsolatedAndConfigured =
    Boolean(shagunlyCloudinaryCloudName && shagunlyCloudinaryApiKey && shagunlyCloudinaryApiSecret) &&
    !shagunlyCloudinaryCloudName.toLowerCase().includes('cotton') &&
    !shagunlyCloudinaryPreset.toLowerCase().includes('cotton');

  // ShagunShri App Configuration (Option A Starter Tier Security Mode — Preview Deployment Ready)
  app.get('/api/config', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      brand: SHAGUNLY_BRAND.name,
      mode: 'option-a-starter-tier-hardened',
      deploymentNotice: 'Preview Version — Payments Disabled',
      previewDeployment: true,
      statelessServerlessSecurity: isServerlessRuntime || isProduction,
      firebaseConnected: true,
      firebaseProjectId: FIREBASE_PROJECT_ID,
      firestoreDatabaseId: FIRESTORE_DATABASE_ID,
      cloudinaryConnected: isCloudinaryIsolatedAndConfigured,
      paymentsActive: false,
      livePaymentsEnabled: false,
      membershipPurchasesEnabled: false,
      productionQrMutationsEnabled: false,
      syntheticDemoPaymentTestingOnly: true,
      demoSandboxEnabled: isDemoSandboxEnabled,
      defaultServiceFeePercent: SHAGUNLY_BRAND.defaultServiceFeePercent,
      appUrl: process.env.APP_URL || '',
      secureQrLockEnabled: true,
      emailOtpMode: isResendLiveConfigured && isProduction ? 'resend_live' : 'simulated_isolated',
    });
  });

  // Strict Non-Production Dev Sandbox Session Token Issuer
  // Never trusts client-provided email strings or role overrides for real accounts; disabled in production.
  app.post('/api/demo/session', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (isProduction || !isDemoSandboxEnabled) {
      res.status(403).json({
        error: 'Demonstration sandbox sessions are strictly disabled in production.',
      });
      return;
    }

    const persona = String(req.body?.persona || '').trim() as DemoSandboxPersona;
    const requestedWeddingId = String(req.body?.weddingId || 'wedding_aarav_ananya').trim();
    const allowedPersonas = new Set<DemoSandboxPersona>([
      'wedding_owner',
      'wedding_co_owner',
      'other_host',
      'public_guest',
      'platform_admin_demo',
      'dev_super_admin',
    ]);
    if (!allowedPersonas.has(persona)) {
      res.status(400).json({ error: 'Unsupported demonstration sandbox persona.' });
      return;
    }

    if (!DEMO_WEDDING_FIXTURE_IDS.has(requestedWeddingId)) {
      res.status(403).json({
        error:
          'Demo sandbox tokens are strictly restricted to isolated demonstration wedding fixtures.',
      });
      return;
    }

    const fixtureState = secureQrStateByWeddingId.get(requestedWeddingId);
    const fixtureSlug = fixtureState?.slug || 'aarav-ananya';
    const nowMs = Date.now();
    const expMs = nowMs + 30 * 60 * 1000;

    let uid = `demo_${requestedWeddingId}`;
    let email = fixtureState?.ownerEmail.toLowerCase() || 'aarav.ananya@demo.shagunly.in';
    let role: SecurityActorRole = 'wedding_owner';

    if (persona === 'wedding_co_owner') {
      uid = `demo_coowner_${requestedWeddingId}`;
      email = `family.coowner.${fixtureSlug}@demo.shagunly.in`;
      role = 'wedding_co_owner';
    } else if (persona === 'other_host') {
      uid = 'demo_other_host';
      email = 'other.couple.host@demo.shagunly.in';
      role = 'other_host';
    } else if (persona === 'public_guest') {
      uid = 'demo_public_guest';
      email = 'guest.visitor@example.com';
      role = 'public_guest';
    } else if (persona === 'platform_admin_demo' || persona === 'dev_super_admin') {
      uid = 'demo_sandbox_admin';
      email = 'sandbox.reviewer@demo.shagunly.in';
      role = 'platform_admin';
    }

    const token = signDemoSandboxToken({
      uid,
      email,
      persona,
      role,
      boundWeddingId: requestedWeddingId,
      authTimeMs: nowMs,
      expMs,
    });

    res.json({
      mode: 'non_production_demo_sandbox',
      token,
      persona,
      role,
      weddingId: requestedWeddingId,
      actorEmail: email,
      authTimeMs: nowMs,
      expiresAtMs: expMs,
      freshAuthValidUntilMs: nowMs + FRESH_GOOGLE_AUTH_WINDOW_MS,
    });
  });

  // Trusted Server-Side RBAC Verification Endpoint
  // Cryptographically verifies Firebase ID token — never trusts body email strings or demo sessions.
  app.post('/api/admin/verify', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const caller = await resolveCallerAuth(req);
    if (caller.kind !== 'firebase') {
      res.status(caller.kind === 'invalid' ? caller.status : 401).json({
        authorized: false,
        role: 'public_guest',
        reason:
          caller.kind === 'invalid'
            ? caller.reason
            : 'Access denied: Verified Firebase ID token required in Authorization Bearer header.',
      });
      return;
    }

    if (!caller.emailVerified || !TRUSTED_SUPER_ADMIN_EMAILS.has(caller.email)) {
      res.status(403).json({
        authorized: false,
        role: 'public_guest',
        reason: 'Access denied: Account is not listed in ShagunShri Super Admin authorization allowlist.',
      });
      return;
    }

    const role =
      caller.email === 'adityaa.451485@gmail.com' || caller.email === 'founder@shagunly.in'
        ? 'platform_owner'
        : 'platform_admin';
    res.json({
      authorized: true,
      uid: caller.uid,
      email: caller.email,
      role,
      authTimeMs: caller.authTimeMs,
      verifiedAt: Date.now(),
    });
  });

  // ===========================================================================
  // PHASE 1.5 — SECURE QR LOCK & OTP VERIFICATION ENDPOINTS (OPTION A HARDENED)
  // ===========================================================================

  // 1. Get Authoritative Secure QR Lock State for a Celebration
  app.get('/api/security/state/:weddingId', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const weddingId = String(req.params.weddingId || 'wedding_aarav_ananya').trim();

    // Non-demo / user-created celebrations ALWAYS fail closed: real payments & production QR displays are disabled
    if (!DEMO_WEDDING_FIXTURE_IDS.has(weddingId)) {
      res.json({
        state: {
          weddingId,
          coupleNames: 'Celebration Host',
          slug: weddingId,
          ownerUserId: '',
          ownerEmail: '',
          securityEmail: null,
          securityEmailVerified: false,
          isSecurityEmailSameAsGoogleLogin: false,
          pendingSecurityEmailChange: null,
          lockStatus: 'admin_security_frozen',
          giftingFrozen: true,
          freezeReason:
            'Preview Version — Payments Disabled. Payment simulation is restricted exclusively to synthetic demonstration records. Production QR Lock and live gifting require Option C migration.',
          activeConfig: null,
          pendingReplacement: null,
          configHistory: [],
          securityAuditTrail: [],
          freshGoogleAuthValidUntilMs: 0,
          updatedAtMs: Date.now(),
          updatedAtIso: new Date().toISOString(),
        },
        emailQuota: getEmailQuotaMetrics(),
        serverNowMs: Date.now(),
        failClosed: true,
        syntheticDemoRecord: false,
      });
      return;
    }

    // In serverless / production preview mode, NEVER rely on persistent serverless memory.
    // Serve a deterministic, stateless, read-only non-payable synthetic demonstration state.
    if (isServerlessRuntime || isProduction) {
      const statelessDemoState = buildStatelessSyntheticDemoQrState(weddingId);
      res.json({
        state: statelessDemoState,
        emailQuota: getEmailQuotaMetrics(),
        serverNowMs: Date.now(),
        statelessServerlessMode: true,
        syntheticDemoRecord: true,
        productionQrMutationsDisabled: true,
      });
      return;
    }

    const caller = await resolveCallerAuth(req);
    const state = getOrCreateSecureQrState(weddingId);

    const isDemoOwner =
      caller.kind === 'demo' &&
      caller.persona === 'wedding_owner' &&
      caller.boundWeddingId === weddingId &&
      caller.email === state.ownerEmail.toLowerCase();
    const isFirebaseSuperAdmin =
      caller.kind === 'firebase' && TRUSTED_SUPER_ADMIN_EMAILS.has(caller.email);
    const isDemoAdminReviewer =
      caller.kind === 'demo' &&
      (caller.persona === 'platform_admin_demo' || caller.persona === 'dev_super_admin');

    if (!isDemoOwner && !isFirebaseSuperAdmin && !isDemoAdminReviewer) {
      const publicActiveConfig =
        state.giftingFrozen || !state.activeConfig
          ? null
          : {
              version: state.activeConfig.version,
              recipientName: state.activeConfig.recipientName,
              upiId: state.activeConfig.upiId,
              configHash: state.activeConfig.configHash,
              demoQrPayload: state.activeConfig.demoQrPayload,
              lockedAtMs: state.activeConfig.lockedAtMs,
              lockedAtIso: state.activeConfig.lockedAtIso,
              lockedAtDisplay: state.activeConfig.lockedAtDisplay,
              approvedByEmail: '',
              approvedViaSecurityEmail: '',
            };
      res.json({
        state: {
          weddingId: state.weddingId,
          coupleNames: state.coupleNames,
          slug: state.slug,
          ownerUserId: '',
          ownerEmail: '',
          securityEmail: null,
          securityEmailVerified: state.securityEmailVerified,
          isSecurityEmailSameAsGoogleLogin: false,
          pendingSecurityEmailChange: null,
          lockStatus: state.lockStatus,
          giftingFrozen: state.giftingFrozen,
          freezeReason: state.giftingFrozen ? state.freezeReason : undefined,
          frozenAtIso: state.giftingFrozen ? state.frozenAtIso : undefined,
          activeConfig: publicActiveConfig,
          pendingReplacement: null,
          configHistory: [],
          securityAuditTrail: [],
          freshGoogleAuthValidUntilMs: 0,
          updatedAtMs: state.updatedAtMs,
          updatedAtIso: state.updatedAtIso,
        },
        emailQuota: getEmailQuotaMetrics(),
        serverNowMs: Date.now(),
      });
      return;
    }

    const freshAuth = isDemoOwner
      ? getDemoReauthWindow(weddingId, state.ownerEmail)
      : { isFresh: false, validUntilMs: 0 };

    res.json({
      state: {
        ...state,
        freshGoogleAuthValidUntilMs: freshAuth.validUntilMs,
      },
      emailQuota: getEmailQuotaMetrics(),
      serverNowMs: Date.now(),
    });
  });

  // 2. Get Simulated Transactional Security Email Outbox (Non-Prod Dev Sandbox Only)
  app.get('/api/security/simulated-outbox/:weddingId', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (isProduction || !isDemoSandboxEnabled || isResendLiveConfigured) {
      res.status(403).json({
        error: 'Simulated OTP outbox is disabled in production and live-email environments.',
      });
      return;
    }
    const weddingId = String(req.params.weddingId || 'wedding_aarav_ananya').trim();
    const caller = await resolveCallerAuth(req);
    const authz = authorizeDemoOwnerAction({
      caller,
      weddingId,
      requireFreshReauth: false,
    });
    if (!authz.ok) {
      res.status(authz.status).json({ error: authz.error });
      return;
    }
    const messages = simulatedEmailOutboxByWedding.get(weddingId) || [];
    res.json({
      mode: 'simulated_isolated_outbox',
      messages,
      emailQuota: getEmailQuotaMetrics(),
    });
  });

  // 3. Step 3 — Fresh Authentication Verification
  // Verifies genuine Firebase ID tokens + auth_time <= 300s (or isolated dev demo tokens in dev sandbox)
  app.post('/api/security/reauth', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const weddingId = String(req.body?.weddingId || '').trim();
    if (!weddingId) {
      res.status(400).json({ error: 'Missing celebration ID.' });
      return;
    }

    const caller = await resolveCallerAuth(req);
    if (caller.kind === 'anonymous') {
      res.status(401).json({ error: 'Bearer authentication token is required.' });
      return;
    }
    if (caller.kind === 'invalid') {
      res.status(caller.status).json({ error: caller.reason });
      return;
    }

    // Genuine Firebase ID token cryptographic + auth_time verification
    if (caller.kind === 'firebase') {
      if (!caller.isFreshAuth) {
        res.status(401).json({
          error:
            'Firebase authentication is older than 5 minutes (stale auth_time). Complete fresh Google reauthentication and retry.',
        });
        return;
      }
      if (isProduction || !DEMO_WEDDING_FIXTURE_IDS.has(weddingId)) {
        res.status(503).json({
          verifiedAuth: true,
          uid: caller.uid,
          email: caller.email,
          authTimeMs: caller.authTimeMs,
          validUntilMs: caller.validUntilMs,
          ownershipVerified: false,
          error:
            'Firebase ID token and 5-minute auth_time freshness verified cryptographically, but celebration ownership verification and production QR Lock persistence are disabled on AI Studio Starter Tier (Option C required).',
        });
        return;
      }
      // Verified Firebase account attempting to access synthetic demo fixture -> deny cross-account
      res.status(403).json({
        error:
          'Genuine Firebase accounts cannot access isolated demonstration wedding fixtures.',
      });
      return;
    }

    // Dev Sandbox Demo Token path (strictly non-production)
    if (isProduction || !isDemoSandboxEnabled) {
      res.status(403).json({ error: 'Demo authentication is disabled in production.' });
      return;
    }
    if (!DEMO_WEDDING_FIXTURE_IDS.has(weddingId)) {
      res.status(403).json({
        error: 'Demo tokens cannot access non-demo celebrations.',
      });
      return;
    }

    const state = secureQrStateByWeddingId.get(weddingId);
    if (!state) {
      res.status(404).json({ error: 'Demonstration celebration fixture not found.' });
      return;
    }

    if (
      caller.persona !== 'wedding_owner' ||
      caller.boundWeddingId !== weddingId ||
      caller.email !== state.ownerEmail.toLowerCase()
    ) {
      appendSecurityAudit(state, {
        actorEmail: caller.email,
        actorRole: caller.role,
        eventType: 'UNAUTHORIZED_ACTION_BLOCKED',
        summary: `Blocked reauthentication attempt by ${caller.role} (${caller.email}). Only the verified primary demo host (${state.ownerEmail}) is permitted.`,
      });
      res.status(403).json({
        error: `Role permission denied (${caller.role}): Only the primary authorised host (${state.ownerEmail}) can reauthenticate for Secure QR Lock operations.`,
      });
      return;
    }

    if (!caller.isFreshAuth) {
      res.status(401).json({
        error: 'Demo reauthentication token is older than 5 minutes. Refresh your demo session.',
      });
      return;
    }

    const nowMs = Date.now();
    const key = `${weddingId}:${state.ownerEmail.toLowerCase()}`;
    freshGoogleReauthByKey.set(key, nowMs);
    state.lastFreshGoogleAuthAtMs = nowMs;
    state.freshGoogleAuthValidUntilMs = nowMs + FRESH_GOOGLE_AUTH_WINDOW_MS;

    appendSecurityAudit(state, {
      actorEmail: state.ownerEmail.toLowerCase(),
      actorRole: 'wedding_owner',
      eventType: 'GOOGLE_REAUTH_VERIFIED',
      summary: `Fresh dev-sandbox reauthentication verified for ${state.ownerEmail} (valid for 5 minutes until ${formatDisplayTime(
        nowMs + FRESH_GOOGLE_AUTH_WINDOW_MS
      )}).`,
    });

    res.json({
      verified: true,
      reauthenticatedAtMs: nowMs,
      validUntilMs: nowMs + FRESH_GOOGLE_AUTH_WINDOW_MS,
      state,
    });
  });

  // 4. Issue Cryptographically Bound 6-Digit Email OTP Challenge (Non-Prod Dev Demo Only)
  app.post('/api/security/otp/send', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const weddingId = String(req.body?.weddingId || '').trim();
    const actionType = String(req.body?.actionType || '') as SecurityOtpActionType;
    const proposedUpiId = String(req.body?.proposedUpiId || '').trim().toLowerCase();
    const proposedRecipientName = String(req.body?.proposedRecipientName || '').trim();
    const proposedSecurityEmail = String(req.body?.proposedSecurityEmail || '').trim().toLowerCase();

    const caller = await resolveCallerAuth(req);
    const authz = authorizeDemoOwnerAction({
      caller,
      weddingId,
      requireFreshReauth: true,
    });
    if (!authz.ok) {
      res.status(authz.status).json({ error: authz.error });
      return;
    }
    const { state, actorEmail } = authz;

    const nowMs = Date.now();
    const clientIp = String(req.ip || req.socket.remoteAddress || 'local');

    // Section 6: Account-level and IP-level rate limiting
    const accountRate = checkRateLimitForOtp(`acct:${actorEmail}`, nowMs);
    if (!accountRate.allowed) {
      res.status(429).json({ error: accountRate.reason });
      return;
    }
    const ipRate = checkRateLimitForOtp(`ip:${clientIp}`, nowMs);
    if (!ipRate.allowed) {
      res.status(429).json({ error: ipRate.reason });
      return;
    }

    const challengeKey = `${weddingId}:${actionType}`;
    const existingChallenge = activeOtpChallengesByKey.get(challengeKey);
    if (
      existingChallenge &&
      !existingChallenge.consumed &&
      !existingChallenge.invalidated &&
      nowMs - existingChallenge.issuedAtMs < OTP_RESEND_COOLDOWN_MS
    ) {
      const waitSeconds = Math.ceil(
        (OTP_RESEND_COOLDOWN_MS - (nowMs - existingChallenge.issuedAtMs)) / 1000
      );
      res.status(429).json({
        error: `Please wait ${waitSeconds} seconds before requesting a replacement OTP (60-second resend cooldown).`,
        cooldownRemainingSeconds: waitSeconds,
      });
      return;
    }

    // Determine target email and bound configHash + targetVersion
    let targetEmail = '';
    let configHash = '';
    let targetVersion = (state.activeConfig?.version || 0) + 1;
    let actionLabel = 'authorise a payment security operation';
    let emailRecipientName = state.activeConfig?.recipientName || state.coupleNames;
    let emailUpiId = state.activeConfig?.upiId || 'Not yet locked';

    if (actionType === 'verify_security_email') {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!proposedSecurityEmail || !emailRegex.test(proposedSecurityEmail)) {
        res.status(400).json({ error: 'Please enter a valid Security Email address.' });
        return;
      }
      if (state.securityEmailVerified && state.securityEmail) {
        res.status(400).json({
          error:
            'A verified Security Email is already registered. Changing it requires the 24-hour Security Email Change workflow.',
        });
        return;
      }
      targetEmail = proposedSecurityEmail;
      configHash = computeRecipientConfigHashClient(proposedSecurityEmail, 'VERIFY_SECURITY_EMAIL');
      targetVersion = 1;
      actionLabel = `verify your Registered Security Email (${proposedSecurityEmail})`;
    } else if (actionType === 'change_security_email_old') {
      if (!state.securityEmail || !state.securityEmailVerified) {
        res.status(400).json({ error: 'No existing verified Security Email found.' });
        return;
      }
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (
        !proposedSecurityEmail ||
        !emailRegex.test(proposedSecurityEmail) ||
        proposedSecurityEmail === state.securityEmail.toLowerCase()
      ) {
        res.status(400).json({
          error: 'Please enter a valid new Security Email address that is different from your current Security Email.',
        });
        return;
      }
      targetEmail = state.securityEmail; // First OTP goes to EXISTING security email
      configHash = computeRecipientConfigHashClient(
        `${state.securityEmail}->${proposedSecurityEmail}`,
        'CHANGE_SECURITY_EMAIL_STEP1'
      );
      targetVersion = 1;
      actionLabel = `replace your Registered Security Email (${state.securityEmail} -> ${proposedSecurityEmail})`;
    } else if (actionType === 'change_security_email_new') {
      if (!state.pendingSecurityEmailChange) {
        res.status(400).json({
          error: 'Please verify your existing Security Email first before verifying the new Security Email.',
        });
        return;
      }
      targetEmail = state.pendingSecurityEmailChange.proposedSecurityEmail;
      configHash = computeRecipientConfigHashClient(
        `${state.pendingSecurityEmailChange.previousSecurityEmail}->${targetEmail}`,
        'CHANGE_SECURITY_EMAIL_STEP2'
      );
      targetVersion = 1;
      actionLabel = `confirm your new Registered Security Email (${targetEmail})`;
    } else if (actionType === 'initial_qr_lock' || actionType === 'request_qr_change') {
      // Section 5: Prevent users from entering a new email address during QR modification to bypass the registered security email
      if (!state.securityEmail || !state.securityEmailVerified) {
        res.status(400).json({
          error:
            'You must register and verify your Registered Security Email before locking or modifying a recipient UPI QR code.',
        });
        return;
      }
      const validation = parseAndValidateUpiQrPayload(
        `upi://pay?pa=${encodeURIComponent(proposedUpiId)}&pn=${encodeURIComponent(
          proposedRecipientName
        )}&cu=INR`
      );
      if (!validation.isValid) {
        res.status(400).json({
          error: validation.validationError || 'Invalid proposed UPI QR configuration.',
        });
        return;
      }
      targetEmail = state.securityEmail;
      configHash = validation.configHash;
      targetVersion = (state.activeConfig?.version || 0) + 1;
      emailRecipientName = validation.recipientName;
      emailUpiId = validation.upiId;
      actionLabel =
        actionType === 'initial_qr_lock'
          ? `activate Secure QR Lock (v${targetVersion})`
          : `request a 24-hour cooled UPI QR Replacement (v${targetVersion})`;
    } else if (actionType === 'finalize_qr_change') {
      if (!state.securityEmail || !state.securityEmailVerified) {
        res.status(400).json({ error: 'Verified Registered Security Email required.' });
        return;
      }
      if (!state.pendingReplacement) {
        res.status(400).json({ error: 'No pending QR replacement request found.' });
        return;
      }
      if (nowMs < state.pendingReplacement.coolingEndsAtMs) {
        const remainingHours = (
          (state.pendingReplacement.coolingEndsAtMs - nowMs) /
          (1000 * 60 * 60)
        ).toFixed(1);
        res.status(403).json({
          error: `24-hour security cooling period is still active (${remainingHours} hours remaining based on trusted server clock). Final approval OTP cannot be issued before cooling completes.`,
        });
        return;
      }
      targetEmail = state.securityEmail;
      configHash = state.pendingReplacement.proposedConfigHash;
      targetVersion = state.pendingReplacement.targetVersion;
      emailRecipientName = state.pendingReplacement.proposedRecipientName;
      emailUpiId = state.pendingReplacement.proposedUpiId;
      actionLabel = `finalise and unlock your replacement UPI QR (v${targetVersion}) after the 24-hour cooling period`;
    } else if (actionType === 'unfreeze_gifting') {
      if (!state.securityEmail || !state.securityEmailVerified) {
        res.status(400).json({ error: 'Verified Registered Security Email required.' });
        return;
      }
      targetEmail = state.securityEmail;
      configHash = state.activeConfig?.configHash || 'UNFREEZE_ACTIVE_CONFIG';
      targetVersion = state.activeConfig?.version || 1;
      actionLabel = 'unfreeze and reactivate Direct UPI gifting & wishlist contributions';
    } else {
      res.status(400).json({ error: 'Unsupported security action type.' });
      return;
    }

    // Invalidate any previous OTP for this (weddingId, actionType)
    if (existingChallenge) {
      existingChallenge.invalidated = true;
    }

    // Section 6: Cryptographically secure random 6-digit OTP
    const otpCode = crypto.randomInt(100000, 1000000).toString();
    const challengeId = `otp_${nowMs}_${crypto.randomBytes(4).toString('hex')}`;
    const expiresAtMs = nowMs + OTP_EXPIRY_MS;

    const hmacDigestHex = computeOtpHmacDigest({
      challengeId,
      weddingId,
      ownerEmail: actorEmail,
      actionType,
      configHash,
      targetVersion,
      expiresAtMs,
      otpCode,
    });

    // Build exact Section 7 email
    const emailContent = buildShagunShriOtpEmailTemplate({
      actionLabel,
      recipientName: emailRecipientName,
      upiId: emailUpiId,
      otpCode,
    });

    if (isProduction && !isResendLiveConfigured) {
      res.status(503).json({
        error:
          'Production transactional email (Resend) is not configured. Simulated OTPs cannot authorise production payment configurations.',
      });
      return;
    }

    const delivery = await deliverSecurityEmail({
      weddingId,
      toEmail: targetEmail,
      subject: emailContent.subject,
      bodyText: emailContent.bodyText,
      category: 'otp_verification',
      actionType,
    });

    if (!delivery.delivered) {
      res.status(503).json({
        error:
          delivery.error ||
          'Email OTP delivery failed. Security-sensitive operation is blocked — OTP verification is never bypassed.',
      });
      return;
    }

    const challengeRecord: ServerOtpChallengeRecord = {
      challengeId,
      weddingId,
      ownerEmail: actorEmail,
      targetEmail,
      actionType,
      configHash,
      targetVersion,
      hmacDigestHex,
      issuedAtMs: nowMs,
      expiresAtMs,
      failedAttempts: 0,
      consumed: false,
      invalidated: false,
      deliveryMode: delivery.mode,
    };

    activeOtpChallengesByKey.set(challengeKey, challengeRecord);
    recordOtpRateLimitHit(`acct:${actorEmail}`, nowMs);
    recordOtpRateLimitHit(`ip:${clientIp}`, nowMs);

    appendSecurityAudit(state, {
      actorEmail,
      actorRole: 'wedding_owner',
      eventType: 'OTP_CHALLENGE_ISSUED',
      summary: `Issued 6-digit Email OTP challenge (${actionType}) to ${targetEmail} bound to configHash ${configHash} (v${targetVersion}).`,
      configVersion: targetVersion,
      configHash,
    });

    // CRITICAL (Section 6): Never return plaintext OTP or HMAC digest in the API response!
    res.json({
      challengeId,
      weddingId,
      actionType,
      maskedTargetEmail: targetEmail.replace(/(^.).*(@.*$)/, '$1***$2'),
      targetEmail,
      configHash,
      targetVersion,
      issuedAtMs: nowMs,
      expiresAtMs,
      resendCooldownSeconds: 60,
      maxAttempts: OTP_MAX_ATTEMPTS,
      deliveryMode: delivery.mode,
      emailQuota: getEmailQuotaMetrics(),
    });
  });

  // 5. Verify 6-Digit Email OTP Atomically (Non-Prod Dev Demo Only)
  app.post('/api/security/otp/verify', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const weddingId = String(req.body?.weddingId || '').trim();
    const actionType = String(req.body?.actionType || '') as SecurityOtpActionType;
    const expectedConfigHash = String(req.body?.configHash || '').trim();
    const otpInput = String(req.body?.otpCode || '').trim();

    const caller = await resolveCallerAuth(req);
    const authz = authorizeDemoOwnerAction({
      caller,
      weddingId,
      requireFreshReauth: true,
    });
    if (!authz.ok) {
      res.status(authz.status).json({ error: authz.error });
      return;
    }
    const { state, actorEmail } = authz;

    const challengeKey = `${weddingId}:${actionType}`;
    const challenge = activeOtpChallengesByKey.get(challengeKey);
    const nowMs = Date.now();

    if (!challenge || challenge.invalidated || challenge.consumed) {
      res.status(400).json({
        error:
          'No active OTP challenge found or this OTP has already been used/invalidated. Please request a new OTP.',
      });
      return;
    }

    if (nowMs > challenge.expiresAtMs) {
      challenge.invalidated = true;
      res.status(400).json({
        error: 'This 6-digit OTP has expired (5-minute validity window). Please request a new OTP.',
      });
      return;
    }

    if (challenge.ownerEmail.toLowerCase() !== actorEmail) {
      res.status(403).json({
        error: 'This OTP challenge is bound to a different host account.',
      });
      return;
    }

    if (expectedConfigHash && challenge.configHash !== expectedConfigHash) {
      challenge.invalidated = true;
      res.status(400).json({
        error:
          'Recipient configuration changed after the OTP was issued. Previous OTP has been invalidated — please request a new OTP for the updated recipient configuration.',
      });
      return;
    }

    if (!/^\d{6}$/.test(otpInput)) {
      res.status(400).json({ error: 'Please enter a valid 6-digit numeric OTP code.' });
      return;
    }

    const candidateHmacHex = computeOtpHmacDigest({
      challengeId: challenge.challengeId,
      weddingId: challenge.weddingId,
      ownerEmail: challenge.ownerEmail,
      actionType: challenge.actionType,
      configHash: challenge.configHash,
      targetVersion: challenge.targetVersion,
      expiresAtMs: challenge.expiresAtMs,
      otpCode: otpInput,
    });

    const expectedBuf = Buffer.from(challenge.hmacDigestHex, 'hex');
    const candidateBuf = Buffer.from(candidateHmacHex, 'hex');
    const isMatch =
      expectedBuf.length === candidateBuf.length &&
      crypto.timingSafeEqual(expectedBuf, candidateBuf);

    if (!isMatch) {
      challenge.failedAttempts += 1;
      const attemptsRemaining = Math.max(0, OTP_MAX_ATTEMPTS - challenge.failedAttempts);
      if (challenge.failedAttempts >= OTP_MAX_ATTEMPTS) {
        challenge.invalidated = true;
      }

      appendSecurityAudit(state, {
        actorEmail,
        actorRole: 'wedding_owner',
        eventType: 'OTP_CHALLENGE_FAILED',
        summary: `Incorrect OTP attempt (${challenge.failedAttempts}/${OTP_MAX_ATTEMPTS}) for action "${actionType}".${
          attemptsRemaining === 0 ? ' Challenge locked and invalidated.' : ''
        }`,
        configVersion: challenge.targetVersion,
        configHash: challenge.configHash,
      });

      res.status(400).json({
        error:
          attemptsRemaining > 0
            ? `Incorrect OTP code. You have ${attemptsRemaining} attempt(s) remaining.`
            : 'Maximum 3 incorrect OTP attempts reached. This OTP challenge has been locked and invalidated. Please wait for the cooldown and request a new OTP.',
        attemptsRemaining,
        lockedOut: attemptsRemaining === 0,
      });
      return;
    }

    // Atomic single-use consumption
    challenge.consumed = true;
    const grantToken = `grant_${nowMs}_${crypto.randomBytes(12).toString('hex')}`;
    const grant: VerifiedActionAuthorizationGrant = {
      grantToken,
      weddingId,
      ownerEmail: actorEmail,
      actionType,
      configHash: challenge.configHash,
      targetVersion: challenge.targetVersion,
      verifiedAtMs: nowMs,
      expiresAtMs: nowMs + 5 * 60 * 1000,
      consumed: false,
      deliveryMode: challenge.deliveryMode,
    };
    verifiedActionGrants.set(grantToken, grant);

    appendSecurityAudit(state, {
      actorEmail,
      actorRole: 'wedding_owner',
      eventType: 'OTP_CHALLENGE_VERIFIED',
      summary: `Verified 6-digit Email OTP for action "${actionType}" bound to configHash ${challenge.configHash} (v${challenge.targetVersion}).`,
      configVersion: challenge.targetVersion,
      configHash: challenge.configHash,
    });

    res.json({
      verified: true,
      grantToken,
      actionType,
      configHash: challenge.configHash,
      targetVersion: challenge.targetVersion,
      verifiedAtMs: nowMs,
    });
  });

  // 6. Register or Change Registered Security Email (Non-Prod Dev Demo Only)
  app.post('/api/security/security-email/confirm', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const weddingId = String(req.body?.weddingId || '').trim();
    const grantToken = String(req.body?.grantToken || '').trim();
    const proposedSecurityEmail = String(req.body?.proposedSecurityEmail || '').trim().toLowerCase();

    const caller = await resolveCallerAuth(req);
    const authz = authorizeDemoOwnerAction({
      caller,
      weddingId,
      requireFreshReauth: true,
    });
    if (!authz.ok) {
      res.status(authz.status).json({ error: authz.error });
      return;
    }
    const { state, actorEmail } = authz;

    const grant = verifiedActionGrants.get(grantToken);
    const nowMs = Date.now();

    if (
      !grant ||
      grant.consumed ||
      nowMs > grant.expiresAtMs ||
      grant.weddingId !== weddingId ||
      grant.ownerEmail !== actorEmail
    ) {
      res.status(400).json({ error: 'Invalid or expired OTP verification grant.' });
      return;
    }

    if (isProduction && grant.deliveryMode !== 'resend_live') {
      res.status(403).json({
        error: 'Simulated OTPs cannot authorise production security configurations.',
      });
      return;
    }

    if (grant.actionType === 'verify_security_email') {
      const expectedHash = computeRecipientConfigHashClient(
        proposedSecurityEmail,
        'VERIFY_SECURITY_EMAIL'
      );
      if (grant.configHash !== expectedHash) {
        res.status(400).json({ error: 'OTP grant does not match the proposed Security Email.' });
        return;
      }
      grant.consumed = true;
      state.securityEmail = proposedSecurityEmail;
      state.securityEmailVerified = true;
      state.securityEmailVerifiedAtIso = new Date(nowMs).toISOString();
      state.isSecurityEmailSameAsGoogleLogin = proposedSecurityEmail === state.ownerEmail.toLowerCase();

      appendSecurityAudit(state, {
        actorEmail,
        actorRole: 'wedding_owner',
        eventType: 'SECURITY_EMAIL_VERIFIED',
        summary: `Registered and verified Security Email (${proposedSecurityEmail}). Same as Google login: ${
          state.isSecurityEmailSameAsGoogleLogin ? 'Yes (Warning displayed)' : 'No (Independent Inbox)'
        }.`,
      });

      await deliverSecurityEmail({
        weddingId,
        toEmail: proposedSecurityEmail,
        subject: 'ShagunShri — Registered Security Email Verified',
        bodyText: `Namaste,\n\nYour email address (${proposedSecurityEmail}) is now registered and verified as the authoritative ShagunShri Security Email for ${state.coupleNames}.\n\nAll future Secure QR Lock activations and replacements will require an OTP sent to this address.\n\nWarm regards,\nShagunShri Security Team\nShagun se sapno tak...`,
        category: 'security_notification',
      });

      res.json({ success: true, state });
      return;
    }

    if (grant.actionType === 'change_security_email_old') {
      if (!state.securityEmail) {
        res.status(400).json({ error: 'No existing Security Email to change.' });
        return;
      }
      const expectedHash = computeRecipientConfigHashClient(
        `${state.securityEmail}->${proposedSecurityEmail}`,
        'CHANGE_SECURITY_EMAIL_STEP1'
      );
      if (grant.configHash !== expectedHash) {
        res.status(400).json({ error: 'OTP grant does not match the Security Email change request.' });
        return;
      }
      grant.consumed = true;
      const coolingEndsAtMs = nowMs + COOLING_PERIOD_24H_MS;
      state.pendingSecurityEmailChange = {
        requestId: `sec_email_chg_${nowMs}`,
        previousSecurityEmail: state.securityEmail,
        proposedSecurityEmail,
        oldEmailVerifiedAtMs: nowMs,
        coolingEndsAtMs,
        coolingEndsAtIso: new Date(coolingEndsAtMs).toISOString(),
        status: 'awaiting_new_email_otp',
      };

      appendSecurityAudit(state, {
        actorEmail,
        actorRole: 'wedding_owner',
        eventType: 'SECURITY_EMAIL_CHANGE_INITIATED',
        summary: `Verified existing Security Email (${state.securityEmail}) for change to ${proposedSecurityEmail}. Awaiting new email OTP verification and 24-hour cooling period.`,
      });

      res.json({ success: true, state });
      return;
    }

    if (grant.actionType === 'change_security_email_new') {
      if (!state.pendingSecurityEmailChange) {
        res.status(400).json({ error: 'No pending Security Email change found.' });
        return;
      }
      const pending = state.pendingSecurityEmailChange;
      const expectedHash = computeRecipientConfigHashClient(
        `${pending.previousSecurityEmail}->${pending.proposedSecurityEmail}`,
        'CHANGE_SECURITY_EMAIL_STEP2'
      );
      if (grant.configHash !== expectedHash) {
        res.status(400).json({ error: 'OTP grant does not match the new Security Email.' });
        return;
      }
      grant.consumed = true;
      const coolingEndsAtMs = nowMs + COOLING_PERIOD_24H_MS;
      pending.newEmailVerifiedAtMs = nowMs;
      pending.coolingEndsAtMs = coolingEndsAtMs;
      pending.coolingEndsAtIso = new Date(coolingEndsAtMs).toISOString();
      pending.status = 'cooling_24h';

      // Send security notifications to BOTH old and new addresses (Section 5)
      await deliverSecurityEmail({
        weddingId,
        toEmail: pending.previousSecurityEmail,
        subject: 'ShagunShri Security Alert — Security Email Change Requested (24h Cooling)',
        bodyText: `Namaste,\n\nA request to change your ShagunShri Registered Security Email from ${pending.previousSecurityEmail} to ${pending.proposedSecurityEmail} has been verified via dual OTP.\n\nA mandatory 24-hour cooling period has started and ends at ${formatDisplayTime(
          coolingEndsAtMs
        )}.\n\nIf you did not authorise this change, log in immediately and use Emergency Freeze Gifting.\n\nWarm regards,\nShagunShri Security Team\nShagun se sapno tak...`,
        category: 'security_notification',
      });

      await deliverSecurityEmail({
        weddingId,
        toEmail: pending.proposedSecurityEmail,
        subject: 'ShagunShri Security Alert — New Security Email Pending 24h Cooling Period',
        bodyText: `Namaste,\n\nYour email (${pending.proposedSecurityEmail}) has been verified as the proposed new ShagunShri Registered Security Email for ${state.coupleNames}.\n\nIt will become active after the mandatory 24-hour cooling period ends at ${formatDisplayTime(
          coolingEndsAtMs
        )}.\n\nWarm regards,\nShagunShri Security Team\nShagun se sapno tak...`,
        category: 'security_notification',
      });

      appendSecurityAudit(state, {
        actorEmail,
        actorRole: 'wedding_owner',
        eventType: 'SECURITY_EMAIL_CHANGE_INITIATED',
        summary: `Verified new Security Email (${pending.proposedSecurityEmail}) via OTP. Dual notifications sent to both addresses. 24-hour cooling period active until ${formatDisplayTime(
          coolingEndsAtMs
        )}.`,
      });

      res.json({ success: true, state });
      return;
    }

    res.status(400).json({ error: 'Unsupported Security Email grant action.' });
  });

  // Finalize Security Email Change after 24-hour cooling period (Non-Prod Dev Demo Only)
  app.post('/api/security/security-email/finalize-after-cooling', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const weddingId = String(req.body?.weddingId || '').trim();
    const caller = await resolveCallerAuth(req);
    const authz = authorizeDemoOwnerAction({
      caller,
      weddingId,
      requireFreshReauth: true,
    });
    if (!authz.ok) {
      res.status(authz.status).json({ error: authz.error });
      return;
    }
    const { state, actorEmail } = authz;
    const nowMs = Date.now();

    if (!state.pendingSecurityEmailChange) {
      res.status(400).json({ error: 'No pending Security Email change request.' });
      return;
    }

    if (nowMs < state.pendingSecurityEmailChange.coolingEndsAtMs) {
      res.status(403).json({
        error: 'The mandatory 24-hour cooling period for changing the Registered Security Email has not elapsed yet.',
      });
      return;
    }

    const oldEmail = state.pendingSecurityEmailChange.previousSecurityEmail;
    const newEmail = state.pendingSecurityEmailChange.proposedSecurityEmail;
    state.securityEmail = newEmail;
    state.securityEmailVerified = true;
    state.securityEmailVerifiedAtIso = new Date(nowMs).toISOString();
    state.isSecurityEmailSameAsGoogleLogin = newEmail === state.ownerEmail.toLowerCase();
    state.pendingSecurityEmailChange = null;

    appendSecurityAudit(state, {
      actorEmail,
      actorRole: 'wedding_owner',
      eventType: 'SECURITY_EMAIL_CHANGE_FINALIZED',
      summary: `Completed 24-hour cooling period and activated new Registered Security Email (${oldEmail} -> ${newEmail}).`,
    });

    res.json({ success: true, state });
  });

  // 7. Section 3 (Steps 5 & 6) — First-Time UPI QR Registration & Secure QR Lock Activation (Non-Prod Dev Demo Only)
  app.post('/api/security/qr/register-initial', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const weddingId = String(req.body?.weddingId || '').trim();
    const grantToken = String(req.body?.grantToken || '').trim();
    const proposedUpiId = String(req.body?.proposedUpiId || '').trim().toLowerCase();
    const proposedRecipientName = String(req.body?.proposedRecipientName || '').trim();
    const hostExplicitApproval = Boolean(req.body?.hostExplicitApproval);

    const caller = await resolveCallerAuth(req);
    const authz = authorizeDemoOwnerAction({
      caller,
      weddingId,
      requireFreshReauth: true,
    });
    if (!authz.ok) {
      res.status(authz.status).json({ error: authz.error });
      return;
    }
    const { state, actorEmail } = authz;

    if (!hostExplicitApproval) {
      res.status(400).json({
        error: 'Step 5 Final Approval is required: Please explicitly confirm the recipient UPI ID and Name.',
      });
      return;
    }

    const validation = parseAndValidateUpiQrPayload(
      `upi://pay?pa=${encodeURIComponent(proposedUpiId)}&pn=${encodeURIComponent(
        proposedRecipientName
      )}&cu=INR`
    );
    if (!validation.isValid) {
      res.status(400).json({ error: validation.validationError || 'Invalid UPI QR configuration.' });
      return;
    }

    const grant = verifiedActionGrants.get(grantToken);
    const nowMs = Date.now();
    if (
      !grant ||
      grant.consumed ||
      nowMs > grant.expiresAtMs ||
      grant.weddingId !== weddingId ||
      grant.ownerEmail !== actorEmail ||
      grant.actionType !== 'initial_qr_lock' ||
      grant.configHash !== validation.configHash
    ) {
      res.status(400).json({
        error:
          'OTP verification grant is invalid, expired, or bound to a different recipient configuration. An OTP issued for one operation or recipient cannot authorise another.',
      });
      return;
    }

    if (isProduction && grant.deliveryMode !== 'resend_live') {
      res.status(403).json({
        error: 'Simulated OTPs cannot authorise production payment configurations.',
      });
      return;
    }

    // Consume single-use grant
    grant.consumed = true;

    const nextVersion = (state.activeConfig?.version || 0) + 1;
    if (state.activeConfig) {
      state.configHistory = [
        {
          ...state.activeConfig,
          replacedAtIso: new Date(nowMs).toISOString(),
          replacedReason: 'Initial QR Lock configuration update',
        },
        ...state.configHistory,
      ];
    }

    state.activeConfig = {
      version: nextVersion,
      recipientName: validation.recipientName,
      upiId: validation.upiId,
      configHash: validation.configHash,
      demoQrPayload: validation.normalizedDemoQrPayload,
      lockedAtMs: nowMs,
      lockedAtIso: new Date(nowMs).toISOString(),
      lockedAtDisplay: formatDisplayTime(nowMs),
      approvedByEmail: actorEmail,
      approvedViaSecurityEmail: state.securityEmail || actorEmail,
    };
    state.lockStatus = 'locked_active';
    state.giftingFrozen = false;
    state.freezeReason = undefined;
    state.pendingReplacement = null;

    appendSecurityAudit(state, {
      actorEmail,
      actorRole: 'wedding_owner',
      eventType: 'INITIAL_QR_LOCKED',
      summary: `Activated Secure QR Lock v${nextVersion} for ${validation.recipientName} (${validation.upiId}) after fresh Google Reauthentication, Email OTP verification, and explicit final approval.`,
      configVersion: nextVersion,
      configHash: validation.configHash,
    });

    if (state.securityEmail) {
      await deliverSecurityEmail({
        weddingId,
        toEmail: state.securityEmail,
        subject: `ShagunShri — Secure QR Lock v${nextVersion} Activated`,
        bodyText: `Namaste,\n\nYour ShagunShri Secure QR Lock (v${nextVersion}) is now active for ${state.coupleNames}.\n\nLocked Recipient Name: ${validation.recipientName}\nLocked UPI ID: ${validation.upiId}\nServer Approval Timestamp: ${formatDisplayTime(
          nowMs
        )}\n\nIf you did not authorise this action, log in immediately and click Emergency Freeze Gifting.\n\nWarm regards,\nShagunShri Security Team\nShagun se sapno tak...`,
        category: 'security_notification',
      });
    }

    res.json({
      success: true,
      state,
      emailQuota: getEmailQuotaMetrics(),
    });
  });

  // 8. Section 8 (Steps 1–10) — Request Existing QR Replacement (Non-Prod Dev Demo Only)
  app.post('/api/security/qr/request-replacement', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const weddingId = String(req.body?.weddingId || '').trim();
    const grantToken = String(req.body?.grantToken || '').trim();
    const proposedUpiId = String(req.body?.proposedUpiId || '').trim().toLowerCase();
    const proposedRecipientName = String(req.body?.proposedRecipientName || '').trim();
    const hostExplicitApproval = Boolean(req.body?.hostExplicitApproval);

    const caller = await resolveCallerAuth(req);
    const authz = authorizeDemoOwnerAction({
      caller,
      weddingId,
      requireFreshReauth: true,
    });
    if (!authz.ok) {
      res.status(authz.status).json({ error: authz.error });
      return;
    }
    const { state, actorEmail } = authz;

    if (!state.activeConfig) {
      res.status(400).json({
        error: 'No existing locked QR found. Use First-Time UPI QR Registration instead.',
      });
      return;
    }

    if (!hostExplicitApproval) {
      res.status(400).json({
        error: 'Explicit host approval of the proposed replacement recipient configuration is required.',
      });
      return;
    }

    const validation = parseAndValidateUpiQrPayload(
      `upi://pay?pa=${encodeURIComponent(proposedUpiId)}&pn=${encodeURIComponent(
        proposedRecipientName
      )}&cu=INR`
    );
    if (!validation.isValid) {
      res.status(400).json({ error: validation.validationError || 'Invalid proposed UPI QR.' });
      return;
    }

    const grant = verifiedActionGrants.get(grantToken);
    const nowMs = Date.now();
    if (
      !grant ||
      grant.consumed ||
      nowMs > grant.expiresAtMs ||
      grant.weddingId !== weddingId ||
      grant.ownerEmail !== actorEmail ||
      grant.actionType !== 'request_qr_change' ||
      grant.configHash !== validation.configHash
    ) {
      res.status(400).json({
        error:
          'OTP verification grant is invalid, expired, or does not match the exact proposed recipient configuration.',
      });
      return;
    }

    if (isProduction && grant.deliveryMode !== 'resend_live') {
      res.status(403).json({
        error: 'Simulated OTPs cannot authorise production payment configurations.',
      });
      return;
    }

    grant.consumed = true;
    // Clear pre-cooling fresh Google auth so post-cooling finalization requires fresh authentication
    freshGoogleReauthByKey.delete(`${weddingId}:${actorEmail}`);
    state.freshGoogleAuthValidUntilMs = 0;

    const targetVersion = state.activeConfig.version + 1;
    const coolingEndsAtMs = nowMs + COOLING_PERIOD_24H_MS;

    // Steps 8, 9, 10: Temporarily freeze Direct UPI gifting & monetary wishlist contributions,
    // begin 24-hour cooling period using trusted server timestamps, and keep pending change inactive!
    state.pendingReplacement = {
      requestId: `qr_rep_${nowMs}_${crypto.randomBytes(3).toString('hex')}`,
      proposedRecipientName: validation.recipientName,
      proposedUpiId: validation.upiId,
      proposedConfigHash: validation.configHash,
      proposedDemoQrPayload: validation.normalizedDemoQrPayload,
      targetVersion,
      requestedAtMs: nowMs,
      requestedAtIso: new Date(nowMs).toISOString(),
      coolingEndsAtMs,
      coolingEndsAtIso: new Date(coolingEndsAtMs).toISOString(),
      step1ApprovedByEmail: actorEmail,
      step1SecurityEmail: state.securityEmail || actorEmail,
      status: 'cooling_24h',
    };
    state.lockStatus = 'cooling_replacement_frozen';
    state.giftingFrozen = true;
    state.frozenAtMs = nowMs;
    state.frozenAtIso = new Date(nowMs).toISOString();
    state.frozenByRole = 'system_cooling';
    state.freezeReason = `24-Hour Security Cooling Period active for proposed QR replacement (v${targetVersion}). Direct UPI gifting and monetary wishlist contributions are temporarily paused until ${formatDisplayTime(
      coolingEndsAtMs
    )} and final OTP confirmation.`;

    appendSecurityAudit(state, {
      actorEmail,
      actorRole: 'wedding_owner',
      eventType: 'QR_REPLACEMENT_REQUESTED_COOLING_STARTED',
      summary: `Requested QR replacement to ${validation.recipientName} (${validation.upiId}, target v${targetVersion}). Direct UPI gifting & wishlist contributions automatically frozen. 24-hour server cooling period ends at ${formatDisplayTime(
        coolingEndsAtMs
      )}.`,
      configVersion: targetVersion,
      configHash: validation.configHash,
    });

    if (state.securityEmail) {
      await deliverSecurityEmail({
        weddingId,
        toEmail: state.securityEmail,
        subject: 'ShagunShri Security Alert — QR Replacement Requested (24-Hour Cooling & Gifting Frozen)',
        bodyText: `Namaste,\n\nA request to replace your locked ShagunShri UPI QR code for ${state.coupleNames} was submitted and verified.\n\nCurrent Locked UPI ID (v${state.activeConfig.version}): ${state.activeConfig.upiId}\nProposed Replacement Recipient: ${validation.recipientName}\nProposed Replacement UPI ID (v${targetVersion}): ${validation.upiId}\n\nMandatory Security Protections Activated:\n1. Direct UPI gifting and monetary wishlist contributions are now TEMPORARILY FROZEN.\n2. The proposed replacement QR remains INACTIVE and hidden from guests.\n3. A 24-hour cooling period has begun and ends at ${formatDisplayTime(
          coolingEndsAtMs
        )}.\n4. After 24 hours, you must complete fresh Google Reauthentication and a new Email OTP verification to finalise the new QR.\n\nIf you did not request this change, log in immediately to cancel the suspicious change request.\n\nWarm regards,\nShagunShri Security Team\nShagun se sapno tak...`,
        category: 'security_notification',
      });
    }

    res.json({
      success: true,
      state,
      emailQuota: getEmailQuotaMetrics(),
    });
  });

  // 9. Section 8 (Steps 11–17) — Finalize QR Replacement After 24-Hour Cooling Period (Non-Prod Dev Demo Only)
  app.post('/api/security/qr/finalize-replacement', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const weddingId = String(req.body?.weddingId || '').trim();
    const grantToken = String(req.body?.grantToken || '').trim();
    const confirmConfigHash = String(req.body?.confirmConfigHash || '').trim();

    const caller = await resolveCallerAuth(req);
    const authz = authorizeDemoOwnerAction({
      caller,
      weddingId,
      requireFreshReauth: true,
    });
    if (!authz.ok) {
      res.status(authz.status).json({ error: authz.error });
      return;
    }
    const { state, actorEmail } = authz;
    const nowMs = Date.now();

    if (!state.pendingReplacement) {
      res.status(400).json({ error: 'No pending QR replacement request found.' });
      return;
    }

    // Step 11: Strict server-timestamp check of 24-hour cooling period
    if (nowMs < state.pendingReplacement.coolingEndsAtMs) {
      res.status(403).json({
        error: `24-hour security cooling period has not finished yet (Server timestamp check: ends at ${formatDisplayTime(
          state.pendingReplacement.coolingEndsAtMs
        )}).`,
      });
      return;
    }

    // Step 12: Host confirms exact pending recipient configuration
    if (confirmConfigHash !== state.pendingReplacement.proposedConfigHash) {
      res.status(400).json({
        error: 'Pending configuration hash mismatch. Any modification invalidates previous approvals.',
      });
      return;
    }

    const grant = verifiedActionGrants.get(grantToken);
    if (
      !grant ||
      grant.consumed ||
      nowMs > grant.expiresAtMs ||
      grant.weddingId !== weddingId ||
      grant.ownerEmail !== actorEmail ||
      grant.actionType !== 'finalize_qr_change' ||
      grant.configHash !== state.pendingReplacement.proposedConfigHash
    ) {
      res.status(400).json({
        error:
          'A fresh post-cooling Email OTP verification bound to the exact pending recipient configuration is required.',
      });
      return;
    }

    if (isProduction && grant.deliveryMode !== 'resend_live') {
      res.status(403).json({
        error: 'Simulated OTPs cannot authorise production payment configurations.',
      });
      return;
    }

    grant.consumed = true;
    const pending = state.pendingReplacement;

    // Step 17: Preserve previous configuration in restricted audit history
    if (state.activeConfig) {
      state.configHistory = [
        {
          ...state.activeConfig,
          replacedAtIso: new Date(nowMs).toISOString(),
          replacedReason: `Replaced by v${pending.targetVersion} after 24-hour cooling period and dual OTP verification`,
        },
        ...state.configHistory,
      ];
    }

    // Steps 13, 14, 15: Atomically activate new configuration, generate new demo QR, lock new version
    state.activeConfig = {
      version: pending.targetVersion,
      recipientName: pending.proposedRecipientName,
      upiId: pending.proposedUpiId,
      configHash: pending.proposedConfigHash,
      demoQrPayload: pending.proposedDemoQrPayload,
      lockedAtMs: nowMs,
      lockedAtIso: new Date(nowMs).toISOString(),
      lockedAtDisplay: formatDisplayTime(nowMs),
      approvedByEmail: actorEmail,
      approvedViaSecurityEmail: state.securityEmail || actorEmail,
    };
    state.pendingReplacement = null;
    state.lockStatus = 'locked_active';
    state.giftingFrozen = false;
    state.freezeReason = undefined;
    state.frozenAtIso = undefined;
    state.frozenAtMs = undefined;
    state.frozenByRole = undefined;

    appendSecurityAudit(state, {
      actorEmail,
      actorRole: 'wedding_owner',
      eventType: 'QR_REPLACEMENT_FINALIZED',
      summary: `Finalised and locked replacement UPI QR v${pending.targetVersion} (${pending.proposedRecipientName} · ${pending.proposedUpiId}) after 24-hour cooling period, fresh Google Reauthentication, and second Email OTP. Previous configuration archived in restricted history.`,
      configVersion: pending.targetVersion,
      configHash: pending.proposedConfigHash,
    });

    // Step 16: Send final security notification
    if (state.securityEmail) {
      await deliverSecurityEmail({
        weddingId,
        toEmail: state.securityEmail,
        subject: `ShagunShri — Replacement Secure QR Lock v${pending.targetVersion} Activated`,
        bodyText: `Namaste,\n\nYour replacement ShagunShri Secure QR Lock (v${pending.targetVersion}) has been finalised and activated for ${state.coupleNames}.\n\nActive Recipient Name: ${pending.proposedRecipientName}\nActive UPI ID: ${pending.proposedUpiId}\nActivated At: ${formatDisplayTime(
          nowMs
        )}\n\nDirect UPI gifting and wishlist contributions are now active with your new locked configuration.\n\nWarm regards,\nShagunShri Security Team\nShagun se sapno tak...`,
        category: 'security_notification',
      });
    }

    res.json({
      success: true,
      state,
      emailQuota: getEmailQuotaMetrics(),
    });
  });

  // 10. Section 8 — Cancel Suspicious QR Replacement Request (Non-Prod Dev Demo Only)
  app.post('/api/security/qr/cancel-replacement', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const weddingId = String(req.body?.weddingId || '').trim();

    const caller = await resolveCallerAuth(req);
    const authz = authorizeDemoOwnerAction({
      caller,
      weddingId,
      requireFreshReauth: false,
    });
    if (!authz.ok) {
      res.status(authz.status).json({ error: authz.error });
      return;
    }
    const { state, actorEmail } = authz;
    const nowMs = Date.now();

    if (!state.pendingReplacement) {
      res.status(400).json({ error: 'No pending QR replacement request to cancel.' });
      return;
    }

    const cancelledProposal = `${state.pendingReplacement.proposedRecipientName} (${state.pendingReplacement.proposedUpiId})`;
    state.pendingReplacement = null;
    state.lockStatus = 'cancelled_frozen';
    state.giftingFrozen = true;
    state.frozenAtMs = nowMs;
    state.frozenAtIso = new Date(nowMs).toISOString();
    state.frozenByRole = 'wedding_owner';
    state.freezeReason =
      'Pending QR replacement was cancelled by the host. For your security, Direct UPI gifting remains paused until you complete fresh reauthentication and Email OTP verification to reactivate gifting.';

    const finalizeChallenge = activeOtpChallengesByKey.get(`${weddingId}:finalize_qr_change`);
    if (finalizeChallenge) {
      finalizeChallenge.invalidated = true;
    }

    appendSecurityAudit(state, {
      actorEmail,
      actorRole: 'wedding_owner',
      eventType: 'QR_REPLACEMENT_CANCELLED_FROZEN',
      summary: `Cancelled pending QR replacement request for ${cancelledProposal}. Direct UPI gifting remains frozen until verified unfreeze.`,
    });

    if (state.securityEmail) {
      await deliverSecurityEmail({
        weddingId,
        toEmail: state.securityEmail,
        subject: 'ShagunShri Security Alert — Pending QR Replacement Cancelled (Gifting Paused)',
        bodyText: `Namaste,\n\nThe pending QR replacement request (${cancelledProposal}) on ${state.coupleNames} has been cancelled.\n\nFor your protection, Direct UPI gifting and monetary wishlist contributions remain paused.\n\nWarm regards,\nShagunShri Security Team\nShagun se sapno tak...`,
        category: 'security_notification',
      });
    }

    res.json({
      success: true,
      state,
      emailQuota: getEmailQuotaMetrics(),
    });
  });

  // 11. Section 10 — Emergency Freeze Gifting (Immediate without waiting for OTP)
  app.post('/api/security/qr/emergency-freeze', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const weddingId = String(req.body?.weddingId || '').trim();
    const reason = String(req.body?.reason || '').trim().slice(0, 300);

    const caller = await resolveCallerAuth(req);
    if (caller.kind === 'anonymous') {
      res.status(401).json({ error: 'Bearer authentication token is required.' });
      return;
    }
    if (caller.kind === 'invalid') {
      res.status(caller.status).json({ error: caller.reason });
      return;
    }

    if (isProduction || !isDemoSandboxEnabled || !DEMO_WEDDING_FIXTURE_IDS.has(weddingId)) {
      res.status(503).json({
        error:
          'Authoritative celebration ownership verification & production QR persistence require Option C migration. Production gifting and QR displays are already disabled (fail-closed) in this Starter Tier environment.',
      });
      return;
    }

    const state = secureQrStateByWeddingId.get(weddingId);
    if (!state) {
      res.status(404).json({ error: 'Demonstration celebration fixture not found.' });
      return;
    }

    const nowMs = Date.now();
    const isDemoOwner =
      caller.kind === 'demo' &&
      caller.persona === 'wedding_owner' &&
      caller.boundWeddingId === weddingId &&
      caller.email === state.ownerEmail.toLowerCase();
    const isFirebaseSuperAdmin =
      caller.kind === 'firebase' && TRUSTED_SUPER_ADMIN_EMAILS.has(caller.email);
    const isDemoAdmin =
      caller.kind === 'demo' &&
      (caller.persona === 'platform_admin_demo' || caller.persona === 'dev_super_admin');

    if (!isDemoOwner && !isFirebaseSuperAdmin && !isDemoAdmin) {
      const blockedRole: SecurityActorRole =
        caller.kind === 'firebase' ? 'other_host' : caller.role;
      appendSecurityAudit(state, {
        actorEmail: caller.email,
        actorRole: blockedRole,
        eventType: 'UNAUTHORIZED_ACTION_BLOCKED',
        summary: `Blocked unauthorized freeze attempt by ${blockedRole} (${caller.email}).`,
      });
      res.status(403).json({
        error:
          'Only the authorised primary host (or verified Super Admin for security incident protection) can freeze gifting.',
      });
      return;
    }

    if (state.pendingReplacement) {
      state.pendingReplacement = null;
    }

    state.giftingFrozen = true;
    state.frozenAtMs = nowMs;
    state.frozenAtIso = new Date(nowMs).toISOString();

    if (isFirebaseSuperAdmin || isDemoAdmin) {
      const adminRole: 'platform_owner' | 'platform_admin' =
        caller.email === 'adityaa.451485@gmail.com' || caller.email === 'founder@shagunly.in'
          ? 'platform_owner'
          : 'platform_admin';
      state.lockStatus = 'admin_security_frozen';
      state.frozenByRole = adminRole;
      state.freezeReason =
        reason ||
        'Temporarily suspended by ShagunShri Platform Security Administration for payment protection.';
      appendSecurityAudit(state, {
        actorEmail: caller.email,
        actorRole: adminRole,
        eventType: 'ADMIN_SECURITY_FREEZE_ACTIVATED',
        summary: `Super Admin (${caller.email}) froze Direct UPI gifting & wishlist contributions for security protection. Reason: ${state.freezeReason}`,
      });
    } else {
      state.lockStatus = 'emergency_frozen';
      state.frozenByRole = 'wedding_owner';
      state.freezeReason =
        reason ||
        'Emergency Freeze Gifting activated immediately by the celebration host. All Direct UPI QR displays and monetary wishlist contributions are paused.';
      appendSecurityAudit(state, {
        actorEmail: caller.email,
        actorRole: 'wedding_owner',
        eventType: 'EMERGENCY_FREEZE_ACTIVATED',
        summary: `Authorised host activated Emergency Freeze Gifting immediately (no OTP delay). Public UPI QR hidden and wishlist contributions paused.`,
      });
    }

    if (state.securityEmail) {
      await deliverSecurityEmail({
        weddingId,
        toEmail: state.securityEmail,
        subject: 'ShagunShri Urgent Security Alert — Emergency Freeze Gifting Activated',
        bodyText: `Namaste,\n\nEmergency Freeze Gifting has been activated on your ShagunShri celebration (${state.coupleNames}) at ${formatDisplayTime(
          nowMs
        )}.\n\nWarm regards,\nShagunShri Security Team\nShagun se sapno tak...`,
        category: 'security_notification',
      });
    }

    res.json({
      success: true,
      state,
    });
  });

  // 12. Unfreeze & Reactivate Gifting (Requires Fresh Auth + Email OTP, Non-Prod Dev Demo Only)
  app.post('/api/security/qr/unfreeze', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const weddingId = String(req.body?.weddingId || '').trim();
    const grantToken = String(req.body?.grantToken || '').trim();

    const caller = await resolveCallerAuth(req);
    const authz = authorizeDemoOwnerAction({
      caller,
      weddingId,
      requireFreshReauth: true,
    });
    if (!authz.ok) {
      res.status(authz.status).json({ error: authz.error });
      return;
    }
    const { state, actorEmail } = authz;
    const nowMs = Date.now();

    const expectedConfigHash = state.activeConfig?.configHash || 'UNFREEZE_ACTIVE_CONFIG';
    const grant = verifiedActionGrants.get(grantToken);
    if (
      !grant ||
      grant.consumed ||
      nowMs > grant.expiresAtMs ||
      grant.weddingId !== weddingId ||
      grant.ownerEmail !== actorEmail ||
      grant.actionType !== 'unfreeze_gifting' ||
      grant.configHash !== expectedConfigHash
    ) {
      res.status(400).json({
        error: 'Valid Email OTP verification bound to unfreezing your locked QR configuration is required.',
      });
      return;
    }

    if (isProduction && grant.deliveryMode !== 'resend_live') {
      res.status(403).json({
        error: 'Simulated OTPs cannot authorise production payment configurations.',
      });
      return;
    }

    grant.consumed = true;
    state.giftingFrozen = false;
    state.lockStatus = state.activeConfig ? 'locked_active' : 'unregistered';
    state.freezeReason = undefined;
    state.frozenAtIso = undefined;
    state.frozenAtMs = undefined;
    state.frozenByRole = undefined;

    appendSecurityAudit(state, {
      actorEmail,
      actorRole: 'wedding_owner',
      eventType: 'GIFTING_UNFROZEN_REACTIVATED',
      summary: `Reactivated Direct UPI gifting and wishlist contributions after fresh reauthentication and Email OTP verification (Active Lock v${
        state.activeConfig?.version || 1
      }).`,
      configVersion: state.activeConfig?.version,
      configHash: state.activeConfig?.configHash,
    });

    if (state.securityEmail) {
      await deliverSecurityEmail({
        weddingId,
        toEmail: state.securityEmail,
        subject: 'ShagunShri — Direct UPI Gifting Reactivated',
        bodyText: `Namaste,\n\nDirect UPI gifting and wishlist contributions have been unfrozen and reactivated for ${state.coupleNames}.\n\nActive Locked Recipient: ${
          state.activeConfig?.recipientName || state.coupleNames
        } (${state.activeConfig?.upiId || 'N/A'})\n\nWarm regards,\nShagunShri Security Team\nShagun se sapno tak...`,
        category: 'security_notification',
      });
    }

    res.json({
      success: true,
      state,
    });
  });

  // 13. Test-Mode Server Clock Fast-Forward for 24-Hour Cooling Period Verification
  // Strictly non-production dev sandbox only; requires signed demo owner token bound to weddingId.
  app.post('/api/security/test-mode/advance-cooling-clock', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (isProduction || !isDemoSandboxEnabled) {
      res.status(403).json({
        error: 'Test-mode cooling clock simulation is disabled in production.',
      });
      return;
    }
    const weddingId = String(req.body?.weddingId || '').trim();
    const target = String(req.body?.target || 'qr_replacement');
    const caller = await resolveCallerAuth(req);
    const authz = authorizeDemoOwnerAction({
      caller,
      weddingId,
      requireFreshReauth: false,
    });
    if (!authz.ok) {
      res.status(authz.status).json({ error: authz.error });
      return;
    }
    const { state } = authz;
    const nowMs = Date.now();

    if (target === 'qr_replacement' && state.pendingReplacement) {
      state.pendingReplacement.requestedAtMs = nowMs - COOLING_PERIOD_24H_MS - 60000;
      state.pendingReplacement.coolingEndsAtMs = nowMs - 60000;
      state.pendingReplacement.coolingEndsAtIso = new Date(nowMs - 60000).toISOString();
      state.pendingReplacement.status = 'ready_for_final_unlock';
      // Clear pre-cooling fresh reauth so post-cooling finalization requires fresh authentication
      freshGoogleReauthByKey.delete(`${weddingId}:${state.ownerEmail.toLowerCase()}`);
      state.freshGoogleAuthValidUntilMs = 0;
      res.json({
        success: true,
        message:
          'Test-Mode Simulation: Advanced server cooling timestamp by 24 hours. Post-Cooling Fresh Authentication + Second Email OTP is now required.',
        state,
      });
      return;
    }

    if (target === 'security_email' && state.pendingSecurityEmailChange) {
      state.pendingSecurityEmailChange.coolingEndsAtMs = nowMs - 60000;
      state.pendingSecurityEmailChange.coolingEndsAtIso = new Date(nowMs - 60000).toISOString();
      state.pendingSecurityEmailChange.status = 'ready_to_finalize';
      res.json({
        success: true,
        message:
          'Test-Mode Simulation: Advanced server cooling timestamp by 24 hours for Security Email Change.',
        state,
      });
      return;
    }

    res.status(400).json({ error: 'No active 24-hour cooling period found to advance.' });
  });

  // Isolated Public Demo Wedding Data Endpoint (Sanitized — zero private guest PII, amounts, or UTRs)
  app.get('/api/demo-wedding', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const {
      ownerEmail: _hiddenOwnerEmail,
      ownerUserId: _hiddenOwnerUid,
      contributions: _hiddenContributions,
      managedGuests: _hiddenGuests,
      ...publicBase
    } = INITIAL_AARAV_ANANYA_DEMO;
    res.json({
      ...publicBase,
      recentBlessings: (INITIAL_AARAV_ANANYA_DEMO.recentBlessings || []).map((b) => ({
        id: b.id,
        guestName: b.isAnonymous ? 'Anonymous Well-Wisher' : 'Celebration Guest',
        relation: b.relation,
        goalTitle: b.goalTitle,
        message: b.message,
        timestamp: b.timestamp,
        isAnonymous: true,
      })),
    });
  });

  // Curated Wedding Themes Endpoint
  app.get('/api/themes', (_req, res) => {
    res.json(WEDDING_THEMES);
  });

  // FAQs Endpoint
  app.get('/api/faqs', (_req, res) => {
    res.json(SHAGUNLY_FAQS);
  });

  // V2.0 Server-Side Promotional Code & Package Calculation Verification Endpoint
  app.post('/api/v2/validate-promo', (req, res) => {
    try {
      const {
        selectedPlanId,
        selectedAddOnQuantities,
        promoCodeInput,
        currentMembership,
        promotions,
      } = req.body || {};
      const summary = calculatePackageBuilderSummary({
        selectedPlanId: String(selectedPlanId || 'saubhagya'),
        selectedAddOnQuantities:
          selectedAddOnQuantities && typeof selectedAddOnQuantities === 'object'
            ? selectedAddOnQuantities
            : {},
        promoCodeInput: String(promoCodeInput || ''),
        currentMembership: currentMembership || null,
        promotions: Array.isArray(promotions) ? promotions : undefined,
      });
      res.json({
        valid: !summary.promoError && Boolean(summary.appliedPromo),
        promoError: summary.promoError || null,
        promoDiscountPaise: summary.promoDiscountPaise,
        subtotalBeforeDiscountPaise: summary.subtotalBeforeDiscountPaise,
        upgradeCreditPaise: summary.upgradeCreditPaise,
        totalPayablePaise: summary.totalPayablePaise,
        isTestMode: true,
      });
    } catch (err) {
      res.status(400).json({
        valid: false,
        promoError: err instanceof Error ? err.message : 'Invalid promo calculation payload',
      });
    }
  });

  // Independent Shagunly Cloudinary Signed Upload Endpoint (Zero Cotton Nest Reuse)
  app.post('/api/cloudinary-sign', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const weddingId = String(req.body?.weddingId || 'demo').replace(/[^a-zA-Z0-9_-]/g, '');
    const category = String(req.body?.category || 'gallery').replace(/[^a-zA-Z0-9_-]/g, '');
    const mimeType = String(req.body?.mimeType || 'image/jpeg').toLowerCase();
    const fileSizeBytes = Number(req.body?.fileSizeBytes || 0);

    if (!ALLOWED_IMAGE_MIMES.has(mimeType)) {
      res.status(400).json({
        configured: isCloudinaryIsolatedAndConfigured,
        error: 'Unsupported image format. Only JPG, PNG, and WebP photographs are allowed.',
      });
      return;
    }

    if (fileSizeBytes > MAX_UPLOAD_BYTES) {
      res.status(400).json({
        configured: isCloudinaryIsolatedAndConfigured,
        error: 'Photograph exceeds the 5 MB maximum upload size limit.',
      });
      return;
    }

    const folder = `shagunly/weddings/${weddingId}/${category}`;

    if (!isCloudinaryIsolatedAndConfigured) {
      res.status(200).json({
        configured: false,
        mode: 'shagunly-curated-cdn-fallback',
        folder,
        error:
          'Independent ShagunShri Cloudinary credentials (SHAGUNLY_CLOUDINARY_*) are not yet configured in environment variables. Using curated ShagunShri CDN photograph.',
      });
      return;
    }

    const timestamp = Math.round(Date.now() / 1000);
    const paramsToSign = `folder=${folder}&timestamp=${timestamp}&upload_preset=${shagunlyCloudinaryPreset}${shagunlyCloudinaryApiSecret}`;
    const signature = crypto.createHash('sha1').update(paramsToSign).digest('hex');

    res.status(200).json({
      configured: true,
      cloudName: shagunlyCloudinaryCloudName,
      apiKey: shagunlyCloudinaryApiKey,
      uploadPreset: shagunlyCloudinaryPreset,
      folder,
      timestamp,
      signature,
    });
  });

  return app;
}

export const app = createShagunShriApiApp();

async function startLocalServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ShagunShri server running on http://0.0.0.0:${PORT} (Independent Firebase Spark Mode)`);
  });
}

if (!isServerlessRuntime) {
  startLocalServer().catch((err) => {
    console.error('Failed to start ShagunShri server:', err);
  });
}

export default app;
