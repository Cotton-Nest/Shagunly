import React, { useState } from 'react';
import {
  Crown,
  Users,
  Calendar,
  Clock,
  Tag,
  Gift,
  ShieldCheck,
  Edit3,
  Plus,
  CheckCircle2,
  History,
  BarChart3,
  Award,
  Archive,
  Sliders,
} from 'lucide-react';
import { useTenant } from '../context/TenantContext';
import {
  MembershipPlanId,
  MembershipPlanSpec,
  AddOnPackageSpec,
  AddOnCategoryType,
  PromotionalDiscountSpec,
  DesignAssistancePackageId,
  DesignAssistanceRequestStatus,
  DESIGN_ASSISTANCE_STATUS_LABELS,
  formatPaiseToInrDisplay,
  evaluateMembershipExpiry,
} from '../data/membershipArchitecture';

interface SuperAdminMembershipManagerProps {
  adminEmail: string;
}

export const SuperAdminMembershipManager: React.FC<SuperAdminMembershipManagerProps> = ({
  adminEmail,
}) => {
  const {
    weddings,
    membershipPlans,
    membershipPlanVersions,
    userMemberships,
    addOnPackages,
    membershipOrders,
    promotions,
    upgradePolicy,
    commissionHistory,
    designAssistancePackages,
    designServiceRequests,
    separatedRevenueReport,
    updateMembershipPlan,
    updateAddOnPackage,
    createAddOnPackage,
    createOrUpdatePromotion,
    togglePromotionStatus,
    updateUpgradePolicy,
    grantComplimentaryMembership,
    getAccountUsageSummaryForWedding,
    updateDesignAssistancePackage,
    assignDesignStaffToRequest,
    updateDesignServiceRequestStatus,
    getSanitizedDesignRequestsForStaff,
  } = useTenant();

  const [subTab, setSubTab] = useState<
    | 'revenue-overview'
    | 'plans'
    | 'addons'
    | 'design-services'
    | 'promotions'
    | 'complimentary-orders'
    | 'legacy-v1-archive'
  >('revenue-overview');
  const [designStaffFilterEmail, setDesignStaffFilterEmail] = useState<string>('priya.designer@shagunly.in');
  const [designPreviewNotesById, setDesignPreviewNotesById] = useState<Record<string, string>>({});

  // Plan editor modal/panel state
  const [editingPlanId, setEditingPlanId] = useState<MembershipPlanId | null>(null);
  const [planFeeInr, setPlanFeeInr] = useState<number>(0);
  const [planGuestLimit, setPlanGuestLimit] = useState<number>(5);
  const [planEventLimit, setPlanEventLimit] = useState<number>(1);
  const [planValidityDays, setPlanValidityDays] = useState<number>(15);
  const [planWishlistLimit, setPlanWishlistLimit] = useState<number>(3);
  const [planIsRecommended, setPlanIsRecommended] = useState<boolean>(false);
  const [planIsEnabled, setPlanIsEnabled] = useState<boolean>(true);
  const [planChangeReason, setPlanChangeReason] = useState<string>('');

  // New Add-On form state
  const [newAddOnCategory, setNewAddOnCategory] = useState<AddOnCategoryType>('guest_pack');
  const [newAddOnName, setNewAddOnName] = useState<string>('');
  const [newAddOnDesc, setNewAddOnDesc] = useState<string>('');
  const [newAddOnFeeInr, setNewAddOnFeeInr] = useState<number>(199);
  const [newAddOnGuests, setNewAddOnGuests] = useState<number>(75);
  const [newAddOnEvents, setNewAddOnEvents] = useState<number>(1);
  const [newAddOnValidity, setNewAddOnValidity] = useState<number>(30);

  // New Promotion form state
  const [promoCode, setPromoCode] = useState<string>('');
  const [promoTitle, setPromoTitle] = useState<string>('');
  const [promoType, setPromoType] = useState<'percentage' | 'flat_paise'>('percentage');
  const [promoValue, setPromoValue] = useState<number>(15);
  const [promoMinOrderInr, setPromoMinOrderInr] = useState<number>(500);

  // Complimentary membership grant state
  const [compWeddingId, setCompWeddingId] = useState<string>(
    weddings[0]?.id || 'wedding_aarav_ananya'
  );
  const [compPlanId, setCompPlanId] = useState<MembershipPlanId>('maharaja');
  const [compReason, setCompReason] = useState<string>(
    'VIP Heritage Celebration Partner — Complimentary Maharaja Upgrade'
  );
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);

  // Calculate Separated Financial Reporting Categories (Section 15)
  const paidOrders = membershipOrders.filter((o) => !o.isComplimentary);
  const membershipBaseRevenuePaise = paidOrders.reduce(
    (acc, o) => acc + o.baseMembershipFeePaise,
    0
  );
  const guestAddOnRevenuePaise = paidOrders.reduce(
    (acc, o) => acc + o.guestAddOnsTotalPaise,
    0
  );
  const eventAddOnRevenuePaise = paidOrders.reduce(
    (acc, o) => acc + o.eventAddOnsTotalPaise,
    0
  );
  const renewalValidityRevenuePaise = paidOrders.reduce(
    (acc, o) => acc + o.validityAddOnsTotalPaise,
    0
  );
  const premiumFeatureRevenuePaise = paidOrders.reduce(
    (acc, o) => acc + o.premiumAddOnsTotalPaise,
    0
  );
  const totalDiscountsAndCreditsPaise = paidOrders.reduce(
    (acc, o) => acc + o.promoDiscountPaise + o.upgradeCreditPaise,
    0
  );
  const totalRefundsPaise = paidOrders.reduce((acc, o) => acc + o.refundAmountPaise, 0);
  const totalApplicableTaxesPaise = paidOrders.reduce(
    (acc, o) => acc + o.applicableTaxesPaise,
    0
  );
  const netPlatformMembershipRevenuePaise = paidOrders.reduce(
    (acc, o) => acc + o.totalPayablePaise,
    0
  );

  // Calculate recipient Direct UPI gifts (strictly excluded from platform revenue!)
  const totalDirectUpiRecipientGiftsInr = weddings.reduce(
    (acc, w) =>
      acc +
      (w.contributions || [])
        .filter((c) => c.bahiKhataStatus !== 'rejected')
        .reduce((s, c) => s + c.giftAmountInr, 0),
    0
  );

  const startEditingPlan = (plan: MembershipPlanSpec) => {
    setEditingPlanId(plan.id);
    setPlanFeeInr(Math.round(plan.joiningFeePaise / 100));
    setPlanGuestLimit(plan.guestLimit);
    setPlanEventLimit(plan.eventLimit);
    setPlanValidityDays(plan.validityDays);
    setPlanWishlistLimit(plan.wishlistItemsLimit);
    setPlanIsRecommended(plan.isRecommended);
    setPlanIsEnabled(plan.isEnabled);
    setPlanChangeReason('');
  };

  const handleSavePlanChanges = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPlanId) return;
    updateMembershipPlan(
      editingPlanId,
      {
        joiningFeePaise: Math.max(0, Math.round(planFeeInr * 100)),
        guestLimit: Math.max(1, Math.round(planGuestLimit)),
        eventLimit: Math.max(0, Math.round(planEventLimit)),
        validityDays: Math.max(1, Math.round(planValidityDays)),
        wishlistItemsLimit: Math.round(planWishlistLimit),
        isRecommended: planIsRecommended,
        isEnabled: planIsEnabled,
      },
      planChangeReason || 'Updated membership parameters via Super Admin Membership Manager',
      adminEmail
    );
    setFeedbackBanner(
      `Saved new version of ${editingPlanId.toUpperCase()} membership. Existing purchased user memberships remain locked to their purchase-time snapshot.`
    );
    setEditingPlanId(null);
  };

  const handleCreateNewAddOn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAddOnName.trim()) return;
    const newPkg: AddOnPackageSpec = {
      id: `addon_custom_${Date.now()}`,
      category: newAddOnCategory,
      name: newAddOnName.trim(),
      description: newAddOnDesc.trim() || `${newAddOnName.trim()} add-on package`,
      feePaise: Math.max(100, Math.round(newAddOnFeeInr * 100)),
      guestsAdded: newAddOnCategory === 'guest_pack' ? newAddOnGuests : undefined,
      eventsAdded: newAddOnCategory === 'event_pack' ? newAddOnEvents : undefined,
      validityDaysAdded: newAddOnCategory === 'validity_pack' ? newAddOnValidity : undefined,
      isEnabled: true,
      orderIndex: addOnPackages.length + 1,
      updatedAtIso: new Date().toISOString(),
    };
    createAddOnPackage(newPkg, adminEmail);
    setNewAddOnName('');
    setNewAddOnDesc('');
    setFeedbackBanner(`Created new add-on package "${newPkg.name}".`);
  };

  const handleCreatePromotion = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = promoCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!cleanCode) return;
    const newPromo: PromotionalDiscountSpec = {
      id: `promo_${cleanCode.toLowerCase()}_${Date.now()}`,
      code: cleanCode,
      title:
        promoTitle.trim() ||
        `${cleanCode} (${
          promoType === 'percentage' ? `${promoValue}% Off` : `₹${promoValue} Off`
        })`,
      discountType: promoType,
      discountPercent: promoType === 'percentage' ? Math.min(90, Math.max(1, promoValue)) : 0,
      discountFlatPaise:
        promoType === 'flat_paise' ? Math.max(100, Math.round(promoValue * 100)) : 0,
      minOrderPaise: Math.max(0, Math.round(promoMinOrderInr * 100)),
      applicablePlanIds: 'all_paid',
      validFromIso: '2026-01-01T00:00:00.000Z',
      validUntilIso: '2028-12-31T23:59:59.000Z',
      isEnabled: true,
      usageLimit: 1000,
      redemptionsCount: 0,
      updatedAtIso: new Date().toISOString(),
    };
    createOrUpdatePromotion(newPromo, adminEmail);
    setPromoCode('');
    setPromoTitle('');
    setFeedbackBanner(`Configured promotional code "${cleanCode}".`);
  };

  const handleGrantComplimentary = (e: React.FormEvent) => {
    e.preventDefault();
    const res = grantComplimentaryMembership({
      weddingId: compWeddingId,
      planId: compPlanId,
      reason: compReason,
      adminEmail,
    });
    if (res.success && res.membership) {
      setFeedbackBanner(
        `Granted complimentary ${res.membership.planName} membership to ${res.membership.coupleNames} with audit log record.`
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-[#E4D5C3] p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#782F40]/10 text-[#782F40] text-xs font-bold uppercase tracking-wider mb-2">
            <Crown className="w-3.5 h-3.5 text-[#B89A5E]" />
            <span>V2.0 Business Model · 0% Commission Membership Engine</span>
          </div>
          <h2
            className="text-2xl sm:text-3xl font-semibold text-[#782F40]"
            style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
          >
            Membership, Add-On Packages & Revenue Governance
          </h2>
          <p className="text-xs sm:text-sm text-[#262626]/75 mt-1">
            Configure all 7 membership tiers, guest/event/premium add-ons, promotional discounts,
            upgrade credits, and complimentary grants. All figures stored in integer paise.
          </p>
        </div>

        <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 text-xs text-emerald-950 shrink-0">
          <div className="font-bold flex items-center gap-1.5 text-emerald-800">
            <ShieldCheck className="w-4 h-4" />
            <span>Strict Revenue Separation Enforced</span>
          </div>
          <p className="mt-0.5 text-[11px] text-emerald-900/80">
            Recipient UPI Shagun (₹{totalDirectUpiRecipientGiftsInr.toLocaleString('en-IN')}) is
            100% excluded from ShagunShri platform revenue.
          </p>
        </div>
      </div>

      {feedbackBanner && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-950 text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>{feedbackBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackBanner(null)}
            className="text-emerald-800 underline font-semibold cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Sub-Navigation Pills */}
      <div className="flex flex-wrap gap-2">
        {[
          {
            id: 'revenue-overview' as const,
            label: 'Financial Categories & Revenue',
            icon: BarChart3,
          },
          { id: 'plans' as const, label: '7 Membership Plans & Versions', icon: Crown },
          { id: 'addons' as const, label: 'Website Credits & Add-Ons', icon: Sliders },
          { id: 'design-services' as const, label: 'We Design For You & Staff Sandbox', icon: Edit3 },
          {
            id: 'promotions' as const,
            label: 'Promotions, GST & Policy',
            icon: Tag,
          },
          {
            id: 'complimentary-orders' as const,
            label: 'Complimentary Grants & Expiry Monitor',
            icon: Award,
          },
          {
            id: 'legacy-v1-archive' as const,
            label: 'Legacy V1 Commission Archive (Read-Only)',
            icon: Archive,
          },
        ].map((tab) => {
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                active
                  ? 'bg-[#782F40] text-white shadow-xs'
                  : 'bg-white text-[#262626] border border-[#E4D5C3] hover:border-[#782F40]'
              }`}
            >
              <tab.icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* SUB-TAB 1: 6-STREAM SEPARATED PLATFORM REVENUE & RECIPIENT ISOLATION */}
      {subTab === 'revenue-overview' && (
        <div className="space-y-6">
          {/* Strict Separation Callout */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 space-y-1">
              <div className="font-semibold text-emerald-900">
                Excluded: Recipient Gift Amounts (Host Bank Accounts)
              </div>
              <div
                className="text-2xl font-bold text-emerald-950 tabular-nums"
                style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
              >
                {formatPaiseToInrDisplay(separatedRevenueReport.recipientGiftAmountsPaise)}
              </div>
              <div className="text-[11px] text-emerald-900/75">
                Never mixed into ShagunShri revenue metrics.
              </div>
            </div>
            <div className="bg-white border border-[#E4D5C3] rounded-2xl p-4 space-y-1">
              <div className="font-semibold text-[#782F40]">
                ShagunShri Gift Commission Rate
              </div>
              <div
                className="text-2xl font-bold text-emerald-800 tabular-nums"
                style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
              >
                0% · {formatPaiseToInrDisplay(separatedRevenueReport.shagunShriGiftCommissionPaise)}
              </div>
              <div className="text-[11px] text-[#262626]/70">
                Permanent 0% platform commission on all gifts.
              </div>
            </div>
            <div className="bg-white border border-[#E4D5C3] rounded-2xl p-4 space-y-1">
              <div className="font-semibold text-[#262626]">
                Future 3P Payment Provider Charges &amp; Taxes
              </div>
              <div
                className="text-2xl font-bold text-[#262626] tabular-nums"
                style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
              >
                {formatPaiseToInrDisplay(separatedRevenueReport.futureThirdPartyPaymentProviderChargesPaise)}
              </div>
              <div className="text-[11px] text-[#262626]/70">
                Optional future gateway pass-through (payments disabled in sandbox).
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
            {[
              {
                label: '1. Membership Plan Purchases',
                paise: separatedRevenueReport.membershipPackageSalesPaise,
                note: 'Samriddhi (₹499) through Shahi (₹5,999)',
                accent: 'text-[#782F40]',
              },
              {
                label: '2. Website Publication Credits',
                paise: separatedRevenueReport.additionalWebsiteCreditSalesPaise,
                note: '+1 (₹399) through +10 (₹2,499) packs',
                accent: 'text-[#262626]',
              },
              {
                label: '3. Additional Guest Packs',
                paise: separatedRevenueReport.additionalGuestPackageSalesPaise,
                note: '+25 (₹99) through +1,000 (₹1,299) packs',
                accent: 'text-[#262626]',
              },
              {
                label: '4. Validity Extensions',
                paise: separatedRevenueReport.validityExtensionSalesPaise,
                note: '+30d (₹99), +6m (₹249), +1y (₹399)',
                accent: 'text-[#262626]',
              },
              {
                label: '5. Premium Feature Add-Ons',
                paise: separatedRevenueReport.premiumFeatureAddOnSalesPaise,
                note: 'Themes, animated invite, white-label, domain',
                accent: 'text-[#262626]',
              },
              {
                label: '6. We Design For You Fees',
                paise: separatedRevenueReport.designAssistanceServiceSalesPaise,
                note: 'Basic ₹499 / Premium ₹999 / Exclusive ₹1,999',
                accent: 'text-[#782F40]',
              },
              {
                label: 'Discounts, Credits & Refunds / GST',
                paise: totalDiscountsAndCreditsPaise + totalRefundsPaise + totalApplicableTaxesPaise,
                note: `Discounts/Credits: ${formatPaiseToInrDisplay(
                  totalDiscountsAndCreditsPaise
                )} · Taxes: ${formatPaiseToInrDisplay(totalApplicableTaxesPaise)}`,
                accent: 'text-amber-800',
              },
              {
                label: 'Net ShagunShri Revenue (Sandbox)',
                paise: separatedRevenueReport.totalShagunShriPlatformRevenuePaise,
                note: `${paidOrders.length} sandbox orders`,
                accent: 'text-emerald-800',
              },
            ].map((card, i) => (
              <div
                key={i}
                className="bg-white rounded-2xl border border-[#E4D5C3] p-5 flex flex-col justify-between"
              >
                <div className="text-xs font-semibold text-[#262626]/70">{card.label}</div>
                <div
                  className={`text-2xl sm:text-3xl font-bold mt-2 ${card.accent}`}
                  style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
                >
                  {formatPaiseToInrDisplay(card.paise)}
                </div>
                <div className="text-[11px] text-[#262626]/55 mt-1 flex items-center justify-between gap-2">
                  <span>{card.note}</span>
                  <span className="font-mono shrink-0">{card.paise.toLocaleString('en-IN')}p</span>
                </div>
              </div>
            ))}
          </div>

          {/* Membership Purchase History Table */}
          <div className="bg-white rounded-2xl border border-[#E4D5C3] p-6 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3
                  className="text-xl font-semibold text-[#782F40]"
                  style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
                >
                  Membership & Add-On Order Ledger (Test Mode)
                </h3>
                <p className="text-xs text-[#262626]/65">
                  Every order records a versioned snapshot of the plan and separated revenue buckets
                  in integer paise.
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-amber-50 border border-amber-300 text-amber-900 text-xs font-semibold">
                All Orders: Test Mode Simulation
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E4D5C3] bg-[#FAF7F2] text-[#262626]/75 uppercase">
                    <th className="p-3">Order Ref</th>
                    <th className="p-3">Celebration Host</th>
                    <th className="p-3">Plan & Version</th>
                    <th className="p-3">Base Fee</th>
                    <th className="p-3">Add-Ons</th>
                    <th className="p-3">Discount / Credit</th>
                    <th className="p-3">Net Payable</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4D5C3]/60">
                  {membershipOrders.map((ord) => {
                    const addOnsSum =
                      ord.guestAddOnsTotalPaise +
                      ord.eventAddOnsTotalPaise +
                      ord.validityAddOnsTotalPaise +
                      ord.premiumAddOnsTotalPaise;
                    const discSum = ord.promoDiscountPaise + ord.upgradeCreditPaise;

                    return (
                      <tr key={ord.id} className="hover:bg-[#FAF7F2]/60">
                        <td className="p-3 font-mono font-semibold text-[#782F40]">
                          {ord.orderRef}
                          <div className="text-[10px] text-[#262626]/55 font-sans">
                            {ord.displayDate}
                          </div>
                        </td>
                        <td className="p-3">
                          <div className="font-semibold text-[#262626]">{ord.coupleNames}</div>
                          <div className="text-[11px] text-[#262626]/60">{ord.ownerEmail}</div>
                        </td>
                        <td className="p-3">
                          <span className="font-semibold text-[#782F40]">{ord.planName}</span>{' '}
                          <span className="text-[10px] text-[#262626]/60">v{ord.planVersion}</span>
                          <div className="text-[10px] text-[#262626]/60">
                            {ord.addOnItemsSummary.join(', ')}
                          </div>
                        </td>
                        <td className="p-3 font-medium">
                          {formatPaiseToInrDisplay(ord.baseMembershipFeePaise)}
                        </td>
                        <td className="p-3 font-medium">{formatPaiseToInrDisplay(addOnsSum)}</td>
                        <td className="p-3 text-emerald-800 font-medium">
                          {discSum > 0 ? `- ${formatPaiseToInrDisplay(discSum)}` : '₹0'}
                        </td>
                        <td className="p-3 font-bold text-[#262626]">
                          {formatPaiseToInrDisplay(ord.totalPayablePaise)}
                        </td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              ord.isComplimentary
                                ? 'bg-purple-50 text-purple-900 border border-purple-200'
                                : 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                            }`}
                          >
                            {ord.isComplimentary ? 'Complimentary' : 'Test Mode Active'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: MANAGE 7 MEMBERSHIP PLANS & VERSION HISTORY */}
      {subTab === 'plans' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-[#E4D5C3] p-6 shadow-xs">
            <h3
              className="text-xl font-semibold text-[#782F40] mb-1"
              style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
            >
              Manage 7 Membership Plans (Version-Isolated)
            </h3>
            <p className="text-xs text-[#262626]/70 mb-4">
              Editing any membership plan creates a new version snapshot (e.g., v2). Existing users
              who already activated a plan keep their purchase-time limits and fees.
            </p>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E4D5C3] bg-[#FAF7F2] uppercase text-[#262626]/75">
                    <th className="p-3">Tier & Name</th>
                    <th className="p-3">Joining Fee (INR / Paise)</th>
                    <th className="p-3">Guests</th>
                    <th className="p-3">Events</th>
                    <th className="p-3">Validity</th>
                    <th className="p-3">Wishlist Limit</th>
                    <th className="p-3">Version</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4D5C3]/60">
                  {membershipPlans.map((plan) => (
                    <tr key={plan.id} className="hover:bg-[#FAF7F2]/60">
                      <td className="p-3">
                        <div className="font-bold text-[#782F40] flex items-center gap-1.5">
                          <span>
                            #{plan.tierOrder} {plan.name}
                          </span>
                          {plan.isRecommended && (
                            <span className="px-2 py-0.5 rounded-full bg-[#782F40] text-white text-[9px] uppercase">
                              Recommended
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#262626]/60">{plan.themesAllowanceLabel}</div>
                      </td>
                      <td className="p-3 font-semibold">
                        {formatPaiseToInrDisplay(plan.joiningFeePaise)}
                        <div className="text-[10px] font-mono text-[#262626]/55">
                          {plan.joiningFeePaise.toLocaleString('en-IN')}p
                        </div>
                      </td>
                      <td className="p-3 font-bold">{plan.guestLimit.toLocaleString('en-IN')}</td>
                      <td className="p-3 font-bold">{plan.eventLimit}</td>
                      <td className="p-3">
                        {plan.validityDays}d ({plan.validityLabel})
                      </td>
                      <td className="p-3">
                        {plan.wishlistItemsLimit === -1
                          ? `Unlimited (${plan.wishlistFairUseCap} cap)`
                          : plan.wishlistItemsLimit}
                      </td>
                      <td className="p-3 font-mono">v{plan.version}</td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            plan.isEnabled
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : 'bg-rose-50 text-rose-800 border border-rose-200'
                          }`}
                        >
                          {plan.isEnabled ? 'Enabled' : 'Disabled'}
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        <button
                          type="button"
                          onClick={() => startEditingPlan(plan)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#782F40]/30 text-[#782F40] font-semibold hover:bg-[#782F40] hover:text-white transition-colors cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit Plan</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Inline Plan Editor Form */}
          {editingPlanId && (
            <form
              onSubmit={handleSavePlanChanges}
              className="bg-[#FAF7F2] rounded-2xl border-2 border-[#782F40] p-6 shadow-sm space-y-4"
            >
              <div className="flex items-center justify-between">
                <h4
                  className="text-xl font-semibold text-[#782F40]"
                  style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
                >
                  Editing Membership Tier: {editingPlanId.toUpperCase()}
                </h4>
                <button
                  type="button"
                  onClick={() => setEditingPlanId(null)}
                  className="text-xs text-[#262626]/65 underline cursor-pointer"
                >
                  Cancel
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-4 text-xs">
                <div>
                  <label className="block font-semibold text-[#262626] mb-1">
                    Joining Fee (INR)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={planFeeInr}
                    onChange={(e) => setPlanFeeInr(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#262626] mb-1">Guest Limit</label>
                  <input
                    type="number"
                    min={1}
                    value={planGuestLimit}
                    onChange={(e) => setPlanGuestLimit(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#262626] mb-1">
                    Website Publication Credits
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={planEventLimit}
                    onChange={(e) => setPlanEventLimit(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#262626] mb-1">
                    Validity Duration (Days)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={planValidityDays}
                    onChange={(e) => setPlanValidityDays(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#262626] mb-1">
                    Wishlist Items (-1 = Unlimited)
                  </label>
                  <input
                    type="number"
                    min={-1}
                    value={planWishlistLimit}
                    onChange={(e) => setPlanWishlistLimit(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center text-xs">
                <label className="inline-flex items-center gap-2 font-semibold">
                  <input
                    type="checkbox"
                    checked={planIsRecommended}
                    onChange={(e) => setPlanIsRecommended(e.target.checked)}
                  />
                  <span>Highlight as Recommended Plan</span>
                </label>
                <label className="inline-flex items-center gap-2 font-semibold">
                  <input
                    type="checkbox"
                    checked={planIsEnabled}
                    onChange={(e) => setPlanIsEnabled(e.target.checked)}
                  />
                  <span>Plan Enabled for New Purchases</span>
                </label>
                <div>
                  <input
                    type="text"
                    required
                    value={planChangeReason}
                    onChange={(e) => setPlanChangeReason(e.target.value)}
                    placeholder="Mandatory audit reason for version update..."
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3]"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#782F40] text-white text-xs font-semibold hover:bg-[#6D1F34] cursor-pointer"
                >
                  Save New Version & Log Audit Entry
                </button>
              </div>
            </form>
          )}

          {/* Version History Table */}
          <div className="bg-white rounded-2xl border border-[#E4D5C3] p-6 shadow-xs">
            <h4 className="text-sm font-bold uppercase tracking-wider text-[#782F40] mb-3 flex items-center gap-2">
              <History className="w-4 h-4" />
              <span>Membership Plan Version Snapshots ({membershipPlanVersions.length})</span>
            </h4>
            <div className="space-y-2 max-h-60 overflow-y-auto text-xs">
              {membershipPlanVersions.slice(0, 12).map((ver) => (
                <div
                  key={ver.id}
                  className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <span className="font-bold text-[#782F40]">
                      {ver.snapshot.name} (v{ver.version})
                    </span>{' '}
                    · {formatPaiseToInrDisplay(ver.snapshot.joiningFeePaise)} ·{' '}
                    {ver.snapshot.guestLimit} guests · {ver.snapshot.eventLimit} events ·{' '}
                    {ver.snapshot.validityDays}d
                    <div className="text-[11px] text-[#262626]/65 mt-0.5">
                      Reason: {ver.changeReason}
                    </div>
                  </div>
                  <div className="text-[11px] text-[#262626]/55 shrink-0">
                    By {ver.changedByEmail}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: MANAGE GUEST, EVENT & PREMIUM ADD-ONS */}
      {subTab === 'addons' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 bg-white rounded-2xl border border-[#E4D5C3] p-6 shadow-xs">
            <h3
              className="text-xl font-semibold text-[#782F40] mb-4"
              style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
            >
              Configured Add-On Packages ({addOnPackages.length})
            </h3>
            <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
              {addOnPackages.map((pkg) => (
                <div
                  key={pkg.id}
                  className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-[#782F40]/10 text-[#782F40] text-[10px] font-bold uppercase">
                        {pkg.category.replace('_', ' ')}
                      </span>
                      <span className="font-bold text-[#262626]">{pkg.name}</span>
                      <span className="font-bold text-[#782F40]">
                        {formatPaiseToInrDisplay(pkg.feePaise)}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#262626]/65 mt-0.5">{pkg.description}</div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        updateAddOnPackage(
                          pkg.id,
                          { feePaise: Math.max(1000, pkg.feePaise + 5000) },
                          adminEmail
                        )
                      }
                      className="px-2.5 py-1 rounded-lg bg-white border border-[#E4D5C3] text-[11px] font-semibold hover:border-[#782F40] cursor-pointer"
                    >
                      +₹50
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateAddOnPackage(
                          pkg.id,
                          { feePaise: Math.max(1000, pkg.feePaise - 5000) },
                          adminEmail
                        )
                      }
                      className="px-2.5 py-1 rounded-lg bg-white border border-[#E4D5C3] text-[11px] font-semibold hover:border-[#782F40] cursor-pointer"
                    >
                      -₹50
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateAddOnPackage(pkg.id, { isEnabled: !pkg.isEnabled }, adminEmail)
                      }
                      className={`px-3 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                        pkg.isEnabled
                          ? 'bg-emerald-100 text-emerald-900'
                          : 'bg-rose-100 text-rose-900'
                      }`}
                    >
                      {pkg.isEnabled ? 'Enabled' : 'Disabled'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <form
            onSubmit={handleCreateNewAddOn}
            className="lg:col-span-4 bg-white rounded-2xl border border-[#E4D5C3] p-6 shadow-xs space-y-4 self-start text-xs"
          >
            <h4
              className="text-xl font-semibold text-[#782F40]"
              style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
            >
              Create Custom Add-On Package
            </h4>
            <div>
              <label className="block font-semibold mb-1">Add-On Category</label>
              <select
                value={newAddOnCategory}
                onChange={(e) => setNewAddOnCategory(e.target.value as AddOnCategoryType)}
                className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3]"
              >
                <option value="guest_pack">Additional Guest Pack</option>
                <option value="event_pack">Additional Event Pack</option>
                <option value="validity_pack">Validity Extension</option>
                <option value="premium_feature">Premium Feature Add-On</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Package Display Name</label>
              <input
                type="text"
                required
                value={newAddOnName}
                onChange={(e) => setNewAddOnName(e.target.value)}
                placeholder="e.g., +75 Guests Pack"
                className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3]"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Price (INR)</label>
              <input
                type="number"
                min={1}
                value={newAddOnFeeInr}
                onChange={(e) => setNewAddOnFeeInr(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3]"
              />
            </div>
            {newAddOnCategory === 'guest_pack' && (
              <div>
                <label className="block font-semibold mb-1">Guests Added</label>
                <input
                  type="number"
                  min={1}
                  value={newAddOnGuests}
                  onChange={(e) => setNewAddOnGuests(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3]"
                />
              </div>
            )}
            {newAddOnCategory === 'event_pack' && (
              <div>
                <label className="block font-semibold mb-1">Events Added</label>
                <input
                  type="number"
                  min={1}
                  value={newAddOnEvents}
                  onChange={(e) => setNewAddOnEvents(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3]"
                />
              </div>
            )}
            {newAddOnCategory === 'validity_pack' && (
              <div>
                <label className="block font-semibold mb-1">Validity Days Added</label>
                <input
                  type="number"
                  min={1}
                  value={newAddOnValidity}
                  onChange={(e) => setNewAddOnValidity(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3]"
                />
              </div>
            )}
            <div>
              <label className="block font-semibold mb-1">Description</label>
              <input
                type="text"
                value={newAddOnDesc}
                onChange={(e) => setNewAddOnDesc(e.target.value)}
                placeholder="Short benefit description..."
                className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3]"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#782F40] text-white font-semibold hover:bg-[#6D1F34] cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Add-On Package</span>
            </button>
          </form>
        </div>
      )}

      {/* SUB-TAB 3B: WE DESIGN FOR YOU MANAGEMENT & SANITIZED STAFF SANDBOX */}
      {subTab === 'design-services' && (
        <div className="space-y-6 text-xs">
          {/* Package Pricing & Revisions Editor */}
          <div className="bg-white rounded-2xl border border-[#E4D5C3] p-6 space-y-4">
            <div>
              <h3
                className="text-xl font-semibold text-[#782F40]"
                style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
              >
                We Design For You Packages (Per-Website Service Pricing)
              </h3>
              <p className="text-[#262626]/70 mt-0.5">
                Configure per-website concierge pricing and revision limits. Human-delivered
                service packages remain strictly decoupled from software entitlements.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {designAssistancePackages.map((pkg) => (
                <div
                  key={pkg.id}
                  className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm text-[#782F40]">{pkg.name}</span>
                    <span className="font-mono text-[11px]">v{pkg.version}</span>
                  </div>
                  <div
                    className="text-2xl font-bold text-[#262626] tabular-nums"
                    style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
                  >
                    {formatPaiseToInrDisplay(pkg.feePaise)}{' '}
                    <span className="text-xs font-normal text-[#262626]/70">
                      · {pkg.revisionLimit} rev
                    </span>
                  </div>
                  <p className="text-[11px] text-[#262626]/75">{pkg.summary}</p>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        updateDesignAssistancePackage(
                          pkg.id as DesignAssistancePackageId,
                          { feePaise: pkg.feePaise + 10000 },
                          adminEmail
                        )
                      }
                      className="px-2.5 py-1 rounded bg-white border border-[#E4D5C3] font-semibold cursor-pointer"
                    >
                      +₹100
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateDesignAssistancePackage(
                          pkg.id as DesignAssistancePackageId,
                          { feePaise: Math.max(9900, pkg.feePaise - 10000) },
                          adminEmail
                        )
                      }
                      className="px-2.5 py-1 rounded bg-white border border-[#E4D5C3] font-semibold cursor-pointer"
                    >
                      -₹100
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateDesignAssistancePackage(
                          pkg.id as DesignAssistancePackageId,
                          { isEnabled: !pkg.isEnabled },
                          adminEmail
                        )
                      }
                      className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                        pkg.isEnabled
                          ? 'bg-emerald-100 text-emerald-900'
                          : 'bg-rose-100 text-rose-900'
                      }`}
                    >
                      {pkg.isEnabled ? 'Enabled' : 'Disabled'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Requests Queue & Staff Assignment */}
          <div className="bg-white rounded-2xl border border-[#E4D5C3] p-6 space-y-4">
            <h3
              className="text-xl font-semibold text-[#782F40]"
              style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
            >
              Design Assistance Requests Queue ({designServiceRequests.length})
            </h3>
            {designServiceRequests.length === 0 ? (
              <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] text-[#262626]/75">
                No host design requests submitted yet. Hosts can request Basic (₹499), Premium
                (₹999), or Exclusive (₹1,999) inside their Host Dashboard or Package Builder.
              </div>
            ) : (
              <div className="space-y-3">
                {designServiceRequests.map((req) => (
                  <div
                    key={req.id}
                    className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-bold text-[#782F40]">{req.coupleNames}</span> ·{' '}
                        {req.packageName} ({formatPaiseToInrDisplay(req.unitFeePaise)}) ·{' '}
                        <span className="font-semibold">
                          {DESIGN_ASSISTANCE_STATUS_LABELS[req.status]}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <select
                          value={req.status}
                          onChange={(e) => {
                            const res = updateDesignServiceRequestStatus({
                              requestId: req.id,
                              status: e.target.value as DesignAssistanceRequestStatus,
                              actorRole: 'super_admin',
                              actorEmail: adminEmail,
                              previewNotes: designPreviewNotesById[req.id] || req.previewNotes,
                            });
                            setFeedbackBanner(
                              res.success
                                ? `Updated design request ${req.id} to ${e.target.value}.`
                                : res.error || 'Update failed.'
                            );
                          }}
                          className="px-2.5 py-1 rounded bg-white border border-[#E4D5C3]"
                        >
                          {(Object.entries(DESIGN_ASSISTANCE_STATUS_LABELS) as Array<[DesignAssistanceRequestStatus, string]>).map(([k, label]) => (
                            <option key={k} value={k}>
                              {label}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => {
                            assignDesignStaffToRequest({
                              requestId: req.id,
                              staffEmail: designStaffFilterEmail,
                              staffName: 'Priya Mehta (Lead Designer)',
                              adminEmail,
                            });
                            setFeedbackBanner(
                              `Assigned ${designStaffFilterEmail} to ${req.coupleNames} (sanitised brief only).`
                            );
                          }}
                          className="px-3 py-1 rounded bg-[#782F40] text-white font-semibold cursor-pointer"
                        >
                          Assign Design Staff
                        </button>
                      </div>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={designPreviewNotesById[req.id] ?? req.previewNotes ?? ''}
                        onChange={(e) =>
                          setDesignPreviewNotesById((prev) => ({
                            ...prev,
                            [req.id]: e.target.value,
                          }))
                        }
                        placeholder="Staff preview notes visible to host..."
                        className="flex-1 px-3 py-1.5 rounded bg-white border border-[#E4D5C3]"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Isolated Design Staff Sanitized Sandbox */}
          <div className="bg-white rounded-2xl border border-[#E4D5C3] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3
                  className="text-xl font-semibold text-[#782F40]"
                  style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
                >
                  Design Staff Isolated Sandbox View
                </h3>
                <p className="text-[#262626]/70 mt-0.5">
                  Renders strictly <code>getSanitizedDesignRequestsForStaff()</code> output —
                  verifying UPI IDs, Email OTPs, Bahi-Khata ledgers, and guest PII are never exposed
                  to design personnel.
                </p>
              </div>
              <input
                type="email"
                value={designStaffFilterEmail}
                onChange={(e) => setDesignStaffFilterEmail(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] font-mono"
              />
            </div>

            {(() => {
              const sanitizedBriefs = getSanitizedDesignRequestsForStaff(designStaffFilterEmail);
              if (sanitizedBriefs.length === 0) {
                return (
                  <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] text-[#262626]/70">
                    No design requests assigned to <code>{designStaffFilterEmail}</code>.
                  </div>
                );
              }
              return (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {sanitizedBriefs.map((brief) => {
                    const hasSensitiveKeys =
                      'recipientUpiId' in brief ||
                      'activeUpiId' in brief ||
                      'otp' in brief ||
                      'contributions' in brief ||
                      'managedGuests' in brief;
                    return (
                      <div
                        key={brief.requestId}
                        className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[#782F40]">{brief.coupleNames}</span>
                          <span className="font-mono text-[10px]">
                            {DESIGN_ASSISTANCE_STATUS_LABELS[brief.status]}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#262626]/75">
                          Slug: /{brief.slug} · Theme: {brief.preferredThemeName} · Colours:{' '}
                          {brief.preferredColours}
                        </div>
                        <p className="text-[11px] text-[#262626]/85">{brief.designInstructions}</p>
                        <div className="pt-2 border-t border-[#E4D5C3] text-[10px] font-semibold text-emerald-900">
                          Isolation Check: UPI/OTP Hidden ({String(!hasSensitiveKeys)}) · Bahi-Khata Ledger Excluded · Guest PII Excluded
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* SUB-TAB 4: PROMOTIONAL DISCOUNTS & UPGRADE POLICY */}
      {subTab === 'promotions' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-xs">
          <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E4D5C3] p-6 shadow-xs space-y-5">
            <div>
              <h3
                className="text-xl font-semibold text-[#782F40]"
                style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
              >
                Promotional Discount Codes
              </h3>
              <p className="text-[#262626]/70 mt-0.5">
                Active promotional codes can be applied in the Interactive Package Builder.
              </p>
            </div>

            <div className="space-y-3">
              {promotions.map((p) => (
                <div
                  key={p.id}
                  className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-sm text-[#782F40]">{p.code}</span>
                      <span className="font-semibold text-[#262626]">{p.title}</span>
                    </div>
                    <div className="text-[11px] text-[#262626]/65 mt-0.5">
                      Min Order: {formatPaiseToInrDisplay(p.minOrderPaise)} · Redemptions:{' '}
                      {p.redemptionsCount} / {p.usageLimit}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => togglePromotionStatus(p.id, !p.isEnabled, adminEmail)}
                    className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                      p.isEnabled
                        ? 'bg-emerald-100 text-emerald-900'
                        : 'bg-rose-100 text-rose-900'
                    }`}
                  >
                    {p.isEnabled ? 'Active' : 'Disabled'}
                  </button>
                </div>
              ))}
            </div>

            {/* Upgrade Policy Controls */}
            <div className="pt-5 border-t border-[#E4D5C3]">
              <h4
                className="text-lg font-semibold text-[#782F40] mb-2"
                style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
              >
                Membership Upgrade & Recommendation Policy
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#FAF7F2] p-4 rounded-xl border border-[#E4D5C3]">
                <label className="flex items-center gap-2 font-semibold">
                  <input
                    type="checkbox"
                    checked={upgradePolicy.creditExistingBaseFeeOnUpgrade}
                    onChange={(e) =>
                      updateUpgradePolicy(
                        { creditExistingBaseFeeOnUpgrade: e.target.checked },
                        adminEmail
                      )
                    }
                  />
                  <span>Credit Existing Membership Fee on Tier Upgrade</span>
                </label>
                <label className="flex items-center gap-2 font-semibold">
                  <input
                    type="checkbox"
                    checked={upgradePolicy.autoRecommendHigherPlanWhenCheaper}
                    onChange={(e) =>
                      updateUpgradePolicy(
                        { autoRecommendHigherPlanWhenCheaper: e.target.checked },
                        adminEmail
                      )
                    }
                  />
                  <span>Auto-Recommend Higher Tier When Better Value</span>
                </label>
                <div>
                  <label className="block font-semibold mb-1">Applicable Tax Rate (GST %)</label>
                  <input
                    type="number"
                    min={0}
                    max={28}
                    step={0.5}
                    value={Number(((upgradePolicy.applicableTaxBps || 0) / 100).toFixed(2))}
                    onChange={(e) => {
                      const pct = Math.max(0, Math.min(28, Number(e.target.value) || 0));
                      updateUpgradePolicy(
                        { applicableTaxBps: Math.round(pct * 100) },
                        adminEmail
                      );
                    }}
                    className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#E4D5C3] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Tax Line Label</label>
                  <input
                    type="text"
                    value={upgradePolicy.taxLabel || 'GST (0% in Sandbox Preview)'}
                    onChange={(e) =>
                      updateUpgradePolicy({ taxLabel: e.target.value }, adminEmail)
                    }
                    className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#E4D5C3]"
                  />
                </div>
              </div>

              {/* Phase 3 Guest & Celebration Governance Controls */}
              <div className="mt-4 p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-4">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-[#782F40]">
                    Phase 3 Guest, Draft &amp; Ceremony Schedule Governance
                  </div>
                  <p className="text-[11px] text-[#262626]/70 mt-0.5">
                    Configure draft limits, internal ceremony caps, alert thresholds, and minimum
                    tier gates. Existing purchased customer snapshots remain locked to their
                    purchase-time plan allowances.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Max Unpublished Drafts / Host</label>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={upgradePolicy.draftCelebrationsLimit ?? 3}
                      onChange={(e) =>
                        updateUpgradePolicy(
                          { draftCelebrationsLimit: Math.max(1, Number(e.target.value) || 3) },
                          adminEmail
                        )
                      }
                      className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#E4D5C3] tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">
                      Ceremony Schedule Cap / Celebration
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={upgradePolicy.scheduleEntriesPerCelebrationLimit ?? 20}
                      onChange={(e) =>
                        updateUpgradePolicy(
                          {
                            scheduleEntriesPerCelebrationLimit: Math.max(
                              1,
                              Number(e.target.value) || 20
                            ),
                          },
                          adminEmail
                        )
                      }
                      className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#E4D5C3] tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">
                      Usage Alert Thresholds (%)
                    </label>
                    <input
                      type="text"
                      value={(upgradePolicy.usageNotificationThresholds || [80, 90, 100]).join(', ')}
                      onChange={(e) => {
                        const parsed = e.target.value
                          .split(',')
                          .map((s) => Math.min(100, Math.max(10, Math.round(Number(s.trim())))))
                          .filter((n) => Number.isFinite(n) && n > 0);
                        if (parsed.length > 0) {
                          updateUpgradePolicy(
                            { usageNotificationThresholds: Array.from(new Set(parsed)).sort((a, b) => a - b) },
                            adminEmail
                          );
                        }
                      }}
                      className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#E4D5C3]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    { key: 'guestCrudMinTier' as const, label: 'Guest CRUD Min Tier' },
                    { key: 'customGuestGroupsMinTier' as const, label: 'Custom Groups Min Tier' },
                    { key: 'csvImportMinTier' as const, label: 'CSV Import Min Tier' },
                    { key: 'rsvpPortalMinTier' as const, label: 'Tokenized RSVP Min Tier' },
                    {
                      key: 'personalisedCardInviteMinTier' as const,
                      label: 'Personalised Card Invite Min Tier',
                    },
                  ].map((ctrl) => (
                    <div key={ctrl.key}>
                      <label className="block font-semibold mb-1">{ctrl.label}</label>
                      <select
                        value={upgradePolicy[ctrl.key] ?? 0}
                        onChange={(e) =>
                          updateUpgradePolicy(
                            { [ctrl.key]: Number(e.target.value) || 0 },
                            adminEmail
                          )
                        }
                        className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#E4D5C3]"
                      >
                        {membershipPlans.map((pl) => (
                          <option key={pl.id} value={pl.tierOrder}>
                            Tier {pl.tierOrder} · {pl.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <form
            onSubmit={handleCreatePromotion}
            className="lg:col-span-5 bg-white rounded-2xl border border-[#E4D5C3] p-6 shadow-xs space-y-4 self-start"
          >
            <h4
              className="text-xl font-semibold text-[#782F40]"
              style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
            >
              Create Promotional Code
            </h4>
            <div>
              <label className="block font-semibold mb-1">Promo Code</label>
              <input
                type="text"
                required
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                placeholder="e.g., FESTIVE15"
                className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] uppercase font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Campaign Title</label>
              <input
                type="text"
                value={promoTitle}
                onChange={(e) => setPromoTitle(e.target.value)}
                placeholder="e.g., Festive Celebration 15% Off"
                className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold mb-1">Discount Type</label>
                <select
                  value={promoType}
                  onChange={(e) =>
                    setPromoType(e.target.value as 'percentage' | 'flat_paise')
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3]"
                >
                  <option value="percentage">Percentage (%)</option>
                  <option value="flat_paise">Flat Discount (₹)</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">
                  {promoType === 'percentage' ? 'Percent (%)' : 'Flat Amount (₹)'}
                </label>
                <input
                  type="number"
                  min={1}
                  value={promoValue}
                  onChange={(e) => setPromoValue(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3]"
                />
              </div>
            </div>
            <div>
              <label className="block font-semibold mb-1">Minimum Order Value (₹)</label>
              <input
                type="number"
                min={0}
                value={promoMinOrderInr}
                onChange={(e) => setPromoMinOrderInr(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3]"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#782F40] text-white font-semibold hover:bg-[#6D1F34] cursor-pointer"
            >
              Save Promotional Code
            </button>
          </form>
        </div>
      )}

      {/* SUB-TAB 5: COMPLIMENTARY GRANTS & TENANT EXPIRY MONITOR */}
      {subTab === 'complimentary-orders' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-xs">
          <div className="lg:col-span-8 bg-white rounded-2xl border border-[#E4D5C3] p-6 shadow-xs">
            <h3
              className="text-xl font-semibold text-[#782F40] mb-4"
              style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
            >
              Active Host Memberships & Expiry Monitor
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E4D5C3] bg-[#FAF7F2] uppercase text-[#262626]/75">
                    <th className="p-3">Celebration Host</th>
                    <th className="p-3">Active Plan</th>
                    <th className="p-3">Shared Guests Used</th>
                    <th className="p-3">Celebrations Used</th>
                    <th className="p-3">Validity Remaining</th>
                    <th className="p-3">Type</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4D5C3]/60">
                  {weddings.map((w) => {
                    const wid = w.id || '';
                    const mem = userMemberships[wid];
                    if (!mem) return null;
                    const expiry = evaluateMembershipExpiry(mem);
                    const usage = getAccountUsageSummaryForWedding(wid);

                    return (
                      <tr key={wid} className="hover:bg-[#FAF7F2]/60">
                        <td className="p-3">
                          <div className="font-bold text-[#262626]">{w.coupleNames}</div>
                          <div className="text-[11px] text-[#262626]/60">
                            /w/{w.slug} · {w.celebrationCategory || 'Wedding'}
                          </div>
                        </td>
                        <td className="p-3 font-bold text-[#782F40]">
                          {mem.planName} (v{mem.planVersion})
                        </td>
                        <td className="p-3 tabular-nums">
                          {usage.guestsUsed} / {usage.totalGuestAllowance}
                        </td>
                        <td className="p-3 tabular-nums">
                          {usage.celebrationsUsed} / {usage.totalCelebrationAllowance}
                        </td>
                        <td className="p-3">
                          <span
                            className={`font-semibold ${
                              expiry.isExpired ? 'text-rose-700' : 'text-emerald-800'
                            }`}
                          >
                            {expiry.daysRemaining} days left
                          </span>
                        </td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              mem.isComplimentary
                                ? 'bg-purple-100 text-purple-900'
                                : 'bg-emerald-100 text-emerald-900'
                            }`}
                          >
                            {mem.isComplimentary ? 'Complimentary' : 'Test Mode Paid'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <form
            onSubmit={handleGrantComplimentary}
            className="lg:col-span-4 bg-white rounded-2xl border border-[#E4D5C3] p-6 shadow-xs space-y-4 self-start"
          >
            <h4
              className="text-xl font-semibold text-[#782F40]"
              style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
            >
              Grant Complimentary Membership
            </h4>
            <p className="text-[11px] text-[#262626]/70">
              Grants a complimentary membership tier with ₹0 charge and records a mandatory audit
              trail entry.
            </p>
            <div>
              <label className="block font-semibold mb-1">Select Celebration Host</label>
              <select
                value={compWeddingId}
                onChange={(e) => setCompWeddingId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3]"
              >
                {weddings.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.coupleNames} (/w/{w.slug})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Target Membership Tier</label>
              <select
                value={compPlanId}
                onChange={(e) => setCompPlanId(e.target.value as MembershipPlanId)}
                className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3]"
              >
                {membershipPlans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({formatPaiseToInrDisplay(p.joiningFeePaise)} value · {p.guestLimit}g)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Mandatory Audit Log Reason</label>
              <textarea
                rows={3}
                required
                value={compReason}
                onChange={(e) => setCompReason(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3]"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#782F40] text-white font-semibold hover:bg-[#6D1F34] cursor-pointer"
            >
              Grant Complimentary Membership
            </button>
          </form>
        </div>
      )}

      {/* SUB-TAB 6: LEGACY V1 COMMISSION ARCHIVE (READ-ONLY) */}
      {subTab === 'legacy-v1-archive' && (
        <div className="bg-white rounded-2xl border border-[#E4D5C3] p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#E4D5C3]">
            <div>
              <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold uppercase">
                Deprecated & Disabled in V2.0
              </span>
              <h3
                className="text-xl font-semibold text-[#782F40] mt-1"
                style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
              >
                Legacy V1 Commission & Split-Settlement Archive (Read-Only)
              </h3>
              <p className="text-xs text-[#262626]/70">
                Per Section 3, the compulsory 3% gift commission, guest service charges, split
                settlement, and owner gift revenue wallet are disabled. Historical V1 records are
                preserved below in read-only archive format.
              </p>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            {commissionHistory.map((rev) => (
              <div
                key={rev.id}
                className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <span className="font-bold text-[#782F40]">
                    {rev.previousPercent}% → {rev.newPercent}% (Fee Enabled:{' '}
                    {rev.feeEnabled ? 'Yes' : 'No — 0% Direct UPI'})
                  </span>
                  <div className="text-[11px] text-[#262626]/70 mt-0.5">{rev.reason}</div>
                </div>
                <div className="text-[11px] text-[#262626]/55 shrink-0">{rev.displayDate}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default SuperAdminMembershipManager;
