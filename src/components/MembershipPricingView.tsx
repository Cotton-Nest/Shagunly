import React, { useState, useRef } from 'react';
import {
  Check,
  Sparkles,
  ShieldCheck,
  Crown,
  Users,
  Globe,
  Clock,
  Gift,
  Plus,
  Minus,
  ArrowRight,
  Tag,
  AlertCircle,
  CheckCircle2,
  Sliders,
  Layers,
  Info,
  Zap,
  HeartHandshake,
  Palette,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useTenant } from '../context/TenantContext';
import {
  MembershipPlanId,
  DesignAssistancePackageId,
  CELEBRATION_CATEGORIES,
  FEATURE_ENTITLEMENTS_CATALOG,
  calculatePackageBuilderSummary,
  formatPaiseToInrDisplay,
  isPlanEntitledToFeature,
} from '../data/membershipArchitecture';

interface MembershipPricingViewProps {
  onNavigateDashboard?: () => void;
  onOpenCreateModal?: () => void;
}

const PRICING_FAQS: Array<{ q: string; a: string }> = [
  {
    q: 'What can I do on the Free Preview (Shubh) plan before paying?',
    a: 'You can design your full celebration website draft, customise text and starter layouts, preview your gift wishlist and digital invitation card, and test up to 5 synthetic demo guests for 15 days. Public publishing, live Direct Shagun QR activation, public sharing, and standalone software add-ons remain locked until you upgrade.',
  },
  {
    q: 'How do Website Publication Credits work?',
    a: 'Each published independent celebration website consumes 1 Website Publication Credit. Editing copy, changing themes or colours, uploading gallery photos, adding internal ceremonies (such as Haldi, Mehendi, Sangeet, and Reception), republishing, or toggling Post-Celebration Mode consumes 0 additional credits. Deleting or archiving an already-published website does not restore credits.',
  },
  {
    q: 'Do Additional Website Credits increase my Guest Allowance or Validity?',
    a: 'No. Additional Website Publication Credits (+1 for ₹399 through +10 for ₹2,499) increase only the number of independent websites your account can publish. Your shared guest pool and membership validity are expanded separately using Additional Guest Packs or Validity Extensions.',
  },
  {
    q: 'Is ShagunShri gift commission still 0%?',
    a: 'Yes. ShagunShri charges 0% commission on Direct UPI gifts across every membership tier and website. Third-party payment provider charges or government taxes, if an optional third-party payment gateway is chosen in a future phase, apply separately.',
  },
  {
    q: 'What does "We Design For You" cover, and does it unlock locked plan features?',
    a: 'We Design For You (Basic ₹499, Premium ₹999, Exclusive ₹1,999 per website) is an optional human-delivered setup concierge where our design specialists arrange your theme, palette, and text layout using a sanitised brief. It never unlocks locked software features, extra guest limits, or higher-tier themes automatically.',
  },
  {
    q: 'Does Custom Domain Integration (₹999) include domain purchase?',
    a: 'No. The ₹999 add-on covers platform-side custom domain integration and DNS mapping guidance. Third-party domain registration and annual renewal fees are paid directly by you to your domain registrar.',
  },
];

export const MembershipPricingView: React.FC<MembershipPricingViewProps> = ({
  onNavigateDashboard,
  onOpenCreateModal,
}) => {
  const {
    activeWedding,
    activeMembership,
    activeAccountUsageSummary,
    membershipPlans,
    addOnPackages,
    designAssistancePackages,
    promotions,
    upgradePolicy,
    purchaseOrUpgradeMembershipTestMode,
  } = useTenant();

  const [selectedPlanId, setSelectedPlanId] = useState<MembershipPlanId>(
    activeMembership.planId === 'shubh' ? 'saubhagya' : activeMembership.planId
  );
  const [selectedAddOnQuantities, setSelectedAddOnQuantities] = useState<Record<string, number>>(
    {}
  );
  const [selectedDesignPackageId, setSelectedDesignPackageId] = useState<
    DesignAssistancePackageId | undefined
  >(undefined);
  const [designWebsitesCount, setDesignWebsitesCount] = useState<number>(1);
  const [promoCodeInput, setPromoCodeInput] = useState<string>('');
  const [activeAddOnTab, setActiveAddOnTab] = useState<
    'event_pack' | 'guest_pack' | 'validity_pack' | 'premium_feature'
  >('event_pack');
  const [showFullComparison, setShowFullComparison] = useState<boolean>(true);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [activationStatus, setActivationStatus] = useState<{
    type: 'success' | 'error';
    title: string;
    message: string;
    orderRef?: string;
  } | null>(null);

  const builderRef = useRef<HTMLDivElement>(null);
  const comparisonRef = useRef<HTMLDivElement>(null);

  const enabledPlans = [...membershipPlans]
    .filter((p) => p.isEnabled)
    .sort((a, b) => a.tierOrder - b.tierOrder);

  const enabledDesignPackages = designAssistancePackages.filter((p) => p.isEnabled);

  const summary = calculatePackageBuilderSummary({
    selectedPlanId,
    selectedAddOnQuantities,
    selectedDesignPackageId,
    designWebsitesCount,
    promoCodeInput,
    currentMembership: activeMembership,
    plans: enabledPlans,
    addOns: addOnPackages,
    designPackages: enabledDesignPackages,
    promotions,
    upgradePolicy,
  });

  const handleSelectPlanForBuilder = (planId: MembershipPlanId, scrollToBuilder = true) => {
    setSelectedPlanId(planId);
    if (planId === 'shubh') {
      setSelectedAddOnQuantities({});
    }
    setActivationStatus(null);
    if (scrollToBuilder && builderRef.current) {
      builderRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleAdjustAddOnQuantity = (
    addOnId: string,
    delta: number,
    maxQuantity = 10,
    scrollToBuilder = false
  ) => {
    if (selectedPlanId === 'shubh') {
      setSelectedPlanId('samriddhi');
    }
    setSelectedAddOnQuantities((prev) => {
      const current = prev[addOnId] || 0;
      const next = Math.max(0, Math.min(maxQuantity, current + delta));
      const updated = { ...prev };
      if (next === 0) {
        delete updated[addOnId];
      } else {
        updated[addOnId] = next;
      }
      return updated;
    });
    setActivationStatus(null);
    if (scrollToBuilder && builderRef.current) {
      builderRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSelectDesignPackage = (
    pkgId: DesignAssistancePackageId | undefined,
    scrollToBuilder = false
  ) => {
    setSelectedDesignPackageId(pkgId);
    setActivationStatus(null);
    if (scrollToBuilder && builderRef.current) {
      builderRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleActivateSandboxPurchase = () => {
    const result = purchaseOrUpgradeMembershipTestMode({
      weddingId: activeWedding.id,
      planId: selectedPlanId,
      selectedAddOnQuantities,
      selectedDesignPackageId,
      designWebsitesCount,
      promoCode: promoCodeInput,
    });

    if (result.success && result.membership && result.order) {
      setActivationStatus({
        type: 'success',
        title: `${result.membership.planName} Package Activated (Sandbox Mode)`,
        message: `${activeWedding.coupleNames} now has ${result.membership.totalEventAllowance} Website Publication Credits, ${result.membership.totalGuestAllowance.toLocaleString(
          'en-IN'
        )} guests, and ${result.membership.totalValidityDays} days validity.${
          result.designRequests && result.designRequests.length > 0
            ? ` We Design For You (${result.designRequests[0].packageName}) request queued cleanly.`
            : ''
        } Order Ref: ${result.order.orderRef}`,
        orderRef: result.order.orderRef,
      });
      setSelectedAddOnQuantities({});
      setSelectedDesignPackageId(undefined);
    } else {
      setActivationStatus({
        type: 'error',
        title: 'Unable to Activate Package',
        message: result.error || 'Please review your selected membership and add-ons.',
      });
    }
  };

  const creditPacks = addOnPackages.filter(
    (a) => a.isEnabled && a.category === 'event_pack'
  );
  const guestPacks = addOnPackages.filter(
    (a) => a.isEnabled && a.category === 'guest_pack'
  );
  const validityPacks = addOnPackages.filter(
    (a) => a.isEnabled && a.category === 'validity_pack'
  );
  const featureAddOns = addOnPackages.filter(
    (a) => a.isEnabled && a.category === 'premium_feature'
  );

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#262626] pb-24">
      {/* HERO BANNER */}
      <section className="border-b border-[#E4D5C3] bg-white pt-12 pb-14 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto text-center space-y-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#782F40]">
            ShagunShri Celebration Architecture · Payments Disabled (Sandbox Preview)
          </p>

          <h1
            className="text-4xl sm:text-5xl lg:text-6xl font-semibold text-[#782F40] tracking-tight leading-tight max-w-4xl mx-auto"
            style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
          >
            Free to Design. Pay to Publish. Celebrate Without Gift Commission.
          </h1>

          <p className="max-w-3xl mx-auto text-sm sm:text-base text-[#262626]/80 leading-relaxed">
            Design and preview your celebration website free on Shubh. When you are ready to go live
            for family &amp; friends, activate a one-time membership from{' '}
            <strong className="text-[#782F40] tabular-nums">₹499</strong> — keeping{' '}
            <strong className="text-emerald-800">0% ShagunShri gift commission</strong> on every
            Direct UPI blessing.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs sm:text-sm font-medium text-[#262626]/80 pt-1">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#782F40]" />
              0% ShagunShri Gift Commission
            </span>
            <span className="text-[#B89A5E]">·</span>
            <span className="inline-flex items-center gap-1.5">
              <Globe className="w-4 h-4 text-[#782F40]" />
              1 Website Credit = 1 Published Site
            </span>
            <span className="text-[#B89A5E]">·</span>
            <span className="inline-flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-[#782F40]" />
              0 Extra Credits for Re-Edits
            </span>
            <span className="text-[#B89A5E]">·</span>
            <span className="inline-flex items-center gap-1.5">
              <Palette className="w-4 h-4 text-[#782F40]" />
              Optional We Design For You Concierge
            </span>
          </div>

          <p className="text-[11px] text-[#262626]/65 max-w-2xl mx-auto">
            Optional third-party payment provider charges or government taxes, if you enable a
            future third-party payment gateway, are separate from ShagunShri&apos;s permanent 0%
            platform gift commission.
          </p>

          {/* 13 Supported Celebration Categories */}
          <div className="pt-4 border-t border-[#E4D5C3]/70 max-w-5xl mx-auto">
            <p className="text-[11px] uppercase tracking-widest text-[#9C6A2C] font-semibold mb-2">
              Supported Across All 13 Celebration Categories
            </p>
            <p className="text-xs text-[#262626]/80 leading-relaxed">
              {CELEBRATION_CATEGORIES.map((c) => c.label).join(' · ')}
            </p>
          </div>

          {/* Active Host Account Status Bar */}
          <div className="max-w-4xl mx-auto bg-[#FAF7F2] rounded-xl border border-[#B89A5E]/60 p-4 flex flex-col sm:flex-row items-center justify-between gap-4 text-left">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#782F40] text-[#FAF7F2] flex items-center justify-center shrink-0">
                <Crown className="w-5 h-5 text-[#E4D5C3]" />
              </div>
              <div className="space-y-0.5">
                <div className="text-[11px] uppercase tracking-wider text-[#9C6A2C] font-semibold">
                  Active Host Workspace: {activeWedding.coupleNames}
                </div>
                <div className="text-sm font-semibold text-[#262626] tabular-nums">
                  Plan: <span className="text-[#782F40]">{activeMembership.planName}</span> ·{' '}
                  {activeAccountUsageSummary.celebrationsRemaining} /{' '}
                  {activeAccountUsageSummary.totalCelebrationAllowance} Publication Credits Ready ·{' '}
                  {activeMembership.totalGuestAllowance.toLocaleString('en-IN')} Guests ·{' '}
                  {activeMembership.totalValidityDays} Days Validity
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  builderRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }
                className="px-3.5 py-2 rounded-lg bg-[#782F40] text-white text-xs font-semibold hover:bg-[#5E2331] transition-colors cursor-pointer"
              >
                Configure Your Package
              </button>
              {onNavigateDashboard && (
                <button
                  type="button"
                  onClick={onNavigateDashboard}
                  className="px-3.5 py-2 rounded-lg border border-[#782F40]/35 bg-white text-[#782F40] text-xs font-semibold hover:bg-[#782F40]/5 transition-colors cursor-pointer"
                >
                  Host Dashboard
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 1: 7 MEMBERSHIP CARDS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-6 gap-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-widest text-[#9C6A2C]">
              Section 1 · One-Time Membership Plans
            </span>
            <h2
              className="text-3xl sm:text-4xl font-semibold text-[#782F40] mt-1"
              style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
            >
              Choose Your Celebration Membership
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() =>
                builderRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white border border-[#782F40] text-[#782F40] text-xs font-semibold hover:bg-[#782F40]/5 cursor-pointer"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Configure Package</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setShowFullComparison(true);
                comparisonRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#782F40] text-white text-xs font-semibold hover:bg-[#5E2331] cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Compare All 7 Plans</span>
            </button>
          </div>
        </div>

        <div className="mb-6 p-4 rounded-xl bg-white border border-[#E4D5C3] flex items-start gap-3 text-xs text-[#262626]/85">
          <Info className="w-4 h-4 text-[#782F40] shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <strong className="text-[#782F40]">Publication Credits &amp; Unlimited Edits:</strong>{' '}
            Each independent published website consumes <strong>1 Website Publication Credit</strong>.
            Updating copy, switching themes, managing ceremonies, republishing changes, or toggling
            Post-Celebration Mode consumes <strong>0 extra credits</strong>. Archiving or deleting a
            published website does not restore consumed credits.
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {enabledPlans.map((plan) => {
            const isCurrentUserPlan = activeMembership.planId === plan.id;
            const isSelectedInBuilder = selectedPlanId === plan.id;
            const isFreePreview = plan.id === 'shubh' || plan.eventLimit === 0;

            return (
              <div
                key={plan.id}
                className={`rounded-2xl flex flex-col justify-between p-6 bg-white transition-colors ${
                  plan.isRecommended
                    ? 'border-2 border-[#782F40]'
                    : isSelectedInBuilder
                    ? 'border-2 border-[#B89A5E]'
                    : 'border border-[#E4D5C3]'
                }`}
              >
                <div>
                  {(plan.badgeText || isCurrentUserPlan) && (
                    <div className="flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wider mb-1.5">
                      <span className="text-[#782F40]">{plan.badgeText || ''}</span>
                      {isCurrentUserPlan && (
                        <span className="text-emerald-800">Active Plan</span>
                      )}
                    </div>
                  )}

                  <h3
                    className="text-2xl font-semibold text-[#782F40]"
                    style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
                  >
                    {plan.name}
                  </h3>
                  <p className="text-xs text-[#262626]/70 mt-1 min-h-[34px]">{plan.tagline}</p>

                  {/* Price Block */}
                  <div className="mt-4 pb-4 border-b border-[#E4D5C3]">
                    <div className="flex items-baseline gap-2 tabular-nums">
                      <span
                        className="text-3xl sm:text-4xl font-bold text-[#262626]"
                        style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
                      >
                        {plan.joiningFeePaise === 0
                          ? 'Free Preview'
                          : formatPaiseToInrDisplay(plan.joiningFeePaise)}
                      </span>
                      <span className="text-xs text-[#262626]/65 font-medium">
                        {plan.joiningFeePaise === 0 ? 'Private Draft' : 'one-time'}
                      </span>
                    </div>
                    <div className="mt-1 text-[11px] text-emerald-800 font-semibold">
                      0% ShagunShri Gift Commission
                    </div>
                  </div>

                  {/* Core Allowances */}
                  <div className="mt-4 grid grid-cols-3 gap-2 bg-[#FAF7F2] rounded-xl p-3 border border-[#E4D5C3]/80 text-center tabular-nums">
                    <div>
                      <div className="text-sm font-bold text-[#262626]">
                        {plan.eventLimit}
                      </div>
                      <div className="text-[10px] text-[#262626]/65 uppercase">
                        {plan.eventLimit === 1 ? 'Website Credit' : 'Website Credits'}
                      </div>
                    </div>
                    <div className="border-x border-[#E4D5C3]">
                      <div className="text-sm font-bold text-[#262626]">
                        {plan.guestLimit.toLocaleString('en-IN')}
                      </div>
                      <div className="text-[10px] text-[#262626]/65 uppercase">
                        {isFreePreview ? 'Demo Guests' : 'Guests'}
                      </div>
                    </div>
                    <div>
                      <div className="text-sm font-bold text-[#262626]">{plan.validityDays}d</div>
                      <div className="text-[10px] text-[#262626]/65 uppercase">
                        {plan.validityLabel}
                      </div>
                    </div>
                  </div>

                  {/* Key Entitlements */}
                  <div className="mt-4 space-y-1.5 text-xs text-[#262626]/85">
                    <div className="flex items-center justify-between py-1 border-b border-[#E4D5C3]/50">
                      <span className="text-[#262626]/65">Themes:</span>
                      <span className="font-semibold text-[#782F40]">{plan.themesAllowanceLabel}</span>
                    </div>
                    <div className="flex items-center justify-between py-1 border-b border-[#E4D5C3]/50">
                      <span className="text-[#262626]/65">Wishlist Items:</span>
                      <span className="font-semibold text-[#262626] tabular-nums">
                        {plan.wishlistItemsLimit === -1
                          ? `Unlimited (${plan.wishlistFairUseCap} cap)`
                          : `Up to ${plan.wishlistItemsLimit}`}
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-1 border-b border-[#E4D5C3]/50">
                      <span className="text-[#262626]/65">Publishing:</span>
                      <span className="font-semibold text-[#262626]">
                        {isFreePreview ? 'Private Preview Only' : 'Public Publishing Live'}
                      </span>
                    </div>
                  </div>

                  {/* Highlights */}
                  <ul className="mt-4 space-y-1.5 text-xs text-[#262626]/85">
                    {plan.highlights.map((feat, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-[#782F40] shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 pt-4 border-t border-[#E4D5C3]/60">
                  {isFreePreview ? (
                    <button
                      type="button"
                      onClick={() => {
                        if (onOpenCreateModal) {
                          onOpenCreateModal();
                        } else {
                          handleSelectPlanForBuilder(plan.id, true);
                        }
                      }}
                      className="w-full py-2.5 px-4 rounded-xl bg-[#FAF7F2] text-[#782F40] border border-[#782F40]/45 hover:bg-[#782F40] hover:text-white text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <span>Start Designing for Free</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleSelectPlanForBuilder(plan.id, true)}
                      className={`w-full py-2.5 px-4 rounded-xl text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                        plan.isRecommended || isSelectedInBuilder
                          ? 'bg-[#782F40] text-white hover:bg-[#5E2331]'
                          : 'bg-[#FAF7F2] text-[#782F40] border border-[#782F40]/45 hover:bg-[#782F40] hover:text-white'
                      }`}
                    >
                      <span>
                        {isSelectedInBuilder
                          ? `Selected in Builder (${plan.name})`
                          : `Select ${plan.name} · ${formatPaiseToInrDisplay(plan.joiningFeePaise)}`}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION 2: FULL FEATURE ENTITLEMENT COMPARISON MATRIX */}
      <section
        ref={comparisonRef}
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 scroll-mt-20"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <div>
            <span className="text-xs font-semibold uppercase tracking-widest text-[#9C6A2C]">
              Section 2 · Complete Plan Comparison Matrix
            </span>
            <h2
              className="text-3xl font-semibold text-[#782F40] mt-1"
              style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
            >
              Compare All 7 Membership Tiers
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setShowFullComparison((prev) => !prev)}
            className="px-4 py-2 rounded-lg border border-[#E4D5C3] bg-white text-xs font-semibold text-[#782F40] hover:border-[#782F40] self-start sm:self-auto cursor-pointer"
          >
            {showFullComparison ? 'Collapse Matrix' : 'Expand Matrix'}
          </button>
        </div>

        {showFullComparison && (
          <div className="bg-white rounded-2xl border border-[#E4D5C3] overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[960px] tabular-nums">
              <thead>
                <tr className="border-b-2 border-[#E4D5C3] bg-[#FAF7F2]">
                  <th className="p-4 text-xs font-bold uppercase tracking-wider text-[#262626] w-72">
                    Entitlement / Allowance
                  </th>
                  {enabledPlans.map((plan) => (
                    <th
                      key={plan.id}
                      className={`p-3.5 text-center ${
                        plan.isRecommended ? 'bg-[#782F40]/5' : ''
                      }`}
                    >
                      <div
                        className="text-base font-bold text-[#782F40]"
                        style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
                      >
                        {plan.name}
                      </div>
                      <div className="text-xs font-bold text-[#262626]">
                        {plan.joiningFeePaise === 0
                          ? 'Free Preview'
                          : formatPaiseToInrDisplay(plan.joiningFeePaise)}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4D5C3]/70 text-xs">
                <tr className="bg-[#FAF7F2]/50">
                  <td className="p-3.5 font-semibold text-[#262626]">
                    Website Publication Credits
                  </td>
                  {enabledPlans.map((plan) => (
                    <td key={plan.id} className="p-3.5 text-center font-bold text-[#782F40]">
                      {plan.eventLimit === 0 ? '0 (Draft Only)' : plan.eventLimit}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3.5 font-semibold text-[#262626]">Guest Allowance</td>
                  {enabledPlans.map((plan) => (
                    <td key={plan.id} className="p-3.5 text-center font-bold text-[#262626]">
                      {plan.guestLimit.toLocaleString('en-IN')}{' '}
                      {plan.id === 'shubh' ? 'demo' : ''}
                    </td>
                  ))}
                </tr>
                <tr className="bg-[#FAF7F2]/50">
                  <td className="p-3.5 font-semibold text-[#262626]">Validity</td>
                  {enabledPlans.map((plan) => (
                    <td key={plan.id} className="p-3.5 text-center font-medium text-[#262626]">
                      {plan.validityDays}d ({plan.validityLabel})
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3.5 font-semibold text-[#262626]">Gift Wishlist Limit</td>
                  {enabledPlans.map((plan) => (
                    <td key={plan.id} className="p-3.5 text-center font-semibold text-[#782F40]">
                      {plan.wishlistItemsLimit === -1
                        ? `Unlimited (${plan.wishlistFairUseCap})`
                        : `${plan.wishlistItemsLimit} items`}
                    </td>
                  ))}
                </tr>
                <tr className="bg-[#FAF7F2]/50">
                  <td className="p-3.5 font-semibold text-[#262626]">
                    ShagunShri Gift Commission
                  </td>
                  {enabledPlans.map((plan) => (
                    <td key={plan.id} className="p-3.5 text-center font-bold text-emerald-800">
                      0%
                    </td>
                  ))}
                </tr>

                {FEATURE_ENTITLEMENTS_CATALOG.map((feature) => (
                  <tr key={feature.key} className="hover:bg-[#FAF7F2]/60 transition-colors">
                    <td className="p-3.5">
                      <div className="font-medium text-[#262626]">
                        {feature.label}
                        {feature.implementationStatus === 'coming_soon' && (
                          <span className="ml-2 text-[10px] font-semibold text-[#9C6A2C]">
                            · Planned
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#262626]/60 mt-0.5">
                        {feature.description}
                      </div>
                    </td>
                    {enabledPlans.map((plan) => {
                      const entitled = isPlanEntitledToFeature(plan.tierOrder, feature.key);
                      return (
                        <td
                          key={plan.id}
                          className={`p-3.5 text-center ${
                            plan.isRecommended ? 'bg-[#782F40]/[0.03]' : ''
                          }`}
                        >
                          {entitled ? (
                            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-100 text-emerald-800">
                              <Check className="w-3.5 h-3.5" />
                            </span>
                          ) : (
                            <span className="text-[#262626]/25">—</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* SECTION 3, 4, 5, 6: STANDALONE ADD-ONS OVERVIEW */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 space-y-12">
        {/* SECTION 3: ADDITIONAL WEBSITE PUBLICATION CREDITS */}
        <div className="space-y-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-widest text-[#9C6A2C]">
              Section 3 · Additional Website Publication Credits
            </span>
            <h2
              className="text-3xl font-semibold text-[#782F40] mt-1"
              style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
            >
              Publish Multiple Celebrations on One Account
            </h2>
            <p className="text-xs sm:text-sm text-[#262626]/75 mt-1">
              Website Publication Credits are shared across your paid host account. Adding website
              credits does <strong>not</strong> increase guest allowance or plan validity.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {creditPacks.map((pack) => {
              const qty = selectedAddOnQuantities[pack.id] || 0;
              return (
                <div
                  key={pack.id}
                  className={`p-4 rounded-xl bg-white border flex flex-col justify-between gap-3 ${
                    qty > 0 ? 'border-2 border-[#782F40]' : 'border-[#E4D5C3]'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="font-semibold text-sm text-[#262626]">{pack.name}</div>
                    <div
                      className="text-2xl font-bold text-[#782F40] tabular-nums"
                      style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
                    >
                      {formatPaiseToInrDisplay(pack.feePaise)}
                    </div>
                    <p className="text-[11px] text-[#262626]/70">{pack.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAdjustAddOnQuantity(pack.id, 1, 10, true)}
                    className="w-full py-2 px-3 rounded-lg bg-[#FAF7F2] hover:bg-[#782F40] hover:text-white border border-[#782F40]/35 text-[#782F40] text-xs font-semibold transition-colors cursor-pointer"
                  >
                    {qty > 0 ? `Added (${qty}) · +1 More` : 'Add to Builder'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* SECTION 4 & 5: ADDITIONAL GUEST PACKS & VALIDITY EXTENSIONS */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* SECTION 4: ADDITIONAL GUEST PACKS */}
          <div className="space-y-4">
            <div>
              <span className="text-xs font-semibold uppercase tracking-widest text-[#9C6A2C]">
                Section 4 · Additional Guest Packs
              </span>
              <h3
                className="text-2xl font-semibold text-[#782F40] mt-1"
                style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
              >
                Expand Your Shared Guest Pool
              </h3>
            </div>
            <div className="bg-white rounded-2xl border border-[#E4D5C3] divide-y divide-[#E4D5C3]/70">
              {guestPacks.map((pack) => {
                const qty = selectedAddOnQuantities[pack.id] || 0;
                return (
                  <div
                    key={pack.id}
                    className="p-3.5 flex items-center justify-between gap-3 text-xs tabular-nums"
                  >
                    <div>
                      <div className="font-semibold text-sm text-[#262626]">{pack.name}</div>
                      <div className="text-[#262626]/65">{pack.description}</div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-bold text-sm text-[#782F40]">
                        {formatPaiseToInrDisplay(pack.feePaise)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleAdjustAddOnQuantity(pack.id, 1, 10, true)}
                        className="px-3 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] hover:border-[#782F40] font-semibold cursor-pointer"
                      >
                        {qty > 0 ? `+1 (${qty})` : 'Add'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* SECTION 5: VALIDITY EXTENSIONS */}
          <div className="space-y-4">
            <div>
              <span className="text-xs font-semibold uppercase tracking-widest text-[#9C6A2C]">
                Section 5 · Validity Extensions
              </span>
              <h3
                className="text-2xl font-semibold text-[#782F40] mt-1"
                style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
              >
                Keep Memories &amp; Bahi-Khata Active Longer
              </h3>
            </div>
            <div className="bg-white rounded-2xl border border-[#E4D5C3] divide-y divide-[#E4D5C3]/70">
              {validityPacks.map((pack) => {
                const qty = selectedAddOnQuantities[pack.id] || 0;
                return (
                  <div
                    key={pack.id}
                    className="p-3.5 flex items-center justify-between gap-3 text-xs tabular-nums"
                  >
                    <div>
                      <div className="font-semibold text-sm text-[#262626]">{pack.name}</div>
                      <div className="text-[#262626]/65">{pack.description}</div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-bold text-sm text-[#782F40]">
                        {formatPaiseToInrDisplay(pack.feePaise)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleAdjustAddOnQuantity(pack.id, 1, 10, true)}
                        className="px-3 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] hover:border-[#782F40] font-semibold cursor-pointer"
                      >
                        {qty > 0 ? `+1 (${qty})` : 'Add'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* SECTION 6: PREMIUM FEATURE ADD-ONS */}
        <div className="space-y-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-widest text-[#9C6A2C]">
              Section 6 · Premium Feature Add-Ons
            </span>
            <h2
              className="text-3xl font-semibold text-[#782F40] mt-1"
              style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
            >
              Upgrade Specific Capabilities Without Switching Tiers
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {featureAddOns.map((addOn) => {
              const qty = selectedAddOnQuantities[addOn.id] || 0;
              return (
                <div
                  key={addOn.id}
                  className={`p-5 rounded-xl bg-white border flex flex-col justify-between gap-3 ${
                    qty > 0 ? 'border-2 border-[#782F40]' : 'border-[#E4D5C3]'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2 tabular-nums">
                      <h3 className="font-semibold text-sm text-[#262626]">{addOn.name}</h3>
                      <span className="font-bold text-base text-[#782F40]">
                        {formatPaiseToInrDisplay(addOn.feePaise)}
                      </span>
                    </div>
                    <p className="text-xs text-[#262626]/75 leading-relaxed">
                      {addOn.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAdjustAddOnQuantity(addOn.id, qty > 0 ? -1 : 1, 1, true)}
                    className={`w-full py-2 px-3 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                      qty > 0
                        ? 'bg-[#782F40] text-white'
                        : 'bg-[#FAF7F2] border border-[#E4D5C3] text-[#782F40] hover:border-[#782F40]'
                    }`}
                  >
                    {qty > 0 ? 'Included in Package (Click to Remove)' : 'Add to Package'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 7: WE DESIGN FOR YOU (HUMAN-DELIVERED CONCIERGE ASSISTANCE) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14">
        <div className="space-y-2 mb-6">
          <span className="text-xs font-semibold uppercase tracking-widest text-[#9C6A2C]">
            Section 7 · We Design For You (Per-Website Concierge Service)
          </span>
          <h2
            className="text-3xl font-semibold text-[#782F40]"
            style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
          >
            Prefer Our Specialists to Design Your Celebration Website?
          </h2>
          <p className="text-xs sm:text-sm text-[#262626]/75 max-w-3xl">
            Human-delivered design setup priced strictly per website. Design Assistance covers layout,
            colour harmony, typography pairing, and approved gallery arrangement using sanitised briefs
            only — and <strong>never</strong> unlocks locked software plan features automatically.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {enabledDesignPackages.map((pkg) => {
            const isSelected = selectedDesignPackageId === pkg.id;
            return (
              <div
                key={pkg.id}
                className={`p-6 rounded-2xl bg-white flex flex-col justify-between gap-4 ${
                  isSelected ? 'border-2 border-[#782F40]' : 'border border-[#E4D5C3]'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-baseline justify-between gap-2 tabular-nums">
                    <h3
                      className="text-2xl font-semibold text-[#262626]"
                      style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
                    >
                      {pkg.name}
                    </h3>
                    <span className="text-2xl font-bold text-[#782F40]">
                      {formatPaiseToInrDisplay(pkg.feePaise)}
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-[#782F40]">
                    Per Website ·{' '}
                    {pkg.revisionLimit === 0
                      ? '0 Revisions'
                      : `${pkg.revisionLimit} Revision${pkg.revisionLimit > 1 ? 's' : ''} Included`}
                  </div>
                  <p className="text-xs text-[#262626]/75 leading-relaxed">{pkg.summary}</p>
                  <ul className="space-y-1.5 text-xs text-[#262626]/85 pt-1">
                    {pkg.includes.map((inc: string) => (
                      <li key={inc} className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                        <span>{inc}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleSelectDesignPackage(isSelected ? undefined : pkg.id, true)
                  }
                  className={`w-full py-2.5 px-4 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-[#782F40] text-white'
                      : 'bg-[#FAF7F2] border border-[#782F40]/40 text-[#782F40] hover:bg-[#782F40] hover:text-white'
                  }`}
                >
                  {isSelected
                    ? `Selected (${pkg.name})`
                    : `Add ${pkg.name} to Package`}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION 8: CONFIGURE YOUR PACKAGE (INTERACTIVE BUILDER) */}
      <section
        ref={builderRef}
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 scroll-mt-20"
      >
        <div className="bg-white rounded-3xl border-2 border-[#E4D5C3] overflow-hidden">
          <div className="bg-[#782F40] text-[#FAF7F2] px-6 sm:px-8 py-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 text-xs uppercase tracking-widest text-[#E4D5C3] font-semibold">
                <Sliders className="w-3.5 h-3.5" />
                <span>Section 8 · Configure Your Package</span>
              </div>
              <h2
                className="text-2xl sm:text-3xl font-semibold mt-1"
                style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
              >
                Live Membership, Website Credits &amp; Design Package Builder
              </h2>
              <p className="text-xs sm:text-sm text-[#FAF7F2]/80 mt-1">
                Combine any membership tier with extra website publication credits, guest packs,
                validity extensions, premium features, and We Design For You concierge assistance.
              </p>
            </div>
            <div className="text-right shrink-0">
              <div className="text-[11px] uppercase tracking-wider text-[#E4D5C3]">
                Sandbox Combination Check
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedPlanId('saubhagya');
                  setSelectedAddOnQuantities({ addon_events_1: 1 });
                  setSelectedDesignPackageId('design_basic');
                  setDesignWebsitesCount(1);
                  setActivationStatus(null);
                }}
                className="mt-1 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-semibold cursor-pointer tabular-nums"
              >
                Preset: Saubhagya + 1 Website + Basic Design (₹1,797)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-8 p-6 sm:p-8 border-b lg:border-b-0 lg:border-r border-[#E4D5C3] space-y-8">
              {/* STEP 1 */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-[#782F40]">
                    1. Base Membership Tier
                  </h3>
                  <span className="text-xs text-[#262626]/65">
                    0% ShagunShri gift commission across all tiers
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
                  {enabledPlans.map((plan) => {
                    const active = selectedPlanId === plan.id;
                    return (
                      <button
                        key={plan.id}
                        type="button"
                        onClick={() => handleSelectPlanForBuilder(plan.id, false)}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          active
                            ? 'bg-[#782F40] text-white border-[#782F40]'
                            : 'bg-[#FAF7F2] text-[#262626] border-[#E4D5C3] hover:border-[#782F40]/50'
                        }`}
                      >
                        <div className="font-semibold text-sm truncate">{plan.name}</div>
                        <div
                          className={`text-xs font-bold mt-0.5 tabular-nums ${
                            active ? 'text-[#E4D5C3]' : 'text-[#782F40]'
                          }`}
                        >
                          {plan.joiningFeePaise === 0
                            ? 'Free'
                            : formatPaiseToInrDisplay(plan.joiningFeePaise)}
                        </div>
                        <div
                          className={`text-[10px] mt-1 tabular-nums ${
                            active ? 'text-white/85' : 'text-[#262626]/65'
                          }`}
                        >
                          {plan.eventLimit}w · {plan.guestLimit}g
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {selectedPlanId === 'shubh' && (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="text-xs text-amber-950">
                    <strong>Shubh Free Preview (0 Website Publication Credits):</strong> Private draft
                    mode only. Choose <strong>Samriddhi (₹499)</strong> or{' '}
                    <strong>Saubhagya (₹899)</strong> to publish live or add standalone software packs.
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedPlanId('saubhagya')}
                    className="px-3 py-1.5 rounded-lg bg-[#782F40] text-white text-xs font-semibold shrink-0 cursor-pointer"
                  >
                    Select Saubhagya (₹899)
                  </button>
                </div>
              )}

              {summary.recommendedHigherPlan && (
                <div className="p-4 rounded-2xl bg-[#FAF7F2] border-2 border-[#782F40] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="space-y-0.5">
                    <div className="text-xs font-bold uppercase tracking-wider text-[#782F40]">
                      Smart Value Recommendation
                    </div>
                    <p className="text-xs sm:text-sm font-medium text-[#262626]">
                      {summary.recommendedHigherPlan.reason}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (summary.recommendedHigherPlan) {
                        setSelectedPlanId(summary.recommendedHigherPlan.plan.id);
                        setSelectedAddOnQuantities({});
                      }
                    }}
                    className="px-4 py-2 rounded-xl bg-[#782F40] text-white text-xs font-semibold hover:bg-[#5E2331] shrink-0 cursor-pointer tabular-nums"
                  >
                    Switch to {summary.recommendedHigherPlan.plan.name} (
                    {formatPaiseToInrDisplay(
                      summary.recommendedHigherPlan.plan.joiningFeePaise
                    )}
                    )
                  </button>
                </div>
              )}

              {/* STEP 2 */}
              <div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-[#782F40]">
                    2. Website Credits, Guest Packs, Validity &amp; Features
                  </h3>
                  {Object.keys(selectedAddOnQuantities).length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedAddOnQuantities({})}
                      className="text-xs text-[#782F40] underline cursor-pointer self-start"
                    >
                      Clear software add-ons
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 border-b border-[#E4D5C3] pb-3 mb-4">
                  {[
                    { id: 'event_pack' as const, label: 'Website Credits', icon: Globe },
                    { id: 'guest_pack' as const, label: 'Guest Packs', icon: Users },
                    { id: 'validity_pack' as const, label: 'Validity Extensions', icon: Clock },
                    { id: 'premium_feature' as const, label: 'Premium Features', icon: Crown },
                  ].map((tab) => {
                    const active = activeAddOnTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveAddOnTab(tab.id)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                          active
                            ? 'bg-[#782F40] text-white'
                            : 'bg-[#FAF7F2] text-[#262626] border border-[#E4D5C3] hover:border-[#782F40]/40'
                        }`}
                      >
                        <tab.icon className="w-3.5 h-3.5" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {addOnPackages
                    .filter((a) => a.isEnabled && a.category === activeAddOnTab)
                    .map((addOn) => {
                      const qty = selectedAddOnQuantities[addOn.id] || 0;
                      const isAlreadyIncludedInPlan =
                        (addOn.includedFromTierOrder !== undefined &&
                          summary.selectedPlan.tierOrder >= addOn.includedFromTierOrder) ||
                        (addOn.entitlementGranted === 'remove_shagunshri_branding' &&
                          summary.selectedPlan.removeBrandingIncluded);
                      const maxQty =
                        addOn.category === 'premium_feature' &&
                        (addOn.entitlementGranted === 'remove_shagunshri_branding' ||
                          addOn.entitlementGranted === 'custom_domain_integration' ||
                          addOn.entitlementGranted === 'celebration_memories_book')
                          ? 1
                          : 10;

                      return (
                        <div
                          key={addOn.id}
                          className={`p-4 rounded-xl border flex items-center justify-between gap-3 ${
                            isAlreadyIncludedInPlan
                              ? 'bg-emerald-50/50 border-emerald-200'
                              : qty > 0
                              ? 'bg-[#FAF7F2] border-2 border-[#782F40]'
                              : 'bg-white border-[#E4D5C3]'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 tabular-nums">
                              <span className="font-semibold text-sm text-[#262626]">
                                {addOn.name}
                              </span>
                              <span className="text-xs font-bold text-[#782F40]">
                                {formatPaiseToInrDisplay(addOn.feePaise)}
                              </span>
                            </div>
                            <p className="text-xs text-[#262626]/70 mt-0.5">{addOn.description}</p>
                            {isAlreadyIncludedInPlan && (
                              <span className="inline-flex items-center gap-1 mt-1.5 text-[11px] font-semibold text-emerald-800">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Included in {summary.selectedPlan.name}
                              </span>
                            )}
                          </div>

                          {!isAlreadyIncludedInPlan && (
                            <div className="flex items-center gap-2 shrink-0 tabular-nums">
                              <button
                                type="button"
                                onClick={() => handleAdjustAddOnQuantity(addOn.id, -1, maxQty)}
                                disabled={qty === 0}
                                className="w-7 h-7 rounded-lg border border-[#E4D5C3] bg-white flex items-center justify-center disabled:opacity-40 cursor-pointer"
                                aria-label={`Decrease ${addOn.name}`}
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="w-6 text-center text-xs font-bold">{qty}</span>
                              <button
                                type="button"
                                onClick={() => handleAdjustAddOnQuantity(addOn.id, 1, maxQty)}
                                disabled={qty >= maxQty}
                                className="w-7 h-7 rounded-lg bg-[#782F40] text-white flex items-center justify-center disabled:opacity-40 cursor-pointer"
                                aria-label={`Increase ${addOn.name}`}
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                </div>
              </div>

              {/* STEP 3: WE DESIGN FOR YOU */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-[#782F40]">
                    3. Optional We Design For You (Per-Website Service)
                  </h3>
                  {selectedDesignPackageId && (
                    <div className="flex items-center gap-2 text-xs tabular-nums">
                      <span className="text-[#262626]/70">Websites covered:</span>
                      <button
                        type="button"
                        onClick={() => setDesignWebsitesCount((c) => Math.max(1, c - 1))}
                        className="w-6 h-6 rounded border border-[#E4D5C3] flex items-center justify-center cursor-pointer"
                      >
                        -
                      </button>
                      <span className="font-bold w-4 text-center">{designWebsitesCount}</span>
                      <button
                        type="button"
                        onClick={() => setDesignWebsitesCount((c) => Math.min(10, c + 1))}
                        className="w-6 h-6 rounded border border-[#E4D5C3] flex items-center justify-center cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                  <button
                    type="button"
                    onClick={() => setSelectedDesignPackageId(undefined)}
                    className={`p-3 rounded-xl border text-left cursor-pointer ${
                      !selectedDesignPackageId
                        ? 'border-[#782F40] bg-[#782F40]/5'
                        : 'border-[#E4D5C3] bg-[#FAF7F2]'
                    }`}
                  >
                    <div className="font-semibold">Self-Design (DIY)</div>
                    <div className="text-[#782F40] font-bold mt-0.5 tabular-nums">₹0</div>
                  </button>
                  {enabledDesignPackages.map((pkg) => {
                    const active = selectedDesignPackageId === pkg.id;
                    return (
                      <button
                        key={pkg.id}
                        type="button"
                        onClick={() => setSelectedDesignPackageId(pkg.id)}
                        className={`p-3 rounded-xl border text-left cursor-pointer ${
                          active
                            ? 'border-[#782F40] bg-[#782F40]/5'
                            : 'border-[#E4D5C3] bg-[#FAF7F2]'
                        }`}
                      >
                        <div className="font-semibold">{pkg.name}</div>
                        <div className="text-[#782F40] font-bold mt-0.5 tabular-nums">
                          {formatPaiseToInrDisplay(pkg.feePaise)} / site
                        </div>
                        <div className="text-[10px] text-[#262626]/65 mt-0.5">
                          {pkg.revisionLimit} revision{pkg.revisionLimit === 1 ? '' : 's'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* LIVE PACKAGE SUMMARY */}
            <div className="lg:col-span-4 bg-[#FAF7F2] p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-4 border-b border-[#E4D5C3]">
                  <div>
                    <span className="text-[11px] uppercase tracking-wider text-[#9C6A2C] font-semibold">
                      Live Package Breakdown
                    </span>
                    <h3
                      className="text-2xl font-semibold text-[#782F40]"
                      style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
                    >
                      {summary.selectedPlan.name} Configuration
                    </h3>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 bg-white rounded-xl p-3 border border-[#E4D5C3] text-center tabular-nums">
                  <div>
                    <div className="text-[10px] text-[#262626]/65 uppercase">Website Credits</div>
                    <div className="text-base font-bold text-[#782F40]">{summary.totalEvents}</div>
                  </div>
                  <div className="border-x border-[#E4D5C3]">
                    <div className="text-[10px] text-[#262626]/65 uppercase">Shared Guests</div>
                    <div className="text-base font-bold text-[#782F40]">
                      {summary.totalGuests.toLocaleString('en-IN')}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[#262626]/65 uppercase">Validity</div>
                    <div className="text-base font-bold text-[#782F40]">
                      {summary.totalValidityDays}d
                    </div>
                  </div>
                </div>

                <div className="mt-5 space-y-2 text-xs tabular-nums">
                  <div className="flex items-center justify-between">
                    <span>Base Plan ({summary.selectedPlan.name})</span>
                    <span className="font-semibold">
                      {formatPaiseToInrDisplay(summary.basePlanFeePaise)}
                    </span>
                  </div>

                  {summary.lineItems.map((li) => (
                    <div
                      key={li.addOn.id}
                      className="flex items-center justify-between text-[#262626]/85"
                    >
                      <span>
                        {li.addOn.name} × {li.quantity}
                      </span>
                      <span className="font-semibold">
                        {formatPaiseToInrDisplay(li.subtotalPaise)}
                      </span>
                    </div>
                  ))}

                  {summary.selectedDesignPackage && summary.designAssistanceTotalPaise > 0 && (
                    <div className="flex items-center justify-between text-[#782F40] font-medium">
                      <span>
                        {summary.selectedDesignPackage.name} × {summary.designWebsitesCount} site(s)
                      </span>
                      <span className="font-semibold">
                        {formatPaiseToInrDisplay(summary.designAssistanceTotalPaise)}
                      </span>
                    </div>
                  )}

                  {summary.upgradeCreditPaise > 0 && (
                    <div className="flex items-center justify-between text-emerald-800 font-medium pt-1 border-t border-[#E4D5C3]/60">
                      <span>Existing Plan Credit ({activeMembership.planName})</span>
                      <span>- {formatPaiseToInrDisplay(summary.upgradeCreditPaise)}</span>
                    </div>
                  )}

                  {summary.promoDiscountPaise > 0 && summary.appliedPromo && (
                    <div className="flex items-center justify-between text-emerald-800 font-medium">
                      <span>Promo ({summary.appliedPromo.code})</span>
                      <span>- {formatPaiseToInrDisplay(summary.promoDiscountPaise)}</span>
                    </div>
                  )}

                  {summary.applicableTaxesPaise > 0 && (
                    <div className="flex items-center justify-between text-[#262626]/75">
                      <span>{upgradePolicy.taxLabel || 'Applicable Taxes (GST)'}</span>
                      <span>+ {formatPaiseToInrDisplay(summary.applicableTaxesPaise)}</span>
                    </div>
                  )}
                </div>

                <div className="mt-5 pt-4 border-t border-[#E4D5C3]">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#262626]/70 mb-1.5">
                    Promo Code (SHAGUN10 / UTSAV100)
                  </label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Tag className="w-3.5 h-3.5 text-[#9C6A2C] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={promoCodeInput}
                        onChange={(e) => setPromoCodeInput(e.target.value.toUpperCase())}
                        placeholder="Enter promo code"
                        className="w-full pl-8 pr-3 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs uppercase font-semibold"
                      />
                    </div>
                  </div>
                  {summary.promoError && (
                    <p className="text-[11px] text-amber-800 mt-1">{summary.promoError}</p>
                  )}
                </div>
              </div>

              <div className="mt-6 pt-4 border-t-2 border-[#E4D5C3]">
                <div className="flex items-baseline justify-between mb-1 tabular-nums">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#262626]/75">
                    Total Payable
                  </span>
                  <span
                    className="text-3xl font-bold text-[#782F40]"
                    style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
                  >
                    {formatPaiseToInrDisplay(summary.totalPayablePaise)}
                  </span>
                </div>
                <div className="text-[11px] text-[#262626]/65 flex items-center justify-between mb-4 tabular-nums">
                  <span>0% ShagunShri Gift Commission</span>
                  <span>Sandbox Simulation</span>
                </div>

                <button
                  type="button"
                  onClick={handleActivateSandboxPurchase}
                  className="w-full py-3.5 px-5 rounded-xl bg-[#782F40] text-white text-sm font-semibold hover:bg-[#5E2331] transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-[#E4D5C3]" />
                  <span>
                    Activate Sandbox Package ({formatPaiseToInrDisplay(summary.totalPayablePaise)})
                  </span>
                </button>

                <p className="mt-2 text-[11px] text-center text-[#262626]/65">
                  Preview Version — Payments Disabled. Activates sandbox entitlements cleanly for
                  testing without financial charges.
                </p>

                {activationStatus && (
                  <div
                    className={`mt-4 p-3.5 rounded-xl border text-xs ${
                      activationStatus.type === 'success'
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                        : 'bg-rose-50 border-rose-300 text-rose-950'
                    }`}
                  >
                    <div className="font-bold flex items-center gap-1.5">
                      {activationStatus.type === 'success' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-rose-700 shrink-0" />
                      )}
                      <span>{activationStatus.title}</span>
                    </div>
                    <p className="mt-1 leading-relaxed">{activationStatus.message}</p>
                    {activationStatus.type === 'success' && onNavigateDashboard && (
                      <button
                        type="button"
                        onClick={onNavigateDashboard}
                        className="mt-2.5 inline-flex items-center gap-1 font-semibold text-[#782F40] underline cursor-pointer"
                      >
                        <span>Open Host Dashboard</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 9: FREQUENTLY ASKED QUESTIONS (FAQS) */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-16">
        <div className="text-center mb-8">
          <span className="text-xs font-semibold uppercase tracking-widest text-[#9C6A2C]">
            Section 9 · Frequently Asked Questions
          </span>
          <h2
            className="text-3xl font-semibold text-[#782F40] mt-1"
            style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
          >
            Membership, Credits &amp; Design Assistance FAQ
          </h2>
        </div>

        <div className="space-y-3">
          {PRICING_FAQS.map((item, idx) => {
            const isOpen = openFaqIdx === idx;
            return (
              <div key={item.q} className="bg-white rounded-xl border border-[#E4D5C3]">
                <button
                  type="button"
                  onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                  className="w-full px-5 py-4 flex items-center justify-between text-left gap-4 cursor-pointer"
                >
                  <span className="font-semibold text-sm text-[#262626]">{item.q}</span>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-[#782F40] shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#782F40] shrink-0" />
                  )}
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-xs sm:text-sm text-[#262626]/80 leading-relaxed border-t border-[#E4D5C3]/50 pt-3">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* BOTTOM CTA */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-14">
        <div className="bg-[#782F40] rounded-3xl p-8 sm:p-10 text-center text-[#FAF7F2]">
          <HeartHandshake className="w-9 h-9 text-[#E4D5C3] mx-auto mb-3" />
          <h2
            className="text-3xl sm:text-4xl font-semibold"
            style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
          >
            Start Designing Free — Publish Only When Ready
          </h2>
          <p className="mt-2 text-sm text-[#FAF7F2]/85 max-w-2xl mx-auto">
            Draft your celebration website, invitation card, and wishlist on Shubh Free Preview,
            then activate Samriddhi (₹499) or Saubhagya (₹899) to go live with 0% ShagunShri gift
            commission.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {onOpenCreateModal && (
              <button
                type="button"
                onClick={onOpenCreateModal}
                className="px-6 py-3 rounded-xl bg-[#FAF7F2] text-[#782F40] text-sm font-bold hover:bg-[#E4D5C3] transition-colors cursor-pointer"
              >
                Start Designing for Free
              </button>
            )}
            {onNavigateDashboard && (
              <button
                type="button"
                onClick={onNavigateDashboard}
                className="px-6 py-3 rounded-xl border border-[#E4D5C3]/50 text-[#FAF7F2] text-sm font-semibold hover:bg-white/10 transition-colors cursor-pointer"
              >
                Open Host Dashboard
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};

export default MembershipPricingView;
