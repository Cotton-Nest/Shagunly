/**
 * ShagunShri V2.0 — Phase 6: Provider-Independent Digital Gifting Architecture
 *
 * CRITICAL PRODUCTION & SECURITY BOUNDARIES:
 * 1. The third-party payment provider is NOT yet finalised. Zero live payment APIs or
 *    live merchant credentials are connected.
 * 2. Both gifting modes (Direct UPI Gifting Mode & Third-Party Verified Gifting Mode)
 *    operate strictly in isolated development simulation (`isRealPaymentCollectable: false`).
 * 3. ShagunShri platform gift commission is strictly 0% (0 bps). We never assume or advertise
 *    that an external payment provider offers zero transaction charges or personal gifting splits
 *    until contractually confirmed before launch.
 * 4. Guest clicking "I Have Paid" NEVER creates a `'verified'` contribution; it transitions
 *    only to `'pending_verification'` awaiting host Bahi-Khata confirmation or a verified
 *    provider webhook notification in simulation. Payment screenshots are never trusted.
 * 5. Secure QR Lock, 24-hour cooling period, Email OTP simulation, Emergency Gifting Freeze,
 *    and Post-Celebration Mode gifting closure always take precedence over provider selection.
 */

import type {
  CelebrationCategoryType,
  MembershipPlanId,
} from '../data/membershipArchitecture';
import type {
  ContributionRecord,
  DemoWeddingData,
  WishlistGoal,
} from '../data/shagunlyData';
import type { SecureQrConfigState } from '../data/secureQrLock';
import { computeRecipientConfigHashClient } from '../data/secureQrLock';

// ============================================================================
// 1. PROVIDER-NEUTRAL ENUMS & TYPES (SECTIONS 2, 3, 7, 8, 9, 11)
// ============================================================================

export type GiftingExecutionMode = 'direct_upi_mode' | 'third_party_verified_mode';

export type PaymentProviderAdapterId =
  | 'mock_sandbox_adapter'
  | 'direct_upi_manual_adapter'
  | 'cashfree_candidate_adapter'
  | 'razorpay_candidate_adapter'
  | 'paysharp_candidate_adapter'
  | 'bank_integrated_candidate_adapter';

/**
 * Section 7: 9-State Isolated Payment Lifecycle State Machine
 */
export type PaymentLifecycleState =
  | 'created'
  | 'awaiting_payment'
  | 'pending_verification'
  | 'verified'
  | 'failed'
  | 'expired'
  | 'cancelled'
  | 'duplicate_notification'
  | 'reconciliation_required';

/**
 * Section 2 & 11: Future Provider Settlement Lifecycle Representation
 */
export type ProviderSettlementLifecycleState =
  | 'not_applicable_direct_upi'
  | 'simulated_unsettled'
  | 'simulated_settlement_scheduled'
  | 'simulated_settled_to_beneficiary'
  | 'reconciliation_hold';

/**
 * Section 9: Common Smart Bahi-Khata Gift Categories & Verification Sources
 */
export type CommonBahiKhataGiftCategory =
  | 'direct_shagun'
  | 'gift_wishlist'
  | 'cash_gift'
  | 'physical_gift'
  | 'other_manual_gift';

export type CommonBahiKhataPaymentMethod =
  | 'direct_upi_qr_demo'
  | 'provider_dynamic_qr_demo'
  | 'offline_cash'
  | 'physical_gift_handover'
  | 'other_manual_entry';

export type CommonBahiKhataVerificationSource =
  | 'host_manual_bahi_khata'
  | 'simulated_provider_webhook'
  | 'host_offline_record'
  | 'unverified_guest_report';

/**
 * Phase 7 Section 2 Corrective Requirement:
 * Do not assume all future providers use identical webhook authentication mechanisms.
 */
export type ProviderWebhookAuthMechanism =
  | 'sandbox_synthetic_signature_header'
  | 'not_applicable_manual_bahi_khata'
  | 'hmac_sha256_timestamp_plus_raw_body'
  | 'hmac_sha256_raw_body_signature_header'
  | 'asymmetric_rsa_or_partner_api_signature'
  | 'bank_mtls_and_jws_detached_signature';

/**
 * Phase 7 Section 2 Corrective Requirement:
 * Distinguish client/repository simulations from genuine atomic backend transactions.
 */
export type PaymentTransactionPersistenceMode =
  | 'client_repository_simulation'
  | 'option_c_atomic_backend_required';

export interface ProviderAvailabilityStatusSpec {
  adapterId: PaymentProviderAdapterId;
  displayName: string;
  supportedGiftingModes: GiftingExecutionMode[];
  availabilityStatus: 'active_development_sandbox' | 'inactive_candidate_pre_launch';
  supportsDynamicQrSimulation: boolean;
  supportsWebhookSimulation: boolean;
  liveApiConnected: false; // Strictly locked to false in Phase 6 & 7
  webhookAuthMechanism: ProviderWebhookAuthMechanism;
  webhookAuthMechanismDescription: string;
  persistenceMode: PaymentTransactionPersistenceMode;
  configurationReadiness:
    | 'ready_for_isolated_simulation'
    | 'awaiting_provider_selection_and_kyc'
    | 'awaiting_option_c_webhook_backend';
  notes: string;
}

export const PAYMENT_PROVIDER_ADAPTER_REGISTRY: ProviderAvailabilityStatusSpec[] = [
  {
    adapterId: 'mock_sandbox_adapter',
    displayName: 'ShagunShri Isolated Mock Payment Adapter (Development Sandbox)',
    supportedGiftingModes: ['direct_upi_mode', 'third_party_verified_mode'],
    availabilityStatus: 'active_development_sandbox',
    supportsDynamicQrSimulation: true,
    supportsWebhookSimulation: true,
    liveApiConnected: false,
    webhookAuthMechanism: 'sandbox_synthetic_signature_header',
    webhookAuthMechanismDescription:
      'Synthetic sandbox fixture header validation (development simulation only; not a production cryptographic webhook).',
    persistenceMode: 'client_repository_simulation',
    configurationReadiness: 'ready_for_isolated_simulation',
    notes:
      'Active provider-neutral sandbox adapter for testing Direct UPI, Third-Party Verified Dynamic QR, 9-state payment lifecycle transitions, and synthetic webhook security fixtures.',
  },
  {
    adapterId: 'direct_upi_manual_adapter',
    displayName: 'Direct Recipient UPI QR Architecture (Host Manual Bahi-Khata Verification)',
    supportedGiftingModes: ['direct_upi_mode'],
    availabilityStatus: 'active_development_sandbox',
    supportsDynamicQrSimulation: true,
    supportsWebhookSimulation: false,
    liveApiConnected: false,
    webhookAuthMechanism: 'not_applicable_manual_bahi_khata',
    webhookAuthMechanismDescription:
      'No provider webhook; relies on host manual review and verification in Smart Bahi-Khata.',
    persistenceMode: 'client_repository_simulation',
    configurationReadiness: 'ready_for_isolated_simulation',
    notes:
      'Generates strictly non-payable demonstration QR badges in development bound to the host’s Secure QR Lock hash. Requires manual host verification in Smart Bahi-Khata.',
  },
  {
    adapterId: 'cashfree_candidate_adapter',
    displayName: 'Cashfree Payments (Candidate Future Adapter — Inactive)',
    supportedGiftingModes: ['third_party_verified_mode'],
    availabilityStatus: 'inactive_candidate_pre_launch',
    supportsDynamicQrSimulation: false,
    supportsWebhookSimulation: false,
    liveApiConnected: false,
    webhookAuthMechanism: 'hmac_sha256_timestamp_plus_raw_body',
    webhookAuthMechanismDescription:
      'Timestamp + raw payload concatenation signed via HMAC-SHA256 (x-webhook-timestamp & x-webhook-signature). Requires Option C backend.',
    persistenceMode: 'option_c_atomic_backend_required',
    configurationReadiness: 'awaiting_provider_selection_and_kyc',
    notes:
      'Prepared adapter contract only. Requires formal provider approval for personal gifting/beneficiary settlement, commercial fee schedule confirmation, and Option C server-side webhook verification.',
  },
  {
    adapterId: 'razorpay_candidate_adapter',
    displayName: 'Razorpay Route / Dynamic QR (Candidate Future Adapter — Inactive)',
    supportedGiftingModes: ['third_party_verified_mode'],
    availabilityStatus: 'inactive_candidate_pre_launch',
    supportsDynamicQrSimulation: false,
    supportsWebhookSimulation: false,
    liveApiConnected: false,
    webhookAuthMechanism: 'hmac_sha256_raw_body_signature_header',
    webhookAuthMechanismDescription:
      'Raw request body digest signed via HMAC-SHA256 (X-Razorpay-Signature header without timestamp prefix). Requires Option C backend.',
    persistenceMode: 'option_c_atomic_backend_required',
    configurationReadiness: 'awaiting_provider_selection_and_kyc',
    notes:
      'Prepared adapter contract only. Personal gifting use-case, sub-merchant onboarding, and transaction charges are not assumed and must be contractually verified.',
  },
  {
    adapterId: 'paysharp_candidate_adapter',
    displayName: 'Paysharp UPI Dynamic QR (Candidate Future Adapter — Inactive)',
    supportedGiftingModes: ['third_party_verified_mode'],
    availabilityStatus: 'inactive_candidate_pre_launch',
    supportsDynamicQrSimulation: false,
    supportsWebhookSimulation: false,
    liveApiConnected: false,
    webhookAuthMechanism: 'asymmetric_rsa_or_partner_api_signature',
    webhookAuthMechanismDescription:
      'Provider-specific partner callback signature / asymmetric key or IP-allowlisted digest verification. Requires Option C backend.',
    persistenceMode: 'option_c_atomic_backend_required',
    configurationReadiness: 'awaiting_provider_selection_and_kyc',
    notes:
      'Prepared adapter contract only. Flat-fee or bank-direct UPI virtual address suitability for individual celebration hosts must be verified before activation.',
  },
  {
    adapterId: 'bank_integrated_candidate_adapter',
    displayName: 'Bank-Integrated UPI Collection API (Candidate Future Adapter — Inactive)',
    supportedGiftingModes: ['third_party_verified_mode'],
    availabilityStatus: 'inactive_candidate_pre_launch',
    supportsDynamicQrSimulation: false,
    supportsWebhookSimulation: false,
    liveApiConnected: false,
    webhookAuthMechanism: 'bank_mtls_and_jws_detached_signature',
    webhookAuthMechanismDescription:
      'Mutual TLS (mTLS) client certificate authentication combined with JWS/RSA payload signature verification on Option C backend.',
    persistenceMode: 'option_c_atomic_backend_required',
    configurationReadiness: 'awaiting_option_c_webhook_backend',
    notes:
      'Prepared adapter contract for future direct bank PSP callback integration under Option C independent backend hosting.',
  },
];

/**
 * Section 2 & 10: Recipient Configuration Reference bound to Secure QR Lock
 */
export interface RecipientConfigurationReference {
  celebrationId: string;
  coupleOrHonoreeNames: string;
  lockedConfigVersion: number;
  lockedConfigHash: string;
  recipientName: string;
  recipientUpiId: string;
  secureQrLockStatus: string;
  giftingFrozen: boolean;
}

/**
 * Section 2 & 3: Dynamic QR Metadata Representation
 */
export interface DynamicQrMetadataSpec {
  qrReferenceId: string;
  qrMode: 'direct_upi_amount_specific_demo' | 'provider_dynamic_qr_demo';
  paymentRequestId: string;
  celebrationId: string;
  lockedRecipientUpiId: string;
  lockedRecipientName: string;
  lockedConfigVersion: number;
  lockedConfigHash: string;
  amountInr: number;
  amountPaise: number;
  currency: 'INR';
  upiUriPayload: string;
  qrSvgDataUrl: string;
  generatedAtIso: string;
  expiresAtIso: string;
  isRealPaymentCollectable: false;
  watermarkNotice: string;
}

/**
 * Section 11: Transaction Fee Transparency Representation
 * Never invents third-party provider pricing or claims zero third-party fees unless confirmed.
 */
export interface TransactionFeeTransparencySpec {
  shagunShriCommissionPercent: 0;
  shagunShriCommissionBps: 0;
  shagunShriCommissionPaise: 0;
  providerTransactionChargePolicy:
    | 'direct_upi_standard_npci_rules'
    | 'third_party_provider_charges_tbd';
  providerTransactionChargesPaise: number | null; // null = not yet finalised / TBD
  applicableTaxesPaise: number | null; // null = TBD based on finalised provider charge
  feeBearingParty:
    | 'not_applicable_0_platform_commission'
    | 'tbd_pending_provider_selection';
  grossContributionAmountPaise: number;
  grossContributionAmountInr: number;
  estimatedRecipientSettlementPaise: number;
  estimatedRecipientSettlementInr: number;
  settlementTimingLabel: string;
  transparencyNotice: string;
}

/**
 * Section 2 & 7: Provider-Neutral Payment Request Representation
 */
export interface ProviderIndependentPaymentRequest {
  paymentRequestId: string;
  idempotencyKey: string;
  providerOrderReference: string;
  providerTransactionReference?: string;
  upiTransactionRef?: string;
  celebrationId: string;
  celebrationCategory: CelebrationCategoryType;
  giftingMode: GiftingExecutionMode;
  providerAdapterId: PaymentProviderAdapterId;
  giftCategory: CommonBahiKhataGiftCategory;
  goalId: string;
  goalTitle: string;
  contributorDisplayName: string;
  contributorRelation: string;
  isAnonymous: boolean;
  blessingMessage: string;
  amountInr: number;
  amountPaise: number;
  currency: 'INR';
  recipientConfigRef: RecipientConfigurationReference;
  dynamicQrMetadata: DynamicQrMetadataSpec;
  feeTransparency: TransactionFeeTransparencySpec;
  lifecycleState: PaymentLifecycleState;
  settlementState: ProviderSettlementLifecycleState;
  verificationSource: CommonBahiKhataVerificationSource;
  statusReason?: string;
  reconciliationNote?: string;
  duplicateAttemptCount: number;
  createdAtIso: string;
  updatedAtIso: string;
  expiresAtIso: string;
  confirmedAtIso?: string;
  linkedBahiKhataContributionId?: string;
  persistenceMode: PaymentTransactionPersistenceMode;
  isSimulatedDevelopmentRecord: true;
}

/**
 * Section 8: Provider-Neutral Event Model for Future Authorised Payment Notifications
 */
export type SimulatedProviderWebhookEventType =
  | 'payment.verified'
  | 'payment.failed'
  | 'payment.expired'
  | 'payment.delayed_notification'
  | 'payment.conflicting_status';

export interface SimulatedProviderWebhookEvent {
  eventId: string;
  providerAdapterId: PaymentProviderAdapterId;
  eventType: SimulatedProviderWebhookEventType;
  paymentRequestId: string;
  providerTransactionReference: string;
  upiUtrReference: string;
  celebrationId: string;
  recipientConfigHash: string;
  amountPaise: number;
  currency: string;
  occurredAtIso: string;
  deliveryAttemptNumber: number;
  simulatedSignatureHeader: string;
  isSyntheticTestFixture: true;
}

export type WebhookRejectionCode =
  | 'NONE_ACCEPTED'
  | 'DUPLICATE_EVENT_IDEMPOTENT_NOOP'
  | 'DUPLICATE_UTR_ACROSS_REQUESTS'
  | 'UNKNOWN_PAYMENT_REFERENCE'
  | 'WRONG_CURRENCY_REJECTED'
  | 'INCORRECT_AMOUNT_REJECTED'
  | 'INCORRECT_RECIPIENT_HASH_REJECTED'
  | 'CROSS_CELEBRATION_MISMATCH_REJECTED'
  | 'DELAYED_AFTER_EXPIRY_RECONCILIATION_REQUIRED'
  | 'CONFLICTING_TERMINAL_STATE_RECONCILIATION_REQUIRED'
  | 'PRODUCTION_LIVE_WEBHOOKS_DISABLED';

export interface ProviderWebhookProcessResult {
  accepted: boolean;
  isIdempotentDuplicate: boolean;
  rejectionCode: WebhookRejectionCode;
  previousState?: PaymentLifecycleState;
  resultingState: PaymentLifecycleState;
  shouldCreditBahiKhataAndWishlist: boolean;
  summaryMessage: string;
  updatedRequest?: ProviderIndependentPaymentRequest;
}

/**
 * Section 4: Super Admin Payment Mode Governance Configuration
 */
export interface CelebrationGiftingSuspensionEntry {
  celebrationId: string;
  suspended: boolean;
  reason: string;
  updatedAtIso: string;
  updatedByEmail: string;
}

export interface PaymentModeGovernanceConfig {
  activeGiftingMode: GiftingExecutionMode;
  selectedProviderAdapterId: PaymentProviderAdapterId;
  developmentSimulationEnabled: boolean;
  globalPaymentSuspended: boolean;
  globalSuspensionReason: string;
  celebrationGiftingSuspensionById: Record<string, CelebrationGiftingSuspensionEntry>;
  /** Strictly locked to false — no frontend toggle can enable real production payment collection */
  liveProductionPaymentsEnabled: false;
  /** Strictly locked to true — enforces backend/client fail-closed gate for real money */
  productionActivationLockoutActive: true;
  feeTransparencyPolicy: {
    shagunShriGiftCommissionPercent: 0;
    thirdPartyFeeDisclosureLabel: string;
    feeBearingPartyLabel: string;
    settlementTimingDisclosureLabel: string;
  };
  updatedAtIso: string;
  updatedByAdminEmail: string;
}

export const DEFAULT_PAYMENT_MODE_GOVERNANCE_CONFIG: PaymentModeGovernanceConfig = {
  activeGiftingMode: 'direct_upi_mode',
  selectedProviderAdapterId: 'mock_sandbox_adapter',
  developmentSimulationEnabled: true,
  globalPaymentSuspended: false,
  globalSuspensionReason: '',
  celebrationGiftingSuspensionById: {},
  liveProductionPaymentsEnabled: false,
  productionActivationLockoutActive: true,
  feeTransparencyPolicy: {
    shagunShriGiftCommissionPercent: 0,
    thirdPartyFeeDisclosureLabel:
      'Third-party payment provider charges & applicable taxes: TBD (Not yet finalised; 0% ShagunShri platform commission).',
    feeBearingPartyLabel:
      'ShagunShri Commission: ₹0. Any future third-party gateway fee allocation will be disclosed transparently prior to production activation.',
    settlementTimingDisclosureLabel:
      'Direct UPI Mode: Instant bank-to-bank per NPCI rules. Third-Party Verified Mode: Simulated settlement preview (T+1 / provider settlement cycle TBD).',
  },
  updatedAtIso: '2026-11-29T00:00:00.000Z',
  updatedByAdminEmail: 'adityaa.451485@gmail.com',
};

// ============================================================================
// 2. ALLOWED STATE MACHINE TRANSITIONS (SECTION 7)
// ============================================================================

const ALLOWED_LIFECYCLE_TRANSITIONS: Record<PaymentLifecycleState, PaymentLifecycleState[]> = {
  created: ['awaiting_payment', 'cancelled', 'expired'],
  awaiting_payment: [
    'pending_verification',
    'verified',
    'failed',
    'expired',
    'cancelled',
    'reconciliation_required',
  ],
  pending_verification: [
    'verified',
    'failed',
    'expired',
    'cancelled',
    'duplicate_notification',
    'reconciliation_required',
  ],
  verified: ['duplicate_notification', 'reconciliation_required'],
  failed: ['reconciliation_required'],
  expired: ['reconciliation_required'],
  cancelled: ['reconciliation_required'],
  duplicate_notification: ['verified', 'reconciliation_required'],
  reconciliation_required: ['verified', 'failed', 'cancelled'],
};

export function canTransitionPaymentLifecycleState(
  fromState: PaymentLifecycleState,
  toState: PaymentLifecycleState
): boolean {
  if (fromState === toState) return true;
  return (ALLOWED_LIFECYCLE_TRANSITIONS[fromState] || []).includes(toState);
}

// ============================================================================
// 3. DETERMINISTIC SVG DEMO QR GENERATOR & FEE TRANSPARENCY BUILDER
// ============================================================================

export function buildSimulatedDynamicQrSvgDataUrl(params: {
  qrReferenceId: string;
  recipientUpiId: string;
  amountInr: number;
  giftingMode: GiftingExecutionMode;
}): string {
  const modeLabel =
    params.giftingMode === 'third_party_verified_mode'
      ? 'PROVIDER DYNAMIC QR DEMO'
      : 'DIRECT UPI AMOUNT QR DEMO';
  const accentColor =
    params.giftingMode === 'third_party_verified_mode' ? '#1E3A8A' : '#782F40';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240">
    <rect width="240" height="240" rx="16" fill="#FAF7F2" stroke="${accentColor}" stroke-width="4"/>
    <rect x="14" y="14" width="212" height="22" rx="6" fill="${accentColor}"/>
    <text x="120" y="29" text-anchor="middle" fill="#FFFFFF" font-family="monospace" font-size="10" font-weight="bold">${modeLabel}</text>
    <!-- Corner Finder Patterns -->
    <rect x="28" y="46" width="44" height="44" rx="4" fill="none" stroke="#262626" stroke-width="5"/>
    <rect x="40" y="58" width="20" height="20" fill="${accentColor}"/>
    <rect x="168" y="46" width="44" height="44" rx="4" fill="none" stroke="#262626" stroke-width="5"/>
    <rect x="180" y="58" width="20" height="20" fill="${accentColor}"/>
    <rect x="28" y="146" width="44" height="44" rx="4" fill="none" stroke="#262626" stroke-width="5"/>
    <rect x="40" y="158" width="20" height="20" fill="${accentColor}"/>
    <!-- Simulated Data Matrix Modules -->
    <rect x="86" y="50" width="12" height="12" fill="#262626"/>
    <rect x="106" y="50" width="12" height="12" fill="${accentColor}"/>
    <rect x="126" y="50" width="12" height="12" fill="#262626"/>
    <rect x="86" y="70" width="12" height="12" fill="${accentColor}"/>
    <rect x="116" y="70" width="22" height="12" fill="#262626"/>
    <rect x="82" y="94" width="76" height="42" rx="8" fill="#FFFFFF" stroke="${accentColor}" stroke-width="2"/>
    <text x="120" y="112" text-anchor="middle" fill="${accentColor}" font-family="sans-serif" font-size="12" font-weight="bold">INR ${params.amountInr}</text>
    <text x="120" y="127" text-anchor="middle" fill="#262626" font-family="monospace" font-size="8">SIMULATED · NO REAL PAY</text>
    <rect x="86" y="148" width="14" height="14" fill="#262626"/>
    <rect x="108" y="148" width="24" height="14" fill="${accentColor}"/>
    <rect x="142" y="148" width="14" height="14" fill="#262626"/>
    <rect x="168" y="148" width="14" height="14" fill="${accentColor}"/>
    <rect x="192" y="148" width="16" height="14" fill="#262626"/>
    <rect x="86" y="172" width="32" height="14" fill="#262626"/>
    <rect x="128" y="172" width="18" height="14" fill="${accentColor}"/>
    <rect x="156" y="172" width="52" height="14" fill="#262626"/>
    <text x="120" y="210" text-anchor="middle" fill="#262626" font-family="monospace" font-size="8.5">${params.qrReferenceId.slice(0, 26)}</text>
    <text x="120" y="224" text-anchor="middle" fill="${accentColor}" font-family="sans-serif" font-size="8" font-weight="bold">0% SHAGUNSHRI COMMISSION</text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function buildTransactionFeeTransparencySpec(
  amountInr: number,
  giftingMode: GiftingExecutionMode
): TransactionFeeTransparencySpec {
  const safeInr = Math.max(1, Math.round(Number(amountInr) || 0));
  const amountPaise = safeInr * 100;

  if (giftingMode === 'direct_upi_mode') {
    return {
      shagunShriCommissionPercent: 0,
      shagunShriCommissionBps: 0,
      shagunShriCommissionPaise: 0,
      providerTransactionChargePolicy: 'direct_upi_standard_npci_rules',
      providerTransactionChargesPaise: 0,
      applicableTaxesPaise: 0,
      feeBearingParty: 'not_applicable_0_platform_commission',
      grossContributionAmountPaise: amountPaise,
      grossContributionAmountInr: safeInr,
      estimatedRecipientSettlementPaise: amountPaise,
      estimatedRecipientSettlementInr: safeInr,
      settlementTimingLabel: 'Direct Recipient UPI Account (Manual Host Bahi-Khata Verification)',
      transparencyNotice:
        'ShagunShri charges 0% gift commission. In Direct UPI Mode, 100% of the contribution is addressed directly to the host’s locked UPI ID and requires host verification in Digital Bahi-Khata.',
    };
  }

  return {
    shagunShriCommissionPercent: 0,
    shagunShriCommissionBps: 0,
    shagunShriCommissionPaise: 0,
    providerTransactionChargePolicy: 'third_party_provider_charges_tbd',
    providerTransactionChargesPaise: null, // Explicitly TBD — never invent provider pricing
    applicableTaxesPaise: null,
    feeBearingParty: 'tbd_pending_provider_selection',
    grossContributionAmountPaise: amountPaise,
    grossContributionAmountInr: safeInr,
    estimatedRecipientSettlementPaise: amountPaise,
    estimatedRecipientSettlementInr: safeInr,
    settlementTimingLabel: 'Simulated Provider Settlement Preview (Provider Schedule TBD Pre-Launch)',
    transparencyNotice:
      'ShagunShri charges 0% platform commission. Third-party payment provider processing charges, GST on provider fees, fee-bearing party, and settlement schedules are TBD pending final provider selection and will never be assumed or hidden.',
  };
}

// ============================================================================
// 4. CELEBRATION GIFTING AVAILABILITY & FAIL-CLOSED SECURITY GATE (SECTIONS 4, 10, 12)
// ============================================================================

export interface GiftingAvailabilityEvaluation {
  isGiftingAllowed: boolean;
  blockCode:
    | 'ALLOWED_SIMULATION_ONLY'
    | 'BLOCKED_GLOBAL_PAYMENT_SUSPENDED'
    | 'BLOCKED_CELEBRATION_GIFTING_SUSPENDED'
    | 'BLOCKED_POST_CELEBRATION_CLOSED'
    | 'BLOCKED_SECURE_QR_UNVERIFIED_OR_FROZEN'
    | 'BLOCKED_SIMULATION_DISABLED';
  blockReasonTitle: string;
  blockReasonDetail: string;
  activeGiftingMode: GiftingExecutionMode;
  activeProviderAdapter: ProviderAvailabilityStatusSpec;
  lockedRecipientRef: RecipientConfigurationReference | null;
}

export function evaluateCelebrationGiftingAvailability(params: {
  wedding: DemoWeddingData;
  secureQrState?: SecureQrConfigState | null;
  secureQrFetchStatus?: 'idle' | 'loading' | 'verified' | 'error';
  governanceConfig: PaymentModeGovernanceConfig;
}): GiftingAvailabilityEvaluation {
  const { wedding, secureQrState, secureQrFetchStatus, governanceConfig } = params;
  const weddingId = wedding.id || 'wedding_aarav_ananya';
  const adapter =
    PAYMENT_PROVIDER_ADAPTER_REGISTRY.find(
      (a) => a.adapterId === governanceConfig.selectedProviderAdapterId
    ) || PAYMENT_PROVIDER_ADAPTER_REGISTRY[0];

  // 1. Check Global Payment Suspension (Super Admin Section 4)
  if (governanceConfig.globalPaymentSuspended) {
    return {
      isGiftingAllowed: false,
      blockCode: 'BLOCKED_GLOBAL_PAYMENT_SUSPENDED',
      blockReasonTitle: 'Digital Gifting Globally Paused by Platform Governance',
      blockReasonDetail:
        governanceConfig.globalSuspensionReason ||
        'All digital gifting simulations are temporarily paused by ShagunShri Super Admin.',
      activeGiftingMode: governanceConfig.activeGiftingMode,
      activeProviderAdapter: adapter,
      lockedRecipientRef: null,
    };
  }

  // 2. Check Celebration-Level Gifting Suspension (Super Admin Section 4)
  const celebSuspension = governanceConfig.celebrationGiftingSuspensionById?.[weddingId];
  if (celebSuspension?.suspended) {
    return {
      isGiftingAllowed: false,
      blockCode: 'BLOCKED_CELEBRATION_GIFTING_SUSPENDED',
      blockReasonTitle: 'Gifting Paused for This Celebration',
      blockReasonDetail:
        celebSuspension.reason ||
        'Digital gifting has been suspended for this celebration by administrative security review.',
      activeGiftingMode: governanceConfig.activeGiftingMode,
      activeProviderAdapter: adapter,
      lockedRecipientRef: null,
    };
  }

  // 3. Check Post-Celebration Mode Gifting Closure (Section 12)
  const postMode = wedding.themeConfig?.postCelebrationMode;
  if (postMode?.enabled && postMode?.closeGifting) {
    return {
      isGiftingAllowed: false,
      blockCode: 'BLOCKED_POST_CELEBRATION_CLOSED',
      blockReasonTitle: 'Digital Gifting Closed by Host Family (Post-Celebration Mode)',
      blockReasonDetail:
        'The celebration has concluded and the host family has closed digital gifting while keeping the Memories Book and Guestbook open.',
      activeGiftingMode: governanceConfig.activeGiftingMode,
      activeProviderAdapter: adapter,
      lockedRecipientRef: null,
    };
  }

  // 4. Check Secure QR Lock & Emergency Gifting Freeze (Section 10 — Fail-Closed)
  const isQrVerified =
    secureQrFetchStatus === 'verified' &&
    Boolean(secureQrState) &&
    !secureQrState?.giftingFrozen &&
    secureQrState?.lockStatus === 'locked_active' &&
    Boolean(secureQrState?.activeConfig?.upiId);

  if (!isQrVerified || !secureQrState?.activeConfig) {
    return {
      isGiftingAllowed: false,
      blockCode: 'BLOCKED_SECURE_QR_UNVERIFIED_OR_FROZEN',
      blockReasonTitle: 'Digital Gifting Paused by Secure QR Lock',
      blockReasonDetail:
        secureQrState?.freezeReason ||
        'Recipient UPI configuration is frozen, under 24-hour replacement cooling, or awaiting live security verification. Payment provider selection never bypasses Secure QR Lock.',
      activeGiftingMode: governanceConfig.activeGiftingMode,
      activeProviderAdapter: adapter,
      lockedRecipientRef: null,
    };
  }

  // 5. Check Development Simulation Enabled
  if (!governanceConfig.developmentSimulationEnabled) {
    return {
      isGiftingAllowed: false,
      blockCode: 'BLOCKED_SIMULATION_DISABLED',
      blockReasonTitle: 'Development Gifting Simulation Disabled',
      blockReasonDetail:
        'Real payments are locked out during development and simulation mode is currently turned off in Super Admin Payment Configuration.',
      activeGiftingMode: governanceConfig.activeGiftingMode,
      activeProviderAdapter: adapter,
      lockedRecipientRef: null,
    };
  }

  const activeCfg = secureQrState.activeConfig;
  const lockedRecipientRef: RecipientConfigurationReference = {
    celebrationId: weddingId,
    coupleOrHonoreeNames: wedding.coupleNames,
    lockedConfigVersion: activeCfg.version,
    lockedConfigHash:
      activeCfg.configHash ||
      computeRecipientConfigHashClient(activeCfg.upiId, activeCfg.recipientName),
    recipientName: activeCfg.recipientName,
    recipientUpiId: activeCfg.upiId,
    secureQrLockStatus: secureQrState.lockStatus,
    giftingFrozen: Boolean(secureQrState.giftingFrozen),
  };

  return {
    isGiftingAllowed: true,
    blockCode: 'ALLOWED_SIMULATION_ONLY',
    blockReasonTitle: 'Isolated Development Gifting Simulation Ready',
    blockReasonDetail:
      'Protected by Secure QR Lock. Real payment collection remains strictly disabled.',
    activeGiftingMode: governanceConfig.activeGiftingMode,
    activeProviderAdapter: adapter,
    lockedRecipientRef,
  };
}

// ============================================================================
// 5. ABSTRACT PAYMENT PROVIDER ADAPTER INTERFACE & MOCK SANDBOX ADAPTER
// ============================================================================

export interface CreateSimulatedPaymentRequestInput {
  wedding: DemoWeddingData;
  secureQrState: SecureQrConfigState;
  secureQrFetchStatus: 'idle' | 'loading' | 'verified' | 'error';
  governanceConfig: PaymentModeGovernanceConfig;
  giftingModeOverride?: GiftingExecutionMode;
  giftCategory: CommonBahiKhataGiftCategory;
  goal?: WishlistGoal | null;
  amountInr: number;
  contributorDisplayName: string;
  contributorRelation: string;
  isAnonymous: boolean;
  blessingMessage: string;
  nowMs?: number;
}

export interface AbstractPaymentProviderAdapter {
  readonly adapterId: PaymentProviderAdapterId;
  readonly displayName: string;
  readonly isLivePaymentCapable: false;

  createPaymentRequest(
    input: CreateSimulatedPaymentRequestInput
  ): {
    success: boolean;
    error?: string;
    request?: ProviderIndependentPaymentRequest;
  };

  markGuestReportedPayment(params: {
    request: ProviderIndependentPaymentRequest;
    guestProvidedUtr?: string;
    nowMs?: number;
  }): {
    success: boolean;
    error?: string;
    updatedRequest: ProviderIndependentPaymentRequest;
  };

  transitionLifecycleState(params: {
    request: ProviderIndependentPaymentRequest;
    targetState: PaymentLifecycleState;
    reason?: string;
    nowMs?: number;
  }): {
    success: boolean;
    error?: string;
    updatedRequest: ProviderIndependentPaymentRequest;
  };

  processProviderWebhookNotification(params: {
    event: SimulatedProviderWebhookEvent;
    existingRequests: ProviderIndependentPaymentRequest[];
    processedEventIds: Set<string>;
    confirmedUtrsInCelebration: Set<string>;
    nowMs?: number;
  }): ProviderWebhookProcessResult;
}

export class MockSandboxPaymentAdapter implements AbstractPaymentProviderAdapter {
  readonly adapterId: PaymentProviderAdapterId = 'mock_sandbox_adapter';
  readonly displayName = 'ShagunShri Isolated Mock Payment Adapter (Development Sandbox)';
  readonly isLivePaymentCapable = false as const;

  createPaymentRequest(input: CreateSimulatedPaymentRequestInput): {
    success: boolean;
    error?: string;
    request?: ProviderIndependentPaymentRequest;
  } {
    const availability = evaluateCelebrationGiftingAvailability({
      wedding: input.wedding,
      secureQrState: input.secureQrState,
      secureQrFetchStatus: input.secureQrFetchStatus,
      governanceConfig: input.governanceConfig,
    });

    if (!availability.isGiftingAllowed || !availability.lockedRecipientRef) {
      return {
        success: false,
        error: `${availability.blockReasonTitle}: ${availability.blockReasonDetail}`,
      };
    }

    const safeAmountInr = Math.max(1, Math.round(Number(input.amountInr) || 0));
    if (safeAmountInr <= 0 || safeAmountInr > 1000000) {
      return {
        success: false,
        error: 'Contribution amount must be between ₹1 and ₹10,00,000.',
      };
    }

    const nowMs = input.nowMs ?? Date.now();
    const createdAtIso = new Date(nowMs).toISOString();
    // Dynamic payment requests expire in 15 minutes
    const expiresAtIso = new Date(nowMs + 15 * 60 * 1000).toISOString();
    const giftingMode = input.giftingModeOverride || input.governanceConfig.activeGiftingMode;
    const weddingId = input.wedding.id || 'wedding_aarav_ananya';
    const randSuffix = Math.random().toString(36).slice(2, 8).toUpperCase();
    const paymentRequestId = `PREQ-${nowMs}-${randSuffix}`;
    const providerOrderReference = `ORD-${
      giftingMode === 'third_party_verified_mode' ? '3PV' : 'DUPI'
    }-${randSuffix}`;
    const qrReferenceId = `QR-${giftingMode === 'third_party_verified_mode' ? 'DYN' : 'DIR'}-${randSuffix}`;
    const idempotencyKey = `IDEMP-${weddingId}-${paymentRequestId}`;

    const lockedRef = availability.lockedRecipientRef;
    const isDirectShagun = input.giftCategory === 'direct_shagun' || !input.goal;
    const goalId = isDirectShagun ? 'direct-upi-shagun' : input.goal!.id;
    const goalTitle = isDirectShagun
      ? 'Direct Shagun Blessing'
      : input.goal!.title;

    // Phase 7 Section 2 Corrective Requirement:
    // Ensure all simulated QR codes are strictly non-payable and NEVER generate a functional
    // payment QR (`upi://pay?pa=...`) using actual recipient information during development.
    const upiUriPayload = `shagunshri-sim-nonpayable://demo-qr?configHash=${encodeURIComponent(
      lockedRef.lockedConfigHash
    )}&orderRef=${encodeURIComponent(providerOrderReference)}&amountInr=${safeAmountInr}&currency=INR&payable=false`;

    const qrSvgDataUrl = buildSimulatedDynamicQrSvgDataUrl({
      qrReferenceId,
      recipientUpiId: `LOCKED-HASH-${lockedRef.lockedConfigHash.slice(0, 12)}`,
      amountInr: safeAmountInr,
      giftingMode,
    });

    const dynamicQrMetadata: DynamicQrMetadataSpec = {
      qrReferenceId,
      qrMode:
        giftingMode === 'third_party_verified_mode'
          ? 'provider_dynamic_qr_demo'
          : 'direct_upi_amount_specific_demo',
      paymentRequestId,
      celebrationId: weddingId,
      lockedRecipientUpiId: lockedRef.recipientUpiId,
      lockedRecipientName: lockedRef.recipientName,
      lockedConfigVersion: lockedRef.lockedConfigVersion,
      lockedConfigHash: lockedRef.lockedConfigHash,
      amountInr: safeAmountInr,
      amountPaise: safeAmountInr * 100,
      currency: 'INR',
      upiUriPayload,
      qrSvgDataUrl,
      generatedAtIso: createdAtIso,
      expiresAtIso,
      isRealPaymentCollectable: false,
      watermarkNotice:
        giftingMode === 'third_party_verified_mode'
          ? 'SIMULATED PROVIDER DYNAMIC QR · NO REAL MONEY COLLECTED'
          : 'SIMULATED DIRECT UPI AMOUNT QR · HOST VERIFICATION REQUIRED',
    };

    const feeTransparency = buildTransactionFeeTransparencySpec(safeAmountInr, giftingMode);

    const request: ProviderIndependentPaymentRequest = {
      paymentRequestId,
      idempotencyKey,
      providerOrderReference,
      celebrationId: weddingId,
      celebrationCategory: input.wedding.celebrationCategory || 'wedding',
      giftingMode,
      providerAdapterId:
        giftingMode === 'direct_upi_mode'
          ? 'direct_upi_manual_adapter'
          : input.governanceConfig.selectedProviderAdapterId,
      giftCategory: isDirectShagun ? 'direct_shagun' : 'gift_wishlist',
      goalId,
      goalTitle,
      contributorDisplayName:
        (input.contributorDisplayName || '').trim() || 'Celebration Well-Wisher',
      contributorRelation: (input.contributorRelation || '').trim() || 'Family & Friends',
      isAnonymous: Boolean(input.isAnonymous),
      blessingMessage:
        (input.blessingMessage || '').trim() ||
        'Sent with warm blessings and best wishes!',
      amountInr: safeAmountInr,
      amountPaise: safeAmountInr * 100,
      currency: 'INR',
      recipientConfigRef: lockedRef,
      dynamicQrMetadata,
      feeTransparency,
      lifecycleState: 'awaiting_payment',
      settlementState:
        giftingMode === 'direct_upi_mode'
          ? 'not_applicable_direct_upi'
          : 'simulated_unsettled',
      verificationSource: 'unverified_guest_report',
      duplicateAttemptCount: 0,
      createdAtIso,
      updatedAtIso: createdAtIso,
      expiresAtIso,
      persistenceMode: 'client_repository_simulation',
      isSimulatedDevelopmentRecord: true,
    };

    return {
      success: true,
      request,
    };
  }

  /**
   * Section 7 Critical Rule:
   * A guest clicking an "I Have Paid" button must NEVER automatically create a verified payment!
   * It transitions the request strictly to `'pending_verification'`.
   */
  markGuestReportedPayment(params: {
    request: ProviderIndependentPaymentRequest;
    guestProvidedUtr?: string;
    nowMs?: number;
  }): {
    success: boolean;
    error?: string;
    updatedRequest: ProviderIndependentPaymentRequest;
  } {
    const { request, guestProvidedUtr } = params;
    const nowMs = params.nowMs ?? Date.now();
    const nowIso = new Date(nowMs).toISOString();

    if (new Date(request.expiresAtIso).getTime() < nowMs && request.lifecycleState === 'awaiting_payment') {
      return {
        success: false,
        error: 'This payment request has expired. Please generate a fresh QR payment request.',
        updatedRequest: {
          ...request,
          lifecycleState: 'expired',
          statusReason: 'Payment request window expired before guest submission.',
          updatedAtIso: nowIso,
        },
      };
    }

    if (!canTransitionPaymentLifecycleState(request.lifecycleState, 'pending_verification')) {
      return {
        success: false,
        error: `Cannot mark guest-reported payment from current state "${request.lifecycleState}".`,
        updatedRequest: request,
      };
    }

    const cleanUtr =
      (guestProvidedUtr || '').trim().toUpperCase() ||
      `UTR${Math.floor(400000000000 + Math.random() * 599999999999)}`;

    const updatedRequest: ProviderIndependentPaymentRequest = {
      ...request,
      upiTransactionRef: cleanUtr,
      lifecycleState: 'pending_verification',
      verificationSource: 'unverified_guest_report',
      statusReason:
        'Guest clicked "I Have Paid" (Unverified self-report). Awaiting host manual verification in Digital Bahi-Khata or verified provider notification.',
      updatedAtIso: nowIso,
    };

    return {
      success: true,
      updatedRequest,
    };
  }

  transitionLifecycleState(params: {
    request: ProviderIndependentPaymentRequest;
    targetState: PaymentLifecycleState;
    reason?: string;
    nowMs?: number;
  }): {
    success: boolean;
    error?: string;
    updatedRequest: ProviderIndependentPaymentRequest;
  } {
    const { request, targetState, reason } = params;
    const nowIso = new Date(params.nowMs ?? Date.now()).toISOString();

    if (!canTransitionPaymentLifecycleState(request.lifecycleState, targetState)) {
      return {
        success: false,
        error: `Invalid payment lifecycle transition from "${request.lifecycleState}" to "${targetState}".`,
        updatedRequest: request,
      };
    }

    const updatedRequest: ProviderIndependentPaymentRequest = {
      ...request,
      lifecycleState: targetState,
      statusReason: reason || `Transitioned to ${targetState} in development state machine.`,
      updatedAtIso: nowIso,
      confirmedAtIso: targetState === 'verified' ? nowIso : request.confirmedAtIso,
      settlementState:
        targetState === 'verified' && request.giftingMode === 'third_party_verified_mode'
          ? 'simulated_settlement_scheduled'
          : targetState === 'reconciliation_required'
          ? 'reconciliation_hold'
          : request.settlementState,
    };

    return {
      success: true,
      updatedRequest,
    };
  }

  /**
   * Section 8: Future Automatic Confirmation Readiness & Synthetic Event Validator
   * Validates:
   * - Duplicate event handling & repeated notification delivery
   * - Incorrect amount rejection
   * - Incorrect recipient rejection
   * - Unknown payment reference rejection
   * - Wrong currency rejection
   * - Cross-celebration notification rejection
   * - Delayed notifications (after expiry)
   * - Conflicting payment statuses
   */
  processProviderWebhookNotification(params: {
    event: SimulatedProviderWebhookEvent;
    existingRequests: ProviderIndependentPaymentRequest[];
    processedEventIds: Set<string>;
    confirmedUtrsInCelebration: Set<string>;
    nowMs?: number;
  }): ProviderWebhookProcessResult {
    const { event, existingRequests, processedEventIds, confirmedUtrsInCelebration } = params;
    const nowMs = params.nowMs ?? Date.now();
    const nowIso = new Date(nowMs).toISOString();

    // 1. Unknown payment reference rejection
    const targetRequest = existingRequests.find(
      (r) => r.paymentRequestId === event.paymentRequestId
    );
    if (!targetRequest) {
      return {
        accepted: false,
        isIdempotentDuplicate: false,
        rejectionCode: 'UNKNOWN_PAYMENT_REFERENCE',
        resultingState: 'reconciliation_required',
        shouldCreditBahiKhataAndWishlist: false,
        summaryMessage: `Rejected notification ${event.eventId}: Unknown paymentRequestId "${event.paymentRequestId}".`,
      };
    }

    const previousState = targetRequest.lifecycleState;

    // 2. Repeated / Duplicate event ID delivery (Idempotent No-Op)
    // Phase 7 Section 2 Corrective Requirement:
    // Ensure duplicate notifications are idempotent no-ops and NEVER downgrade verified payments!
    if (
      processedEventIds.has(event.eventId) ||
      (targetRequest.lifecycleState === 'verified' &&
        event.eventType === 'payment.verified' &&
        targetRequest.providerTransactionReference === event.providerTransactionReference)
    ) {
      const preservedLifecycleState: PaymentLifecycleState =
        previousState === 'verified' ? 'verified' : 'duplicate_notification';
      const updatedDuplicateReq: ProviderIndependentPaymentRequest = {
        ...targetRequest,
        lifecycleState: preservedLifecycleState,
        duplicateAttemptCount: targetRequest.duplicateAttemptCount + 1,
        statusReason: `Duplicate notification (${event.eventId}, attempt #${event.deliveryAttemptNumber}) safely ignored as idempotent no-op. Verified state preserved; Wishlist & Bahi-Khata were not incremented again.`,
        updatedAtIso: nowIso,
      };
      return {
        accepted: false,
        isIdempotentDuplicate: true,
        rejectionCode: 'DUPLICATE_EVENT_IDEMPOTENT_NOOP',
        previousState,
        resultingState: preservedLifecycleState,
        shouldCreditBahiKhataAndWishlist: false,
        summaryMessage: `Duplicate notification ${event.eventId} detected (idempotent no-op). Preserved state "${preservedLifecycleState}" and prevented double-crediting of ₹${targetRequest.amountInr}.`,
        updatedRequest: updatedDuplicateReq,
      };
    }

    // 3. Cross-celebration notification rejection
    if (event.celebrationId !== targetRequest.celebrationId) {
      const updatedReq: ProviderIndependentPaymentRequest = {
        ...targetRequest,
        lifecycleState: 'reconciliation_required',
        settlementState: 'reconciliation_hold',
        reconciliationNote: `Cross-celebration webhook mismatch: event celebration "${event.celebrationId}" != request celebration "${targetRequest.celebrationId}".`,
        updatedAtIso: nowIso,
      };
      return {
        accepted: false,
        isIdempotentDuplicate: false,
        rejectionCode: 'CROSS_CELEBRATION_MISMATCH_REJECTED',
        previousState,
        resultingState: 'reconciliation_required',
        shouldCreditBahiKhataAndWishlist: false,
        summaryMessage: `Rejected cross-celebration notification: event targeted "${event.celebrationId}" instead of "${targetRequest.celebrationId}".`,
        updatedRequest: updatedReq,
      };
    }

    // 4. Wrong currency rejection
    if ((event.currency || '').toUpperCase() !== 'INR') {
      const updatedReq: ProviderIndependentPaymentRequest = {
        ...targetRequest,
        lifecycleState: 'reconciliation_required',
        settlementState: 'reconciliation_hold',
        reconciliationNote: `Unsupported currency "${event.currency}". Only INR is accepted.`,
        updatedAtIso: nowIso,
      };
      return {
        accepted: false,
        isIdempotentDuplicate: false,
        rejectionCode: 'WRONG_CURRENCY_REJECTED',
        previousState,
        resultingState: 'reconciliation_required',
        shouldCreditBahiKhataAndWishlist: false,
        summaryMessage: `Rejected notification with wrong currency "${event.currency}" (expected INR).`,
        updatedRequest: updatedReq,
      };
    }

    // 5. Incorrect recipient configuration hash rejection (Secure QR Lock binding)
    if (event.recipientConfigHash !== targetRequest.recipientConfigRef.lockedConfigHash) {
      const updatedReq: ProviderIndependentPaymentRequest = {
        ...targetRequest,
        lifecycleState: 'reconciliation_required',
        settlementState: 'reconciliation_hold',
        reconciliationNote: `Recipient config hash mismatch: webhook hash "${event.recipientConfigHash}" does not match Secure QR Lock hash "${targetRequest.recipientConfigRef.lockedConfigHash}".`,
        updatedAtIso: nowIso,
      };
      return {
        accepted: false,
        isIdempotentDuplicate: false,
        rejectionCode: 'INCORRECT_RECIPIENT_HASH_REJECTED',
        previousState,
        resultingState: 'reconciliation_required',
        shouldCreditBahiKhataAndWishlist: false,
        summaryMessage: `Rejected notification: Recipient UPI config hash mismatch against Secure QR Lock.`,
        updatedRequest: updatedReq,
      };
    }

    // 6. Incorrect amount rejection
    if (event.amountPaise !== targetRequest.amountPaise) {
      const updatedReq: ProviderIndependentPaymentRequest = {
        ...targetRequest,
        lifecycleState: 'reconciliation_required',
        settlementState: 'reconciliation_hold',
        reconciliationNote: `Amount mismatch: webhook reported ${event.amountPaise} paise, expected ${targetRequest.amountPaise} paise.`,
        updatedAtIso: nowIso,
      };
      return {
        accepted: false,
        isIdempotentDuplicate: false,
        rejectionCode: 'INCORRECT_AMOUNT_REJECTED',
        previousState,
        resultingState: 'reconciliation_required',
        shouldCreditBahiKhataAndWishlist: false,
        summaryMessage: `Rejected notification: Amount mismatch (reported ₹${(
          event.amountPaise / 100
        ).toFixed(2)}, expected ₹${targetRequest.amountInr}). Flagged for reconciliation.`,
        updatedRequest: updatedReq,
      };
    }

    // 7. Duplicate UTR across another already-confirmed contribution in the celebration
    const normalizedUtr = (event.upiUtrReference || '').trim().toUpperCase();
    if (
      normalizedUtr &&
      confirmedUtrsInCelebration.has(normalizedUtr) &&
      targetRequest.lifecycleState !== 'verified'
    ) {
      const updatedReq: ProviderIndependentPaymentRequest = {
        ...targetRequest,
        duplicateAttemptCount: targetRequest.duplicateAttemptCount + 1,
        lifecycleState: 'duplicate_notification',
        settlementState: 'reconciliation_hold',
        reconciliationNote: `UTR "${normalizedUtr}" is already confirmed on another contribution. Prevented duplicate funding.`,
        updatedAtIso: nowIso,
      };
      return {
        accepted: false,
        isIdempotentDuplicate: true,
        rejectionCode: 'DUPLICATE_UTR_ACROSS_REQUESTS',
        previousState,
        resultingState: 'duplicate_notification',
        shouldCreditBahiKhataAndWishlist: false,
        summaryMessage: `Blocked duplicate UTR "${normalizedUtr}" already used on another contribution.`,
        updatedRequest: updatedReq,
      };
    }

    // 8. Delayed notification arriving after request expiry
    const isExpired =
      targetRequest.lifecycleState === 'expired' ||
      event.eventType === 'payment.delayed_notification' ||
      new Date(targetRequest.expiresAtIso).getTime() < new Date(event.occurredAtIso).getTime();

    if (isExpired && event.eventType !== 'payment.expired') {
      const updatedReq: ProviderIndependentPaymentRequest = {
        ...targetRequest,
        lifecycleState: 'reconciliation_required',
        settlementState: 'reconciliation_hold',
        reconciliationNote: `Delayed payment notification arrived after payment request expiry (${targetRequest.expiresAtIso}). Held for manual host/provider reconciliation.`,
        updatedAtIso: nowIso,
      };
      return {
        accepted: false,
        isIdempotentDuplicate: false,
        rejectionCode: 'DELAYED_AFTER_EXPIRY_RECONCILIATION_REQUIRED',
        previousState,
        resultingState: 'reconciliation_required',
        shouldCreditBahiKhataAndWishlist: false,
        summaryMessage: `Delayed notification arrived after expiry. Transitioned to Reconciliation Required.`,
        updatedRequest: updatedReq,
      };
    }

    // 9. Conflicting payment statuses (e.g. failure after verified, or verified after cancelled/failed)
    const isConflictingStatus =
      event.eventType === 'payment.conflicting_status' ||
      (targetRequest.lifecycleState === 'verified' && event.eventType === 'payment.failed') ||
      ((targetRequest.lifecycleState === 'cancelled' || targetRequest.lifecycleState === 'failed') &&
        event.eventType === 'payment.verified');

    if (isConflictingStatus) {
      const updatedReq: ProviderIndependentPaymentRequest = {
        ...targetRequest,
        lifecycleState: 'reconciliation_required',
        settlementState: 'reconciliation_hold',
        reconciliationNote: `Conflicting payment status event "${event.eventType}" received while request was in terminal state "${targetRequest.lifecycleState}".`,
        updatedAtIso: nowIso,
      };
      return {
        accepted: false,
        isIdempotentDuplicate: false,
        rejectionCode: 'CONFLICTING_TERMINAL_STATE_RECONCILIATION_REQUIRED',
        previousState,
        resultingState: 'reconciliation_required',
        shouldCreditBahiKhataAndWishlist: false,
        summaryMessage: `Conflicting payment status ("${event.eventType}" after "${targetRequest.lifecycleState}"). Flagged for reconciliation.`,
        updatedRequest: updatedReq,
      };
    }

    // Handle explicit failure or expiry events
    if (event.eventType === 'payment.failed') {
      const updatedReq: ProviderIndependentPaymentRequest = {
        ...targetRequest,
        lifecycleState: 'failed',
        statusReason: 'Simulated provider notification reported payment failure.',
        updatedAtIso: nowIso,
      };
      return {
        accepted: true,
        isIdempotentDuplicate: false,
        rejectionCode: 'NONE_ACCEPTED',
        previousState,
        resultingState: 'failed',
        shouldCreditBahiKhataAndWishlist: false,
        summaryMessage: `Payment request ${targetRequest.paymentRequestId} marked as Failed.`,
        updatedRequest: updatedReq,
      };
    }

    if (event.eventType === 'payment.expired') {
      const updatedReq: ProviderIndependentPaymentRequest = {
        ...targetRequest,
        lifecycleState: 'expired',
        statusReason: 'Simulated provider notification reported QR expiry.',
        updatedAtIso: nowIso,
      };
      return {
        accepted: true,
        isIdempotentDuplicate: false,
        rejectionCode: 'NONE_ACCEPTED',
        previousState,
        resultingState: 'expired',
        shouldCreditBahiKhataAndWishlist: false,
        summaryMessage: `Payment request ${targetRequest.paymentRequestId} marked as Expired.`,
        updatedRequest: updatedReq,
      };
    }

    // Valid `payment.verified` notification!
    processedEventIds.add(event.eventId);
    if (normalizedUtr) {
      confirmedUtrsInCelebration.add(normalizedUtr);
    }

    const updatedVerifiedReq: ProviderIndependentPaymentRequest = {
      ...targetRequest,
      providerTransactionReference: event.providerTransactionReference,
      upiTransactionRef: normalizedUtr || targetRequest.upiTransactionRef,
      lifecycleState: 'verified',
      settlementState:
        targetRequest.giftingMode === 'third_party_verified_mode'
          ? 'simulated_settlement_scheduled'
          : 'not_applicable_direct_upi',
      verificationSource: 'simulated_provider_webhook',
      statusReason:
        'Verified via simulated provider payment notification (Isolated Development Sandbox).',
      confirmedAtIso: nowIso,
      updatedAtIso: nowIso,
    };

    return {
      accepted: true,
      isIdempotentDuplicate: false,
      rejectionCode: 'NONE_ACCEPTED',
      previousState,
      resultingState: 'verified',
      shouldCreditBahiKhataAndWishlist: previousState !== 'verified',
      summaryMessage: `Verified simulated contribution of ₹${targetRequest.amountInr} (${targetRequest.goalTitle}) via provider notification ${event.eventId}.`,
      updatedRequest: updatedVerifiedReq,
    };
  }
}

export const defaultMockSandboxPaymentAdapter = new MockSandboxPaymentAdapter();

// ============================================================================
// 6. SYNTHETIC WEBHOOK SECURITY TEST FIXTURES RUNNER (SECTION 8)
// ============================================================================

export interface SyntheticWebhookSecurityScenarioResult {
  scenarioId: string;
  title: string;
  expectedBehavior: string;
  passed: boolean;
  rejectionCode: WebhookRejectionCode;
  resultingState: PaymentLifecycleState;
  bahiKhataCreditedTimes: number;
  detail: string;
}

/**
 * Runs all 9 mandatory Section 8 synthetic webhook verification fixtures in isolation
 * to prove duplicate protection, amount/recipient/currency/cross-celebration rejection,
 * delayed notification handling, and conflicting status detection.
 */
export function runAllSyntheticWebhookSecurityFixtures(): {
  allPassed: boolean;
  totalScenarios: number;
  passedCount: number;
  results: SyntheticWebhookSecurityScenarioResult[];
} {
  const adapter = new MockSandboxPaymentAdapter();
  const baseNow = 1764400000000;
  const lockedHashA = computeRecipientConfigHashClient(
    'aarav.ananya@okicici',
    'Aarav and Ananya Sharma'
  );

  const buildBaseRequest = (
    idSuffix: string,
    state: PaymentLifecycleState = 'awaiting_payment'
  ): ProviderIndependentPaymentRequest => ({
    paymentRequestId: `PREQ-TEST-${idSuffix}`,
    idempotencyKey: `IDEMP-TEST-${idSuffix}`,
    providerOrderReference: `ORD-TEST-${idSuffix}`,
    celebrationId: 'wedding_aarav_ananya',
    celebrationCategory: 'wedding',
    giftingMode: 'third_party_verified_mode',
    providerAdapterId: 'mock_sandbox_adapter',
    giftCategory: 'gift_wishlist',
    goalId: 'goal-honeymoon',
    goalTitle: 'Amalfi Coast Dream Honeymoon',
    contributorDisplayName: 'Synthetic Test Guest',
    contributorRelation: 'Family Friend',
    isAnonymous: false,
    blessingMessage: 'Synthetic webhook test fixture',
    amountInr: 2101,
    amountPaise: 210100,
    currency: 'INR',
    recipientConfigRef: {
      celebrationId: 'wedding_aarav_ananya',
      coupleOrHonoreeNames: 'Aarav & Ananya',
      lockedConfigVersion: 1,
      lockedConfigHash: lockedHashA,
      recipientName: 'Aarav and Ananya Sharma',
      recipientUpiId: 'aarav.ananya@okicici',
      secureQrLockStatus: 'locked_active',
      giftingFrozen: false,
    },
    dynamicQrMetadata: {
      qrReferenceId: `QR-TEST-${idSuffix}`,
      qrMode: 'provider_dynamic_qr_demo',
      paymentRequestId: `PREQ-TEST-${idSuffix}`,
      celebrationId: 'wedding_aarav_ananya',
      lockedRecipientUpiId: 'aarav.ananya@okicici',
      lockedRecipientName: 'Aarav and Ananya Sharma',
      lockedConfigVersion: 1,
      lockedConfigHash: lockedHashA,
      amountInr: 2101,
      amountPaise: 210100,
      currency: 'INR',
      upiUriPayload: `shagunshri-sim-nonpayable://demo-qr?configHash=${lockedHashA}&orderRef=ORD-TEST-${idSuffix}&amountInr=2101&payable=false`,
      qrSvgDataUrl: '',
      generatedAtIso: new Date(baseNow).toISOString(),
      expiresAtIso: new Date(baseNow + 15 * 60 * 1000).toISOString(),
      isRealPaymentCollectable: false,
      watermarkNotice: 'SIMULATED',
    },
    feeTransparency: buildTransactionFeeTransparencySpec(2101, 'third_party_verified_mode'),
    lifecycleState: state,
    settlementState: 'simulated_unsettled',
    verificationSource: 'unverified_guest_report',
    duplicateAttemptCount: 0,
    createdAtIso: new Date(baseNow).toISOString(),
    updatedAtIso: new Date(baseNow).toISOString(),
    expiresAtIso: new Date(baseNow + 15 * 60 * 1000).toISOString(),
    persistenceMode: 'client_repository_simulation',
    isSimulatedDevelopmentRecord: true,
  });

  const results: SyntheticWebhookSecurityScenarioResult[] = [];

  // Scenario 1: Duplicate event handling
  {
    const processedIds = new Set<string>();
    const confirmedUtrs = new Set<string>();
    const req1 = buildBaseRequest('DUP-1');
    const ev1: SimulatedProviderWebhookEvent = {
      eventId: 'EVT-DUP-001',
      providerAdapterId: 'mock_sandbox_adapter',
      eventType: 'payment.verified',
      paymentRequestId: req1.paymentRequestId,
      providerTransactionReference: 'PTX-001',
      upiUtrReference: 'UTR900001',
      celebrationId: 'wedding_aarav_ananya',
      recipientConfigHash: lockedHashA,
      amountPaise: 210100,
      currency: 'INR',
      occurredAtIso: new Date(baseNow + 60000).toISOString(),
      deliveryAttemptNumber: 1,
      simulatedSignatureHeader: 'sha256=sim_valid',
      isSyntheticTestFixture: true,
    };
    const firstRun = adapter.processProviderWebhookNotification({
      event: ev1,
      existingRequests: [req1],
      processedEventIds: processedIds,
      confirmedUtrsInCelebration: confirmedUtrs,
      nowMs: baseNow + 60000,
    });
    const secondRun = adapter.processProviderWebhookNotification({
      event: { ...ev1, deliveryAttemptNumber: 2 },
      existingRequests: [firstRun.updatedRequest || req1],
      processedEventIds: processedIds,
      confirmedUtrsInCelebration: confirmedUtrs,
      nowMs: baseNow + 65000,
    });
    const credits =
      (firstRun.shouldCreditBahiKhataAndWishlist ? 1 : 0) +
      (secondRun.shouldCreditBahiKhataAndWishlist ? 1 : 0);
    results.push({
      scenarioId: 'fixture_1_duplicate_event',
      title: '1. Duplicate Event ID Handling',
      expectedBehavior: 'First delivery verifies; second identical event ID is rejected as idempotent duplicate (credited exactly once).',
      passed:
        firstRun.accepted &&
        !secondRun.accepted &&
        secondRun.isIdempotentDuplicate &&
        secondRun.resultingState === 'verified' &&
        secondRun.updatedRequest?.lifecycleState === 'verified' &&
        credits === 1,
      rejectionCode: secondRun.rejectionCode,
      resultingState: secondRun.resultingState,
      bahiKhataCreditedTimes: credits,
      detail: secondRun.summaryMessage,
    });
  }

  // Scenario 2: Incorrect amount rejection
  {
    const req2 = buildBaseRequest('AMT-2');
    const res = adapter.processProviderWebhookNotification({
      event: {
        eventId: 'EVT-AMT-002',
        providerAdapterId: 'mock_sandbox_adapter',
        eventType: 'payment.verified',
        paymentRequestId: req2.paymentRequestId,
        providerTransactionReference: 'PTX-002',
        upiUtrReference: 'UTR900002',
        celebrationId: 'wedding_aarav_ananya',
        recipientConfigHash: lockedHashA,
        amountPaise: 50100, // ₹501 instead of ₹2,101
        currency: 'INR',
        occurredAtIso: new Date(baseNow + 60000).toISOString(),
        deliveryAttemptNumber: 1,
        simulatedSignatureHeader: 'sha256=sim_valid',
        isSyntheticTestFixture: true,
      },
      existingRequests: [req2],
      processedEventIds: new Set(),
      confirmedUtrsInCelebration: new Set(),
      nowMs: baseNow + 60000,
    });
    results.push({
      scenarioId: 'fixture_2_incorrect_amount',
      title: '2. Incorrect Amount Rejection',
      expectedBehavior: 'Rejects mismatched paise amount and transitions to reconciliation_required with 0 credits.',
      passed:
        !res.accepted &&
        res.rejectionCode === 'INCORRECT_AMOUNT_REJECTED' &&
        res.resultingState === 'reconciliation_required' &&
        !res.shouldCreditBahiKhataAndWishlist,
      rejectionCode: res.rejectionCode,
      resultingState: res.resultingState,
      bahiKhataCreditedTimes: res.shouldCreditBahiKhataAndWishlist ? 1 : 0,
      detail: res.summaryMessage,
    });
  }

  // Scenario 3: Incorrect recipient rejection
  {
    const req3 = buildBaseRequest('RECIP-3');
    const res = adapter.processProviderWebhookNotification({
      event: {
        eventId: 'EVT-RECIP-003',
        providerAdapterId: 'mock_sandbox_adapter',
        eventType: 'payment.verified',
        paymentRequestId: req3.paymentRequestId,
        providerTransactionReference: 'PTX-003',
        upiUtrReference: 'UTR900003',
        celebrationId: 'wedding_aarav_ananya',
        recipientConfigHash: 'cfg_tampered_attacker_hash',
        amountPaise: 210100,
        currency: 'INR',
        occurredAtIso: new Date(baseNow + 60000).toISOString(),
        deliveryAttemptNumber: 1,
        simulatedSignatureHeader: 'sha256=sim_valid',
        isSyntheticTestFixture: true,
      },
      existingRequests: [req3],
      processedEventIds: new Set(),
      confirmedUtrsInCelebration: new Set(),
      nowMs: baseNow + 60000,
    });
    results.push({
      scenarioId: 'fixture_3_incorrect_recipient',
      title: '3. Incorrect Recipient Hash Rejection',
      expectedBehavior: 'Rejects notification whose recipient config hash does not match Secure QR Lock.',
      passed:
        !res.accepted &&
        res.rejectionCode === 'INCORRECT_RECIPIENT_HASH_REJECTED' &&
        !res.shouldCreditBahiKhataAndWishlist,
      rejectionCode: res.rejectionCode,
      resultingState: res.resultingState,
      bahiKhataCreditedTimes: 0,
      detail: res.summaryMessage,
    });
  }

  // Scenario 4: Unknown payment reference rejection
  {
    const req4 = buildBaseRequest('KNOWN-4');
    const res = adapter.processProviderWebhookNotification({
      event: {
        eventId: 'EVT-UNK-004',
        providerAdapterId: 'mock_sandbox_adapter',
        eventType: 'payment.verified',
        paymentRequestId: 'PREQ-UNKNOWN-NONEXISTENT',
        providerTransactionReference: 'PTX-004',
        upiUtrReference: 'UTR900004',
        celebrationId: 'wedding_aarav_ananya',
        recipientConfigHash: lockedHashA,
        amountPaise: 210100,
        currency: 'INR',
        occurredAtIso: new Date(baseNow + 60000).toISOString(),
        deliveryAttemptNumber: 1,
        simulatedSignatureHeader: 'sha256=sim_valid',
        isSyntheticTestFixture: true,
      },
      existingRequests: [req4],
      processedEventIds: new Set(),
      confirmedUtrsInCelebration: new Set(),
      nowMs: baseNow + 60000,
    });
    results.push({
      scenarioId: 'fixture_4_unknown_reference',
      title: '4. Unknown Payment Reference Rejection',
      expectedBehavior: 'Rejects unrecognised paymentRequestId.',
      passed:
        !res.accepted &&
        res.rejectionCode === 'UNKNOWN_PAYMENT_REFERENCE' &&
        !res.shouldCreditBahiKhataAndWishlist,
      rejectionCode: res.rejectionCode,
      resultingState: res.resultingState,
      bahiKhataCreditedTimes: 0,
      detail: res.summaryMessage,
    });
  }

  // Scenario 5: Wrong currency rejection
  {
    const req5 = buildBaseRequest('CURR-5');
    const res = adapter.processProviderWebhookNotification({
      event: {
        eventId: 'EVT-CURR-005',
        providerAdapterId: 'mock_sandbox_adapter',
        eventType: 'payment.verified',
        paymentRequestId: req5.paymentRequestId,
        providerTransactionReference: 'PTX-005',
        upiUtrReference: 'UTR900005',
        celebrationId: 'wedding_aarav_ananya',
        recipientConfigHash: lockedHashA,
        amountPaise: 210100,
        currency: 'USD',
        occurredAtIso: new Date(baseNow + 60000).toISOString(),
        deliveryAttemptNumber: 1,
        simulatedSignatureHeader: 'sha256=sim_valid',
        isSyntheticTestFixture: true,
      },
      existingRequests: [req5],
      processedEventIds: new Set(),
      confirmedUtrsInCelebration: new Set(),
      nowMs: baseNow + 60000,
    });
    results.push({
      scenarioId: 'fixture_5_wrong_currency',
      title: '5. Wrong Currency Rejection',
      expectedBehavior: 'Rejects non-INR currency notifications.',
      passed:
        !res.accepted &&
        res.rejectionCode === 'WRONG_CURRENCY_REJECTED' &&
        !res.shouldCreditBahiKhataAndWishlist,
      rejectionCode: res.rejectionCode,
      resultingState: res.resultingState,
      bahiKhataCreditedTimes: 0,
      detail: res.summaryMessage,
    });
  }

  // Scenario 6: Cross-celebration notification rejection
  {
    const req6 = buildBaseRequest('CROSS-6');
    const res = adapter.processProviderWebhookNotification({
      event: {
        eventId: 'EVT-CROSS-006',
        providerAdapterId: 'mock_sandbox_adapter',
        eventType: 'payment.verified',
        paymentRequestId: req6.paymentRequestId,
        providerTransactionReference: 'PTX-006',
        upiUtrReference: 'UTR900006',
        celebrationId: 'wedding_kabir_meera', // Different celebration ID
        recipientConfigHash: lockedHashA,
        amountPaise: 210100,
        currency: 'INR',
        occurredAtIso: new Date(baseNow + 60000).toISOString(),
        deliveryAttemptNumber: 1,
        simulatedSignatureHeader: 'sha256=sim_valid',
        isSyntheticTestFixture: true,
      },
      existingRequests: [req6],
      processedEventIds: new Set(),
      confirmedUtrsInCelebration: new Set(),
      nowMs: baseNow + 60000,
    });
    results.push({
      scenarioId: 'fixture_6_cross_celebration',
      title: '6. Cross-Celebration Notification Rejection',
      expectedBehavior: 'Rejects notification attempting to credit a different celebration.',
      passed:
        !res.accepted &&
        res.rejectionCode === 'CROSS_CELEBRATION_MISMATCH_REJECTED' &&
        !res.shouldCreditBahiKhataAndWishlist,
      rejectionCode: res.rejectionCode,
      resultingState: res.resultingState,
      bahiKhataCreditedTimes: 0,
      detail: res.summaryMessage,
    });
  }

  // Scenario 7: Delayed notifications (arriving after QR expiry)
  {
    const req7 = buildBaseRequest('DELAY-7');
    const res = adapter.processProviderWebhookNotification({
      event: {
        eventId: 'EVT-DELAY-007',
        providerAdapterId: 'mock_sandbox_adapter',
        eventType: 'payment.delayed_notification',
        paymentRequestId: req7.paymentRequestId,
        providerTransactionReference: 'PTX-007',
        upiUtrReference: 'UTR900007',
        celebrationId: 'wedding_aarav_ananya',
        recipientConfigHash: lockedHashA,
        amountPaise: 210100,
        currency: 'INR',
        occurredAtIso: new Date(baseNow + 45 * 60 * 1000).toISOString(), // 45 mins later (after 15m expiry)
        deliveryAttemptNumber: 1,
        simulatedSignatureHeader: 'sha256=sim_valid',
        isSyntheticTestFixture: true,
      },
      existingRequests: [req7],
      processedEventIds: new Set(),
      confirmedUtrsInCelebration: new Set(),
      nowMs: baseNow + 45 * 60 * 1000,
    });
    results.push({
      scenarioId: 'fixture_7_delayed_notification',
      title: '7. Delayed Notification After Expiry',
      expectedBehavior: 'Transitions expired payment notification to reconciliation_required for review.',
      passed:
        !res.accepted &&
        res.rejectionCode === 'DELAYED_AFTER_EXPIRY_RECONCILIATION_REQUIRED' &&
        res.resultingState === 'reconciliation_required' &&
        !res.shouldCreditBahiKhataAndWishlist,
      rejectionCode: res.rejectionCode,
      resultingState: res.resultingState,
      bahiKhataCreditedTimes: 0,
      detail: res.summaryMessage,
    });
  }

  // Scenario 8: Conflicting payment statuses
  {
    const req8 = buildBaseRequest('CONF-8', 'cancelled');
    const res = adapter.processProviderWebhookNotification({
      event: {
        eventId: 'EVT-CONF-008',
        providerAdapterId: 'mock_sandbox_adapter',
        eventType: 'payment.verified',
        paymentRequestId: req8.paymentRequestId,
        providerTransactionReference: 'PTX-008',
        upiUtrReference: 'UTR900008',
        celebrationId: 'wedding_aarav_ananya',
        recipientConfigHash: lockedHashA,
        amountPaise: 210100,
        currency: 'INR',
        occurredAtIso: new Date(baseNow + 60000).toISOString(),
        deliveryAttemptNumber: 1,
        simulatedSignatureHeader: 'sha256=sim_valid',
        isSyntheticTestFixture: true,
      },
      existingRequests: [req8],
      processedEventIds: new Set(),
      confirmedUtrsInCelebration: new Set(),
      nowMs: baseNow + 60000,
    });
    results.push({
      scenarioId: 'fixture_8_conflicting_status',
      title: '8. Conflicting Payment Status Detection',
      expectedBehavior: 'Flags verified notification on an already-cancelled/failed request as reconciliation_required.',
      passed:
        !res.accepted &&
        res.rejectionCode === 'CONFLICTING_TERMINAL_STATE_RECONCILIATION_REQUIRED' &&
        res.resultingState === 'reconciliation_required' &&
        !res.shouldCreditBahiKhataAndWishlist,
      rejectionCode: res.rejectionCode,
      resultingState: res.resultingState,
      bahiKhataCreditedTimes: 0,
      detail: res.summaryMessage,
    });
  }

  // Scenario 9: Repeated notification delivery / Duplicate UTR across different requests
  {
    const confirmedUtrs = new Set<string>(['UTR900999']);
    const req9 = buildBaseRequest('REPUTR-9');
    const res = adapter.processProviderWebhookNotification({
      event: {
        eventId: 'EVT-REPUTR-009',
        providerAdapterId: 'mock_sandbox_adapter',
        eventType: 'payment.verified',
        paymentRequestId: req9.paymentRequestId,
        providerTransactionReference: 'PTX-009',
        upiUtrReference: 'UTR900999', // Already confirmed on another request!
        celebrationId: 'wedding_aarav_ananya',
        recipientConfigHash: lockedHashA,
        amountPaise: 210100,
        currency: 'INR',
        occurredAtIso: new Date(baseNow + 60000).toISOString(),
        deliveryAttemptNumber: 3,
        simulatedSignatureHeader: 'sha256=sim_valid',
        isSyntheticTestFixture: true,
      },
      existingRequests: [req9],
      processedEventIds: new Set(),
      confirmedUtrsInCelebration: confirmedUtrs,
      nowMs: baseNow + 60000,
    });
    results.push({
      scenarioId: 'fixture_9_repeated_utr_delivery',
      title: '9. Repeated Notification / Reused UTR Prevention',
      expectedBehavior: 'Blocks reused bank UTR from funding a second wishlist item or contribution.',
      passed:
        !res.accepted &&
        res.isIdempotentDuplicate &&
        res.rejectionCode === 'DUPLICATE_UTR_ACROSS_REQUESTS' &&
        !res.shouldCreditBahiKhataAndWishlist,
      rejectionCode: res.rejectionCode,
      resultingState: res.resultingState,
      bahiKhataCreditedTimes: 0,
      detail: res.summaryMessage,
    });
  }

  const passedCount = results.filter((r) => r.passed).length;
  return {
    allPassed: passedCount === results.length,
    totalScenarios: results.length,
    passedCount,
    results,
  };
}

// ============================================================================
// 7. COMMON SMART BAHI-KHATA LEDGER RECORD BUILDER (SECTION 9)
// ============================================================================

/**
 * Converts a ProviderIndependentPaymentRequest or an offline cash/physical gift entry
 * into a unified `ContributionRecord` for the celebration's Digital Bahi-Khata.
 * Never records bank passwords, UPI PINs, or private financial credentials.
 */
export function buildBahiKhataRecordFromPaymentRequest(params: {
  request: ProviderIndependentPaymentRequest;
  isDuplicateUtr: boolean;
  suspiciousReason?: string;
}): ContributionRecord {
  const { request, isDuplicateUtr, suspiciousReason } = params;
  const isVerified = request.lifecycleState === 'verified' && !isDuplicateUtr;
  const isFailedOrCancelled =
    request.lifecycleState === 'failed' ||
    request.lifecycleState === 'cancelled' ||
    request.lifecycleState === 'expired';

  const bahiKhataStatus: 'pending_verification' | 'confirmed' | 'rejected' = isVerified
    ? 'confirmed'
    : isFailedOrCancelled
    ? 'rejected'
    : 'pending_verification';

  const paymentStatus: 'succeeded' | 'pending' | 'failed' | 'refunded' = isVerified
    ? 'succeeded'
    : isFailedOrCancelled
    ? 'failed'
    : 'pending';

  return {
    id:
      request.linkedBahiKhataContributionId ||
      `contrib_p6_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    transactionRef: request.providerOrderReference,
    weddingId: request.celebrationId,
    goalId: request.goalId,
    goalTitle: request.goalTitle,
    contributorName: request.contributorDisplayName,
    relation: request.contributorRelation,
    isAnonymous: request.isAnonymous,
    appliedCommissionPercent: 0,
    appliedCommissionBps: 0,
    giftAmountInr: request.amountInr,
    serviceFeeInr: 0,
    totalPayableInr: request.amountInr,
    giftAmountPaise: request.amountPaise,
    serviceFeePaise: 0,
    totalPayablePaise: request.amountPaise,
    paymentProcessingChargePaise: 0,
    settlementExpensePaise: 0,
    applicableTaxesPaise: 0,
    refundAdjustmentPaise: 0,
    estimatedNetPlatformRevenuePaise: 0,
    blessingMessage: request.blessingMessage,
    createdAtIso: request.createdAtIso,
    displayDate: isVerified
      ? request.giftingMode === 'third_party_verified_mode'
        ? 'Verified · Simulated Provider Notification (Sandbox)'
        : 'Verified in Digital Bahi-Khata'
      : isDuplicateUtr
      ? 'Flagged · Duplicate Transaction Reference'
      : request.lifecycleState === 'reconciliation_required'
      ? 'Hold · Reconciliation Required'
      : 'Pending Verification · Unverified Guest Report',
    paymentStatus,
    settlementStatus: isVerified ? 'allocated_demo' : 'pending_verification',
    refundStatus: 'none',
    bahiKhataStatus,
    contributionMode:
      request.giftCategory === 'direct_shagun' ? 'direct_upi_shagun' : 'wishlist_goal_upi',
    upiTransactionRef:
      request.upiTransactionRef || request.providerTransactionReference || request.paymentRequestId,
    verifiedAtIso: request.confirmedAtIso,
    isDuplicateUtr,
    suspiciousReason:
      suspiciousReason ||
      (request.lifecycleState === 'reconciliation_required'
        ? request.reconciliationNote
        : undefined),
    // Phase 6 Provider-Independent Metadata
    paymentRequestId: request.paymentRequestId,
    giftingMode: request.giftingMode,
    giftCategory: request.giftCategory,
    paymentMethod:
      request.giftingMode === 'third_party_verified_mode'
        ? 'provider_dynamic_qr_demo'
        : 'direct_upi_qr_demo',
    verificationSource: request.verificationSource,
    lifecycleState: request.lifecycleState,
    providerAdapterId: request.providerAdapterId,
    dynamicQrRef: request.dynamicQrMetadata.qrReferenceId,
    confirmedAtIso: request.confirmedAtIso,
    isSimulatedSandboxRecord: true,
    // Phase 7 Smart Bahi-Khata Classifications
    verificationClassification: isVerified
      ? 'simulated_provider_verification'
      : 'guest_reported_unverified',
    thankYouStatus: 'pending',
    persistenceMode: request.persistenceMode || 'client_repository_simulation',
    reconciliationDiscrepancyType: isDuplicateUtr
      ? 'duplicate_transaction_warning'
      : request.lifecycleState === 'reconciliation_required'
      ? 'conflicting_status'
      : isVerified
      ? 'none'
      : 'pending_contribution',
  };
}

export function buildOfflineCashOrPhysicalBahiKhataRecord(params: {
  celebrationId: string;
  giftCategory: 'cash_gift' | 'physical_gift';
  contributorDisplayName: string;
  contributorRelation: string;
  amountInr: number;
  physicalGiftDescription?: string;
  blessingMessage?: string;
  nowMs?: number;
}): ContributionRecord {
  const nowMs = params.nowMs ?? Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const safeInr = Math.max(0, Math.round(Number(params.amountInr) || 0));
  const randSuffix = Math.random().toString(36).slice(2, 7).toUpperCase();
  const isCash = params.giftCategory === 'cash_gift';

  return {
    id: `contrib_offline_${nowMs}_${randSuffix}`,
    transactionRef: `${isCash ? 'CASH' : 'GIFT'}-2026-${randSuffix}`,
    weddingId: params.celebrationId,
    goalId: isCash ? 'offline-cash-shagun' : 'offline-physical-gift',
    goalTitle: isCash
      ? 'Traditional Cash Envelope Shagun'
      : params.physicalGiftDescription?.trim() || 'Traditional Physical Gift',
    contributorName: (params.contributorDisplayName || '').trim() || 'Family Guest',
    relation: (params.contributorRelation || '').trim() || 'Family & Friends',
    isAnonymous: false,
    appliedCommissionPercent: 0,
    appliedCommissionBps: 0,
    giftAmountInr: safeInr,
    serviceFeeInr: 0,
    totalPayableInr: safeInr,
    giftAmountPaise: safeInr * 100,
    serviceFeePaise: 0,
    totalPayablePaise: safeInr * 100,
    paymentProcessingChargePaise: 0,
    settlementExpensePaise: 0,
    applicableTaxesPaise: 0,
    refundAdjustmentPaise: 0,
    estimatedNetPlatformRevenuePaise: 0,
    blessingMessage:
      (params.blessingMessage || '').trim() ||
      (isCash ? 'Received traditional cash envelope Shagun.' : 'Received traditional physical gift.'),
    createdAtIso: nowIso,
    displayDate: isCash
      ? 'Verified by Host · Offline Cash Shagun'
      : 'Verified by Host · Physical Gift Entry',
    paymentStatus: 'succeeded',
    settlementStatus: 'allocated_demo',
    refundStatus: 'none',
    bahiKhataStatus: 'confirmed',
    contributionMode: 'direct_upi_shagun',
    upiTransactionRef: isCash ? `CASH-${randSuffix}` : `PHYS-${randSuffix}`,
    verifiedAtIso: nowIso,
    confirmedAtIso: nowIso,
    isDuplicateUtr: false,
    giftingMode: 'direct_upi_mode',
    giftCategory: params.giftCategory,
    paymentMethod: isCash ? 'offline_cash' : 'physical_gift_handover',
    verificationSource: 'host_offline_record',
    lifecycleState: 'verified',
    providerAdapterId: 'direct_upi_manual_adapter',
    isSimulatedSandboxRecord: true,
  };
}
