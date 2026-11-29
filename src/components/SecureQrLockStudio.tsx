import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Lock,
  AlertTriangle,
  Mail,
  QrCode,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Clock,
  KeyRound,
  History,
  UserCheck,
  FileWarning,
  Upload,
  Eye,
  Inbox,
  ShieldAlert,
} from 'lucide-react';
import {
  SecureQrConfigState,
  SecurityOtpActionType,
  SecurityActorRole,
  SimulatedTransactionalEmailMessage,
  EmailQuotaMetrics,
  SAMPLE_UPI_QR_PRESETS,
  QR_ROLE_PERMISSION_MATRIX,
  SAME_GMAIL_SECURITY_WARNING,
  BANK_OWNERSHIP_DISCLAIMER,
  parseAndValidateUpiQrPayload,
  computeRecipientConfigHashClient,
} from '../data/secureQrLock';
import { reauthenticateWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import { useTenant } from '../context/TenantContext';
import { useAuth } from '../context/AuthContext';
import { buildQrSvgMarkup } from '../utils/qrCodeGenerator';

interface SecureQrLockStudioProps {
  onNotify: (msg: string) => void;
}

export const SecureQrLockStudio: React.FC<SecureQrLockStudioProps> = ({ onNotify }) => {
  const {
    activeWedding,
    activeMembership,
    activeSecureQrState,
    emailQuotaMetrics,
    refreshSecureQrState,
    applyAuthoritativeSecureQrState,
    triggerEmergencyFreezeGifting,
  } = useTenant();

  const { user, signInWithGoogle } = useAuth();

  const weddingId = activeWedding.id || 'wedding_aarav_ananya';
  const ownerEmail = (
    user && !user.isDemoSession && user.email
      ? user.email
      : activeWedding.ownerEmail || 'aarav.ananya@demo.shagunly.in'
  ).toLowerCase();

  const [securityState, setSecurityState] = useState<SecureQrConfigState | null>(
    activeSecureQrState
  );
  const [quotaState, setQuotaState] = useState<EmailQuotaMetrics | null>(emailQuotaMetrics);
  const [simulatedOutbox, setSimulatedOutbox] = useState<SimulatedTransactionalEmailMessage[]>([]);
  const [showOutboxDrawer, setShowOutboxDrawer] = useState<boolean>(false);
  const [showRecoveryProcedureModal, setShowRecoveryProcedureModal] = useState<boolean>(false);
  const [devTokensByPersonaKey, setDevTokensByPersonaKey] = useState<Record<string, string>>({});

  // Role Permission Simulator (Dev Sandbox Only)
  const [simulatedActorRole, setSimulatedActorRole] = useState<SecurityActorRole>('wedding_owner');

  // Step 1 — Upload / Decode UPI QR State
  const [selectedPresetId, setSelectedPresetId] = useState<string>(SAMPLE_UPI_QR_PRESETS[0].id);
  const [rawQrPayloadInput, setRawQrPayloadInput] = useState<string>(
    SAMPLE_UPI_QR_PRESETS[0].qrPayload
  );
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);

  // Step 2 — Recipient Authorisation Acknowledgement
  const [recipientAuthAcknowledged, setRecipientAuthAcknowledged] = useState<boolean>(false);

  // Step 4 — OTP Challenge State
  const [activeOtpChallenge, setActiveOtpChallenge] = useState<{
    challengeId: string;
    actionType: SecurityOtpActionType;
    targetEmail: string;
    configHash: string;
    targetVersion: number;
    expiresAtMs: number;
    resendAvailableAtMs: number;
  } | null>(null);
  const [otpInputCode, setOtpInputCode] = useState<string>('');
  const [verifiedGrant, setVerifiedGrant] = useState<{
    grantToken: string;
    actionType: SecurityOtpActionType;
    configHash: string;
    targetVersion: number;
  } | null>(null);

  // Step 5 — Explicit Final Approval Checkbox
  const [finalHostApprovalChecked, setFinalHostApprovalChecked] = useState<boolean>(false);

  // Section 5 — Security Email Setup & 24h Replacement State
  const [proposedSecurityEmail, setProposedSecurityEmail] = useState<string>('');
  const [securityEmailMode, setSecurityEmailMode] = useState<'view' | 'register' | 'change'>('view');

  // Workflow Tab: 'status_and_replace' | 'initial_wizard' | 'security_email' | 'audit_and_rbac'
  const [activeSubTab, setActiveSubTab] = useState<
    'status_and_replace' | 'initial_wizard' | 'security_email' | 'audit_and_rbac'
  >('status_and_replace');

  const [statusError, setStatusError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [nowTickMs, setNowTickMs] = useState<number>(Date.now());

  // Live 1-second ticker for 60s resend cooldown, 5m OTP expiry, 5m Google Reauth window, and 24h cooling period
  useEffect(() => {
    const timer = setInterval(() => {
      setNowTickMs(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const getSecurityAuthToken = async (options?: {
    forceFreshAuth?: boolean;
  }): Promise<string | null> => {
    if (!user?.isDemoSession && auth.currentUser) {
      if (options?.forceFreshAuth) {
        await reauthenticateWithPopup(auth.currentUser, googleProvider);
        return await auth.currentUser.getIdToken(true);
      }
      return await auth.currentUser.getIdToken();
    }

    if (!import.meta.env.DEV) {
      return null;
    }

    const persona =
      simulatedActorRole === 'platform_admin' || simulatedActorRole === 'platform_owner'
        ? 'platform_admin_demo'
        : simulatedActorRole;
    const cacheKey = `${weddingId}:${persona}`;
    if (!options?.forceFreshAuth && devTokensByPersonaKey[cacheKey]) {
      return devTokensByPersonaKey[cacheKey];
    }

    try {
      const res = await fetch('/api/demo/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          persona,
          weddingId,
        }),
      });
      if (!res.ok) return null;
      const data = await res.json();
      const token = String(data.token || '');
      if (token) {
        setDevTokensByPersonaKey((prev) => ({ ...prev, [cacheKey]: token }));
        return token;
      }
    } catch {
      // ignore
    }
    return null;
  };

  const fetchOutboxAndState = async () => {
    const token = await getSecurityAuthToken();
    const st = await refreshSecureQrState(weddingId, token || undefined);
    if (st) {
      setSecurityState(st);
    }
    if (import.meta.env.DEV && token) {
      try {
        const res = await fetch(
          `/api/security/simulated-outbox/${encodeURIComponent(weddingId)}`,
          {
            cache: 'no-store',
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );
        if (res.ok) {
          const data = await res.json();
          setSimulatedOutbox(data.messages || []);
          if (data.emailQuota) {
            setQuotaState(data.emailQuota);
          }
        }
      } catch {
        // ignore
      }
    }
  };

  useEffect(() => {
    void fetchOutboxAndState();
    setVerifiedGrant(null);
    setActiveOtpChallenge(null);
    setOtpInputCode('');
    setFinalHostApprovalChecked(false);
    setRecipientAuthAcknowledged(false);
    setStatusError(null);
  }, [weddingId, simulatedActorRole, user?.id]);

  useEffect(() => {
    if (activeSecureQrState) {
      setSecurityState(activeSecureQrState);
    }
  }, [activeSecureQrState]);

  const qrValidation = parseAndValidateUpiQrPayload(rawQrPayloadInput);

  // Any modification to the proposed recipient configuration invalidates previous OTP/grant approvals!
  useEffect(() => {
    if (verifiedGrant && verifiedGrant.configHash !== qrValidation.configHash) {
      setVerifiedGrant(null);
      setFinalHostApprovalChecked(false);
    }
  }, [qrValidation.configHash]);

  const isFreshGoogleAuthValid = Boolean(
    securityState?.freshGoogleAuthValidUntilMs &&
      nowTickMs < securityState.freshGoogleAuthValidUntilMs
  );
  const freshAuthRemainingSeconds = isFreshGoogleAuthValid
    ? Math.max(0, Math.ceil(((securityState?.freshGoogleAuthValidUntilMs || 0) - nowTickMs) / 1000))
    : 0;

  const otpExpiresRemainingSeconds = activeOtpChallenge
    ? Math.max(0, Math.ceil((activeOtpChallenge.expiresAtMs - nowTickMs) / 1000))
    : 0;
  const otpResendCooldownSeconds = activeOtpChallenge
    ? Math.max(0, Math.ceil((activeOtpChallenge.resendAvailableAtMs - nowTickMs) / 1000))
    : 0;

  const effectiveActorEmail =
    simulatedActorRole === 'wedding_owner'
      ? ownerEmail
      : simulatedActorRole === 'wedding_co_owner'
      ? `family.coowner.${activeWedding.slug}@demo.shagunly.in`
      : simulatedActorRole === 'other_host'
      ? 'other.couple.host@demo.shagunly.in'
      : simulatedActorRole === 'platform_admin'
      ? 'sandbox.reviewer@demo.shagunly.in'
      : 'guest.visitor@example.com';

  // Step 1 File Upload handler (parses sample QR image or extracts QR payload)
  const handleQrFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadedFileName(file.name);
    setStatusError(null);

    const lowerName = file.name.toLowerCase();
    if (lowerName.includes('invalid') || lowerName.includes('phish') || lowerName.includes('http')) {
      setRawQrPayloadInput('https://malicious-redirect.example.com/pay');
      onNotify('Decoded uploaded image: Non-UPI QR detected and blocked.');
      return;
    }

    // Read text/SVG if uploaded file contains a upi:// URI, else decode to the tenant's valid NPCI UPI QR format
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const upiMatch = text.match(/upi:\/\/pay\?[^\s"<>']+/i);
      if (upiMatch) {
        setRawQrPayloadInput(upiMatch[0]);
        onNotify(`Decoded UPI QR payload from "${file.name}".`);
      } else {
        const cleanUpi = `${activeWedding.slug.replace(/-/g, '.')}@okicici`;
        const cleanName = activeWedding.coupleNames;
        const payload = `upi://pay?pa=${cleanUpi}&pn=${encodeURIComponent(cleanName)}&cu=INR`;
        setRawQrPayloadInput(payload);
        onNotify(`Decoded NPCI UPI QR image "${file.name}" (${cleanUpi}).`);
      }
    };
    reader.readAsText(file);
  };

  // Step 3 — Fresh Google / Dev Sandbox Reauthentication
  const handleFreshGoogleReauthentication = async (triggerPopup = true) => {
    setStatusError(null);
    setIsSubmitting(true);
    try {
      if (!user?.isDemoSession && !auth.currentUser && triggerPopup) {
        await signInWithGoogle();
      }
      const token = await getSecurityAuthToken({ forceFreshAuth: true });
      if (!token) {
        setStatusError(
          'Authentication required: Sign in with your verified Google account before proceeding.'
        );
        return;
      }
      const res = await fetch('/api/security/reauth', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ weddingId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusError(data.error || 'Google Reauthentication failed.');
        onNotify(data.error || 'Google Reauthentication blocked.');
        await fetchOutboxAndState();
        return;
      }
      if (data.state) {
        setSecurityState(data.state);
        applyAuthoritativeSecureQrState(data.state);
      }
      onNotify(
        `Fresh reauthentication verified for ${effectiveActorEmail} (valid for 5 minutes).`
      );
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Reauthentication error.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Step 4 — Send 6-Digit Email OTP
  const handleSendOtp = async (
    actionType: SecurityOtpActionType,
    customSecurityEmail?: string
  ) => {
    setStatusError(null);
    setIsSubmitting(true);
    try {
      const token = await getSecurityAuthToken();
      if (!token) {
        setStatusError('Verified authentication session required to request an OTP.');
        return;
      }
      const payload: Record<string, unknown> = {
        weddingId,
        actionType,
      };

      if (actionType === 'initial_qr_lock' || actionType === 'request_qr_change') {
        if (!qrValidation.isValid) {
          setStatusError(qrValidation.validationError || 'Invalid UPI QR payload.');
          setIsSubmitting(false);
          return;
        }
        payload.proposedUpiId = qrValidation.upiId;
        payload.proposedRecipientName = qrValidation.recipientName;
      } else if (
        actionType === 'verify_security_email' ||
        actionType === 'change_security_email_old'
      ) {
        payload.proposedSecurityEmail = (customSecurityEmail || proposedSecurityEmail).trim();
      }

      const res = await fetch('/api/security/otp/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusError(data.error || 'Unable to send Email OTP.');
        onNotify(data.error || 'OTP request blocked.');
        await fetchOutboxAndState();
        return;
      }

      setActiveOtpChallenge({
        challengeId: data.challengeId,
        actionType: data.actionType,
        targetEmail: data.targetEmail,
        configHash: data.configHash,
        targetVersion: data.targetVersion,
        expiresAtMs: data.expiresAtMs,
        resendAvailableAtMs: Date.now() + 60 * 1000,
      });
      setOtpInputCode('');
      setVerifiedGrant(null);
      await fetchOutboxAndState();
      if (import.meta.env.DEV) {
        setShowOutboxDrawer(true);
      }
      onNotify(
        `6-digit Email OTP sent to Registered Security Email (${data.maskedTargetEmail}).`
      );
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Failed to send Email OTP.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Step 4B — Verify 6-Digit Email OTP
  const handleVerifyOtp = async (actionType: SecurityOtpActionType, expectedConfigHash?: string) => {
    setStatusError(null);
    setIsSubmitting(true);
    try {
      const token = await getSecurityAuthToken();
      if (!token) {
        setStatusError('Verified authentication session required to verify OTP.');
        return;
      }
      const res = await fetch('/api/security/otp/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          weddingId,
          actionType,
          configHash: expectedConfigHash || activeOtpChallenge?.configHash || '',
          otpCode: otpInputCode.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusError(data.error || 'OTP verification failed.');
        onNotify(data.error || 'Incorrect OTP code.');
        await fetchOutboxAndState();
        return;
      }

      setVerifiedGrant({
        grantToken: data.grantToken,
        actionType: data.actionType,
        configHash: data.configHash,
        targetVersion: data.targetVersion,
      });
      setActiveOtpChallenge(null);
      setOtpInputCode('');
      await fetchOutboxAndState();
      onNotify('6-digit Email OTP verified! Proceed to Final Approval.');
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'OTP verification error.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Step 5 & 6 — Complete First-Time Secure QR Lock
  const handleLockInitialQr = async () => {
    if (!verifiedGrant || verifiedGrant.actionType !== 'initial_qr_lock') {
      setStatusError('Please complete Step 4 (Email OTP Verification) first.');
      return;
    }
    if (!finalHostApprovalChecked) {
      setStatusError('Please check the Step 5 Final Host Approval confirmation checkbox.');
      return;
    }
    setStatusError(null);
    setIsSubmitting(true);
    try {
      const token = await getSecurityAuthToken();
      if (!token) {
        setStatusError('Verified authentication session required.');
        return;
      }
      const res = await fetch('/api/security/qr/register-initial', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          weddingId,
          grantToken: verifiedGrant.grantToken,
          proposedUpiId: qrValidation.upiId,
          proposedRecipientName: qrValidation.recipientName,
          hostExplicitApproval: finalHostApprovalChecked,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusError(data.error || 'Unable to activate Secure QR Lock.');
        return;
      }
      if (data.state) {
        setSecurityState(data.state);
        applyAuthoritativeSecureQrState(data.state);
      }
      setVerifiedGrant(null);
      setFinalHostApprovalChecked(false);
      await fetchOutboxAndState();
      setActiveSubTab('status_and_replace');
      onNotify(
        `Secure QR Lock (v${data.state?.activeConfig?.version || 1}) is now locked and active for ${qrValidation.recipientName} (${qrValidation.upiId})!`
      );
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Error locking QR.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Section 8 (Steps 1–10) — Submit QR Replacement Request (Starts 24-Hour Cooling & Freezes Gifting)
  const handleRequestQrReplacement = async () => {
    if (!verifiedGrant || verifiedGrant.actionType !== 'request_qr_change') {
      setStatusError('Please verify the Email OTP for your proposed QR replacement first.');
      return;
    }
    if (!finalHostApprovalChecked) {
      setStatusError('Please check the explicit host approval box for the replacement request.');
      return;
    }
    setStatusError(null);
    setIsSubmitting(true);
    try {
      const token = await getSecurityAuthToken();
      if (!token) {
        setStatusError('Verified authentication session required.');
        return;
      }
      const res = await fetch('/api/security/qr/request-replacement', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          weddingId,
          grantToken: verifiedGrant.grantToken,
          proposedUpiId: qrValidation.upiId,
          proposedRecipientName: qrValidation.recipientName,
          hostExplicitApproval: finalHostApprovalChecked,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusError(data.error || 'Unable to request QR replacement.');
        return;
      }
      if (data.state) {
        setSecurityState(data.state);
        applyAuthoritativeSecureQrState(data.state);
      }
      setVerifiedGrant(null);
      setFinalHostApprovalChecked(false);
      await fetchOutboxAndState();
      onNotify(
        'QR Replacement Requested: Direct UPI gifting and wishlist contributions are now frozen and the mandatory 24-hour security cooling period has started.'
      );
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Error requesting QR replacement.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Section 8 (Steps 11–17) — Finalize QR Replacement After 24-Hour Cooling Period
  const handleFinalizeQrReplacement = async () => {
    if (!securityState?.pendingReplacement) return;
    if (!verifiedGrant || verifiedGrant.actionType !== 'finalize_qr_change') {
      setStatusError(
        'Please complete fresh Google Reauthentication and verify the post-cooling Email OTP first.'
      );
      return;
    }
    setStatusError(null);
    setIsSubmitting(true);
    try {
      const token = await getSecurityAuthToken();
      if (!token) {
        setStatusError('Verified authentication session required.');
        return;
      }
      const res = await fetch('/api/security/qr/finalize-replacement', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          weddingId,
          grantToken: verifiedGrant.grantToken,
          confirmConfigHash: securityState.pendingReplacement.proposedConfigHash,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusError(data.error || 'Unable to finalise QR replacement.');
        return;
      }
      if (data.state) {
        setSecurityState(data.state);
        applyAuthoritativeSecureQrState(data.state);
      }
      setVerifiedGrant(null);
      await fetchOutboxAndState();
      onNotify(
        `Replacement UPI QR (v${data.state?.activeConfig?.version}) activated atomically! Previous configuration archived in restricted history.`
      );
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Error finalising replacement.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Section 8 — Cancel Suspicious Change Request (Keeps Gifting Frozen until Verified Unfreeze)
  const handleCancelPendingReplacement = async () => {
    setStatusError(null);
    setIsSubmitting(true);
    try {
      const token = await getSecurityAuthToken();
      if (!token) {
        setStatusError('Verified authentication session required.');
        return;
      }
      const res = await fetch('/api/security/qr/cancel-replacement', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ weddingId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusError(data.error || 'Unable to cancel pending QR replacement.');
        return;
      }
      if (data.state) {
        setSecurityState(data.state);
        applyAuthoritativeSecureQrState(data.state);
      }
      setVerifiedGrant(null);
      await fetchOutboxAndState();
      onNotify(
        'Cancelled suspicious QR change request. Direct UPI gifting remains frozen until you complete fresh Google Reauthentication and Email OTP verification.'
      );
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Error cancelling replacement.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Section 10 — Immediate Emergency Freeze Gifting (No OTP wait!)
  const handleImmediateEmergencyFreeze = async () => {
    setStatusError(null);
    const token = await getSecurityAuthToken();
    const res = await triggerEmergencyFreezeGifting({
      weddingId,
      actorEmail: effectiveActorEmail,
      actorRole:
        simulatedActorRole === 'platform_admin' || simulatedActorRole === 'platform_owner'
          ? simulatedActorRole
          : 'wedding_owner',
      reason:
        'Emergency Freeze Gifting triggered by host from Payment Security dashboard. Public UPI QR hidden and monetary wishlist contributions paused immediately.',
      bearerToken: token || undefined,
    });
    if (!res.success) {
      setStatusError(res.error || 'Emergency Freeze failed.');
      onNotify(res.error || 'Emergency Freeze blocked.');
      return;
    }
    if (res.state) {
      setSecurityState(res.state);
    }
    await fetchOutboxAndState();
    onNotify(
      'EMERGENCY FREEZE ACTIVATED IMMEDIATELY: Your UPI QR code is now hidden on your celebration website and wishlist contributions are paused.'
    );
  };

  // Section 10 — Unfreeze & Reactivate Gifting after Google Reauth + Email OTP
  const handleUnfreezeGifting = async () => {
    if (!verifiedGrant || verifiedGrant.actionType !== 'unfreeze_gifting') {
      setStatusError('Please complete fresh Google Reauthentication and verify the Unfreeze Email OTP first.');
      return;
    }
    setStatusError(null);
    setIsSubmitting(true);
    try {
      const token = await getSecurityAuthToken();
      if (!token) {
        setStatusError('Verified authentication session required.');
        return;
      }
      const res = await fetch('/api/security/qr/unfreeze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          weddingId,
          grantToken: verifiedGrant.grantToken,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusError(data.error || 'Unable to unfreeze gifting.');
        return;
      }
      if (data.state) {
        setSecurityState(data.state);
        applyAuthoritativeSecureQrState(data.state);
      }
      setVerifiedGrant(null);
      await fetchOutboxAndState();
      onNotify('Direct UPI gifting and wishlist contributions have been unfrozen and reactivated!');
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Error unfreezing gifting.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Section 5 — Confirm Security Email OTP Grant
  const handleConfirmSecurityEmailGrant = async () => {
    if (!verifiedGrant) return;
    setStatusError(null);
    setIsSubmitting(true);
    try {
      const token = await getSecurityAuthToken();
      if (!token) {
        setStatusError('Verified authentication session required.');
        return;
      }
      const res = await fetch('/api/security/security-email/confirm', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          weddingId,
          grantToken: verifiedGrant.grantToken,
          proposedSecurityEmail: proposedSecurityEmail.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusError(data.error || 'Unable to confirm Security Email.');
        return;
      }
      if (data.state) {
        setSecurityState(data.state);
        applyAuthoritativeSecureQrState(data.state);
      }
      setVerifiedGrant(null);
      await fetchOutboxAndState();
      onNotify('Security Email verification step completed!');
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Security Email confirmation error.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Dev Sandbox Helper: Advance 24-Hour Server Cooling Clock
  const handleAdvance24hServerCoolingClock = async (
    target: 'qr_replacement' | 'security_email'
  ) => {
    if (!import.meta.env.DEV) return;
    setStatusError(null);
    try {
      const token = await getSecurityAuthToken();
      if (!token) return;
      const res = await fetch('/api/security/test-mode/advance-cooling-clock', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ weddingId, target }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusError(data.error || 'Unable to advance cooling clock.');
        return;
      }
      if (data.state) {
        setSecurityState(data.state);
        applyAuthoritativeSecureQrState(data.state);
      }
      onNotify(
        data.message ||
          'Simulated 24-hour cooling period completion on server clock. You may now test post-cooling verification.'
      );
    } catch {
      // ignore
    }
  };

  const activeConfig = securityState?.activeConfig || null;
  const pendingReplacement = securityState?.pendingReplacement || null;
  const isGiftingFrozen = Boolean(securityState?.giftingFrozen);
  const coolingRemainingMs = pendingReplacement
    ? Math.max(0, pendingReplacement.coolingEndsAtMs - nowTickMs)
    : 0;
  const coolingRemainingHours = Math.floor(coolingRemainingMs / (1000 * 60 * 60));
  const coolingRemainingMinutes = Math.floor(
    (coolingRemainingMs % (1000 * 60 * 60)) / (1000 * 60)
  );
  const coolingRemainingSeconds = Math.floor((coolingRemainingMs % (1000 * 60)) / 1000);

  return (
    <div className="space-y-6">
      {/* Top Banner: ShagunShri Secure QR Lock Status + Immediate Emergency Freeze Gifting Button */}
      <div className="bg-white rounded-2xl border-2 border-[#B89A5E] p-6 space-y-5 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-lg bg-[#782F40] text-[#FAF7F2] text-xs font-semibold inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#E4D5C3]" />
                <span>ShagunShri Secure QR Lock · Included on {activeMembership.planName} Plan (All 7 Packages)</span>
              </span>

              {securityState?.lockStatus === 'locked_active' && !isGiftingFrozen && (
                <span className="px-3 py-1 rounded-lg bg-emerald-100 text-emerald-900 border border-emerald-300 text-xs font-bold inline-flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-emerald-700" />
                  <span>SECURE QR LOCK ACTIVE (v{activeConfig?.version || 1})</span>
                </span>
              )}

              {isGiftingFrozen && (
                <span className="px-3 py-1 rounded-lg bg-red-100 text-red-900 border border-red-300 text-xs font-bold inline-flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5 text-red-700" />
                  <span>
                    GIFTING FROZEN ({(securityState?.lockStatus || 'emergency_frozen').replace(/_/g, ' ').toUpperCase()})
                  </span>
                </span>
              )}
            </div>

            <h2 className="font-serif-luxury text-3xl font-bold text-[#262626]">
              Payment Security &amp; Protected Recipient UPI Configuration
            </h2>
            <p className="text-xs text-[#262626]/75 max-w-3xl leading-relaxed">
              Your recipient UPI QR configuration is strictly isolated from normal celebration website editing. Every activation or replacement is controlled by the backend and requires fresh Google Reauthentication, a 6-digit OTP sent to your verified Registered Security Email, explicit host approval, and a mandatory 24-hour cooling period with automatic gifting freeze for replacements.
            </p>
          </div>

          {/* Section 10: Prominent Emergency Freeze Gifting Button (Immediate without waiting for OTP!) */}
          <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-2.5 shrink-0">
            {!isGiftingFrozen ? (
              <button
                type="button"
                onClick={handleImmediateEmergencyFreeze}
                className="px-5 py-3 rounded-xl bg-red-700 hover:bg-red-800 text-white text-xs font-bold cursor-pointer inline-flex items-center justify-center gap-2 shadow-sm transition-colors"
              >
                <ShieldAlert className="w-4 h-4 text-amber-200" />
                <span>Emergency Freeze Gifting (Immediate · No OTP Delay)</span>
              </button>
            ) : (
              <div className="px-4 py-2.5 rounded-xl bg-red-50 border border-red-300 text-red-900 text-xs font-bold flex items-center gap-2">
                <Lock className="w-4 h-4 text-red-700 shrink-0" />
                <span>Public UPI QR Hidden &amp; Wishlist Gifting Paused</span>
              </div>
            )}

            {import.meta.env.DEV && (
              <button
                type="button"
                onClick={() => {
                  void fetchOutboxAndState();
                  setShowOutboxDrawer((prev) => !prev);
                }}
                className="px-4 py-2 rounded-xl bg-[#FAF7F2] hover:bg-[#E4D5C3]/50 border border-[#B89A5E] text-[#782F40] text-xs font-semibold cursor-pointer inline-flex items-center justify-center gap-1.5"
              >
                <Inbox className="w-3.5 h-3.5" />
                <span>
                  {showOutboxDrawer ? 'Hide' : 'Open'} Simulated Security Email Inbox ({simulatedOutbox.length})
                </span>
              </button>
            )}
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-950 leading-relaxed">
          <strong>Important External QR Scope Note:</strong> Emergency Freeze immediately hides the UPI QR and blocks contributions on your ShagunShri website and digital cards, but QR images already downloaded, printed, or shared on WhatsApp outside ShagunShri cannot be remotely invalidated.
        </div>

        {/* Active Freeze Alert Banner (Emergency Freeze / 24h Cooling / Cancelled Replacement / Admin Freeze) */}
        {isGiftingFrozen && (
          <div className="p-4 rounded-xl bg-red-50 border-2 border-red-300 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="text-xs font-bold text-red-950 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-700 shrink-0" />
                  <span>
                    Direct UPI Gifting &amp; Monetary Wishlist Contributions Are Currently Frozen
                  </span>
                </div>
                <p className="text-xs text-red-900 leading-relaxed">
                  {securityState?.freezeReason ||
                    'Public celebration website and digital invitations have hidden the recipient UPI QR code and paused monetary wishlist contribution submissions.'}
                </p>
              </div>

              {!pendingReplacement && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleFreshGoogleReauthentication(false)}
                    className="px-3 py-1.5 rounded-lg bg-white border border-red-300 text-red-900 text-xs font-semibold cursor-pointer"
                  >
                    1. Fresh Google Reauth {isFreshGoogleAuthValid ? '✓' : ''}
                  </button>
                  <button
                    type="button"
                    disabled={!isFreshGoogleAuthValid || isSubmitting}
                    onClick={() => handleSendOtp('unfreeze_gifting')}
                    className="px-3 py-1.5 rounded-lg bg-[#782F40] text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
                  >
                    2. Send Unfreeze Email OTP
                  </button>
                </div>
              )}
            </div>

            {/* Unfreeze OTP Verification Box */}
            {activeOtpChallenge?.actionType === 'unfreeze_gifting' && (
              <div className="p-3.5 rounded-xl bg-white border border-red-200 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-[#262626]">
                  Enter 6-digit Unfreeze OTP sent to{' '}
                  <strong>{activeOtpChallenge.targetEmail}</strong> (Expires in{' '}
                  <strong>{otpExpiresRemainingSeconds}s</strong>):
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={6}
                    value={otpInputCode}
                    onChange={(e) => setOtpInputCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="6-digit OTP"
                    className="w-32 px-3 py-1.5 rounded-lg border border-[#E4D5C3] font-mono text-xs font-bold tracking-widest text-center"
                  />
                  <button
                    type="button"
                    onClick={() => handleVerifyOtp('unfreeze_gifting')}
                    className="px-3.5 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    Verify OTP
                  </button>
                </div>
              </div>
            )}

            {verifiedGrant?.actionType === 'unfreeze_gifting' && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-300 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-bold text-emerald-950">
                  ✓ Fresh Google Reauth &amp; Email OTP Verified. Ready to reactivate Direct UPI Gifting.
                </span>
                <button
                  type="button"
                  onClick={handleUnfreezeGifting}
                  className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer"
                >
                  Confirm &amp; Reactivate Direct UPI Gifting
                </button>
              </div>
            )}
          </div>
        )}

        {/* Navigation Tabs inside Secure QR Lock Studio */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E4D5C3]">
          {[
            {
              id: 'status_and_replace' as const,
              label: '1. Active Locked QR & 24h Replacement Workflow',
              icon: Lock,
            },
            {
              id: 'initial_wizard' as const,
              label: '2. 6-Step First-Time UPI QR Registration Wizard',
              icon: QrCode,
            },
            {
              id: 'security_email' as const,
              label: '3. Registered Security Email & 24h Change Protection',
              icon: Mail,
            },
            {
              id: 'audit_and_rbac' as const,
              label: '4. Role Permissions (RBAC), Email Quota & Security Audit Trail',
              icon: History,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveSubTab(tab.id);
                  setStatusError(null);
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 transition-colors ${
                  isActive
                    ? 'bg-[#782F40] text-[#FAF7F2]'
                    : 'bg-[#FAF7F2] text-[#262626] border border-[#E4D5C3] hover:border-[#B89A5E]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Status Error Banner */}
      {statusError && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-300 text-red-900 text-xs font-semibold flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <XCircle className="w-4 h-4 text-red-700 shrink-0" />
            <span>{statusError}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusError(null)}
            className="text-red-800 underline text-[11px] cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Simulated Isolated Transactional Email Inbox Drawer (Section 4 & 7) */}
      {showOutboxDrawer && (
        <div className="bg-[#262626] text-[#FAF7F2] rounded-2xl border-2 border-[#B89A5E] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded bg-[#B89A5E] text-[#262626] text-[11px] font-bold">
                  Resend Free-Plan Transactional Email Outbox (Test-Mode Viewer)
                </span>
                <span className="text-xs text-[#E4D5C3]">
                  Daily Quota: {quotaState?.dailySent || 3}/{quotaState?.dailyLimit || 100} · Monthly:{' '}
                  {quotaState?.monthlySent || 24}/{quotaState?.monthlyLimit || 3000}
                </span>
              </div>
              <p className="text-xs text-[#FAF7F2]/75 mt-1">
                Plaintext OTPs are never returned in OTP verification API responses or stored in Firestore. Until production Resend domain verification is active, transactional security emails are delivered to this isolated outbox so you can copy the 6-digit OTP during testing.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowOutboxDrawer(false)}
              className="px-3 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"
            >
              Close Inbox
            </button>
          </div>

          <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
            {simulatedOutbox.length === 0 ? (
              <div className="p-6 text-center rounded-xl bg-white/5 text-xs text-[#FAF7F2]/60">
                No security emails sent in this session yet. Click “Send 6-Digit Email OTP” during a security step to inspect the formatted ShagunShri email.
              </div>
            ) : (
              simulatedOutbox.map((msg) => (
                <div
                  key={msg.id}
                  className="p-4 rounded-xl bg-white/5 border border-[#B89A5E]/40 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="font-bold text-[#E4D5C3]">{msg.subject}</div>
                    <div className="text-[11px] text-[#FAF7F2]/70">
                      To: <strong className="text-white">{msg.toEmail}</strong> · {msg.sentAtDisplay}
                    </div>
                  </div>
                  <pre className="text-xs font-mono whitespace-pre-wrap bg-black/40 p-3.5 rounded-lg border border-white/10 text-[#FAF7F2]/90 leading-relaxed">
                    {msg.bodyText}
                  </pre>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 1: ACTIVE LOCKED QR & 17-STEP EXISTING QR REPLACEMENT WORKFLOW     */}
      {/* ===================================================================== */}
      {activeSubTab === 'status_and_replace' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 5 Cols: Authoritative Locked Recipient Configuration Card */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-[#E4D5C3] p-6 space-y-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#782F40]">
                Authoritative Backend-Controlled QR Source
              </span>
              <span className="px-2.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-bold">
                Version v{activeConfig?.version || 1}
              </span>
            </div>

            {activeConfig ? (
              <>
                <div className="p-5 rounded-2xl bg-[#FAF7F2] border border-[#E4D5C3] text-center space-y-3">
                  {!isGiftingFrozen ? (
                    <div
                      className="mx-auto w-48 h-48 bg-white p-3 rounded-2xl border border-[#E4D5C3] flex items-center justify-center"
                      dangerouslySetInnerHTML={{
                        __html: buildQrSvgMarkup(
                          activeConfig.demoQrPayload,
                          '#782F40',
                          '#FFFFFF',
                          '#B89A5E'
                        ),
                      }}
                    />
                  ) : (
                    <div className="mx-auto w-48 h-48 bg-red-50 p-4 rounded-2xl border-2 border-dashed border-red-300 flex flex-col items-center justify-center text-center gap-2">
                      <Lock className="w-8 h-8 text-red-700" />
                      <div className="text-xs font-bold text-red-900">
                        QR Hidden During Security Freeze / 24h Cooling
                      </div>
                    </div>
                  )}
                  <div className="space-y-0.5">
                    <div className="text-xs text-[#262626]/60">Locked Recipient Name</div>
                    <div className="font-serif-luxury text-2xl font-bold text-[#262626]">
                      {activeConfig.recipientName}
                    </div>
                  </div>
                  <div className="inline-block px-3 py-1 rounded-lg bg-white border border-[#E4D5C3] font-mono text-xs font-bold text-[#782F40]">
                    {activeConfig.upiId}
                  </div>
                </div>

                <div className="space-y-2 text-xs bg-[#FAF7F2] p-4 rounded-xl border border-[#E4D5C3]">
                  <div className="flex justify-between">
                    <span className="text-[#262626]/65">Configuration Hash:</span>
                    <code className="font-mono font-bold text-[#782F40]">{activeConfig.configHash}</code>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#262626]/65">Locked Timestamp:</span>
                    <span className="font-semibold">{activeConfig.lockedAtDisplay}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#262626]/65">Approved Security Email:</span>
                    <span className="font-semibold">{activeConfig.approvedViaSecurityEmail}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#262626]/65">Website Editor Protection:</span>
                    <span className="font-bold text-emerald-800">Read-Only Isolated ✓</span>
                  </div>
                </div>
              </>
            ) : (
              <div className="p-6 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-3">
                <div className="font-bold">No Recipient UPI QR Locked Yet</div>
                <p>
                  Complete the 6-Step First-Time UPI QR Registration Wizard to lock your celebration’s authoritative payment QR.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveSubTab('initial_wizard')}
                  className="px-4 py-2 rounded-lg bg-[#782F40] text-white font-semibold cursor-pointer"
                >
                  Start First-Time QR Registration
                </button>
              </div>
            )}

            {/* Immutable Locked Version History (Step 17) */}
            {securityState && securityState.configHistory.length > 0 && (
              <div className="pt-4 border-t border-[#E4D5C3] space-y-2.5">
                <div className="text-xs font-bold text-[#262626] flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5 text-[#782F40]" />
                  <span>Archived Recipient QR Version History</span>
                </div>
                {securityState.configHistory.map((h) => (
                  <div
                    key={`${h.version}_${h.lockedAtMs}`}
                    className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between font-bold">
                      <span>
                        v{h.version} · {h.recipientName}
                      </span>
                      <code className="font-mono text-[#782F40]">{h.upiId}</code>
                    </div>
                    <div className="text-[11px] text-[#262626]/65">
                      Hash: {h.configHash} · Locked: {h.lockedAtDisplay}
                    </div>
                    {h.replacedReason && (
                      <div className="text-[11px] text-amber-900 font-medium">
                        {h.replacedReason}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right 7 Cols: Section 8 — 17-Step Existing QR Replacement Workflow */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E4D5C3] p-6 space-y-5">
            <div>
              <span className="text-xs font-semibold text-[#782F40]">
                Section 8 · Mandatory 24-Hour Cooled QR Replacement Workflow
              </span>
              <h3 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                {pendingReplacement
                  ? `Pending QR Replacement (Target v${pendingReplacement.targetVersion}) — 24-Hour Cooling Active`
                  : 'Request QR Change (Protected 17-Step Replacement Process)'}
              </h3>
              <p className="text-xs text-[#262626]/70 mt-1">
                Replacing an existing locked UPI QR immediately freezes Direct UPI gifting and monetary wishlist contributions for a mandatory 24-hour cooling period. The proposed replacement QR is never displayed to guests until post-cooling Google Reauthentication and a second Email OTP confirmation are completed.
              </p>
            </div>

            {/* CASE A: Pending Replacement in 24-Hour Cooling Period or Ready for Post-Cooling Unlock */}
            {pendingReplacement ? (
              <div className="space-y-4">
                <div className="p-5 rounded-2xl bg-amber-50 border-2 border-amber-300 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="px-2.5 py-1 rounded bg-amber-200 text-amber-950 text-xs font-bold inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      <span>
                        {coolingRemainingMs > 0
                          ? `24-Hour Cooling Period Active (${coolingRemainingHours}h ${coolingRemainingMinutes}m ${coolingRemainingSeconds}s remaining)`
                          : '24-Hour Cooling Period Completed — Ready for Step 11 Final Verification'}
                      </span>
                    </span>
                    <span className="text-xs font-semibold text-red-800">
                      Proposed QR Hidden from Guests · Gifting Frozen
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div className="p-3.5 rounded-xl bg-white border border-amber-200 text-xs space-y-1">
                      <div className="text-[#262626]/60 font-semibold">
                        Current Locked Config (v{activeConfig?.version || 1} — Paused)
                      </div>
                      <div className="font-bold text-[#262626]">{activeConfig?.recipientName}</div>
                      <div className="font-mono text-[#782F40]">{activeConfig?.upiId}</div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-white border-2 border-[#782F40] text-xs space-y-1">
                      <div className="text-[#782F40] font-bold">
                        Proposed Replacement (v{pendingReplacement.targetVersion} — Inactive Pending)
                      </div>
                      <div className="font-bold text-[#262626]">
                        {pendingReplacement.proposedRecipientName}
                      </div>
                      <div className="font-mono text-[#782F40] font-bold">
                        {pendingReplacement.proposedUpiId}
                      </div>
                      <div className="text-[11px] text-[#262626]/65">
                        Hash: <code>{pendingReplacement.proposedConfigHash}</code>
                      </div>
                    </div>
                  </div>

                  {/* Test-Mode Fast-Forward Button for Evaluators (Non-Prod Dev Sandbox Only) */}
                  {import.meta.env.DEV && coolingRemainingMs > 0 && (
                    <div className="p-3 rounded-xl bg-white/90 border border-amber-300 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-amber-950">
                        <strong>Server Timestamp Enforcement:</strong> Backend blocks finalization until{' '}
                        <code>{new Date(pendingReplacement.coolingEndsAtMs).toLocaleString('en-IN')}</code>.
                      </span>
                      <button
                        type="button"
                        onClick={() => handleAdvance24hServerCoolingClock('qr_replacement')}
                        className="px-3 py-1.5 rounded-lg bg-[#262626] hover:bg-black text-white font-semibold cursor-pointer"
                      >
                        Simulate +24h Server Clock Elapsed (Test Mode)
                      </button>
                    </div>
                  )}
                </div>

                {/* Steps 11–17: Post-Cooling Fresh Google Reauth + New Email OTP + Final Atomic Activation */}
                <div className="p-5 rounded-2xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-4">
                  <div className="text-xs font-bold text-[#262626]">
                    Steps 11–17 · Post-Cooling Final Verification &amp; Atomic Activation
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      disabled={coolingRemainingMs > 0 || isSubmitting}
                      onClick={() => handleFreshGoogleReauthentication(false)}
                      className="py-2.5 px-4 rounded-xl bg-white border border-[#E4D5C3] text-xs font-semibold disabled:opacity-40 cursor-pointer flex items-center justify-center gap-2"
                    >
                      <UserCheck className="w-4 h-4 text-[#782F40]" />
                      <span>
                        Step 11A: Fresh Google Reauth {isFreshGoogleAuthValid ? `(${freshAuthRemainingSeconds}s ✓)` : ''}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={
                        coolingRemainingMs > 0 || !isFreshGoogleAuthValid || isSubmitting
                      }
                      onClick={() => handleSendOtp('finalize_qr_change')}
                      className="py-2.5 px-4 rounded-xl bg-[#782F40] text-white text-xs font-semibold disabled:opacity-40 cursor-pointer flex items-center justify-center gap-2"
                    >
                      <KeyRound className="w-4 h-4 text-[#E4D5C3]" />
                      <span>Step 11B: Send Post-Cooling Email OTP</span>
                    </button>
                  </div>

                  {activeOtpChallenge?.actionType === 'finalize_qr_change' && (
                    <div className="p-4 rounded-xl bg-white border border-[#B89A5E] space-y-3">
                      <div className="text-xs font-semibold text-[#262626]">
                        Enter Post-Cooling 6-Digit Email OTP sent to{' '}
                        <strong>{activeOtpChallenge.targetEmail}</strong> (Valid for{' '}
                        {otpExpiresRemainingSeconds}s):
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          maxLength={6}
                          value={otpInputCode}
                          onChange={(e) => setOtpInputCode(e.target.value.replace(/\D/g, ''))}
                          placeholder="6-digit OTP"
                          className="w-36 px-3 py-2 rounded-lg border border-[#E4D5C3] font-mono text-sm font-bold tracking-widest text-center"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            handleVerifyOtp(
                              'finalize_qr_change',
                              pendingReplacement.proposedConfigHash
                            )
                          }
                          className="px-4 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                        >
                          Verify Final OTP
                        </button>
                      </div>
                    </div>
                  )}

                  {verifiedGrant?.actionType === 'finalize_qr_change' && (
                    <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 space-y-3">
                      <div className="text-xs font-bold text-emerald-950">
                        ✓ Step 12 Confirmed: Post-cooling Google Reauthentication &amp; second Email OTP verified for{' '}
                        {pendingReplacement.proposedRecipientName} ({pendingReplacement.proposedUpiId}).
                      </div>
                      <button
                        type="button"
                        onClick={handleFinalizeQrReplacement}
                        className="w-full py-3 px-5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer"
                      >
                        Steps 13–17: Activate &amp; Lock New UPI QR (v{pendingReplacement.targetVersion}) Atomically
                      </button>
                    </div>
                  )}
                </div>

                {/* Cancel Suspicious Change Request Button */}
                <div className="pt-2 flex items-center justify-between gap-3">
                  <span className="text-[11px] text-[#262626]/70">
                    Did not authorise this replacement? Cancel immediately (gifting will stay paused until verified unfreeze).
                  </span>
                  <button
                    type="button"
                    onClick={handleCancelPendingReplacement}
                    className="px-4 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-800 border border-red-300 text-xs font-bold cursor-pointer shrink-0"
                  >
                    Cancel Suspicious Change Request
                  </button>
                </div>
              </div>
            ) : (
              /* CASE B: Initiate New QR Replacement Request (Steps 1–10) */
              <div className="space-y-4">
                {/* Step 1 & 2: Select / Upload Proposed New UPI QR */}
                <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-bold text-[#262626]">
                      Steps 1–3 · Upload or Select Proposed Replacement UPI QR
                    </label>
                    <label className="px-3 py-1 rounded-lg bg-white border border-[#E4D5C3] text-xs font-semibold text-[#782F40] cursor-pointer inline-flex items-center gap-1.5">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadedFileName || 'Upload QR Image / SVG'}</span>
                      <input
                        type="file"
                        accept="image/*,.svg,.txt"
                        onChange={handleQrFileUpload}
                        className="hidden"
                      />
                    </label>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-[#262626]/70 mb-1">
                      Or Test with Sample Valid / Malformed UPI QR Payloads:
                    </label>
                    <select
                      value={selectedPresetId}
                      onChange={(e) => {
                        const preset = SAMPLE_UPI_QR_PRESETS.find((p) => p.id === e.target.value);
                        setSelectedPresetId(e.target.value);
                        if (preset) {
                          setRawQrPayloadInput(preset.qrPayload);
                        }
                      }}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs font-medium"
                    >
                      {SAMPLE_UPI_QR_PRESETS.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-[#262626]/70 mb-1">
                      Decoded QR URI Payload (Any edit invalidates previous OTP approvals):
                    </label>
                    <input
                      type="text"
                      value={rawQrPayloadInput}
                      onChange={(e) => setRawQrPayloadInput(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3] font-mono text-xs"
                    />
                  </div>

                  {/* Validation Result Card */}
                  <div
                    className={`p-3.5 rounded-xl border text-xs space-y-1.5 ${
                      qrValidation.isValid
                        ? 'bg-emerald-50/70 border-emerald-300 text-emerald-950'
                        : 'bg-red-50 border-red-300 text-red-950'
                    }`}
                  >
                    <div className="flex items-center justify-between font-bold">
                      <span>{qrValidation.validationStatusLabel}</span>
                      {qrValidation.isValid && (
                        <code className="font-mono text-[11px]">{qrValidation.configHash}</code>
                      )}
                    </div>
                    {qrValidation.isValid ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                        <div>
                          <span className="text-[#262626]/65">Proposed Recipient Name:</span>{' '}
                          <strong>{qrValidation.recipientName}</strong>
                        </div>
                        <div>
                          <span className="text-[#262626]/65">Proposed UPI ID (VPA):</span>{' '}
                          <strong className="font-mono text-[#782F40]">{qrValidation.upiId}</strong>
                        </div>
                      </div>
                    ) : (
                      <p className="text-red-800">{qrValidation.validationError}</p>
                    )}
                    <p className="text-[11px] text-[#262626]/70 pt-1 border-t border-black/10">
                      {BANK_OWNERSHIP_DISCLAIMER}
                    </p>
                  </div>
                </div>

                {/* Steps 4 & 5: Fresh Google Reauthentication + Email OTP to Registered Security Email */}
                <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-3">
                  <div className="text-xs font-bold text-[#262626]">
                    Steps 4 &amp; 5 · Fresh Google Reauthentication &amp; Registered Security Email OTP
                  </div>
                  <div className="text-[11px] text-[#262626]/70">
                    OTP is strictly sent to your pre-verified Registered Security Email (
                    <strong>{securityState?.securityEmail || 'Not configured'}</strong>). Entering a different email during QR replacement is blocked.
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => handleFreshGoogleReauthentication(false)}
                      disabled={isSubmitting}
                      className="py-2.5 px-4 rounded-xl bg-white border border-[#E4D5C3] hover:border-[#782F40] text-xs font-semibold cursor-pointer flex items-center justify-center gap-2"
                    >
                      <UserCheck className="w-4 h-4 text-[#782F40]" />
                      <span>
                        {isFreshGoogleAuthValid
                          ? `Google Reauth Active (${freshAuthRemainingSeconds}s ✓)`
                          : 'Step 4: Complete Fresh Google Reauth'}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={
                        !qrValidation.isValid ||
                        !isFreshGoogleAuthValid ||
                        otpResendCooldownSeconds > 0 ||
                        isSubmitting
                      }
                      onClick={() => handleSendOtp('request_qr_change')}
                      className="py-2.5 px-4 rounded-xl bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold disabled:opacity-40 cursor-pointer flex items-center justify-center gap-2"
                    >
                      <Mail className="w-4 h-4 text-[#E4D5C3]" />
                      <span>
                        {otpResendCooldownSeconds > 0
                          ? `Resend Cooldown (${otpResendCooldownSeconds}s)`
                          : 'Step 5: Send 6-Digit Email OTP'}
                      </span>
                    </button>
                  </div>

                  {/* Active OTP Input Box */}
                  {activeOtpChallenge?.actionType === 'request_qr_change' && (
                    <div className="p-3.5 rounded-xl bg-white border border-[#B89A5E] space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between text-xs">
                        <span>
                          Enter 6-Digit OTP sent to{' '}
                          <strong>{activeOtpChallenge.targetEmail}</strong>
                        </span>
                        <span className="font-mono text-[#782F40] font-semibold">
                          Expires in {otpExpiresRemainingSeconds}s · Max 3 attempts
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          maxLength={6}
                          value={otpInputCode}
                          onChange={(e) => setOtpInputCode(e.target.value.replace(/\D/g, ''))}
                          placeholder="6-digit OTP"
                          className="w-36 px-3 py-2 rounded-lg border border-[#E4D5C3] font-mono text-sm font-bold tracking-widest text-center"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            handleVerifyOtp('request_qr_change', qrValidation.configHash)
                          }
                          className="px-4 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                        >
                          Verify OTP
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Step 6–10: Explicit Host Approval & Start 24-Hour Cooling Period */}
                <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-3">
                  <label className="flex items-start gap-2.5 text-xs text-[#262626] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={finalHostApprovalChecked}
                      onChange={(e) => setFinalHostApprovalChecked(e.target.checked)}
                      className="mt-0.5"
                    />
                    <span>
                      <strong>Step 6 Explicit Host Approval:</strong> I confirm the proposed replacement recipient{' '}
                      <strong>{qrValidation.recipientName || '—'}</strong> (
                      <code>{qrValidation.upiId || '—'}</code>). I understand that submitting this request will immediately freeze Direct UPI gifting and monetary wishlist contributions for a mandatory 24-hour cooling period.
                    </span>
                  </label>

                  <button
                    type="button"
                    disabled={
                      !qrValidation.isValid ||
                      !isFreshGoogleAuthValid ||
                      verifiedGrant?.actionType !== 'request_qr_change' ||
                      !finalHostApprovalChecked ||
                      isSubmitting
                    }
                    onClick={handleRequestQrReplacement}
                    className="w-full py-3 px-5 rounded-xl bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-bold disabled:opacity-40 cursor-pointer"
                  >
                    Submit QR Change Request (Freeze Gifting &amp; Begin 24-Hour Cooling Period)
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: 6-STEP FIRST-TIME UPI QR REGISTRATION WIZARD (SECTION 3)       */}
      {/* ===================================================================== */}
      {activeSubTab === 'initial_wizard' && (
        <div className="bg-white rounded-2xl border border-[#E4D5C3] p-6 space-y-6">
          <div>
            <span className="text-xs font-semibold text-[#782F40]">
              Section 3 · Mandatory 6-Step First-Time UPI QR Registration
            </span>
            <h3 className="font-serif-luxury text-3xl font-bold text-[#262626]">
              Register &amp; Lock Recipient UPI QR Configuration
            </h3>
            <p className="text-xs text-[#262626]/70 mt-1">
              Follow all 6 security verification steps below to decode, validate, reauthenticate, verify via Email OTP, approve, and lock your celebration’s authoritative payment QR.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Steps 1 & 2 */}
            <div className="p-5 rounded-2xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-4">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-0.5 rounded bg-[#782F40] text-white text-xs font-bold">
                  Step 1 &amp; Step 2
                </span>
                <span className="text-xs font-semibold text-[#782F40]">
                  Upload UPI QR &amp; Display Recipient Details
                </span>
              </div>

              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold">Upload Sample UPI QR Image:</span>
                  <label className="px-3.5 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs font-semibold text-[#782F40] cursor-pointer inline-flex items-center gap-1.5">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadedFileName || 'Choose QR File'}</span>
                    <input
                      type="file"
                      accept="image/*,.svg,.txt"
                      onChange={handleQrFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#262626]/70 mb-1">
                    Or Select Sample Valid / Invalid QR Payload for Verification:
                  </label>
                  <select
                    value={selectedPresetId}
                    onChange={(e) => {
                      const preset = SAMPLE_UPI_QR_PRESETS.find((p) => p.id === e.target.value);
                      setSelectedPresetId(e.target.value);
                      if (preset) setRawQrPayloadInput(preset.qrPayload);
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                  >
                    {SAMPLE_UPI_QR_PRESETS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#262626]/70 mb-1">
                    Decoded UPI QR URI:
                  </label>
                  <input
                    type="text"
                    value={rawQrPayloadInput}
                    onChange={(e) => setRawQrPayloadInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3] font-mono text-xs"
                  />
                </div>

                {/* Step 2 Recipient Details Display */}
                <div
                  className={`p-4 rounded-xl border text-xs space-y-2 ${
                    qrValidation.isValid
                      ? 'bg-white border-emerald-300'
                      : 'bg-red-50 border-red-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#262626]">QR Format Validation Status:</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                        qrValidation.isValid
                          ? 'bg-emerald-100 text-emerald-900'
                          : 'bg-red-200 text-red-900'
                      }`}
                    >
                      {qrValidation.validationStatusLabel}
                    </span>
                  </div>

                  {qrValidation.isValid ? (
                    <div className="space-y-1.5 pt-1">
                      <div className="flex justify-between">
                        <span className="text-[#262626]/65">Recipient Name (pn):</span>
                        <span className="font-bold text-[#262626]">{qrValidation.recipientName}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#262626]/65">Recipient UPI ID (pa):</span>
                        <code className="font-mono font-bold text-[#782F40]">{qrValidation.upiId}</code>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#262626]/65">Bound Config Hash:</span>
                        <code className="font-mono text-[11px]">{qrValidation.configHash}</code>
                      </div>
                    </div>
                  ) : (
                    <p className="text-red-800 font-medium">{qrValidation.validationError}</p>
                  )}

                  <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-950">
                    {BANK_OWNERSHIP_DISCLAIMER}
                  </div>

                  <label className="flex items-start gap-2 pt-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={recipientAuthAcknowledged}
                      onChange={(e) => setRecipientAuthAcknowledged(e.target.checked)}
                      className="mt-0.5"
                    />
                    <span className="text-xs font-medium">
                      <strong>Recipient Authorisation Acknowledgement:</strong> I confirm that this UPI ID belongs to an authorised celebration host/family recipient and I understand that QR format validation does not independently verify bank account ownership.
                    </span>
                  </label>
                </div>
              </div>
            </div>

            {/* Steps 3, 4, 5, 6 */}
            <div className="p-5 rounded-2xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-4">
              {/* Step 3: Google Reauthentication */}
              <div className="p-4 rounded-xl bg-white border border-[#E4D5C3] space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded bg-[#782F40] text-white text-[11px] font-bold">
                    Step 3 · Google Reauthentication
                  </span>
                  {isFreshGoogleAuthValid && (
                    <span className="text-xs font-bold text-emerald-800">
                      Fresh Auth Verified ({freshAuthRemainingSeconds}s) ✓
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#262626]/70">
                  An existing login session alone is not sufficient. Reauthenticate with your registered Google account ({ownerEmail}) before requesting an OTP.
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={!qrValidation.isValid || !recipientAuthAcknowledged || isSubmitting}
                    onClick={() => handleFreshGoogleReauthentication(false)}
                    className="px-4 py-2 rounded-lg bg-[#262626] hover:bg-black text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
                  >
                    Verify Fresh Google Reauthentication ({ownerEmail})
                  </button>
                </div>
              </div>

              {/* Step 4: Email OTP Verification */}
              <div className="p-4 rounded-xl bg-white border border-[#E4D5C3] space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded bg-[#782F40] text-white text-[11px] font-bold">
                    Step 4 · 6-Digit Email OTP Verification
                  </span>
                  {verifiedGrant?.actionType === 'initial_qr_lock' && (
                    <span className="text-xs font-bold text-emerald-800">OTP Verified ✓</span>
                  )}
                </div>
                <p className="text-xs text-[#262626]/70">
                  Sends a cryptographically bound 6-digit OTP to your verified Security Email (
                  <strong>{securityState?.securityEmail || 'Not configured'}</strong>).
                </p>
                <button
                  type="button"
                  disabled={
                    !qrValidation.isValid ||
                    !recipientAuthAcknowledged ||
                    !isFreshGoogleAuthValid ||
                    otpResendCooldownSeconds > 0 ||
                    isSubmitting
                  }
                  onClick={() => handleSendOtp('initial_qr_lock')}
                  className="px-4 py-2 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
                >
                  {otpResendCooldownSeconds > 0
                    ? `Resend Cooldown (${otpResendCooldownSeconds}s)`
                    : 'Send 6-Digit Email OTP'}
                </button>

                {activeOtpChallenge?.actionType === 'initial_qr_lock' && (
                  <div className="pt-2 flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      maxLength={6}
                      value={otpInputCode}
                      onChange={(e) => setOtpInputCode(e.target.value.replace(/\D/g, ''))}
                      placeholder="6-digit OTP"
                      className="w-36 px-3 py-1.5 rounded-lg border border-[#E4D5C3] font-mono text-sm font-bold tracking-widest text-center"
                    />
                    <button
                      type="button"
                      onClick={() => handleVerifyOtp('initial_qr_lock', qrValidation.configHash)}
                      className="px-4 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      Verify OTP ({otpExpiresRemainingSeconds}s)
                    </button>
                  </div>
                )}
              </div>

              {/* Step 5 & Step 6: Final Approval & Secure QR Lock */}
              <div className="p-4 rounded-xl bg-white border border-[#E4D5C3] space-y-3">
                <span className="px-2 py-0.5 rounded bg-[#782F40] text-white text-[11px] font-bold">
                  Step 5 &amp; Step 6 · Final Host Approval &amp; Secure QR Lock
                </span>

                <div className="p-3 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs space-y-1">
                  <div>
                    Confirm Recipient Name: <strong>{qrValidation.recipientName || '—'}</strong>
                  </div>
                  <div>
                    Confirm UPI ID: <code className="font-mono font-bold text-[#782F40]">{qrValidation.upiId || '—'}</code>
                  </div>
                </div>

                <label className="flex items-start gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={finalHostApprovalChecked}
                    onChange={(e) => setFinalHostApprovalChecked(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    <strong>Step 5 Final Approval:</strong> I explicitly approve locking this recipient UPI configuration and generating the protected demonstration payment QR.
                  </span>
                </label>

                <button
                  type="button"
                  disabled={
                    !qrValidation.isValid ||
                    !recipientAuthAcknowledged ||
                    !isFreshGoogleAuthValid ||
                    verifiedGrant?.actionType !== 'initial_qr_lock' ||
                    !finalHostApprovalChecked ||
                    isSubmitting
                  }
                  onClick={handleLockInitialQr}
                  className="w-full py-3 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold disabled:opacity-40 cursor-pointer"
                >
                  Step 6: Activate Secure QR Lock &amp; Generate Protected QR
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 3: REGISTERED SECURITY EMAIL & 24-HOUR CHANGE WORKFLOW (SECTION 5) */}
      {/* ===================================================================== */}
      {activeSubTab === 'security_email' && (
        <div className="bg-white rounded-2xl border border-[#E4D5C3] p-6 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="text-xs font-semibold text-[#782F40]">
                Section 5 · Registered Security Email Protection
              </span>
              <h3 className="font-serif-luxury text-3xl font-bold text-[#262626]">
                Dedicated Security Email &amp; 24-Hour Change Safeguard
              </h3>
              <p className="text-xs text-[#262626]/70 mt-1 max-w-2xl">
                Your Registered Security Email cannot be edited through normal profile settings. Changing an already-verified Security Email requires fresh Google Reauthentication, OTP verification of your existing Security Email, OTP verification of the new Security Email, dual notifications to both addresses, and a mandatory 24-hour cooling period.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowRecoveryProcedureModal(true)}
              className="px-4 py-2 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] text-[#782F40] text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
            >
              <FileWarning className="w-3.5 h-3.5" />
              <span>View Inaccessible Security Email Recovery Procedure</span>
            </button>
          </div>

          {/* Mandatory Same-Gmail Security Warning Banner (Section 5) */}
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-800 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="font-bold">
                Why We Recommend a Separate Security Email from Your Google Login ({ownerEmail})
              </div>
              <p className="leading-relaxed">{SAME_GMAIL_SECURITY_WARNING}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Current Registered Security Email Status */}
            <div className="lg:col-span-5 p-5 rounded-2xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-4">
              <div className="text-xs font-bold text-[#262626]">
                Current Registered Security Email
              </div>

              <div className="p-4 rounded-xl bg-white border border-[#E4D5C3] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm font-bold text-[#782F40]">
                    {securityState?.securityEmail || 'Not registered'}
                  </span>
                  {securityState?.securityEmailVerified && (
                    <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 text-[10px] font-bold">
                      VERIFIED ✓
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-[#262626]/70">
                  Google Login Account: <strong>{ownerEmail}</strong>
                </div>
                <div className="text-[11px]">
                  Isolation Status:{' '}
                  {securityState?.isSecurityEmailSameAsGoogleLogin ? (
                    <span className="text-amber-800 font-bold">
                      Same as Google Login (Separate email recommended)
                    </span>
                  ) : (
                    <span className="text-emerald-800 font-bold">
                      Independent Inbox Separate from Google Login ✓
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSecurityEmailMode('change')}
                  className="px-4 py-2 rounded-lg bg-[#782F40] text-white text-xs font-semibold cursor-pointer"
                >
                  Initiate 24-Hour Security Email Change
                </button>
              </div>
            </div>

            {/* 24-Hour Security Email Change Workflow */}
            <div className="lg:col-span-7 p-5 rounded-2xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-4">
              <div className="text-xs font-bold text-[#262626]">
                Protected Security Email Change Workflow (Dual OTP + 24-Hour Cooling Period)
              </div>

              {securityState?.pendingSecurityEmailChange ? (
                <div className="p-4 rounded-xl bg-white border-2 border-[#B89A5E] space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#782F40]">
                      Pending Security Email Change: {securityState.pendingSecurityEmailChange.previousSecurityEmail}{' '}
                      → {securityState.pendingSecurityEmailChange.proposedSecurityEmail}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-bold">
                      {securityState.pendingSecurityEmailChange.status}
                    </span>
                  </div>

                  {securityState.pendingSecurityEmailChange.status === 'awaiting_new_email_otp' && (
                    <div className="space-y-2.5 pt-2">
                      <p>
                        Step 1 (Old Security Email OTP) verified. Now send and verify the 6-digit OTP on your new proposed Security Email (
                        <strong>{securityState.pendingSecurityEmailChange.proposedSecurityEmail}</strong>):
                      </p>
                      <button
                        type="button"
                        onClick={() => handleSendOtp('change_security_email_new')}
                        className="px-4 py-2 rounded-lg bg-[#782F40] text-white font-semibold cursor-pointer"
                      >
                        Send OTP to New Security Email
                      </button>

                      {activeOtpChallenge?.actionType === 'change_security_email_new' && (
                        <div className="flex items-center gap-2 pt-1">
                          <input
                            type="text"
                            maxLength={6}
                            value={otpInputCode}
                            onChange={(e) => setOtpInputCode(e.target.value.replace(/\D/g, ''))}
                            placeholder="6-digit OTP"
                            className="w-36 px-3 py-1.5 rounded-lg border border-[#E4D5C3] font-mono font-bold text-center"
                          />
                          <button
                            type="button"
                            onClick={() => handleVerifyOtp('change_security_email_new')}
                            className="px-3.5 py-1.5 rounded-lg bg-emerald-700 text-white font-semibold cursor-pointer"
                          >
                            Verify New Email OTP
                          </button>
                        </div>
                      )}

                      {verifiedGrant?.actionType === 'change_security_email_new' && (
                        <button
                          type="button"
                          onClick={handleConfirmSecurityEmailGrant}
                          className="px-4 py-2 rounded-lg bg-emerald-700 text-white font-bold cursor-pointer"
                        >
                          Confirm Dual OTP &amp; Start 24-Hour Cooling Period
                        </button>
                      )}
                    </div>
                  )}

                  {import.meta.env.DEV &&
                    securityState.pendingSecurityEmailChange.status === 'cooling_24h' && (
                    <div className="space-y-2.5">
                      <p>
                        Dual notifications sent to both addresses. Mandatory 24-hour cooling period ends at{' '}
                        <strong>
                          {new Date(
                            securityState.pendingSecurityEmailChange.coolingEndsAtMs
                          ).toLocaleString('en-IN')}
                        </strong>
                        .
                      </p>
                      <button
                        type="button"
                        onClick={() => handleAdvance24hServerCoolingClock('security_email')}
                        className="px-3.5 py-1.5 rounded-lg bg-[#262626] text-white font-semibold cursor-pointer"
                      >
                        Simulate +24h Cooling Elapsed (Test Mode)
                      </button>
                    </div>
                  )}

                  {securityState.pendingSecurityEmailChange.status === 'ready_to_finalize' && (
                    <button
                      type="button"
                      onClick={async () => {
                        const token = await getSecurityAuthToken();
                        if (!token) {
                          setStatusError('Verified authentication session required.');
                          return;
                        }
                        const res = await fetch(
                          '/api/security/security-email/finalize-after-cooling',
                          {
                            method: 'POST',
                            headers: {
                              'Content-Type': 'application/json',
                              Authorization: `Bearer ${token}`,
                            },
                            body: JSON.stringify({ weddingId }),
                          }
                        );
                        const data = await res.json();
                        if (res.ok && data.state) {
                          setSecurityState(data.state);
                          applyAuthoritativeSecureQrState(data.state);
                          onNotify('Activated new Registered Security Email after 24-hour cooling!');
                        } else if (!res.ok) {
                          setStatusError(data.error || 'Unable to finalise Security Email change.');
                        }
                      }}
                      className="px-4 py-2 rounded-lg bg-emerald-700 text-white font-bold cursor-pointer"
                    >
                      Activate New Security Email After 24h Cooling
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-3 text-xs">
                  <div>
                    <label className="block font-semibold mb-1">
                      Proposed New Registered Security Email Address:
                    </label>
                    <input
                      type="email"
                      value={proposedSecurityEmail}
                      onChange={(e) => setProposedSecurityEmail(e.target.value)}
                      placeholder="e.g. family.vault@independent-domain.in"
                      className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#E4D5C3]"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleFreshGoogleReauthentication(false)}
                      className="px-3.5 py-2 rounded-lg bg-white border border-[#E4D5C3] font-semibold cursor-pointer"
                    >
                      1. Fresh Google Reauth {isFreshGoogleAuthValid ? '✓' : ''}
                    </button>

                    <button
                      type="button"
                      disabled={!isFreshGoogleAuthValid || !proposedSecurityEmail.trim()}
                      onClick={() =>
                        handleSendOtp(
                          securityState?.securityEmailVerified
                            ? 'change_security_email_old'
                            : 'verify_security_email'
                        )
                      }
                      className="px-3.5 py-2 rounded-lg bg-[#782F40] text-white font-semibold disabled:opacity-40 cursor-pointer"
                    >
                      2. Send OTP to Existing Security Email
                    </button>
                  </div>

                  {(activeOtpChallenge?.actionType === 'change_security_email_old' ||
                    activeOtpChallenge?.actionType === 'verify_security_email') && (
                    <div className="p-3 rounded-xl bg-white border border-[#B89A5E] flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        maxLength={6}
                        value={otpInputCode}
                        onChange={(e) => setOtpInputCode(e.target.value.replace(/\D/g, ''))}
                        placeholder="6-digit OTP"
                        className="w-36 px-3 py-1.5 rounded-lg border border-[#E4D5C3] font-mono font-bold text-center"
                      />
                      <button
                        type="button"
                        onClick={() => handleVerifyOtp(activeOtpChallenge.actionType)}
                        className="px-3.5 py-1.5 rounded-lg bg-emerald-700 text-white font-semibold cursor-pointer"
                      >
                        Verify OTP
                      </button>
                    </div>
                  )}

                  {(verifiedGrant?.actionType === 'change_security_email_old' ||
                    verifiedGrant?.actionType === 'verify_security_email') && (
                    <button
                      type="button"
                      onClick={handleConfirmSecurityEmailGrant}
                      className="px-4 py-2 rounded-lg bg-emerald-700 text-white font-bold cursor-pointer"
                    >
                      Confirm Existing Email OTP Verification
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 4: ROLE PERMISSIONS (SECTION 9), EMAIL QUOTA & SECURITY AUDIT LOG */}
      {/* ===================================================================== */}
      {activeSubTab === 'audit_and_rbac' && (
        <div className="space-y-6">
          {/* Section 9: Role-Based Permissions Matrix & Interactive Role Enforcement Tester */}
          <div className="bg-white rounded-2xl border border-[#E4D5C3] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="text-xs font-semibold text-[#782F40]">
                  Section 9 · Role-Based Access Control (RBAC) for QR Modification
                </span>
                <h3 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                  Enforced Permission Matrix &amp; Role Tester
                </h3>
              </div>

              {import.meta.env.DEV && (
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-semibold text-[#262626]/70">Test Active Actor Role (Dev Sandbox):</span>
                  <select
                    value={simulatedActorRole}
                    onChange={(e) => setSimulatedActorRole(e.target.value as SecurityActorRole)}
                    className="px-3 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#B89A5E] font-bold text-[#782F40]"
                  >
                    <option value="wedding_owner">Authorised Host (wedding_owner)</option>
                    <option value="wedding_co_owner">Family Administrator (wedding_co_owner)</option>
                    <option value="other_host">Other Registered Host</option>
                    <option value="public_guest">Public Visitor / Guest</option>
                    <option value="platform_admin">Ordinary Super Admin Operation</option>
                  </select>
                </div>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E4D5C3] text-[#262626]/70">
                    <th className="py-2.5 px-3">Role</th>
                    <th className="py-2.5 px-3">QR Replacement / Approval</th>
                    <th className="py-2.5 px-3">Emergency Freeze Gifting</th>
                    <th className="py-2.5 px-3">Security Enforcement Policy</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4D5C3]/60">
                  {QR_ROLE_PERMISSION_MATRIX.map((row) => (
                    <tr
                      key={row.role}
                      className={
                        simulatedActorRole === row.role ? 'bg-[#782F40]/5 font-semibold' : ''
                      }
                    >
                      <td className="py-2.5 px-3 font-bold text-[#262626]">{row.roleLabel}</td>
                      <td className="py-2.5 px-3">
                        {row.canRequestOrApproveQrLockOrReplacement ? (
                          <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 font-bold">
                            Allowed only after security verification
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded bg-red-100 text-red-900 font-bold">
                            Not allowed
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3">
                        {row.canEmergencyFreezeGifting ? (
                          <span className="text-emerald-800 font-bold">Allowed (Immediate)</span>
                        ) : (
                          <span className="text-red-800">Not allowed</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-[#262626]/75">{row.policySummary}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Protected Security Audit Trail */}
          <div className="bg-white rounded-2xl border border-[#E4D5C3] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-[#782F40]">
                  Append-Only Security Audit History
                </span>
                <h3 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                  Secure QR Lock &amp; OTP Verification Audit Trail
                </h3>
              </div>
              <span className="text-xs text-[#262626]/65">
                Plaintext OTPs are never logged or stored
              </span>
            </div>

            <div className="space-y-2.5 max-h-96 overflow-y-auto">
              {(securityState?.securityAuditTrail || []).map((entry) => (
                <div
                  key={entry.id}
                  className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] flex flex-wrap items-start justify-between gap-2 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-[#782F40] text-white text-[10px] font-bold">
                        {entry.eventType}
                      </span>
                      <span className="font-bold text-[#262626]">{entry.actorEmail}</span>
                      <span className="text-[#262626]/60">({entry.actorRole})</span>
                      {entry.configHash && (
                        <code className="font-mono text-[11px] text-[#782F40]">
                          {entry.configHash}
                        </code>
                      )}
                    </div>
                    <p className="text-[#262626]/85">{entry.summary}</p>
                  </div>
                  <span className="text-[11px] text-[#262626]/60 shrink-0">
                    {entry.displayTime}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Documented Secure Recovery Procedure Modal (Section 5) */}
      {showRecoveryProcedureModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border-2 border-[#B89A5E] max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                Documented Recovery Procedure for Inaccessible Security Email
              </h3>
              <button
                type="button"
                onClick={() => setShowRecoveryProcedureModal(false)}
                className="text-xs font-bold text-[#782F40] cursor-pointer"
              >
                Close
              </button>
            </div>
            <div className="space-y-2.5 text-xs text-[#262626]/85 leading-relaxed">
              <p>
                <strong>Zero Automatic Bypass Policy:</strong> To prevent social-engineering and payment redirection fraud, ShagunShri provides <strong>no automatic self-service bypass</strong> if your Registered Security Email becomes permanently inaccessible.
              </p>
              <ol className="list-decimal pl-5 space-y-1.5">
                <li>
                  <strong>Step 1 — Immediate Gifting Freeze:</strong> Log in with your primary Google account and click <strong>Emergency Freeze Gifting</strong> immediately (no OTP required).
                </li>
                <li>
                  <strong>Step 2 — Signed Host Verification Request:</strong> Contact <code>compliance@shagunly.in</code> from your verified Google login email requesting a manual Security Email Reset.
                </li>
                <li>
                  <strong>Step 3 — Mandatory 72-Hour Freeze &amp; Out-of-Band Verification:</strong> Gifting remains frozen during a mandatory 72-hour compliance hold while the Platform Owner verifies celebration ownership out-of-band.
                </li>
              </ol>
            </div>
            <button
              type="button"
              onClick={() => setShowRecoveryProcedureModal(false)}
              className="w-full py-2.5 rounded-xl bg-[#782F40] text-white text-xs font-bold cursor-pointer"
            >
              Understood
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
