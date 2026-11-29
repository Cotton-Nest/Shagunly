/**
 * ShagunShri Option C Preparation — Persistent Firestore Security Store (Admin SDK)
 *
 * STATUS: PREPARED FOR OPTION C CUTOVER — INACTIVE UNDER OPTION A STARTER TIER.
 *
 * This module implements persistent, server-controlled storage via `firebase-admin/firestore`
 * for a user-managed Firebase Spark project:
 * - Authoritative celebration ownership checks against `weddings/{weddingId}.ownerUserId === callerUid`
 * - Transactional `secureQrConfigs/{weddingId}` state & 24-hour server-timestamp cooling periods
 * - Keyed HMAC-SHA256 single-use `otpChallenges/{challengeId}` (never readable by clients)
 * - Sliding-window account/IP `otpRateLimits/{rateKey}` (5/hr, 15/day, 60s cooldown)
 * - Immutable append-only `securityAuditLogs/{logId}`
 * - Quarantine enforcement: previously stored / unverified QR strings are NEVER auto-verified;
 *   they remain `unregistered` & `giftingFrozen: true` until genuine reauth + Email OTP completion.
 * - Real payments remain disabled (`paymentsActive: false`, `livePaymentsEnabled: false`).
 */

import crypto from 'node:crypto';
import type { App } from 'firebase-admin/app';
import { getFirestore, type Firestore, type Transaction } from 'firebase-admin/firestore';

export type OptionCLockStatus =
  | 'unregistered'
  | 'locked_active'
  | 'cooling_replacement_frozen'
  | 'emergency_frozen'
  | 'cancelled_frozen'
  | 'admin_security_frozen';

export interface PersistentQrConfigSnapshot {
  version: number;
  recipientName: string;
  upiId: string;
  configHash: string;
  demoQrPayload: string;
  lockedAtMs: number;
  lockedAtIso: string;
  approvedByUid: string;
  approvedByEmail: string;
  approvedViaSecurityEmail: string;
  verifiedOtpGrantId: string;
}

export interface PersistentPendingReplacement {
  requestId: string;
  proposedRecipientName: string;
  proposedUpiId: string;
  proposedConfigHash: string;
  proposedDemoQrPayload: string;
  targetVersion: number;
  requestedAtMs: number;
  coolingEndsAtMs: number;
  step1ApprovedByUid: string;
  step1GrantId: string;
  status: 'cooling_24h' | 'ready_for_final_unlock';
}

export interface PersistentSecureQrDoc {
  weddingId: string;
  ownerUserId: string;
  ownerEmail: string;
  securityEmail: string | null;
  securityEmailVerified: boolean;
  lockStatus: OptionCLockStatus;
  giftingFrozen: boolean;
  freezeReason?: string;
  frozenAtMs?: number;
  frozenByRole?: 'wedding_owner' | 'platform_admin' | 'platform_owner' | 'system_cooling';
  activeVersion: number;
  activeRecipientName?: string;
  activeUpiId?: string;
  activeConfigHash?: string;
  lockedAt?: number;
  activeConfig: PersistentQrConfigSnapshot | null;
  pendingReplacement: PersistentPendingReplacement | null;
  configHistory: Array<
    PersistentQrConfigSnapshot & { replacedAtMs: number; replacedReason: string }
  >;
  legacyUnverifiedQuarantined?: boolean;
  updatedAt: number;
}

export interface PersistentOtpChallengeDoc {
  challengeId: string;
  weddingId: string;
  ownerUserId: string;
  ownerEmail: string;
  targetEmail: string;
  actionType: string;
  configHash: string;
  targetVersion: number;
  hmacDigestHex: string;
  issuedAtMs: number;
  expiresAtMs: number;
  failedAttempts: number;
  consumed: boolean;
  invalidated: boolean;
}

export interface PersistentOtpGrantDoc {
  grantId: string;
  weddingId: string;
  ownerUserId: string;
  actionType: string;
  configHash: string;
  targetVersion: number;
  verifiedAtMs: number;
  expiresAtMs: number;
  consumed: boolean;
}

export const OPTION_C_COLLECTIONS = {
  weddings: 'weddings',
  secureQrConfigs: 'secureQrConfigs',
  otpChallenges: 'otpChallenges',
  otpGrants: 'otpActionGrants',
  otpRateLimits: 'otpRateLimits',
  securityAuditLogs: 'securityAuditLogs',
  securitySecrets: 'securitySecrets',
  emailQuotaMetrics: 'emailQuotaMetrics',
} as const;

export const COOLING_PERIOD_MS = 24 * 60 * 60 * 1000;
export const OTP_TTL_MS = 5 * 60 * 1000;
export const OTP_COOLDOWN_MS = 60 * 1000;
export const OTP_MAX_FAILED_ATTEMPTS = 3;
export const OTP_HOURLY_LIMIT = 5;
export const OTP_DAILY_LIMIT = 15;

export function isOptionCFirestoreActive(): boolean {
  return (
    process.env.SHAGUNSHRI_OPTION_C_STORAGE === 'firestore' &&
    Boolean(process.env.FIREBASE_ADMIN_PROJECT_ID) &&
    Boolean(process.env.FIREBASE_ADMIN_CLIENT_EMAIL) &&
    Boolean(process.env.FIREBASE_ADMIN_PRIVATE_KEY)
  );
}

export function getOptionCFirestoreClient(adminApp: App): Firestore {
  const databaseId = (process.env.FIREBASE_ADMIN_DATABASE_ID || '(default)').trim();
  return databaseId && databaseId !== '(default)'
    ? getFirestore(adminApp, databaseId)
    : getFirestore(adminApp);
}

/**
 * Requirement 11 Guard:
 * Never treat previously stored or migrated client-side UPI strings as verified.
 * A Secure QR configuration is active ONLY if it carries server-issued OTP grant
 * attribution, activeVersion >= 1, matching configHash, and giftingFrozen === false.
 */
export function enforceUnverifiedQrQuarantine(
  docData: PersistentSecureQrDoc | null | undefined
): PersistentSecureQrDoc | null {
  if (!docData) return null;
  if (!docData.activeConfig) {
    return docData;
  }
  const hasServerOtpProof =
    typeof docData.activeConfig.verifiedOtpGrantId === 'string' &&
    docData.activeConfig.verifiedOtpGrantId.startsWith('grant_') &&
    typeof docData.activeConfig.approvedByUid === 'string' &&
    docData.activeConfig.approvedByUid.length > 0 &&
    docData.activeConfig.version >= 1;

  if (!hasServerOtpProof) {
    return {
      ...docData,
      lockStatus: 'unregistered',
      giftingFrozen: true,
      freezeReason:
        'Unverified or legacy payment configuration quarantined. Genuine Google reauthentication and Email OTP verification are required before activation.',
      activeVersion: 0,
      activeConfig: null,
      activeRecipientName: undefined,
      activeUpiId: undefined,
      activeConfigHash: undefined,
      legacyUnverifiedQuarantined: true,
    };
  }
  return docData;
}

export class OptionCFirestoreSecurityStore {
  private readonly db: Firestore;

  constructor(db: Firestore) {
    this.db = db;
  }

  private async assertCelebrationOwnerInTx(
    tx: Transaction,
    weddingId: string,
    callerUid: string
  ): Promise<{ ownerUserId: string; ownerEmail: string }> {
    const weddingSnap = await tx.get(
      this.db.collection(OPTION_C_COLLECTIONS.weddings).doc(weddingId)
    );
    if (!weddingSnap.exists) {
      throw Object.assign(new Error('Celebration record not found in Firestore.'), {
        httpStatus: 404,
      });
    }
    const weddingData = weddingSnap.data() || {};
    const ownerUserId = String(weddingData.ownerUserId || '').trim();
    if (!ownerUserId || ownerUserId !== callerUid) {
      throw Object.assign(
        new Error('Access denied: Authenticated user does not own this celebration.'),
        { httpStatus: 403 }
      );
    }
    return {
      ownerUserId,
      ownerEmail: String(weddingData.ownerEmail || '').trim().toLowerCase(),
    };
  }

  private writeAuditLogInTx(
    tx: Transaction,
    entry: {
      weddingId: string;
      ownerUserId: string;
      actorEmail: string;
      actorRole: 'wedding_owner' | 'platform_admin' | 'platform_owner';
      eventType: string;
      summary: string;
      configVersion?: number;
      configHash?: string;
    },
    nowMs: number
  ): void {
    const logId = `sec_audit_${nowMs}_${crypto.randomBytes(4).toString('hex')}`;
    const ref = this.db.collection(OPTION_C_COLLECTIONS.securityAuditLogs).doc(logId);
    tx.set(ref, {
      id: logId,
      weddingId: entry.weddingId,
      ownerUserId: entry.ownerUserId,
      actorEmail: entry.actorEmail,
      actorRole: entry.actorRole,
      eventType: entry.eventType,
      summary: entry.summary.slice(0, 500),
      ...(entry.configVersion !== undefined ? { configVersion: entry.configVersion } : {}),
      ...(entry.configHash ? { configHash: entry.configHash } : {}),
      createdAt: nowMs,
    });
  }

  async checkAndRecordOtpIssuance(params: {
    weddingId: string;
    callerUid: string;
    callerEmail: string;
    clientIp: string;
    targetEmail: string;
    actionType: string;
    configHash: string;
    targetVersion: number;
    hmacDigestHex: string;
  }): Promise<{ challengeId: string; issuedAtMs: number; expiresAtMs: number }> {
    const nowMs = Date.now();
    return this.db.runTransaction(async (tx) => {
      await this.assertCelebrationOwnerInTx(tx, params.weddingId, params.callerUid);

      const acctKey = `acct:${params.callerUid}`;
      const ipKey = `ip:${params.clientIp}`;
      const challengeKey = `${params.weddingId}__${params.actionType}`;

      const acctRef = this.db.collection(OPTION_C_COLLECTIONS.otpRateLimits).doc(acctKey);
      const ipRef = this.db.collection(OPTION_C_COLLECTIONS.otpRateLimits).doc(ipKey);
      const existingChallengeRef = this.db
        .collection(OPTION_C_COLLECTIONS.otpChallenges)
        .doc(challengeKey);

      const [acctSnap, ipSnap, existingSnap] = await Promise.all([
        tx.get(acctRef),
        tx.get(ipRef),
        tx.get(existingChallengeRef),
      ]);

      const checkSliding = (timestamps: number[], label: string) => {
        const last24h = timestamps.filter((t) => nowMs - t < 24 * 60 * 60 * 1000);
        const last1h = last24h.filter((t) => nowMs - t < 60 * 60 * 1000);
        if (last1h.length >= OTP_HOURLY_LIMIT) {
          throw Object.assign(
            new Error(`Hourly OTP limit (${OTP_HOURLY_LIMIT}/hour) reached for ${label}.`),
            { httpStatus: 429 }
          );
        }
        if (last24h.length >= OTP_DAILY_LIMIT) {
          throw Object.assign(
            new Error(`Daily OTP limit (${OTP_DAILY_LIMIT}/day) reached for ${label}.`),
            { httpStatus: 429 }
          );
        }
        return [...last24h, nowMs];
      };

      const acctNext = checkSliding(
        (acctSnap.data()?.recentAttemptTimestampsMs as number[] | undefined) || [],
        'account'
      );
      const ipNext = checkSliding(
        (ipSnap.data()?.recentAttemptTimestampsMs as number[] | undefined) || [],
        'IP address'
      );

      if (existingSnap.exists) {
        const prev = existingSnap.data() as PersistentOtpChallengeDoc;
        if (
          !prev.consumed &&
          !prev.invalidated &&
          nowMs - prev.issuedAtMs < OTP_COOLDOWN_MS
        ) {
          const waitSec = Math.ceil((OTP_COOLDOWN_MS - (nowMs - prev.issuedAtMs)) / 1000);
          throw Object.assign(
            new Error(`Please wait ${waitSec} seconds before requesting another OTP.`),
            { httpStatus: 429 }
          );
        }
      }

      const challengeId = `otp_${nowMs}_${crypto.randomBytes(4).toString('hex')}`;
      const expiresAtMs = nowMs + OTP_TTL_MS;

      const challengeDoc: PersistentOtpChallengeDoc = {
        challengeId,
        weddingId: params.weddingId,
        ownerUserId: params.callerUid,
        ownerEmail: params.callerEmail.toLowerCase(),
        targetEmail: params.targetEmail.toLowerCase(),
        actionType: params.actionType,
        configHash: params.configHash,
        targetVersion: params.targetVersion,
        hmacDigestHex: params.hmacDigestHex,
        issuedAtMs: nowMs,
        expiresAtMs,
        failedAttempts: 0,
        consumed: false,
        invalidated: false,
      };

      tx.set(existingChallengeRef, challengeDoc);
      tx.set(acctRef, {
        rateKey: acctKey,
        recentAttemptTimestampsMs: acctNext,
        updatedAtMs: nowMs,
      });
      tx.set(ipRef, {
        rateKey: ipKey,
        recentAttemptTimestampsMs: ipNext,
        updatedAtMs: nowMs,
      });

      this.writeAuditLogInTx(
        tx,
        {
          weddingId: params.weddingId,
          ownerUserId: params.callerUid,
          actorEmail: params.callerEmail.toLowerCase(),
          actorRole: 'wedding_owner',
          eventType: 'OTP_CHALLENGE_ISSUED',
          summary: `Issued persistent Email OTP (${params.actionType}) bound to configHash ${params.configHash} (v${params.targetVersion}).`,
          configVersion: params.targetVersion,
          configHash: params.configHash,
        },
        nowMs
      );

      return { challengeId, issuedAtMs: nowMs, expiresAtMs };
    });
  }

  async verifyOtpAndIssueGrant(params: {
    weddingId: string;
    callerUid: string;
    callerEmail: string;
    actionType: string;
    expectedConfigHash: string;
    computeCandidateHmac: (challenge: PersistentOtpChallengeDoc) => string;
  }): Promise<{ grantId: string; configHash: string; targetVersion: number; verifiedAtMs: number }> {
    const nowMs = Date.now();
    return this.db.runTransaction(async (tx) => {
      await this.assertCelebrationOwnerInTx(tx, params.weddingId, params.callerUid);

      const challengeKey = `${params.weddingId}__${params.actionType}`;
      const challengeRef = this.db
        .collection(OPTION_C_COLLECTIONS.otpChallenges)
        .doc(challengeKey);
      const snap = await tx.get(challengeRef);

      if (!snap.exists) {
        throw Object.assign(new Error('No active OTP challenge found.'), { httpStatus: 400 });
      }
      const challenge = snap.data() as PersistentOtpChallengeDoc;

      if (challenge.invalidated || challenge.consumed) {
        throw Object.assign(new Error('OTP has already been consumed or invalidated.'), {
          httpStatus: 400,
        });
      }
      if (nowMs > challenge.expiresAtMs) {
        tx.update(challengeRef, { invalidated: true });
        throw Object.assign(new Error('OTP challenge expired (5-minute TTL).'), {
          httpStatus: 400,
        });
      }
      if (challenge.ownerUserId !== params.callerUid) {
        throw Object.assign(new Error('OTP challenge is bound to a different host UID.'), {
          httpStatus: 403,
        });
      }
      if (
        params.expectedConfigHash &&
        challenge.configHash !== params.expectedConfigHash
      ) {
        tx.update(challengeRef, { invalidated: true });
        throw Object.assign(
          new Error('Recipient configuration changed; previous OTP invalidated.'),
          { httpStatus: 400 }
        );
      }

      const candidateHex = params.computeCandidateHmac(challenge);
      const expectedBuf = Buffer.from(challenge.hmacDigestHex, 'hex');
      const candidateBuf = Buffer.from(candidateHex, 'hex');
      const matched =
        expectedBuf.length === candidateBuf.length &&
        crypto.timingSafeEqual(expectedBuf, candidateBuf);

      if (!matched) {
        const nextFailed = challenge.failedAttempts + 1;
        const lockedOut = nextFailed >= OTP_MAX_FAILED_ATTEMPTS;
        tx.update(challengeRef, {
          failedAttempts: nextFailed,
          ...(lockedOut ? { invalidated: true } : {}),
        });
        this.writeAuditLogInTx(
          tx,
          {
            weddingId: params.weddingId,
            ownerUserId: params.callerUid,
            actorEmail: params.callerEmail.toLowerCase(),
            actorRole: 'wedding_owner',
            eventType: 'OTP_CHALLENGE_FAILED',
            summary: `Incorrect OTP attempt (${nextFailed}/${OTP_MAX_FAILED_ATTEMPTS}) for ${params.actionType}.`,
            configVersion: challenge.targetVersion,
            configHash: challenge.configHash,
          },
          nowMs
        );
        throw Object.assign(
          new Error(
            lockedOut
              ? 'Maximum 3 incorrect OTP attempts reached. Challenge locked and invalidated.'
              : `Incorrect OTP code (${OTP_MAX_FAILED_ATTEMPTS - nextFailed} attempt(s) left).`
          ),
          { httpStatus: 400 }
        );
      }

      const grantId = `grant_${nowMs}_${crypto.randomBytes(12).toString('hex')}`;
      const grantRef = this.db.collection(OPTION_C_COLLECTIONS.otpGrants).doc(grantId);
      const grantDoc: PersistentOtpGrantDoc = {
        grantId,
        weddingId: params.weddingId,
        ownerUserId: params.callerUid,
        actionType: params.actionType,
        configHash: challenge.configHash,
        targetVersion: challenge.targetVersion,
        verifiedAtMs: nowMs,
        expiresAtMs: nowMs + 5 * 60 * 1000,
        consumed: false,
      };

      tx.update(challengeRef, { consumed: true });
      tx.set(grantRef, grantDoc);

      this.writeAuditLogInTx(
        tx,
        {
          weddingId: params.weddingId,
          ownerUserId: params.callerUid,
          actorEmail: params.callerEmail.toLowerCase(),
          actorRole: 'wedding_owner',
          eventType: 'OTP_CHALLENGE_VERIFIED',
          summary: `Verified Email OTP (${params.actionType}) bound to ${challenge.configHash}.`,
          configVersion: challenge.targetVersion,
          configHash: challenge.configHash,
        },
        nowMs
      );

      return {
        grantId,
        configHash: challenge.configHash,
        targetVersion: challenge.targetVersion,
        verifiedAtMs: nowMs,
      };
    });
  }

  async finalizeInitialOrReplacementQr(params: {
    mode: 'initial_qr_lock' | 'finalize_qr_change';
    weddingId: string;
    callerUid: string;
    callerEmail: string;
    grantId: string;
    recipientName: string;
    upiId: string;
    configHash: string;
    demoQrPayload: string;
  }): Promise<PersistentSecureQrDoc> {
    const nowMs = Date.now();
    return this.db.runTransaction(async (tx) => {
      await this.assertCelebrationOwnerInTx(tx, params.weddingId, params.callerUid);

      const qrRef = this.db
        .collection(OPTION_C_COLLECTIONS.secureQrConfigs)
        .doc(params.weddingId);
      const grantRef = this.db
        .collection(OPTION_C_COLLECTIONS.otpGrants)
        .doc(params.grantId);

      const [qrSnap, grantSnap] = await Promise.all([tx.get(qrRef), tx.get(grantRef)]);
      if (!grantSnap.exists) {
        throw Object.assign(new Error('Invalid OTP verification grant.'), { httpStatus: 400 });
      }
      const grant = grantSnap.data() as PersistentOtpGrantDoc;
      if (
        grant.consumed ||
        nowMs > grant.expiresAtMs ||
        grant.weddingId !== params.weddingId ||
        grant.ownerUserId !== params.callerUid ||
        grant.actionType !== params.mode ||
        grant.configHash !== params.configHash
      ) {
        throw Object.assign(
          new Error('OTP grant expired, already consumed, or mismatched configuration.'),
          { httpStatus: 400 }
        );
      }

      const rawExisting = qrSnap.exists ? (qrSnap.data() as PersistentSecureQrDoc) : null;
      const existing = enforceUnverifiedQrQuarantine(rawExisting);

      if (params.mode === 'finalize_qr_change') {
        if (!existing?.pendingReplacement) {
          throw Object.assign(new Error('No pending QR replacement request found.'), {
            httpStatus: 400,
          });
        }
        if (nowMs < existing.pendingReplacement.coolingEndsAtMs) {
          throw Object.assign(
            new Error('Mandatory 24-hour cooling period has not finished on server clock.'),
            { httpStatus: 403 }
          );
        }
        if (existing.pendingReplacement.proposedConfigHash !== params.configHash) {
          throw Object.assign(
            new Error('Final replacement hash mismatch; pending approval invalidated.'),
            { httpStatus: 400 }
          );
        }
      }

      const nextVersion =
        params.mode === 'finalize_qr_change' && existing?.pendingReplacement
          ? existing.pendingReplacement.targetVersion
          : (existing?.activeVersion || 0) + 1;

      const history = [...(existing?.configHistory || [])];
      if (existing?.activeConfig) {
        history.unshift({
          ...existing.activeConfig,
          replacedAtMs: nowMs,
          replacedReason: `Replaced by v${nextVersion} after verified OTP & cooling check`,
        });
      }

      const newActive: PersistentQrConfigSnapshot = {
        version: nextVersion,
        recipientName: params.recipientName,
        upiId: params.upiId,
        configHash: params.configHash,
        demoQrPayload: params.demoQrPayload,
        lockedAtMs: nowMs,
        lockedAtIso: new Date(nowMs).toISOString(),
        approvedByUid: params.callerUid,
        approvedByEmail: params.callerEmail.toLowerCase(),
        approvedViaSecurityEmail:
          existing?.securityEmail || params.callerEmail.toLowerCase(),
        verifiedOtpGrantId: params.grantId,
      };

      const nextDoc: PersistentSecureQrDoc = {
        weddingId: params.weddingId,
        ownerUserId: params.callerUid,
        ownerEmail: params.callerEmail.toLowerCase(),
        securityEmail: existing?.securityEmail || null,
        securityEmailVerified: Boolean(existing?.securityEmailVerified),
        lockStatus: 'locked_active',
        giftingFrozen: false,
        activeVersion: nextVersion,
        activeRecipientName: params.recipientName,
        activeUpiId: params.upiId,
        activeConfigHash: params.configHash,
        lockedAt: nowMs,
        activeConfig: newActive,
        pendingReplacement: null,
        configHistory: history,
        legacyUnverifiedQuarantined: false,
        updatedAt: nowMs,
      };

      tx.update(grantRef, { consumed: true });
      tx.set(qrRef, nextDoc);

      this.writeAuditLogInTx(
        tx,
        {
          weddingId: params.weddingId,
          ownerUserId: params.callerUid,
          actorEmail: params.callerEmail.toLowerCase(),
          actorRole: 'wedding_owner',
          eventType:
            params.mode === 'initial_qr_lock' ? 'INITIAL_QR_LOCKED' : 'QR_REPLACEMENT_FINALIZED',
          summary: `Activated verified Secure QR Lock v${nextVersion} for ${params.recipientName} (${params.upiId}).`,
          configVersion: nextVersion,
          configHash: params.configHash,
        },
        nowMs
      );

      return nextDoc;
    });
  }

  async emergencyFreeze(params: {
    weddingId: string;
    callerUid: string;
    callerEmail: string;
    isVerifiedSuperAdmin: boolean;
    adminRole: 'platform_admin' | 'platform_owner';
    reason?: string;
  }): Promise<PersistentSecureQrDoc> {
    const nowMs = Date.now();
    return this.db.runTransaction(async (tx) => {
      const weddingSnap = await tx.get(
        this.db.collection(OPTION_C_COLLECTIONS.weddings).doc(params.weddingId)
      );
      if (!weddingSnap.exists) {
        throw Object.assign(new Error('Celebration record not found.'), { httpStatus: 404 });
      }
      const weddingOwnerUid = String(weddingSnap.data()?.ownerUserId || '').trim();
      const weddingOwnerEmail = String(weddingSnap.data()?.ownerEmail || '')
        .trim()
        .toLowerCase();

      const isOwner = weddingOwnerUid === params.callerUid;
      if (!isOwner && !params.isVerifiedSuperAdmin) {
        throw Object.assign(
          new Error('Only the verified primary host or verified Super Admin can freeze gifting.'),
          { httpStatus: 403 }
        );
      }

      const qrRef = this.db
        .collection(OPTION_C_COLLECTIONS.secureQrConfigs)
        .doc(params.weddingId);
      const qrSnap = await tx.get(qrRef);
      const existing = enforceUnverifiedQrQuarantine(
        qrSnap.exists ? (qrSnap.data() as PersistentSecureQrDoc) : null
      );

      const frozenByRole = params.isVerifiedSuperAdmin && !isOwner ? params.adminRole : 'wedding_owner';
      const lockStatus: OptionCLockStatus =
        frozenByRole === 'wedding_owner' ? 'emergency_frozen' : 'admin_security_frozen';

      const freezeReason =
        (params.reason || '').trim().slice(0, 300) ||
        (frozenByRole === 'wedding_owner'
          ? 'Emergency Freeze Gifting activated by celebration host.'
          : 'Suspended by ShagunShri Security Administration.');

      const nextDoc: PersistentSecureQrDoc = {
        weddingId: params.weddingId,
        ownerUserId: weddingOwnerUid,
        ownerEmail: weddingOwnerEmail,
        securityEmail: existing?.securityEmail || null,
        securityEmailVerified: Boolean(existing?.securityEmailVerified),
        lockStatus,
        giftingFrozen: true,
        freezeReason,
        frozenAtMs: nowMs,
        frozenByRole,
        activeVersion: existing?.activeVersion || 0,
        ...(existing?.activeRecipientName
          ? { activeRecipientName: existing.activeRecipientName }
          : {}),
        ...(existing?.activeUpiId ? { activeUpiId: existing.activeUpiId } : {}),
        ...(existing?.activeConfigHash ? { activeConfigHash: existing.activeConfigHash } : {}),
        ...(existing?.lockedAt ? { lockedAt: existing.lockedAt } : {}),
        activeConfig: existing?.activeConfig || null,
        pendingReplacement: null,
        configHistory: existing?.configHistory || [],
        updatedAt: nowMs,
      };

      tx.set(qrRef, nextDoc);

      this.writeAuditLogInTx(
        tx,
        {
          weddingId: params.weddingId,
          ownerUserId: weddingOwnerUid,
          actorEmail: params.callerEmail.toLowerCase(),
          actorRole: frozenByRole,
          eventType:
            frozenByRole === 'wedding_owner'
              ? 'EMERGENCY_FREEZE_ACTIVATED'
              : 'ADMIN_SECURITY_FREEZE_ACTIVATED',
          summary: `Activated Emergency Freeze Gifting (${lockStatus}). Reason: ${freezeReason}`,
        },
        nowMs
      );

      return nextDoc;
    });
  }
}
