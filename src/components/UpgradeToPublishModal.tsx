import React, { useState, useMemo } from 'react';
import {
  X,
  Crown,
  CheckCircle2,
  Globe,
  ShieldCheck,
  Sparkles,
  Tag,
  AlertCircle,
} from 'lucide-react';
import { useTenant } from '../context/TenantContext';
import {
  MembershipPlanId,
  calculatePackageBuilderSummary,
  canPurchaseHeroDesignAddOn,
  formatPaiseToInrDisplay,
  isHeroDesignEntitled,
  isHeroDividerEntitled,
  isHeroPhotoFrameEntitled,
} from '../data/membershipArchitecture';
import {
  TIER_HEADER_ALLOWANCE,
  resolveHeroDesignSpec,
} from '../data/heroDesigns';
import { DemoWeddingData } from '../data/shagunlyData';

interface UpgradeToPublishModalProps {
  isOpen: boolean;
  wedding: DemoWeddingData;
  reasonMessage?: string;
  onClose: () => void;
  onPublished: (publishedWedding?: DemoWeddingData) => void;
}

export const UpgradeToPublishModal: React.FC<UpgradeToPublishModalProps> = ({
  isOpen,
  wedding,
  reasonMessage,
  onClose,
  onPublished,
}) => {
  const {
    membershipPlans,
    addOnPackages,
    promotions,
    upgradePolicy,
    getUserMembershipForWedding,
    getAccountUsageSummaryForWedding,
    purchaseOrUpgradeMembershipTestMode,
  } = useTenant();

  const weddingId = wedding.id || 'wedding_aarav_ananya';
  const currentMembership = getUserMembershipForWedding(weddingId);
  const usageSummary = getAccountUsageSummaryForWedding(weddingId);
  const isCurrentlyFreeShubh = currentMembership.planSlug === 'shubh' || currentMembership.baseJoiningFeePaise === 0;

  const paidPlans = useMemo(
    () =>
      membershipPlans
        .filter((p) => p.isEnabled && p.tierOrder >= 1)
        .sort((a, b) => a.tierOrder - b.tierOrder),
    [membershipPlans]
  );

  const singleCreditAddOn = useMemo(
    () =>
      addOnPackages.find(
        (a) => (a.id === 'addon_events_1' || a.id === 'addon_event_1') && a.isEnabled
      ),
    [addOnPackages]
  );

  const heroDesignAddOn = useMemo(
    () => addOnPackages.find((a) => a.id === 'addon_premium_hero_design' && a.isEnabled),
    [addOnPackages]
  );

  const selectedHeroId = wedding.themeConfig?.heroDesignId;
  const selectedHeroSpec = useMemo(
    () => (selectedHeroId ? resolveHeroDesignSpec(selectedHeroId, wedding.celebrationCategory) : undefined),
    [selectedHeroId, wedding.celebrationCategory]
  );

  const heroNeedsUnlockOnly = useMemo(() => {
    if (isCurrentlyFreeShubh || !selectedHeroId || !selectedHeroSpec) return false;
    const designEntitled = isHeroDesignEntitled(
      selectedHeroId,
      currentMembership,
      weddingId,
      membershipPlans
    );
    if (designEntitled) return false;
    const frameEntitled = isHeroPhotoFrameEntitled(
      wedding.themeConfig?.heroPhotoFrameId,
      currentMembership.tierOrder
    );
    const dividerEntitled = isHeroDividerEntitled(
      wedding.themeConfig?.heroDividerId,
      currentMembership.tierOrder
    );
    const hasCredit =
      wedding.publicationStatus === 'published' || usageSummary.celebrationsRemaining > 0;
    const addOnAllowed = canPurchaseHeroDesignAddOn({
      heroDesignId: selectedHeroId,
      membership: currentMembership,
      weddingId,
    }).allowed;
    return Boolean(heroDesignAddOn && addOnAllowed && frameEntitled && dividerEntitled && hasCredit);
  }, [
    isCurrentlyFreeShubh,
    selectedHeroId,
    selectedHeroSpec,
    currentMembership,
    weddingId,
    membershipPlans,
    wedding.themeConfig?.heroPhotoFrameId,
    wedding.themeConfig?.heroDividerId,
    wedding.publicationStatus,
    usageSummary.celebrationsRemaining,
    heroDesignAddOn,
  ]);

  const [purchaseMode, setPurchaseMode] = useState<'upgrade_plan' | 'buy_credit_addon' | 'buy_hero_addon'>(
    heroNeedsUnlockOnly ? 'buy_hero_addon' : isCurrentlyFreeShubh ? 'upgrade_plan' : 'buy_credit_addon'
  );
  const [selectedPlanId, setSelectedPlanId] = useState<MembershipPlanId>(
    isCurrentlyFreeShubh ? 'saubhagya' : currentMembership.planId
  );
  const [promoCodeInput, setPromoCodeInput] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const effectiveAddOns = useMemo<Record<string, number>>(() => {
    if (!isCurrentlyFreeShubh && purchaseMode === 'buy_hero_addon' && heroDesignAddOn && heroNeedsUnlockOnly) {
      return { [heroDesignAddOn.id]: 1 };
    }
    if (!isCurrentlyFreeShubh && purchaseMode === 'buy_credit_addon' && singleCreditAddOn) {
      return { [singleCreditAddOn.id]: 1 };
    }
    return {};
  }, [isCurrentlyFreeShubh, purchaseMode, heroDesignAddOn, heroNeedsUnlockOnly, singleCreditAddOn]);

  const effectivePlanId: MembershipPlanId =
    !isCurrentlyFreeShubh && (purchaseMode === 'buy_credit_addon' || purchaseMode === 'buy_hero_addon')
      ? currentMembership.planId
      : selectedPlanId;

  const summary = useMemo(
    () =>
      calculatePackageBuilderSummary({
        selectedPlanId: effectivePlanId,
        selectedAddOnQuantities: effectiveAddOns,
        promoCodeInput,
        currentMembership,
        plans: membershipPlans,
        addOns: addOnPackages,
        promotions,
        upgradePolicy,
      }),
    [
      effectivePlanId,
      effectiveAddOns,
      promoCodeInput,
      currentMembership,
      membershipPlans,
      addOnPackages,
      promotions,
      upgradePolicy,
    ]
  );

  if (!isOpen) return null;

  const handleConfirmSandboxUpgradeAndPublish = () => {
    setErrorMsg(null);
    const result = purchaseOrUpgradeMembershipTestMode({
      weddingId,
      planId: effectivePlanId,
      selectedAddOnQuantities: effectiveAddOns,
      promoCode: promoCodeInput,
      resumePublishWeddingId: weddingId,
      targetHeroDesignId:
        purchaseMode === 'buy_hero_addon' && selectedHeroId ? selectedHeroId : undefined,
      targetWeddingId: purchaseMode === 'buy_hero_addon' ? weddingId : undefined,
    });

    if (!result.success) {
      setErrorMsg(result.error || 'Could not activate membership upgrade in sandbox mode.');
      return;
    }
    onPublished(result.autoPublishedWedding || wedding);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upgrade-to-publish-title"
    >
      <div className="bg-white border border-[#E4D5C3] rounded-2xl max-w-3xl w-full max-h-[92vh] overflow-y-auto shadow-xl">
        {/* Header */}
        <div className="p-6 border-b border-[#E4D5C3] bg-[#FAF7F2] flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-[#782F40]">
              Free to Design · Pay to Publish · 0% Gift Commission
            </div>
            <h2
              id="upgrade-to-publish-title"
              className="font-serif-luxury text-2xl sm:text-3xl font-bold text-[#262626]"
            >
              Upgrade to Publish “{wedding.coupleNames}” Live
            </h2>
            <p className="text-xs text-[#262626]/75 leading-relaxed">
              {reasonMessage ||
                (isCurrentlyFreeShubh
                  ? 'Your design work is safely saved as a private draft. Free Shubh Previews include 0 Website Publication Credits — choose a one-time membership below to publish live.'
                  : heroNeedsUnlockOnly && selectedHeroSpec
                  ? `Your selected header design "${selectedHeroSpec.name}" is above ${currentMembership.planName}. Unlock it for this celebration for ₹99 or upgrade your membership tier.`
                  : `You have used ${usageSummary.celebrationsUsed} of ${usageSummary.totalCelebrationAllowance} Website Publication Credits on ${currentMembership.planName}. Upgrade your membership or add +1 Website Publication Credit to publish.`)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Upgrade Modal"
            className="p-2 rounded-lg border border-[#E4D5C3] bg-white text-[#262626] hover:bg-[#FAF7F2] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 text-xs">
          {/* Option Switcher for existing paid hosts */}
          {!isCurrentlyFreeShubh && (singleCreditAddOn || heroNeedsUnlockOnly) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {heroNeedsUnlockOnly && heroDesignAddOn && selectedHeroSpec && (
                <button
                  type="button"
                  onClick={() => setPurchaseMode('buy_hero_addon')}
                  className={`p-3.5 rounded-xl border text-left cursor-pointer transition-colors ${
                    purchaseMode === 'buy_hero_addon'
                      ? 'border-[#782F40] bg-[#782F40]/5'
                      : 'border-[#E4D5C3] bg-[#FAF7F2]'
                  }`}
                >
                  <div className="font-bold text-[#782F40]">
                    Unlock “{selectedHeroSpec.name}” ({formatPaiseToInrDisplay(heroDesignAddOn.feePaise)})
                  </div>
                  <div className="text-[11px] text-[#262626]/70 mt-0.5">
                    One-time ₹99 unlock for this celebration website only (does not add credits, guests, or full tier features).
                  </div>
                </button>
              )}
              {singleCreditAddOn && !heroNeedsUnlockOnly && (
                <button
                  type="button"
                  onClick={() => setPurchaseMode('buy_credit_addon')}
                  className={`p-3.5 rounded-xl border text-left cursor-pointer transition-colors ${
                    purchaseMode === 'buy_credit_addon'
                      ? 'border-[#782F40] bg-[#782F40]/5'
                      : 'border-[#E4D5C3] bg-[#FAF7F2]'
                  }`}
                >
                  <div className="font-bold text-[#782F40]">
                    Add +1 Website Publication Credit ({formatPaiseToInrDisplay(singleCreditAddOn.feePaise)})
                  </div>
                  <div className="text-[11px] text-[#262626]/70 mt-0.5">
                    Publish 1 additional website under your existing {currentMembership.planName} shared guest &amp; validity pool.
                  </div>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setPurchaseMode('upgrade_plan');
                  const nextTier =
                    paidPlans.find((p) => p.tierOrder > currentMembership.tierOrder) ||
                    paidPlans[paidPlans.length - 1];
                  if (nextTier) setSelectedPlanId(nextTier.id);
                }}
                className={`p-3.5 rounded-xl border text-left cursor-pointer transition-colors ${
                  purchaseMode === 'upgrade_plan'
                    ? 'border-[#782F40] bg-[#782F40]/5'
                    : 'border-[#E4D5C3] bg-[#FAF7F2]'
                }`}
              >
                <div className="font-bold text-[#262626]">
                  Upgrade Membership Tier (Credit Applied)
                </div>
                <div className="text-[11px] text-[#262626]/70 mt-0.5">
                  Unlock more Header Designs, Frames, Dividers, Publication Credits, and Guests with existing fee credited.
                </div>
              </button>
            </div>
          )}

          {/* Plan Cards Grid */}
          {(isCurrentlyFreeShubh || purchaseMode === 'upgrade_plan') && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {paidPlans.map((plan) => {
                const isSelected = selectedPlanId === plan.id;
                const isCurrentLowerOrEqual =
                  !isCurrentlyFreeShubh && plan.tierOrder <= currentMembership.tierOrder;
                return (
                  <button
                    key={plan.id}
                    type="button"
                    disabled={isCurrentLowerOrEqual}
                    onClick={() => setSelectedPlanId(plan.id)}
                    className={`p-4 rounded-xl border text-left transition-all flex flex-col justify-between gap-2 ${
                      isCurrentLowerOrEqual
                        ? 'opacity-45 cursor-not-allowed bg-stone-50 border-stone-200'
                        : isSelected
                        ? 'border-[#782F40] bg-[#782F40]/5 ring-1 ring-[#782F40] cursor-pointer'
                        : 'border-[#E4D5C3] bg-[#FAF7F2] hover:border-[#782F40]/60 cursor-pointer'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-serif-luxury text-xl font-bold text-[#782F40]">
                          {plan.name}
                        </span>
                        {plan.isRecommended && (
                          <span className="text-[10px] font-bold text-[#9C6A2C]">
                            Recommended
                          </span>
                        )}
                      </div>
                      <div className="text-lg font-bold text-[#262626] tabular-nums mt-0.5">
                        {formatPaiseToInrDisplay(plan.joiningFeePaise)}
                        <span className="text-[11px] font-normal text-[#262626]/65"> one-time</span>
                      </div>
                    </div>
                    <div className="text-[11px] text-[#262626]/80 space-y-0.5 tabular-nums pt-2 border-t border-[#E4D5C3]/70">
                      <div>
                        <strong>{plan.eventLimit}</strong> Website Publication{' '}
                        {plan.eventLimit === 1 ? 'Credit' : 'Credits'}
                      </div>
                      <div>{plan.guestLimit.toLocaleString('en-IN')} shared guests</div>
                      <div>
                        {plan.headerDesignsAllowance ?? TIER_HEADER_ALLOWANCE[plan.tierOrder] ?? 3} Header Designs ·{' '}
                        {plan.validityDays}d
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Promo Code & Price Summary */}
          <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-1">
                <Tag className="w-4 h-4 text-[#782F40] shrink-0" />
                <input
                  type="text"
                  value={promoCodeInput}
                  onChange={(e) => setPromoCodeInput(e.target.value.toUpperCase())}
                  placeholder="Optional promo code (e.g. SHUBHARAMBH10)"
                  className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs font-mono"
                />
              </div>
              <div className="text-[11px] text-[#262626]/70 tabular-nums shrink-0">
                Post-upgrade: <strong>{summary.totalEvents}</strong> Website Publication Credits ·{' '}
                <strong>{summary.totalGuests.toLocaleString('en-IN')}</strong> guests ·{' '}
                <strong>{summary.totalValidityDays}</strong> days
              </div>
            </div>

            <div className="pt-3 border-t border-[#E4D5C3] space-y-1.5 tabular-nums">
              <div className="flex items-center justify-between">
                <span>
                  {purchaseMode === 'buy_hero_addon' && selectedHeroSpec
                    ? `Single Hero Design Unlock (${selectedHeroSpec.name})`
                    : `${summary.selectedPlan.name} Membership${
                        Object.keys(effectiveAddOns).length > 0 ? ' + Add-On Website Credit' : ''
                      }`}
                </span>
                <span className="font-semibold">
                  {formatPaiseToInrDisplay(summary.subtotalBeforeDiscountPaise)}
                </span>
              </div>
              {summary.upgradeCreditPaise > 0 && (
                <div className="flex items-center justify-between text-emerald-800">
                  <span>Existing Plan Upgrade Credit</span>
                  <span>-{formatPaiseToInrDisplay(summary.upgradeCreditPaise)}</span>
                </div>
              )}
              {summary.promoDiscountPaise > 0 && (
                <div className="flex items-center justify-between text-emerald-800">
                  <span>Promo Discount ({summary.appliedPromo?.code})</span>
                  <span>-{formatPaiseToInrDisplay(summary.promoDiscountPaise)}</span>
                </div>
              )}
              {summary.applicableTaxesPaise > 0 && (
                <div className="flex items-center justify-between text-[#262626]/75">
                  <span>{upgradePolicy.taxLabel}</span>
                  <span>{formatPaiseToInrDisplay(summary.applicableTaxesPaise)}</span>
                </div>
              )}
              <div className="pt-2 border-t border-[#E4D5C3] flex items-center justify-between text-sm font-bold text-[#782F40]">
                <span>Total Payable (Sandbox Simulation)</span>
                <span className="text-lg">{formatPaiseToInrDisplay(summary.totalPayablePaise)}</span>
              </div>
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-900 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Notice */}
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-[11px] flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#782F40] shrink-0 mt-0.5" />
            <div>
              <strong>Sandbox Test Mode (Payments Disabled):</strong> Real billing and payment gateways remain disabled. Confirming below simulates the membership credit upgrade and immediately publishes your saved celebration website without any real charge. Once published, re-editing consumes 0 extra credits.
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-[#E4D5C3] bg-[#FAF7F2] flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-lg bg-white border border-[#E4D5C3] text-xs font-semibold text-[#262626] cursor-pointer"
          >
            Keep Saved as Private Draft
          </button>
          <button
            type="button"
            onClick={handleConfirmSandboxUpgradeAndPublish}
            className="px-5 py-2.5 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <Globe className="w-4 h-4 text-[#E4D5C3]" />
            <span>
              Activate ({formatPaiseToInrDisplay(summary.totalPayablePaise)}) &amp; Publish Website Live
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default UpgradeToPublishModal;
