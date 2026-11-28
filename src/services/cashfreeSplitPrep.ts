/**
 * Shagunly Modular Payment & Split Settlement Architecture (Step 3 — Section 13)
 *
 * Prepared for future integration with Cashfree Easy Split or another approved
 * Indian payment provider after written provider approval and adult business owner KYC.
 *
 * CRITICAL SAFETY BOUNDARY:
 * - Live payment APIs are NOT active.
 * - Real money is NEVER collected.
 * - Payment API secrets are NEVER exposed in frontend code.
 * - All currency calculations use integer paise to prevent floating-point drift.
 * - Historical transactions permanently retain the commission rate (in basis points)
 *   applicable at the exact moment the transaction was created.
 */

export type PaymentLifecycleStatus = 'succeeded' | 'pending' | 'failed' | 'refunded';
export type SplitSettlementStatus =
  | 'allocated_demo'
  | 'pending_beneficiary_kyc'
  | 'settled_demo'
  | 'held_for_review';
export type RefundLifecycleStatus = 'none' | 'partial_refund_demo' | 'full_refund_demo';
export type BeneficiaryKycStatus =
  | 'not_started'
  | 'pending'
  | 'under_review'
  | 'verified'
  | 'rejected'
  | 'action_required';

export interface CashfreeEasySplitPreparedRecord {
  providerName: 'Cashfree Easy Split (Prepared Architecture)';
  isSimulatedDemonstration: true;
  providerOrderReference: string;
  providerPaymentReference: string;
  beneficiaryReference: string;
  settlementReference: string;
  idempotencyKey: string;
  weddingId: string;
  coupleNames: string;
  goalId: string;
  goalTitle: string;
  contributorName: string;
  isAnonymous: boolean;
  /** Applicable commission rate locked at creation time (e.g. 3% = 300 bps) */
  appliedCommissionPercent: number;
  appliedCommissionBps: number;
  /** 1. Wedding gift value (100% intended allocation to couple) */
  giftAmountPaise: number;
  giftAmountInr: number;
  /** 2. Gross platform service fee charged to guest */
  platformServiceFeePaise: number;
  platformServiceFeeInr: number;
  /** Total payable by wedding guest (1 + 2) */
  totalPayablePaise: number;
  totalPayableInr: number;
  /** 3. Estimated payment processing charge (kept separate from gross commission) */
  paymentProcessingChargePaise: number;
  paymentProcessingChargeInr: number;
  /** 4. Estimated split settlement routing charge */
  settlementExpensePaise: number;
  settlementExpenseInr: number;
  /** 5. Applicable taxes (simulated 18% GST on platform service fee) */
  applicableTaxesPaise: number;
  applicableTaxesInr: number;
  /** 6. Refund adjustments */
  refundAdjustmentPaise: number;
  refundAdjustmentInr: number;
  /** Intended couple allocation (never counted as Shagunly revenue) */
  intendedCoupleAllocationPaise: number;
  intendedCoupleAllocationInr: number;
  /** Gross platform revenue (= platformServiceFee) */
  grossPlatformRevenuePaise: number;
  grossPlatformRevenueInr: number;
  /** 7. Estimated net platform revenue after processing, settlement & tax deductions */
  estimatedNetPlatformRevenuePaise: number;
  estimatedNetPlatformRevenueInr: number;
  paymentStatus: PaymentLifecycleStatus;
  settlementStatus: SplitSettlementStatus;
  refundStatus: RefundLifecycleStatus;
  verificationStatus: BeneficiaryKycStatus;
  createdAtIso: string;
  displayDate: string;
}

/**
 * Architectural interface for future server-side signed webhook verification
 * and duplicate transaction (idempotency) prevention.
 */
export interface PreparedPaymentWebhookVerificationContract {
  verifyWebhookSignature: (rawPayload: string, signatureHeader: string, timestampHeader: string) => boolean;
  checkIdempotencyKey: (idempotencyKey: string) => Promise<boolean>;
  recordSplitSettlementEvent: (providerOrderRef: string, settlementRef: string) => Promise<void>;
}

/**
 * Computes an exact integer-paise financial breakdown for a wedding gift transaction.
 *
 * Example at 3% (300 bps) on ₹10,000 gift:
 * - Wedding gift: ₹10,000 (1,000,000 paise)
 * - Shagunly service fee (3%): ₹300 (30,000 paise)
 * - Total payable by guest: ₹10,300 (1,030,000 paise)
 * - Intended couple allocation: ₹10,000 (1,000,000 paise)
 * - Gross Shagunly service fee: ₹300 (30,000 paise)
 * - Simulated processing charge (~1.2% of total or ₹124) & GST (18% of fee = ₹54)
 *   are accounted separately so gross commission is never confused with net profit.
 */
export function calculateDetailedCommissionBreakdownPaise(
  giftAmountInr: number,
  commissionPercent = 3,
  feeEnabled = true
) {
  const safeGiftInr = Math.max(0, Math.round(Number(giftAmountInr) || 0));
  const giftAmountPaise = safeGiftInr * 100;

  const effectivePercent = feeEnabled ? Math.max(0, Number(commissionPercent) || 0) : 0;
  const appliedCommissionBps = Math.round(effectivePercent * 100);

  // Gross platform service fee in integer paise
  const platformServiceFeePaise = Math.round((giftAmountPaise * appliedCommissionBps) / 10000);
  const totalPayablePaise = giftAmountPaise + platformServiceFeePaise;

  // Separate estimated payment gateway processing charge (simulated 1.00% of total payable)
  const paymentProcessingChargePaise =
    platformServiceFeePaise > 0 ? Math.round((totalPayablePaise * 100) / 10000) : 0;

  // Separate estimated split settlement routing expense (simulated ₹15 = 1500 paise when fee > 0)
  const settlementExpensePaise = platformServiceFeePaise > 0 ? 1500 : 0;

  // Applicable simulated taxes (18% GST on gross platform commission)
  const applicableTaxesPaise = Math.round((platformServiceFeePaise * 1800) / 10000);

  const intendedCoupleAllocationPaise = giftAmountPaise;
  const grossPlatformRevenuePaise = platformServiceFeePaise;

  // Net platform revenue = Gross fee - processing charge - settlement charge - applicable tax
  const estimatedNetPlatformRevenuePaise = Math.max(
    0,
    grossPlatformRevenuePaise -
      paymentProcessingChargePaise -
      settlementExpensePaise -
      applicableTaxesPaise
  );

  return {
    appliedCommissionPercent: effectivePercent,
    appliedCommissionBps,
    giftAmountPaise,
    giftAmountInr: Math.round(giftAmountPaise / 100),
    platformServiceFeePaise,
    platformServiceFeeInr: Math.round(platformServiceFeePaise / 100),
    totalPayablePaise,
    totalPayableInr: Math.round(totalPayablePaise / 100),
    paymentProcessingChargePaise,
    paymentProcessingChargeInr: Number((paymentProcessingChargePaise / 100).toFixed(2)),
    settlementExpensePaise,
    settlementExpenseInr: Number((settlementExpensePaise / 100).toFixed(2)),
    applicableTaxesPaise,
    applicableTaxesInr: Number((applicableTaxesPaise / 100).toFixed(2)),
    refundAdjustmentPaise: 0,
    refundAdjustmentInr: 0,
    intendedCoupleAllocationPaise,
    intendedCoupleAllocationInr: Math.round(intendedCoupleAllocationPaise / 100),
    grossPlatformRevenuePaise,
    grossPlatformRevenueInr: Math.round(grossPlatformRevenuePaise / 100),
    estimatedNetPlatformRevenuePaise,
    estimatedNetPlatformRevenueInr: Number((estimatedNetPlatformRevenuePaise / 100).toFixed(2)),
  };
}
