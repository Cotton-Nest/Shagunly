import React, { useMemo, useState } from 'react';
import {
  Users,
  Calendar,
  Plus,
  Trash2,
  Edit3,
  Copy,
  MessageCircle,
  Upload,
  Download,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  Search,
  FolderPlus,
  Archive,
  Globe,
  ShieldCheck,
  X,
  ArrowRight,
  Info,
} from 'lucide-react';
import { useTenant } from '../context/TenantContext';
import {
  CELEBRATION_CATEGORIES,
  CelebrationCategorySlug,
  ManagedCelebrationGuest,
  evaluateSmartCapacityUpgradeAdvisor,
  formatPaiseToInrDisplay,
  getGuestInvitedAttendees,
  normalizeGuestRecord,
  normalizeGuestRsvpForDisplay,
} from '../data/membershipArchitecture';
import {
  analyzeGuestCsvImport,
  exportGuestsToSafeCsv,
  generateSampleGuestCsv,
  ParsedGuestCsvAnalysis,
} from '../utils/guestCsvEngine';
import {
  buildGuestSpecificRsvpUrl,
  computeGuestRsvpAnalytics,
} from '../utils/phase3QuotaEngine';
import {
  interpolateReminderTemplate,
  buildManualWhatsAppShareUrl,
  buildPersonalizedGuestInvitationSharePackage,
  type GuestReminderCategoryKey,
  type SupportedLanguageCode,
} from '../utils/phase5EngagementEngine';
import { UpgradeToPublishModal } from './UpgradeToPublishModal';
import type { DemoWeddingData } from '../data/shagunlyData';

interface GuestEventManagerPanelProps {
  onNotify: (msg: string) => void;
  onNavigatePricing?: () => void;
  onOpenPublicCelebration?: (slug: string) => void;
}

const PAGE_SIZE = 20;

export const GuestEventManagerPanel: React.FC<GuestEventManagerPanelProps> = ({
  onNotify,
  onNavigatePricing,
  onOpenPublicCelebration,
}) => {
  const {
    activeWedding,
    activeMembership,
    activeAccountUsageSummary,
    activeHostCelebrations,
    membershipPlans,
    addOnPackages,
    upgradePolicy,
    setActiveWeddingById,
    publishWeddingChanges,
    createIndependentCelebration,
    archiveCelebration,
    deleteCelebration,
    addCelebrationCeremony,
    removeCelebrationCeremony,
    addManagedGuest,
    updateManagedGuest,
    bulkImportManagedGuests,
    updateManagedGuestRsvp,
    markGuestInvitationSharedManual,
    removeManagedGuest,
    getGuestGroupsForWedding,
    addCustomGuestGroup,
    removeCustomGuestGroup,
    reminderTemplates,
  } = useTenant();

  const weddingId = activeWedding.id || 'wedding_aarav_ananya';
  const summary = activeAccountUsageSummary;
  const guestGroups = getGuestGroupsForWedding(weddingId);
  const rawGuests = activeWedding.managedGuests || [];
  const normalizedGuests = useMemo(
    () => rawGuests.map((g) => normalizeGuestRecord(g, summary.ownerUserId)),
    [rawGuests, summary.ownerUserId]
  );
  const ceremonies = activeWedding.events || [];
  const analytics = useMemo(
    () => computeGuestRsvpAnalytics(normalizedGuests, ceremonies),
    [normalizedGuests, ceremonies]
  );

  // Filters & pagination
  const [searchQuery, setSearchQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState('all');
  const [ceremonyFilter, setCeremonyFilter] = useState('all');
  const [rsvpFilter, setRsvpFilter] = useState('all');
  const [invFilter, setInvFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [showAnalyticsBreakdown, setShowAnalyticsBreakdown] = useState(false);

  // Add / Edit Guest form state
  const [editingGuestId, setEditingGuestId] = useState<string | null>(null);
  const [guestName, setGuestName] = useState('');
  const [guestMobile, setGuestMobile] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestGroup, setGuestGroup] = useState<string>('Family');
  const [guestInvitedCount, setGuestInvitedCount] = useState<number>(2);
  const [guestInvStatus, setGuestInvStatus] = useState<'draft_uninvited' | 'link_generated'>(
    'link_generated'
  );
  const [guestSelectedCeremonies, setGuestSelectedCeremonies] = useState<string[]>(() =>
    ceremonies.slice(0, 1).map((c) => c.title)
  );
  const [guestNotes, setGuestNotes] = useState('');

  // Custom group state
  const [newGroupInput, setNewGroupInput] = useState('');

  // Independent celebration creation state
  const [showNewCelForm, setShowNewCelForm] = useState(false);
  const [newCelTitle, setNewCelTitle] = useState('');
  const [newCelCategory, setNewCelCategory] = useState<CelebrationCategorySlug>('birthday');
  const [newCelDate, setNewCelDate] = useState('15 December 2026');
  const [newCelCity, setNewCelCity] = useState('Jaipur');
  const [newCelVenue, setNewCelVenue] = useState('Family Residence Lawn');
  const [newCelStatus, setNewCelStatus] = useState<'draft' | 'published'>('draft');

  // Ceremony schedule add form
  const [showNewCeremonyForm, setShowNewCeremonyForm] = useState(false);
  const [cerTitle, setCerTitle] = useState('');
  const [cerDateTime, setCerDateTime] = useState('18 Feb 2027 · 7:00 PM');
  const [cerVenue, setCerVenue] = useState('');
  const [cerDressCode, setCerDressCode] = useState('Festive Traditional');

  // CSV Modal
  const [csvModalOpen, setCsvModalOpen] = useState(false);
  const [csvText, setCsvText] = useState('');
  const [csvAnalysis, setCsvAnalysis] = useState<ParsedGuestCsvAnalysis | null>(null);

  // Intelligent Upgrade Advisor Modal
  const [advisorOpen, setAdvisorOpen] = useState(false);
  const [advisorExtraGuests, setAdvisorExtraGuests] = useState<number>(25);
  const [advisorExtraCelebrations, setAdvisorExtraCelebrations] = useState<number>(0);
  const [upgradePublishTarget, setUpgradePublishTarget] = useState<DemoWeddingData | null>(null);
  const [upgradePublishReason, setUpgradePublishReason] = useState<string | undefined>(undefined);

  // Phase 5: Guest Reminders Studio State
  const [selectedReminderCategory, setSelectedReminderCategory] =
    useState<GuestReminderCategoryKey>('pending_rsvp');
  const [reminderLanguage, setReminderLanguage] = useState<SupportedLanguageCode>('en');
  const [reminderTargetGuestId, setReminderTargetGuestId] = useState<string>('first');
  const [reminderCeremonyTitle, setReminderCeremonyTitle] = useState<string>('');
  const [customReminderOverride, setCustomReminderOverride] = useState<string>('');

  const canUseCsvImport = activeMembership.tierOrder >= (upgradePolicy.csvImportMinTier ?? 1);
  const canCreateCustomGroups =
    activeMembership.tierOrder >= (upgradePolicy.customGuestGroupsMinTier ?? 0);

  // Filtered guests
  const filteredGuests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return normalizedGuests.filter((g) => {
      if (groupFilter !== 'all' && (g.groupName || g.sideOrGroup) !== groupFilter) return false;
      if (
        ceremonyFilter !== 'all' &&
        !(g.assignedEvents || []).includes(ceremonyFilter)
      ) {
        return false;
      }
      const rsvp = normalizeGuestRsvpForDisplay(g.rsvpStatus);
      if (rsvpFilter !== 'all' && rsvp !== rsvpFilter) return false;
      const inv = g.invitationStatus || 'link_generated';
      if (invFilter !== 'all' && inv !== invFilter) return false;
      if (q) {
        const hay = `${g.name || g.fullName} ${g.mobileNumber || ''} ${g.email || ''} ${
          g.groupName || ''
        }`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [normalizedGuests, groupFilter, ceremonyFilter, rsvpFilter, invFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredGuests.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedGuests = filteredGuests.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const advisorResult = useMemo(
    () =>
      evaluateSmartCapacityUpgradeAdvisor({
        currentMembership: activeMembership,
        currentGuestsUsed: summary.guestsUsed,
        currentCelebrationsUsed: summary.celebrationsUsed,
        neededExtraGuests: advisorExtraGuests,
        neededExtraCelebrations: advisorExtraCelebrations,
        plans: membershipPlans,
        addOns: addOnPackages,
        upgradePolicy,
      }),
    [
      activeMembership,
      summary.guestsUsed,
      summary.celebrationsUsed,
      advisorExtraGuests,
      advisorExtraCelebrations,
      membershipPlans,
      addOnPackages,
      upgradePolicy,
    ]
  );

  const resetGuestForm = () => {
    setEditingGuestId(null);
    setGuestName('');
    setGuestMobile('');
    setGuestEmail('');
    setGuestGroup('Family');
    setGuestInvitedCount(2);
    setGuestInvStatus('link_generated');
    setGuestSelectedCeremonies(ceremonies.slice(0, 1).map((c) => c.title));
    setGuestNotes('');
  };

  const handleEditGuest = (g: ManagedCelebrationGuest) => {
    setEditingGuestId(g.id);
    setGuestName(g.name || g.fullName || '');
    setGuestMobile(g.mobileNumber || '');
    setGuestEmail(g.email || '');
    setGuestGroup(g.groupName || g.sideOrGroup || 'Family');
    setGuestInvitedCount(getGuestInvitedAttendees(g));
    setGuestInvStatus(g.invitationStatus === 'draft_uninvited' ? 'draft_uninvited' : 'link_generated');
    setGuestSelectedCeremonies(
      g.assignedEvents && g.assignedEvents.length > 0
        ? g.assignedEvents
        : ceremonies.slice(0, 1).map((c) => c.title)
    );
    setGuestNotes(g.privateNotes || '');
  };

  const handleGuestFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestName.trim()) return;
    const assignedEvents =
      guestSelectedCeremonies.length > 0
        ? guestSelectedCeremonies
        : ceremonies.slice(0, 1).map((c) => c.title) || ['Main Celebration'];

    if (editingGuestId) {
      const res = updateManagedGuest(weddingId, editingGuestId, {
        name: guestName.trim(),
        fullName: guestName.trim(),
        mobileNumber: guestMobile.trim(),
        email: guestEmail.trim(),
        phoneOrEmail: guestMobile.trim() || guestEmail.trim(),
        groupName: guestGroup,
        sideOrGroup: guestGroup,
        invitedAttendees: Math.max(1, Math.floor(Number(guestInvitedCount) || 1)),
        guestCount: Math.max(1, Math.floor(Number(guestInvitedCount) || 1)),
        assignedEvents,
        invitedEvents: assignedEvents,
        invitationStatus: guestInvStatus,
        privateNotes: guestNotes.trim(),
      });
      if (!res.success) {
        onNotify(res.error || 'Could not update guest.');
        return;
      }
      resetGuestForm();
      onNotify(`Updated guest "${res.guest?.name}".`);
      return;
    }

    const res = addManagedGuest(weddingId, {
      name: guestName.trim(),
      fullName: guestName.trim(),
      mobileNumber: guestMobile.trim(),
      email: guestEmail.trim(),
      phoneOrEmail: guestMobile.trim() || guestEmail.trim(),
      groupName: guestGroup,
      sideOrGroup: guestGroup,
      invitationStatus: guestInvStatus,
      rsvpStatus: 'awaiting_response',
      guestCount: Math.max(1, Math.floor(Number(guestInvitedCount) || 1)),
      invitedAttendees: Math.max(1, Math.floor(Number(guestInvitedCount) || 1)),
      assignedEvents,
      invitedEvents: assignedEvents,
      privateNotes: guestNotes.trim(),
    });
    if (!res.success) {
      onNotify(res.error || 'Guest limit reached.');
      setAdvisorExtraGuests(Math.max(10, guestInvitedCount));
      setAdvisorOpen(true);
      return;
    }
    resetGuestForm();
    onNotify(
      `Added "${res.guest?.name}" (${getGuestInvitedAttendees(res.guest!)} attendee(s)) with private RSVP link.`
    );
  };

  const handleAnalyzeCsv = (raw: string) => {
    setCsvText(raw);
    if (!raw.trim()) {
      setCsvAnalysis(null);
      return;
    }
    const result = analyzeGuestCsvImport(raw, normalizedGuests, summary.guestsRemaining);
    setCsvAnalysis(result);
  };

  const handleCsvFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      handleAnalyzeCsv(content);
    };
    reader.readAsText(file);
  };

  const handleToggleCsvRow = (rowNumber: number) => {
    if (!csvAnalysis) return;
    const updatedRows = csvAnalysis.rows.map((r) =>
      r.rowNumber === rowNumber && r.isValid && !r.isDuplicate
        ? { ...r, selectedForImport: !r.selectedForImport }
        : r
    );
    setCsvAnalysis({ ...csvAnalysis, rows: updatedRows });
  };

  const handleCommitCsvImport = () => {
    if (!csvAnalysis) return;
    const res = bulkImportManagedGuests(weddingId, csvAnalysis.rows);
    if (!res.success) {
      onNotify(res.error || 'CSV import failed.');
      if (res.skippedOverQuotaCount > 0) {
        setAdvisorExtraGuests(
          Math.max(25, csvAnalysis.totalRequiredAttendees - summary.guestsRemaining)
        );
        setAdvisorOpen(true);
      }
      return;
    }
    onNotify(
      `Imported ${res.importedCount} guest group(s). Skipped ${res.skippedDuplicatesCount} duplicate(s) and ${res.skippedOverQuotaCount} over-quota row(s).`
    );
    setCsvModalOpen(false);
    setCsvText('');
    setCsvAnalysis(null);
  };

  const triggerDownloadTextFile = (filename: string, content: string, mime = 'text/csv;charset=utf-8;') => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleCreateCelebrationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCelTitle.trim()) return;
    const res = createIndependentCelebration({
      coupleNames: newCelTitle.trim(),
      partnerOne: newCelTitle.trim().split('&')[0]?.trim() || newCelTitle.trim(),
      partnerTwo: newCelTitle.trim().split('&')[1]?.trim() || '',
      celebrationCategory: newCelCategory,
      weddingDate: newCelDate.trim() || '15 December 2026',
      city: newCelCity.trim() || 'Jaipur',
      venue: newCelVenue.trim() || 'Family Venue',
      targetStatus: newCelStatus,
      ownerUserId: summary.ownerUserId,
      ownerEmail: activeWedding.ownerEmail,
    });
    if (!res.success) {
      onNotify(res.error || 'Could not create celebration.');
      setAdvisorExtraCelebrations(1);
      setAdvisorExtraGuests(0);
      setAdvisorOpen(true);
      return;
    }
    setShowNewCelForm(false);
    setNewCelTitle('');
    onNotify(
      `Created ${newCelStatus === 'published' ? 'published' : 'draft'} celebration "${res.celebration?.coupleNames}".`
    );
  };

  const handleAddCeremonySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cerTitle.trim()) return;
    const parts = cerDateTime.split('·').map((s) => s.trim());
    const res = addCelebrationCeremony(weddingId, {
      title: cerTitle.trim(),
      date: parts[0] || activeWedding.weddingDate || '18 Feb 2027',
      time: parts[1] || '7:00 PM Onwards',
      venue: cerVenue.trim() || activeWedding.venue || 'Main Venue',
      dressCode: cerDressCode.trim() || 'Festive Indian',
      description: 'Celebration ceremony schedule entry.',
    });
    if (!res.success) {
      onNotify(res.error || 'Could not add ceremony.');
      return;
    }
    setCerTitle('');
    setCerVenue('');
    setShowNewCeremonyForm(false);
    onNotify('Added internal ceremony to celebration schedule (0 celebration allowance consumed).');
  };

  const activeThresholdBanner =
    summary.guestAlertThreshold === 100 || summary.celebrationAlertThreshold === 100
      ? {
          level: 100 as const,
          tone: 'bg-rose-50 border-rose-300 text-rose-950',
          title: '100% Allowance Reached',
          body:
            summary.guestAlertThreshold === 100
              ? `All ${summary.totalGuestAllowance} shared guest slots are used.`
              : `All ${summary.totalCelebrationAllowance} independent celebration slots are used.`,
        }
      : summary.guestAlertThreshold === 90 || summary.celebrationAlertThreshold === 90
      ? {
          level: 90 as const,
          tone: 'bg-amber-50 border-amber-300 text-amber-950',
          title: '90% Capacity Alert',
          body: `${summary.guestsRemaining} guest slot(s) and ${summary.celebrationsRemaining} celebration slot(s) remaining.`,
        }
      : summary.guestAlertThreshold === 80 || summary.celebrationAlertThreshold === 80
      ? {
          level: 80 as const,
          tone: 'bg-amber-50/70 border-amber-200 text-amber-900',
          title: '80% Capacity Notice',
          body: `${summary.guestsUsed}/${summary.totalGuestAllowance} guest slots and ${summary.celebrationsUsed}/${summary.totalCelebrationAllowance} celebration slots used.`,
        }
      : null;

  return (
    <div className="space-y-6">
      {/* =====================================================================
          SECTION 1: ACCOUNT-LEVEL USAGE DASHBOARD (SHARED ACROSS CELEBRATIONS)
      ===================================================================== */}
      <div className="bg-white rounded-2xl border border-[#E4D5C3] p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#782F40]">
              Shared Host Membership &amp; Usage Meter · {summary.activeMembershipName} (v{summary.planVersion})
            </span>
            <h2 className="font-serif-luxury text-3xl font-bold text-[#262626] mt-0.5">
              Account Allowance, Celebrations &amp; Guest Ledger
            </h2>
            <p className="text-xs text-[#262626]/70 mt-0.5">
              Activated {new Date(summary.activationDateIso).toLocaleDateString('en-IN')} · Expires{' '}
              {new Date(summary.expiryDateIso).toLocaleDateString('en-IN')} (
              <strong>{summary.remainingValidityDays} days remaining</strong>)
              {summary.purchasedAddOnsCount > 0 &&
                ` · Includes +${summary.purchasedAddOnGuests} Add-On Guests, +${summary.purchasedAddOnCelebrations} Add-On Celebrations, +${summary.purchasedAddOnValidityDays}d Validity`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setAdvisorExtraGuests(25);
                setAdvisorExtraCelebrations(0);
                setAdvisorOpen(true);
              }}
              className="px-4 py-2 rounded-lg bg-[#FAF7F2] hover:bg-[#E4D5C3]/40 border border-[#E4D5C3] text-xs font-semibold text-[#782F40] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Upgrade vs. Add-On Advisor</span>
            </button>
            {onNavigatePricing && (
              <button
                type="button"
                onClick={onNavigatePricing}
                className="px-4 py-2 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#E4D5C3]" />
                <span>Upgrade / Add Capacity</span>
              </button>
            )}
          </div>
        </div>

        {/* Threshold Notification Banner (80%, 90%, 100%) */}
        {activeThresholdBanner && (
          <div
            className={`p-3.5 rounded-xl border text-xs flex flex-wrap items-center justify-between gap-3 ${activeThresholdBanner.tone}`}
          >
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <strong>{activeThresholdBanner.title}:</strong> {activeThresholdBanner.body}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setAdvisorOpen(true)}
              className="px-3 py-1.5 rounded-lg bg-white border border-current/30 text-xs font-bold cursor-pointer"
            >
              Compare Upgrade vs. Add-Ons →
            </button>
          </div>
        )}

        {/* Usage Progress Meters */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#262626]/75 inline-flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-[#782F40]" />
                <span>Shared Guest Allowance</span>
              </span>
              <span className="font-bold text-[#782F40] tabular-nums">
                {summary.guestsUsed} / {summary.totalGuestAllowance}
              </span>
            </div>
            <div className="w-full h-2 bg-[#E4D5C3] rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${
                  summary.guestUtilizationPct >= 100
                    ? 'bg-rose-700'
                    : summary.guestUtilizationPct >= 80
                    ? 'bg-amber-600'
                    : 'bg-[#782F40]'
                }`}
                style={{ width: `${summary.guestUtilizationPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-[#262626]/70">
              <span>{summary.guestsRemaining} attendee slot(s) remaining</span>
              {summary.consumedDeletedInvitedAttendees > 0 && (
                <span title="Invited guests deleted later still count toward consumed allowance.">
                  {summary.consumedDeletedInvitedAttendees} deleted locked
                </span>
              )}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#262626]/75 inline-flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-[#782F40]" />
                <span>Independent Celebrations</span>
              </span>
              <span className="font-bold text-[#782F40] tabular-nums">
                {summary.celebrationsUsed} / {summary.totalCelebrationAllowance}
              </span>
            </div>
            <div className="w-full h-2 bg-[#E4D5C3] rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${
                  summary.celebrationUtilizationPct >= 100 ? 'bg-rose-700' : 'bg-[#782F40]'
                }`}
                style={{ width: `${summary.celebrationUtilizationPct}%` }}
              />
            </div>
            <div className="text-[11px] text-[#262626]/70">
              {summary.celebrationsRemaining} slot(s) left · {summary.activePublishedCelebrationsCount}{' '}
              live · {summary.draftCelebrationsCount}/{summary.draftCelebrationsLimit} drafts
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#262626]/75 inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#782F40]" />
                <span>Ceremonies in This Celebration</span>
              </span>
              <span className="font-bold text-[#782F40] tabular-nums">
                {ceremonies.length} / {summary.scheduleEntriesLimit}
              </span>
            </div>
            <div className="w-full h-2 bg-[#E4D5C3] rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-700 rounded-full"
                style={{
                  width: `${Math.min(
                    100,
                    Math.round((ceremonies.length / Math.max(1, summary.scheduleEntriesLimit)) * 100)
                  )}%`,
                }}
              />
            </div>
            <div className="text-[11px] text-emerald-900 font-medium">
              Internal ceremonies do not consume celebration allowance.
            </div>
          </div>
        </div>
      </div>

      {/* =====================================================================
          SECTION 2: CELEBRATION WORKSPACE SWITCHER & INTERNAL CEREMONY SCHEDULE
      ===================================================================== */}
      <div className="bg-white rounded-2xl border border-[#E4D5C3] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-xs font-semibold text-[#782F40]">
              Celebration vs. Internal Ceremony Schedule
            </span>
            <h3 className="font-serif-luxury text-2xl font-bold text-[#262626]">
              Your Celebrations ({activeHostCelebrations.length}) &amp; Ceremonies
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowNewCelForm((p) => !p)}
              className="px-3.5 py-2 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Independent Celebration</span>
            </button>
            <button
              type="button"
              onClick={() => setShowNewCeremonyForm((p) => !p)}
              className="px-3.5 py-2 rounded-lg bg-[#FAF7F2] hover:bg-[#E4D5C3]/40 border border-[#E4D5C3] text-xs font-semibold text-[#782F40] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Add Internal Ceremony</span>
            </button>
          </div>
        </div>

        {/* Explainer note */}
        <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] text-xs text-[#262626]/80 flex items-start gap-2.5">
          <Info className="w-4 h-4 text-[#782F40] shrink-0 mt-0.5" />
          <div>
            <strong>How Allowances Work:</strong> An <strong>Independent Celebration</strong> (e.g.,
            Wedding Website, Engagement, Housewarming, Birthday) consumes{' '}
            <strong>1 Celebration slot</strong> on first publish (archiving or deleting later never
            restores that slot). Adding <strong>Internal Ceremonies</strong> inside a celebration
            (Haldi, Mehendi, Sangeet, Baraat, Reception) is covered up to{' '}
            {summary.scheduleEntriesLimit} entries at no extra celebration quota cost.
          </div>
        </div>

        {/* Host Celebrations Switcher Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {activeHostCelebrations.map((cel) => {
            const isActive = cel.id === weddingId;
            const celGuestsCount = (cel.managedGuests || []).reduce(
              (acc, g) => acc + getGuestInvitedAttendees(g),
              0
            );
            const isArchived = Boolean(cel.archivedAtIso) || cel.publicationStatus === 'unpublished';
            const isDraft = cel.publicationStatus === 'draft';
            return (
              <div
                key={cel.id}
                className={`p-4 rounded-xl border transition-all space-y-2.5 ${
                  isActive
                    ? 'bg-[#FAF7F2] border-2 border-[#782F40]'
                    : 'bg-white border-[#E4D5C3]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#262626] truncate">
                      {cel.coupleNames}
                    </div>
                    <div className="text-[11px] text-[#262626]/65 font-mono truncate">
                      /w/{cel.slug} · {cel.weddingDate}
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                      isArchived
                        ? 'bg-slate-200 text-slate-800'
                        : isDraft
                        ? 'bg-amber-100 text-amber-900'
                        : 'bg-emerald-100 text-emerald-900'
                    }`}
                  >
                    {isArchived ? 'Archived' : isDraft ? 'Draft' : 'Published'}
                  </span>
                </div>

                <div className="text-[11px] text-[#262626]/75 tabular-nums">
                  {celGuestsCount} invited guest(s) · {(cel.events || []).length} ceremonies
                </div>

                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  {!isActive && cel.id && (
                    <button
                      type="button"
                      onClick={() => setActiveWeddingById(cel.id!)}
                      className="px-2.5 py-1 rounded bg-[#782F40] text-white text-[11px] font-semibold cursor-pointer"
                    >
                      Manage Guests
                    </button>
                  )}
                  {isDraft && cel.id && (
                    <button
                      type="button"
                      onClick={() => {
                        const res = publishWeddingChanges(cel.id!);
                        if (!res.success && res.requiresUpgrade) {
                          setUpgradePublishReason(res.error);
                          setUpgradePublishTarget(cel);
                        }
                        onNotify(
                          res.success
                            ? `Published "${cel.coupleNames}" (1 Website Publication Credit consumed).`
                            : res.error || 'Cannot publish celebration.'
                        );
                      }}
                      className="px-2.5 py-1 rounded bg-emerald-700 text-white text-[11px] font-semibold cursor-pointer"
                    >
                      Publish Now
                    </button>
                  )}
                  {!isDraft && !isArchived && cel.id && (
                    <button
                      type="button"
                      onClick={() => {
                        const res = archiveCelebration(cel.id!);
                        onNotify(
                          res.success
                            ? `Archived "${cel.coupleNames}". Consumed celebration allowance remains locked.`
                            : res.error || 'Could not archive.'
                        );
                      }}
                      className="px-2.5 py-1 rounded bg-white border border-[#E4D5C3] text-[11px] font-semibold text-[#262626] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Archive className="w-3 h-3" />
                      <span>Archive</span>
                    </button>
                  )}
                  {activeHostCelebrations.length > 1 && cel.id && (
                    <button
                      type="button"
                      onClick={() => {
                        const res = deleteCelebration(cel.id!);
                        onNotify(
                          res.success
                            ? `Deleted "${cel.coupleNames}". Consumed allowance is not restored.`
                            : res.error || 'Could not delete celebration.'
                        );
                      }}
                      className="px-2.5 py-1 rounded bg-white border border-rose-200 text-[11px] font-semibold text-rose-700 cursor-pointer"
                    >
                      Delete
                    </button>
                  )}
                  {onOpenPublicCelebration && !isDraft && !isArchived && (
                    <button
                      type="button"
                      onClick={() => onOpenPublicCelebration(cel.slug)}
                      className="px-2.5 py-1 rounded bg-white border border-[#E4D5C3] text-[11px] font-semibold text-[#782F40] cursor-pointer"
                    >
                      View Page
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Create New Independent Celebration Form */}
        {showNewCelForm && (
          <form
            onSubmit={handleCreateCelebrationSubmit}
            className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs"
          >
            <div>
              <label className="block font-semibold mb-1">Celebration / Honoree Title *</label>
              <input
                type="text"
                required
                value={newCelTitle}
                onChange={(e) => setNewCelTitle(e.target.value)}
                placeholder="e.g., Meera's 25th Anniversary"
                className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3]"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Celebration Category</label>
              <select
                value={newCelCategory}
                onChange={(e) => setNewCelCategory(e.target.value as CelebrationCategorySlug)}
                className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3]"
              >
                {CELEBRATION_CATEGORIES.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Initial Status</label>
              <select
                value={newCelStatus}
                onChange={(e) => setNewCelStatus(e.target.value as 'draft' | 'published')}
                className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3]"
              >
                <option value="draft">Unpublished Draft (0 Slots Used Until Published)</option>
                <option value="published">Publish Immediately (Uses 1 Celebration Slot)</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Date</label>
              <input
                type="text"
                value={newCelDate}
                onChange={(e) => setNewCelDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3]"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">City</label>
              <input
                type="text"
                value={newCelCity}
                onChange={(e) => setNewCelCity(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3]"
              />
            </div>
            <div className="flex items-end gap-2">
              <button
                type="submit"
                className="flex-1 py-2 px-4 rounded-lg bg-[#782F40] text-white font-semibold cursor-pointer"
              >
                Create Celebration
              </button>
              <button
                type="button"
                onClick={() => setShowNewCelForm(false)}
                className="py-2 px-3 rounded-lg bg-white border border-[#E4D5C3] font-semibold cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Internal Ceremony Schedule List & Add Form */}
        <div className="pt-2 border-t border-[#E4D5C3] space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-[#782F40]">
            Ceremonies Inside “{activeWedding.coupleNames}” ({ceremonies.length}/
            {summary.scheduleEntriesLimit})
          </div>
          <div className="flex flex-wrap gap-2">
            {ceremonies.map((ev) => (
              <div
                key={ev.id}
                className="px-3 py-2 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] text-xs flex items-center gap-2.5"
              >
                <div>
                  <div className="font-bold text-[#262626]">{ev.title}</div>
                  <div className="text-[11px] text-[#262626]/65">
                    {ev.date} · {ev.time} · {ev.venue}
                  </div>
                </div>
                {ceremonies.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeCelebrationCeremony(weddingId, ev.id)}
                    className="p-1 rounded text-rose-700 hover:bg-rose-50 cursor-pointer"
                    title="Remove ceremony"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {showNewCeremonyForm && (
            <form
              onSubmit={handleAddCeremonySubmit}
              className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs items-end"
            >
              <div>
                <label className="block font-semibold mb-1">Ceremony Title *</label>
                <input
                  type="text"
                  required
                  value={cerTitle}
                  onChange={(e) => setCerTitle(e.target.value)}
                  placeholder="e.g., Haldi Morning"
                  className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Date &amp; Time</label>
                <input
                  type="text"
                  value={cerDateTime}
                  onChange={(e) => setCerDateTime(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Venue</label>
                <input
                  type="text"
                  value={cerVenue}
                  onChange={(e) => setCerVenue(e.target.value)}
                  placeholder={activeWedding.venue}
                  className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3]"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex-1 py-2 px-3 rounded-lg bg-[#782F40] text-white font-semibold cursor-pointer"
                >
                  Save Ceremony
                </button>
                <button
                  type="button"
                  onClick={() => setShowNewCeremonyForm(false)}
                  className="py-2 px-3 rounded-lg bg-white border border-[#E4D5C3] font-semibold cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* =====================================================================
          SECTION 3: GUEST LIST, RSVP ANALYTICS, GROUPS & BULK CSV TOOLS
      ===================================================================== */}
      <div className="bg-white rounded-2xl border border-[#E4D5C3] p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-xs font-semibold text-[#782F40]">
              Guest List, Custom Groups &amp; Privacy-Protected RSVP Tracker
            </span>
            <h3 className="font-serif-luxury text-3xl font-bold text-[#262626]">
              Guests for {activeWedding.coupleNames} ({analytics.totalInvitedAttendees} Attendees /{' '}
              {analytics.totalGuestCards} Entries)
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setCsvModalOpen(true)}
              className="px-3.5 py-2 rounded-lg bg-[#FAF7F2] hover:bg-[#E4D5C3]/40 border border-[#E4D5C3] text-xs font-semibold text-[#782F40] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>CSV Bulk Import</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const safeCsv = exportGuestsToSafeCsv(normalizedGuests);
                triggerDownloadTextFile(
                  `${activeWedding.slug || 'celebration'}-guests-safe.csv`,
                  safeCsv
                );
                onNotify('Exported guest list as formula-safe CSV.');
              }}
              className="px-3.5 py-2 rounded-lg bg-[#262626] hover:bg-black text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#B89A5E]" />
              <span>Export Safe CSV</span>
            </button>
          </div>
        </div>

        {/* RSVP Summary Analytics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3]">
            <div className="text-[11px] text-[#262626]/65">Invited Attendees</div>
            <div className="text-xl font-bold text-[#262626] tabular-nums">
              {analytics.totalInvitedAttendees}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
            <div className="text-[11px] text-emerald-900">Confirmed Attending</div>
            <div className="text-xl font-bold text-emerald-900 tabular-nums">
              {analytics.confirmedAttendeesCount}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
            <div className="text-[11px] text-amber-900">Tentative / Maybe</div>
            <div className="text-xl font-bold text-amber-900 tabular-nums">
              {analytics.maybeAttendeesCount}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200">
            <div className="text-[11px] text-rose-900">Declined</div>
            <div className="text-xl font-bold text-rose-900 tabular-nums">
              {analytics.declinedAttendeesCount}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-[11px] text-slate-700">Awaiting Response</div>
            <div className="text-xl font-bold text-slate-900 tabular-nums">
              {analytics.awaitingAttendeesCount}
            </div>
          </div>
        </div>

        <div>
          <button
            type="button"
            onClick={() => setShowAnalyticsBreakdown((p) => !p)}
            className="text-xs font-semibold text-[#782F40] underline cursor-pointer"
          >
            {showAnalyticsBreakdown
              ? 'Hide Group & Ceremony Headcount Breakdown'
              : 'Show Group-wise & Ceremony-wise Headcount Breakdown'}
          </button>

          {showAnalyticsBreakdown && (
            <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-2">
                <div className="font-bold text-[#782F40]">Group-Wise Breakdown</div>
                {analytics.byGroup.map((row) => (
                  <div
                    key={row.groupName}
                    className="flex items-center justify-between border-b border-[#E4D5C3]/60 pb-1"
                  >
                    <span className="font-medium">{row.groupName}</span>
                    <span className="tabular-nums text-[#262626]/80">
                      {row.attendingAttendees} attending / {row.invitedAttendees} invited ({row.cardsCount} cards)
                    </span>
                  </div>
                ))}
              </div>
              <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-2">
                <div className="font-bold text-[#782F40]">Ceremony-Wise Headcount</div>
                {analytics.byCeremony.map((row) => (
                  <div
                    key={row.ceremonyTitle}
                    className="flex items-center justify-between border-b border-[#E4D5C3]/60 pb-1"
                  >
                    <span className="font-medium">{row.ceremonyTitle}</span>
                    <span className="tabular-nums text-[#262626]/80">
                      {row.attendingAttendees} confirmed / {row.invitedAttendees} invited
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Add / Edit Guest Form */}
        <form
          onSubmit={handleGuestFormSubmit}
          className="p-5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-4 text-xs"
        >
          <div className="flex items-center justify-between">
            <div className="font-bold text-sm text-[#782F40]">
              {editingGuestId ? 'Edit Guest Entry' : '+ Add New Guest / Family Invitation'}
            </div>
            {editingGuestId && (
              <button
                type="button"
                onClick={resetGuestForm}
                className="text-xs text-[#782F40] underline cursor-pointer"
              >
                Cancel Edit
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block font-semibold mb-1">Guest / Family Name *</label>
              <input
                type="text"
                required
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="e.g., Vikram & Anjali Mehta"
                className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3]"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Mobile Number (Private)</label>
              <input
                type="text"
                value={guestMobile}
                onChange={(e) => setGuestMobile(e.target.value)}
                placeholder="+91 98201 44556"
                className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3]"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Email (Optional, Private)</label>
              <input
                type="email"
                value={guestEmail}
                onChange={(e) => setGuestEmail(e.target.value)}
                placeholder="guest@example.com"
                className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3]"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-semibold mb-1">Group</label>
                <select
                  value={guestGroup}
                  onChange={(e) => setGuestGroup(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg bg-white border border-[#E4D5C3]"
                >
                  {guestGroups.map((grp) => (
                    <option key={grp.id} value={grp.name}>
                      {grp.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Attendees</label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={guestInvitedCount}
                  onChange={(e) => setGuestInvitedCount(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full px-2.5 py-2 rounded-lg bg-white border border-[#E4D5C3] tabular-nums"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 items-start">
            <div>
              <label className="block font-semibold mb-1">Assigned Ceremonies</label>
              <div className="flex flex-wrap gap-1.5">
                {ceremonies.map((c) => {
                  const checked = guestSelectedCeremonies.includes(c.title);
                  return (
                    <label
                      key={c.id}
                      className={`px-2.5 py-1 rounded-lg border cursor-pointer inline-flex items-center gap-1.5 ${
                        checked
                          ? 'bg-[#782F40] text-white border-[#782F40]'
                          : 'bg-white text-[#262626] border-[#E4D5C3]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setGuestSelectedCeremonies((prev) =>
                            prev.includes(c.title)
                              ? prev.filter((item) => item !== c.title)
                              : [...prev, c.title]
                          )
                        }
                        className="sr-only"
                      />
                      <span>{c.title}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block font-semibold mb-1">Invitation State</label>
              <select
                value={guestInvStatus}
                onChange={(e) =>
                  setGuestInvStatus(e.target.value as 'draft_uninvited' | 'link_generated')
                }
                className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3]"
              >
                <option value="link_generated">
                  RSVP Link Ready (Locks Quota Upon Invite)
                </option>
                <option value="draft_uninvited">
                  Uninvited Draft (Restorable Before Sending)
                </option>
              </select>
            </div>

            <div className="flex items-end gap-2">
              <div className="flex-1">
                <label className="block font-semibold mb-1">Private Host Notes</label>
                <input
                  type="text"
                  value={guestNotes}
                  onChange={(e) => setGuestNotes(e.target.value)}
                  placeholder="Dietary or seating notes (never shown publicly)"
                  className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3]"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white font-semibold cursor-pointer shrink-0"
              >
                {editingGuestId ? 'Update Guest' : '+ Add Guest'}
              </button>
            </div>
          </div>
        </form>

        {/* Custom Guest Groups Row */}
        {canCreateCustomGroups && (
          <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-semibold text-[#782F40] inline-flex items-center gap-1 mr-1">
                <FolderPlus className="w-3.5 h-3.5" />
                <span>Guest Groups:</span>
              </span>
              {guestGroups.map((grp) => (
                <span
                  key={grp.id}
                  className="px-2.5 py-1 rounded-lg bg-white border border-[#E4D5C3] text-[11px] font-medium inline-flex items-center gap-1.5"
                >
                  <span>{grp.name}</span>
                  {!grp.isDefault && (
                    <button
                      type="button"
                      onClick={() => removeCustomGuestGroup(weddingId, grp.id)}
                      className="text-rose-700 hover:text-rose-900 cursor-pointer"
                      title="Delete custom group"
                    >
                      ×
                    </button>
                  )}
                </span>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newGroupInput}
                onChange={(e) => setNewGroupInput(e.target.value)}
                placeholder="New custom group..."
                className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs w-40"
              />
              <button
                type="button"
                onClick={() => {
                  const res = addCustomGuestGroup(weddingId, newGroupInput);
                  if (!res.success) {
                    onNotify(res.error || 'Could not add custom group.');
                    return;
                  }
                  setNewGroupInput('');
                  onNotify(`Added custom guest group "${res.group?.name}".`);
                }}
                className="px-3 py-1.5 rounded-lg bg-[#782F40] text-white font-semibold cursor-pointer"
              >
                + Add Group
              </button>
            </div>
          </div>
        )}

        {/* Search & Filters Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs">
          <div className="relative lg:col-span-2">
            <Search className="w-3.5 h-3.5 text-[#262626]/50 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search guest name, phone, email..."
              className="w-full pl-8 pr-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3]"
            />
          </div>
          <select
            value={groupFilter}
            onChange={(e) => {
              setGroupFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3]"
          >
            <option value="all">All Groups</option>
            {guestGroups.map((grp) => (
              <option key={grp.id} value={grp.name}>
                {grp.name}
              </option>
            ))}
          </select>
          <select
            value={ceremonyFilter}
            onChange={(e) => {
              setCeremonyFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3]"
          >
            <option value="all">All Ceremonies</option>
            {ceremonies.map((c) => (
              <option key={c.id} value={c.title}>
                {c.title}
              </option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={rsvpFilter}
              onChange={(e) => {
                setRsvpFilter(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3]"
            >
              <option value="all">All RSVPs</option>
              <option value="awaiting_response">Awaiting</option>
              <option value="attending">Attending</option>
              <option value="maybe">Maybe</option>
              <option value="not_attending">Declined</option>
            </select>
            <select
              value={invFilter}
              onChange={(e) => {
                setInvFilter(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3]"
            >
              <option value="all">All Invites</option>
              <option value="draft_uninvited">Draft</option>
              <option value="link_generated">Link Ready</option>
              <option value="shared_manual">Shared</option>
            </select>
          </div>
        </div>

        {/* Manual Share Honesty Note */}
        <div className="text-[11px] text-[#262626]/65 flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-[#782F40] shrink-0" />
          <span>
            Each guest receives a unique, privacy-protected RSVP link (<code>/rsvp/&lt;token&gt;</code>)
            showing zero guest phone numbers or emails. WhatsApp sharing opens your device manually—automated WhatsApp delivery tracking is not used.
          </span>
        </div>

        {/* Paginated Guest Table / Cards */}
        <div className="space-y-2.5">
          {paginatedGuests.length === 0 ? (
            <div className="p-8 text-center rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] text-xs text-[#262626]/65">
              No matching guests found. Adjust your filters or add guests above.
            </div>
          ) : (
            paginatedGuests.map((g) => {
              const invited = getGuestInvitedAttendees(g);
              const normRsvp = normalizeGuestRsvpForDisplay(g.rsvpStatus);
              const invStatus = g.invitationStatus || 'link_generated';
              const rsvpUrl = g.rsvpToken ? buildGuestSpecificRsvpUrl(g.rsvpToken) : '';

              return (
                <div
                  key={g.id}
                  className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-[#262626]">
                        {g.name || g.fullName}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-white border border-[#E4D5C3] text-[11px] font-semibold text-[#782F40] tabular-nums">
                        {invited} {invited === 1 ? 'Seat' : 'Seats'}
                        {normRsvp === 'attending' && g.confirmedAttendees
                          ? ` · ${g.confirmedAttendees} Confirmed`
                          : ''}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-[#782F40]/10 text-[#782F40] text-[11px] font-semibold">
                        {g.groupName || g.sideOrGroup}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          invStatus === 'shared_manual'
                            ? 'bg-emerald-100 text-emerald-900'
                            : invStatus === 'draft_uninvited'
                            ? 'bg-slate-200 text-slate-800'
                            : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        {invStatus === 'shared_manual'
                          ? 'Shared Manually'
                          : invStatus === 'draft_uninvited'
                          ? 'Draft (Uninvited)'
                          : 'RSVP Link Ready'}
                      </span>
                    </div>
                    <div className="text-xs text-[#262626]/70">
                      {[g.mobileNumber, g.email].filter(Boolean).join(' · ') || 'No contact stored'} ·{' '}
                      Ceremonies: {(g.assignedEvents || ['Main Celebration']).join(', ')}
                    </div>
                    {g.privateNotes && (
                      <div className="text-[11px] text-[#262626]/60 italic">
                        Private Note: {g.privateNotes}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <select
                      value={normRsvp}
                      onChange={(e) => {
                        const next = e.target.value as ManagedCelebrationGuest['rsvpStatus'];
                        const res = updateManagedGuestRsvp(
                          weddingId,
                          g.id,
                          next,
                          next === 'attending' ? invited : 0
                        );
                        if (!res.success && res.error) onNotify(res.error);
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs font-semibold"
                    >
                      <option value="awaiting_response">Awaiting Response</option>
                      <option value="attending">Attending ✓</option>
                      <option value="maybe">Maybe</option>
                      <option value="not_attending">Declined</option>
                    </select>

                    {rsvpUrl && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            if (typeof navigator !== 'undefined' && navigator.clipboard) {
                              navigator.clipboard.writeText(rsvpUrl);
                              onNotify(`Copied personal RSVP link for ${g.name || g.fullName}!`);
                            }
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs font-semibold text-[#782F40] inline-flex items-center gap-1 cursor-pointer"
                          title="Copy unique guest RSVP link"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>RSVP Link</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            markGuestInvitationSharedManual(weddingId, g.id);
                            const pkg = buildPersonalizedGuestInvitationSharePackage({
                              guest: g,
                              wedding: activeWedding,
                              language: reminderLanguage,
                            });
                            const textToCopy =
                              reminderLanguage === 'hi'
                                ? pkg.personalizedMessageHi
                                : pkg.personalizedMessageEn;
                            if (typeof navigator !== 'undefined' && navigator.clipboard) {
                              navigator.clipboard.writeText(textToCopy);
                            }
                            onNotify(
                              `Copied personalised invitation (${pkg.assignedCeremonies.length} assigned ceremonies) for "${g.name || g.fullName}".`
                            );
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs font-semibold text-[#262626] inline-flex items-center gap-1 cursor-pointer"
                          title="Copy personalised invitation message"
                        >
                          <Copy className="w-3.5 h-3.5 text-[#782F40]" />
                          <span>Copy Invite</span>
                        </button>
                        <a
                          href={
                            reminderLanguage === 'hi'
                              ? buildPersonalizedGuestInvitationSharePackage({
                                  guest: g,
                                  wedding: activeWedding,
                                  language: 'hi',
                                }).whatsAppShareUrlHi
                              : buildPersonalizedGuestInvitationSharePackage({
                                  guest: g,
                                  wedding: activeWedding,
                                  language: 'en',
                                }).whatsAppShareUrlEn
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => {
                            markGuestInvitationSharedManual(weddingId, g.id);
                            onNotify(
                              `Opened manual WhatsApp share for "${g.name || g.fullName}".`
                            );
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                          title="Open manual WhatsApp share with personalised link"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>WhatsApp</span>
                        </a>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => handleEditGuest(g)}
                      className="p-1.5 rounded-lg bg-white border border-[#E4D5C3] text-[#262626] hover:border-[#782F40] cursor-pointer"
                      title="Edit guest"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const res = removeManagedGuest(weddingId, g.id);
                        onNotify(res.message);
                      }}
                      className="p-1.5 rounded-lg bg-white border border-rose-200 text-rose-700 hover:bg-rose-50 cursor-pointer"
                      title={
                        g.consumedQuotaLocked || invStatus !== 'draft_uninvited'
                          ? 'Remove guest (invited quota remains locked)'
                          : 'Delete uninvited draft (restores tentative quota)'
                      }
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}

          {filteredGuests.length > PAGE_SIZE && (
            <div className="pt-3 flex items-center justify-between text-xs">
              <span className="text-[#262626]/65">
                Showing {(safePage - 1) * PAGE_SIZE + 1}–
                {Math.min(safePage * PAGE_SIZE, filteredGuests.length)} of {filteredGuests.length}{' '}
                guests
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] font-semibold disabled:opacity-40 cursor-pointer"
                >
                  Previous
                </button>
                <span className="font-semibold">
                  Page {safePage} of {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="px-3 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] font-semibold disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>

        {/* =====================================================================
            PHASE 5: CUSTOMIZABLE GUEST REMINDERS & MANUAL WHATSAPP STUDIO
        ===================================================================== */}
        <div className="pt-6 border-t border-[#E4D5C3] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-xs font-semibold text-[#782F40]">
                Phase 5 · Guest Reminders &amp; Manual WhatsApp Templates (Zero Paid API Cost)
              </span>
              <h4 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                Personalized Reminder Messages (English &amp; हिंदी)
              </h4>
            </div>
            <div className="inline-flex items-center rounded-xl border border-[#E4D5C3] bg-[#FAF7F2] p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => {
                  setReminderLanguage('en');
                  setCustomReminderOverride('');
                }}
                className={`px-3 py-1 rounded-lg cursor-pointer ${
                  reminderLanguage === 'en'
                    ? 'bg-[#782F40] text-white'
                    : 'text-[#262626]/75'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => {
                  setReminderLanguage('hi');
                  setCustomReminderOverride('');
                }}
                className={`px-3 py-1 rounded-lg cursor-pointer ${
                  reminderLanguage === 'hi'
                    ? 'bg-[#782F40] text-white'
                    : 'text-[#262626]/75'
                }`}
              >
                हिंदी (Hindi)
              </button>
            </div>
          </div>

          {/* 5 Reminder Category Tabs */}
          <div className="flex flex-wrap gap-2">
            {reminderTemplates.map((tpl) => {
              const active = selectedReminderCategory === tpl.category;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => {
                    setSelectedReminderCategory(tpl.category);
                    setCustomReminderOverride('');
                  }}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#782F40] text-white border-[#782F40]'
                      : 'bg-[#FAF7F2] text-[#262626] border-[#E4D5C3] hover:border-[#782F40]/50'
                  }`}
                >
                  {reminderLanguage === 'hi' ? tpl.labelHi : tpl.labelEn}
                </button>
              );
            })}
          </div>

          {(() => {
            const activeTemplate =
              reminderTemplates.find((t) => t.category === selectedReminderCategory) ||
              reminderTemplates[0];
            const targetGuest =
              (reminderTargetGuestId === 'first'
                ? normalizedGuests[0]
                : normalizedGuests.find((g) => g.id === reminderTargetGuestId)) ||
              normalizedGuests[0];
            const selectedCeremony =
              ceremonies.find((c) => c.title === reminderCeremonyTitle) || ceremonies[0];
            const baseTemplateStr =
              reminderLanguage === 'hi'
                ? activeTemplate?.bodyHi || ''
                : activeTemplate?.bodyEn || '';

            const rsvpUrl = targetGuest?.rsvpToken
              ? buildGuestSpecificRsvpUrl(targetGuest.rsvpToken)
              : `${typeof window !== 'undefined' ? window.location.origin : 'https://shagunshri.in'}/w/${activeWedding.slug}`;
            const websiteUrl = `${typeof window !== 'undefined' ? window.location.origin : 'https://shagunshri.in'}/w/${activeWedding.slug}`;

            const interpolatedMessage =
              customReminderOverride ||
              interpolateReminderTemplate({
                templateText: baseTemplateStr,
                guestName: targetGuest?.name || targetGuest?.fullName || 'Honoured Guest',
                celebrationTitle: activeWedding.coupleNames,
                date: selectedCeremony
                  ? `${selectedCeremony.date} · ${selectedCeremony.time}`
                  : activeWedding.weddingDate,
                city: activeWedding.city,
                venue: selectedCeremony?.venue || activeWedding.venue,
                ceremonyName: selectedCeremony?.title,
                invitedCount: targetGuest ? getGuestInvitedAttendees(targetGuest) : 2,
                rsvpUrl,
                websiteUrl,
              });

            const manualWaUrl = buildManualWhatsAppShareUrl({
              messageText: interpolatedMessage,
              mobileNumber: targetGuest?.mobileNumber,
            });

            return (
              <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">
                      Preview / Personalize for Invited Guest
                    </label>
                    <select
                      value={targetGuest?.id || 'first'}
                      onChange={(e) => {
                        setReminderTargetGuestId(e.target.value);
                        setCustomReminderOverride('');
                      }}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3]"
                    >
                      {normalizedGuests.length === 0 ? (
                        <option value="first">Sample Guest (Add guests above)</option>
                      ) : (
                        normalizedGuests.map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.name || g.fullName} ({normalizeGuestRsvpForDisplay(g.rsvpStatus)})
                          </option>
                        ))
                      )}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">
                      Specific Ceremony (For Ceremony / Schedule Reminders)
                    </label>
                    <select
                      value={selectedCeremony?.title || ''}
                      onChange={(e) => {
                        setReminderCeremonyTitle(e.target.value);
                        setCustomReminderOverride('');
                      }}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3]"
                    >
                      {ceremonies.map((c) => (
                        <option key={c.id} value={c.title}>
                          {c.title} ({c.date} · {c.time})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-semibold">
                      Customizable Reminder Message (Uses existing guest RSVP token)
                    </label>
                    {customReminderOverride && (
                      <button
                        type="button"
                        onClick={() => setCustomReminderOverride('')}
                        className="text-[11px] font-semibold text-[#782F40] underline cursor-pointer"
                      >
                        Reset to Template Default
                      </button>
                    )}
                  </div>
                  <textarea
                    rows={3}
                    value={interpolatedMessage}
                    onChange={(e) => setCustomReminderOverride(e.target.value)}
                    className="w-full p-3 rounded-xl bg-white border border-[#E4D5C3] text-xs leading-relaxed"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] text-[#262626]/70">
                    Manual sharing only — no paid WhatsApp Business API, SMS gateway, or live Resend email is triggered.
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (typeof navigator !== 'undefined' && navigator.clipboard) {
                          navigator.clipboard.writeText(interpolatedMessage);
                          onNotify('Copied personalized reminder message to clipboard!');
                        }
                      }}
                      className="px-3.5 py-2 rounded-lg bg-white border border-[#E4D5C3] font-semibold text-[#782F40] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Reminder Text</span>
                    </button>
                    <a
                      href={manualWaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => {
                        if (targetGuest) {
                          markGuestInvitationSharedManual(weddingId, targetGuest.id);
                        }
                        onNotify(
                          `Opened manual WhatsApp reminder for ${
                            targetGuest?.name || 'guest'
                          }.`
                        );
                      }}
                      className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Open in WhatsApp (Manual)</span>
                    </a>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      </div>

      {/* =====================================================================
          MODAL 1: CSV BULK IMPORT & QUOTA VALIDATOR
      ===================================================================== */}
      {csvModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-[#E4D5C3] max-w-4xl w-full p-6 space-y-5 my-auto shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-semibold text-[#782F40]">
                  Bulk CSV Guest Import · Duplicate &amp; Allowance Guard
                </div>
                <h3 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                  Import Guest List from CSV ({summary.guestsRemaining} Attendee Slots Remaining)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCsvModalOpen(false)}
                className="p-1.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!canUseCsvImport ? (
              <div className="p-5 rounded-xl bg-amber-50 border border-amber-200 space-y-3 text-xs">
                <div className="font-bold text-amber-950">
                  CSV Bulk Import unlocks on Samriddhi (₹499) &amp; higher memberships
                </div>
                <p className="text-amber-900">
                  Your current <strong>{activeMembership.planName}</strong> membership supports
                  manual guest entry (up to {summary.totalGuestAllowance} guests). Upgrade to
                  Samriddhi or higher for CSV Bulk Import &amp; Validation.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setCsvModalOpen(false);
                    setAdvisorOpen(true);
                  }}
                  className="px-4 py-2 rounded-lg bg-[#782F40] text-white font-semibold cursor-pointer"
                >
                  Open Upgrade Advisor →
                </button>
              </div>
            ) : (
              <div className="space-y-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="px-3.5 py-2 rounded-lg bg-[#782F40] text-white font-semibold cursor-pointer inline-flex items-center gap-1.5">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Choose .CSV File</span>
                      <input
                        type="file"
                        accept=".csv,text/csv"
                        onChange={handleCsvFileUpload}
                        className="sr-only"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        const sample = generateSampleGuestCsv();
                        triggerDownloadTextFile('shagunshri-sample-guests.csv', sample);
                      }}
                      className="px-3.5 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] font-semibold text-[#782F40] cursor-pointer"
                    >
                      Download Sample CSV
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAnalyzeCsv(generateSampleGuestCsv())}
                      className="px-3.5 py-2 rounded-lg bg-white border border-[#E4D5C3] font-semibold cursor-pointer"
                    >
                      Load Sample Rows
                    </button>
                  </div>
                </div>

                <textarea
                  rows={4}
                  value={csvText}
                  onChange={(e) => handleAnalyzeCsv(e.target.value)}
                  placeholder="Paste CSV rows here (Name, Mobile, Email, Group, Invited Attendees, Assigned Ceremony, Invitation Status, RSVP Status, Private Notes)..."
                  className="w-full p-3 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] font-mono text-[11px]"
                />

                {csvAnalysis && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-3 p-3 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3]">
                      <span>
                        Valid New: <strong>{csvAnalysis.validNewRowsCount}</strong>
                      </span>
                      <span>
                        Duplicates Skipped: <strong>{csvAnalysis.duplicateRowsCount}</strong>
                      </span>
                      <span>
                        Invalid Rows: <strong>{csvAnalysis.invalidRowsCount}</strong>
                      </span>
                      <span>
                        Required Attendees: <strong>{csvAnalysis.totalRequiredAttendees}</strong> /{' '}
                        {csvAnalysis.remainingGuestAllowance} remaining
                      </span>
                    </div>

                    {csvAnalysis.exceedsAllowance && (
                      <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 flex flex-wrap items-center justify-between gap-2">
                        <span>
                          CSV requires {csvAnalysis.totalRequiredAttendees} attendee slots, exceeding
                          your remaining {csvAnalysis.remainingGuestAllowance} slots. Uncheck rows
                          below for a partial import, or upgrade/add a guest pack.
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setAdvisorExtraGuests(
                              csvAnalysis.totalRequiredAttendees - csvAnalysis.remainingGuestAllowance
                            );
                            setAdvisorOpen(true);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#782F40] text-white font-semibold cursor-pointer"
                        >
                          View Upgrade Options
                        </button>
                      </div>
                    )}

                    <div className="max-h-60 overflow-y-auto border border-[#E4D5C3] rounded-xl divide-y divide-[#E4D5C3]">
                      {csvAnalysis.rows.map((r) => (
                        <div
                          key={r.rowNumber}
                          className="p-2.5 flex items-center justify-between gap-3 bg-white"
                        >
                          <label className="flex items-center gap-2.5 min-w-0 cursor-pointer">
                            <input
                              type="checkbox"
                              disabled={!r.isValid || r.isDuplicate}
                              checked={r.selectedForImport}
                              onChange={() => handleToggleCsvRow(r.rowNumber)}
                            />
                            <div className="min-w-0">
                              <div className="font-bold text-[#262626] truncate">
                                #{r.rowNumber} · {r.name || '(Missing Name)'} ({r.invitedAttendees}{' '}
                                seats · {r.groupName})
                              </div>
                              <div className="text-[11px] text-[#262626]/65 truncate">
                                {r.isDuplicate
                                  ? `Duplicate: ${r.duplicateReason}`
                                  : !r.isValid
                                  ? `Errors: ${r.validationErrors.join(' ')}`
                                  : `${r.mobileNumber || r.email || 'No contact'} · ${r.assignedEvents.join(', ')}`}
                              </div>
                            </div>
                          </label>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                              !r.isValid
                                ? 'bg-rose-100 text-rose-800'
                                : r.isDuplicate
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {!r.isValid ? 'Invalid' : r.isDuplicate ? 'Duplicate' : 'Ready'}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setCsvModalOpen(false)}
                        className="px-4 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] font-semibold cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleCommitCsvImport}
                        className="px-5 py-2 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white font-semibold cursor-pointer"
                      >
                        Import Selected Guests (
                        {csvAnalysis.rows.filter((r) => r.selectedForImport).length})
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL 2: INTELLIGENT UPGRADE & ADD-ON ADVISOR
      ===================================================================== */}
      {advisorOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-[#E4D5C3] max-w-2xl w-full p-6 space-y-5 my-auto shadow-xl text-xs">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-[#782F40]">
                  Intelligent Capacity &amp; Feature Advisor · {activeMembership.planName}
                </div>
                <h3 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                  Compare Add-Ons vs. Membership Upgrade
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setAdvisorOpen(false)}
                className="p-1.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3]">
              <div>
                <label className="block font-semibold mb-1">Extra Guest Attendees Needed</label>
                <input
                  type="number"
                  min={0}
                  max={5000}
                  value={advisorExtraGuests}
                  onChange={(e) => setAdvisorExtraGuests(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3] tabular-nums"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Extra Independent Celebrations</label>
                <input
                  type="number"
                  min={0}
                  max={15}
                  value={advisorExtraCelebrations}
                  onChange={(e) =>
                    setAdvisorExtraCelebrations(Math.max(0, Number(e.target.value) || 0))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3] tabular-nums"
                />
              </div>
            </div>

            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
              <div className="font-bold text-sm text-emerald-950 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>{advisorResult.headline}</span>
              </div>
              <p className="text-emerald-900 leading-relaxed">{advisorResult.explanation}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-1.5">
                <div className="font-bold text-[#262626]">Add-On Pack Option</div>
                {advisorResult.requiresPaidUpgradeFirst ? (
                  <p className="text-[#262626]/70">
                    Free Shubh accounts require a paid base membership before stacking add-ons.
                  </p>
                ) : advisorResult.recommendedAddOnSummary.length > 0 ? (
                  <>
                    <div className="text-lg font-bold text-[#782F40] tabular-nums">
                      {formatPaiseToInrDisplay(advisorResult.currentPlanTotalCostPaise)}
                    </div>
                    <div className="text-[11px] text-[#262626]/70">
                      {advisorResult.recommendedAddOnSummary.join(' + ')}
                    </div>
                  </>
                ) : (
                  <p className="text-[#262626]/70">No extra add-on needed for current input.</p>
                )}
              </div>

              <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#782F40]/40 space-y-1.5">
                <div className="font-bold text-[#782F40]">Higher Membership Upgrade</div>
                {advisorResult.upgradeCandidate ? (
                  <>
                    <div className="text-lg font-bold text-[#782F40] tabular-nums">
                      {advisorResult.upgradeCandidate.plan.name} ·{' '}
                      {formatPaiseToInrDisplay(advisorResult.upgradeCandidate.netUpgradeCostPaise)}
                    </div>
                    <div className="text-[11px] text-[#262626]/75">
                      {advisorResult.upgradeCandidate.resultingGuestAllowance} guests ·{' '}
                      {advisorResult.upgradeCandidate.resultingCelebrationAllowance} celebrations ·{' '}
                      {advisorResult.upgradeCandidate.resultingValidityDays}d validity (existing
                      add-ons preserved)
                    </div>
                  </>
                ) : (
                  <p className="text-[#262626]/70">
                    You are already on or near the top membership tier.
                  </p>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAdvisorOpen(false)}
                className="px-4 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] font-semibold cursor-pointer"
              >
                Close
              </button>
              {onNavigatePricing && (
                <button
                  type="button"
                  onClick={() => {
                    setAdvisorOpen(false);
                    onNavigatePricing();
                  }}
                  className="px-5 py-2 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Open Package Builder &amp; Upgrade</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}
      {upgradePublishTarget && (
        <UpgradeToPublishModal
          isOpen={true}
          wedding={upgradePublishTarget}
          reasonMessage={upgradePublishReason}
          onClose={() => setUpgradePublishTarget(null)}
          onPublished={(published) => {
            const target = published || upgradePublishTarget;
            setUpgradePublishTarget(null);
            onNotify(`Published "${target.coupleNames}" live after upgrade activation.`);
          }}
        />
      )}
    </div>
  );
};

export default GuestEventManagerPanel;
