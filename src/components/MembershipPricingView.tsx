import React, { useState, useRef } from 'react';
import {
  Check,
  Sparkles,
  ShieldCheck,
  Crown,
  Users,
  Calendar,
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
} from 'lucide-react';
import { useTenant } from '../context/TenantContext';
import {
  MembershipPlanId,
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

export const MembershipPricingView: React.FC<MembershipPricingViewProps> = ({
  onNavigateDashboard,
  onOpenCreateModal,
}) => {
  const {
    activeWedding,
    activeMembership,
    membershipPlans,
    addOnPackages,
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
  const [promoCodeInput, setPromoCodeInput] = useState<string>('');
  const [activeAddOnTab, setActiveAddOnTab] = useState<
    'guest_pack' | 'event_pack' | 'validity_pack' | 'premium_feature'
  >('guest_pack');
  const [showFullComparison, setShowFullComparison] = useState<boolean>(true);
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

  const summary = calculatePackageBuilderSummary({
    selectedPlanId,
    selectedAddOnQuantities,
    promoCodeInput,
    currentMembership: activeMembership,
    plans: enabledPlans,
    addOns: addOnPackages,
    promotions,
    upgradePolicy,
  });

  const handleSelectPlanForBuilder = (planId: MembershipPlanId, scrollToBuilder = true) => {
    setSelectedPlanId(planId);
    if (planId === 'shubh') {
      // Clear add-ons when selecting free Shubh plan
      setSelectedAddOnQuantities({});
    }
    setActivationStatus(null);
    if (scrollToBuilder && builderRef.current) {
      builderRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleAdjustAddOnQuantity = (addOnId: string, delta: number, maxQuantity = 10) => {
    if (selectedPlanId === 'shubh') {
      // Auto-upgrade selection in builder to Samriddhi if user clicks an add-on while on Shubh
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
  };

  const handleActivateTestModePurchase = () => {
    const result = purchaseOrUpgradeMembershipTestMode({
      weddingId: activeWedding.id,
      planId: selectedPlanId,
      selectedAddOnQuantities,
      promoCode: promoCodeInput,
    });

    if (result.success && result.membership && result.order) {
      setActivationStatus({
        type: 'success',
        title: `${result.membership.planName} Membership Activated (Test Mode)`,
        message: `Your celebration (${activeWedding.coupleNames}) now has ${result.membership.totalGuestAllowance.toLocaleString(
          'en-IN'
        )} guests, ${result.membership.totalEventAllowance} events, and ${
          result.membership.totalValidityDays
        } days validity. Order Ref: ${result.order.orderRef}`,
        orderRef: result.order.orderRef,
      });
      setSelectedAddOnQuantities({});
    } else {
      setActivationStatus({
        type: 'error',
        title: 'Unable to Activate Package',
        message: result.error || 'Please check your selected membership and add-ons.',
      });
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#262626] pb-24">
      {/* HERO HEADER */}
      <section className="relative overflow-hidden border-b border-[#E4D5C3] bg-gradient-to-b from-[#782F40]/[0.05] via-[#FAF7F2] to-[#FAF7F2] pt-12 pb-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#782F40]/10 border border-[#782F40]/25 text-[#782F40] text-xs font-semibold tracking-wider uppercase mb-5">
            <Sparkles className="w-3.5 h-3.5 text-[#B89A5E]" />
            <span>ShagunShri V2.0 · Celebration Management & Digital Gifting Platform</span>
          </div>

          <h1
            className="text-4xl sm:text-5xl lg:text-6xl font-semibold text-[#782F40] tracking-tight leading-tight"
            style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
          >
            Every Occasion. Every Celebration.
          </h1>

          <p
            className="mt-3 text-2xl sm:text-3xl font-semibold text-[#9C6A2C]"
            style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
          >
            100% Shagun. 0% Commission.
          </p>

          <p className="mt-4 max-w-3xl mx-auto text-base sm:text-lg text-[#262626]/80 leading-relaxed">
            No compulsory 3% gift commission. No guest service fees. No monthly subscriptions.
            Receive 100% of your Shagun and wishlist contributions directly into your own bank
            account via UPI, and choose a transparent one-time membership tailored to your guest
            count.
          </p>

          {/* 5 Core Value Pillars (Section 10) */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
            {[
              { icon: ShieldCheck, label: '100% Shagun. 0% Commission.' },
              { icon: CheckCircle2, label: 'No Monthly Subscription' },
              { icon: Zap, label: 'Direct UPI Gifting' },
              { icon: Gift, label: 'Dedicated Gift Wishlist & Bahi-Khata' },
              { icon: Crown, label: 'One-Time Joining Fee (Starts at ₹0)' },
            ].map((item, idx) => (
              <div
                key={idx}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white border border-[#E4D5C3] shadow-xs text-xs sm:text-sm font-medium text-[#262626]"
              >
                <item.icon className="w-4 h-4 text-[#782F40] shrink-0" />
                <span>{item.label}</span>
              </div>
            ))}
          </div>

          {/* 13 Celebration Categories Showcase (Section 4) */}
          <div className="mt-8 pt-6 border-t border-[#E4D5C3]/70 max-w-5xl mx-auto">
            <p className="text-xs uppercase tracking-widest text-[#9C6A2C] font-semibold mb-3">
              Supported Across All 13 Celebration Categories
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {CELEBRATION_CATEGORIES.map((cat) => (
                <span
                  key={cat.id}
                  className="px-3 py-1 rounded-md bg-white/90 border border-[#E4D5C3] text-xs font-medium text-[#262626]/85 hover:border-[#782F40] hover:text-[#782F40] transition-colors"
                  title={cat.description}
                >
                  {cat.label}
                </span>
              ))}
            </div>
          </div>

          {/* Active Host Membership Banner */}
          <div className="mt-8 max-w-3xl mx-auto bg-white rounded-xl border border-[#B89A5E]/50 p-4 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4 text-left">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#782F40] text-[#FAF7F2] flex items-center justify-center font-semibold shrink-0">
                <Crown className="w-5 h-5 text-[#E4D5C3]" />
              </div>
              <div>
                <div className="text-xs uppercase tracking-wider text-[#9C6A2C] font-semibold">
                  Active Host Account: {activeWedding.coupleNames} (
                  {activeWedding.celebrationCategory || 'Wedding'})
                </div>
                <div className="text-sm font-semibold text-[#262626]">
                  Current Plan:{' '}
                  <span className="text-[#782F40]">{activeMembership.planName}</span> ·{' '}
                  {activeMembership.totalGuestAllowance.toLocaleString('en-IN')} Guests ·{' '}
                  {activeMembership.totalEventAllowance} Events ·{' '}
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
                className="px-3.5 py-2 rounded-lg bg-[#782F40] text-white text-xs font-semibold hover:bg-[#6D1F34] transition-colors cursor-pointer"
              >
                Customise Package
              </button>
              {onNavigateDashboard && (
                <button
                  type="button"
                  onClick={onNavigateDashboard}
                  className="px-3.5 py-2 rounded-lg border border-[#782F40]/30 text-[#782F40] text-xs font-semibold hover:bg-[#782F40]/5 transition-colors cursor-pointer"
                >
                  Host Dashboard
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 7 MEMBERSHIP PLAN CARDS (Sections 5, 6, 10) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-widest text-[#9C6A2C]">
              One-Time Joining Fee · Zero Commission
            </span>
            <h2
              className="text-3xl sm:text-4xl font-semibold text-[#782F40] mt-1"
              style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
            >
              Choose Your Celebration Membership
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() =>
                builderRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white border border-[#782F40] text-[#782F40] text-xs sm:text-sm font-semibold hover:bg-[#782F40]/5 transition-colors cursor-pointer"
            >
              <Sliders className="w-4 h-4" />
              <span>Customise Package with Add-Ons</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setShowFullComparison(true);
                comparisonRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#782F40] text-white text-xs sm:text-sm font-semibold hover:bg-[#6D1F34] transition-colors cursor-pointer"
            >
              <Layers className="w-4 h-4" />
              <span>Compare All 7 Memberships</span>
            </button>
          </div>
        </div>

        {/* Phase 3 Clarity Callout: Independent Celebration vs. Internal Ceremony Schedule */}
        <div className="mb-6 p-4 rounded-xl bg-white border border-[#E4D5C3] flex items-start gap-3 text-xs text-[#262626]/85">
          <Info className="w-4 h-4 text-[#782F40] shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <strong className="text-[#782F40]">Celebration vs. Internal Ceremony Schedule:</strong>{' '}
            Your membership&apos;s <strong>Celebration / Event</strong> allowance covers{' '}
            <strong>independent published celebration websites</strong> (such as a Wedding,
            Engagement, Housewarming, or Milestone Birthday) with a shared guest pool across all
            of them. Adding multiple <strong>internal ceremonies</strong> inside one celebration
            (like Haldi, Mehendi, Sangeet, Baraat, and Reception) does{' '}
            <strong>not</strong> consume extra celebration slots.
          </div>
        </div>

        {/* Responsive Grid of 7 Plans */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {enabledPlans.map((plan) => {
            const isCurrentUserPlan = activeMembership.planId === plan.id;
            const isSelectedInBuilder = selectedPlanId === plan.id;

            return (
              <div
                key={plan.id}
                className={`relative rounded-2xl transition-all duration-200 flex flex-col justify-between p-6 ${
                  plan.isRecommended
                    ? 'bg-white border-2 border-[#782F40] shadow-lg ring-4 ring-[#782F40]/10'
                    : isSelectedInBuilder
                    ? 'bg-white border-2 border-[#B89A5E] shadow-md'
                    : 'bg-white border border-[#E4D5C3] shadow-xs hover:border-[#B89A5E]'
                }`}
              >
                {plan.badgeText && (
                  <div
                    className={`absolute -top-3.5 left-6 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider shadow-xs ${
                      plan.isRecommended
                        ? 'bg-[#782F40] text-[#FAF7F2]'
                        : 'bg-[#F5EFE6] text-[#782F40] border border-[#B89A5E]'
                    }`}
                  >
                    {plan.badgeText}
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between gap-2 mt-1">
                    <h3
                      className="text-2xl font-semibold text-[#782F40]"
                      style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
                    >
                      {plan.name}
                    </h3>
                    {isCurrentUserPlan && (
                      <span className="px-2.5 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold">
                        Current Plan
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-[#262626]/70 mt-1 min-h-[34px]">{plan.tagline}</p>

                  {/* Price Block */}
                  <div className="mt-4 pb-4 border-b border-[#E4D5C3]">
                    <div className="flex items-baseline gap-1.5">
                      <span
                        className="text-3xl sm:text-4xl font-bold text-[#262626]"
                        style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
                      >
                        {formatPaiseToInrDisplay(plan.joiningFeePaise)}
                      </span>
                      <span className="text-xs text-[#262626]/65 font-medium">
                        {plan.joiningFeePaise === 0
                          ? 'Free Forever Trial'
                          : 'one-time joining fee'}
                      </span>
                    </div>
                    <div className="mt-1 text-[11px] text-emerald-800 font-semibold flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                      <span>100% Shagun · 0% Gift Commission</span>
                    </div>
                  </div>

                  {/* Core Limits */}
                  <div className="mt-4 grid grid-cols-3 gap-2 bg-[#FAF7F2] rounded-xl p-3 border border-[#E4D5C3]/80 text-center">
                    <div>
                      <div className="flex items-center justify-center text-[#782F40] mb-0.5">
                        <Users className="w-3.5 h-3.5" />
                      </div>
                      <div className="text-sm font-bold text-[#262626]">
                        {plan.guestLimit.toLocaleString('en-IN')}
                      </div>
                      <div className="text-[10px] text-[#262626]/65 uppercase">Guests</div>
                    </div>
                    <div className="border-x border-[#E4D5C3]">
                      <div className="flex items-center justify-center text-[#782F40] mb-0.5">
                        <Calendar className="w-3.5 h-3.5" />
                      </div>
                      <div className="text-sm font-bold text-[#262626]">{plan.eventLimit}</div>
                      <div className="text-[10px] text-[#262626]/65 uppercase">
                        {plan.eventLimit === 1 ? 'Event' : 'Events'}
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center justify-center text-[#782F40] mb-0.5">
                        <Clock className="w-3.5 h-3.5" />
                      </div>
                      <div className="text-sm font-bold text-[#262626]">{plan.validityDays}d</div>
                      <div className="text-[10px] text-[#262626]/65 uppercase">
                        {plan.validityLabel}
                      </div>
                    </div>
                  </div>

                  {/* Key Entitlements */}
                  <div className="mt-4 space-y-2 text-xs text-[#262626]/85">
                    <div className="flex items-center justify-between py-1 border-b border-[#E4D5C3]/50">
                      <span className="text-[#262626]/65">Themes:</span>
                      <span className="font-semibold text-[#782F40]">{plan.themesAllowanceLabel}</span>
                    </div>
                    <div className="flex items-center justify-between py-1 border-b border-[#E4D5C3]/50">
                      <span className="text-[#262626]/65">Wishlist Items:</span>
                      <span className="font-semibold text-[#262626]">
                        {plan.wishlistItemsLimit === -1
                          ? `Unlimited (Fair-use ${plan.wishlistFairUseCap})`
                          : `Up to ${plan.wishlistItemsLimit} items`}
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-1 border-b border-[#E4D5C3]/50">
                      <span className="text-[#262626]/65">Customisation:</span>
                      <span className="font-semibold text-[#262626]">{plan.customisationLevel}</span>
                    </div>
                  </div>

                  {/* Highlight Bullets */}
                  <ul className="mt-4 space-y-2 text-xs text-[#262626]/85">
                    {plan.highlights.map((feat, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-[#782F40] shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Card Actions */}
                <div className="mt-6 pt-4 border-t border-[#E4D5C3]/60 space-y-2">
                  <button
                    type="button"
                    onClick={() => handleSelectPlanForBuilder(plan.id, true)}
                    className={`w-full py-2.5 px-4 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      plan.isRecommended || isSelectedInBuilder
                        ? 'bg-[#782F40] text-white hover:bg-[#6D1F34] shadow-xs'
                        : 'bg-[#FAF7F2] text-[#782F40] border border-[#782F40]/40 hover:bg-[#782F40] hover:text-white'
                    }`}
                  >
                    <span>
                      {isSelectedInBuilder
                        ? `Selected in Builder (${plan.name})`
                        : plan.joiningFeePaise === 0
                        ? 'Select Free Shubh'
                        : `Select ${plan.name}`}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  {plan.id !== 'shubh' && (
                    <button
                      type="button"
                      onClick={() => handleSelectPlanForBuilder(plan.id, true)}
                      className="w-full py-1.5 px-3 rounded-lg text-[11px] font-medium text-[#9C6A2C] hover:text-[#782F40] hover:bg-[#FAF7F2] transition-colors cursor-pointer"
                    >
                      + Customise with Guest / Event Add-Ons
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* INTERACTIVE PACKAGE BUILDER (Sections 8, 11, 12, 18) */}
      <section
        ref={builderRef}
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 scroll-mt-20"
      >
        <div className="bg-white rounded-3xl border-2 border-[#E4D5C3] shadow-md overflow-hidden">
          {/* Builder Header */}
          <div className="bg-[#782F40] text-[#FAF7F2] px-6 sm:px-8 py-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 text-xs uppercase tracking-widest text-[#E4D5C3] font-semibold">
                <Sliders className="w-3.5 h-3.5" />
                <span>Interactive Membership & Add-On Package Builder</span>
              </div>
              <h2
                className="text-2xl sm:text-3xl font-semibold mt-1"
                style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
              >
                Customise Your Celebration Package
              </h2>
              <p className="text-xs sm:text-sm text-[#FAF7F2]/80 mt-1">
                Combine any paid membership with extra guest packs, additional events, validity
                extensions, or premium experiences. Calculated in real time with integer-paise
                accuracy.
              </p>
            </div>
            <div className="bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-right shrink-0">
              <div className="text-[11px] uppercase tracking-wider text-[#E4D5C3]">
                100% Shagun Guarantee
              </div>
              <div className="text-sm font-semibold text-white">
                0% Gift Commission on All Plans
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left Column: Step 1 Base Plan & Step 2 Configurable Add-Ons */}
            <div className="lg:col-span-8 p-6 sm:p-8 border-b lg:border-b-0 lg:border-r border-[#E4D5C3]">
              {/* STEP 1: SELECT BASE MEMBERSHIP */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-[#782F40]">
                    1. Select Base Membership Tier
                  </h3>
                  <span className="text-xs text-[#262626]/65">
                    Higher tiers automatically include lower-tier benefits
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
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer relative ${
                          active
                            ? 'bg-[#782F40] text-white border-[#782F40] shadow-sm'
                            : 'bg-[#FAF7F2] text-[#262626] border-[#E4D5C3] hover:border-[#782F40]/50'
                        }`}
                      >
                        {plan.isRecommended && (
                          <span
                            className={`block text-[9px] font-bold uppercase tracking-wider mb-1 ${
                              active ? 'text-[#E4D5C3]' : 'text-[#782F40]'
                            }`}
                          >
                            ★ Popular
                          </span>
                        )}
                        <div className="font-semibold text-sm truncate">{plan.name}</div>
                        <div
                          className={`text-xs font-bold mt-0.5 ${
                            active ? 'text-[#E4D5C3]' : 'text-[#782F40]'
                          }`}
                        >
                          {formatPaiseToInrDisplay(plan.joiningFeePaise)}
                        </div>
                        <div
                          className={`text-[10px] mt-1 ${
                            active ? 'text-white/80' : 'text-[#262626]/65'
                          }`}
                        >
                          {plan.guestLimit}g · {plan.eventLimit}e
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Free Shubh Notice for Add-Ons */}
              {selectedPlanId === 'shubh' && (
                <div className="mt-6 p-4 rounded-xl bg-amber-50/90 border border-amber-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <Info className="w-4 h-4 text-amber-800 shrink-0 mt-0.5" />
                    <div className="text-xs text-amber-900">
                      <span className="font-semibold">
                        Free Shubh Plan Selected (5 Guests, 1 Event, 15 Days):
                      </span>{' '}
                      To add extra guest packages, event packages, or premium add-ons, please select{' '}
                      <span className="font-semibold">Samriddhi (₹399)</span> or higher.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedPlanId('saubhagya')}
                    className="px-3 py-1.5 rounded-lg bg-[#782F40] text-white text-xs font-semibold hover:bg-[#6D1F34] shrink-0 cursor-pointer"
                  >
                    Switch to Saubhagya (₹649)
                  </button>
                </div>
              )}

              {/*SMART HIGHER-PLAN RECOMMENDATION ALERT (Section 12) */}
              {summary.recommendedHigherPlan && (
                <div className="mt-6 p-4 rounded-2xl bg-gradient-to-r from-[#782F40]/10 via-[#B89A5E]/15 to-[#782F40]/10 border-2 border-[#782F40] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-[#782F40] text-white flex items-center justify-center shrink-0 mt-0.5">
                      <Sparkles className="w-4 h-4 text-[#E4D5C3]" />
                    </div>
                    <div>
                      <div className="text-xs font-bold uppercase tracking-wider text-[#782F40]">
                        Smart Value Recommendation
                      </div>
                      <p className="text-xs sm:text-sm font-medium text-[#262626] mt-0.5">
                        {summary.recommendedHigherPlan.reason}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (summary.recommendedHigherPlan) {
                        setSelectedPlanId(summary.recommendedHigherPlan.plan.id);
                        setSelectedAddOnQuantities({});
                      }
                    }}
                    className="px-4 py-2 rounded-xl bg-[#782F40] text-white text-xs font-semibold hover:bg-[#6D1F34] transition-colors shrink-0 cursor-pointer shadow-xs"
                  >
                    Switch to {summary.recommendedHigherPlan.plan.name} (
                    {formatPaiseToInrDisplay(
                      summary.recommendedHigherPlan.plan.joiningFeePaise
                    )}
                    )
                  </button>
                </div>
              )}

              {/* STEP 2: CONFIGURABLE ADD-ON PACKAGES */}
              <div className="mt-8">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-[#782F40]">
                    2. Add Optional Guest, Event & Premium Add-On Packages
                  </h3>
                  {Object.keys(selectedAddOnQuantities).length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedAddOnQuantities({})}
                      className="text-xs text-[#782F40] underline hover:text-[#6D1F34] cursor-pointer self-start"
                    >
                      Clear all add-ons
                    </button>
                  )}
                </div>

                {/* Add-On Category Tabs */}
                <div className="flex flex-wrap gap-2 border-b border-[#E4D5C3] pb-3 mb-4">
                  {[
                    { id: 'guest_pack' as const, label: 'Additional Guest Packs', icon: Users },
                    { id: 'event_pack' as const, label: 'Additional Event Packs', icon: Calendar },
                    {
                      id: 'validity_pack' as const,
                      label: 'Validity Extensions',
                      icon: Clock,
                    },
                    {
                      id: 'premium_feature' as const,
                      label: 'Premium Features & Branding',
                      icon: Crown,
                    },
                  ].map((tab) => {
                    const active = activeAddOnTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveAddOnTab(tab.id)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                          active
                            ? 'bg-[#782F40] text-white shadow-xs'
                            : 'bg-[#FAF7F2] text-[#262626] border border-[#E4D5C3] hover:border-[#782F40]/40'
                        }`}
                      >
                        <tab.icon className="w-3.5 h-3.5" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Add-On Cards for Active Tab */}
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
                          className={`p-4 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                            isAlreadyIncludedInPlan
                              ? 'bg-emerald-50/50 border-emerald-200'
                              : qty > 0
                              ? 'bg-[#FAF7F2] border-2 border-[#782F40]'
                              : 'bg-white border-[#E4D5C3]'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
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
                                Included free in {summary.selectedPlan.name} (No double-charge)
                              </span>
                            )}
                          </div>

                          {!isAlreadyIncludedInPlan && (
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleAdjustAddOnQuantity(addOn.id, -1, maxQty)}
                                disabled={qty === 0}
                                className="w-7 h-7 rounded-lg border border-[#E4D5C3] bg-white flex items-center justify-center text-[#262626] disabled:opacity-40 hover:border-[#782F40] cursor-pointer"
                                aria-label={`Decrease ${addOn.name}`}
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="w-6 text-center text-xs font-bold text-[#262626]">
                                {qty}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleAdjustAddOnQuantity(addOn.id, 1, maxQty)}
                                disabled={qty >= maxQty}
                                className="w-7 h-7 rounded-lg bg-[#782F40] text-white flex items-center justify-center disabled:opacity-40 hover:bg-[#6D1F34] cursor-pointer"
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
            </div>

            {/* Right Column: Live Integer-Paise Package Summary & Test-Mode Activation */}
            <div className="lg:col-span-4 bg-[#FAF7F2] p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-4 border-b border-[#E4D5C3]">
                  <div>
                    <span className="text-[11px] uppercase tracking-wider text-[#9C6A2C] font-semibold">
                      Live Package Summary
                    </span>
                    <h3
                      className="text-2xl font-semibold text-[#782F40]"
                      style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
                    >
                      {summary.selectedPlan.name} Package
                    </h3>
                  </div>
                  <span className="px-2.5 py-1 rounded-md bg-[#782F40]/10 text-[#782F40] text-xs font-bold">
                    v{summary.selectedPlan.version}.0
                  </span>
                </div>

                {/* Combined Entitlement Totals */}
                <div className="mt-4 grid grid-cols-3 gap-2 bg-white rounded-xl p-3 border border-[#E4D5C3] text-center">
                  <div>
                    <div className="text-[11px] text-[#262626]/65">Total Guests</div>
                    <div className="text-base font-bold text-[#782F40]">
                      {summary.totalGuests.toLocaleString('en-IN')}
                    </div>
                    {summary.addedGuests > 0 && (
                      <div className="text-[10px] text-emerald-700 font-medium">
                        ({summary.baseGuests} + {summary.addedGuests})
                      </div>
                    )}
                  </div>
                  <div className="border-x border-[#E4D5C3]">
                    <div className="text-[11px] text-[#262626]/65">Total Events</div>
                    <div className="text-base font-bold text-[#782F40]">{summary.totalEvents}</div>
                    {summary.addedEvents > 0 && (
                      <div className="text-[10px] text-emerald-700 font-medium">
                        ({summary.baseEvents} + {summary.addedEvents})
                      </div>
                    )}
                  </div>
                  <div>
                    <div className="text-[11px] text-[#262626]/65">Total Validity</div>
                    <div className="text-base font-bold text-[#782F40]">
                      {summary.totalValidityDays}d
                    </div>
                    {summary.addedValidityDays > 0 && (
                      <div className="text-[10px] text-emerald-700 font-medium">
                        ({summary.baseValidityDays} + {summary.addedValidityDays}d)
                      </div>
                    )}
                  </div>
                </div>

                {/* Line Items Breakdown */}
                <div className="mt-5 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between text-[#262626]">
                    <span>
                      Base Plan ({summary.selectedPlan.name} · {summary.baseGuests} guests,{' '}
                      {summary.baseEvents} events)
                    </span>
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

                  {summary.skippedIncludedAddOnIds.length > 0 && (
                    <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-800">
                      ✓ Automatically excluded add-ons already included in{' '}
                      {summary.selectedPlan.name}.
                    </div>
                  )}

                  {summary.upgradeCreditPaise > 0 && (
                    <div className="flex items-center justify-between text-emerald-800 font-medium pt-1 border-t border-[#E4D5C3]/60">
                      <span>
                        Existing Membership Upgrade Credit ({activeMembership.planName})
                      </span>
                      <span>- {formatPaiseToInrDisplay(summary.upgradeCreditPaise)}</span>
                    </div>
                  )}

                  {summary.promoDiscountPaise > 0 && summary.appliedPromo && (
                    <div className="flex items-center justify-between text-emerald-800 font-medium">
                      <span>Promo Code ({summary.appliedPromo.code})</span>
                      <span>- {formatPaiseToInrDisplay(summary.promoDiscountPaise)}</span>
                    </div>
                  )}
                </div>

                {/* Promotional Code Input */}
                <div className="mt-5 pt-4 border-t border-[#E4D5C3]">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#262626]/70 mb-1.5">
                    Promotional Code (Try SHAGUN10 or UTSAV100)
                  </label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Tag className="w-3.5 h-3.5 text-[#9C6A2C] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={promoCodeInput}
                        onChange={(e) => setPromoCodeInput(e.target.value.toUpperCase())}
                        placeholder="Enter promo code"
                        className="w-full pl-8 pr-3 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs uppercase font-semibold focus:outline-none focus:border-[#782F40]"
                      />
                    </div>
                    {promoCodeInput && (
                      <button
                        type="button"
                        onClick={() => setPromoCodeInput('')}
                        className="px-3 py-2 rounded-lg border border-[#E4D5C3] bg-white text-xs text-[#262626]/70 hover:text-[#262626] cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  {summary.promoError && (
                    <p className="text-[11px] text-amber-800 mt-1">{summary.promoError}</p>
                  )}
                  {summary.appliedPromo && (
                    <p className="text-[11px] text-emerald-800 font-medium mt-1">
                      ✓ Applied {summary.appliedPromo.title}
                    </p>
                  )}
                </div>
              </div>

              {/* Total Payable & Test Mode Activation CTA */}
              <div className="mt-6 pt-4 border-t-2 border-[#E4D5C3]">
                <div className="flex items-baseline justify-between mb-1">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#262626]/75">
                    Total One-Time Payable
                  </span>
                  <span
                    className="text-3xl font-bold text-[#782F40]"
                    style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
                  >
                    {formatPaiseToInrDisplay(summary.totalPayablePaise)}
                  </span>
                </div>
                <div className="text-[11px] text-[#262626]/65 flex items-center justify-between mb-4">
                  <span>Integer Paise: {summary.totalPayablePaise.toLocaleString('en-IN')}p</span>
                  <span className="text-emerald-800 font-semibold">0% Gift Commission</span>
                </div>

                <button
                  type="button"
                  onClick={handleActivateTestModePurchase}
                  className="w-full py-3.5 px-5 rounded-xl bg-[#782F40] text-white text-sm font-semibold hover:bg-[#6D1F34] transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-[#E4D5C3]" />
                  <span>
                    Activate {summary.selectedPlan.name} Package (Test Mode ·{' '}
                    {formatPaiseToInrDisplay(summary.totalPayablePaise)})
                  </span>
                </button>

                <p className="mt-2 text-[11px] text-center text-[#262626]/65">
                  Phase 1 Simulation: Activates membership entitlements immediately in Test Mode
                  without real financial charges.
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
                        <span>View Updated Entitlements in Host Dashboard</span>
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

      {/* FULL FEATURE ENTITLEMENT COMPARISON MATRIX (Sections 6, 7, 10) */}
      <section
        ref={comparisonRef}
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 scroll-mt-20"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <span className="text-xs font-semibold uppercase tracking-widest text-[#9C6A2C]">
              Complete Inheritance Hierarchy
            </span>
            <h2
              className="text-3xl font-semibold text-[#782F40] mt-1"
              style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
            >
              Compare All 7 Membership Tiers
            </h2>
            <p className="text-xs sm:text-sm text-[#262626]/75 mt-1">
              Every higher membership tier automatically inherits all lower-tier capabilities.
              Roadmap features scheduled for upcoming phases are transparently badged as{' '}
              <span className="font-semibold text-[#9C6A2C]">Planned / Coming Soon</span>.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowFullComparison((prev) => !prev)}
            className="px-4 py-2 rounded-lg border border-[#E4D5C3] bg-white text-xs font-semibold text-[#782F40] hover:border-[#782F40] self-start sm:self-auto cursor-pointer"
          >
            {showFullComparison ? 'Collapse Matrix' : 'Expand Full Comparison Matrix'}
          </button>
        </div>

        {showFullComparison && (
          <div className="bg-white rounded-2xl border border-[#E4D5C3] shadow-xs overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[960px]">
              <thead>
                <tr className="border-b-2 border-[#E4D5C3] bg-[#FAF7F2]">
                  <th className="p-4 text-xs font-bold uppercase tracking-wider text-[#262626] w-72">
                    Capability / Entitlement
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
                        {formatPaiseToInrDisplay(plan.joiningFeePaise)}
                      </div>
                      <div className="text-[10px] text-[#262626]/65 mt-0.5">
                        {plan.guestLimit}g · {plan.eventLimit}e · {plan.validityDays}d
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4D5C3]/70 text-xs">
                {/* Summary Limits Rows */}
                <tr className="bg-[#FAF7F2]/50">
                  <td className="p-3.5 font-semibold text-[#262626]">Guest Allowance</td>
                  {enabledPlans.map((plan) => (
                    <td key={plan.id} className="p-3.5 text-center font-bold text-[#262626]">
                      {plan.guestLimit.toLocaleString('en-IN')}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3.5 font-semibold text-[#262626]">Celebration Events</td>
                  {enabledPlans.map((plan) => (
                    <td key={plan.id} className="p-3.5 text-center font-bold text-[#262626]">
                      {plan.eventLimit}
                    </td>
                  ))}
                </tr>
                <tr className="bg-[#FAF7F2]/50">
                  <td className="p-3.5 font-semibold text-[#262626]">Membership Validity</td>
                  {enabledPlans.map((plan) => (
                    <td key={plan.id} className="p-3.5 text-center font-medium text-[#262626]">
                      {plan.validityDays} days ({plan.validityLabel})
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3.5 font-semibold text-[#262626]">Dedicated Gift Wishlist</td>
                  {enabledPlans.map((plan) => (
                    <td key={plan.id} className="p-3.5 text-center font-semibold text-[#782F40]">
                      {plan.wishlistItemsLimit === -1
                        ? 'Unlimited'
                        : `${plan.wishlistItemsLimit} items`}
                    </td>
                  ))}
                </tr>
                <tr className="bg-[#FAF7F2]/50">
                  <td className="p-3.5 font-semibold text-[#262626]">Direct UPI Gift Commission</td>
                  {enabledPlans.map((plan) => (
                    <td
                      key={plan.id}
                      className="p-3.5 text-center font-bold text-emerald-800"
                    >
                      0%
                    </td>
                  ))}
                </tr>

                {/* Feature Catalog Rows */}
                {FEATURE_ENTITLEMENTS_CATALOG.map((feature) => (
                  <tr key={feature.key} className="hover:bg-[#FAF7F2]/60 transition-colors">
                    <td className="p-3.5">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-[#262626]">{feature.label}</span>
                        {feature.implementationStatus === 'coming_soon' && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-300 text-amber-900 text-[10px] font-semibold">
                            Planned / Coming Soon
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

      {/* BOTTOM CALL TO ACTION */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-16">
        <div className="bg-gradient-to-r from-[#782F40] to-[#6D1F34] rounded-3xl p-8 sm:p-10 text-center text-[#FAF7F2] shadow-md">
          <HeartHandshake className="w-10 h-10 text-[#E4D5C3] mx-auto mb-3" />
          <h2
            className="text-3xl sm:text-4xl font-semibold"
            style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
          >
            Start Free with Shubh (₹0) — Upgrade Only When Your Guest List Grows
          </h2>
          <p className="mt-2 text-sm sm:text-base text-[#FAF7F2]/85 max-w-2xl mx-auto">
            Create your celebration website, digital invitation card, and direct UPI gift wishlist
            in minutes. 100% of every blessing goes straight to your family.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {onOpenCreateModal && (
              <button
                type="button"
                onClick={onOpenCreateModal}
                className="px-6 py-3 rounded-xl bg-[#FAF7F2] text-[#782F40] text-sm font-bold hover:bg-[#E4D5C3] transition-colors cursor-pointer"
              >
                Create Free Celebration Website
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
