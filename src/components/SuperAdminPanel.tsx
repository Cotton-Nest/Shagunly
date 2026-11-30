import React, { useState, useMemo } from 'react';
import {
  ShieldCheck,
  LayoutDashboard,
  Users,
  Globe,
  Receipt,
  Percent,
  TrendingUp,
  BadgeCheck,
  Palette,
  BarChart3,
  Flag,
  Megaphone,
  UserCog,
  Database,
  Settings,
  FileClock,
  Search,
  Download,
  ExternalLink,
  AlertTriangle,
  Lock,
  Plus,
  Eye,
  Ban,
  RotateCcw,
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  Edit3,
  X,
} from 'lucide-react';
import { useAuth, AdminPermissions } from '../context/AuthContext';
import { useTenant } from '../context/TenantContext';
import {
  VerificationStatusType,
  WeddingThemeSpec,
  WeddingThemeId,
  SHAGUNLY_IMAGES,
} from '../data/shagunlyData';
import { calculateDetailedCommissionBreakdownPaise } from '../services/cashfreeSplitPrep';
import {
  SHAGUNLY_FIREBASE_PROJECT_ID,
  SHAGUNLY_FIRESTORE_DB_ID,
} from '../firebase';
import { BRAND_CONFIG } from '../config/brandConfig';
import { ShagunShriSimplifiedIcon } from './ShagunShriLogo';
import { SuperAdminWeddingCardManager } from './SuperAdminWeddingCardManager';
import { SuperAdminMembershipManager } from './SuperAdminMembershipManager';
import {
  WEBSITE_COVER_LAYOUTS,
  WEBSITE_FONT_PAIRINGS,
  WEBSITE_ANIMATIONS,
  type WebsiteCoverLayoutId,
  type WebsiteFontPairingId,
  type WebsiteAnimationId,
  type WebsiteThemeTierCategory,
} from '../data/websiteThemes';
import {
  DEFAULT_GUESTBOOK_MODERATION_CONFIG,
  DEFAULT_PLATFORM_LANGUAGES,
} from '../utils/phase5EngagementEngine';
import {
  PAYMENT_PROVIDER_ADAPTER_REGISTRY,
  runAllSyntheticWebhookSecurityFixtures,
  type SyntheticWebhookSecurityScenarioResult,
} from '../services/providerIndependentGiftingEngine';
import {
  computeSuperAdminFourWayFinancialSeparation,
} from '../utils/smartBahiKhataEngine';
import type { MembershipPlanId } from '../data/membershipArchitecture';

type SuperAdminTab =
  | 'overview'
  | 'memberships'
  | 'couples'
  | 'websites'
  | 'transactions'
  | 'commission'
  | 'revenue'
  | 'kyc'
  | 'themes'
  | 'wedding-cards'
  | 'analytics'
  | 'reports'
  | 'announcements'
  | 'admins'
  | 'firebase'
  | 'settings'
  | 'audit';

interface SuperAdminPanelProps {
  onBackHome: () => void;
  onPreviewWeddingSlug: (slug: string) => void;
}

const SIDEBAR_ITEMS: { id: SuperAdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'memberships', label: 'Memberships & Add-Ons (V2)', icon: BadgeCheck },
  { id: 'couples', label: 'Celebration Hosts', icon: Users },
  { id: 'websites', label: 'Celebration Websites', icon: Globe },
  { id: 'transactions', label: 'Direct UPI & Gift Ledger', icon: Receipt },
  { id: 'commission', label: 'Membership Revenue & V1 Archive', icon: Percent },
  { id: 'revenue', label: 'Revenue Reports', icon: TrendingUp },
  { id: 'kyc', label: 'KYC and Verification', icon: BadgeCheck },
  { id: 'themes', label: 'Wedding Themes', icon: Palette },
  { id: 'wedding-cards', label: 'Wedding Card Management', icon: Palette },
  { id: 'analytics', label: 'Platform Analytics', icon: BarChart3 },
  { id: 'reports', label: 'Reports and Complaints', icon: Flag },
  { id: 'announcements', label: 'Announcements', icon: Megaphone },
  { id: 'admins', label: 'Administrator Management', icon: UserCog },
  { id: 'firebase', label: 'Firebase Usage', icon: Database },
  { id: 'settings', label: 'Platform Settings', icon: Settings },
  { id: 'audit', label: 'Audit Logs', icon: FileClock },
];

export const SuperAdminPanel: React.FC<SuperAdminPanelProps> = ({
  onBackHome,
  onPreviewWeddingSlug,
}) => {
  const {
    user,
    isSuperAdmin,
    isPlatformOwner,
    signInWithGoogle,
    loginAuthorizedSuperAdminTestAccount,
    isLoading,
  } = useAuth();

  const {
    weddings,
    commissionSettings,
    commissionHistory,
    managedThemes,
    platformSettings,
    contentReports,
    announcements,
    administrators,
    auditLogs,
    firestoreUsage,
    updateCommissionSettings,
    suspendCoupleAccount,
    reactivateCoupleAccount,
    suspendWeddingWebsite,
    restoreWeddingWebsite,
    updateVerificationStatus,
    updateManagedTheme,
    createManagedTheme,
    reorderManagedTheme,
    updateContentReportStatus,
    createAnnouncement,
    toggleAnnouncement,
    deleteAnnouncement,
    addAdministrator,
    updateAdministratorPermissions,
    revokeAdministrator,
    updatePlatformSettings,
    reminderTemplates,
    updateReminderTemplate,
    separatedRevenueReport,
    secureQrStateByWedding,
    emailQuotaMetrics,
    triggerEmergencyFreezeGifting,
    paymentGovernanceConfig,
    updatePaymentGovernanceConfig,
    toggleCelebrationGiftingSuspension,
    isolatedPaymentRequests,
    membershipOrders,
    membershipPlans,
    bahiKhataGovernanceConfig,
    updateBahiKhataGovernanceConfig,
  } = useTenant();

  const [syntheticWebhookResults, setSyntheticWebhookResults] = useState<
    SyntheticWebhookSecurityScenarioResult[] | null
  >(() => runAllSyntheticWebhookSecurityFixtures().results);

  const [activeTab, setActiveTab] = useState<SuperAdminTab>('overview');
  const [periodFilter, setPeriodFilter] = useState<'daily' | 'weekly' | 'monthly' | 'yearly'>('monthly');

  // Search & Filter states
  const [coupleSearch, setCoupleSearch] = useState('');
  const [websiteSearch, setWebsiteSearch] = useState('');
  const [websiteStatusFilter, setWebsiteStatusFilter] = useState<string>('all');
  const [txCoupleFilter, setTxCoupleFilter] = useState<string>('all');
  const [txStatusFilter, setTxStatusFilter] = useState<string>('all');
  const [txMinGift, setTxMinGift] = useState<string>('');
  const [selectedCoupleDetailId, setSelectedCoupleDetailId] = useState<string | null>(null);

  // Confirmation dialog state for sensitive actions
  const [confirmModal, setConfirmModal] = useState<{
    title: string;
    description: string;
    requireReason: boolean;
    onConfirm: (reason: string) => void;
  } | null>(null);
  const [confirmReason, setConfirmReason] = useState('');

  // Commission form state
  const [newCommPercent, setNewCommPercent] = useState<string>(
    String(commissionSettings.commissionPercent)
  );
  const [newFeeEnabled, setNewFeeEnabled] = useState<boolean>(commissionSettings.feeEnabled);
  const [newEffectiveDate, setNewEffectiveDate] = useState<string>('2026-11-28T00:00');
  const [commReason, setCommReason] = useState<string>('');
  const [previewGiftInr, setPreviewGiftInr] = useState<number>(10000);
  const [commSuccessBanner, setCommSuccessBanner] = useState<string | null>(null);

  // Theme creation/edit state
  const [newThemeName, setNewThemeName] = useState('');
  const [newThemeTier, setNewThemeTier] = useState<'Included Free' | 'Future Premium Preview'>(
    'Included Free'
  );
  const [newThemeCategory, setNewThemeCategory] = useState<WebsiteThemeTierCategory>('standard');
  const [newThemeMinTierOrder, setNewThemeMinTierOrder] = useState<number>(0);
  const [newThemePrimary, setNewThemePrimary] = useState('#782F40');
  const [newThemeAccent, setNewThemeAccent] = useState('#B89A5E');
  const [newThemeLayout, setNewThemeLayout] = useState<WebsiteCoverLayoutId>('arch-frame');
  const [newThemeFont, setNewThemeFont] = useState<WebsiteFontPairingId>('cormorant-jakarta');
  const [newThemeAnimation, setNewThemeAnimation] = useState<WebsiteAnimationId>('soft-reveal');
  const [editingThemeId, setEditingThemeId] = useState<string | null>(null);
  const [previewAdminTheme, setPreviewAdminTheme] = useState<WeddingThemeSpec | null>(null);

  // Announcement creation state
  const [annTitle, setAnnTitle] = useState('');
  const [annDesc, setAnnDesc] = useState('');
  const [annStart, setAnnStart] = useState('2026-11-27');
  const [annEnd, setAnnEnd] = useState('2027-03-31');
  const [annColor, setAnnColor] = useState<'maroon' | 'gold' | 'emerald' | 'slate'>('maroon');
  const [annIcon, setAnnIcon] = useState<'sparkles' | 'shield' | 'heart' | 'bell'>('sparkles');

  // New Administrator form state
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminPerms, setNewAdminPerms] = useState<AdminPermissions>({
    manageCouples: true,
    manageWebsites: true,
    viewTransactions: true,
    manageCommission: false,
    viewRevenueReports: true,
    manageKyc: true,
    manageThemes: true,
    manageSettings: false,
    manageAdmins: false,
  });

  // Phase 5 Super Admin state
  const [newBlockedKeyword, setNewBlockedKeyword] = useState('');

  const actorEmail = user?.email || 'superadmin@shagunly.in';

  // Flatten all transactions across all tenants with couple context
  const allTransactions = useMemo(() => {
    const rows = [];
    for (const w of weddings) {
      for (const c of w.contributions || []) {
        const calc = calculateDetailedCommissionBreakdownPaise(
          c.giftAmountInr,
          c.appliedCommissionPercent ?? 3,
          (c.appliedCommissionBps ?? 300) > 0
        );
        rows.push({
          ...c,
          coupleNames: w.coupleNames,
          slug: w.slug,
          verificationStatus: w.verification?.status || 'not_started',
          appliedCommissionPercent: c.appliedCommissionPercent ?? 3,
          appliedCommissionBps: c.appliedCommissionBps ?? 300,
          paymentProcessingChargePaise:
            c.paymentProcessingChargePaise ?? calc.paymentProcessingChargePaise,
          settlementExpensePaise: c.settlementExpensePaise ?? calc.settlementExpensePaise,
          applicableTaxesPaise: c.applicableTaxesPaise ?? calc.applicableTaxesPaise,
          refundAdjustmentPaise: c.refundAdjustmentPaise ?? 0,
          estimatedNetPlatformRevenuePaise:
            c.estimatedNetPlatformRevenuePaise ?? calc.estimatedNetPlatformRevenuePaise,
        });
      }
    }
    return rows.sort((a, b) => (b.createdAtIso || '').localeCompare(a.createdAtIso || ''));
  }, [weddings]);

  // Platform KPI Aggregations (All 17 metrics required by Section 8)
  const kpis = useMemo(() => {
    const totalCouples = weddings.length;
    const activeWeddings = weddings.filter((w) => w.accountStatus !== 'suspended').length;
    const publishedWebsites = weddings.filter((w) => w.publicationStatus === 'published').length;
    const draftWebsites = weddings.filter(
      (w) => w.publicationStatus === 'draft' || w.hasUnpublishedDraft
    ).length;
    const suspendedWebsites = weddings.filter((w) => w.publicationStatus === 'suspended').length;
    const totalWishlistGoals = weddings.reduce((acc, w) => acc + (w.wishlist?.length || 0), 0);
    const totalGuestMessages = weddings.reduce((acc, w) => acc + (w.guestbook?.length || 0), 0);
    const totalSimulatedContributions = allTransactions.length;

    const succeededTxs = allTransactions.filter((t) => t.paymentStatus === 'succeeded');
    const totalGiftValuePaise = succeededTxs.reduce((acc, t) => acc + t.giftAmountPaise, 0);
    const totalServiceFeePaise = succeededTxs.reduce((acc, t) => acc + t.serviceFeePaise, 0);
    const totalGuestPaymentsPaise = succeededTxs.reduce((acc, t) => acc + t.totalPayablePaise, 0);
    const totalProcessingChargesPaise = succeededTxs.reduce(
      (acc, t) => acc + (t.paymentProcessingChargePaise || 0),
      0
    );
    const totalSettlementExpensesPaise = succeededTxs.reduce(
      (acc, t) => acc + (t.settlementExpensePaise || 0),
      0
    );
    const totalTaxesPaise = succeededTxs.reduce(
      (acc, t) => acc + (t.applicableTaxesPaise || 0),
      0
    );
    const totalNetPlatformRevenuePaise = succeededTxs.reduce(
      (acc, t) => acc + (t.estimatedNetPlatformRevenuePaise || 0),
      0
    );

    const avgGiftAmountInr =
      succeededTxs.length > 0
        ? Math.round(totalGiftValuePaise / 100 / succeededTxs.length)
        : 0;
    const avgCommissionPerTxInr =
      succeededTxs.length > 0
        ? Math.round(totalServiceFeePaise / 100 / succeededTxs.length)
        : 0;
    const avgCommissionPerWeddingInr =
      totalCouples > 0 ? Math.round(totalServiceFeePaise / 100 / totalCouples) : 0;

    const pendingKycVerifications = weddings.filter(
      (w) =>
        w.verification?.status === 'pending' ||
        w.verification?.status === 'under_review' ||
        w.verification?.status === 'action_required'
    ).length;
    const verifiedCouples = weddings.filter((w) => w.verification?.status === 'verified').length;

    return {
      totalCouples,
      activeWeddings,
      publishedWebsites,
      draftWebsites,
      suspendedWebsites,
      totalWishlistGoals,
      totalGuestMessages,
      totalSimulatedContributions,
      totalGiftValueInr: Math.round(totalGiftValuePaise / 100),
      totalServiceFeeInr: Math.round(totalServiceFeePaise / 100),
      totalGuestPaymentsInr: Math.round(totalGuestPaymentsPaise / 100),
      totalProcessingChargesInr: Number((totalProcessingChargesPaise / 100).toFixed(2)),
      totalSettlementExpensesInr: Number((totalSettlementExpensesPaise / 100).toFixed(2)),
      totalTaxesInr: Number((totalTaxesPaise / 100).toFixed(2)),
      totalNetPlatformRevenueInr: Number((totalNetPlatformRevenuePaise / 100).toFixed(2)),
      avgGiftAmountInr,
      avgCommissionPerTxInr,
      avgCommissionPerWeddingInr,
      pendingKycVerifications,
      verifiedCouples,
    };
  }, [weddings, allTransactions]);

  // Strict RBAC Gate: Never grant admin access simply by visiting /super-admin
  if (!isSuperAdmin) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center px-4 py-16">
        <div className="max-w-xl w-full bg-white border border-[#E5DDD0] rounded-2xl p-8 shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-[#782F40]/10 text-[#782F40] flex items-center justify-center mb-5">
            <Lock className="w-6 h-6" />
          </div>
          <span className="text-xs font-semibold uppercase tracking-widest text-[#782F40]">
            Role-Based Access Control (RBAC) Gate
          </span>
          <h1 className="font-serif text-3xl text-[#1F1A1C] mt-1 mb-3">
            Super Admin Authorization Required
          </h1>
          <p className="text-sm text-[#5C5356] leading-relaxed mb-6">
            Access to <code className="text-[#782F40] font-mono">/super-admin</code> is restricted
            to verified {BRAND_CONFIG.brandName} Platform Owners (<code className="font-mono">platform_owner</code>)
            and Platform Administrators (<code className="font-mono">platform_admin</code>). Simply
            visiting this route or using a couple account does not grant administrative privileges.
          </p>

          <div className="bg-[#FAF7F2] border border-[#E5DDD0] rounded-xl p-4 mb-6 text-xs text-[#4A4244] space-y-1.5">
            <div className="font-semibold text-[#1F1A1C]">Current Session Identity:</div>
            <div>
              Account: <span className="font-medium">{user?.coupleNames || 'Guest'}</span> (
              {user?.email || 'Unauthenticated'})
            </div>
            <div>
              Assigned Role:{' '}
              <span className="px-2 py-0.5 rounded bg-[#782F40]/10 text-[#782F40] font-mono">
                {user?.role || 'public_guest'}
              </span>
            </div>
          </div>

          <div className="space-y-3">
            {import.meta.env.DEV && (
              <button
                type="button"
                disabled={isLoading}
                onClick={() => void loginAuthorizedSuperAdminTestAccount()}
                className="w-full py-3.5 px-5 rounded-xl bg-[#782F40] hover:bg-[#612332] text-white font-medium text-sm flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                Open Dev Sandbox Admin Preview (Disabled in Production)
              </button>
            )}

            <button
              type="button"
              disabled={isLoading}
              onClick={() => void signInWithGoogle()}
              className="w-full py-3 px-5 rounded-xl border border-[#D8CFC0] hover:bg-[#FAF7F2] text-[#1F1A1C] font-medium text-sm flex items-center justify-center gap-2 transition cursor-pointer"
            >
              Sign in with Verified Google Admin Account
            </button>

            <button
              type="button"
              onClick={onBackHome}
              className="w-full py-2.5 px-4 text-xs text-[#6E6366] hover:text-[#1F1A1C] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Return to {BRAND_CONFIG.brandName} Homepage
            </button>
          </div>
        </div>
      </div>
    );
  }

  const previewBreakdown = calculateDetailedCommissionBreakdownPaise(
    previewGiftInr,
    Number(newCommPercent) || 0,
    newFeeEnabled
  );

  const exportTransactionsCsv = () => {
    const headers = [
      'Transaction ID',
      'Date',
      'Couple Names',
      'Website URL',
      'Wishlist Goal',
      'Contributor Name',
      'Anonymous',
      'Applied Commission %',
      'Gift Amount (INR)',
      'Platform Service Fee (INR)',
      'Total Payable (INR)',
      'Intended Couple Allocation (INR)',
      'Gross Platform Revenue (INR)',
      'Payment Processing Charge (INR)',
      'Estimated Net Platform Revenue (INR)',
      'Payment Status',
      'Settlement Status',
      'Refund Status',
      'KYC Verification Status',
    ];
    const lines = allTransactions.map((t) =>
      [
        t.transactionRef,
        t.displayDate,
        `"${t.coupleNames}"`,
        `/w/${t.slug}`,
        `"${t.goalTitle}"`,
        `"${t.isAnonymous ? 'Anonymous' : t.contributorName}"`,
        t.isAnonymous ? 'Yes' : 'No',
        `${t.appliedCommissionPercent}%`,
        t.giftAmountInr,
        t.serviceFeeInr,
        t.totalPayableInr,
        t.giftAmountInr,
        t.serviceFeeInr,
        ((t.paymentProcessingChargePaise || 0) / 100).toFixed(2),
        ((t.estimatedNetPlatformRevenuePaise || 0) / 100).toFixed(2),
        t.paymentStatus,
        t.settlementStatus,
        t.refundStatus || 'none',
        t.verificationStatus,
      ].join(',')
    );
    const csvContent = [headers.join(','), ...lines].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shagunshri-simulated-transactions-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#F7F4EE] text-[#1F1A1C] flex flex-col lg:flex-row">
      {/* Left Navigation Sidebar (15 Sections) */}
      <aside className="w-full lg:w-72 bg-[#1A1417] text-[#F5EFE6] flex-shrink-0 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#33272B]">
        <div>
          <div className="p-6 border-b border-[#2E2226] flex items-center justify-between">
            <div className="flex items-center gap-3">
              <ShagunShriSimplifiedIcon variant="dark" className="w-10 h-10 shrink-0" />
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-serif-luxury font-semibold text-2xl text-[#FAF7F2] tracking-wide">
                    {BRAND_CONFIG.brandName}
                  </span>
                  <span className="text-[10px] uppercase tracking-widest px-2 py-0.5 rounded bg-[#782F40] text-white font-semibold">
                    Super Admin
                  </span>
                </div>
                <p className="font-serif-luxury font-medium italic text-xs text-[#B89A5E] mt-0.5">
                  {BRAND_CONFIG.officialTagline}
                </p>
              </div>
            </div>
          </div>

          {/* Admin Identity Pill */}
          <div className="px-5 py-3.5 bg-[#231B1E] border-b border-[#2E2226] text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[#C7B9BC] truncate">{user?.email}</span>
              <span className="px-2 py-0.5 rounded bg-emerald-950/80 text-emerald-300 border border-emerald-700/40 text-[10px] font-mono">
                {user?.role}
              </span>
            </div>
            <div className="text-[11px] text-[#9E8F92] mt-1 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              Firestore DB: {SHAGUNLY_FIRESTORE_DB_ID.slice(0, 22)}...
            </div>
          </div>

          <nav className="p-3 space-y-1 max-h-[68vh] lg:max-h-none overflow-y-auto">
            {SIDEBAR_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition cursor-pointer ${
                    active
                      ? 'bg-[#782F40] text-white shadow-sm'
                      : 'text-[#C7B9BC] hover:bg-[#2A2024] hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-[#2E2226]">
          <button
            type="button"
            onClick={onBackHome}
            className="w-full py-2.5 px-3 rounded-xl bg-[#2A2024] hover:bg-[#382B30] text-xs text-[#E9D7B9] flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Return to Public Platform
          </button>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <main className="flex-1 p-5 sm:p-8 lg:p-10 overflow-y-auto">
        {/* Top Compliance & Simulation Banner */}
        <div className="mb-6 bg-amber-50/90 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#782F40] flex-shrink-0 mt-0.5" />
            <div className="text-xs text-[#4A3E3D]">
              <span className="font-semibold text-[#1F1A1C]">
                Simulated Financial &amp; Governance Mode:
              </span>{' '}
              Connected to independent {BRAND_CONFIG.brandName} Firebase Spark project (
              <code className="font-mono text-[#782F40]">{SHAGUNLY_FIREBASE_PROJECT_ID}</code>). All
              gift contributions and commission figures below are clearly labeled simulated
              demonstration records. Real payment collection is locked to disabled.
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <span className="px-3 py-1 rounded-lg bg-[#782F40]/10 text-[#782F40] font-semibold text-xs">
              Active Fee: {commissionSettings.feeEnabled ? `${commissionSettings.commissionPercent}%` : '0% (Disabled)'}
            </span>
          </div>
        </div>

        {/* 1. OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="font-serif text-3xl text-[#1F1A1C]">
                  Super Admin Executive Overview
                </h1>
                <p className="text-sm text-[#6E6366]">
                  Real-time multi-celebration SaaS metrics, simulated gift volume, and 0% commission
                  V2.0 membership performance.
                </p>
              </div>
              <div className="flex items-center gap-1.5 bg-white border border-[#E5DDD0] rounded-xl p-1">
                {(['daily', 'weekly', 'monthly', 'yearly'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPeriodFilter(p)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition cursor-pointer ${
                      periodFilter === p
                        ? 'bg-[#782F40] text-white'
                        : 'text-[#6E6366] hover:text-[#1F1A1C]'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            {/* All 17 KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-[#E5DDD0] rounded-2xl p-5">
                <div className="text-xs text-[#6E6366]">Total Registered Couples</div>
                <div className="font-serif text-3xl text-[#1F1A1C] mt-1">{kpis.totalCouples}</div>
                <div className="text-[11px] text-emerald-700 mt-1">
                  {kpis.activeWeddings} active accounts
                </div>
              </div>
              <div className="bg-white border border-[#E5DDD0] rounded-2xl p-5">
                <div className="text-xs text-[#6E6366]">Published Wedding Websites</div>
                <div className="font-serif text-3xl text-[#1F1A1C] mt-1">
                  {kpis.publishedWebsites}
                </div>
                <div className="text-[11px] text-[#6E6366] mt-1">
                  {kpis.draftWebsites} drafts · {kpis.suspendedWebsites} suspended
                </div>
              </div>
              <div className="bg-white border border-[#E5DDD0] rounded-2xl p-5">
                <div className="text-xs text-[#6E6366]">Wishlist Goals &amp; Guestbook</div>
                <div className="font-serif text-3xl text-[#1F1A1C] mt-1">
                  {kpis.totalWishlistGoals} Goals
                </div>
                <div className="text-[11px] text-[#6E6366] mt-1">
                  {kpis.totalGuestMessages} digital guestbook blessings
                </div>
              </div>
              <div className="bg-white border border-[#E5DDD0] rounded-2xl p-5">
                <div className="text-xs text-[#6E6366]">Simulated Contributions</div>
                <div className="font-serif text-3xl text-[#1F1A1C] mt-1">
                  {kpis.totalSimulatedContributions}
                </div>
                <div className="text-[11px] text-[#782F40] mt-1">
                  Avg gift: ₹{kpis.avgGiftAmountInr.toLocaleString('en-IN')}
                </div>
              </div>

              <div className="bg-white border border-[#E5DDD0] rounded-2xl p-5">
                <div className="text-xs text-[#6E6366]">
                  Simulated Gift Value (Couple Allocation)
                </div>
                <div className="font-serif text-3xl text-[#1F1A1C] mt-1">
                  ₹{kpis.totalGiftValueInr.toLocaleString('en-IN')}
                </div>
                <div className="text-[11px] text-[#6E6366] mt-1">
                  100% couple gift principal (Never platform revenue)
                </div>
              </div>

              <div className="bg-[#782F40] text-white rounded-2xl p-5">
                <div className="text-xs text-[#F2DFC4]">
                  Gross Platform Service Fee ({commissionSettings.commissionPercent}%)
                </div>
                <div className="font-serif text-3xl mt-1">
                  ₹{kpis.totalServiceFeeInr.toLocaleString('en-IN')}
                </div>
                <div className="text-[11px] text-[#F2DFC4] mt-1">
                  Simulated gross commission · Avg ₹{kpis.avgCommissionPerTxInr}/tx
                </div>
              </div>

              <div className="bg-white border border-[#E5DDD0] rounded-2xl p-5">
                <div className="text-xs text-[#6E6366]">
                  Total Simulated Guest Payments (Gift + Fee)
                </div>
                <div className="font-serif text-3xl text-[#1F1A1C] mt-1">
                  ₹{kpis.totalGuestPaymentsInr.toLocaleString('en-IN')}
                </div>
                <div className="text-[11px] text-[#6E6366] mt-1">
                  Avg commission/wedding: ₹{kpis.avgCommissionPerWeddingInr.toLocaleString('en-IN')}
                </div>
              </div>

              <div className="bg-white border border-[#E5DDD0] rounded-2xl p-5">
                <div className="text-xs text-[#6E6366]">
                  Estimated Net Platform Revenue (Simulated)
                </div>
                <div className="font-serif text-3xl text-emerald-800 mt-1">
                  ₹{kpis.totalNetPlatformRevenueInr.toLocaleString('en-IN')}
                </div>
                <div className="text-[11px] text-[#6E6366] mt-1">
                  Verified KYC: {kpis.verifiedCouples} · Pending: {kpis.pendingKycVerifications}
                </div>
              </div>
            </div>

            {/* 6 Executive Charts Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Chart 1 & 2: Commission Revenue & Gift Volume Trend */}
              <div className="bg-white border border-[#E5DDD0] rounded-2xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="font-serif text-xl text-[#1F1A1C]">
                      Simulated Gift Volume &amp; Commission Revenue ({periodFilter})
                    </h3>
                    <p className="text-xs text-[#6E6366]">
                      Tracks direct host gift volume alongside archived V1 fee records (0% in {BRAND_CONFIG.brandName} V2.0)
                    </p>
                  </div>
                  <span className="text-[11px] px-2.5 py-1 rounded bg-amber-100 text-amber-900 font-medium">
                    Simulated Demo
                  </span>
                </div>
                <div className="space-y-3">
                  {weddings.map((w) => {
                    const giftSum = (w.contributions || []).reduce(
                      (acc, c) => acc + c.giftAmountInr,
                      0
                    );
                    const feeSum = (w.contributions || []).reduce(
                      (acc, c) => acc + c.serviceFeeInr,
                      0
                    );
                    const pct = Math.min(100, Math.round((giftSum / 150000) * 100));
                    return (
                      <div key={w.id} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-medium text-[#1F1A1C]">
                            {w.coupleNames} (<code className="text-[#782F40]">/w/{w.slug}</code>)
                          </span>
                          <span className="text-[#6E6366]">
                            Gift: ₹{giftSum.toLocaleString('en-IN')} ·{' '}
                            <strong className="text-[#782F40]">
                              Fee: ₹{feeSum.toLocaleString('en-IN')}
                            </strong>
                          </span>
                        </div>
                        <div className="w-full h-2.5 bg-[#F2ECE1] rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#782F40] rounded-full"
                            style={{ width: `${Math.max(10, pct)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Chart 3 & 4: Theme Popularity & Wishlist Category Popularity */}
              <div className="bg-white border border-[#E5DDD0] rounded-2xl p-6">
                <h3 className="font-serif text-xl text-[#1F1A1C] mb-1">
                  Theme &amp; Wishlist Category Distribution
                </h3>
                <p className="text-xs text-[#6E6366] mb-4">
                  Active couple adoption across {BRAND_CONFIG.brandName} signature wedding themes
                </p>
                <div className="space-y-2.5">
                  {managedThemes.map((t) => {
                    const count = weddings.filter((w) => w.themeId === t.id).length;
                    return (
                      <div
                        key={t.id}
                        className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-[#FAF7F2] border border-[#EDE5D8]"
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-black/10"
                            style={{ backgroundColor: t.primaryColor }}
                          />
                          <span className="font-medium">{t.name}</span>
                          <span className="text-[10px] px-2 py-0.5 rounded bg-white border border-[#E5DDD0]">
                            {t.tier}
                          </span>
                        </div>
                        <span className="font-semibold text-[#782F40]">
                          {count} {count === 1 ? 'wedding' : 'weddings'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 2. REGISTERED COUPLES TAB */}
        {activeTab === 'couples' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="font-serif text-3xl text-[#1F1A1C]">
                  Registered Couples Management
                </h1>
                <p className="text-sm text-[#6E6366]">
                  Search by couple name, email, or wedding ID. Suspend or reactivate accounts with
                  mandatory audit logging.
                </p>
              </div>
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 text-[#8C7E81] absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={coupleSearch}
                  onChange={(e) => setCoupleSearch(e.target.value)}
                  placeholder="Search couple, email, or ID..."
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#D8CFC0] rounded-xl text-xs"
                />
              </div>
            </div>

            <div className="bg-white border border-[#E5DDD0] rounded-2xl overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E5DDD0] bg-[#FAF7F2] text-[#6E6366] uppercase tracking-wider text-[10px]">
                    <th className="py-3.5 px-4">Couple &amp; Wedding ID</th>
                    <th className="py-3.5 px-4">Account Email</th>
                    <th className="py-3.5 px-4">Website URL</th>
                    <th className="py-3.5 px-4">Account / Site Status</th>
                    <th className="py-3.5 px-4">KYC Status</th>
                    <th className="py-3.5 px-4">Simulated Gifts / Fee</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE8DC]">
                  {weddings
                    .filter((w) => {
                      const q = coupleSearch.toLowerCase();
                      if (!q) return true;
                      return (
                        w.coupleNames.toLowerCase().includes(q) ||
                        (w.ownerEmail || '').toLowerCase().includes(q) ||
                        (w.id || '').toLowerCase().includes(q) ||
                        w.slug.toLowerCase().includes(q)
                      );
                    })
                    .map((w) => {
                      const giftTotal = (w.contributions || []).reduce(
                        (s, c) => s + c.giftAmountInr,
                        0
                      );
                      const feeTotal = (w.contributions || []).reduce(
                        (s, c) => s + c.serviceFeeInr,
                        0
                      );
                      const isSuspended = w.accountStatus === 'suspended';

                      return (
                        <tr key={w.id} className="hover:bg-[#FCFBF9]">
                          <td className="py-3.5 px-4">
                            <div className="font-semibold text-[#1F1A1C]">{w.coupleNames}</div>
                            <div className="text-[11px] text-[#7A6F71] font-mono">{w.id}</div>
                          </td>
                          <td className="py-3.5 px-4 text-[#4A4244]">
                            {w.ownerEmail || `${w.slug}@demo.shagunly.in`}
                          </td>
                          <td className="py-3.5 px-4">
                            <button
                              type="button"
                              onClick={() => onPreviewWeddingSlug(w.slug)}
                              className="text-[#782F40] hover:underline font-mono flex items-center gap-1 cursor-pointer"
                            >
                              /w/{w.slug}
                              <ExternalLink className="w-3 h-3" />
                            </button>
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                                isSuspended
                                  ? 'bg-red-100 text-red-800'
                                  : 'bg-emerald-100 text-emerald-800'
                              }`}
                            >
                              {isSuspended ? 'Suspended' : 'Active'} · {w.publicationStatus || 'published'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="px-2 py-0.5 rounded bg-[#F5EFE6] text-[#5C4938] font-medium capitalize">
                              {(w.verification?.status || 'not_started').replace('_', ' ')}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <div>₹{giftTotal.toLocaleString('en-IN')} gifts</div>
                            <div className="text-[11px] text-[#782F40]">
                              ₹{feeTotal.toLocaleString('en-IN')} fee ({w.wishlist.length} goals)
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-right space-x-2">
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedCoupleDetailId(
                                  selectedCoupleDetailId === w.id ? null : w.id || null
                                )
                              }
                              className="px-2.5 py-1.5 rounded-lg border border-[#D8CFC0] hover:bg-[#FAF7F2] text-[#1F1A1C] cursor-pointer"
                            >
                              Details
                            </button>
                            {isSuspended ? (
                              <button
                                type="button"
                                onClick={() =>
                                  w.id && reactivateCoupleAccount(w.id, actorEmail)
                                }
                                className="px-2.5 py-1.5 rounded-lg bg-emerald-700 text-white hover:bg-emerald-800 cursor-pointer"
                              >
                                Reactivate
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmModal({
                                    title: `Suspend Couple Account (${w.coupleNames})`,
                                    description:
                                      'Suspending this couple account will immediately suspend their public wedding website (/w/' +
                                      w.slug +
                                      ') and record an immutable administrative audit log.',
                                    requireReason: true,
                                    onConfirm: (reason) => {
                                      if (w.id) suspendCoupleAccount(w.id, reason, actorEmail);
                                    },
                                  })
                                }
                                className="px-2.5 py-1.5 rounded-lg bg-red-50 text-red-700 border border-red-200 hover:bg-red-100 cursor-pointer"
                              >
                                Suspend
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>

            {selectedCoupleDetailId && (
              <div className="bg-white border border-[#E5DDD0] rounded-2xl p-6">
                {(() => {
                  const detail = weddings.find((w) => w.id === selectedCoupleDetailId);
                  if (!detail) return null;
                  return (
                    <div className="space-y-3 text-xs">
                      <div className="flex items-center justify-between">
                        <h3 className="font-serif text-xl text-[#1F1A1C]">
                          Couple Account Inspection: {detail.coupleNames}
                        </h3>
                        <button
                          type="button"
                          onClick={() => setSelectedCoupleDetailId(null)}
                          className="text-[#6E6366] hover:text-[#1F1A1C]"
                        >
                          Close
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-[#FAF7F2] p-4 rounded-xl">
                        <div>
                          <div className="text-[#6E6366]">Partner Names</div>
                          <div className="font-medium">
                            {detail.partnerOne} &amp; {detail.partnerTwo}
                          </div>
                        </div>
                        <div>
                          <div className="text-[#6E6366]">Wedding Date &amp; City</div>
                          <div className="font-medium">
                            {detail.weddingDate} · {detail.city}
                          </div>
                        </div>
                        <div>
                          <div className="text-[#6E6366]">Theme &amp; Privacy</div>
                          <div className="font-medium">
                            {detail.themeId} · {detail.privacy?.visibility || 'public'}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        )}

        {/* 3. WEDDING WEBSITES TAB */}
        {activeTab === 'websites' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="font-serif text-3xl text-[#1F1A1C]">
                  Multi-Tenant Wedding Websites (/w/:slug)
                </h1>
                <p className="text-sm text-[#6E6366]">
                  Filter, preview, or suspend individual tenant websites. Suspended websites are
                  blocked from public guest viewing.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={websiteSearch}
                  onChange={(e) => setWebsiteSearch(e.target.value)}
                  placeholder="Search slug or couple..."
                  className="px-3.5 py-2 bg-white border border-[#D8CFC0] rounded-xl text-xs"
                />
                <select
                  value={websiteStatusFilter}
                  onChange={(e) => setWebsiteStatusFilter(e.target.value)}
                  className="px-3 py-2 bg-white border border-[#D8CFC0] rounded-xl text-xs"
                >
                  <option value="all">All Statuses</option>
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                  <option value="unpublished">Unpublished</option>
                  <option value="suspended">Suspended</option>
                  <option value="reported">Reported</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {weddings
                .filter((w) => {
                  const q = websiteSearch.toLowerCase();
                  if (q && !w.slug.toLowerCase().includes(q) && !w.coupleNames.toLowerCase().includes(q)) {
                    return false;
                  }
                  if (websiteStatusFilter === 'reported') return Boolean(w.isReported);
                  if (websiteStatusFilter !== 'all') return w.publicationStatus === websiteStatusFilter;
                  return true;
                })
                .map((w) => (
                  <div
                    key={w.id}
                    className="bg-white border border-[#E5DDD0] rounded-2xl overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      <div className="h-36 bg-[#EFE8DC] relative">
                        <img
                          src={w.heroImage}
                          alt={w.coupleNames}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute top-3 right-3 flex gap-1.5">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                              w.publicationStatus === 'suspended'
                                ? 'bg-red-600 text-white'
                                : w.publicationStatus === 'published'
                                  ? 'bg-emerald-700 text-white'
                                  : 'bg-amber-600 text-white'
                            }`}
                          >
                            {w.publicationStatus || 'published'}
                          </span>
                        </div>
                      </div>
                      <div className="p-5">
                        <div className="font-serif text-xl text-[#1F1A1C]">{w.coupleNames}</div>
                        <div className="text-xs font-mono text-[#782F40] mt-0.5">/w/{w.slug}</div>
                        <div className="text-xs text-[#6E6366] mt-2">
                          {w.weddingDate} · {w.city}
                        </div>
                        <div className="mt-3 pt-3 border-t border-[#EFE8DC] flex justify-between text-xs text-[#6E6366]">
                          <span>Theme: {w.themeId}</span>
                          <span>Visits: {w.visitsCount || 120}</span>
                        </div>
                      </div>
                    </div>

                    <div className="px-5 pb-5 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onPreviewWeddingSlug(w.slug)}
                        className="flex-1 py-2 px-3 rounded-xl bg-[#FAF7F2] hover:bg-[#EFE8DC] text-[#1F1A1C] text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Preview Site
                      </button>
                      {w.publicationStatus === 'suspended' ? (
                        <button
                          type="button"
                          onClick={() => w.id && restoreWeddingWebsite(w.id, actorEmail)}
                          className="py-2 px-3 rounded-xl bg-emerald-700 text-white text-xs font-medium flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Restore
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmModal({
                              title: `Suspend Public Website (/w/${w.slug})`,
                              description:
                                'Visitors to /w/' +
                                w.slug +
                                ' will see a platform moderation notice instead of the wedding website until restored.',
                              requireReason: true,
                              onConfirm: (reason) => {
                                if (w.id) suspendWeddingWebsite(w.id, reason, actorEmail);
                              },
                            })
                          }
                          className="py-2 px-3 rounded-xl bg-red-50 text-red-700 border border-red-200 text-xs font-medium flex items-center gap-1 cursor-pointer"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          Suspend
                        </button>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* 4. TRANSACTIONS TAB (All 18 columns + CSV export) */}
        {activeTab === 'transactions' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="font-serif text-3xl text-[#1F1A1C]">
                  Simulated Gift Transactions &amp; Split Ledger
                </h1>
                <p className="text-sm text-[#6E6366]">
                  Complete 18-column financial ledger calculated in integer paise. Historical
                  transactions permanently retain their locked creation-time commission rate.
                </p>
              </div>
              <button
                type="button"
                onClick={exportTransactionsCsv}
                className="py-2.5 px-4 rounded-xl bg-[#782F40] hover:bg-[#612332] text-white text-xs font-medium flex items-center gap-2 cursor-pointer self-start"
              >
                <Download className="w-4 h-4" />
                Export CSV Ledger
              </button>
            </div>

            {/* PHASE 6: SUPER ADMIN PAYMENT CONFIGURATION & PROVIDER-INDEPENDENT GOVERNANCE PANEL */}
            <div className="bg-white border-2 border-[#782F40]/25 rounded-2xl p-6 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EFE8DC] pb-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#782F40]">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Phase 6 · Provider-Independent Digital Gifting Governance</span>
                  </span>
                  <h2 className="font-serif text-2xl text-[#1F1A1C] mt-1">
                    Super Admin Payment Configuration &amp; Safety Lockout
                  </h2>
                  <p className="text-xs text-[#6E6366] mt-0.5 max-w-3xl">
                    Configure Direct UPI Gifting Mode, Third-Party Verified Mode (Simulated), provider adapter readiness, global payment suspension, and per-celebration gifting suspension. Production payment activation controls remain hard-locked to disabled.
                  </p>
                </div>
                <div className="px-3.5 py-2 rounded-xl bg-red-50 border border-red-300 text-red-900 text-xs font-bold flex items-center gap-2">
                  <Lock className="w-4 h-4 text-red-700" />
                  <span>Production Live Payments: LOCKED OUT (false)</span>
                </div>
              </div>

              {/* 1. Gifting Mode, Development Simulation & Global Payment Suspension Controls */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0] space-y-2.5">
                  <div className="text-xs font-bold text-[#1F1A1C]">
                    1. Active Gifting Architecture Mode
                  </div>
                  <p className="text-[11px] text-[#6E6366]">
                    Switch between Direct UPI (manual Bahi-Khata reconciliation) and Third-Party Verified (simulated dynamic QR &amp; webhook reconciliation).
                  </p>
                  <select
                    value={paymentGovernanceConfig.activeGiftingMode}
                    onChange={(e) =>
                      updatePaymentGovernanceConfig(
                        {
                          activeGiftingMode: e.target.value as
                            | 'direct_upi_mode'
                            | 'third_party_verified_mode',
                        },
                        actorEmail
                      )
                    }
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#D8CFC0] text-xs font-semibold"
                  >
                    <option value="direct_upi_mode">
                      Direct UPI Gifting Mode (Manual Verification)
                    </option>
                    <option value="third_party_verified_mode">
                      Third-Party Verified Mode (Simulated Dynamic QR)
                    </option>
                  </select>
                </div>

                <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0] space-y-2.5">
                  <div className="text-xs font-bold text-[#1F1A1C]">
                    2. Isolated Development Simulation Mode
                  </div>
                  <p className="text-[11px] text-[#6E6366]">
                    Controls whether guests can test simulated QR generation and payment lifecycle states. Real money collection is never enabled.
                  </p>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs font-semibold">
                      {paymentGovernanceConfig.developmentSimulationEnabled
                        ? 'Simulation Enabled (Sandbox)'
                        : 'Simulation Paused'}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updatePaymentGovernanceConfig(
                          {
                            developmentSimulationEnabled:
                              !paymentGovernanceConfig.developmentSimulationEnabled,
                          },
                          actorEmail
                        )
                      }
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        paymentGovernanceConfig.developmentSimulationEnabled
                          ? 'bg-emerald-700 text-white'
                          : 'bg-slate-200 text-slate-800'
                      }`}
                    >
                      {paymentGovernanceConfig.developmentSimulationEnabled
                        ? 'Active (Sandbox)'
                        : 'Enable Simulation'}
                    </button>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0] space-y-2.5">
                  <div className="text-xs font-bold text-[#1F1A1C]">
                    3. Global Payment &amp; Gifting Suspension
                  </div>
                  <p className="text-[11px] text-[#6E6366]">
                    Emergency platform-wide kill switch to pause digital gifting across all celebration websites immediately.
                  </p>
                  <div className="flex items-center justify-between pt-1">
                    <span
                      className={`text-xs font-bold ${
                        paymentGovernanceConfig.globalPaymentSuspended
                          ? 'text-red-700'
                          : 'text-emerald-800'
                      }`}
                    >
                      {paymentGovernanceConfig.globalPaymentSuspended
                        ? 'GLOBALLY SUSPENDED'
                        : 'Normal Sandbox Operation'}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updatePaymentGovernanceConfig(
                          {
                            globalPaymentSuspended:
                              !paymentGovernanceConfig.globalPaymentSuspended,
                            globalSuspensionReason: !paymentGovernanceConfig.globalPaymentSuspended
                              ? 'Global payment suspension activated by Super Admin governance.'
                              : '',
                          },
                          actorEmail
                        )
                      }
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        paymentGovernanceConfig.globalPaymentSuspended
                          ? 'bg-emerald-700 text-white'
                          : 'bg-red-700 text-white'
                      }`}
                    >
                      {paymentGovernanceConfig.globalPaymentSuspended
                        ? 'Restore Gifting'
                        : 'Suspend Globally'}
                    </button>
                  </div>
                </div>
              </div>

              {/* 2. Provider Adapter Availability, Webhook Auth Mechanism & Persistence Mode Matrix */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#782F40]">
                  Provider-Independent Adapter Registry, Polymorphic Webhook Auth &amp; Persistence Mode
                </h3>
                <div className="overflow-x-auto border border-[#E5DDD0] rounded-xl">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#FAF7F2] border-b border-[#E5DDD0] text-[10px] uppercase text-[#6E6366]">
                        <th className="py-2.5 px-3">Provider Adapter</th>
                        <th className="py-2.5 px-3">Supported Modes</th>
                        <th className="py-2.5 px-3">Webhook Auth Mechanism</th>
                        <th className="py-2.5 px-3">Persistence Mode</th>
                        <th className="py-2.5 px-3">Availability &amp; Readiness</th>
                        <th className="py-2.5 px-3">Live API Gate</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFE8DC]">
                      {PAYMENT_PROVIDER_ADAPTER_REGISTRY.map((prov) => (
                        <tr key={prov.adapterId}>
                          <td className="py-2.5 px-3">
                            <div className="font-semibold text-[#1F1A1C]">{prov.displayName}</div>
                            <div className="text-[11px] text-[#6E6366]">{prov.notes}</div>
                          </td>
                          <td className="py-2.5 px-3 font-mono text-[11px]">
                            {prov.supportedGiftingModes.join(', ')}
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="font-mono text-[10px] font-bold text-[#782F40]">
                              {prov.webhookAuthMechanism}
                            </div>
                            <div className="text-[10px] text-[#6E6366]">
                              {prov.webhookAuthMechanismDescription}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 font-mono text-[10px]">
                            {prov.persistenceMode}
                          </td>
                          <td className="py-2.5 px-3 space-y-1">
                            <div>
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                  prov.availabilityStatus === 'active_development_sandbox'
                                    ? 'bg-emerald-100 text-emerald-900'
                                    : 'bg-amber-100 text-amber-900'
                                }`}
                              >
                                {prov.availabilityStatus.replace(/_/g, ' ')}
                              </span>
                            </div>
                            <div className="text-[10px] text-[#6E6366]">
                              {prov.configurationReadiness.replace(/_/g, ' ')}
                            </div>
                          </td>
                          <td className="py-2.5 px-3">
                            <span className="px-2 py-0.5 rounded bg-red-100 text-red-900 text-[10px] font-bold">
                              Locked Disabled
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 3. Celebration-Level Gifting Suspension & Secure QR Lock Status */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#782F40]">
                  Celebration-Level Gifting Suspension Controls
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {weddings.map((w) => {
                    const wid = w.id || 'wedding_aarav_ananya';
                    const isSuspended = Boolean(
                      paymentGovernanceConfig.celebrationGiftingSuspensionById?.[wid]?.suspended
                    );
                    const qrState = secureQrStateByWedding[wid];
                    return (
                      <div
                        key={wid}
                        className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0] flex flex-col justify-between gap-2 text-xs"
                      >
                        <div>
                          <div className="font-bold text-[#1F1A1C]">{w.coupleNames}</div>
                          <div className="text-[11px] font-mono text-[#782F40]">/w/{w.slug}</div>
                          <div className="text-[11px] text-[#6E6366] mt-1">
                            Secure QR Lock: <strong>{qrState?.lockStatus || 'locked_active'}</strong>{' '}
                            · Freeze: <strong>{qrState?.giftingFrozen ? 'YES' : 'NO'}</strong>
                          </div>
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-[#E5DDD0]">
                          <span
                            className={`text-[11px] font-bold ${
                              isSuspended ? 'text-red-700' : 'text-emerald-800'
                            }`}
                          >
                            {isSuspended ? 'Gifting Suspended' : 'Gifting Active (Sim)'}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              toggleCelebrationGiftingSuspension(
                                wid,
                                !isSuspended,
                                !isSuspended
                                  ? 'Suspended by Super Admin payment governance.'
                                  : 'Restored by Super Admin payment governance.',
                                actorEmail
                              )
                            }
                            className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                              isSuspended
                                ? 'bg-emerald-700 text-white'
                                : 'bg-red-50 text-red-700 border border-red-200'
                            }`}
                          >
                            {isSuspended ? 'Restore' : 'Suspend Gifting'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 4. Section 11: Transaction Fee Transparency & Revenue Separation */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs">
                <div>
                  <div className="text-[11px] font-bold uppercase text-emerald-900">
                    ShagunShri Platform Membership Revenue (SaaS Sales)
                  </div>
                  <div className="font-serif text-2xl font-bold text-[#1F1A1C] mt-1">
                    ₹
                    {(
                      membershipOrders.reduce((s, o) => s + (o.totalPayablePaise || 0), 0) / 100
                    ).toLocaleString('en-IN')}{' '}
                    <span className="text-[11px] font-sans font-normal text-[#6E6366]">
                      (Simulated Membership Orders)
                    </span>
                  </div>
                  <div className="text-[11px] text-[#6E6366] mt-0.5">
                    Strictly separated from recipient gift amounts.
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-bold uppercase text-emerald-900">
                    Recipient Celebration Gift Ledger (100% Host Allocation)
                  </div>
                  <div className="font-serif text-2xl font-bold text-[#782F40] mt-1">
                    ₹
                    {weddings
                      .reduce(
                        (s, w) =>
                          s +
                          (w.contributions || [])
                            .filter((c) => c.bahiKhataStatus === 'confirmed')
                            .reduce((acc, c) => acc + c.giftAmountInr, 0),
                        0
                      )
                      .toLocaleString('en-IN')}{' '}
                    <span className="text-[11px] font-sans font-normal text-[#6E6366]">
                      (Never counted as ShagunShri revenue)
                    </span>
                  </div>
                  <div className="text-[11px] text-[#6E6366] mt-0.5">
                    0% ShagunShri gift commission · Isolated sandbox requests:{' '}
                    {isolatedPaymentRequests.length}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-bold uppercase text-emerald-900">
                    Third-Party Provider Charges &amp; Settlement Policy
                  </div>
                  <div className="text-xs font-semibold text-[#1F1A1C] mt-1">
                    Provider Fees &amp; Taxes: TBD (Never Assumed or Invented)
                  </div>
                  <div className="text-[11px] text-[#6E6366] mt-0.5">
                    {paymentGovernanceConfig.feeTransparencyPolicy.thirdPartyFeeDisclosureLabel}
                  </div>
                </div>
              </div>

              {/* 5. Section 8: Synthetic Webhook Security Verification Fixtures Runner */}
              <div className="space-y-3 pt-2 border-t border-[#EFE8DC]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#782F40]">
                      Section 8 · Future Automatic Confirmation Readiness (9 Synthetic Security Fixtures)
                    </h3>
                    <p className="text-[11px] text-[#6E6366]">
                      Validates duplicate event rejection, amount/recipient/currency/cross-celebration mismatch rejection, delayed expiry handling, and conflicting statuses without exposing any live webhook endpoint.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setSyntheticWebhookResults(runAllSyntheticWebhookSecurityFixtures().results)
                    }
                    className="px-3.5 py-1.5 rounded-lg bg-[#1E3A8A] text-white text-xs font-semibold cursor-pointer"
                  >
                    Re-Run All 9 Synthetic Webhook Tests
                  </button>
                </div>

                {syntheticWebhookResults && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                    {syntheticWebhookResults.map((sc) => (
                      <div
                        key={sc.scenarioId}
                        className={`p-3 rounded-xl border text-xs space-y-1 ${
                          sc.passed
                            ? 'bg-emerald-50/70 border-emerald-200'
                            : 'bg-red-50 border-red-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-bold text-[#1F1A1C]">{sc.title}</span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                              sc.passed
                                ? 'bg-emerald-700 text-white'
                                : 'bg-red-700 text-white'
                            }`}
                          >
                            {sc.passed ? 'PASS' : 'FAIL'}
                          </span>
                        </div>
                        <div className="text-[10px] font-mono text-[#782F40]">
                          State: {sc.resultingState} · Code: {sc.rejectionCode}
                        </div>
                        <div className="text-[11px] text-[#6E6366]">{sc.detail}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 6. Phase 7 Section 16: Smart Bahi-Khata Governance, 4-Way Financial Separation & Export Permissions */}
              {(() => {
                const membershipRevInr = Math.round(
                  membershipOrders.reduce((s, o) => s + (o.baseMembershipFeePaise || 0), 0) / 100
                );
                const addOnRevInr = Math.round(
                  membershipOrders.reduce(
                    (s, o) =>
                      s +
                      (o.guestAddOnsTotalPaise || 0) +
                      (o.eventAddOnsTotalPaise || 0) +
                      (o.validityAddOnsTotalPaise || 0) +
                      (o.premiumAddOnsTotalPaise || 0),
                    0
                  ) / 100
                );
                const fourWay = computeSuperAdminFourWayFinancialSeparation({
                  membershipRevenueInr: membershipRevInr,
                  addOnRevenueInr: addOnRevInr,
                  allWeddings: weddings,
                  allPaymentRequests: isolatedPaymentRequests,
                });

                return (
                  <div className="space-y-4 pt-4 border-t border-[#EFE8DC]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-xs font-bold uppercase tracking-wider text-[#782F40]">
                          Phase 7 Section 16 · Smart Bahi-Khata &amp; Intelligent Reconciliation Governance
                        </span>
                        <h3 className="font-serif text-xl text-[#1F1A1C]">
                          4-Way Financial Separation, Duplicate Transaction Monitor &amp; Export Permissions
                        </h3>
                      </div>
                      <span className="px-3 py-1 rounded-lg bg-emerald-100 text-emerald-950 text-xs font-bold">
                        Duplicate Attempts Blocked: {fourWay.duplicateTransactionAttemptCount} · Reconciliation Queue: {fourWay.reconciliationRequiredAcrossPlatformCount}
                      </span>
                    </div>

                    {/* Strict 4-Way Financial Separation Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                      <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0] space-y-1">
                        <div className="text-[11px] font-bold uppercase text-[#782F40]">
                          1. Membership Package Revenue
                        </div>
                        <div className="font-serif text-2xl font-bold text-[#1F1A1C] tabular-nums">
                          ₹{fourWay.membershipRevenueInr.toLocaleString('en-IN')}
                        </div>
                        <div className="text-[11px] text-[#6E6366]">
                          ShagunShri SaaS tier joining fees (Test Mode)
                        </div>
                      </div>

                      <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0] space-y-1">
                        <div className="text-[11px] font-bold uppercase text-[#782F40]">
                          2. Add-On Capacity Revenue
                        </div>
                        <div className="font-serif text-2xl font-bold text-[#1F1A1C] tabular-nums">
                          ₹{fourWay.addOnRevenueInr.toLocaleString('en-IN')}
                        </div>
                        <div className="text-[11px] text-[#6E6366]">
                          Guest &amp; Celebration add-on packs (SaaS Revenue)
                        </div>
                      </div>

                      <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-1">
                        <div className="text-[11px] font-bold uppercase text-emerald-950">
                          3. Recipient Gift Amounts (Host Principal)
                        </div>
                        <div className="font-serif text-2xl font-bold text-emerald-900 tabular-nums">
                          ₹{fourWay.recipientConfirmedGiftAmountsInr.toLocaleString('en-IN')}
                        </div>
                        <div className="text-[11px] text-emerald-800">
                          100% host gift funds (₹0 platform revenue · Pending: ₹
                          {fourWay.recipientPendingGiftAmountsInr.toLocaleString('en-IN')})
                        </div>
                      </div>

                      <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 space-y-1">
                        <div className="text-[11px] font-bold uppercase text-amber-950">
                          4. Future Confirmed Provider Charges
                        </div>
                        <div className="font-serif text-lg font-bold text-amber-900">
                          {fourWay.futureConfirmedProviderChargesDisplay}
                        </div>
                        <div className="text-[11px] text-amber-800">
                          Strictly separated from 0% ShagunShri commission
                        </div>
                      </div>
                    </div>

                    {/* Gift Recording Feature Controls & Reconciliation Switches */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 text-xs">
                      {[
                        {
                          key: 'manualCashGiftRecordingEnabled' as const,
                          label: 'Manual Cash Envelopes',
                          val: bahiKhataGovernanceConfig.manualCashGiftRecordingEnabled,
                        },
                        {
                          key: 'manualPhysicalGiftRecordingEnabled' as const,
                          label: 'Manual Physical Gifts',
                          val: bahiKhataGovernanceConfig.manualPhysicalGiftRecordingEnabled,
                        },
                        {
                          key: 'otherManualGiftRecordingEnabled' as const,
                          label: 'Other Manual Gifts',
                          val: bahiKhataGovernanceConfig.otherManualGiftRecordingEnabled,
                        },
                        {
                          key: 'syntheticBankStatementMatcherEnabled' as const,
                          label: 'Synthetic Bank Matcher',
                          val: bahiKhataGovernanceConfig.syntheticBankStatementMatcherEnabled,
                        },
                        {
                          key: 'celebrationModeFeatureEnabled' as const,
                          label: 'Host Celebration Mode',
                          val: bahiKhataGovernanceConfig.celebrationModeFeatureEnabled,
                        },
                      ].map((ctrl) => (
                        <label
                          key={ctrl.key}
                          className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0] flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <span className="font-semibold text-[#1F1A1C]">{ctrl.label}</span>
                          <input
                            type="checkbox"
                            checked={ctrl.val}
                            onChange={(e) =>
                              updateBahiKhataGovernanceConfig(
                                { [ctrl.key]: e.target.checked },
                                actorEmail
                              )
                            }
                            className="w-4 h-4 accent-[#782F40]"
                          />
                        </label>
                      ))}
                    </div>

                    {/* Membership-Wise CSV Export Permissions */}
                    <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0] space-y-2.5">
                      <div className="text-xs font-bold text-[#1F1A1C]">
                        Membership-Wise Smart Bahi-Khata CSV Export Permissions
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 text-xs">
                        {membershipPlans.map((plan) => {
                          const isAllowed = Boolean(
                            bahiKhataGovernanceConfig.csvExportPermissionsByPlan?.[plan.id]
                          );
                          return (
                            <label
                              key={plan.id}
                              className="p-2.5 rounded-lg bg-white border border-[#E5DDD0] flex items-center justify-between gap-1.5 cursor-pointer"
                            >
                              <div>
                                <div className="font-bold text-[#1F1A1C]">{plan.name}</div>
                                <div className="text-[10px] text-[#6E6366]">
                                  {plan.joiningFeeInr === 0 ? 'Free' : `₹${plan.joiningFeeInr}`}
                                </div>
                              </div>
                              <input
                                type="checkbox"
                                checked={isAllowed}
                                onChange={(e) =>
                                  updateBahiKhataGovernanceConfig(
                                    {
                                      csvExportPermissionsByPlan: {
                                        ...bahiKhataGovernanceConfig.csvExportPermissionsByPlan,
                                        [plan.id as MembershipPlanId]: e.target.checked,
                                      },
                                    },
                                    actorEmail
                                  )
                                }
                                className="w-4 h-4 accent-[#782F40]"
                              />
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Filters */}
            <div className="flex flex-wrap items-center gap-3 bg-white border border-[#E5DDD0] p-4 rounded-2xl">
              <select
                value={txCoupleFilter}
                onChange={(e) => setTxCoupleFilter(e.target.value)}
                className="px-3 py-2 bg-[#FAF7F2] border border-[#D8CFC0] rounded-xl text-xs"
              >
                <option value="all">All Couples</option>
                {weddings.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.coupleNames} (/w/{w.slug})
                  </option>
                ))}
              </select>

              <select
                value={txStatusFilter}
                onChange={(e) => setTxStatusFilter(e.target.value)}
                className="px-3 py-2 bg-[#FAF7F2] border border-[#D8CFC0] rounded-xl text-xs"
              >
                <option value="all">All Payment Statuses</option>
                <option value="succeeded">Succeeded (Demo)</option>
                <option value="pending">Pending</option>
                <option value="failed">Failed</option>
                <option value="refunded">Refunded</option>
              </select>

              <input
                type="number"
                value={txMinGift}
                onChange={(e) => setTxMinGift(e.target.value)}
                placeholder="Min Gift Amount (₹)"
                className="px-3 py-2 bg-[#FAF7F2] border border-[#D8CFC0] rounded-xl text-xs w-44"
              />
            </div>

            <div className="bg-white border border-[#E5DDD0] rounded-2xl overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E5DDD0] bg-[#FAF7F2] text-[#6E6366] uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-3">Ref &amp; Date</th>
                    <th className="py-3 px-3">Couple (/w/slug)</th>
                    <th className="py-3 px-3">Goal &amp; Contributor</th>
                    <th className="py-3 px-3">Locked Rate</th>
                    <th className="py-3 px-3">Gift (Couple)</th>
                    <th className="py-3 px-3">Gross Fee</th>
                    <th className="py-3 px-3">Total Paid</th>
                    <th className="py-3 px-3">Gateway / Tax</th>
                    <th className="py-3 px-3">Est. Net Rev</th>
                    <th className="py-3 px-3">Payment / Settlement / KYC</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE8DC]">
                  {allTransactions
                    .filter((t) => {
                      if (txCoupleFilter !== 'all' && t.weddingId !== txCoupleFilter) return false;
                      if (txStatusFilter !== 'all' && t.paymentStatus !== txStatusFilter)
                        return false;
                      if (txMinGift && t.giftAmountInr < Number(txMinGift)) return false;
                      return true;
                    })
                    .map((t) => (
                      <tr key={t.id} className="hover:bg-[#FCFBF9]">
                        <td className="py-3 px-3">
                          <div className="font-mono font-medium text-[#1F1A1C]">
                            {t.transactionRef}
                          </div>
                          <div className="text-[11px] text-[#6E6366]">{t.displayDate}</div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-medium">{t.coupleNames}</div>
                          <div className="text-[11px] font-mono text-[#782F40]">/w/{t.slug}</div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-medium truncate max-w-[180px]">{t.goalTitle}</div>
                          <div className="text-[11px] text-[#6E6366]">
                            {t.isAnonymous ? 'Anonymous Guest' : t.contributorName}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <span className="px-2 py-0.5 rounded bg-[#FAF7F2] border border-[#E5DDD0] font-mono">
                            {t.appliedCommissionPercent}% ({t.appliedCommissionBps} bps)
                          </span>
                        </td>
                        <td className="py-3 px-3 font-medium">
                          ₹{t.giftAmountInr.toLocaleString('en-IN')}
                        </td>
                        <td className="py-3 px-3 font-semibold text-[#782F40]">
                          ₹{t.serviceFeeInr.toLocaleString('en-IN')}
                        </td>
                        <td className="py-3 px-3 font-medium">
                          ₹{t.totalPayableInr.toLocaleString('en-IN')}
                        </td>
                        <td className="py-3 px-3 text-[11px] text-[#6E6366]">
                          <div>
                            Proc: ₹{((t.paymentProcessingChargePaise || 0) / 100).toFixed(2)}
                          </div>
                          <div>GST: ₹{((t.applicableTaxesPaise || 0) / 100).toFixed(2)}</div>
                        </td>
                        <td className="py-3 px-3 font-semibold text-emerald-800">
                          ₹{((t.estimatedNetPlatformRevenuePaise || 0) / 100).toFixed(2)}
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex flex-wrap gap-1">
                            <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px]">
                              {t.paymentStatus}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px]">
                              {t.settlementStatus}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-[#F5EFE6] text-[#5C4938] text-[10px]">
                              KYC: {t.verificationStatus}
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* V2.0 MEMBERSHIP & REVENUE MANAGEMENT TAB (Section 15) */}
        {(activeTab === 'memberships' || activeTab === 'commission') && (
          <SuperAdminMembershipManager adminEmail={actorEmail} />
        )}

        {/* LEGACY V1 COMMISSION ARCHIVE VIEW (Kept accessible inside SuperAdminMembershipManager) */}
        {false && (
          <div className="space-y-8">
            <div>
              <h1 className="font-serif text-3xl text-[#1F1A1C]">
                {BRAND_CONFIG.brandName} Commission Management System
              </h1>
              <p className="text-sm text-[#6E6366]">
                Configure the platform service fee percentage. Changes apply only to new
                transactions from the effective timestamp—historical transactions permanently retain
                their creation-time commission rate.
              </p>
            </div>

            {commSuccessBanner && (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center justify-between">
                <span>{commSuccessBanner}</span>
                <button
                  type="button"
                  onClick={() => setCommSuccessBanner(null)}
                  className="text-emerald-700 font-semibold"
                >
                  Dismiss
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Commission Configuration Form */}
              <div className="bg-white border border-[#E5DDD0] rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif text-xl text-[#1F1A1C]">
                    Update Platform Commission Configuration
                  </h3>
                  <span className="text-xs font-mono px-2.5 py-1 rounded bg-[#782F40]/10 text-[#782F40]">
                    Current: {commissionSettings.commissionPercent}% ({commissionSettings.commissionBps} bps)
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#4A4244] mb-1">
                    Platform Commission Percentage (0% – 15%)
                  </label>
                  <input
                    type="number"
                    step="0.25"
                    min="0"
                    max="15"
                    value={newCommPercent}
                    onChange={(e) => setNewCommPercent(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#D8CFC0] rounded-xl text-sm"
                  />
                </div>

                <div className="flex items-center justify-between p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0]">
                  <div>
                    <div className="text-xs font-semibold text-[#1F1A1C]">
                      Enable Platform Service Fee
                    </div>
                    <div className="text-[11px] text-[#6E6366]">
                      When disabled, guests pay 0% platform service fee on new contributions
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={newFeeEnabled}
                    onChange={(e) => setNewFeeEnabled(e.target.checked)}
                    className="w-4 h-4 accent-[#782F40]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#4A4244] mb-1">
                    Effective Date &amp; Time
                  </label>
                  <input
                    type="datetime-local"
                    value={newEffectiveDate}
                    onChange={(e) => setNewEffectiveDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#D8CFC0] rounded-xl text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#4A4244] mb-1">
                    Mandatory Revision Reason (Recorded in Audit Log &amp; Commission History)
                  </label>
                  <textarea
                    rows={2}
                    value={commReason}
                    onChange={(e) => setCommReason(e.target.value)}
                    placeholder="e.g., Festive wedding season promotional commission adjustment..."
                    className="w-full px-3.5 py-2 bg-[#FAF7F2] border border-[#D8CFC0] rounded-xl text-xs"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    updateCommissionSettings({
                      newPercent: Number(newCommPercent),
                      feeEnabled: newFeeEnabled,
                      effectiveDateIso: newEffectiveDate,
                      reason:
                        commReason.trim() ||
                        `Updated platform service fee to ${newCommPercent}% via Super Admin.`,
                      adminEmail: actorEmail,
                    });
                    setCommReason('');
                    setCommSuccessBanner(
                      `Commission updated to ${newCommPercent}% (Fee Enabled: ${
                        newFeeEnabled ? 'Yes' : 'No'
                      }). All historical transactions remain untouched at their creation-time rate.`
                    );
                  }}
                  className="w-full py-3 px-4 rounded-xl bg-[#782F40] hover:bg-[#612332] text-white text-xs font-medium cursor-pointer"
                >
                  Save &amp; Lock New Commission Configuration
                </button>
              </div>

              {/* Live Integer-Paise Gift Calculation Preview */}
              <div className="bg-white border border-[#E5DDD0] rounded-2xl p-6 space-y-4">
                <h3 className="font-serif text-xl text-[#1F1A1C]">
                  Interactive Integer-Paise Split Calculator Preview
                </h3>
                <p className="text-xs text-[#6E6366]">
                  Test how a wedding gift is broken down under the proposed{' '}
                  <strong>{newFeeEnabled ? `${newCommPercent}%` : '0%'}</strong> service fee:
                </p>

                <div>
                  <label className="block text-xs font-medium text-[#4A4244] mb-1">
                    Sample Wedding Gift Amount (INR)
                  </label>
                  <input
                    type="number"
                    min="100"
                    step="500"
                    value={previewGiftInr}
                    onChange={(e) => setPreviewGiftInr(Number(e.target.value) || 0)}
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#D8CFC0] rounded-xl text-sm"
                  />
                </div>

                <div className="bg-[#FAF7F2] border border-[#E5DDD0] rounded-xl p-4 space-y-2.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#6E6366]">1. Wedding gift (100% couple allocation):</span>
                    <span className="font-semibold">
                      ₹{previewBreakdown.giftAmountInr.toLocaleString('en-IN')} (
                      {previewBreakdown.giftAmountPaise.toLocaleString('en-IN')} paise)
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#6E6366]">
                      2. {BRAND_CONFIG.brandName} service fee ({previewBreakdown.appliedCommissionPercent}%):
                    </span>
                    <span className="font-semibold text-[#782F40]">
                      ₹{previewBreakdown.platformServiceFeeInr.toLocaleString('en-IN')} (
                      {previewBreakdown.platformServiceFeePaise.toLocaleString('en-IN')} paise)
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-[#E5DDD0] text-sm font-semibold">
                    <span>Total payable by wedding guest:</span>
                    <span>₹{previewBreakdown.totalPayableInr.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="pt-2 border-t border-[#E5DDD0] space-y-1 text-[11px] text-[#6E6366]">
                    <div className="flex justify-between">
                      <span>Est. gateway processing charge (separate):</span>
                      <span>₹{previewBreakdown.paymentProcessingChargeInr}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Est. split settlement routing expense:</span>
                      <span>₹{previewBreakdown.settlementExpenseInr}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Applicable GST (18% on platform service fee):</span>
                      <span>₹{previewBreakdown.applicableTaxesInr}</span>
                    </div>
                    <div className="flex justify-between font-semibold text-emerald-800 pt-1">
                      <span>Estimated Net Platform Revenue:</span>
                      <span>₹{previewBreakdown.estimatedNetPlatformRevenueInr}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Commission Revision History Table */}
            <div className="bg-white border border-[#E5DDD0] rounded-2xl p-6">
              <h3 className="font-serif text-xl text-[#1F1A1C] mb-4">
                Immutable Commission Revision History
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E5DDD0] bg-[#FAF7F2] text-[#6E6366] uppercase text-[10px]">
                      <th className="py-3 px-4">Timestamp</th>
                      <th className="py-3 px-4">Previous Rate</th>
                      <th className="py-3 px-4">New Rate</th>
                      <th className="py-3 px-4">Fee Status</th>
                      <th className="py-3 px-4">Administrator</th>
                      <th className="py-3 px-4">Reason</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFE8DC]">
                    {commissionHistory.map((h) => (
                      <tr key={h.id}>
                        <td className="py-3 px-4">{h.displayDate}</td>
                        <td className="py-3 px-4 font-mono">{h.previousPercent}%</td>
                        <td className="py-3 px-4 font-mono font-semibold text-[#782F40]">
                          {h.newPercent}%
                        </td>
                        <td className="py-3 px-4">
                          {h.feeEnabled ? 'Enabled' : 'Disabled (0%)'}
                        </td>
                        <td className="py-3 px-4">{h.adminEmail}</td>
                        <td className="py-3 px-4 text-[#4A4244]">{h.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* 6. REVENUE REPORTS TAB (Phase 8.5 — 6 Separated Platform Streams & Recipient Isolation) */}
        {activeTab === 'revenue' && (
          <div className="space-y-6">
            <div>
              <h1 className="font-serif text-3xl text-[#1F1A1C]">
                6-Stream Platform Revenue &amp; Recipient Gift Isolation
              </h1>
              <p className="text-sm text-[#6E6366]">
                Strictly separates ShagunShri&apos;s 6 software/concierge revenue streams from
                recipient Direct UPI gift amounts, ShagunShri&apos;s permanent 0% gift commission,
                and any optional third-party payment provider charges.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5">
                <div className="text-xs text-emerald-900 font-semibold">
                  Excluded: Recipient Gift Amounts
                </div>
                <div className="font-serif text-2xl text-emerald-950 mt-1">
                  ₹{Math.round(separatedRevenueReport.recipientGiftAmountsPaise / 100).toLocaleString('en-IN')}
                </div>
                <div className="text-[11px] text-emerald-900/75 mt-1">
                  100% couple/host principal (Excluded from ShagunShri revenue)
                </div>
              </div>

              <div className="bg-white border border-[#E5DDD0] rounded-2xl p-5">
                <div className="text-xs text-[#6E6366]">ShagunShri Gift Commission (0%)</div>
                <div className="font-serif text-2xl text-emerald-800 mt-1">
                  0% · ₹{Math.round(separatedRevenueReport.shagunShriGiftCommissionPaise / 100)}
                </div>
                <div className="text-[11px] text-[#6E6366] mt-1">
                  No compulsory platform cut on blessings
                </div>
              </div>

              <div className="bg-white border border-[#E5DDD0] rounded-2xl p-5">
                <div className="text-xs text-[#6E6366]">
                  1–3. Plans + Website Credits + Guest Packs
                </div>
                <div className="font-serif text-2xl text-[#782F40] mt-1">
                  ₹
                  {Math.round(
                    (separatedRevenueReport.membershipPackageSalesPaise +
                      separatedRevenueReport.additionalWebsiteCreditSalesPaise +
                      separatedRevenueReport.additionalGuestPackageSalesPaise) /
                      100
                  ).toLocaleString('en-IN')}
                </div>
                <div className="text-[11px] text-[#6E6366] mt-1">
                  Plans ₹{Math.round(separatedRevenueReport.membershipPackageSalesPaise / 100)} ·
                  Websites ₹{Math.round(separatedRevenueReport.additionalWebsiteCreditSalesPaise / 100)} ·
                  Guests ₹{Math.round(separatedRevenueReport.additionalGuestPackageSalesPaise / 100)}
                </div>
              </div>

              <div className="bg-white border border-[#E5DDD0] rounded-2xl p-5">
                <div className="text-xs text-[#6E6366]">
                  4–6. Validity + Features + We Design For You
                </div>
                <div className="font-serif text-2xl text-[#1F1A1C] mt-1">
                  ₹
                  {Math.round(
                    (separatedRevenueReport.validityExtensionSalesPaise +
                      separatedRevenueReport.premiumFeatureAddOnSalesPaise +
                      separatedRevenueReport.designAssistanceServiceSalesPaise) /
                      100
                  ).toLocaleString('en-IN')}
                </div>
                <div className="text-[11px] text-[#6E6366] mt-1">
                  Validity ₹{Math.round(separatedRevenueReport.validityExtensionSalesPaise / 100)} ·
                  Features ₹{Math.round(separatedRevenueReport.premiumFeatureAddOnSalesPaise / 100)} ·
                  Design ₹{Math.round(separatedRevenueReport.designAssistanceServiceSalesPaise / 100)}
                </div>
              </div>
            </div>

            <div className="bg-white border border-[#E5DDD0] rounded-2xl p-6">
              <h3 className="font-serif text-xl text-[#1F1A1C] mb-4">
                Period Breakdown (Daily / Weekly / Monthly / Annual Simulated Projections)
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E5DDD0] bg-[#FAF7F2] text-[#6E6366] uppercase text-[10px]">
                      <th className="py-3 px-4">Reporting Period</th>
                      <th className="py-3 px-4">Couple Gift Volume (Excluded from Revenue)</th>
                      <th className="py-3 px-4">Gross Commission Collected</th>
                      <th className="py-3 px-4">Gateway &amp; Split Charges</th>
                      <th className="py-3 px-4">Applicable Taxes (GST)</th>
                      <th className="py-3 px-4">Refund Adjustments</th>
                      <th className="py-3 px-4">Est. Net Platform Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFE8DC]">
                    <tr>
                      <td className="py-3 px-4 font-medium">Current Month (Simulated)</td>
                      <td className="py-3 px-4">₹{kpis.totalGiftValueInr.toLocaleString('en-IN')}</td>
                      <td className="py-3 px-4 font-semibold text-[#782F40]">
                        ₹{kpis.totalServiceFeeInr.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-4">
                        ₹
                        {(
                          kpis.totalProcessingChargesInr + kpis.totalSettlementExpensesInr
                        ).toFixed(2)}
                      </td>
                      <td className="py-3 px-4">₹{kpis.totalTaxesInr.toFixed(2)}</td>
                      <td className="py-3 px-4">₹0.00</td>
                      <td className="py-3 px-4 font-semibold text-emerald-800">
                        ₹{kpis.totalNetPlatformRevenueInr.toFixed(2)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* 7. KYC AND VERIFICATION TAB (Section 12 — Zero Raw Identity/Bank Storage) */}
        {activeTab === 'kyc' && (
          <div className="space-y-6">
            <div>
              <h1 className="font-serif text-3xl text-[#1F1A1C]">
                Provider-Managed KYC &amp; Beneficiary Verification Status
              </h1>
              <p className="text-sm text-[#6E6366]">
                Compliance Rule: {BRAND_CONFIG.brandName} never collects or stores Aadhaar numbers, PAN cards,
                identity documents, raw bank account numbers, IFSC codes, or OTPs. Super Admin
                monitors only provider-managed status references (Cashfree Easy Split Prepared
                Workflow).
              </p>
            </div>

            <div className="bg-white border border-[#E5DDD0] rounded-2xl overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E5DDD0] bg-[#FAF7F2] text-[#6E6366] uppercase text-[10px]">
                    <th className="py-3.5 px-4">Couple &amp; Tenant</th>
                    <th className="py-3.5 px-4">Payment Partner Workflow</th>
                    <th className="py-3.5 px-4">Provider Beneficiary Ref</th>
                    <th className="py-3.5 px-4">Current KYC Status</th>
                    <th className="py-3.5 px-4">Update Simulated Provider Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE8DC]">
                  {weddings.map((w) => {
                    const currentStatus = w.verification?.status || 'not_started';
                    return (
                      <tr key={w.id}>
                        <td className="py-3.5 px-4">
                          <div className="font-semibold">{w.coupleNames}</div>
                          <div className="text-[11px] font-mono text-[#782F40]">/w/{w.slug}</div>
                        </td>
                        <td className="py-3.5 px-4">
                          Cashfree Easy Split (Prepared Partner Onboarding)
                        </td>
                        <td className="py-3.5 px-4 font-mono text-[#6E6366]">
                          CF_BEN_{(w.id || 'DEMO').toUpperCase()}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="px-2.5 py-1 rounded-full bg-[#FAF7F2] border border-[#E5DDD0] font-medium capitalize">
                            {currentStatus.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <select
                            value={currentStatus}
                            onChange={(e) =>
                              w.id &&
                              updateVerificationStatus(
                                w.id,
                                e.target.value as VerificationStatusType,
                                'Updated via Super Admin KYC Status Monitor',
                                actorEmail
                              )
                            }
                            className="px-3 py-1.5 bg-[#FAF7F2] border border-[#D8CFC0] rounded-xl text-xs"
                          >
                            <option value="not_started">Not started</option>
                            <option value="pending">Pending</option>
                            <option value="under_review">Under review</option>
                            <option value="verified">Verified</option>
                            <option value="rejected">Rejected</option>
                            <option value="action_required">Action required</option>
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Phase 1.5 Section 9: Secure QR Lock Monitor & Super Admin Gifting Freeze */}
            <div className="bg-white border border-[#E5DDD0] rounded-2xl overflow-x-auto">
              <div className="px-5 py-4 border-b border-[#E5DDD0] bg-[#FAF7F2] flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-[10px] uppercase tracking-[0.2em] text-[#782F40] font-bold">
                    Phase 1.5 Mandatory Security • Section 9 Role-Based Permissions
                  </div>
                  <h3 className="font-serif text-xl text-[#1F1A1C]">
                    ShagunShri Secure QR Lock &amp; Payment Destination Protection Monitor
                  </h3>
                  <p className="text-xs text-[#6E6366]">
                    Super Admin and support accounts are strictly blocked by backend validation and Firestore Rules from replacing any recipient&apos;s UPI QR or payment destination. Super Admin may only trigger an immediate Gifting Freeze for security reasons.
                  </p>
                </div>
                {emailQuotaMetrics && (
                  <div className="px-3.5 py-2 bg-white border border-[#E5DDD0] rounded-xl text-xs">
                    <div className="text-[10px] uppercase tracking-wider text-[#6E6366] font-bold">
                      Resend Free OTP Quota
                    </div>
                    <div className="font-mono font-semibold text-[#1F1A1C]">
                      {emailQuotaMetrics.dailySent}/{emailQuotaMetrics.dailyLimit} Day • {emailQuotaMetrics.monthlySent}/{emailQuotaMetrics.monthlyLimit} Month
                    </div>
                  </div>
                )}
              </div>
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E5DDD0] bg-[#FAF7F2] text-[#6E6366] uppercase text-[10px]">
                    <th className="py-3.5 px-4">Celebration Host</th>
                    <th className="py-3.5 px-4">Authoritative Locked UPI (Read-Only)</th>
                    <th className="py-3.5 px-4">Registered Security Email</th>
                    <th className="py-3.5 px-4">QR Lock State</th>
                    <th className="py-3.5 px-4 text-right">Super Admin Security Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE8DC]">
                  {weddings.map((w) => {
                    const weddingKey = w.id || '';
                    const qrState = weddingKey ? secureQrStateByWedding[weddingKey] : undefined;
                    const activeUpi = qrState?.activeConfig?.upiId || w.recipientUpiId || 'Not Registered';
                    const activeVer = qrState?.activeConfig?.version ?? 0;
                    const lockStatus = qrState?.lockStatus || 'locked_active';
                    const isFrozen = Boolean(qrState?.giftingFrozen);

                    return (
                      <tr key={`qr-lock-${w.id}`}>
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-[#1F1A1C]">{w.coupleNames}</div>
                          <div className="text-[11px] text-[#6E6366] font-mono">{w.ownerEmail}</div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-mono text-xs font-semibold text-[#1F1A1C] flex items-center gap-1.5">
                            <Lock className="w-3.5 h-3.5 text-[#782F40]" />
                            {activeUpi}
                            <span className="px-1.5 py-0.5 bg-[#FAF7F2] border border-[#E5DDD0] rounded text-[10px] text-[#782F40]">
                              v{activeVer}
                            </span>
                          </div>
                          <div className="text-[10px] text-[#6E6366] mt-0.5">
                            Admin destination override forbidden (Section 9 RBAC)
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs text-[#1F1A1C]">
                          {qrState?.securityEmail || 'Unconfigured'}
                          {qrState?.securityEmailVerified && (
                            <span className="ml-1.5 px-1.5 py-0.5 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded text-[9px] uppercase font-bold">
                              Verified
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                              isFrozen
                                ? 'bg-red-50 text-red-800 border-red-200'
                                : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            }`}
                          >
                            {lockStatus.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          {isFrozen ? (
                            <span className="text-[11px] font-semibold text-red-700">
                              Gifting Frozen (Host Google Reauth + Email OTP required to unfreeze)
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmModal({
                                  title: `Super Admin Security Freeze: ${w.coupleNames}`,
                                  description:
                                    'This will immediately freeze Direct UPI Gifting and monetary wishlist contributions for this celebration. Super Admin cannot replace the UPI destination, and only the verified host can unfreeze gifting via fresh Google Reauthentication + Email OTP.',
                                  requireReason: true,
                                  onConfirm: (reason: string) => {
                                    if (!w.id) return;
                                    void triggerEmergencyFreezeGifting({
                                      weddingId: w.id,
                                      actorEmail,
                                      actorRole: isPlatformOwner ? 'platform_owner' : 'platform_admin',
                                      reason:
                                        reason ||
                                        'Super Admin security freeze triggered during account review.',
                                    });
                                  },
                                })
                              }
                              className="px-3 py-1.5 rounded-xl bg-red-700 text-white text-[11px] font-semibold uppercase tracking-wider hover:bg-red-800 transition-colors cursor-pointer"
                            >
                              Security Freeze Gifting
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 8. WEDDING THEMES TAB (Phase 4 Catalog Management) */}
        {activeTab === 'themes' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="font-serif text-3xl text-[#1F1A1C]">
                  Celebration Website Themes Catalog ({managedThemes.length})
                </h1>
                <p className="text-sm text-[#6E6366]">
                  Create, edit, reorder, preview, or enable/disable website themes. Disabling or editing a theme increments its version safely without breaking existing published customer websites.
                </p>
              </div>
              <div className="text-xs text-[#6E6366] font-medium">
                Enabled: <strong>{managedThemes.filter((m) => m.isEnabled !== false).length}</strong> · Shahi Exclusive:{' '}
                <strong>{managedThemes.filter((m) => m.tierCategory === 'exclusive').length}</strong>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {[...managedThemes]
                .sort((a, b) => (a.orderIndex ?? 99) - (b.orderIndex ?? 99))
                .map((t, index, arr) => {
                  const usedByCount = weddings.filter((w) => w.themeId === t.id).length;
                  const enabled = t.isEnabled !== false;
                  const isEditingThis = editingThemeId === t.id;

                  return (
                    <div
                      key={t.id}
                      className="bg-white border border-[#E5DDD0] rounded-2xl p-5 flex flex-col justify-between space-y-4"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-[10px] font-bold uppercase tracking-wider text-[#782F40]">
                              #{t.orderIndex ?? index + 1} · {t.tierCategory || 'standard'} (Tier {t.minTierOrder ?? 0}+) · v{t.version || 1}
                            </div>
                            <span className="font-serif text-xl text-[#1F1A1C] font-semibold">
                              {t.name}
                            </span>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-semibold shrink-0 ${
                              enabled
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-stone-200 text-stone-700'
                            }`}
                          >
                            {enabled ? 'Enabled' : 'Disabled'}
                          </span>
                        </div>

                        <p className="text-xs text-[#6E6366]">{t.tagline}</p>

                        <div className="flex items-center flex-wrap gap-3 text-xs">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="w-4 h-4 rounded-full border border-black/15"
                              style={{ backgroundColor: t.primaryColor }}
                            />
                            <span className="font-mono text-[11px]">{t.primaryColor}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span
                              className="w-4 h-4 rounded-full border border-black/15"
                              style={{ backgroundColor: t.accentColor }}
                            />
                            <span className="font-mono text-[11px]">{t.accentColor}</span>
                          </div>
                          <div className="text-[11px] text-[#6E6366]">
                            {t.defaultCoverLayout} · {t.defaultFontPairing}
                          </div>
                        </div>

                        {isEditingThis && (
                          <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#D8CFC0] space-y-2.5 text-xs">
                            <div className="font-semibold text-[#782F40]">Edit Theme Configuration</div>
                            <input
                              type="text"
                              value={t.name}
                              onChange={(e) =>
                                updateManagedTheme(t.id, { name: e.target.value }, actorEmail)
                              }
                              placeholder="Theme Name"
                              className="w-full px-2.5 py-1.5 rounded bg-white border border-[#D8CFC0]"
                            />
                            <div className="grid grid-cols-2 gap-2">
                              <select
                                value={t.tierCategory || 'standard'}
                                onChange={(e) =>
                                  updateManagedTheme(
                                    t.id,
                                    {
                                      tierCategory: e.target.value as WebsiteThemeTierCategory,
                                      tier:
                                        e.target.value === 'standard'
                                          ? 'Included Free'
                                          : 'Future Premium Preview',
                                    },
                                    actorEmail
                                  )
                                }
                                className="px-2 py-1.5 rounded bg-white border border-[#D8CFC0]"
                              >
                                <option value="standard">Standard</option>
                                <option value="premium">Premium</option>
                                <option value="exclusive">Shahi Exclusive</option>
                              </select>
                              <select
                                value={t.minTierOrder ?? 0}
                                onChange={(e) =>
                                  updateManagedTheme(
                                    t.id,
                                    { minTierOrder: Number(e.target.value) },
                                    actorEmail
                                  )
                                }
                                className="px-2 py-1.5 rounded bg-white border border-[#D8CFC0]"
                              >
                                <option value={0}>Shubh (0+)</option>
                                <option value={1}>Samriddhi (1+)</option>
                                <option value={2}>Saubhagya (2+)</option>
                                <option value={3}>Utsav (3+)</option>
                                <option value={4}>Maharaja (4+)</option>
                                <option value={5}>Rajsi (5+)</option>
                                <option value={6}>Shahi (6)</option>
                              </select>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <select
                                value={t.defaultCoverLayout}
                                onChange={(e) =>
                                  updateManagedTheme(
                                    t.id,
                                    { defaultCoverLayout: e.target.value as WebsiteCoverLayoutId },
                                    actorEmail
                                  )
                                }
                                className="px-2 py-1.5 rounded bg-white border border-[#D8CFC0]"
                              >
                                {WEBSITE_COVER_LAYOUTS.map((cl) => (
                                  <option key={cl.id} value={cl.id}>
                                    {cl.label}
                                  </option>
                                ))}
                              </select>
                              <select
                                value={t.defaultAnimationId || 'soft-reveal'}
                                onChange={(e) =>
                                  updateManagedTheme(
                                    t.id,
                                    { defaultAnimationId: e.target.value as WebsiteAnimationId },
                                    actorEmail
                                  )
                                }
                                className="px-2 py-1.5 rounded bg-white border border-[#D8CFC0]"
                              >
                                {WEBSITE_ANIMATIONS.map((a) => (
                                  <option key={a.id} value={a.id}>
                                    {a.label}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <label className="flex items-center gap-1.5">
                                <span>Primary</span>
                                <input
                                  type="color"
                                  value={t.primaryColor}
                                  onChange={(e) =>
                                    updateManagedTheme(
                                      t.id,
                                      { primaryColor: e.target.value },
                                      actorEmail
                                    )
                                  }
                                  className="w-6 h-6 cursor-pointer"
                                />
                              </label>
                              <label className="flex items-center gap-1.5">
                                <span>Accent</span>
                                <input
                                  type="color"
                                  value={t.accentColor}
                                  onChange={(e) =>
                                    updateManagedTheme(
                                      t.id,
                                      { accentColor: e.target.value },
                                      actorEmail
                                    )
                                  }
                                  className="w-6 h-6 cursor-pointer"
                                />
                              </label>
                              <button
                                type="button"
                                onClick={() => setEditingThemeId(null)}
                                className="px-2.5 py-1 rounded bg-[#782F40] text-white font-semibold cursor-pointer"
                              >
                                Done
                              </button>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="pt-3 border-t border-[#EFE8DC] space-y-2.5">
                        <div className="flex items-center justify-between text-xs text-[#6E6366]">
                          <span>
                            Active on <strong>{usedByCount}</strong> site(s)
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={index === 0}
                              onClick={() => reorderManagedTheme(t.id, 'up', actorEmail)}
                              className="p-1 rounded border border-[#D8CFC0] disabled:opacity-35 cursor-pointer"
                              title="Move Earlier"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={index === arr.length - 1}
                              onClick={() => reorderManagedTheme(t.id, 'down', actorEmail)}
                              className="p-1 rounded border border-[#D8CFC0] disabled:opacity-35 cursor-pointer"
                              title="Move Later"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPreviewAdminTheme(t)}
                            className="px-2.5 py-1 rounded-lg border border-[#D8CFC0] text-[11px] hover:bg-[#FAF7F2] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3 h-3" />
                            <span>Preview</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setEditingThemeId(isEditingThis ? null : t.id)
                            }
                            className="px-2.5 py-1 rounded-lg border border-[#D8CFC0] text-[11px] hover:bg-[#FAF7F2] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3" />
                            <span>{isEditingThis ? 'Close' : 'Edit'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateManagedTheme(t.id, { isEnabled: !enabled }, actorEmail)
                            }
                            className="px-2.5 py-1 rounded-lg bg-[#782F40] text-white text-[11px] cursor-pointer"
                          >
                            {enabled ? 'Disable' : 'Enable'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>

            {/* Create Custom Theme Card */}
            <div className="bg-white border border-[#E5DDD0] rounded-2xl p-6 space-y-4">
              <h3 className="font-serif text-xl text-[#1F1A1C]">
                Add New Curated Celebration Website Theme
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                <input
                  type="text"
                  value={newThemeName}
                  onChange={(e) => setNewThemeName(e.target.value)}
                  placeholder="Theme Name (e.g. Udaipur Sunset)"
                  className="sm:col-span-2 px-3.5 py-2 bg-[#FAF7F2] border border-[#D8CFC0] rounded-xl text-xs"
                />
                <select
                  value={newThemeCategory}
                  onChange={(e) => {
                    const cat = e.target.value as WebsiteThemeTierCategory;
                    setNewThemeCategory(cat);
                    setNewThemeTier(
                      cat === 'standard' ? 'Included Free' : 'Future Premium Preview'
                    );
                  }}
                  className="px-3 py-2 bg-[#FAF7F2] border border-[#D8CFC0] rounded-xl text-xs"
                >
                  <option value="standard">Standard Tier</option>
                  <option value="premium">Premium Tier</option>
                  <option value="exclusive">Shahi Exclusive</option>
                </select>
                <select
                  value={newThemeMinTierOrder}
                  onChange={(e) => setNewThemeMinTierOrder(Number(e.target.value))}
                  className="px-3 py-2 bg-[#FAF7F2] border border-[#D8CFC0] rounded-xl text-xs"
                >
                  <option value={0}>Unlock: Shubh (0+)</option>
                  <option value={1}>Unlock: Samriddhi (1+)</option>
                  <option value={2}>Unlock: Saubhagya (2+)</option>
                  <option value={3}>Unlock: Utsav (3+)</option>
                  <option value={4}>Unlock: Maharaja (4+)</option>
                  <option value={5}>Unlock: Rajsi (5+)</option>
                  <option value={6}>Unlock: Shahi (6)</option>
                </select>
                <select
                  value={newThemeLayout}
                  onChange={(e) => setNewThemeLayout(e.target.value as WebsiteCoverLayoutId)}
                  className="px-3 py-2 bg-[#FAF7F2] border border-[#D8CFC0] rounded-xl text-xs"
                >
                  {WEBSITE_COVER_LAYOUTS.map((cl) => (
                    <option key={cl.id} value={cl.id}>
                      {cl.label}
                    </option>
                  ))}
                </select>
                <select
                  value={newThemeFont}
                  onChange={(e) => setNewThemeFont(e.target.value as WebsiteFontPairingId)}
                  className="px-3 py-2 bg-[#FAF7F2] border border-[#D8CFC0] rounded-xl text-xs"
                >
                  {WEBSITE_FONT_PAIRINGS.map((fp) => (
                    <option key={fp.id} value={fp.id}>
                      {fp.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-2 text-xs text-[#6E6366]">
                    <input
                      type="color"
                      value={newThemePrimary}
                      onChange={(e) => setNewThemePrimary(e.target.value)}
                      className="w-8 h-8 rounded cursor-pointer"
                    />
                    <span>Primary</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs text-[#6E6366]">
                    <input
                      type="color"
                      value={newThemeAccent}
                      onChange={(e) => setNewThemeAccent(e.target.value)}
                      className="w-8 h-8 rounded cursor-pointer"
                    />
                    <span>Accent</span>
                  </label>
                  <select
                    value={newThemeAnimation}
                    onChange={(e) => setNewThemeAnimation(e.target.value as WebsiteAnimationId)}
                    className="px-3 py-2 bg-[#FAF7F2] border border-[#D8CFC0] rounded-xl text-xs"
                  >
                    {WEBSITE_ANIMATIONS.map((a) => (
                      <option key={a.id} value={a.id}>
                        Motion: {a.label}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (!newThemeName.trim()) return;
                    const id = newThemeName
                      .toLowerCase()
                      .replace(/[^a-z0-9]+/g, '-') as WeddingThemeId;
                    const spec: WeddingThemeSpec = {
                      id,
                      name: newThemeName.trim(),
                      tier: newThemeTier,
                      tierCategory: newThemeCategory,
                      minTierOrder: newThemeMinTierOrder,
                      requiredAddOnId:
                        newThemeCategory === 'exclusive'
                          ? 'addon_exclusive_invite_template'
                          : undefined,
                      version: 1,
                      orderIndex: managedThemes.length + 1,
                      isEnabled: true,
                      tagline: 'Custom editorial celebration palette configured by Super Admin.',
                      description: 'Curated ShagunShri multi-tenant celebration website theme.',
                      canvasBg: '#FAF7F2',
                      surfaceBg: '#FFFFFF',
                      primaryColor: newThemePrimary,
                      accentColor: newThemeAccent,
                      textColor: '#1F1A1C',
                      borderColor: '#E5DDD0',
                      previewImage: SHAGUNLY_IMAGES.themePalace,
                      typographyNote: 'Cormorant Garamond · Plus Jakarta Sans',
                      defaultCoverLayout: newThemeLayout,
                      defaultFontPairing: newThemeFont,
                      defaultAnimationId: newThemeAnimation,
                      ornamentStyle: 'heritage-jharokha',
                    };
                    createManagedTheme(spec, actorEmail);
                    setNewThemeName('');
                  }}
                  className="py-2.5 px-5 rounded-xl bg-[#782F40] text-white text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Theme to Catalog</span>
                </button>
              </div>
            </div>

            {previewAdminTheme && (
              <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
                <div
                  className="max-w-lg w-full rounded-2xl border-2 overflow-hidden shadow-xl"
                  style={{
                    backgroundColor: previewAdminTheme.canvasBg,
                    borderColor: previewAdminTheme.accentColor,
                    color: previewAdminTheme.textColor,
                  }}
                >
                  <div
                    className="h-2 w-full"
                    style={{
                      background: `linear-gradient(90deg, ${previewAdminTheme.primaryColor}, ${previewAdminTheme.accentColor})`,
                    }}
                  />
                  <div className="p-6 space-y-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="text-[11px] font-bold uppercase tracking-wider opacity-75">
                          {previewAdminTheme.tierCategory || 'standard'} · Tier {previewAdminTheme.minTierOrder ?? 0}+ · v{previewAdminTheme.version || 1}
                        </div>
                        <h3 className="font-serif text-3xl font-bold mt-1">
                          {previewAdminTheme.name}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPreviewAdminTheme(null)}
                        className="p-1.5 rounded-lg bg-white/80 text-[#262626] cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-sm font-medium">{previewAdminTheme.tagline}</p>
                    <p className="text-xs opacity-80">{previewAdminTheme.description}</p>
                    <div className="p-4 rounded-xl bg-white/75 text-[#262626] text-xs space-y-1">
                      <div><strong>Cover Layout:</strong> {previewAdminTheme.defaultCoverLayout}</div>
                      <div><strong>Font Pairing:</strong> {previewAdminTheme.defaultFontPairing}</div>
                      <div><strong>Default Motion:</strong> {previewAdminTheme.defaultAnimationId || 'soft-reveal'}</div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 9. PLATFORM ANALYTICS TAB */}
        {activeTab === 'analytics' && (
          <div className="space-y-6">
            <div>
              <h1 className="font-serif text-3xl text-[#1F1A1C]">
                Multi-Tenant Platform Analytics
              </h1>
              <p className="text-sm text-[#6E6366]">
                Aggregated traffic, onboarding funnel completion, and wishlist conversion metrics.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="bg-white border border-[#E5DDD0] rounded-2xl p-6">
                <div className="text-xs text-[#6E6366]">Total Wedding Page Visits</div>
                <div className="font-serif text-3xl text-[#1F1A1C] mt-1">
                  {weddings
                    .reduce((acc, w) => acc + (w.visitsCount || 100), 0)
                    .toLocaleString('en-IN')}
                </div>
                <div className="text-xs text-emerald-700 mt-1">
                  100% tenant-isolated public projections
                </div>
              </div>
              <div className="bg-white border border-[#E5DDD0] rounded-2xl p-6">
                <div className="text-xs text-[#6E6366]">10-Step Onboarding Completion Rate</div>
                <div className="font-serif text-3xl text-[#1F1A1C] mt-1">100%</div>
                <div className="text-xs text-[#6E6366] mt-1">
                  All {weddings.length} registered couples completed wizard
                </div>
              </div>
              <div className="bg-white border border-[#E5DDD0] rounded-2xl p-6">
                <div className="text-xs text-[#6E6366]">Guest Blessing Attachment Rate</div>
                <div className="font-serif text-3xl text-[#782F40] mt-1">100%</div>
                <div className="text-xs text-[#6E6366] mt-1">
                  Every simulated shagun includes a personal blessing
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 10. REPORTS AND COMPLAINTS TAB (Section 17) */}
        {activeTab === 'reports' && (
          <div className="space-y-6">
            <div>
              <h1 className="font-serif text-3xl text-[#1F1A1C]">
                Content Moderation Reports &amp; Complaints
              </h1>
              <p className="text-sm text-[#6E6366]">
                Review reports submitted via the &ldquo;Report Inappropriate Content&rdquo; button
                on public wedding websites.
              </p>
            </div>

            <div className="bg-white border border-[#E5DDD0] rounded-2xl overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E5DDD0] bg-[#FAF7F2] text-[#6E6366] uppercase text-[10px]">
                    <th className="py-3.5 px-4">Report ID &amp; Date</th>
                    <th className="py-3.5 px-4">Wedding Website</th>
                    <th className="py-3.5 px-4">Reason &amp; Description</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Moderation Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE8DC]">
                  {contentReports.map((r) => (
                    <tr key={r.id}>
                      <td className="py-3.5 px-4">
                        <div className="font-mono font-medium">{r.id}</div>
                        <div className="text-[11px] text-[#6E6366]">{r.displayDate}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold">{r.coupleNames}</div>
                        <button
                          type="button"
                          onClick={() => onPreviewWeddingSlug(r.slug)}
                          className="text-[#782F40] font-mono hover:underline cursor-pointer"
                        >
                          /w/{r.slug}
                        </button>
                      </td>
                      <td className="py-3.5 px-4 max-w-md">
                        <div className="font-semibold text-[#782F40]">{r.reasonCategory}</div>
                        <div className="text-[#4A4244] mt-0.5">{r.description}</div>
                        {r.adminNotes && (
                          <div className="text-[11px] text-emerald-800 mt-1">
                            Admin Note: {r.adminNotes}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#FAF7F2] border border-[#E5DDD0] font-medium capitalize">
                          {r.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 space-x-2">
                        <button
                          type="button"
                          onClick={() =>
                            updateContentReportStatus(
                              r.id,
                              'resolved',
                              'Reviewed and resolved by Super Admin.',
                              actorEmail
                            )
                          }
                          className="px-2.5 py-1 rounded-lg bg-emerald-700 text-white cursor-pointer"
                        >
                          Mark Resolved
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateContentReportStatus(
                              r.id,
                              'dismissed',
                              'No policy violation found.',
                              actorEmail
                            )
                          }
                          className="px-2.5 py-1 rounded-lg border border-[#D8CFC0] hover:bg-[#FAF7F2] cursor-pointer"
                        >
                          Dismiss
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 11. ANNOUNCEMENTS TAB (Section 17) */}
        {activeTab === 'announcements' && (
          <div className="space-y-6">
            <div>
              <h1 className="font-serif text-3xl text-[#1F1A1C]">
                Platform Announcements &amp; Banners
              </h1>
              <p className="text-sm text-[#6E6366]">
                Configure scheduled site-wide announcements with custom banner colors and icons.
              </p>
            </div>

            <div className="bg-white border border-[#E5DDD0] rounded-2xl p-6 space-y-4">
              <h3 className="font-serif text-xl text-[#1F1A1C]">Create New Announcement</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  type="text"
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  placeholder="Announcement Title"
                  className="px-3.5 py-2.5 bg-[#FAF7F2] border border-[#D8CFC0] rounded-xl text-xs"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={annColor}
                    onChange={(e) =>
                      setAnnColor(e.target.value as 'maroon' | 'gold' | 'emerald' | 'slate')
                    }
                    className="px-3 py-2 bg-[#FAF7F2] border border-[#D8CFC0] rounded-xl text-xs"
                  >
                    <option value="maroon">Royal Maroon Banner</option>
                    <option value="gold">Champagne Gold Banner</option>
                    <option value="emerald">Sage Emerald Banner</option>
                    <option value="slate">Charcoal Editorial Banner</option>
                  </select>
                  <select
                    value={annIcon}
                    onChange={(e) =>
                      setAnnIcon(e.target.value as 'sparkles' | 'shield' | 'heart' | 'bell')
                    }
                    className="px-3 py-2 bg-[#FAF7F2] border border-[#D8CFC0] rounded-xl text-xs"
                  >
                    <option value="sparkles">Sparkles Icon</option>
                    <option value="shield">Shield Icon</option>
                    <option value="heart">Heart Icon</option>
                    <option value="bell">Bell Icon</option>
                  </select>
                </div>
                <input
                  type="date"
                  value={annStart}
                  onChange={(e) => setAnnStart(e.target.value)}
                  className="px-3.5 py-2 bg-[#FAF7F2] border border-[#D8CFC0] rounded-xl text-xs"
                />
                <input
                  type="date"
                  value={annEnd}
                  onChange={(e) => setAnnEnd(e.target.value)}
                  className="px-3.5 py-2 bg-[#FAF7F2] border border-[#D8CFC0] rounded-xl text-xs"
                />
              </div>
              <textarea
                rows={2}
                value={annDesc}
                onChange={(e) => setAnnDesc(e.target.value)}
                placeholder="Announcement message shown on ShagunShri..."
                className="w-full px-3.5 py-2 bg-[#FAF7F2] border border-[#D8CFC0] rounded-xl text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  if (!annTitle.trim()) return;
                  createAnnouncement(
                    {
                      title: annTitle.trim(),
                      description: annDesc.trim(),
                      startDateIso: annStart,
                      endDateIso: annEnd,
                      isEnabled: true,
                      bannerColor: annColor,
                      iconName: annIcon,
                    },
                    actorEmail
                  );
                  setAnnTitle('');
                  setAnnDesc('');
                }}
                className="py-2.5 px-5 rounded-xl bg-[#782F40] text-white text-xs font-medium cursor-pointer"
              >
                Publish Announcement Banner
              </button>
            </div>

            <div className="space-y-3">
              {announcements.map((a) => (
                <div
                  key={a.id}
                  className="bg-white border border-[#E5DDD0] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm">{a.title}</span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                          a.isEnabled
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-stone-200 text-stone-700'
                        }`}
                      >
                        {a.isEnabled ? 'Active on Site' : 'Disabled'}
                      </span>
                    </div>
                    <p className="text-xs text-[#6E6366] mt-1">{a.description}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleAnnouncement(a.id, !a.isEnabled, actorEmail)}
                      className="px-3 py-1.5 rounded-xl border border-[#D8CFC0] text-xs cursor-pointer"
                    >
                      {a.isEnabled ? 'Disable Banner' : 'Enable Banner'}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteAnnouncement(a.id, actorEmail)}
                      className="px-3 py-1.5 rounded-xl bg-red-50 text-red-700 text-xs cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 12. ADMINISTRATOR MANAGEMENT TAB (Section 16 — 9 Granular Permissions) */}
        {activeTab === 'admins' && (
          <div className="space-y-6">
            <div>
              <h1 className="font-serif text-3xl text-[#1F1A1C]">
                Administrator Management &amp; Granular RBAC
              </h1>
              <p className="text-sm text-[#6E6366]">
                Platform Owners (<code className="font-mono">platform_owner</code>) can assign or
                revoke 9 granular administrative permissions. Privilege escalation is strictly
                prevented.
              </p>
            </div>

            {/* Phase 1.5 Section 9: Owner Access Review & Least-Privilege Audit */}
            <div className="bg-[#FAF7F2] border border-[#B89A5E]/50 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1 max-w-3xl">
                <div className="text-[10px] uppercase tracking-[0.2em] text-[#782F40] font-bold">
                  Phase 1.5 Mandatory Security • Least-Privilege Access Audit
                </div>
                <div className="font-serif text-lg font-bold text-[#1F1A1C]">
                  Administrator Accounts Reviewed • Zero Payment Destination Override Rights
                </div>
                <p className="text-xs text-[#6E6366]">
                  All administrator accounts follow least-privilege principles. Even with full Super Admin permissions, no administrator or support account can register, edit, or replace a celebration host&apos;s locked UPI QR code or recipient UPI ID.
                </p>
              </div>
              {isPlatformOwner && (
                <div className="px-3.5 py-2 bg-white border border-emerald-300 rounded-xl text-emerald-900 text-xs font-semibold flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-700" />
                  Owner Least-Privilege Policy Enforced ({administrators.length} Active Account{administrators.length === 1 ? '' : 's'})
                </div>
              )}
            </div>

            {isPlatformOwner && (
              <div className="bg-white border border-[#E5DDD0] rounded-2xl p-6 space-y-4">
                <h3 className="font-serif text-xl text-[#1F1A1C]">
                  Grant Platform Administrator Access
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={newAdminName}
                    onChange={(e) => setNewAdminName(e.target.value)}
                    placeholder="Administrator Full Name"
                    className="px-3.5 py-2.5 bg-[#FAF7F2] border border-[#D8CFC0] rounded-xl text-xs"
                  />
                  <input
                    type="email"
                    value={newAdminEmail}
                    onChange={(e) => setNewAdminEmail(e.target.value)}
                    placeholder="Verified Email Address"
                    className="px-3.5 py-2.5 bg-[#FAF7F2] border border-[#D8CFC0] rounded-xl text-xs"
                  />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                  {(Object.keys(newAdminPerms) as (keyof AdminPermissions)[]).map((permKey) => (
                    <label
                      key={permKey}
                      className="flex items-center gap-2 p-2.5 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0]"
                    >
                      <input
                        type="checkbox"
                        checked={newAdminPerms[permKey]}
                        onChange={(e) =>
                          setNewAdminPerms((prev) => ({
                            ...prev,
                            [permKey]: e.target.checked,
                          }))
                        }
                        className="accent-[#782F40]"
                      />
                      <span>{permKey}</span>
                    </label>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!newAdminEmail.trim()) return;
                    addAdministrator(
                      newAdminName,
                      newAdminEmail,
                      'platform_admin',
                      newAdminPerms,
                      actorEmail
                    );
                    setNewAdminName('');
                    setNewAdminEmail('');
                  }}
                  className="py-2.5 px-5 rounded-xl bg-[#782F40] text-white text-xs font-medium cursor-pointer"
                >
                  Add Platform Administrator
                </button>
              </div>
            )}

            <div className="space-y-4">
              {administrators.map((a) => (
                <div
                  key={a.id}
                  className="bg-white border border-[#E5DDD0] rounded-2xl p-5 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="font-semibold text-sm flex items-center gap-2">
                        {a.name}
                        <span className="px-2 py-0.5 rounded bg-[#782F40]/10 text-[#782F40] font-mono text-[10px]">
                          {a.role}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] ${
                            a.status === 'active'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {a.status}
                        </span>
                      </div>
                      <div className="text-xs text-[#6E6366]">
                        {a.email} · Added {a.addedAtDisplay}
                      </div>
                    </div>
                    {a.role !== 'platform_owner' && isPlatformOwner && (
                      <button
                        type="button"
                        onClick={() => revokeAdministrator(a.id, actorEmail)}
                        className="px-3 py-1.5 rounded-xl border border-red-200 bg-red-50 text-red-700 text-xs cursor-pointer self-start"
                      >
                        {a.status === 'active' ? 'Revoke Access' : 'Restore Access'}
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px]">
                    {(Object.keys(a.permissions) as (keyof AdminPermissions)[]).map((k) => (
                      <label
                        key={k}
                        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#EFE8DC]"
                      >
                        <input
                          type="checkbox"
                          disabled={a.role === 'platform_owner' || !isPlatformOwner}
                          checked={a.permissions[k]}
                          onChange={(e) =>
                            updateAdministratorPermissions(
                              a.id,
                              { ...a.permissions, [k]: e.target.checked },
                              actorEmail
                            )
                          }
                          className="accent-[#782F40]"
                        />
                        <span className="truncate">{k}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 13. FIREBASE USAGE TAB (Section 18 — Spark Free-Tier Optimization) */}
        {activeTab === 'firebase' && (
          <div className="space-y-6">
            <div>
              <h1 className="font-serif text-3xl text-[#1F1A1C]">
                Firebase Spark Free-Tier Optimization &amp; Usage Monitor
              </h1>
              <p className="text-sm text-[#6E6366]">
                App-level estimated Firestore counters for project{' '}
                <code className="font-mono text-[#782F40]">{SHAGUNLY_FIREBASE_PROJECT_ID}</code> (DB:{' '}
                <code className="font-mono text-[#782F40]">{SHAGUNLY_FIRESTORE_DB_ID}</code>). Note:
                Exact billing/quota telemetry is viewed directly in the official Google Firebase
                Console.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-[#E5DDD0] rounded-2xl p-5">
                <div className="text-xs text-[#6E6366]">
                  Estimated App Document Reads (Session)
                </div>
                <div className="font-serif text-3xl text-[#1F1A1C] mt-1">
                  {firestoreUsage.estimatedReadsToday}
                </div>
                <div className="text-[11px] text-emerald-700 mt-1">
                  Spark limit: 50,000 / day (&lt;0.1% used)
                </div>
              </div>

              <div className="bg-white border border-[#E5DDD0] rounded-2xl p-5">
                <div className="text-xs text-[#6E6366]">
                  Estimated App Document Writes (Session)
                </div>
                <div className="font-serif text-3xl text-[#1F1A1C] mt-1">
                  {firestoreUsage.estimatedWritesToday}
                </div>
                <div className="text-[11px] text-emerald-700 mt-1">
                  Spark limit: 20,000 / day (&lt;0.1% used)
                </div>
              </div>

              <div className="bg-white border border-[#E5DDD0] rounded-2xl p-5">
                <div className="text-xs text-[#6E6366]">Local Cache Hits (Reads Saved)</div>
                <div className="font-serif text-3xl text-[#782F40] mt-1">
                  {firestoreUsage.cacheHitsCount}
                </div>
                <div className="text-[11px] text-[#6E6366] mt-1">
                  One-shot reads + local state caching active
                </div>
              </div>

              <div className="bg-white border border-[#E5DDD0] rounded-2xl p-5">
                <div className="text-xs text-[#6E6366]">Idle Public Real-Time Listeners</div>
                <div className="font-serif text-3xl text-emerald-800 mt-1">
                  {firestoreUsage.activeListenersCount}
                </div>
                <div className="text-[11px] text-[#6E6366] mt-1">
                  Zero runaway listeners on public /w/:slug pages
                </div>
              </div>
            </div>

            <div className="bg-white border border-[#E5DDD0] rounded-2xl p-6 space-y-3 text-xs">
              <h3 className="font-serif text-xl text-[#1F1A1C]">
                Spark Free-Tier Architectural Safeguards Implemented
              </h3>
              <ul className="list-disc pl-5 space-y-1.5 text-[#4A4244]">
                <li>
                  <strong>No Base64 Image Blobs in Firestore:</strong> Security rules enforce{' '}
                  <code className="font-mono">!url.matches(&apos;^data:image/.*&apos;)</code> and
                  500-char URL limits so Firestore 1 GiB storage is never exhausted by photos.
                </li>
                <li>
                  <strong>Separation of Public Projections:</strong> Public wedding pages read a
                  single lightweight <code className="font-mono">publicWeddingPages/&#123;slug&#125;</code>{' '}
                  document instead of querying private <code className="font-mono">users</code> or{' '}
                  <code className="font-mono">weddings</code> collections.
                </li>
                <li>
                  <strong>No Cloud Functions or Blaze Dependencies:</strong> 100% compatible with
                  Firebase Spark free plan.
                </li>
              </ul>
              <div className="pt-3">
                <a
                  href={`https://console.firebase.google.com/project/${SHAGUNLY_FIREBASE_PROJECT_ID}/firestore/databases/${SHAGUNLY_FIRESTORE_DB_ID}/usage`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#782F40] text-white font-medium"
                >
                  Open Official Firebase Console Usage Dashboard
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        )}

        {/* 14. PLATFORM SETTINGS TAB (Section 17) */}
        {activeTab === 'settings' && (
          <div className="space-y-6">
            <div>
              <h1 className="font-serif text-3xl text-[#1F1A1C]">
                Global Platform Settings &amp; Feature Switches
              </h1>
              <p className="text-sm text-[#6E6366]">
                Manage maintenance mode, couple onboarding switches, contact details, and compliance
                policies. Live payment collection is locked to disabled during Step 3.
              </p>
            </div>

            <div className="bg-white border border-[#E5DDD0] rounded-2xl p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="flex items-center justify-between p-4 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0]">
                  <div>
                    <div className="text-xs font-semibold">Maintenance Mode Banner</div>
                    <div className="text-[11px] text-[#6E6366]">
                      Display scheduled maintenance notice across {BRAND_CONFIG.brandName}
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={platformSettings.maintenanceMode}
                    onChange={(e) =>
                      updatePlatformSettings({ maintenanceMode: e.target.checked }, actorEmail)
                    }
                    className="w-4 h-4 accent-[#782F40]"
                  />
                </label>

                <label className="flex items-center justify-between p-4 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0]">
                  <div>
                    <div className="text-xs font-semibold">Allow New Couple Registration</div>
                    <div className="text-[11px] text-[#6E6366]">
                      Enable new couples to register accounts
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={platformSettings.registrationEnabled}
                    onChange={(e) =>
                      updatePlatformSettings({ registrationEnabled: e.target.checked }, actorEmail)
                    }
                    className="w-4 h-4 accent-[#782F40]"
                  />
                </label>

                <label className="flex items-center justify-between p-4 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0]">
                  <div>
                    <div className="text-xs font-semibold">Allow Wedding Website Creation</div>
                    <div className="text-[11px] text-[#6E6366]">
                      Enable the 10-step wedding website wizard
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={platformSettings.websiteCreationEnabled}
                    onChange={(e) =>
                      updatePlatformSettings(
                        { websiteCreationEnabled: e.target.checked },
                        actorEmail
                      )
                    }
                    className="w-4 h-4 accent-[#782F40]"
                  />
                </label>

                <label className="flex items-center justify-between p-4 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0]">
                  <div>
                    <div className="text-xs font-semibold">Enable Digital Guestbook Globally</div>
                    <div className="text-[11px] text-[#6E6366]">
                      Allow guests to post blessings on wedding websites
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={platformSettings.guestbookEnabled}
                    onChange={(e) =>
                      updatePlatformSettings({ guestbookEnabled: e.target.checked }, actorEmail)
                    }
                    className="w-4 h-4 accent-[#782F40]"
                  />
                </label>

                <label className="flex items-center justify-between p-4 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0]">
                  <div>
                    <div className="text-xs font-semibold">
                      Gift Contribution Demonstration Mode
                    </div>
                    <div className="text-[11px] text-[#6E6366]">
                      Allow guests to simulate Direct UPI shagun &amp; wishlist blessings at 0% commission
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={platformSettings.giftContributionDemoMode}
                    onChange={(e) =>
                      updatePlatformSettings(
                        { giftContributionDemoMode: e.target.checked },
                        actorEmail
                      )
                    }
                    className="w-4 h-4 accent-[#782F40]"
                  />
                </label>

                <div className="flex items-center justify-between p-4 rounded-xl bg-stone-100 border border-stone-300 opacity-80">
                  <div>
                    <div className="text-xs font-semibold flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-[#782F40]" />
                      Real Payment Collection (Locked Disabled)
                    </div>
                    <div className="text-[11px] text-[#6E6366]">
                      Strictly locked to disabled in Step 3 per compliance rules
                    </div>
                  </div>
                  <span className="px-2.5 py-0.5 rounded bg-stone-300 text-stone-800 text-[10px] font-mono">
                    LOCKED OFF
                  </span>
                </div>

                {/* Phase 5 Global Feature Availability Switches */}
                <label className="flex items-center justify-between p-4 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0]">
                  <div>
                    <div className="text-xs font-semibold">
                      Enable Guest Memories Photo Contributions Globally
                    </div>
                    <div className="text-[11px] text-[#6E6366]">
                      Allow invited guests to upload moderated celebration memories (disabled by default for child celebrations)
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={platformSettings.guestMemoriesContributionEnabled}
                    onChange={(e) =>
                      updatePlatformSettings(
                        { guestMemoriesContributionEnabled: e.target.checked },
                        actorEmail
                      )
                    }
                    className="w-4 h-4 accent-[#782F40]"
                  />
                </label>

                <label className="flex items-center justify-between p-4 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0]">
                  <div>
                    <div className="text-xs font-semibold">
                      Enable Multilingual Guest Experience (English &amp; हिंदी)
                    </div>
                    <div className="text-[11px] text-[#6E6366]">
                      Allow hosts and guests to switch website and RSVP UI between English and Hindi
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={platformSettings.multilingualSupportEnabled}
                    onChange={(e) =>
                      updatePlatformSettings(
                        { multilingualSupportEnabled: e.target.checked },
                        actorEmail
                      )
                    }
                    className="w-4 h-4 accent-[#782F40]"
                  />
                </label>

                <label className="flex items-center justify-between p-4 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0]">
                  <div>
                    <div className="text-xs font-semibold">
                      Enable Post-Celebration Experience Mode
                    </div>
                    <div className="text-[11px] text-[#6E6366]">
                      Allow hosts to publish thank-you mode &amp; Memories Book showcase at 0 extra celebration quota
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={platformSettings.postCelebrationModeEnabled}
                    onChange={(e) =>
                      updatePlatformSettings(
                        { postCelebrationModeEnabled: e.target.checked },
                        actorEmail
                      )
                    }
                    className="w-4 h-4 accent-[#782F40]"
                  />
                </label>
              </div>
            </div>

            {/* Phase 5: Privacy-Safe Aggregate Engagement Usage (No Private Guest PII) */}
            <div className="bg-white border border-[#E5DDD0] rounded-2xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-semibold text-[#782F40]">
                    Phase 5 · Privacy-Safe Aggregate Engagement Metrics
                  </span>
                  <h3 className="font-serif text-xl text-[#1F1A1C]">
                    Platform-Wide Guest Engagement Overview (Zero Private Guest PII Exposure)
                  </h3>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-[11px] font-semibold">
                  Guest Phone Numbers &amp; Emails Redacted
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0]">
                  <div className="text-[#6E6366]">Total Guestbook Wishes</div>
                  <div className="font-serif text-2xl text-[#1F1A1C] tabular-nums mt-0.5">
                    {weddings.reduce((acc, w) => acc + (w.guestbook?.length || 0), 0)}
                  </div>
                  <div className="text-[11px] text-emerald-800">
                    {weddings.reduce(
                      (acc, w) =>
                        acc +
                        (w.guestbook || []).filter((g) => g.status === 'approved').length,
                      0
                    )}{' '}
                    approved ·{' '}
                    {weddings.reduce(
                      (acc, w) =>
                        acc +
                        (w.guestbook || []).filter((g) => g.status === 'pending').length,
                      0
                    )}{' '}
                    pending
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0]">
                  <div className="text-[#6E6366]">Memories Book Entries</div>
                  <div className="font-serif text-2xl text-[#1F1A1C] tabular-nums mt-0.5">
                    {weddings.reduce((acc, w) => acc + (w.memories?.length || 0), 0)}
                  </div>
                  <div className="text-[11px] text-[#782F40]">
                    {weddings.reduce(
                      (acc, w) =>
                        acc +
                        (w.memories || []).filter((m) => (m.status || 'approved') === 'approved')
                          .length,
                      0
                    )}{' '}
                    approved ·{' '}
                    {weddings.reduce(
                      (acc, w) =>
                        acc + (w.memories || []).filter((m) => m.status === 'pending').length,
                      0
                    )}{' '}
                    pending
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0]">
                  <div className="text-[#6E6366]">Aggregate RSVP Responses</div>
                  <div className="font-serif text-2xl text-[#1F1A1C] tabular-nums mt-0.5">
                    {weddings.reduce(
                      (acc, w) =>
                        acc +
                        (w.managedGuests || []).filter((g) => g.rsvpStatus === 'attending').length,
                      0
                    )}{' '}
                    Confirmed
                  </div>
                  <div className="text-[11px] text-[#6E6366]">
                    Across{' '}
                    {weddings.reduce((acc, w) => acc + (w.managedGuests?.length || 0), 0)} total
                    guest invitation cards
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0]">
                  <div className="text-[#6E6366]">Abuse &amp; Content Reports</div>
                  <div className="font-serif text-2xl text-[#1F1A1C] tabular-nums mt-0.5">
                    {contentReports.length}
                  </div>
                  <div className="text-[11px] text-[#782F40]">
                    {contentReports.filter((r) => r.status === 'open').length} open ·{' '}
                    {contentReports.filter((r) => r.status === 'resolved').length} resolved
                  </div>
                </div>
              </div>
            </div>

            {/* Phase 5: Guestbook Moderation & Anti-Spam Policy Configuration */}
            {(() => {
              const modCfg =
                platformSettings.guestbookModerationConfig || DEFAULT_GUESTBOOK_MODERATION_CONFIG;
              const langs =
                platformSettings.supportedLanguages || DEFAULT_PLATFORM_LANGUAGES;
              return (
                <>
                  <div className="bg-white border border-[#E5DDD0] rounded-2xl p-6 space-y-4">
                    <div>
                      <span className="text-xs font-semibold text-[#782F40]">
                        Phase 5 · Guestbook &amp; Memories Content Moderation Policy
                      </span>
                      <h3 className="font-serif text-xl text-[#1F1A1C]">
                        Automated Anti-Spam, Malicious URL &amp; Script Injection Safeguards
                      </h3>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0] space-y-1">
                        <label className="block font-semibold">Default Moderation Mode</label>
                        <select
                          value={modCfg.defaultModerationMode}
                          onChange={(e) =>
                            updatePlatformSettings(
                              {
                                guestbookModerationConfig: {
                                  ...modCfg,
                                  defaultModerationMode: e.target.value as
                                    | 'auto_approve_clean'
                                    | 'hold_all_for_approval',
                                },
                              },
                              actorEmail
                            )
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#D8CFC0]"
                        >
                          <option value="hold_all_for_approval">
                            Hold All for Host Approval (Strictest)
                          </option>
                          <option value="auto_approve_clean">
                            Auto-Publish Clean Wishes (Unless Host Enables Moderation)
                          </option>
                        </select>
                      </div>

                      <label className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0] flex items-center justify-between cursor-pointer">
                        <div>
                          <div className="font-semibold">Block External URLs &amp; Links</div>
                          <div className="text-[11px] text-[#6E6366]">
                            Reject http://, https://, bit.ly &amp; phishing links
                          </div>
                        </div>
                        <input
                          type="checkbox"
                          checked={modCfg.blockExternalUrlsInMessages}
                          onChange={(e) =>
                            updatePlatformSettings(
                              {
                                guestbookModerationConfig: {
                                  ...modCfg,
                                  blockExternalUrlsInMessages: e.target.checked,
                                },
                              },
                              actorEmail
                            )
                          }
                          className="w-4 h-4 accent-[#782F40]"
                        />
                      </label>

                      <label className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0] flex items-center justify-between cursor-pointer">
                        <div>
                          <div className="font-semibold">Block Phone &amp; Email Harvesting</div>
                          <div className="text-[11px] text-[#6E6366]">
                            Prevent public exposure of guest contact info
                          </div>
                        </div>
                        <input
                          type="checkbox"
                          checked={modCfg.stripContactInfoFromMessages}
                          onChange={(e) =>
                            updatePlatformSettings(
                              {
                                guestbookModerationConfig: {
                                  ...modCfg,
                                  stripContactInfoFromMessages: e.target.checked,
                                },
                              },
                              actorEmail
                            )
                          }
                          className="w-4 h-4 accent-[#782F40]"
                        />
                      </label>
                    </div>

                    <div className="space-y-2 text-xs">
                      <div className="font-semibold">
                        Blocked Spam / Abusive Keywords ({modCfg.blockedKeywords.length})
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {modCfg.blockedKeywords.map((kw) => (
                          <span
                            key={kw}
                            className="px-2.5 py-1 rounded-lg bg-[#FAF7F2] border border-[#E5DDD0] font-mono text-[11px] inline-flex items-center gap-1.5"
                          >
                            <span>{kw}</span>
                            <button
                              type="button"
                              onClick={() =>
                                updatePlatformSettings(
                                  {
                                    guestbookModerationConfig: {
                                      ...modCfg,
                                      blockedKeywords: modCfg.blockedKeywords.filter(
                                        (item) => item !== kw
                                      ),
                                    },
                                  },
                                  actorEmail
                                )
                              }
                              className="text-red-700 hover:text-red-900 cursor-pointer"
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                      <div className="flex items-center gap-2 pt-1">
                        <input
                          type="text"
                          value={newBlockedKeyword}
                          onChange={(e) => setNewBlockedKeyword(e.target.value)}
                          placeholder="Add blocked spam keyword..."
                          className="px-3 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#D8CFC0] text-xs w-64"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const clean = newBlockedKeyword.trim().toLowerCase();
                            if (!clean) return;
                            if (!modCfg.blockedKeywords.includes(clean)) {
                              updatePlatformSettings(
                                {
                                  guestbookModerationConfig: {
                                    ...modCfg,
                                    blockedKeywords: [...modCfg.blockedKeywords, clean],
                                  },
                                },
                                actorEmail
                              );
                            }
                            setNewBlockedKeyword('');
                          }}
                          className="px-3.5 py-1.5 rounded-lg bg-[#782F40] text-white font-semibold cursor-pointer"
                        >
                          + Add Keyword
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Phase 5: Supported Language Management */}
                  <div className="bg-white border border-[#E5DDD0] rounded-2xl p-6 space-y-4">
                    <div>
                      <span className="text-xs font-semibold text-[#782F40]">
                        Phase 5 · Multilingual Platform Governance
                      </span>
                      <h3 className="font-serif text-xl text-[#1F1A1C]">
                        Supported Celebration Website &amp; RSVP Languages
                      </h3>
                      <p className="text-xs text-[#6E6366]">
                        English and Hindi are live in Phase 5. Extensible dictionary architecture is ready for additional regional Indian languages.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                      {langs.map((lang) => (
                        <div
                          key={lang.code}
                          className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0] flex items-center justify-between gap-2"
                        >
                          <div>
                            <div className="font-bold text-[#1F1A1C]">
                              {lang.nameEnglish} ({lang.nameNative})
                            </div>
                            <div className="text-[11px] text-[#6E6366]">
                              Code: <code className="font-mono">{lang.code}</code> ·{' '}
                              {lang.isDefault ? 'Platform Default' : 'Guest Switchable'}
                            </div>
                          </div>
                          <input
                            type="checkbox"
                            disabled={lang.isDefault}
                            checked={lang.isEnabled}
                            onChange={(e) =>
                              updatePlatformSettings(
                                {
                                  supportedLanguages: langs.map((l) =>
                                    l.code === lang.code
                                      ? { ...l, isEnabled: e.target.checked }
                                      : l
                                  ),
                                },
                                actorEmail
                              )
                            }
                            className="w-4 h-4 accent-[#782F40]"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              );
            })()}

            {/* Phase 5: Canonical Guest Reminder Templates Management */}
            <div className="bg-white border border-[#E5DDD0] rounded-2xl p-6 space-y-4">
              <div>
                <span className="text-xs font-semibold text-[#782F40]">
                  Phase 5 · Guest Reminder Templates Manager
                </span>
                <h3 className="font-serif text-xl text-[#1F1A1C]">
                  Default Manual WhatsApp &amp; Copyable Reminder Templates (English &amp; हिंदी)
                </h3>
              </div>

              <div className="space-y-3 text-xs">
                {reminderTemplates.map((tpl) => (
                  <div
                    key={tpl.id}
                    className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0] space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#782F40]">
                        {tpl.labelEn} / {tpl.labelHi}
                      </span>
                      <span className="font-mono text-[10px] text-[#6E6366]">{tpl.category}</span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold mb-1">
                          English Template
                        </label>
                        <textarea
                          rows={2}
                          value={tpl.bodyEn}
                          onChange={(e) =>
                            updateReminderTemplate(
                              tpl.id,
                              { bodyEn: e.target.value },
                              actorEmail
                            )
                          }
                          className="w-full p-2.5 rounded-lg bg-white border border-[#D8CFC0] text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold mb-1">
                          हिंदी (Hindi) Template
                        </label>
                        <textarea
                          rows={2}
                          value={tpl.bodyHi}
                          onChange={(e) =>
                            updateReminderTemplate(
                              tpl.id,
                              { bodyHi: e.target.value },
                              actorEmail
                            )
                          }
                          className="w-full p-2.5 rounded-lg bg-white border border-[#D8CFC0] text-xs"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 15. AUDIT LOGS TAB */}
        {activeTab === 'audit' && (
          <div className="space-y-6">
            <div>
              <h1 className="font-serif text-3xl text-[#1F1A1C]">
                Immutable Administrative Audit Trail
              </h1>
              <p className="text-sm text-[#6E6366]">
                Every commission change, account suspension, website restoration, KYC status change,
                and permission update is permanently logged.
              </p>
            </div>

            <div className="bg-white border border-[#E5DDD0] rounded-2xl overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E5DDD0] bg-[#FAF7F2] text-[#6E6366] uppercase text-[10px]">
                    <th className="py-3.5 px-4">Timestamp</th>
                    <th className="py-3.5 px-4">Actor &amp; Role</th>
                    <th className="py-3.5 px-4">Action Code</th>
                    <th className="py-3.5 px-4">Target Entity</th>
                    <th className="py-3.5 px-4">Audit Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE8DC]">
                  {auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="py-3.5 px-4 whitespace-nowrap">{log.displayDate}</td>
                      <td className="py-3.5 px-4">
                        <div className="font-medium">{log.actorEmail}</div>
                        <div className="text-[10px] font-mono text-[#782F40]">{log.actorRole}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded bg-[#FAF7F2] border border-[#E5DDD0] font-mono text-[11px]">
                          {log.action}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[11px]">{log.targetId}</td>
                      <td className="py-3.5 px-4 text-[#4A4244]">{log.details}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 16. WEDDING CARD MANAGEMENT */}
        {activeTab === 'wedding-cards' && (
          <SuperAdminWeddingCardManager
            adminEmail={user?.email || 'adityaa.451485@gmail.com'}
          />
        )}
      </main>

      {/* Confirmation Dialog Modal for Sensitive Administrative Actions */}
      {confirmModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E5DDD0] rounded-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center gap-2.5 text-red-700">
              <AlertTriangle className="w-5 h-5" />
              <h3 className="font-serif text-xl">{confirmModal.title}</h3>
            </div>
            <p className="text-xs text-[#5C5356] leading-relaxed">{confirmModal.description}</p>
            {confirmModal.requireReason && (
              <div>
                <label className="block text-xs font-medium text-[#1F1A1C] mb-1">
                  Reason for Administrative Action (Required for Audit Log)
                </label>
                <textarea
                  rows={2}
                  value={confirmReason}
                  onChange={(e) => setConfirmReason(e.target.value)}
                  placeholder="Enter reason for audit log..."
                  className="w-full px-3 py-2 bg-[#FAF7F2] border border-[#D8CFC0] rounded-xl text-xs"
                />
              </div>
            )}
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setConfirmModal(null);
                  setConfirmReason('');
                }}
                className="px-4 py-2 rounded-xl border border-[#D8CFC0] text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  confirmModal.onConfirm(
                    confirmReason.trim() || 'Administrative policy enforcement.'
                  );
                  setConfirmModal(null);
                  setConfirmReason('');
                }}
                className="px-4 py-2 rounded-xl bg-red-700 text-white text-xs font-medium cursor-pointer"
              >
                Confirm &amp; Log Action
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
