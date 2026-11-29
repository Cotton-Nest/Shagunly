// ShagunShri V2.0 — Phase 1.5: Mandatory Security & Data Protection
// Protected Recipient UPI Configuration, Secure QR Lock, UPI QR Decoder & Validator,
// Email OTP Challenge Types, Role-Based Permission Matrix, and 24-Hour Cooling Period Types

export type SecureQrLockStatus =
  | 'unregistered'
  | 'locked_active'
  | 'cooling_replacement_frozen'
  | 'emergency_frozen'
  | 'cancelled_frozen'
  | 'admin_security_frozen';

export type SecurityOtpActionType =
  | 'verify_security_email'
  | 'change_security_email_old'
  | 'change_security_email_new'
  | 'initial_qr_lock'
  | 'request_qr_change'
  | 'finalize_qr_change'
  | 'unfreeze_gifting';

export type SecurityActorRole =
  | 'public_guest'
  | 'other_host'
  | 'wedding_co_owner'
  | 'wedding_owner'
  | 'platform_admin'
  | 'platform_owner';

export interface LockedRecipientConfigVersion {
  version: number;
  recipientName: string;
  upiId: string;
  configHash: string;
  demoQrPayload: string;
  lockedAtMs: number;
  lockedAtIso: string;
  lockedAtDisplay: string;
  approvedByEmail: string;
  approvedViaSecurityEmail: string;
  replacedAtIso?: string;
  replacedReason?: string;
}

export interface PendingQrReplacementRequest {
  requestId: string;
  proposedRecipientName: string;
  proposedUpiId: string;
  proposedConfigHash: string;
  proposedDemoQrPayload: string;
  targetVersion: number;
  requestedAtMs: number;
  requestedAtIso: string;
  coolingEndsAtMs: number;
  coolingEndsAtIso: string;
  step1ApprovedByEmail: string;
  step1SecurityEmail: string;
  status: 'cooling_24h' | 'ready_for_final_unlock';
}

export interface PendingSecurityEmailChangeRequest {
  requestId: string;
  previousSecurityEmail: string;
  proposedSecurityEmail: string;
  oldEmailVerifiedAtMs: number;
  newEmailVerifiedAtMs?: number;
  coolingEndsAtMs: number;
  coolingEndsAtIso: string;
  status: 'awaiting_new_email_otp' | 'cooling_24h' | 'ready_to_finalize';
}

export interface SecurityAuditRecord {
  id: string;
  weddingId: string;
  timestampMs: number;
  timestampIso: string;
  displayTime: string;
  actorEmail: string;
  actorRole: SecurityActorRole;
  eventType:
    | 'SECURITY_EMAIL_VERIFIED'
    | 'SECURITY_EMAIL_CHANGE_INITIATED'
    | 'SECURITY_EMAIL_CHANGE_FINALIZED'
    | 'GOOGLE_REAUTH_VERIFIED'
    | 'OTP_CHALLENGE_ISSUED'
    | 'OTP_CHALLENGE_VERIFIED'
    | 'OTP_CHALLENGE_FAILED'
    | 'INITIAL_QR_LOCKED'
    | 'QR_REPLACEMENT_REQUESTED_COOLING_STARTED'
    | 'QR_REPLACEMENT_FINALIZED'
    | 'QR_REPLACEMENT_CANCELLED_FROZEN'
    | 'EMERGENCY_FREEZE_ACTIVATED'
    | 'ADMIN_SECURITY_FREEZE_ACTIVATED'
    | 'GIFTING_UNFROZEN_REACTIVATED'
    | 'UNAUTHORIZED_ACTION_BLOCKED';
  summary: string;
  configVersion?: number;
  configHash?: string;
  metadata?: string;
}

export interface SimulatedTransactionalEmailMessage {
  id: string;
  weddingId: string;
  toEmail: string;
  fromEmail: string;
  subject: string;
  bodyText: string;
  category: 'otp_verification' | 'security_notification';
  actionType?: SecurityOtpActionType;
  sentAtMs: number;
  sentAtDisplay: string;
  deliveryMode: 'resend_live' | 'simulated_isolated_outbox';
}

export interface EmailQuotaMetrics {
  provider: 'Resend Transactional Email (Free Plan)';
  mode: 'resend_live' | 'simulated_isolated';
  fromAddress: string;
  dailySent: number;
  dailyLimit: number;
  dailyReservedForSecurity: number;
  monthlySent: number;
  monthlyLimit: number;
  isQuotaExhausted: boolean;
}

export interface SecureQrConfigState {
  weddingId: string;
  coupleNames: string;
  slug: string;
  ownerUserId: string;
  ownerEmail: string;
  // Section 5: Registered Security Email
  securityEmail: string | null;
  securityEmailVerified: boolean;
  securityEmailVerifiedAtIso?: string;
  isSecurityEmailSameAsGoogleLogin: boolean;
  pendingSecurityEmailChange: PendingSecurityEmailChangeRequest | null;
  // Section 2, 3, 8, 10: Secure QR Lock & Freeze State
  lockStatus: SecureQrLockStatus;
  giftingFrozen: boolean;
  freezeReason?: string;
  frozenAtIso?: string;
  frozenAtMs?: number;
  frozenByRole?: 'wedding_owner' | 'platform_owner' | 'platform_admin' | 'system_cooling';
  // Authoritative Locked Configuration
  activeConfig: LockedRecipientConfigVersion | null;
  // Section 8: Pending 24-Hour Replacement Configuration (Never shown to public guests!)
  pendingReplacement: PendingQrReplacementRequest | null;
  // Immutable Version History & Restricted Security Audit Trail
  configHistory: LockedRecipientConfigVersion[];
  securityAuditTrail: SecurityAuditRecord[];
  // Fresh Google Reauth Status for current session
  lastFreshGoogleAuthAtMs?: number;
  freshGoogleAuthValidUntilMs?: number;
  updatedAtMs: number;
  updatedAtIso: string;
}

export interface UpiQrValidationResult {
  isValid: boolean;
  rawInput: string;
  upiId: string;
  recipientName: string;
  pspHandle: string;
  configHash: string;
  normalizedDemoQrPayload: string;
  validationStatusLabel: string;
  validationError?: string;
  bankOwnershipDisclaimer: string;
}

export const BANK_OWNERSHIP_DISCLAIMER =
  'Important Notice: ShagunShri QR format validation verifies that the uploaded QR conforms to the NPCI UPI URI specification (upi://pay?pa=...&pn=...), but does NOT independently verify bank account ownership or KYC identity. Please carefully verify the displayed UPI ID and Recipient Name before locking.';

export const SAME_GMAIL_SECURITY_WARNING =
  'Security Advisory: We strongly recommend registering a separate Security Email address that is different from your Google login email. An Email OTP sent to the exact same Gmail account used for Google login does not provide independent second-factor protection if that Google account is completely compromised.';

// Curated Sample UPI QR Payloads for Step 1 Upload / Decode Testing (Valid + Invalid/Malformed)
export interface SampleUpiQrPreset {
  id: string;
  label: string;
  category: 'valid_upi' | 'invalid_malformed';
  description: string;
  qrPayload: string;
}

export const SAMPLE_UPI_QR_PRESETS: SampleUpiQrPreset[] = [
  {
    id: 'sample_valid_aarav_icici',
    label: 'Valid UPI QR — Aarav & Ananya (aarav.ananya@okicici)',
    category: 'valid_upi',
    description: 'Standard NPCI UPI QR URI with verified VPA and payee name.',
    qrPayload: 'upi://pay?pa=aarav.ananya@okicici&pn=Aarav%20and%20Ananya%20Sharma&cu=INR',
  },
  {
    id: 'sample_valid_aarav_hdfc',
    label: 'Valid Replacement UPI QR — Joint Family Account (sharma.family.wedding@okhdfcbank)',
    category: 'valid_upi',
    description: 'Alternative valid NPCI UPI QR URI for testing 24-hour replacement workflow.',
    qrPayload: 'upi://pay?pa=sharma.family.wedding@okhdfcbank&pn=Aarav%20Ananya%20Joint%20Wedding%20Account&cu=INR',
  },
  {
    id: 'sample_valid_kabir_meera',
    label: 'Valid UPI QR — Kabir & Meera (kabir.meera@okaxis)',
    category: 'valid_upi',
    description: 'Standard NPCI UPI QR URI for Kabir & Meera tenant.',
    qrPayload: 'upi://pay?pa=kabir.meera@okaxis&pn=Kabir%20and%20Meera%20Kapoor&cu=INR',
  },
  {
    id: 'sample_valid_rohan_nisha',
    label: 'Valid UPI QR — Rohan & Nisha (rohan.nisha@oksbi)',
    category: 'valid_upi',
    description: 'Standard NPCI UPI QR URI for Rohan & Nisha tenant.',
    qrPayload: 'upi://pay?pa=rohan.nisha@oksbi&pn=Rohan%20and%20Nisha%20Verma&cu=INR',
  },
  {
    id: 'sample_invalid_http_phishing',
    label: 'Invalid Non-UPI QR — External Phishing Website Link (Rejected)',
    category: 'invalid_malformed',
    description: 'Tests rejection of non-UPI HTTP/HTTPS redirection QR codes.',
    qrPayload: 'https://fake-payment-redirect.example.com/pay?to=attacker',
  },
  {
    id: 'sample_invalid_missing_pa',
    label: 'Malformed UPI QR — Missing Payee VPA Parameter (Rejected)',
    category: 'invalid_malformed',
    description: 'Tests rejection of malformed upi:// URI lacking a valid pa= VPA address.',
    qrPayload: 'upi://pay?pn=Unverified%20Recipient&cu=INR',
  },
];

// Deterministic lightweight hash for client/server config binding preview
export function computeRecipientConfigHashClient(upiId: string, recipientName: string): string {
  const normalized = `${upiId.trim().toLowerCase()}|${recipientName.trim()}`;
  let h1 = 0xdeadbeef ^ normalized.length;
  let h2 = 0x41c6ce57 ^ normalized.length;
  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `cfg_${(h2 >>> 0).toString(16).padStart(8, '0')}${(h1 >>> 0).toString(16).padStart(8, '0')}`;
}

export function parseAndValidateUpiQrPayload(rawInput: string): UpiQrValidationResult {
  const trimmed = (rawInput || '').trim();
  if (!trimmed) {
    return {
      isValid: false,
      rawInput: trimmed,
      upiId: '',
      recipientName: '',
      pspHandle: '',
      configHash: '',
      normalizedDemoQrPayload: '',
      validationStatusLabel: 'Empty QR Payload',
      validationError: 'Please upload a valid UPI QR image or provide a UPI QR payload.',
      bankOwnershipDisclaimer: BANK_OWNERSHIP_DISCLAIMER,
    };
  }

  // Reject any HTTP/HTTPS URL or non-UPI scheme
  if (!trimmed.toLowerCase().startsWith('upi://pay')) {
    return {
      isValid: false,
      rawInput: trimmed,
      upiId: '',
      recipientName: '',
      pspHandle: '',
      configHash: '',
      normalizedDemoQrPayload: '',
      validationStatusLabel: 'Rejected: Non-UPI QR Format',
      validationError:
        'Rejected: Uploaded QR code is not a valid NPCI UPI payment URI (must begin with "upi://pay?"). External website links, deep links, and non-UPI QR codes are strictly blocked to prevent payment redirection fraud.',
      bankOwnershipDisclaimer: BANK_OWNERSHIP_DISCLAIMER,
    };
  }

  let queryPart = '';
  const qIndex = trimmed.indexOf('?');
  if (qIndex === -1 || qIndex === trimmed.length - 1) {
    return {
      isValid: false,
      rawInput: trimmed,
      upiId: '',
      recipientName: '',
      pspHandle: '',
      configHash: '',
      normalizedDemoQrPayload: '',
      validationStatusLabel: 'Rejected: Malformed UPI Parameters',
      validationError: 'Rejected: UPI QR payload is missing query parameters (?pa=...&pn=...).',
      bankOwnershipDisclaimer: BANK_OWNERSHIP_DISCLAIMER,
    };
  }
  queryPart = trimmed.slice(qIndex + 1);

  const params = new URLSearchParams(queryPart);
  const rawPa = (params.get('pa') || '').trim().toLowerCase();
  const rawPn = (params.get('pn') || '').trim();

  // Validate UPI ID (pa) format: username@handle
  const upiRegex = /^[a-z0-9._-]{2,64}@[a-z]{2,32}$/;
  if (!rawPa || !upiRegex.test(rawPa)) {
    return {
      isValid: false,
      rawInput: trimmed,
      upiId: rawPa,
      recipientName: rawPn,
      pspHandle: '',
      configHash: '',
      normalizedDemoQrPayload: '',
      validationStatusLabel: 'Rejected: Invalid UPI ID (VPA)',
      validationError:
        'Rejected: The QR code does not contain a valid NPCI Virtual Payment Address (pa=username@bankhandle).',
      bankOwnershipDisclaimer: BANK_OWNERSHIP_DISCLAIMER,
    };
  }

  // Validate Recipient Name (pn)
  const cleanRecipientName = rawPn.replace(/[<>"]/g, '').trim();
  if (!cleanRecipientName || cleanRecipientName.length < 2 || cleanRecipientName.length > 100) {
    return {
      isValid: false,
      rawInput: trimmed,
      upiId: rawPa,
      recipientName: cleanRecipientName,
      pspHandle: '',
      configHash: '',
      normalizedDemoQrPayload: '',
      validationStatusLabel: 'Rejected: Missing Recipient Name (pn)',
      validationError:
        'Rejected: The UPI QR code must include a valid Recipient Name (pn=...) between 2 and 100 characters.',
      bankOwnershipDisclaimer: BANK_OWNERSHIP_DISCLAIMER,
    };
  }

  // Block any suspicious callback/redirection URL parameters inside UPI URI
  if (params.has('url') || params.has(' callback') || params.has('redirect')) {
    return {
      isValid: false,
      rawInput: trimmed,
      upiId: rawPa,
      recipientName: cleanRecipientName,
      pspHandle: '',
      configHash: '',
      normalizedDemoQrPayload: '',
      validationStatusLabel: 'Rejected: Unsupported Redirection Parameter',
      validationError:
        'Rejected: UPI QR codes containing external callback or redirect URL parameters (url=) are blocked for security.',
      bankOwnershipDisclaimer: BANK_OWNERSHIP_DISCLAIMER,
    };
  }

  const pspHandle = rawPa.split('@')[1] || 'upi';
  const configHash = computeRecipientConfigHashClient(rawPa, cleanRecipientName);
  // Non-functional demonstration QR payload generated from the protected configuration
  const normalizedDemoQrPayload = `upi://pay?pa=${encodeURIComponent(
    rawPa
  )}&pn=${encodeURIComponent(cleanRecipientName)}&cu=INR&tn=${encodeURIComponent(
    'ShagunShri Protected Demo QR Lock'
  )}`;

  return {
    isValid: true,
    rawInput: trimmed,
    upiId: rawPa,
    recipientName: cleanRecipientName,
    pspHandle,
    configHash,
    normalizedDemoQrPayload,
    validationStatusLabel: 'Verified NPCI UPI QR Format (pa + pn validated)',
    bankOwnershipDisclaimer: BANK_OWNERSHIP_DISCLAIMER,
  };
}

// Section 7 — Exact Approved OTP Email Template Builder
export function buildShagunShriOtpEmailTemplate(params: {
  actionLabel: string;
  recipientName: string;
  upiId: string;
  otpCode: string;
}): { subject: string; bodyText: string } {
  const subject = 'ShagunShri — Verify Your Secure QR Request';
  const bodyText = `Namaste,

We received a request to ${params.actionLabel} on your ShagunShri celebration account.

Proposed Recipient Details:
Recipient Name: ${params.recipientName}
UPI ID: ${params.upiId}

Your One-Time Verification Code (OTP): ${params.otpCode}

This code is valid for 5 minutes.

Never share this OTP with anyone. ShagunShri staff will never ask for this code.

If you did not initiate this request, please log in immediately and use Emergency Freeze Gifting.

Warm regards,
ShagunShri Security Team
Shagun se sapno tak...`;

  return { subject, bodyText };
}

// Section 9 — Role-Based Permission Matrix for QR Modification & Freeze Operations
export interface QrRolePermissionEvaluation {
  role: SecurityActorRole;
  roleLabel: string;
  canRequestOrApproveQrLockOrReplacement: boolean;
  canEmergencyFreezeGifting: boolean;
  canUnfreezeGiftingWithOtp: boolean;
  policySummary: string;
}

export const QR_ROLE_PERMISSION_MATRIX: QrRolePermissionEvaluation[] = [
  {
    role: 'public_guest',
    roleLabel: 'Public Visitor / Guest',
    canRequestOrApproveQrLockOrReplacement: false,
    canEmergencyFreezeGifting: false,
    canUnfreezeGiftingWithOtp: false,
    policySummary: 'Not allowed. Read-only access to active locked QR when gifting is not frozen.',
  },
  {
    role: 'other_host',
    roleLabel: 'Other Registered Host',
    canRequestOrApproveQrLockOrReplacement: false,
    canEmergencyFreezeGifting: false,
    canUnfreezeGiftingWithOtp: false,
    policySummary: 'Not allowed. Multi-tenant isolation strictly blocks cross-tenant access.',
  },
  {
    role: 'wedding_co_owner',
    roleLabel: 'Family Administrator (Co-Owner)',
    canRequestOrApproveQrLockOrReplacement: false,
    canEmergencyFreezeGifting: false,
    canUnfreezeGiftingWithOtp: false,
    policySummary: 'Not allowed. Family administrators cannot register, replace, or approve recipient UPI QR codes.',
  },
  {
    role: 'wedding_owner',
    roleLabel: 'Authorised Primary Host',
    canRequestOrApproveQrLockOrReplacement: true,
    canEmergencyFreezeGifting: true,
    canUnfreezeGiftingWithOtp: true,
    policySummary: 'Allowed only after fresh Google Reauthentication + verified Registered Security Email OTP + 24h cooling period for replacements.',
  },
  {
    role: 'platform_admin',
    roleLabel: 'Ordinary Super Admin Operation',
    canRequestOrApproveQrLockOrReplacement: false,
    canEmergencyFreezeGifting: true,
    canUnfreezeGiftingWithOtp: false,
    policySummary: 'Not allowed to replace recipient payment destination. May only suspend/freeze gifting for security protection.',
  },
];
