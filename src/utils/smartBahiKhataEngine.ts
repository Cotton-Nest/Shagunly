/**
 * ShagunShri V2.0 — Phase 7: Smart Bahi-Khata & Intelligent Reconciliation Engine
 *
 * Pure, deterministic domain logic for:
 * - Unified Smart Bahi-Khata across all 5 gift categories (Direct Shagun, Gift Wishlist,
 *   Cash Envelopes, Physical Gifts, Other Manual Gifts)
 * - Single-counted Bahi-Khata Summary Dashboard (zero wishlist double-counting, separate
 *   physical gift counts & optional estimates, pending separated from confirmed, ₹0 commission)
 * - Manual Gift Recording with explicit verification classification
 * - Intelligent Reconciliation Workspace with Synthetic Bank Statement Fixtures
 *   (local processing only; uncertain matches are NEVER auto-verified)
 * - Host Celebration Mode (quiet event-day mode + post-celebration reconciliation queue
 *   that NEVER auto-approves pending contributions when turned off)
 * - Search, Filtering, Sorting & Pagination across 9 filter dimensions
 * - Gift Wishlist Overfunding & Delayed Contribution preservation
 * - Bilingual (English & Hindi) Gift Thank-You & WhatsApp Acknowledgement generator
 *   (strictly omitting monetary amounts & financial references from shared messages)
 * - 7 Formula-Injection-Safe CSV & Printable Reports with membership entitlement checks
 * - Multi-Celebration Consolidated Host Reporting with strict account isolation
 * - Controlled Corrections & Immutable Audit History
 */

import type {
  BahiKhataCorrectionAuditEntry,
  BahiKhataReconciliationDiscrepancyType,
  BahiKhataThankYouStatus,
  BahiKhataVerificationClassification,
  ContributionRecord,
  DemoWeddingData,
  HostCelebrationModeConfig,
  WishlistGoal,
} from '../data/shagunlyData';
import type { MembershipPlanId } from '../data/membershipArchitecture';
import {
  buildBahiKhataRecordFromPaymentRequest,
  defaultMockSandboxPaymentAdapter,
  type CommonBahiKhataGiftCategory,
  type ProviderIndependentPaymentRequest,
  type SimulatedProviderWebhookEvent,
} from '../services/providerIndependentGiftingEngine';

// ============================================================================
// 1. VERIFICATION SOURCE CLASSIFICATION (SECTION 7)
// ============================================================================

export interface VerificationClassificationDescriptor {
  classification: BahiKhataVerificationClassification;
  displayLabel: string;
  badgeTone: 'amber' | 'blue' | 'emerald' | 'purple' | 'indigo' | 'slate';
  isConfirmedForTotals: boolean;
  isIndependentlyBankVerified: false; // Strictly false in development
  availableInDevelopment: boolean;
  explanation: string;
}

export const VERIFICATION_CLASSIFICATION_DESCRIPTORS: Record<
  BahiKhataVerificationClassification,
  VerificationClassificationDescriptor
> = {
  guest_reported_unverified: {
    classification: 'guest_reported_unverified',
    displayLabel: 'Guest reported — unverified',
    badgeTone: 'amber',
    isConfirmedForTotals: false,
    isIndependentlyBankVerified: false,
    availableInDevelopment: true,
    explanation:
      'Guest clicked "I Have Paid" or submitted a self-reported UTR. Not counted in confirmed totals or wishlist progress until reconciled.',
  },
  host_manually_confirmed: {
    classification: 'host_manually_confirmed',
    displayLabel: 'Host manually confirmed',
    badgeTone: 'blue',
    isConfirmedForTotals: true,
    isIndependentlyBankVerified: false,
    availableInDevelopment: true,
    explanation:
      'Manually confirmed by the celebration host in Smart Bahi-Khata. This is a host attestation, not an independent bank or payment-provider verification.',
  },
  host_recorded_cash_gift: {
    classification: 'host_recorded_cash_gift',
    displayLabel: 'Host recorded cash gift',
    badgeTone: 'emerald',
    isConfirmedForTotals: true,
    isIndependentlyBankVerified: false,
    availableInDevelopment: true,
    explanation:
      'Traditional cash envelope or manual monetary shagun recorded directly by the host family.',
  },
  host_recorded_physical_gift: {
    classification: 'host_recorded_physical_gift',
    displayLabel: 'Host recorded physical gift',
    badgeTone: 'purple',
    isConfirmedForTotals: true,
    isIndependentlyBankVerified: false,
    availableInDevelopment: true,
    explanation:
      'Physical celebration gift recorded by the host. Tracked by item count; optional estimated value is displayed separately from monetary totals.',
  },
  simulated_provider_verification: {
    classification: 'simulated_provider_verification',
    displayLabel: 'Simulated provider verification',
    badgeTone: 'indigo',
    isConfirmedForTotals: true,
    isIndependentlyBankVerified: false,
    availableInDevelopment: true,
    explanation:
      'Verified by a synthetic payment-provider webhook fixture in the isolated development sandbox. Not a live bank transaction.',
  },
  future_genuine_provider_verification: {
    classification: 'future_genuine_provider_verification',
    displayLabel: 'Future genuine provider verification',
    badgeTone: 'slate',
    isConfirmedForTotals: false,
    isIndependentlyBankVerified: false,
    availableInDevelopment: false,
    explanation:
      'Reserved for future Option C server-side cryptographic webhook verification after payment provider onboarding. Unavailable during development.',
  },
};

/**
 * Resolves the canonical Phase 7 verification classification for any ContributionRecord
 * (including legacy/seeded records from earlier phases).
 */
export function resolveContributionVerificationClassification(
  record: ContributionRecord
): BahiKhataVerificationClassification {
  if (
    record.verificationClassification &&
    record.verificationClassification !== 'future_genuine_provider_verification'
  ) {
    return record.verificationClassification;
  }

  const category = resolveContributionGiftCategory(record);

  if (category === 'physical_gift') {
    return 'host_recorded_physical_gift';
  }
  if (category === 'cash_gift' || category === 'other_manual_gift') {
    return 'host_recorded_cash_gift';
  }

  const isConfirmed =
    record.bahiKhataStatus === 'confirmed' ||
    (!record.bahiKhataStatus && record.paymentStatus === 'succeeded');

  if (!isConfirmed) {
    return 'guest_reported_unverified';
  }

  if (record.verificationSource === 'simulated_provider_webhook') {
    return 'simulated_provider_verification';
  }

  return 'host_manually_confirmed';
}

export function resolveContributionGiftCategory(
  record: ContributionRecord
): CommonBahiKhataGiftCategory {
  if (record.giftCategory) {
    return record.giftCategory;
  }
  if (
    record.goalId === 'direct-upi-shagun' ||
    record.contributionMode === 'direct_upi_shagun'
  ) {
    return 'direct_shagun';
  }
  if (record.goalId === 'offline-cash-shagun') {
    return 'cash_gift';
  }
  if (record.goalId === 'offline-physical-gift') {
    return 'physical_gift';
  }
  return 'gift_wishlist';
}

/**
 * Section 7 Security Rule:
 * Future genuine provider verification must remain unavailable during development,
 * and host manual confirmation must never claim bank/provider verification.
 */
export function assertDevelopmentVerificationClassificationAllowed(
  classification: BahiKhataVerificationClassification
): {
  allowed: boolean;
  safeClassification: BahiKhataVerificationClassification;
  error?: string;
} {
  if (classification === 'future_genuine_provider_verification') {
    return {
      allowed: false,
      safeClassification: 'guest_reported_unverified',
      error:
        'Future genuine provider verification is locked and unavailable during development. Use Simulated Provider Verification or Host Manually Confirmed.',
    };
  }
  return {
    allowed: true,
    safeClassification: classification,
  };
}

// ============================================================================
// 2. BAHI-KHATA SUMMARY DASHBOARD CALCULATOR (SECTION 4)
// ============================================================================

export interface SmartBahiKhataSummaryMetrics {
  /** Confirmed digital gifts (Direct Shagun + Verified Wishlist digital contributions) */
  totalConfirmedDigitalGiftsInr: number;
  confirmedDirectShagunDigitalInr: number;
  /** Verified wishlist contributions (subset of confirmed gifts — never double-counted!) */
  totalVerifiedWishlistContributionsInr: number;
  /** Host-recorded cash envelopes and manual monetary gifts */
  hostRecordedCashGiftsInr: number;
  /**
   * Combined confirmed monetary gifts = totalConfirmedDigitalGiftsInr + hostRecordedCashGiftsInr.
   * Strictly single-counts wishlist payments and excludes physical gift estimated values!
   */
  totalConfirmedMonetaryGiftsInr: number;
  /** Pending / unverified digital contributions (strictly separated from confirmed totals) */
  totalPendingDigitalContributionsInr: number;
  pendingContributionsCount: number;
  /** Physical gift count (monetary value is NOT assigned to physical gifts in confirmed totals) */
  physicalGiftCount: number;
  /** Optional host-estimated value of physical gifts, displayed strictly separately */
  separateOptionalPhysicalEstimatedValueInr: number;
  /** Anonymous contributions count */
  anonymousContributionCount: number;
  /** Total valid contributors count (excluding rejected/cancelled records) */
  totalContributorsCount: number;
  confirmedContributorsCount: number;
  /** Records requiring host reconciliation review */
  reconciliationRequiredCount: number;
  /** Thank-you status breakdown */
  thankYouPendingCount: number;
  thankYouAcknowledgedCount: number;
  /** Fee & Settlement transparency indicators */
  providerChargesInr: number | null; // null unless confirmed & available
  providerChargesDisplay: string;
  netRecipientSettlementInr: number | null; // null unless independently confirmed
  netRecipientSettlementDisplay: string;
  shagunShriGiftCommissionInr: 0;
  shagunShriGiftCommissionPercent: 0;
}

export function computeSmartBahiKhataSummary(
  contributions: ContributionRecord[]
): SmartBahiKhataSummaryMetrics {
  let totalConfirmedDigitalGiftsInr = 0;
  let confirmedDirectShagunDigitalInr = 0;
  let totalVerifiedWishlistContributionsInr = 0;
  let hostRecordedCashGiftsInr = 0;
  let totalPendingDigitalContributionsInr = 0;
  let pendingContributionsCount = 0;
  let physicalGiftCount = 0;
  let separateOptionalPhysicalEstimatedValueInr = 0;
  let anonymousContributionCount = 0;
  let totalContributorsCount = 0;
  let confirmedContributorsCount = 0;
  let reconciliationRequiredCount = 0;
  let thankYouPendingCount = 0;
  let thankYouAcknowledgedCount = 0;

  for (const record of contributions) {
    const isRejected =
      record.bahiKhataStatus === 'rejected' ||
      record.paymentStatus === 'failed' ||
      record.lifecycleState === 'failed' ||
      record.lifecycleState === 'cancelled' ||
      record.lifecycleState === 'expired';

    const category = resolveContributionGiftCategory(record);
    const classification = resolveContributionVerificationClassification(record);
    const isConfirmed =
      !isRejected &&
      !record.isDuplicateUtr &&
      record.lifecycleState !== 'reconciliation_required' &&
      record.lifecycleState !== 'duplicate_notification' &&
      (record.bahiKhataStatus === 'confirmed' ||
        (!record.bahiKhataStatus && record.paymentStatus === 'succeeded'));

    const needsReconciliation =
      record.bahiKhataStatus === 'pending_verification' ||
      record.lifecycleState === 'reconciliation_required' ||
      record.lifecycleState === 'duplicate_notification' ||
      Boolean(record.isDuplicateUtr) ||
      (record.reconciliationDiscrepancyType !== undefined &&
        record.reconciliationDiscrepancyType !== 'none');

    if (needsReconciliation) {
      reconciliationRequiredCount += 1;
    }

    if (isRejected) {
      continue;
    }

    totalContributorsCount += 1;
    if (record.isAnonymous) {
      anonymousContributionCount += 1;
    }

    if (record.thankYouStatus === 'sent_acknowledged') {
      thankYouAcknowledgedCount += 1;
    } else {
      thankYouPendingCount += 1;
    }

    const safeAmountInr = Math.max(0, Math.round(Number(record.giftAmountInr) || 0));

    if (category === 'physical_gift') {
      physicalGiftCount += 1;
      confirmedContributorsCount += 1;
      const optionalEstimate = Math.max(
        0,
        Math.round(Number(record.estimatedPhysicalValueInr) || 0)
      );
      separateOptionalPhysicalEstimatedValueInr += optionalEstimate;
      continue;
    }

    if (category === 'cash_gift' || category === 'other_manual_gift') {
      if (isConfirmed || classification === 'host_recorded_cash_gift') {
        hostRecordedCashGiftsInr += safeAmountInr;
        confirmedContributorsCount += 1;
        // If host explicitly allocated a manual cash gift to a wishlist item, track it in wishlist subset
        if (
          record.isExplicitManualWishlistAllocation &&
          record.goalId &&
          record.goalId !== 'offline-cash-shagun' &&
          record.goalId !== 'direct-upi-shagun'
        ) {
          totalVerifiedWishlistContributionsInr += safeAmountInr;
        }
      }
      continue;
    }

    // Digital categories: 'direct_shagun' or 'gift_wishlist'
    if (isConfirmed) {
      confirmedContributorsCount += 1;
      totalConfirmedDigitalGiftsInr += safeAmountInr;

      if (category === 'gift_wishlist') {
        totalVerifiedWishlistContributionsInr += safeAmountInr;
      } else {
        confirmedDirectShagunDigitalInr += safeAmountInr;
      }
    } else {
      totalPendingDigitalContributionsInr += safeAmountInr;
      pendingContributionsCount += 1;
    }
  }

  // Single-counted total monetary gifts:
  // Direct Shagun + Verified Digital Wishlist + Host-Recorded Cash Gifts.
  // Wishlist payments are already part of totalConfirmedDigitalGiftsInr, so we NEVER add
  // totalVerifiedWishlistContributionsInr a second time!
  const totalConfirmedMonetaryGiftsInr =
    totalConfirmedDigitalGiftsInr + hostRecordedCashGiftsInr;

  return {
    totalConfirmedDigitalGiftsInr,
    confirmedDirectShagunDigitalInr,
    totalVerifiedWishlistContributionsInr,
    hostRecordedCashGiftsInr,
    totalConfirmedMonetaryGiftsInr,
    totalPendingDigitalContributionsInr,
    pendingContributionsCount,
    physicalGiftCount,
    separateOptionalPhysicalEstimatedValueInr,
    anonymousContributionCount,
    totalContributorsCount,
    confirmedContributorsCount,
    reconciliationRequiredCount,
    thankYouPendingCount,
    thankYouAcknowledgedCount,
    providerChargesInr: null,
    providerChargesDisplay: 'TBD / N/A (No live third-party provider active)',
    netRecipientSettlementInr: null,
    netRecipientSettlementDisplay:
      'Direct Host Receipt / Provider Settlement TBD Pre-Launch',
    shagunShriGiftCommissionInr: 0,
    shagunShriGiftCommissionPercent: 0,
  };
}

// ============================================================================
// 3. MANUAL GIFT RECORDING ENGINE (SECTIONS 5, 7, 11)
// ============================================================================

export interface CreateManualBahiKhataGiftInput {
  celebrationId: string;
  contributorName: string;
  contributorRelation?: string;
  isAnonymous?: boolean;
  giftCategory: 'cash_gift' | 'physical_gift' | 'other_manual_gift';
  /** Monetary amount for cash_gift or other_manual_gift. Ignored/forced to 0 for physical_gift. */
  amountInr?: number;
  /** Optional host-recorded estimated value for physical_gift (stored & displayed separately). */
  estimatedPhysicalValueInr?: number;
  giftDescription: string;
  giftDateIso?: string;
  privateNotes?: string;
  thankYouStatus?: BahiKhataThankYouStatus;
  /**
   * Section 11 Rule: Cash or physical gifts must NEVER be automatically assigned to wishlist items.
   * Only if a host explicitly allocates a cash/manual monetary gift to a wishlist goal is it linked.
   */
  explicitManualWishlistGoal?: WishlistGoal | null;
  nowMs?: number;
}

export function buildManualBahiKhataGiftRecord(
  input: CreateManualBahiKhataGiftInput
): {
  success: boolean;
  error?: string;
  record?: ContributionRecord;
} {
  const cleanName = (input.contributorName || '').trim();
  if (!cleanName && !input.isAnonymous) {
    return {
      success: false,
      error: 'Please enter the contributor name or mark the contribution as anonymous.',
    };
  }

  const isPhysical = input.giftCategory === 'physical_gift';
  const rawMonetaryAmount = Math.max(0, Math.round(Number(input.amountInr) || 0));

  if (!isPhysical && rawMonetaryAmount <= 0) {
    return {
      success: false,
      error: 'Please enter a valid positive amount in INR for a cash or manual monetary gift.',
    };
  }

  const cleanDescription =
    (input.giftDescription || '').trim() ||
    (isPhysical
      ? 'Traditional Physical Celebration Gift'
      : input.giftCategory === 'cash_gift'
      ? 'Traditional Cash Envelope Shagun'
      : 'Manually Recorded Celebration Gift');

  // Section 4 & 5 Critical Rule:
  // Do NOT assign monetary values to physical gifts in giftAmountInr.
  // Any optional host estimate is stored strictly in estimatedPhysicalValueInr.
  const giftAmountInr = isPhysical ? 0 : rawMonetaryAmount;
  const estimatedPhysicalValueInr = isPhysical
    ? Math.max(0, Math.round(Number(input.estimatedPhysicalValueInr) || 0)) || undefined
    : undefined;

  const nowMs = input.nowMs ?? Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const giftDateIso = input.giftDateIso
    ? new Date(input.giftDateIso).toISOString()
    : nowIso;
  const randSuffix = Math.random().toString(36).slice(2, 7).toUpperCase();

  // Section 11: Cash/physical gifts are never automatically assigned to wishlist items.
  // Physical gifts cannot fund monetary wishlist targets.
  const hasExplicitWishlistGoal =
    !isPhysical && Boolean(input.explicitManualWishlistGoal?.id);

  const goalId = hasExplicitWishlistGoal
    ? input.explicitManualWishlistGoal!.id
    : isPhysical
    ? 'offline-physical-gift'
    : input.giftCategory === 'cash_gift'
    ? 'offline-cash-shagun'
    : 'offline-other-manual-gift';

  const goalTitle = hasExplicitWishlistGoal
    ? `${input.explicitManualWishlistGoal!.title} (Explicit Manual Host Allocation)`
    : cleanDescription;

  const verificationClassification: BahiKhataVerificationClassification = isPhysical
    ? 'host_recorded_physical_gift'
    : 'host_recorded_cash_gift';

  const refPrefix = isPhysical
    ? 'PHYS'
    : input.giftCategory === 'cash_gift'
    ? 'CASH'
    : 'MANL';

  const record: ContributionRecord = {
    id: `contrib_man_${nowMs}_${randSuffix}`,
    transactionRef: `${refPrefix}-2026-${randSuffix}`,
    weddingId: input.celebrationId,
    goalId,
    goalTitle,
    contributorName: cleanName || 'Anonymous Well-Wisher',
    relation: (input.contributorRelation || '').trim() || 'Family & Friends',
    isAnonymous: Boolean(input.isAnonymous),
    appliedCommissionPercent: 0,
    appliedCommissionBps: 0,
    giftAmountInr,
    serviceFeeInr: 0,
    totalPayableInr: giftAmountInr,
    giftAmountPaise: giftAmountInr * 100,
    serviceFeePaise: 0,
    totalPayablePaise: giftAmountInr * 100,
    paymentProcessingChargePaise: 0,
    settlementExpensePaise: 0,
    applicableTaxesPaise: 0,
    refundAdjustmentPaise: 0,
    estimatedNetPlatformRevenuePaise: 0,
    blessingMessage: cleanDescription,
    createdAtIso: giftDateIso,
    displayDate: isPhysical
      ? 'Host Recorded Physical Gift'
      : input.giftCategory === 'cash_gift'
      ? 'Host Recorded Cash Gift (Envelope)'
      : 'Host Recorded Manual Celebration Gift',
    paymentStatus: 'succeeded',
    settlementStatus: 'allocated_demo',
    refundStatus: 'none',
    bahiKhataStatus: 'confirmed',
    contributionMode: hasExplicitWishlistGoal ? 'wishlist_goal_upi' : 'direct_upi_shagun',
    upiTransactionRef: `${refPrefix}-${randSuffix}`,
    verifiedAtIso: nowIso,
    confirmedAtIso: nowIso,
    isDuplicateUtr: false,
    giftingMode: 'direct_upi_mode',
    giftCategory: input.giftCategory,
    paymentMethod: isPhysical
      ? 'physical_gift_handover'
      : input.giftCategory === 'cash_gift'
      ? 'offline_cash'
      : 'other_manual_entry',
    verificationSource: 'host_offline_record',
    lifecycleState: 'verified',
    providerAdapterId: 'direct_upi_manual_adapter',
    isSimulatedSandboxRecord: true,
    verificationClassification,
    estimatedPhysicalValueInr,
    giftDescription: cleanDescription,
    privateNotes: (input.privateNotes || '').trim() || undefined,
    thankYouStatus: input.thankYouStatus || 'pending',
    isExplicitManualWishlistAllocation: hasExplicitWishlistGoal,
    reconciliationDiscrepancyType: 'none',
    persistenceMode: 'client_repository_simulation',
    correctionHistory: [],
  };

  return {
    success: true,
    record,
  };
}

// ============================================================================
// 4. WISHLIST FUNDING & OVERFUNDING ENGINE (SECTION 11)
// ============================================================================

export interface WishlistFundingUpdateResult {
  updatedWishlist: WishlistGoal[];
  goalUpdated: boolean;
  isOverfunded: boolean;
  overfundedAmountInr: number;
  overfundingNote?: string;
}

/**
 * Section 11 Rules:
 * - Pending contributions must not increase confirmed wishlist funding.
 * - Duplicate notifications must not increase wishlist funding twice.
 * - Cash or physical gifts must not be automatically assigned to wishlist items.
 *   (Any eligible manual allocation must be explicitly recorded and labelled.)
 * - Handle overfunding and delayed contribution scenarios cleanly without silently
 *   discarding a recorded contribution.
 */
export function applyConfirmedContributionToWishlistGoals(params: {
  wishlist: WishlistGoal[];
  contribution: ContributionRecord;
  alreadyCreditedContributionIds: Set<string>;
}): WishlistFundingUpdateResult {
  const { wishlist, contribution, alreadyCreditedContributionIds } = params;

  // 1. Prevent duplicate crediting of the same contribution
  if (
    alreadyCreditedContributionIds.has(contribution.id) ||
    contribution.isDuplicateUtr ||
    contribution.lifecycleState === 'duplicate_notification'
  ) {
    return {
      updatedWishlist: wishlist,
      goalUpdated: false,
      isOverfunded: false,
      overfundedAmountInr: 0,
    };
  }

  // 2. Pending / unverified / rejected contributions NEVER increase confirmed wishlist funding
  const isConfirmed =
    contribution.bahiKhataStatus === 'confirmed' &&
    contribution.paymentStatus === 'succeeded' &&
    contribution.lifecycleState !== 'reconciliation_required' &&
    contribution.lifecycleState !== 'pending_verification';

  if (!isConfirmed) {
    return {
      updatedWishlist: wishlist,
      goalUpdated: false,
      isOverfunded: false,
      overfundedAmountInr: 0,
    };
  }

  const category = resolveContributionGiftCategory(contribution);

  // 3. Physical gifts NEVER increase monetary wishlist funding
  if (category === 'physical_gift') {
    return {
      updatedWishlist: wishlist,
      goalUpdated: false,
      isOverfunded: false,
      overfundedAmountInr: 0,
    };
  }

  // 4. Cash / manual gifts are NEVER automatically assigned to wishlist items unless explicitly allocated
  if (
    (category === 'cash_gift' || category === 'other_manual_gift') &&
    !contribution.isExplicitManualWishlistAllocation
  ) {
    return {
      updatedWishlist: wishlist,
      goalUpdated: false,
      isOverfunded: false,
      overfundedAmountInr: 0,
    };
  }

  // 5. Direct Shagun gifts do not fund specific wishlist items
  if (
    category === 'direct_shagun' ||
    !contribution.goalId ||
    contribution.goalId === 'direct-upi-shagun' ||
    contribution.goalId === 'offline-cash-shagun' ||
    contribution.goalId === 'offline-physical-gift'
  ) {
    return {
      updatedWishlist: wishlist,
      goalUpdated: false,
      isOverfunded: false,
      overfundedAmountInr: 0,
    };
  }

  const targetGoal = wishlist.find((g) => g.id === contribution.goalId);
  if (!targetGoal) {
    return {
      updatedWishlist: wishlist,
      goalUpdated: false,
      isOverfunded: false,
      overfundedAmountInr: 0,
    };
  }

  const amountToCredit = Math.max(0, Math.round(Number(contribution.giftAmountInr) || 0));
  if (amountToCredit <= 0) {
    return {
      updatedWishlist: wishlist,
      goalUpdated: false,
      isOverfunded: false,
      overfundedAmountInr: 0,
    };
  }

  alreadyCreditedContributionIds.add(contribution.id);

  let isOverfunded = false;
  let overfundedAmountInr = 0;
  let overfundingNote: string | undefined;

  const updatedWishlist = wishlist.map((goal) => {
    if (goal.id !== contribution.goalId) return goal;

    const newRaisedAmount = goal.raisedAmount + amountToCredit;
    const newContributorsCount = goal.contributorsCount + 1;
    const newPendingAmount = Math.max(
      0,
      (goal.pendingReportedAmount || 0) -
        (contribution.verificationClassification === 'host_manually_confirmed'
          ? amountToCredit
          : 0)
    );
    const newPendingCount = Math.max(
      0,
      (goal.pendingContributorsCount || 0) -
        (contribution.verificationClassification === 'host_manually_confirmed' ? 1 : 0)
    );

    const excess = Math.max(0, newRaisedAmount - goal.targetAmount);
    if (excess > 0) {
      isOverfunded = true;
      overfundedAmountInr = excess;
      overfundingNote = `Goal exceeded target of ₹${goal.targetAmount.toLocaleString(
        'en-IN'
      )} by ₹${excess.toLocaleString(
        'en-IN'
      )}. Full contribution preserved in Smart Bahi-Khata (no silent truncation; any excess allocation is managed directly by the host family).`;
    }

    return {
      ...goal,
      raisedAmount: newRaisedAmount,
      contributorsCount: newContributorsCount,
      pendingReportedAmount: newPendingAmount,
      pendingContributorsCount: newPendingCount,
      isFulfilled: newRaisedAmount >= goal.targetAmount ? true : goal.isFulfilled,
      overfundedAmountInr: excess > 0 ? excess : goal.overfundedAmountInr,
      overfundingNote: excess > 0 ? overfundingNote : goal.overfundingNote,
    };
  });

  return {
    updatedWishlist,
    goalUpdated: true,
    isOverfunded,
    overfundedAmountInr,
    overfundingNote,
  };
}

// ============================================================================
// 5. AUTOMATIC PAYMENT RECORDING READINESS (SECTION 6)
// ============================================================================

export function processSyntheticWebhookIntoSmartBahiKhata(params: {
  event: SimulatedProviderWebhookEvent;
  existingRequests: ProviderIndependentPaymentRequest[];
  existingContributions: ContributionRecord[];
  existingWishlist: WishlistGoal[];
  processedEventIds: Set<string>;
  confirmedUtrsInCelebration: Set<string>;
  alreadyCreditedContributionIds: Set<string>;
  nowMs?: number;
}): {
  webhookResult: ReturnType<
    typeof defaultMockSandboxPaymentAdapter.processProviderWebhookNotification
  >;
  updatedRequests: ProviderIndependentPaymentRequest[];
  updatedContributions: ContributionRecord[];
  updatedWishlist: WishlistGoal[];
  createdOrUpdatedRecord?: ContributionRecord;
} {
  const {
    event,
    existingRequests,
    existingContributions,
    existingWishlist,
    processedEventIds,
    confirmedUtrsInCelebration,
    alreadyCreditedContributionIds,
    nowMs,
  } = params;

  const webhookResult =
    defaultMockSandboxPaymentAdapter.processProviderWebhookNotification({
      event,
      existingRequests,
      processedEventIds,
      confirmedUtrsInCelebration,
      nowMs,
    });

  if (!webhookResult.updatedRequest) {
    return {
      webhookResult,
      updatedRequests: existingRequests,
      updatedContributions: existingContributions,
      updatedWishlist: existingWishlist,
    };
  }

  const updatedReq = webhookResult.updatedRequest;

  // Idempotent duplicate no-op: update request duplicateAttemptCount without modifying or duplicating Bahi-Khata records
  if (
    webhookResult.isIdempotentDuplicate &&
    webhookResult.rejectionCode === 'DUPLICATE_EVENT_IDEMPOTENT_NOOP'
  ) {
    const updatedRequests = existingRequests.map((r) =>
      r.paymentRequestId === updatedReq.paymentRequestId ? updatedReq : r
    );
    return {
      webhookResult,
      updatedRequests,
      updatedContributions: existingContributions,
      updatedWishlist: existingWishlist,
      createdOrUpdatedRecord: existingContributions.find(
        (c) => c.paymentRequestId === updatedReq.paymentRequestId
      ),
    };
  }

  // Build or update the corresponding Smart Bahi-Khata record
  const existingRecord = existingContributions.find(
    (c) =>
      c.paymentRequestId === updatedReq.paymentRequestId ||
      c.id === updatedReq.linkedBahiKhataContributionId
  );

  const discrepancyType: BahiKhataReconciliationDiscrepancyType =
    webhookResult.rejectionCode === 'INCORRECT_AMOUNT_REJECTED'
      ? 'amount_discrepancy'
      : webhookResult.rejectionCode === 'DELAYED_AFTER_EXPIRY_RECONCILIATION_REQUIRED'
      ? 'delayed_notification'
      : webhookResult.rejectionCode === 'CONFLICTING_TERMINAL_STATE_RECONCILIATION_REQUIRED'
      ? 'conflicting_status'
      : webhookResult.rejectionCode === 'INCORRECT_RECIPIENT_HASH_REJECTED'
      ? 'incorrect_recipient_warning'
      : webhookResult.rejectionCode === 'DUPLICATE_UTR_ACROSS_REQUESTS'
      ? 'duplicate_transaction_warning'
      : updatedReq.lifecycleState === 'verified'
      ? 'none'
      : 'pending_contribution';

  const baseBuilt = buildBahiKhataRecordFromPaymentRequest({
    request: {
      ...updatedReq,
      linkedBahiKhataContributionId: existingRecord?.id || updatedReq.linkedBahiKhataContributionId,
    },
    isDuplicateUtr: webhookResult.rejectionCode === 'DUPLICATE_UTR_ACROSS_REQUESTS',
    suspiciousReason:
      updatedReq.reconciliationNote ||
      (!webhookResult.accepted ? webhookResult.summaryMessage : undefined),
  });

  const mergedRecord: ContributionRecord = {
    ...(existingRecord || {}),
    ...baseBuilt,
    id: existingRecord?.id || baseBuilt.id,
    verificationClassification:
      updatedReq.lifecycleState === 'verified'
        ? 'simulated_provider_verification'
        : existingRecord?.verificationClassification || 'guest_reported_unverified',
    reconciliationDiscrepancyType: discrepancyType,
    thankYouStatus: existingRecord?.thankYouStatus || 'pending',
    correctionHistory: existingRecord?.correctionHistory || [],
    persistenceMode: 'client_repository_simulation',
  };

  const finalReq: ProviderIndependentPaymentRequest = {
    ...updatedReq,
    linkedBahiKhataContributionId: mergedRecord.id,
  };

  const updatedRequests = existingRequests.map((r) =>
    r.paymentRequestId === finalReq.paymentRequestId ? finalReq : r
  );

  const updatedContributions = existingRecord
    ? existingContributions.map((c) => (c.id === mergedRecord.id ? mergedRecord : c))
    : [mergedRecord, ...existingContributions];

  let updatedWishlist = existingWishlist;
  if (webhookResult.shouldCreditBahiKhataAndWishlist) {
    const fundingResult = applyConfirmedContributionToWishlistGoals({
      wishlist: existingWishlist,
      contribution: mergedRecord,
      alreadyCreditedContributionIds,
    });
    updatedWishlist = fundingResult.updatedWishlist;
  }

  return {
    webhookResult,
    updatedRequests,
    updatedContributions,
    updatedWishlist,
    createdOrUpdatedRecord: mergedRecord,
  };
}

// ============================================================================
// 6. INTELLIGENT RECONCILIATION WORKSPACE & SYNTHETIC BANK FIXTURES (SECTION 8)
// ============================================================================

export interface SyntheticBankStatementCreditFixture {
  fixtureId: string;
  statementDateIso: string;
  utrNumber: string;
  creditAmountInr: number;
  remitterDisplayName: string;
  narrationSummary: string;
  isSyntheticDevelopmentFixture: true;
}

/**
 * Section 8 Rules:
 * - Use synthetic bank statement fixtures only during development.
 * - Do NOT upload or store real bank statements.
 * - Never ask for banking passwords, UPI PINs, or SMS access.
 * - Never mark an uncertain match as verified automatically.
 */
export const SYNTHETIC_BANK_STATEMENT_FIXTURES: SyntheticBankStatementCreditFixture[] = [
  {
    fixtureId: 'SYNTH-BANK-001',
    statementDateIso: '2026-11-28T14:20:00.000Z',
    utrNumber: 'UTR419823741001',
    creditAmountInr: 2101,
    remitterDisplayName: 'ROHAN MEHTA',
    narrationSummary: 'UPI/CR/UTR419823741001/ROHAN MEHTA/ShagunShri Demo',
    isSyntheticDevelopmentFixture: true,
  },
  {
    fixtureId: 'SYNTH-BANK-002',
    statementDateIso: '2026-11-28T16:05:00.000Z',
    utrNumber: 'UTR419823741555',
    creditAmountInr: 5001,
    remitterDisplayName: 'PRIYA KAPOOR',
    narrationSummary: 'UPI/CR/UTR419823741555/PRIYA KAPOOR/Amalfi Honeymoon',
    isSyntheticDevelopmentFixture: true,
  },
  {
    fixtureId: 'SYNTH-BANK-003',
    statementDateIso: '2026-11-28T18:40:00.000Z',
    utrNumber: 'UTR419823741888',
    creditAmountInr: 1100, // Intentional discrepancy example vs ₹2,101 reported
    remitterDisplayName: 'VIKRAMADITYA SINGH',
    narrationSummary: 'UPI/CR/UTR419823741888/VIKRAMADITYA/Shagun Blessing',
    isSyntheticDevelopmentFixture: true,
  },
  {
    fixtureId: 'SYNTH-BANK-004',
    statementDateIso: '2026-11-29T00:10:00.000Z',
    utrNumber: 'UTR419823749999',
    creditAmountInr: 1001,
    remitterDisplayName: 'NEHA SHARMA',
    narrationSummary: 'UPI/CR/UTR419823749999/NEHA SHARMA/Direct Shagun',
    isSyntheticDevelopmentFixture: true,
  },
];

export type ReconciliationMatchConfidence =
  | 'exact_reference_and_amount_match'
  | 'uncertain_amount_and_date_match'
  | 'amount_discrepancy_detected'
  | 'duplicate_reference_warning'
  | 'no_synthetic_match_found';

export interface ReconciliationCandidateEvaluation {
  contributionId: string;
  contributorName: string;
  reportedAmountInr: number;
  reportedUtr: string;
  discrepancyType: BahiKhataReconciliationDiscrepancyType;
  matchConfidence: ReconciliationMatchConfidence;
  matchedFixture?: SyntheticBankStatementCreditFixture;
  /** Strictly false — uncertain or synthetic matches are NEVER automatically verified */
  autoVerified: false;
  recommendedHostAction: string;
  explanation: string;
}

export function evaluateSyntheticReconciliationCandidates(params: {
  contributions: ContributionRecord[];
  syntheticFixtures?: SyntheticBankStatementCreditFixture[];
}): ReconciliationCandidateEvaluation[] {
  const fixtures = params.syntheticFixtures || SYNTHETIC_BANK_STATEMENT_FIXTURES;

  // Identify any UTRs already confirmed in the ledger
  const confirmedUtrCounts = new Map<string, number>();
  for (const c of params.contributions) {
    const utr = (c.upiTransactionRef || '').trim().toUpperCase();
    if (!utr) continue;
    const isConfirmed =
      c.bahiKhataStatus === 'confirmed' ||
      (!c.bahiKhataStatus && c.paymentStatus === 'succeeded');
    if (isConfirmed) {
      confirmedUtrCounts.set(utr, (confirmedUtrCounts.get(utr) || 0) + 1);
    }
  }

  // Evaluate all pending or reconciliation-required records
  const candidates = params.contributions.filter(
    (c) =>
      c.bahiKhataStatus === 'pending_verification' ||
      c.lifecycleState === 'reconciliation_required' ||
      c.lifecycleState === 'duplicate_notification' ||
      Boolean(c.isDuplicateUtr) ||
      (c.reconciliationDiscrepancyType && c.reconciliationDiscrepancyType !== 'none')
  );

  return candidates.map((record) => {
    const reportedUtr = (record.upiTransactionRef || '').trim().toUpperCase();
    const reportedAmountInr = Math.max(0, Math.round(Number(record.giftAmountInr) || 0));

    // Check duplicate UTR warning first
    if (
      record.isDuplicateUtr ||
      record.lifecycleState === 'duplicate_notification' ||
      (reportedUtr && (confirmedUtrCounts.get(reportedUtr) || 0) > 0)
    ) {
      return {
        contributionId: record.id,
        contributorName: record.contributorName,
        reportedAmountInr,
        reportedUtr,
        discrepancyType: 'duplicate_transaction_warning',
        matchConfidence: 'duplicate_reference_warning',
        autoVerified: false,
        recommendedHostAction: 'Reject duplicate or verify distinct bank UTR before confirming',
        explanation: `Transaction reference "${reportedUtr}" is already associated with another confirmed contribution.`,
      };
    }

    // 1. Check exact UTR match in synthetic fixtures
    const exactUtrFixture = fixtures.find(
      (f) => f.utrNumber.trim().toUpperCase() === reportedUtr
    );

    if (exactUtrFixture) {
      if (exactUtrFixture.creditAmountInr === reportedAmountInr) {
        return {
          contributionId: record.id,
          contributorName: record.contributorName,
          reportedAmountInr,
          reportedUtr,
          discrepancyType: record.reconciliationDiscrepancyType || 'pending_contribution',
          matchConfidence: 'exact_reference_and_amount_match',
          matchedFixture: exactUtrFixture,
          autoVerified: false,
          recommendedHostAction: 'Host manual review & confirm (Reference + Amount match)',
          explanation: `Potential match found in synthetic fixture ${exactUtrFixture.fixtureId}: UTR ${exactUtrFixture.utrNumber} for ₹${exactUtrFixture.creditAmountInr}. Requires explicit host confirmation.`,
        };
      }

      // Same UTR, different amount -> Amount Discrepancy!
      return {
        contributionId: record.id,
        contributorName: record.contributorName,
        reportedAmountInr,
        reportedUtr,
        discrepancyType: 'amount_discrepancy',
        matchConfidence: 'amount_discrepancy_detected',
        matchedFixture: exactUtrFixture,
        autoVerified: false,
        recommendedHostAction: `Investigate amount discrepancy (Guest reported ₹${reportedAmountInr} vs Fixture ₹${exactUtrFixture.creditAmountInr})`,
        explanation: `UTR ${exactUtrFixture.utrNumber} matched synthetic fixture ${exactUtrFixture.fixtureId}, but the credit amount is ₹${exactUtrFixture.creditAmountInr} instead of reported ₹${reportedAmountInr}.`,
      };
    }

    // 2. Check uncertain partial match by amount and contributor first name
    const firstToken = (record.contributorName || '')
      .trim()
      .split(/\s+/)[0]
      ?.toUpperCase();
    const partialFixture = fixtures.find(
      (f) =>
        f.creditAmountInr === reportedAmountInr &&
        firstToken &&
        firstToken.length >= 3 &&
        f.remitterDisplayName.toUpperCase().includes(firstToken)
    );

    if (partialFixture) {
      return {
        contributionId: record.id,
        contributorName: record.contributorName,
        reportedAmountInr,
        reportedUtr,
        discrepancyType: 'unmatched_reference',
        matchConfidence: 'uncertain_amount_and_date_match',
        matchedFixture: partialFixture,
        autoVerified: false,
        recommendedHostAction:
          'Uncertain match — verify UTR with guest before manual confirmation (Never auto-verified)',
        explanation: `Amount ₹${reportedAmountInr} and remitter name "${partialFixture.remitterDisplayName}" partially match fixture ${partialFixture.fixtureId}, but UTR "${reportedUtr}" does not match "${partialFixture.utrNumber}".`,
      };
    }

    return {
      contributionId: record.id,
      contributorName: record.contributorName,
      reportedAmountInr,
      reportedUtr,
      discrepancyType:
        record.reconciliationDiscrepancyType &&
        record.reconciliationDiscrepancyType !== 'none'
          ? record.reconciliationDiscrepancyType
          : 'unmatched_reference',
      matchConfidence: 'no_synthetic_match_found',
      autoVerified: false,
      recommendedHostAction: 'Verify in host UPI app before confirming in Smart Bahi-Khata',
      explanation: `No matching entry in synthetic statement fixtures for UTR "${
        reportedUtr || 'N/A'
      }" (₹${reportedAmountInr}).`,
    };
  });
}

// ============================================================================
// 7. HOST CELEBRATION MODE ENGINE (SECTION 9)
// ============================================================================

export function buildUpdatedCelebrationModeState(params: {
  currentConfig?: HostCelebrationModeConfig;
  enable: boolean;
  contributions: ContributionRecord[];
  nowMs?: number;
}): {
  updatedConfig: HostCelebrationModeConfig;
  pendingContributionsStayUnverified: true;
  postCelebrationQueueIds: string[];
  bannerMessage: string;
} {
  const nowIso = new Date(params.nowMs ?? Date.now()).toISOString();
  const pendingIds = params.contributions
    .filter(
      (c) =>
        c.bahiKhataStatus === 'pending_verification' ||
        c.lifecycleState === 'pending_verification' ||
        c.lifecycleState === 'reconciliation_required'
    )
    .map((c) => c.id);

  if (params.enable) {
    return {
      updatedConfig: {
        enabled: true,
        activatedAtIso: nowIso,
        deactivatedAtIso: params.currentConfig?.deactivatedAtIso,
        suppressNonCriticalNotifications: true,
        accumulatedPendingContributionIds: pendingIds,
        postCelebrationReviewRequired: pendingIds.length > 0,
      },
      pendingContributionsStayUnverified: true,
      postCelebrationQueueIds: pendingIds,
      bannerMessage:
        'Celebration Mode Active: Non-critical gift notifications are muted while you enjoy your ceremony. Pending guest reports are queued for later reconciliation. Critical security alerts and Emergency Gifting Freeze remain fully active.',
    };
  }

  // Section 9 Critical Rule:
  // Never automatically approve pending contributions when Celebration Mode ends!
  return {
    updatedConfig: {
      enabled: false,
      activatedAtIso: params.currentConfig?.activatedAtIso,
      deactivatedAtIso: nowIso,
      suppressNonCriticalNotifications: false,
      accumulatedPendingContributionIds: pendingIds,
      postCelebrationReviewRequired: pendingIds.length > 0,
    },
    pendingContributionsStayUnverified: true,
    postCelebrationQueueIds: pendingIds,
    bannerMessage:
      pendingIds.length > 0
        ? `Celebration Mode ended. ${pendingIds.length} pending contribution(s) remain unverified in your Post-Celebration Reconciliation Review Queue awaiting host inspection.`
        : 'Celebration Mode ended. No pending contributions require reconciliation.',
  };
}

// ============================================================================
// 8. SEARCH, FILTERING, SORTING & PAGINATION (SECTION 10)
// ============================================================================

export type SmartBahiKhataQuickFilter =
  | 'all'
  | 'digital_payments'
  | 'cash_gifts'
  | 'physical_gifts'
  | 'wishlist_contributions'
  | 'confirmed'
  | 'pending'
  | 'reconciliation_required';

export type SmartBahiKhataSortBy =
  | 'newest'
  | 'oldest'
  | 'amount_desc'
  | 'amount_asc'
  | 'contributor_asc';

export interface SmartBahiKhataQueryInput {
  contributions: ContributionRecord[];
  searchQuery?: string;
  quickFilter?: SmartBahiKhataQuickFilter;
  celebrationIdFilter?: string;
  verificationClassificationFilter?: BahiKhataVerificationClassification | 'all';
  thankYouStatusFilter?: BahiKhataThankYouStatus | 'all';
  dateFromIso?: string;
  dateToIso?: string;
  sortBy?: SmartBahiKhataSortBy;
  page?: number;
  pageSize?: number;
}

export interface SmartBahiKhataQueryResult {
  items: ContributionRecord[];
  totalFilteredCount: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
  filteredAggregateSummary: {
    confirmedMonetaryInr: number;
    pendingMonetaryInr: number;
    physicalCount: number;
    reconciliationCount: number;
  };
}

export function querySmartBahiKhataLedger(
  input: SmartBahiKhataQueryInput
): SmartBahiKhataQueryResult {
  const q = (input.searchQuery || '').trim().toLowerCase();
  const quickFilter = input.quickFilter || 'all';
  const classFilter = input.verificationClassificationFilter || 'all';
  const thankYouFilter = input.thankYouStatusFilter || 'all';
  const celebFilter = (input.celebrationIdFilter || '').trim();
  const fromMs = input.dateFromIso ? new Date(input.dateFromIso).getTime() : null;
  const toMs = input.dateToIso ? new Date(input.dateToIso).getTime() + 86399999 : null;

  const filtered = input.contributions.filter((record) => {
    const category = resolveContributionGiftCategory(record);
    const classification = resolveContributionVerificationClassification(record);
    const thankYouStatus = record.thankYouStatus || 'pending';
    const isConfirmed =
      record.bahiKhataStatus === 'confirmed' ||
      (!record.bahiKhataStatus && record.paymentStatus === 'succeeded');
    const isPending = record.bahiKhataStatus === 'pending_verification';
    const needsRecon =
      isPending ||
      record.lifecycleState === 'reconciliation_required' ||
      record.lifecycleState === 'duplicate_notification' ||
      Boolean(record.isDuplicateUtr) ||
      (record.reconciliationDiscrepancyType !== undefined &&
        record.reconciliationDiscrepancyType !== 'none');

    if (celebFilter && celebFilter !== 'all' && record.weddingId !== celebFilter) {
      return false;
    }

    if (classFilter !== 'all' && classification !== classFilter) {
      return false;
    }

    if (thankYouFilter !== 'all' && thankYouStatus !== thankYouFilter) {
      return false;
    }

    if (fromMs !== null || toMs !== null) {
      const createdMs = new Date(record.createdAtIso).getTime();
      if (fromMs !== null && !Number.isNaN(fromMs) && createdMs < fromMs) return false;
      if (toMs !== null && !Number.isNaN(toMs) && createdMs > toMs) return false;
    }

    // Quick Filter evaluation
    if (quickFilter === 'digital_payments') {
      if (category !== 'direct_shagun' && category !== 'gift_wishlist') return false;
    } else if (quickFilter === 'cash_gifts') {
      if (category !== 'cash_gift' && category !== 'other_manual_gift') return false;
    } else if (quickFilter === 'physical_gifts') {
      if (category !== 'physical_gift') return false;
    } else if (quickFilter === 'wishlist_contributions') {
      if (
        category !== 'gift_wishlist' &&
        !record.isExplicitManualWishlistAllocation
      ) {
        return false;
      }
    } else if (quickFilter === 'confirmed') {
      if (!isConfirmed || record.bahiKhataStatus === 'rejected') return false;
    } else if (quickFilter === 'pending') {
      if (!isPending) return false;
    } else if (quickFilter === 'reconciliation_required') {
      if (!needsRecon) return false;
    }

    if (q) {
      const classLabel =
        VERIFICATION_CLASSIFICATION_DESCRIPTORS[classification]?.displayLabel || '';
      const haystack = [
        record.contributorName,
        record.relation,
        record.goalTitle,
        record.giftDescription,
        record.transactionRef,
        record.upiTransactionRef,
        record.weddingId,
        category,
        classification,
        classLabel,
        record.bahiKhataStatus,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      if (!haystack.includes(q)) {
        return false;
      }
    }

    return true;
  });

  // Sort
  const sortBy = input.sortBy || 'newest';
  const sorted = [...filtered].sort((a, b) => {
    if (sortBy === 'newest') {
      return new Date(b.createdAtIso).getTime() - new Date(a.createdAtIso).getTime();
    }
    if (sortBy === 'oldest') {
      return new Date(a.createdAtIso).getTime() - new Date(b.createdAtIso).getTime();
    }
    if (sortBy === 'amount_desc') {
      return (b.giftAmountInr || 0) - (a.giftAmountInr || 0);
    }
    if (sortBy === 'amount_asc') {
      return (a.giftAmountInr || 0) - (b.giftAmountInr || 0);
    }
    return (a.contributorName || '').localeCompare(b.contributorName || '');
  });

  // Lightweight aggregate summary over filtered items
  const filteredMetrics = computeSmartBahiKhataSummary(sorted);

  const pageSize = Math.max(1, Math.min(100, input.pageSize || 15));
  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const currentPage = Math.max(1, Math.min(totalPages, input.page || 1));
  const startIndex = (currentPage - 1) * pageSize;
  const items = sorted.slice(startIndex, startIndex + pageSize);

  return {
    items,
    totalFilteredCount: sorted.length,
    totalPages,
    currentPage,
    pageSize,
    filteredAggregateSummary: {
      confirmedMonetaryInr: filteredMetrics.totalConfirmedMonetaryGiftsInr,
      pendingMonetaryInr: filteredMetrics.totalPendingDigitalContributionsInr,
      physicalCount: filteredMetrics.physicalGiftCount,
      reconciliationCount: filteredMetrics.reconciliationRequiredCount,
    },
  };
}

// ============================================================================
// 9. BILINGUAL GIFT ACKNOWLEDGEMENT & THANK-YOU MANAGEMENT (SECTION 12)
// ============================================================================

export interface BilingualThankYouMessagePackage {
  contributionId: string;
  contributorDisplayName: string;
  giftCategory: CommonBahiKhataGiftCategory;
  language: 'en' | 'hi';
  subjectHeading: string;
  messageBody: string;
  digitalCardPreview: {
    headerBadge: string;
    honoreeNames: string;
    recipientGreeting: string;
    blessingQuote: string;
    footerSignOff: string;
    containsMonetaryAmount: false; // Strictly false per Section 12
  };
  manualWhatsAppShareUrl: string;
}

/**
 * Section 12 Rules:
 * - Prepare personalized thank-you messages for Direct Shagun, Wishlist, Cash, and Physical gifts.
 * - Support English and Hindi.
 * - Support copy message, manual WhatsApp sharing, digital thank-you card preview, and mark as acknowledged.
 * - NEVER publicly disclose gift amounts or financial details (no ₹ amounts or UTRs in the thank-you text).
 */
export function buildBilingualGiftThankYouPackage(params: {
  contribution: ContributionRecord;
  coupleOrHonoreeNames: string;
  celebrationTitle?: string;
  language: 'en' | 'hi';
}): BilingualThankYouMessagePackage {
  const { contribution, coupleOrHonoreeNames, language } = params;
  const category = resolveContributionGiftCategory(contribution);
  const recipientName = contribution.isAnonymous
    ? language === 'hi'
      ? 'प्रिय शुभचिंतक'
      : 'Dear Well-Wisher'
    : contribution.contributorName;

  const goalContextEn =
    category === 'gift_wishlist'
      ? `your thoughtful contribution towards our "${contribution.goalTitle}" dream`
      : category === 'physical_gift'
      ? `your wonderful gift (${contribution.giftDescription || contribution.goalTitle})`
      : category === 'cash_gift'
      ? 'your traditional Shagun envelope and heartfelt blessings'
      : 'your generous Shagun and warm blessings';

  const goalContextHi =
    category === 'gift_wishlist'
      ? `हमारे "${contribution.goalTitle}" सपने के लिए आपके स्नेहपूर्ण सहयोग`
      : category === 'physical_gift'
      ? `आपके सुंदर उपहार (${contribution.giftDescription || contribution.goalTitle})`
      : category === 'cash_gift'
      ? 'आपके पारंपरिक शगुन और स्नेहभरे आशीर्वाद'
      : 'आपके स्नेहपूर्ण शगुन और मंगल आशीर्वाद';

  const messageBody =
    language === 'hi'
      ? `नमस्ते ${recipientName} जी,\n\nहमारे उत्सव में शामिल होने और ${goalContextHi} के लिए हृदय से धन्यवाद। आपका स्नेह और आशीर्वाद हमारे परिवार के लिए अत्यंत अनमोल है।\n\nसादर एवं सप्रेम,\n${coupleOrHonoreeNames}`
      : `Dear ${recipientName},\n\nThank you from the bottom of our hearts for celebrating with us and for ${goalContextEn}. Your love, warmth, and blessings mean the world to our family.\n\nWith gratitude and warm regards,\n${coupleOrHonoreeNames}`;

  const subjectHeading =
    language === 'hi'
      ? `${coupleOrHonoreeNames} की ओर से आभार एवं धन्यवाद`
      : `Heartfelt Thank You from ${coupleOrHonoreeNames}`;

  const encodedText = encodeURIComponent(messageBody);
  const manualWhatsAppShareUrl = `https://wa.me/?text=${encodedText}`;

  return {
    contributionId: contribution.id,
    contributorDisplayName: recipientName,
    giftCategory: category,
    language,
    subjectHeading,
    messageBody,
    digitalCardPreview: {
      headerBadge:
        language === 'hi'
          ? 'शगुनश्री • स्नेहपूर्ण आभार पत्र'
          : 'SHAGUNSHRI • GRATITUDE CARD',
      honoreeNames: coupleOrHonoreeNames,
      recipientGreeting:
        language === 'hi' ? `आदरणीय ${recipientName} जी` : `Dearest ${recipientName}`,
      blessingQuote: messageBody,
      footerSignOff:
        language === 'hi'
          ? `सप्रेम — ${coupleOrHonoreeNames}`
          : `With Love & Gratitude — ${coupleOrHonoreeNames}`,
      containsMonetaryAmount: false,
    },
    manualWhatsAppShareUrl,
  };
}

// ============================================================================
// 10. REPORTS & FORMULA-INJECTION-SAFE CSV EXPORT (SECTION 13)
// ============================================================================

export type SmartBahiKhataReportType =
  | 'celebration_gift_summary'
  | 'detailed_contribution_ledger'
  | 'confirmed_vs_pending_report'
  | 'cash_gift_register'
  | 'physical_gift_register'
  | 'wishlist_funding_report'
  | 'thank_you_status_report';

export interface SmartBahiKhataReportMetadata {
  reportType: SmartBahiKhataReportType;
  title: string;
  description: string;
  requiresPaidMembershipForCsvExport: boolean;
}

export const SMART_BAHI_KHATA_REPORT_CATALOG: SmartBahiKhataReportMetadata[] = [
  {
    reportType: 'celebration_gift_summary',
    title: '1. Celebration Gift Summary',
    description:
      'High-level breakdown of confirmed digital gifts, cash gifts, physical gift count, pending contributions, and 0% commission summary.',
    requiresPaidMembershipForCsvExport: false,
  },
  {
    reportType: 'detailed_contribution_ledger',
    title: '2. Detailed Contribution Ledger',
    description:
      'Complete chronological Smart Bahi-Khata register with verification classifications and optional private-note redaction.',
    requiresPaidMembershipForCsvExport: true,
  },
  {
    reportType: 'confirmed_vs_pending_report',
    title: '3. Confirmed versus Pending Report',
    description:
      'Side-by-side audit separating verified/confirmed gifts from unverified guest-reported and reconciliation-required records.',
    requiresPaidMembershipForCsvExport: true,
  },
  {
    reportType: 'cash_gift_register',
    title: '4. Cash Gift Register',
    description:
      'Dedicated register of traditional cash envelopes and host-recorded manual monetary gifts.',
    requiresPaidMembershipForCsvExport: true,
  },
  {
    reportType: 'physical_gift_register',
    title: '5. Physical Gift Register',
    description:
      'Dedicated register of physical gifts with item descriptions and separate optional host-estimated values.',
    requiresPaidMembershipForCsvExport: true,
  },
  {
    reportType: 'wishlist_funding_report',
    title: '6. Wishlist Funding Report',
    description:
      'Goal-by-goal progress showing target amount, confirmed raised amount, pending reported amount, and overfunding notes.',
    requiresPaidMembershipForCsvExport: true,
  },
  {
    reportType: 'thank_you_status_report',
    title: '7. Thank-You Status Report',
    description:
      'Contributor acknowledgement tracker showing pending, draft-prepared, and sent thank-you statuses.',
    requiresPaidMembershipForCsvExport: false,
  },
];

/**
 * Section 13 Security Rule:
 * Sanitize CSV exports against formula injection (`=`, `+`, `-`, `@`, `\t`, `\r`).
 */
export function sanitizeCsvCellAgainstFormulaInjection(value: unknown): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const trimmedLeading = raw.trimStart();
  const isFormulaTrigger =
    trimmedLeading.startsWith('=') ||
    trimmedLeading.startsWith('+') ||
    trimmedLeading.startsWith('-') ||
    trimmedLeading.startsWith('@') ||
    raw.startsWith('\t') ||
    raw.startsWith('\r');

  const neutralized = isFormulaTrigger ? `'${raw}` : raw;
  const escapedQuotes = neutralized.replace(/"/g, '""');
  return `"${escapedQuotes}"`;
}

export function canMembershipPlanExportBahiKhataReport(params: {
  planId: MembershipPlanId;
  reportType: SmartBahiKhataReportType;
  allowedPlansBySuperAdmin?: Record<MembershipPlanId, boolean>;
}): {
  allowed: boolean;
  reason?: string;
} {
  const { planId, reportType, allowedPlansBySuperAdmin } = params;

  if (allowedPlansBySuperAdmin && allowedPlansBySuperAdmin[planId] === false) {
    return {
      allowed: false,
      reason: `CSV export is currently disabled for the ${planId.toUpperCase()} tier by Super Admin export permissions.`,
    };
  }

  const meta = SMART_BAHI_KHATA_REPORT_CATALOG.find((r) => r.reportType === reportType);
  if (meta?.requiresPaidMembershipForCsvExport && planId === 'shubh') {
    return {
      allowed: false,
      reason:
        'Full ledger CSV exports require Samriddhi (₹399) or higher membership. Free Shubh tier supports on-screen report previews and Celebration Gift Summary export.',
    };
  }

  return { allowed: true };
}

export function generateSmartBahiKhataReportData(params: {
  reportType: SmartBahiKhataReportType;
  wedding: DemoWeddingData;
  contributions: ContributionRecord[];
  wishlist: WishlistGoal[];
  includePrivateNotesAndReferences?: boolean;
}): {
  reportTitle: string;
  headers: string[];
  rows: string[][];
  csvContent: string;
} {
  const {
    reportType,
    wedding,
    contributions,
    wishlist,
    includePrivateNotesAndReferences = false,
  } = params;
  const meta =
    SMART_BAHI_KHATA_REPORT_CATALOG.find((r) => r.reportType === reportType) ||
    SMART_BAHI_KHATA_REPORT_CATALOG[0];

  const headers: string[] = [];
  const rows: string[][] = [];

  if (reportType === 'celebration_gift_summary') {
    const summary = computeSmartBahiKhataSummary(contributions);
    headers.push('Metric', 'Value', 'Verification / Accounting Note');
    rows.push(
      [
        'Celebration Name',
        wedding.coupleNames,
        `Category: ${wedding.celebrationCategory || 'wedding'}`,
      ],
      [
        'Total Confirmed Digital Gifts (INR)',
        String(summary.totalConfirmedDigitalGiftsInr),
        'Includes confirmed Direct Shagun + Verified Wishlist digital contributions',
      ],
      [
        'Host-Recorded Cash Gifts (INR)',
        String(summary.hostRecordedCashGiftsInr),
        'Traditional cash envelopes & manual monetary gifts recorded by host',
      ],
      [
        'Total Confirmed Monetary Gifts (INR)',
        String(summary.totalConfirmedMonetaryGiftsInr),
        'Single-counted sum (Digital + Cash; wishlist not double-counted; physical excluded)',
      ],
      [
        'Total Verified Wishlist Contributions (INR)',
        String(summary.totalVerifiedWishlistContributionsInr),
        'Subset of confirmed gifts allocated to wishlist goals',
      ],
      [
        'Total Pending Digital Contributions (INR)',
        String(summary.totalPendingDigitalContributionsInr),
        `${summary.pendingContributionsCount} unverified record(s) excluded from confirmed totals`,
      ],
      [
        'Physical Gift Count',
        String(summary.physicalGiftCount),
        `Separate optional host estimate: INR ${summary.separateOptionalPhysicalEstimatedValueInr}`,
      ],
      [
        'Anonymous Contribution Count',
        String(summary.anonymousContributionCount),
        'Contributors masked on public pages',
      ],
      [
        'Total Contributors',
        String(summary.totalContributorsCount),
        `${summary.confirmedContributorsCount} confirmed`,
      ],
      [
        'Reconciliation-Required Records',
        String(summary.reconciliationRequiredCount),
        'Pending or flagged items requiring host review',
      ],
      ['Provider Charges', summary.providerChargesDisplay, 'Only displayed when confirmed'],
      [
        'Net Recipient Settlement',
        summary.netRecipientSettlementDisplay,
        'Direct host receipt or future provider settlement',
      ],
      ['ShagunShri Gift Commission (INR)', '0', 'Strictly 0% platform gift commission']
    );
  } else if (reportType === 'wishlist_funding_report') {
    headers.push(
      'Goal Title',
      'Category',
      'Target Amount (INR)',
      'Confirmed Raised (INR)',
      'Pending Reported (INR)',
      'Confirmed Contributors',
      'Fulfilled Status',
      'Overfunded Excess (INR)',
      'Reconciliation Note'
    );
    for (const goal of wishlist) {
      const excess = Math.max(0, goal.raisedAmount - goal.targetAmount);
      rows.push([
        goal.title,
        String(goal.category),
        String(goal.targetAmount),
        String(goal.raisedAmount),
        String(goal.pendingReportedAmount || 0),
        String(goal.contributorsCount),
        goal.raisedAmount >= goal.targetAmount || goal.isFulfilled ? 'Fulfilled' : 'In Progress',
        String(excess),
        goal.overfundingNote || (excess > 0 ? 'Overfunded — full amount preserved' : 'Normal'),
      ]);
    }
  } else if (reportType === 'physical_gift_register') {
    headers.push(
      'Date',
      'Contributor',
      'Relation',
      'Gift Description',
      'Verification Source',
      'Separate Optional Estimated Value (INR)',
      'Thank-You Status',
      'Private Notes'
    );
    for (const c of contributions.filter(
      (r) => resolveContributionGiftCategory(r) === 'physical_gift'
    )) {
      const classLabel =
        VERIFICATION_CLASSIFICATION_DESCRIPTORS[
          resolveContributionVerificationClassification(c)
        ].displayLabel;
      rows.push([
        c.createdAtIso.slice(0, 10),
        c.isAnonymous ? `${c.contributorName} (Anonymous)` : c.contributorName,
        c.relation,
        c.giftDescription || c.goalTitle,
        classLabel,
        c.estimatedPhysicalValueInr ? String(c.estimatedPhysicalValueInr) : 'Not Assigned',
        c.thankYouStatus || 'pending',
        includePrivateNotesAndReferences ? c.privateNotes || '' : '[REDACTED]',
      ]);
    }
  } else if (reportType === 'cash_gift_register') {
    headers.push(
      'Date',
      'Contributor',
      'Relation',
      'Gift Category',
      'Amount (INR)',
      'Description',
      'Verification Source',
      'Thank-You Status',
      'Private Notes'
    );
    for (const c of contributions.filter((r) => {
      const cat = resolveContributionGiftCategory(r);
      return cat === 'cash_gift' || cat === 'other_manual_gift';
    })) {
      const classLabel =
        VERIFICATION_CLASSIFICATION_DESCRIPTORS[
          resolveContributionVerificationClassification(c)
        ].displayLabel;
      rows.push([
        c.createdAtIso.slice(0, 10),
        c.isAnonymous ? `${c.contributorName} (Anonymous)` : c.contributorName,
        c.relation,
        resolveContributionGiftCategory(c),
        String(c.giftAmountInr),
        c.giftDescription || c.goalTitle,
        classLabel,
        c.thankYouStatus || 'pending',
        includePrivateNotesAndReferences ? c.privateNotes || '' : '[REDACTED]',
      ]);
    }
  } else if (reportType === 'thank_you_status_report') {
    headers.push(
      'Date',
      'Contributor',
      'Relation',
      'Gift Category',
      'Gift / Goal Title',
      'Thank-You Status',
      'Acknowledged Timestamp'
    );
    for (const c of contributions) {
      rows.push([
        c.createdAtIso.slice(0, 10),
        c.contributorName,
        c.relation,
        resolveContributionGiftCategory(c),
        c.giftDescription || c.goalTitle,
        c.thankYouStatus || 'pending',
        c.thankYouAcknowledgedAtIso || 'Pending',
      ]);
    }
  } else {
    // 'detailed_contribution_ledger' or 'confirmed_vs_pending_report'
    headers.push(
      'Date',
      'Contributor',
      'Anonymous',
      'Gift Category',
      'Goal / Description',
      'Monetary Amount (INR)',
      'Bahi-Khata Status',
      'Verification Source Classification',
      'Discrepancy / Reconciliation Flag',
      'Thank-You Status',
      'Transaction Reference',
      'Private Notes'
    );

    const targetList =
      reportType === 'confirmed_vs_pending_report'
        ? [...contributions].sort((a, b) =>
            (a.bahiKhataStatus || '').localeCompare(b.bahiKhataStatus || '')
          )
        : contributions;

    for (const c of targetList) {
      const category = resolveContributionGiftCategory(c);
      const classification = resolveContributionVerificationClassification(c);
      const classLabel = VERIFICATION_CLASSIFICATION_DESCRIPTORS[classification].displayLabel;
      const maskedRef = includePrivateNotesAndReferences
        ? c.upiTransactionRef || c.transactionRef
        : `${(c.upiTransactionRef || c.transactionRef || 'REF').slice(0, 4)}***REDACTED`;

      rows.push([
        c.createdAtIso.slice(0, 10),
        c.contributorName,
        c.isAnonymous ? 'Yes' : 'No',
        category,
        c.giftDescription || c.goalTitle,
        category === 'physical_gift' ? '0 (Physical Item)' : String(c.giftAmountInr),
        c.bahiKhataStatus || 'confirmed',
        classLabel,
        c.reconciliationDiscrepancyType || 'none',
        c.thankYouStatus || 'pending',
        maskedRef,
        includePrivateNotesAndReferences ? c.privateNotes || '' : '[REDACTED]',
      ]);
    }
  }

  const csvLines = [
    headers.map((h) => sanitizeCsvCellAgainstFormulaInjection(h)).join(','),
    ...rows.map((row) =>
      row.map((cell) => sanitizeCsvCellAgainstFormulaInjection(cell)).join(',')
    ),
  ];

  return {
    reportTitle: meta.title,
    headers,
    rows,
    csvContent: csvLines.join('\n'),
  };
}

// ============================================================================
// 11. MULTIPLE CELEBRATION CONSOLIDATED HOST REPORTING (SECTION 14)
// ============================================================================

export interface CelebrationWiseBahiKhataSummaryItem {
  celebrationId: string;
  celebrationTitle: string;
  celebrationCategory: string;
  ownerUserId?: string;
  ownerEmail?: string;
  confirmedDigitalGiftsInr: number;
  hostRecordedCashGiftsInr: number;
  totalConfirmedMonetaryGiftsInr: number;
  pendingDigitalContributionsInr: number;
  verifiedWishlistContributionsInr: number;
  physicalGiftCount: number;
  pendingReconciliationCount: number;
}

export interface MultiCelebrationHostConsolidatedReport {
  hostOwnerUserId: string;
  hostOwnerEmail: string;
  totalEligibleCelebrationsCount: number;
  consolidatedConfirmedDigitalInr: number;
  consolidatedHostCashInr: number;
  consolidatedTotalConfirmedMonetaryInr: number;
  consolidatedPendingDigitalInr: number;
  consolidatedVerifiedWishlistInr: number;
  consolidatedPhysicalGiftCount: number;
  consolidatedPendingReconciliationCount: number;
  celebrationSummaries: CelebrationWiseBahiKhataSummaryItem[];
  /** Strictly false — recipient gift totals are NEVER included in ShagunShri business revenue */
  includedInShagunShriPlatformRevenue: false;
  strictAccountIsolationVerified: true;
}

/**
 * Section 14 Rules:
 * - Provide consolidated gift summaries across an eligible host's celebrations.
 * - Never combine another user's celebration data.
 * - Do not include gift totals in ShagunShri business revenue.
 */
export function computeMultiCelebrationHostBahiKhataReport(params: {
  allWeddings: DemoWeddingData[];
  hostOwnerUserId: string;
  hostOwnerEmail: string;
}): MultiCelebrationHostConsolidatedReport {
  const cleanUserId = (params.hostOwnerUserId || '').trim();
  const cleanEmail = (params.hostOwnerEmail || '').trim().toLowerCase();

  // Strict account isolation: only include celebrations owned by this host
  const ownedCelebrations = params.allWeddings.filter((w) => {
    const matchesId = cleanUserId && w.ownerUserId === cleanUserId;
    const matchesEmail =
      cleanEmail && (w.ownerEmail || '').trim().toLowerCase() === cleanEmail;
    return Boolean(matchesId || matchesEmail);
  });

  let consolidatedConfirmedDigitalInr = 0;
  let consolidatedHostCashInr = 0;
  let consolidatedTotalConfirmedMonetaryInr = 0;
  let consolidatedPendingDigitalInr = 0;
  let consolidatedVerifiedWishlistInr = 0;
  let consolidatedPhysicalGiftCount = 0;
  let consolidatedPendingReconciliationCount = 0;

  const celebrationSummaries: CelebrationWiseBahiKhataSummaryItem[] =
    ownedCelebrations.map((w) => {
      const summary = computeSmartBahiKhataSummary(w.contributions || []);
      consolidatedConfirmedDigitalInr += summary.totalConfirmedDigitalGiftsInr;
      consolidatedHostCashInr += summary.hostRecordedCashGiftsInr;
      consolidatedTotalConfirmedMonetaryInr += summary.totalConfirmedMonetaryGiftsInr;
      consolidatedPendingDigitalInr += summary.totalPendingDigitalContributionsInr;
      consolidatedVerifiedWishlistInr += summary.totalVerifiedWishlistContributionsInr;
      consolidatedPhysicalGiftCount += summary.physicalGiftCount;
      consolidatedPendingReconciliationCount += summary.reconciliationRequiredCount;

      return {
        celebrationId: w.id || w.slug,
        celebrationTitle: w.coupleNames,
        celebrationCategory: w.celebrationCategory || 'wedding',
        ownerUserId: w.ownerUserId,
        ownerEmail: w.ownerEmail,
        confirmedDigitalGiftsInr: summary.totalConfirmedDigitalGiftsInr,
        hostRecordedCashGiftsInr: summary.hostRecordedCashGiftsInr,
        totalConfirmedMonetaryGiftsInr: summary.totalConfirmedMonetaryGiftsInr,
        pendingDigitalContributionsInr: summary.totalPendingDigitalContributionsInr,
        verifiedWishlistContributionsInr: summary.totalVerifiedWishlistContributionsInr,
        physicalGiftCount: summary.physicalGiftCount,
        pendingReconciliationCount: summary.reconciliationRequiredCount,
      };
    });

  return {
    hostOwnerUserId: cleanUserId,
    hostOwnerEmail: cleanEmail,
    totalEligibleCelebrationsCount: ownedCelebrations.length,
    consolidatedConfirmedDigitalInr,
    consolidatedHostCashInr,
    consolidatedTotalConfirmedMonetaryInr,
    consolidatedPendingDigitalInr,
    consolidatedVerifiedWishlistInr,
    consolidatedPhysicalGiftCount,
    consolidatedPendingReconciliationCount,
    celebrationSummaries,
    includedInShagunShriPlatformRevenue: false,
    strictAccountIsolationVerified: true,
  };
}

// ============================================================================
// 12. CONTROLLED CORRECTIONS & IMMUTABLE AUDIT HISTORY (SECTION 15)
// ============================================================================

export interface ApplyBahiKhataCorrectionInput {
  record: ContributionRecord;
  actorRole: 'host' | 'super_admin' | 'guest';
  authorisedActorReference: string;
  correctionReason: string;
  updates: {
    contributorName?: string;
    relation?: string;
    giftDescription?: string;
    privateNotes?: string;
    bahiKhataStatus?: 'pending_verification' | 'confirmed' | 'rejected';
    reconciliationDiscrepancyType?: BahiKhataReconciliationDiscrepancyType;
    hostReconciliationReviewNote?: string;
    estimatedPhysicalValueInr?: number;
  };
  nowMs?: number;
}

/**
 * Section 15 Rules:
 * - Provide a controlled correction workflow for manual gifts and reconciliation notes.
 * - Do not silently overwrite verified records.
 * - Maintain correction history with originalContributionId, correctionReason,
 *   correctedFields, authorisedActorReference, correctionTimestamp, previousStatus, updatedStatus.
 * - Never allow guests to edit Bahi-Khata records.
 */
export function applyControlledBahiKhataCorrection(
  input: ApplyBahiKhataCorrectionInput
): {
  success: boolean;
  error?: string;
  updatedRecord?: ContributionRecord;
  auditEntry?: BahiKhataCorrectionAuditEntry;
} {
  // 1. Guests are strictly forbidden from editing Bahi-Khata records
  if (input.actorRole === 'guest') {
    return {
      success: false,
      error:
        'Unauthorised action: Guests are never permitted to modify or correct Smart Bahi-Khata records.',
    };
  }

  const cleanReason = (input.correctionReason || '').trim();
  if (cleanReason.length < 4) {
    return {
      success: false,
      error: 'A clear correction reason (minimum 4 characters) is required for the audit log.',
    };
  }

  const cleanActor = (input.authorisedActorReference || '').trim();
  if (!cleanActor) {
    return {
      success: false,
      error: 'An authorised host or Super Admin actor reference is required.',
    };
  }

  const { record, updates } = input;
  const nowIso = new Date(input.nowMs ?? Date.now()).toISOString();
  const previousStatus = record.bahiKhataStatus || 'confirmed';
  const updatedStatus = updates.bahiKhataStatus || previousStatus;

  const correctedFields: Array<{
    fieldName: string;
    previousValue: string;
    updatedValue: string;
  }> = [];

  const registerDiff = (fieldName: string, prevVal: unknown, nextVal: unknown) => {
    if (nextVal !== undefined && String(prevVal ?? '') !== String(nextVal)) {
      correctedFields.push({
        fieldName,
        previousValue: String(prevVal ?? ''),
        updatedValue: String(nextVal),
      });
    }
  };

  registerDiff('contributorName', record.contributorName, updates.contributorName);
  registerDiff('relation', record.relation, updates.relation);
  registerDiff('giftDescription', record.giftDescription, updates.giftDescription);
  registerDiff('privateNotes', record.privateNotes, updates.privateNotes);
  registerDiff('bahiKhataStatus', previousStatus, updates.bahiKhataStatus);
  registerDiff(
    'reconciliationDiscrepancyType',
    record.reconciliationDiscrepancyType,
    updates.reconciliationDiscrepancyType
  );
  registerDiff(
    'hostReconciliationReviewNote',
    record.hostReconciliationReviewNote,
    updates.hostReconciliationReviewNote
  );
  registerDiff(
    'estimatedPhysicalValueInr',
    record.estimatedPhysicalValueInr,
    updates.estimatedPhysicalValueInr
  );

  if (correctedFields.length === 0) {
    return {
      success: false,
      error: 'No field changes were specified for this correction.',
    };
  }

  const auditEntry: BahiKhataCorrectionAuditEntry = {
    correctionId: `CORR-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    originalContributionId: record.id,
    correctionReason: cleanReason,
    correctedFields,
    authorisedActorReference: `${input.actorRole}:${cleanActor}`,
    correctionTimestamp: nowIso,
    previousStatus,
    updatedStatus,
  };

  // Section 7 rule: If a host manually confirms a previously unverified record via correction/reconciliation,
  // its verificationClassification must be 'host_manually_confirmed' (never bank/provider verified).
  let nextClassification = resolveContributionVerificationClassification(record);
  if (
    updatedStatus === 'confirmed' &&
    nextClassification === 'guest_reported_unverified'
  ) {
    nextClassification = 'host_manually_confirmed';
  }

  const updatedRecord: ContributionRecord = {
    ...record,
    contributorName: updates.contributorName ?? record.contributorName,
    relation: updates.relation ?? record.relation,
    giftDescription: updates.giftDescription ?? record.giftDescription,
    privateNotes: updates.privateNotes ?? record.privateNotes,
    bahiKhataStatus: updatedStatus,
    paymentStatus:
      updatedStatus === 'confirmed'
        ? 'succeeded'
        : updatedStatus === 'rejected'
        ? 'failed'
        : 'pending',
    verificationClassification: nextClassification,
    reconciliationDiscrepancyType:
      updates.reconciliationDiscrepancyType ??
      (updatedStatus === 'confirmed' ? 'none' : record.reconciliationDiscrepancyType),
    hostReconciliationReviewNote:
      updates.hostReconciliationReviewNote ?? record.hostReconciliationReviewNote,
    estimatedPhysicalValueInr:
      updates.estimatedPhysicalValueInr ?? record.estimatedPhysicalValueInr,
    reconciledAtIso: nowIso,
    correctionHistory: [...(record.correctionHistory || []), auditEntry],
  };

  return {
    success: true,
    updatedRecord,
    auditEntry,
  };
}

// ============================================================================
// 13. SUPER ADMIN PHASE 7 GOVERNANCE & 4-WAY REVENUE SEPARATION (SECTION 16)
// ============================================================================

export interface SuperAdminBahiKhataGovernanceConfig {
  manualCashGiftRecordingEnabled: boolean;
  manualPhysicalGiftRecordingEnabled: boolean;
  otherManualGiftRecordingEnabled: boolean;
  syntheticBankStatementMatcherEnabled: boolean;
  celebrationModeFeatureEnabled: boolean;
  csvExportPermissionsByPlan: Record<MembershipPlanId, boolean>;
  updatedAtIso: string;
  updatedByEmail: string;
}

export const DEFAULT_SUPER_ADMIN_BAHI_KHATA_GOVERNANCE_CONFIG: SuperAdminBahiKhataGovernanceConfig =
  {
    manualCashGiftRecordingEnabled: true,
    manualPhysicalGiftRecordingEnabled: true,
    otherManualGiftRecordingEnabled: true,
    syntheticBankStatementMatcherEnabled: true,
    celebrationModeFeatureEnabled: true,
    csvExportPermissionsByPlan: {
      shubh: false, // Free Shubh tier gets on-screen preview & basic summary only
      samriddhi: true,
      saubhagya: true,
      utsav: true,
      maharaja: true,
      rajsi: true,
      shahi: true,
    },
    updatedAtIso: '2026-11-29T00:00:00.000Z',
    updatedByEmail: 'adityaa.451485@gmail.com',
  };

export interface SuperAdminFourWayFinancialSeparationSummary {
  /** 1. ShagunShri SaaS Membership Package Joining Fees */
  membershipRevenueInr: number;
  /** 2. ShagunShri SaaS Add-On Revenue (Guest & Celebration packs) */
  addOnRevenueInr: number;
  /** Total ShagunShri Platform SaaS Revenue = membershipRevenueInr + addOnRevenueInr */
  totalShagunShriSaaSRevenueInr: number;
  /** 3. Recipient Gift Amounts (100% belongs to celebration hosts; 0% platform revenue) */
  recipientConfirmedGiftAmountsInr: number;
  recipientPendingGiftAmountsInr: number;
  /** 4. Future Confirmed Provider Charges (Strictly separated; null/0 until live provider active) */
  futureConfirmedProviderChargesInr: number | null;
  futureConfirmedProviderChargesDisplay: string;
  shagunShriGiftCommissionInr: 0;
  duplicateTransactionAttemptCount: number;
  reconciliationRequiredAcrossPlatformCount: number;
}

export function computeSuperAdminFourWayFinancialSeparation(params: {
  membershipRevenueInr: number;
  addOnRevenueInr: number;
  allWeddings: DemoWeddingData[];
  allPaymentRequests: ProviderIndependentPaymentRequest[];
}): SuperAdminFourWayFinancialSeparationSummary {
  let recipientConfirmedGiftAmountsInr = 0;
  let recipientPendingGiftAmountsInr = 0;
  let reconciliationRequiredAcrossPlatformCount = 0;
  let duplicateUtrRecordsCount = 0;

  for (const w of params.allWeddings) {
    const summary = computeSmartBahiKhataSummary(w.contributions || []);
    recipientConfirmedGiftAmountsInr += summary.totalConfirmedMonetaryGiftsInr;
    recipientPendingGiftAmountsInr += summary.totalPendingDigitalContributionsInr;
    reconciliationRequiredAcrossPlatformCount += summary.reconciliationRequiredCount;
    duplicateUtrRecordsCount += (w.contributions || []).filter(
      (c) => c.isDuplicateUtr || c.lifecycleState === 'duplicate_notification'
    ).length;
  }

  const requestDuplicates = params.allPaymentRequests.reduce(
    (sum, r) => sum + (r.duplicateAttemptCount || 0),
    0
  );

  return {
    membershipRevenueInr: params.membershipRevenueInr,
    addOnRevenueInr: params.addOnRevenueInr,
    totalShagunShriSaaSRevenueInr: params.membershipRevenueInr + params.addOnRevenueInr,
    recipientConfirmedGiftAmountsInr,
    recipientPendingGiftAmountsInr,
    futureConfirmedProviderChargesInr: null,
    futureConfirmedProviderChargesDisplay:
      '₹0 / TBD (No live third-party payment provider active)',
    shagunShriGiftCommissionInr: 0,
    duplicateTransactionAttemptCount: duplicateUtrRecordsCount + requestDuplicates,
    reconciliationRequiredAcrossPlatformCount,
  };
}
