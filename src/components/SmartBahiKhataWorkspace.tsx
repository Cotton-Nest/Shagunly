import React, { useState, useMemo } from 'react';
import {
  IndianRupee,
  CheckCircle2,
  AlertTriangle,
  Search,
  FileSpreadsheet,
  Gift,
  ShieldCheck,
  Sparkles,
  Copy,
  Check,
  XCircle,
  Edit3,
  History,
  MessageSquareHeart,
  Printer,
  BellOff,
  Bell,
  Layers,
  Lock,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';
import {
  type BahiKhataReconciliationDiscrepancyType,
  type BahiKhataThankYouStatus,
  type BahiKhataVerificationClassification,
  type ContributionRecord,
  formatInr,
} from '../data/shagunlyData';
import { useTenant } from '../context/TenantContext';
import {
  VERIFICATION_CLASSIFICATION_DESCRIPTORS,
  SYNTHETIC_BANK_STATEMENT_FIXTURES,
  SMART_BAHI_KHATA_REPORT_CATALOG,
  computeSmartBahiKhataSummary,
  querySmartBahiKhataLedger,
  evaluateSyntheticReconciliationCandidates,
  buildBilingualGiftThankYouPackage,
  canMembershipPlanExportBahiKhataReport,
  generateSmartBahiKhataReportData,
  computeMultiCelebrationHostBahiKhataReport,
  resolveContributionGiftCategory,
  resolveContributionVerificationClassification,
  type SmartBahiKhataQuickFilter,
  type SmartBahiKhataSortBy,
  type SmartBahiKhataReportType,
} from '../utils/smartBahiKhataEngine';

interface SmartBahiKhataWorkspaceProps {
  onNotify: (message: string) => void;
  onNavigatePricing?: () => void;
}

export const SmartBahiKhataWorkspace: React.FC<SmartBahiKhataWorkspaceProps> = ({
  onNotify,
  onNavigatePricing,
}) => {
  const {
    weddings,
    activeWedding,
    activeMembership,
    paymentGovernanceConfig,
    bahiKhataGovernanceConfig,
    isolatedPaymentRequests,
    reconcileBahiKhataContribution,
    bulkConfirmPendingContributions,
    recordManualSmartBahiKhataGift,
    updateContributionThankYouStatus,
    applySmartBahiKhataCorrection,
    toggleHostCelebrationMode,
    triggerSimulatedProviderNotification,
  } = useTenant();

  const [subTab, setSubTab] = useState<
    'ledger' | 'reconciliation' | 'reports' | 'multi_celebration'
  >('ledger');

  // Manual Gift Form State (Section 5)
  const [manualGiftCategory, setManualGiftCategory] = useState<
    'cash_gift' | 'physical_gift' | 'other_manual_gift'
  >('cash_gift');
  const [manualContributorName, setManualContributorName] = useState('');
  const [manualRelation, setManualRelation] = useState('Family & Friends');
  const [manualIsAnonymous, setManualIsAnonymous] = useState(false);
  const [manualAmountInr, setManualAmountInr] = useState<number>(2100);
  const [manualEstimatedPhysicalInr, setManualEstimatedPhysicalInr] = useState<string>('');
  const [manualDescription, setManualDescription] = useState('');
  const [manualGiftDate, setManualGiftDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [manualPrivateNotes, setManualPrivateNotes] = useState('');
  const [manualThankYouStatus, setManualThankYouStatus] =
    useState<BahiKhataThankYouStatus>('pending');
  const [manualExplicitWishlistGoalId, setManualExplicitWishlistGoalId] = useState<string>('');

  // Search, Filtering & Sorting State (Section 10)
  const [searchQuery, setSearchQuery] = useState('');
  const [quickFilter, setQuickFilter] = useState<SmartBahiKhataQuickFilter>('all');
  const [verificationFilter, setVerificationFilter] = useState<
    BahiKhataVerificationClassification | 'all'
  >('all');
  const [thankYouFilter, setThankYouFilter] = useState<BahiKhataThankYouStatus | 'all'>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortBy, setSortBy] = useState<SmartBahiKhataSortBy>('newest');
  const [currentPage, setCurrentPage] = useState(1);

  // Bulk Confirmation State
  const [selectedPendingIds, setSelectedPendingIds] = useState<string[]>([]);
  const [hostBulkAckChecked, setHostBulkAckChecked] = useState(false);

  // Bilingual Thank-You Drawer State (Section 12)
  const [activeThankYouContribution, setActiveThankYouContribution] =
    useState<ContributionRecord | null>(null);
  const [thankYouLanguage, setThankYouLanguage] = useState<'en' | 'hi'>('en');

  // Controlled Correction & Audit Modal State (Section 15)
  const [activeCorrectionRecord, setActiveCorrectionRecord] =
    useState<ContributionRecord | null>(null);
  const [correctionReason, setCorrectionReason] = useState('');
  const [correctionName, setCorrectionName] = useState('');
  const [correctionRelation, setCorrectionRelation] = useState('');
  const [correctionDesc, setCorrectionDesc] = useState('');
  const [correctionPrivateNotes, setCorrectionPrivateNotes] = useState('');
  const [correctionReviewNote, setCorrectionReviewNote] = useState('');
  const [correctionStatus, setCorrectionStatus] = useState<
    'pending_verification' | 'confirmed' | 'rejected'
  >('confirmed');
  const [correctionDiscrepancy, setCorrectionDiscrepancy] =
    useState<BahiKhataReconciliationDiscrepancyType>('none');

  // Reports & CSV Export State (Section 13)
  const [selectedReportType, setSelectedReportType] =
    useState<SmartBahiKhataReportType>('celebration_gift_summary');
  const [includePrivateInReport, setIncludePrivateInReport] = useState(false);
  const [isPrintablePreviewMode, setIsPrintablePreviewMode] = useState(false);

  const contributions = activeWedding.contributions || [];
  const celebrationMode = activeWedding.celebrationModeConfig;

  // Section 4 Summary Metrics
  const summaryMetrics = useMemo(
    () => computeSmartBahiKhataSummary(contributions),
    [contributions]
  );

  // Section 10 Filtered & Paginated Ledger
  const ledgerQueryResult = useMemo(
    () =>
      querySmartBahiKhataLedger({
        contributions,
        searchQuery,
        quickFilter,
        verificationClassificationFilter: verificationFilter,
        thankYouStatusFilter: thankYouFilter,
        dateFromIso: dateFrom || undefined,
        dateToIso: dateTo || undefined,
        sortBy,
        page: currentPage,
        pageSize: 10,
      }),
    [
      contributions,
      searchQuery,
      quickFilter,
      verificationFilter,
      thankYouFilter,
      dateFrom,
      dateTo,
      sortBy,
      currentPage,
    ]
  );

  // Section 8 Intelligent Reconciliation Candidates
  const reconciliationCandidates = useMemo(
    () =>
      evaluateSyntheticReconciliationCandidates({
        contributions,
        syntheticFixtures: SYNTHETIC_BANK_STATEMENT_FIXTURES,
      }),
    [contributions]
  );

  // Pending & Eligible Lists for Bulk Confirmation
  const pendingContributionsList = useMemo(
    () => contributions.filter((c) => c.bahiKhataStatus === 'pending_verification'),
    [contributions]
  );

  const eligiblePendingContributionsList = useMemo(() => {
    const confirmedUtrs = new Set<string>();
    for (const c of contributions) {
      if (
        (c.bahiKhataStatus === 'confirmed' || c.paymentStatus === 'succeeded') &&
        c.upiTransactionRef
      ) {
        confirmedUtrs.add(c.upiTransactionRef.trim().toUpperCase());
      }
    }
    const batchUtrs = new Set<string>();
    return pendingContributionsList.filter((c) => {
      const utr = (c.upiTransactionRef || '').trim().toUpperCase();
      if (!utr || c.isDuplicateUtr || c.suspiciousReason) return false;
      if (confirmedUtrs.has(utr) || batchUtrs.has(utr)) return false;
      batchUtrs.add(utr);
      return true;
    });
  }, [contributions, pendingContributionsList]);

  // Section 13 Report Preview Data
  const currentReportPreview = useMemo(
    () =>
      generateSmartBahiKhataReportData({
        reportType: selectedReportType,
        wedding: activeWedding,
        contributions,
        wishlist: activeWedding.wishlist || [],
        includePrivateNotesAndReferences: includePrivateInReport,
      }),
    [selectedReportType, activeWedding, contributions, includePrivateInReport]
  );

  // Section 14 Multi-Celebration Consolidated Host Report
  const multiCelebrationReport = useMemo(
    () =>
      computeMultiCelebrationHostBahiKhataReport({
        allWeddings: weddings,
        hostOwnerUserId: activeWedding.ownerUserId || 'user_aarav_ananya',
        hostOwnerEmail: activeWedding.ownerEmail || 'aarav.ananya@demo.shagunly.in',
      }),
    [weddings, activeWedding.ownerUserId, activeWedding.ownerEmail]
  );

  const hasBulkConfirmAccess = (activeMembership?.tierOrder ?? 0) >= 2;

  const handleDownloadReportCsv = () => {
    const permCheck = canMembershipPlanExportBahiKhataReport({
      planId: activeMembership?.planId || 'shubh',
      reportType: selectedReportType,
      allowedPlansBySuperAdmin: bahiKhataGovernanceConfig.csvExportPermissionsByPlan,
    });
    if (!permCheck.allowed) {
      onNotify(permCheck.reason || 'CSV export requires a higher membership plan.');
      return;
    }

    const blob = new Blob([currentReportPreview.csvContent], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `shagunshri_${activeWedding.slug}_${selectedReportType}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onNotify(
      `Exported formula-safe CSV: ${currentReportPreview.reportTitle} (${currentReportPreview.rows.length} rows).`
    );
  };

  const openCorrectionModal = (record: ContributionRecord) => {
    setActiveCorrectionRecord(record);
    setCorrectionReason('');
    setCorrectionName(record.contributorName);
    setCorrectionRelation(record.relation);
    setCorrectionDesc(record.giftDescription || record.goalTitle);
    setCorrectionPrivateNotes(record.privateNotes || '');
    setCorrectionReviewNote(record.hostReconciliationReviewNote || '');
    setCorrectionStatus(record.bahiKhataStatus || 'confirmed');
    setCorrectionDiscrepancy(record.reconciliationDiscrepancyType || 'none');
  };

  const getClassificationBadgeClasses = (
    classification: BahiKhataVerificationClassification
  ) => {
    const desc = VERIFICATION_CLASSIFICATION_DESCRIPTORS[classification];
    switch (desc.badgeTone) {
      case 'amber':
        return 'bg-amber-100 text-amber-950 border-amber-300';
      case 'blue':
        return 'bg-blue-100 text-blue-950 border-blue-300';
      case 'emerald':
        return 'bg-emerald-100 text-emerald-950 border-emerald-300';
      case 'purple':
        return 'bg-purple-100 text-purple-950 border-purple-300';
      case 'indigo':
        return 'bg-indigo-100 text-indigo-950 border-indigo-300';
      default:
        return 'bg-slate-100 text-slate-800 border-slate-300';
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-[#E4D5C3] p-6 space-y-6">
      {/* TOP HEADER & CELEBRATION MODE BAR (SECTION 9) */}
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#E4D5C3]">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#782F40]">
            <IndianRupee className="w-3.5 h-3.5" />
            <span>Phase 7 · Unified Smart Bahi-Khata &amp; Intelligent Reconciliation</span>
          </div>
          <h2 className="font-serif-luxury text-3xl font-bold text-[#262626] mt-0.5">
            Smart Bahi-Khata Ledger &amp; Gift Reconciliation
          </h2>
          <p className="text-xs text-[#262626]/70 mt-1 max-w-3xl">
            Single-counted gift accounting across Direct Shagun, Gift Wishlist, Cash Envelopes, and Physical Gifts with 0% ShagunShri commission. Host manual confirmations and sandbox simulations are never misrepresented as live bank verification.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {bahiKhataGovernanceConfig.celebrationModeFeatureEnabled && (
            <button
              type="button"
              onClick={() => {
                if (!activeWedding.id) return;
                const nextEnable = !celebrationMode?.enabled;
                const res = toggleHostCelebrationMode(activeWedding.id, nextEnable);
                onNotify(res.bannerMessage);
              }}
              className={`px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer inline-flex items-center gap-2 transition-all ${
                celebrationMode?.enabled
                  ? 'bg-[#782F40] text-white border-[#782F40]'
                  : 'bg-[#FAF7F2] text-[#262626] border-[#E4D5C3] hover:border-[#782F40]'
              }`}
            >
              {celebrationMode?.enabled ? (
                <>
                  <BellOff className="w-3.5 h-3.5 text-[#F3E5AB]" />
                  <span>Celebration Mode: ON (End &amp; Open Queue)</span>
                </>
              ) : (
                <>
                  <Bell className="w-3.5 h-3.5 text-[#782F40]" />
                  <span>Activate Celebration Mode</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setSubTab('reports');
            }}
            className="px-4 py-2 rounded-xl bg-[#262626] hover:bg-black text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-[#B89A5E]" />
            <span>Reports &amp; Safe CSV Export</span>
          </button>
        </div>
      </div>

      {/* CELEBRATION MODE ACTIVE OR POST-CELEBRATION RECONCILIATION QUEUE BANNER (SECTION 9) */}
      {celebrationMode?.enabled && (
        <div className="p-4 rounded-xl bg-[#782F40] text-white space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#F3E5AB]">
              <BellOff className="w-4 h-4" />
              <span>Celebration Mode Active · Quiet Event-Day Gifting Overview</span>
            </div>
            <span className="px-2.5 py-0.5 rounded bg-white/15 text-[11px] font-semibold">
              Critical Security Alerts &amp; Emergency Freeze Remain Active
            </span>
          </div>
          <p className="text-xs text-white/90">
            Non-critical gift notifications are muted while you celebrate. Incoming guest payment self-reports are safely queued for later review ({summaryMetrics.pendingContributionsCount} pending · ₹{formatInr(summaryMetrics.totalPendingDigitalContributionsInr)} unverified) vs. ₹{formatInr(summaryMetrics.totalConfirmedMonetaryGiftsInr)} confirmed. Ending Celebration Mode will never automatically approve pending contributions.
          </p>
        </div>
      )}

      {!celebrationMode?.enabled &&
        celebrationMode?.postCelebrationReviewRequired &&
        summaryMetrics.reconciliationRequiredCount > 0 && (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs font-bold text-amber-950 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-800" />
                <span>
                  Post-Celebration Reconciliation Review Queue ({summaryMetrics.reconciliationRequiredCount} record(s) awaiting host review)
                </span>
              </div>
              <p className="text-[11px] text-amber-900">
                Celebration Mode has ended. None of the accumulated pending reports were auto-approved. Please review and reconcile them individually or in the Intelligent Reconciliation tab.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSubTab('reconciliation')}
              className="px-3.5 py-1.5 rounded-lg bg-amber-900 hover:bg-amber-950 text-white text-xs font-semibold cursor-pointer"
            >
              Open Reconciliation Queue
            </button>
          </div>
        )}

      {/* SECTION 4: BAHI-KHATA SUMMARY DASHBOARD (11 METRICS) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-1">
          <div className="text-[11px] font-semibold text-[#262626]/70">
            1. Total Confirmed Digital Gifts
          </div>
          <div className="text-xl font-bold text-[#782F40] tabular-nums">
            ₹{formatInr(summaryMetrics.totalConfirmedDigitalGiftsInr)}
          </div>
          <div className="text-[11px] text-[#262626]/65">
            Direct Shagun: ₹{formatInr(summaryMetrics.confirmedDirectShagunDigitalInr)} + Digital Wishlist
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-1">
          <div className="text-[11px] font-semibold text-[#262626]/70">
            2. Host-Recorded Cash Gifts
          </div>
          <div className="text-xl font-bold text-emerald-800 tabular-nums">
            ₹{formatInr(summaryMetrics.hostRecordedCashGiftsInr)}
          </div>
          <div className="text-[11px] text-[#262626]/65">
            Traditional cash envelopes &amp; manual monetary shagun
          </div>
        </div>

        <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 space-y-1">
          <div className="text-[11px] font-semibold text-amber-950">
            3. Total Pending Digital Contributions
          </div>
          <div className="text-xl font-bold text-amber-900 tabular-nums">
            ₹{formatInr(summaryMetrics.totalPendingDigitalContributionsInr)}
          </div>
          <div className="text-[11px] text-amber-800">
            {summaryMetrics.pendingContributionsCount} unverified report(s) · Excluded from confirmed totals
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-1">
          <div className="text-[11px] font-semibold text-[#262626]/70">
            4. Total Verified Wishlist Contributions
          </div>
          <div className="text-xl font-bold text-indigo-900 tabular-nums">
            ₹{formatInr(summaryMetrics.totalVerifiedWishlistContributionsInr)}
          </div>
          <div className="text-[11px] text-[#262626]/65">
            Single-counted subset of confirmed gifts (never double-counted)
          </div>
        </div>

        <div className="p-4 rounded-xl bg-purple-50/60 border border-purple-200 space-y-1">
          <div className="text-[11px] font-semibold text-purple-950">
            5. Physical Gift Count (Separate)
          </div>
          <div className="text-xl font-bold text-purple-900 tabular-nums">
            {summaryMetrics.physicalGiftCount} Item(s)
          </div>
          <div className="text-[11px] text-purple-800">
            {summaryMetrics.separateOptionalPhysicalEstimatedValueInr > 0
              ? `Optional separate host est.: ₹${formatInr(
                  summaryMetrics.separateOptionalPhysicalEstimatedValueInr
                )} (Not in monetary total)`
              : 'No monetary value assigned to physical gifts'}
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-1">
          <div className="text-[11px] font-semibold text-[#262626]/70">
            6 &amp; 7. Contributors &amp; Anonymous Count
          </div>
          <div className="text-xl font-bold text-[#262626] tabular-nums">
            {summaryMetrics.totalContributorsCount} Total ({summaryMetrics.confirmedContributorsCount} Confirmed)
          </div>
          <div className="text-[11px] text-[#262626]/65">
            Anonymous publicly: {summaryMetrics.anonymousContributionCount} · Thank-you sent:{' '}
            {summaryMetrics.thankYouAcknowledgedCount}
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-1">
          <div className="text-[11px] font-semibold text-[#262626]/70">
            8. Reconciliation-Required Records
          </div>
          <div className="text-xl font-bold text-red-800 tabular-nums">
            {summaryMetrics.reconciliationRequiredCount} Record(s)
          </div>
          <div className="text-[11px] text-[#262626]/65">
            Pending, duplicate UTR, or discrepancy items for review
          </div>
        </div>

        <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-1">
          <div className="text-[11px] font-semibold text-emerald-950">
            9, 10 &amp; 11. Commission &amp; Settlement
          </div>
          <div className="text-xl font-bold text-emerald-900 tabular-nums">
            ₹0 ShagunShri Commission
          </div>
          <div className="text-[10px] text-emerald-800 leading-tight">
            Single-Counted Monetary Total: <strong>₹{formatInr(summaryMetrics.totalConfirmedMonetaryGiftsInr)}</strong> · Provider Charges: TBD / N/A
          </div>
        </div>
      </div>

      {/* SUB-NAVIGATION TABS */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#E4D5C3] pb-3">
        {[
          {
            id: 'ledger' as const,
            label: `1. Unified Smart Bahi-Khata (${contributions.length})`,
            icon: IndianRupee,
          },
          {
            id: 'reconciliation' as const,
            label: `2. Intelligent Reconciliation (${reconciliationCandidates.length})`,
            icon: ShieldCheck,
          },
          {
            id: 'reports' as const,
            label: '3. Reports & Safe CSV Export (7)',
            icon: FileSpreadsheet,
          },
          {
            id: 'multi_celebration' as const,
            label: `4. Multi-Celebration Summary (${multiCelebrationReport.totalEligibleCelebrationsCount})`,
            icon: Layers,
          },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 transition-all ${
                isActive
                  ? 'bg-[#782F40] text-white'
                  : 'bg-[#FAF7F2] text-[#262626] border border-[#E4D5C3] hover:border-[#782F40]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* =================================================================== */}
      {/* TAB 1: UNIFIED SMART BAHI-KHATA LEDGER & MANUAL GIFT RECORDING      */}
      {/* =================================================================== */}
      {subTab === 'ledger' && (
        <div className="space-y-6">
          {/* SECTION 5: MANUAL GIFT RECORDING FORM */}
          <div className="p-5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#782F40]">
                  Section 5 · Manual Gift Recording (Cash Envelopes, Physical Gifts &amp; Other Manual Gifts)
                </span>
                <h3 className="text-sm font-bold text-[#262626]">
                  Record Host-Verified Cash, Physical or Manual Celebration Gift
                </h3>
              </div>
              <span className="text-[11px] text-emerald-900 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-md font-semibold">
                Distinguished from Digital Payments · Physical Gifts Never Inflate Monetary Totals
              </span>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!activeWedding.id) return;
                const res = recordManualSmartBahiKhataGift({
                  celebrationId: activeWedding.id,
                  contributorName: manualContributorName,
                  contributorRelation: manualRelation,
                  isAnonymous: manualIsAnonymous,
                  giftCategory: manualGiftCategory,
                  amountInr: manualGiftCategory === 'physical_gift' ? 0 : manualAmountInr,
                  estimatedPhysicalValueInr:
                    manualGiftCategory === 'physical_gift' && manualEstimatedPhysicalInr
                      ? Number(manualEstimatedPhysicalInr) || undefined
                      : undefined,
                  giftDescription: manualDescription,
                  giftDateIso: manualGiftDate,
                  privateNotes: manualPrivateNotes,
                  thankYouStatus: manualThankYouStatus,
                  explicitManualWishlistGoalId:
                    manualGiftCategory !== 'physical_gift' && manualExplicitWishlistGoalId
                      ? manualExplicitWishlistGoalId
                      : undefined,
                });

                if (!res.success || !res.record) {
                  onNotify(res.error || 'Could not record manual gift.');
                  return;
                }

                setManualContributorName('');
                setManualDescription('');
                setManualPrivateNotes('');
                setManualEstimatedPhysicalInr('');
                setManualExplicitWishlistGoalId('');
                onNotify(
                  `Recorded ${res.record.giftCategory?.replace(/_/g, ' ')} (${
                    res.record.transactionRef
                  }) in Smart Bahi-Khata!`
                );
              }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
            >
              <div>
                <label className="block text-[11px] font-semibold mb-1">Gift Category *</label>
                <select
                  value={manualGiftCategory}
                  onChange={(e) =>
                    setManualGiftCategory(
                      e.target.value as 'cash_gift' | 'physical_gift' | 'other_manual_gift'
                    )
                  }
                  className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                >
                  <option value="cash_gift">Traditional Cash Envelope (Cash Gift)</option>
                  <option value="physical_gift">Physical Gift Item (Count Only)</option>
                  <option value="other_manual_gift">Other Manual Celebration Gift</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold mb-1">
                  Contributor Name {manualIsAnonymous ? '(Optional if Anonymous)' : '*'}
                </label>
                <input
                  type="text"
                  required={!manualIsAnonymous}
                  value={manualContributorName}
                  onChange={(e) => setManualContributorName(e.target.value)}
                  placeholder="e.g. Chacha Ji & Family"
                  className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold mb-1">Relation / Group</label>
                <input
                  type="text"
                  value={manualRelation}
                  onChange={(e) => setManualRelation(e.target.value)}
                  placeholder="Family & Friends"
                  className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                />
              </div>

              {manualGiftCategory !== 'physical_gift' ? (
                <div>
                  <label className="block text-[11px] font-semibold mb-1">
                    Monetary Gift Amount (₹) *
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={manualAmountInr}
                    onChange={(e) =>
                      setManualAmountInr(Math.max(0, Number(e.target.value) || 0))
                    }
                    className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs tabular-nums"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-[11px] font-semibold mb-1">
                    Optional Separate Est. Value (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={manualEstimatedPhysicalInr}
                    onChange={(e) => setManualEstimatedPhysicalInr(e.target.value)}
                    placeholder="Optional (kept separate)"
                    className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs tabular-nums"
                  />
                </div>
              )}

              <div>
                <label className="block text-[11px] font-semibold mb-1">
                  Gift Description / Item *
                </label>
                <input
                  type="text"
                  required
                  value={manualDescription}
                  onChange={(e) => setManualDescription(e.target.value)}
                  placeholder={
                    manualGiftCategory === 'physical_gift'
                      ? 'e.g. Silver Ganesh Idol & Shawl'
                      : 'e.g. Aashirwad Cash Envelope at Reception'
                  }
                  className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold mb-1">Gift Date</label>
                <input
                  type="date"
                  value={manualGiftDate}
                  onChange={(e) => setManualGiftDate(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold mb-1">
                  Private Host Notes (Protected in Export)
                </label>
                <input
                  type="text"
                  value={manualPrivateNotes}
                  onChange={(e) => setManualPrivateNotes(e.target.value)}
                  placeholder="e.g. Handed over to Mother at stage"
                  className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold mb-1">Thank-You Status</label>
                <select
                  value={manualThankYouStatus}
                  onChange={(e) =>
                    setManualThankYouStatus(e.target.value as BahiKhataThankYouStatus)
                  }
                  className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                >
                  <option value="pending">Pending Thank-You</option>
                  <option value="draft_prepared">Draft Prepared</option>
                  <option value="sent_acknowledged">Sent / Acknowledged</option>
                </select>
              </div>

              {manualGiftCategory !== 'physical_gift' && (
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold mb-1">
                    Explicit Manual Wishlist Allocation (Optional — Never Automatic)
                  </label>
                  <select
                    value={manualExplicitWishlistGoalId}
                    onChange={(e) => setManualExplicitWishlistGoalId(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                  >
                    <option value="">
                      Do Not Allocate to Wishlist (Keep as General Cash / Manual Shagun)
                    </option>
                    {activeWedding.wishlist.map((g) => (
                      <option key={g.id} value={g.id}>
                        Explicitly Allocate to Wishlist Goal: {g.title} (Target ₹
                        {formatInr(g.targetAmount)})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex items-center gap-2 pt-4">
                <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={manualIsAnonymous}
                    onChange={(e) => setManualIsAnonymous(e.target.checked)}
                  />
                  <span>Mark Contributor Anonymous Publicly</span>
                </label>
              </div>

              <div className="flex items-end justify-end">
                <button
                  type="submit"
                  className="w-full py-2 px-4 rounded-xl bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold cursor-pointer"
                >
                  + Record in Smart Bahi-Khata
                </button>
              </div>
            </form>
          </div>

          {/* HOST BULK CONFIRMATION BAR FOR ELIGIBLE PENDING CONTRIBUTIONS */}
          {pendingContributionsList.length > 0 && (
            <div className="p-4 rounded-xl bg-amber-50/90 border border-amber-300 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold text-amber-950 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-800 shrink-0" />
                  <span>
                    {pendingContributionsList.length} Guest-Reported UPI Contribution(s) Pending Host Verification (₹
                    {formatInr(summaryMetrics.totalPendingDigitalContributionsInr)})
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedPendingIds(eligiblePendingContributionsList.map((c) => c.id))
                    }
                    className="px-2.5 py-1 rounded bg-white border border-amber-300 text-amber-950 font-semibold cursor-pointer"
                  >
                    Select Eligible ({eligiblePendingContributionsList.length})
                  </button>
                  {selectedPendingIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedPendingIds([])}
                      className="px-2.5 py-1 rounded bg-white border border-amber-300 text-amber-950 font-semibold cursor-pointer"
                    >
                      Clear Selection
                    </button>
                  )}
                </div>
              </div>

              <label className="flex items-start gap-2.5 text-xs text-amber-950 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hostBulkAckChecked}
                  onChange={(e) => setHostBulkAckChecked(e.target.checked)}
                  className="mt-0.5"
                />
                <span>
                  <strong>Host Manual Verification Acknowledgment:</strong> I have reviewed the selected pending records against my UPI app. I understand that confirming records marks them as <em>“Host manually confirmed”</em> (never bank-verified or provider-verified) and that duplicate UTR entries are automatically excluded.
                </span>
              </label>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <span className="text-[11px] text-amber-900">
                  Selected:{' '}
                  <strong>
                    {selectedPendingIds.length > 0
                      ? selectedPendingIds.length
                      : eligiblePendingContributionsList.length}
                  </strong>{' '}
                  eligible record(s)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (!activeWedding.id) return;
                    if (!hasBulkConfirmAccess) {
                      onNotify(
                        'Bulk confirmation is available on Saubhagya (₹899) and higher memberships. You can confirm individual entries below.'
                      );
                      return;
                    }
                    if (!hostBulkAckChecked) {
                      onNotify(
                        'Please check the Host Manual Verification Acknowledgment checkbox first.'
                      );
                      return;
                    }
                    const res = bulkConfirmPendingContributions(activeWedding.id, {
                      selectedIds:
                        selectedPendingIds.length > 0
                          ? selectedPendingIds
                          : eligiblePendingContributionsList.map((c) => c.id),
                      hostAcknowledged: hostBulkAckChecked,
                    });
                    if (!res.success) {
                      onNotify(res.error || 'Unable to bulk confirm pending contributions.');
                      return;
                    }
                    setSelectedPendingIds([]);
                    setHostBulkAckChecked(false);
                    onNotify(
                      `Bulk confirmed ${res.confirmedCount} contribution(s) as Host Manually Confirmed!`
                    );
                  }}
                  className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Confirm Selected as Host Manually Confirmed</span>
                </button>
              </div>
            </div>
          )}

          {/* SECTION 10: SEARCH, QUICK FILTERS, VERIFICATION FILTER, DATE RANGE & SORTING */}
          <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'All Records' },
                  { id: 'digital_payments', label: 'Digital Payments' },
                  { id: 'cash_gifts', label: 'Cash Gifts' },
                  { id: 'physical_gifts', label: 'Physical Gifts' },
                  { id: 'wishlist_contributions', label: 'Wishlist Contributions' },
                  { id: 'confirmed', label: 'Confirmed' },
                  { id: 'pending', label: 'Pending' },
                  { id: 'reconciliation_required', label: 'Reconciliation Required' },
                ] as Array<{ id: SmartBahiKhataQuickFilter; label: string }>
              ).map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => {
                    setQuickFilter(pill.id);
                    setCurrentPage(1);
                  }}
                  className={`px-3 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-all ${
                    quickFilter === pill.id
                      ? 'bg-[#782F40] text-white'
                      : 'bg-white text-[#262626] border border-[#E4D5C3] hover:border-[#782F40]'
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
              <div className="lg:col-span-2">
                <label className="block text-[10px] font-semibold uppercase mb-1">
                  Search Contributor, Category, Ref / UTR
                </label>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#262626]/50 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setCurrentPage(1);
                    }}
                    placeholder="Search name, UTR, ref, category..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase mb-1">
                  Verification Classification
                </label>
                <select
                  value={verificationFilter}
                  onChange={(e) => {
                    setVerificationFilter(
                      e.target.value as BahiKhataVerificationClassification | 'all'
                    );
                    setCurrentPage(1);
                  }}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                >
                  <option value="all">All Verification Sources</option>
                  <option value="guest_reported_unverified">Guest reported — unverified</option>
                  <option value="host_manually_confirmed">Host manually confirmed</option>
                  <option value="host_recorded_cash_gift">Host recorded cash gift</option>
                  <option value="host_recorded_physical_gift">Host recorded physical gift</option>
                  <option value="simulated_provider_verification">
                    Simulated provider verification
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase mb-1">
                  Thank-You Status
                </label>
                <select
                  value={thankYouFilter}
                  onChange={(e) => {
                    setThankYouFilter(e.target.value as BahiKhataThankYouStatus | 'all');
                    setCurrentPage(1);
                  }}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                >
                  <option value="all">All Thank-You Statuses</option>
                  <option value="pending">Pending Thank-You</option>
                  <option value="draft_prepared">Draft Prepared</option>
                  <option value="sent_acknowledged">Sent / Acknowledged</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase mb-1">
                  Date Range (From / To)
                </label>
                <div className="flex items-center gap-1">
                  <input
                    type="date"
                    value={dateFrom}
                    onChange={(e) => {
                      setDateFrom(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-1/2 px-1.5 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-[10px]"
                    title="From Date"
                  />
                  <input
                    type="date"
                    value={dateTo}
                    onChange={(e) => {
                      setDateTo(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-1/2 px-1.5 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-[10px]"
                    title="To Date"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase mb-1">Sort By</label>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SmartBahiKhataSortBy)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                >
                  <option value="newest">Newest First</option>
                  <option value="oldest">Oldest First</option>
                  <option value="amount_desc">Amount: High to Low</option>
                  <option value="amount_asc">Amount: Low to High</option>
                  <option value="contributor_asc">Contributor Name (A-Z)</option>
                </select>
              </div>
            </div>

            {/* Lightweight Filtered Aggregate Summary Bar */}
            <div className="pt-2 border-t border-[#E4D5C3]/70 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#262626]/80">
              <span>
                Showing <strong>{ledgerQueryResult.totalFilteredCount}</strong> matching record(s)
              </span>
              <div className="flex flex-wrap items-center gap-3 font-semibold">
                <span className="text-[#782F40]">
                  Filtered Confirmed Monetary: ₹
                  {formatInr(ledgerQueryResult.filteredAggregateSummary.confirmedMonetaryInr)}
                </span>
                <span className="text-amber-900">
                  Filtered Pending: ₹
                  {formatInr(ledgerQueryResult.filteredAggregateSummary.pendingMonetaryInr)}
                </span>
                <span className="text-purple-900">
                  Filtered Physical Items: {ledgerQueryResult.filteredAggregateSummary.physicalCount}
                </span>
              </div>
            </div>
          </div>

          {/* PAGINATED SMART BAHI-KHATA LEDGER CARDS */}
          <div className="space-y-3">
            {ledgerQueryResult.items.length === 0 ? (
              <div className="p-8 text-center rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] text-xs text-[#262626]/65">
                No Smart Bahi-Khata records match your current filters.
              </div>
            ) : (
              ledgerQueryResult.items.map((c) => {
                const category = resolveContributionGiftCategory(c);
                const classification = resolveContributionVerificationClassification(c);
                const classDesc = VERIFICATION_CLASSIFICATION_DESCRIPTORS[classification];
                const isPendingVerification = c.bahiKhataStatus === 'pending_verification';
                const isRejected = c.bahiKhataStatus === 'rejected';
                const isSuspicious = Boolean(
                  c.isDuplicateUtr ||
                    c.suspiciousReason ||
                    (c.reconciliationDiscrepancyType &&
                      c.reconciliationDiscrepancyType !== 'none' &&
                      c.reconciliationDiscrepancyType !== 'pending_contribution')
                );
                const thankYouStatus = c.thankYouStatus || 'pending';

                return (
                  <div
                    key={c.id}
                    className={`p-4 sm:p-5 rounded-xl border space-y-3 ${
                      isPendingVerification && isSuspicious
                        ? 'bg-red-50/70 border-red-300'
                        : isPendingVerification
                        ? 'bg-amber-50/70 border-amber-300'
                        : isRejected
                        ? 'bg-red-50/40 border-red-200 opacity-75'
                        : 'bg-[#FAF7F2] border-[#E4D5C3]'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-xs font-bold text-[#782F40]">
                            {c.transactionRef}
                          </span>

                          {/* Section 7: Mandatory Verification Source Classification Badge */}
                          <span
                            className={`px-2.5 py-0.5 rounded-md border text-[10px] font-bold ${getClassificationBadgeClasses(
                              classification
                            )}`}
                            title={classDesc.explanation}
                          >
                            Verification: {classDesc.displayLabel}
                          </span>

                          <span className="px-2 py-0.5 rounded bg-white border border-[#E4D5C3] text-[#262626] text-[10px] font-semibold uppercase">
                            Category: {category.replace(/_/g, ' ')}
                          </span>

                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                              thankYouStatus === 'sent_acknowledged'
                                ? 'bg-emerald-100 text-emerald-900'
                                : thankYouStatus === 'draft_prepared'
                                ? 'bg-blue-100 text-blue-900'
                                : 'bg-amber-100 text-amber-900'
                            }`}
                          >
                            Thank-You:{' '}
                            {thankYouStatus === 'sent_acknowledged'
                              ? 'Acknowledged'
                              : thankYouStatus === 'draft_prepared'
                              ? 'Draft Prepared'
                              : 'Pending'}
                          </span>

                          {c.upiTransactionRef && (
                            <span className="font-mono text-[10px] text-[#262626]/70">
                              Ref/UTR: {c.upiTransactionRef}
                            </span>
                          )}

                          {c.isAnonymous && (
                            <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-semibold">
                              Anonymous Publicly
                            </span>
                          )}

                          {c.isExplicitManualWishlistAllocation && (
                            <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-900 text-[10px] font-semibold">
                              Explicit Manual Wishlist Allocation
                            </span>
                          )}
                        </div>

                        <h3 className="text-sm font-bold text-[#262626]">
                          {c.contributorName}{' '}
                          <span className="font-normal text-xs text-[#262626]/65">
                            ({c.relation}) ·{' '}
                            <strong>{c.giftDescription || c.goalTitle}</strong>
                          </span>
                        </h3>

                        {c.privateNotes && (
                          <div className="text-[11px] text-[#262626]/75 bg-white/80 px-2.5 py-1 rounded border border-[#E4D5C3]/70">
                            <strong>Private Host Note:</strong> {c.privateNotes}
                          </div>
                        )}

                        {c.suspiciousReason && (
                          <p className="text-[11px] font-semibold text-red-800">
                            ⚠ {c.suspiciousReason}
                          </p>
                        )}
                      </div>

                      <div className="text-right tabular-nums space-y-1.5">
                        {category === 'physical_gift' ? (
                          <div>
                            <div className="text-sm font-bold text-purple-900">
                              Physical Gift Item (₹0 Monetary Total)
                            </div>
                            {c.estimatedPhysicalValueInr ? (
                              <div className="text-[11px] text-purple-800">
                                Separate Optional Host Estimate: ₹
                                {formatInr(c.estimatedPhysicalValueInr)}
                              </div>
                            ) : (
                              <div className="text-[11px] text-[#262626]/60">
                                Tracked by item count only
                              </div>
                            )}
                          </div>
                        ) : (
                          <div>
                            <div className="text-sm font-bold text-[#782F40]">
                              {isPendingVerification ? 'Reported Amount' : '100% Host Gift'}: ₹
                              {formatInr(c.giftAmountInr)}
                            </div>
                            <div className="text-[11px] text-[#262626]/65">
                              ShagunShri Commission: ₹0 · {c.displayDate}
                            </div>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center justify-end gap-1.5 pt-1">
                          {isPendingVerification && activeWedding.id && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  const res = reconcileBahiKhataContribution(
                                    activeWedding.id!,
                                    c.id,
                                    'confirm'
                                  );
                                  if (!res.success) {
                                    onNotify(res.error || 'Unable to confirm contribution.');
                                    return;
                                  }
                                  onNotify(
                                    `Marked ${c.transactionRef} as Host Manually Confirmed!`
                                  );
                                }}
                                className="px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-semibold cursor-pointer inline-flex items-center gap-1"
                              >
                                <Check className="w-3 h-3" />
                                <span>Host Manual Confirm</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  reconcileBahiKhataContribution(
                                    activeWedding.id!,
                                    c.id,
                                    'reject'
                                  );
                                  onNotify(`Marked ${c.transactionRef} as rejected.`);
                                }}
                                className="px-2.5 py-1 rounded-lg bg-white border border-red-200 text-red-700 hover:bg-red-50 text-[11px] font-semibold cursor-pointer inline-flex items-center gap-1"
                              >
                                <XCircle className="w-3 h-3" />
                                <span>Reject</span>
                              </button>
                            </>
                          )}

                          {/* Section 12: Bilingual Thank-You Button */}
                          <button
                            type="button"
                            onClick={() => {
                              setActiveThankYouContribution(c);
                              setThankYouLanguage(c.thankYouLanguage || 'en');
                            }}
                            className="px-2.5 py-1 rounded-lg bg-white border border-[#E4D5C3] hover:border-[#782F40] text-[#782F40] text-[11px] font-semibold cursor-pointer inline-flex items-center gap-1"
                          >
                            <MessageSquareHeart className="w-3 h-3" />
                            <span>Thank-You (EN/HI)</span>
                          </button>

                          {/* Section 15: Controlled Correction & Audit Trail Button */}
                          <button
                            type="button"
                            onClick={() => openCorrectionModal(c)}
                            className="px-2.5 py-1 rounded-lg bg-white border border-[#E4D5C3] hover:border-[#262626] text-[#262626] text-[11px] font-semibold cursor-pointer inline-flex items-center gap-1"
                          >
                            <Edit3 className="w-3 h-3" />
                            <span>
                              Correct / Audit ({c.correctionHistory?.length || 0})
                            </span>
                          </button>
                        </div>
                      </div>
                    </div>

                    <p className="text-xs italic text-[#262626]/80 border-t border-[#E4D5C3]/60 pt-2">
                      Blessing / Note: “{c.blessingMessage}”
                    </p>
                  </div>
                );
              })
            )}

            {/* Pagination Footer */}
            {ledgerQueryResult.totalPages > 1 && (
              <div className="pt-3 flex items-center justify-between text-xs">
                <span className="text-[#262626]/65">
                  Page {ledgerQueryResult.currentPage} of {ledgerQueryResult.totalPages} (
                  {ledgerQueryResult.totalFilteredCount} records)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={ledgerQueryResult.currentPage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="px-3 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] font-semibold disabled:opacity-40 cursor-pointer"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={ledgerQueryResult.currentPage >= ledgerQueryResult.totalPages}
                    onClick={() =>
                      setCurrentPage((p) =>
                        Math.min(ledgerQueryResult.totalPages, p + 1)
                      )
                    }
                    className="px-3 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] font-semibold disabled:opacity-40 cursor-pointer"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 2: INTELLIGENT RECONCILIATION WORKSPACE (SECTION 8)             */}
      {/* =================================================================== */}
      {subTab === 'reconciliation' && (
        <div className="space-y-6">
          <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-blue-950 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-blue-800" />
                <span>
                  Section 8 · Intelligent Reconciliation Workspace (Synthetic Statement Fixtures Only)
                </span>
              </div>
              <span className="px-2.5 py-0.5 rounded bg-blue-900 text-white text-[10px] font-bold">
                Uncertain Matches Are NEVER Auto-Verified
              </span>
            </div>
            <p className="text-xs text-blue-900">
              Demonstrates local-processing potential match identification by reference (UTR), amount, and date against synthetic bank statement fixtures. ShagunShri never uploads or stores real bank statements and never asks for banking passwords, UPI PINs, or SMS access.
            </p>
          </div>

          {/* SYNTHETIC BANK STATEMENT FIXTURES TABLE */}
          {bahiKhataGovernanceConfig.syntheticBankStatementMatcherEnabled && (
            <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[#262626]">
                  Synthetic Bank Statement Credit Fixtures (Development Sandbox Only)
                </h3>
                <span className="text-[11px] font-mono text-[#782F40]">
                  persistenceMode: client_repository_simulation
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[#E4D5C3] text-[#262626]/70">
                      <th className="py-2 pr-3">Fixture ID</th>
                      <th className="py-2 pr-3">Date</th>
                      <th className="py-2 pr-3">Synthetic UTR</th>
                      <th className="py-2 pr-3">Credit Amount</th>
                      <th className="py-2 pr-3">Remitter Name</th>
                      <th className="py-2">Narration Summary</th>
                    </tr>
                  </thead>
                  <tbody>
                    {SYNTHETIC_BANK_STATEMENT_FIXTURES.map((fix) => (
                      <tr key={fix.fixtureId} className="border-b border-[#E4D5C3]/50">
                        <td className="py-2 pr-3 font-mono font-bold text-[#782F40]">
                          {fix.fixtureId}
                        </td>
                        <td className="py-2 pr-3">{fix.statementDateIso.slice(0, 10)}</td>
                        <td className="py-2 pr-3 font-mono">{fix.utrNumber}</td>
                        <td className="py-2 pr-3 font-bold tabular-nums">
                          ₹{formatInr(fix.creditAmountInr)}
                        </td>
                        <td className="py-2 pr-3">{fix.remitterDisplayName}</td>
                        <td className="py-2 font-mono text-[11px] text-[#262626]/75">
                          {fix.narrationSummary}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* RECONCILIATION CANDIDATES & DISCREPANCY REVIEW QUEUE */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-[#262626]">
              Pending &amp; Flagged Reconciliation Queue ({reconciliationCandidates.length})
            </h3>
            {reconciliationCandidates.length === 0 ? (
              <div className="p-8 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] text-center text-xs text-[#262626]/70">
                All contributions in this celebration are currently reconciled!
              </div>
            ) : (
              reconciliationCandidates.map((cand) => {
                const targetRecord = contributions.find(
                  (c) => c.id === cand.contributionId
                );
                return (
                  <div
                    key={cand.contributionId}
                    className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-2.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold text-[#262626]">
                            {cand.contributorName}
                          </span>
                          <span className="font-mono text-xs font-bold text-[#782F40]">
                            Reported: ₹{formatInr(cand.reportedAmountInr)}
                          </span>
                          <span className="font-mono text-[11px] bg-white px-2 py-0.5 rounded border border-[#E4D5C3]">
                            UTR: {cand.reportedUtr || 'None'}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              cand.matchConfidence === 'exact_reference_and_amount_match'
                                ? 'bg-emerald-100 text-emerald-900'
                                : cand.matchConfidence === 'amount_discrepancy_detected' ||
                                  cand.matchConfidence === 'duplicate_reference_warning'
                                ? 'bg-red-100 text-red-900'
                                : 'bg-amber-100 text-amber-900'
                            }`}
                          >
                            {cand.matchConfidence.replace(/_/g, ' ')}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-900 text-[10px] font-semibold">
                            Auto-Verified: FALSE
                          </span>
                        </div>
                        <p className="text-xs text-[#262626]/80">{cand.explanation}</p>
                        <p className="text-[11px] font-semibold text-[#782F40]">
                          Recommended Action: {cand.recommendedHostAction}
                        </p>
                      </div>

                      {targetRecord && activeWedding.id && (
                        <div className="flex flex-wrap items-center gap-2">
                          {targetRecord.bahiKhataStatus === 'pending_verification' &&
                            cand.matchConfidence !== 'duplicate_reference_warning' && (
                              <button
                                type="button"
                                onClick={() => {
                                  const res = reconcileBahiKhataContribution(
                                    activeWedding.id!,
                                    targetRecord.id,
                                    'confirm'
                                  );
                                  if (!res.success) {
                                    onNotify(res.error || 'Could not confirm contribution.');
                                    return;
                                  }
                                  onNotify(
                                    `Manually confirmed ${targetRecord.transactionRef} (Classified as Host Manually Confirmed).`
                                  );
                                }}
                                className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
                              >
                                Host Manual Confirm
                              </button>
                            )}
                          <button
                            type="button"
                            onClick={() => openCorrectionModal(targetRecord)}
                            className="px-3 py-1.5 rounded-lg bg-white border border-[#E4D5C3] hover:border-[#262626] text-xs font-semibold cursor-pointer"
                          >
                            Add Review Note / Correct
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 3: REPORTS & FORMULA-INJECTION-SAFE CSV EXPORT (SECTION 13)     */}
      {/* =================================================================== */}
      {subTab === 'reports' && (
        <div className="space-y-5">
          <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#782F40]">
                  Section 13 · 7 Smart Bahi-Khata Reports &amp; Formula-Injection-Safe CSV Export
                </span>
                <h3 className="text-sm font-bold text-[#262626]">
                  {currentReportPreview.reportTitle}
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer bg-white px-3 py-1.5 rounded-lg border border-[#E4D5C3]">
                  <input
                    type="checkbox"
                    checked={includePrivateInReport}
                    onChange={(e) => setIncludePrivateInReport(e.target.checked)}
                  />
                  <span>Include Private Notes &amp; Full UTR References</span>
                </label>

                <button
                  type="button"
                  onClick={() => setIsPrintablePreviewMode((p) => !p)}
                  className="px-3 py-1.5 rounded-lg bg-white border border-[#E4D5C3] hover:border-[#782F40] text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5 text-[#782F40]" />
                  <span>{isPrintablePreviewMode ? 'Standard View' : 'Printable View'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadReportCsv}
                  className="px-4 py-1.5 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Download Formula-Safe CSV</span>
                </button>
              </div>
            </div>

            {/* 7 Report Type Selector Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {SMART_BAHI_KHATA_REPORT_CATALOG.map((rep) => (
                <button
                  key={rep.reportType}
                  type="button"
                  onClick={() => setSelectedReportType(rep.reportType)}
                  className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                    selectedReportType === rep.reportType
                      ? 'bg-[#782F40] text-white border-[#782F40]'
                      : 'bg-white text-[#262626] border-[#E4D5C3] hover:border-[#782F40]'
                  }`}
                >
                  <div className="text-xs font-bold">{rep.title}</div>
                  <div
                    className={`text-[10px] mt-0.5 line-clamp-2 ${
                      selectedReportType === rep.reportType
                        ? 'text-white/85'
                        : 'text-[#262626]/65'
                    }`}
                  >
                    {rep.description}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* LIVE REPORT TABLE PREVIEW */}
          <div
            className={`p-5 rounded-xl border overflow-x-auto ${
              isPrintablePreviewMode
                ? 'bg-white border-black text-black'
                : 'bg-[#FAF7F2] border-[#E4D5C3]'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-2 border-b border-[#E4D5C3]">
              <div>
                <h4 className="text-base font-bold text-[#262626]">
                  {activeWedding.coupleNames} — {currentReportPreview.reportTitle}
                </h4>
                <p className="text-[11px] text-[#262626]/70">
                  Generated by ShagunShri Smart Bahi-Khata · 0% Platform Gift Commission · Formula-Injection Sanitized (`=`, `+`, `-`, `@` neutralized)
                </p>
              </div>
              <span className="text-xs font-semibold text-[#782F40]">
                {currentReportPreview.rows.length} Row(s)
              </span>
            </div>

            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b-2 border-[#E4D5C3] text-[#262626]">
                  {currentReportPreview.headers.map((h, i) => (
                    <th key={i} className="py-2 pr-4 font-bold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {currentReportPreview.rows.map((row, rIdx) => (
                  <tr key={rIdx} className="border-b border-[#E4D5C3]/60">
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} className="py-2 pr-4 align-top">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 4: MULTI-CELEBRATION CONSOLIDATED HOST REPORTING (SECTION 14)   */}
      {/* =================================================================== */}
      {subTab === 'multi_celebration' && (
        <div className="space-y-5">
          <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#782F40]">
                Section 14 · Consolidated Multi-Celebration Host Gift Reporting
              </span>
              <h3 className="text-sm font-bold text-[#262626]">
                Account-Isolated Summary Across Your {multiCelebrationReport.totalEligibleCelebrationsCount} Celebration(s)
              </h3>
              <p className="text-xs text-[#262626]/70">
                Strictly isolated to host account <code>{multiCelebrationReport.hostOwnerEmail}</code>. Another user&apos;s celebration data is never combined, and recipient gift totals are never included in ShagunShri platform revenue.
              </p>
            </div>
            <span className="px-3 py-1 rounded-lg bg-emerald-100 text-emerald-950 text-xs font-bold">
              Included in ShagunShri Revenue: ₹0 (False)
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3]">
              <div className="text-[11px] text-[#262626]/70">Consolidated Confirmed Digital</div>
              <div className="text-lg font-bold text-[#782F40] tabular-nums">
                ₹{formatInr(multiCelebrationReport.consolidatedConfirmedDigitalInr)}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3]">
              <div className="text-[11px] text-[#262626]/70">Consolidated Host Cash Gifts</div>
              <div className="text-lg font-bold text-emerald-800 tabular-nums">
                ₹{formatInr(multiCelebrationReport.consolidatedHostCashInr)}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3]">
              <div className="text-[11px] text-[#262626]/70">Consolidated Verified Wishlist</div>
              <div className="text-lg font-bold text-indigo-900 tabular-nums">
                ₹{formatInr(multiCelebrationReport.consolidatedVerifiedWishlistInr)}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3]">
              <div className="text-[11px] text-[#262626]/70">Pending Reconciliation Count</div>
              <div className="text-lg font-bold text-amber-900 tabular-nums">
                {multiCelebrationReport.consolidatedPendingReconciliationCount} Record(s)
              </div>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[#E4D5C3]">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#FAF7F2] border-b border-[#E4D5C3]">
                  <th className="p-3">Celebration</th>
                  <th className="p-3">Category</th>
                  <th className="p-3">Confirmed Digital</th>
                  <th className="p-3">Cash Gifts</th>
                  <th className="p-3">Verified Wishlist</th>
                  <th className="p-3">Physical Count</th>
                  <th className="p-3">Pending Reconciliation</th>
                </tr>
              </thead>
              <tbody>
                {multiCelebrationReport.celebrationSummaries.map((item) => (
                  <tr key={item.celebrationId} className="border-b border-[#E4D5C3]/60">
                    <td className="p-3 font-bold text-[#262626]">{item.celebrationTitle}</td>
                    <td className="p-3 uppercase text-[11px]">{item.celebrationCategory}</td>
                    <td className="p-3 font-semibold text-[#782F40] tabular-nums">
                      ₹{formatInr(item.confirmedDigitalGiftsInr)}
                    </td>
                    <td className="p-3 font-semibold text-emerald-800 tabular-nums">
                      ₹{formatInr(item.hostRecordedCashGiftsInr)}
                    </td>
                    <td className="p-3 font-semibold text-indigo-900 tabular-nums">
                      ₹{formatInr(item.verifiedWishlistContributionsInr)}
                    </td>
                    <td className="p-3 tabular-nums">{item.physicalGiftCount}</td>
                    <td className="p-3 font-semibold text-amber-900 tabular-nums">
                      {item.pendingReconciliationCount}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL 1: BILINGUAL THANK-YOU & GRATITUDE CARD PREVIEW (SECTION 12)  */}
      {/* =================================================================== */}
      {activeThankYouContribution && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#E4D5C3] max-w-2xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#E4D5C3] pb-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#782F40]">
                  Section 12 · Bilingual Gift Acknowledgement &amp; Digital Gratitude Card
                </span>
                <h3 className="text-lg font-bold text-[#262626]">
                  Thank-You Message for {activeThankYouContribution.contributorName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveThankYouContribution(null)}
                className="text-xs font-semibold text-[#262626]/60 hover:text-[#262626] cursor-pointer"
              >
                Close ✕
              </button>
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setThankYouLanguage('en')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    thankYouLanguage === 'en'
                      ? 'bg-[#782F40] text-white'
                      : 'bg-[#FAF7F2] border border-[#E4D5C3]'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setThankYouLanguage('hi')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    thankYouLanguage === 'hi'
                      ? 'bg-[#782F40] text-white'
                      : 'bg-[#FAF7F2] border border-[#E4D5C3]'
                  }`}
                >
                  हिन्दी (Hindi)
                </button>
              </div>
              <span className="text-[11px] font-semibold text-emerald-900 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded">
                Privacy Protected: Gift Amounts &amp; UTRs Never Disclosed
              </span>
            </div>

            {(() => {
              const pkg = buildBilingualGiftThankYouPackage({
                contribution: activeThankYouContribution,
                coupleOrHonoreeNames: activeWedding.coupleNames,
                language: thankYouLanguage,
              });
              return (
                <div className="space-y-4">
                  {/* Digital Thank-You Card Preview */}
                  <div className="p-6 rounded-2xl bg-gradient-to-br from-[#FAF7F2] to-[#F5EFE6] border-2 border-[#B89A5E] text-center space-y-3">
                    <div className="text-[10px] font-bold tracking-widest uppercase text-[#782F40]">
                      {pkg.digitalCardPreview.headerBadge}
                    </div>
                    <h4 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                      {pkg.digitalCardPreview.recipientGreeting}
                    </h4>
                    <p className="text-xs text-[#262626]/85 whitespace-pre-line max-w-lg mx-auto leading-relaxed">
                      {pkg.messageBody}
                    </p>
                    <div className="pt-2 text-xs font-bold text-[#782F40]">
                      {pkg.digitalCardPreview.footerSignOff}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(pkg.messageBody);
                          if (activeWedding.id) {
                            updateContributionThankYouStatus({
                              weddingId: activeWedding.id,
                              contributionId: activeThankYouContribution.id,
                              thankYouStatus: 'draft_prepared',
                              language: thankYouLanguage,
                            });
                          }
                          onNotify('Copied thank-you message to clipboard!');
                        }}
                        className="px-3.5 py-2 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] hover:border-[#782F40] text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Message</span>
                      </button>

                      <a
                        href={pkg.manualWhatsAppShareUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Share via WhatsApp (Manual)</span>
                      </a>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (!activeWedding.id) return;
                        updateContributionThankYouStatus({
                          weddingId: activeWedding.id,
                          contributionId: activeThankYouContribution.id,
                          thankYouStatus: 'sent_acknowledged',
                          language: thankYouLanguage,
                        });
                        setActiveThankYouContribution(null);
                        onNotify(
                          `Marked thank-you as Sent / Acknowledged for ${activeThankYouContribution.contributorName}!`
                        );
                      }}
                      className="px-4 py-2 rounded-xl bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Mark as Acknowledged</span>
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL 2: CONTROLLED CORRECTION & AUDIT TRAIL (SECTION 15)           */}
      {/* =================================================================== */}
      {activeCorrectionRecord && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#E4D5C3] max-w-2xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#E4D5C3] pb-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#782F40]">
                  Section 15 · Controlled Correction &amp; Immutable Audit History
                </span>
                <h3 className="text-lg font-bold text-[#262626]">
                  Correct Record {activeCorrectionRecord.transactionRef}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveCorrectionRecord(null)}
                className="text-xs font-semibold text-[#262626]/60 hover:text-[#262626] cursor-pointer"
              >
                Close ✕
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold mb-1">Contributor Name</label>
                <input
                  type="text"
                  value={correctionName}
                  onChange={(e) => setCorrectionName(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-[#E4D5C3] text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold mb-1">Relation</label>
                <input
                  type="text"
                  value={correctionRelation}
                  onChange={(e) => setCorrectionRelation(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-[#E4D5C3] text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold mb-1">Gift Description</label>
                <input
                  type="text"
                  value={correctionDesc}
                  onChange={(e) => setCorrectionDesc(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-[#E4D5C3] text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold mb-1">Bahi-Khata Status</label>
                <select
                  value={correctionStatus}
                  onChange={(e) =>
                    setCorrectionStatus(
                      e.target.value as 'pending_verification' | 'confirmed' | 'rejected'
                    )
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-[#E4D5C3] text-xs"
                >
                  <option value="pending_verification">Pending Verification</option>
                  <option value="confirmed">Confirmed (Host Manually Confirmed)</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold mb-1">
                  Reconciliation Discrepancy Classification
                </label>
                <select
                  value={correctionDiscrepancy}
                  onChange={(e) =>
                    setCorrectionDiscrepancy(
                      e.target.value as BahiKhataReconciliationDiscrepancyType
                    )
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-[#E4D5C3] text-xs"
                >
                  <option value="none">None (Resolved)</option>
                  <option value="pending_contribution">Pending Contribution</option>
                  <option value="unmatched_reference">Unmatched Reference</option>
                  <option value="duplicate_transaction_warning">
                    Duplicate Transaction Warning
                  </option>
                  <option value="amount_discrepancy">Amount Discrepancy</option>
                  <option value="delayed_notification">Delayed Notification</option>
                  <option value="conflicting_status">Conflicting Status</option>
                  <option value="incorrect_recipient_warning">
                    Incorrect Recipient Warning
                  </option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold mb-1">Private Host Notes</label>
                <input
                  type="text"
                  value={correctionPrivateNotes}
                  onChange={(e) => setCorrectionPrivateNotes(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-[#E4D5C3] text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold mb-1">
                  Host Reconciliation Review Note
                </label>
                <input
                  type="text"
                  value={correctionReviewNote}
                  onChange={(e) => setCorrectionReviewNote(e.target.value)}
                  placeholder="Optional reconciliation finding..."
                  className="w-full px-3 py-1.5 rounded-lg border border-[#E4D5C3] text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold mb-1 text-[#782F40]">
                  Mandatory Correction Reason (Recorded in Immutable Audit History) *
                </label>
                <input
                  type="text"
                  required
                  value={correctionReason}
                  onChange={(e) => setCorrectionReason(e.target.value)}
                  placeholder="e.g. Corrected spelling of contributor family name after envelope check"
                  className="w-full px-3 py-1.5 rounded-lg border border-[#782F40] text-xs"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setActiveCorrectionRecord(null)}
                className="px-3.5 py-2 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!activeWedding.id) return;
                  const res = applySmartBahiKhataCorrection({
                    weddingId: activeWedding.id,
                    contributionId: activeCorrectionRecord.id,
                    actorRole: 'host',
                    authorisedActorReference:
                      activeWedding.ownerEmail || 'host@shagunshri.in',
                    correctionReason,
                    updates: {
                      contributorName: correctionName,
                      relation: correctionRelation,
                      giftDescription: correctionDesc,
                      privateNotes: correctionPrivateNotes,
                      bahiKhataStatus: correctionStatus,
                      reconciliationDiscrepancyType: correctionDiscrepancy,
                      hostReconciliationReviewNote: correctionReviewNote,
                    },
                  });
                  if (!res.success) {
                    onNotify(res.error || 'Could not apply correction.');
                    return;
                  }
                  setActiveCorrectionRecord(null);
                  onNotify(
                    `Recorded correction ${res.auditEntry?.correctionId} with preserved audit history!`
                  );
                }}
                className="px-4 py-2 rounded-xl bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold cursor-pointer"
              >
                Apply Controlled Correction
              </button>
            </div>

            {/* Existing Correction Audit History */}
            <div className="pt-3 border-t border-[#E4D5C3] space-y-2">
              <div className="text-xs font-bold text-[#262626] flex items-center gap-1.5">
                <History className="w-3.5 h-3.5 text-[#782F40]" />
                <span>
                  Immutable Correction History ({activeCorrectionRecord.correctionHistory?.length || 0})
                </span>
              </div>
              {(!activeCorrectionRecord.correctionHistory ||
                activeCorrectionRecord.correctionHistory.length === 0) ? (
                <p className="text-[11px] text-[#262626]/60">
                  No corrections have been applied to this record yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {activeCorrectionRecord.correctionHistory.map((entry) => (
                    <div
                      key={entry.correctionId}
                      className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] text-[11px] space-y-1"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 font-semibold">
                        <span className="font-mono text-[#782F40]">
                          {entry.correctionId} · Orig ID: {entry.originalContributionId}
                        </span>
                        <span>{entry.correctionTimestamp.slice(0, 19).replace('T', ' ')}</span>
                      </div>
                      <div>
                        <strong>Actor:</strong> {entry.authorisedActorReference} ·{' '}
                        <strong>Status:</strong> {entry.previousStatus} → {entry.updatedStatus}
                      </div>
                      <div>
                        <strong>Reason:</strong> {entry.correctionReason}
                      </div>
                      <div className="text-[10px] font-mono text-[#262626]/75">
                        Changed Fields:{' '}
                        {entry.correctedFields
                          .map(
                            (f) =>
                              `${f.fieldName}: "${f.previousValue}" → "${f.updatedValue}"`
                          )
                          .join(' | ')}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
