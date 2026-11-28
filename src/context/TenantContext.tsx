import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  doc,
  setDoc,
  getDoc,
  deleteDoc,
} from 'firebase/firestore';
import { db, auth } from '../firebase';
import {
  DemoWeddingData,
  INITIAL_SEEDED_WEDDINGS,
  INITIAL_AARAV_ANANYA_DEMO,
  WishlistGoal,
  GalleryPhoto,
  GuestbookEntry,
  ContributionRecord,
  GuestBlessing,
  TenantThemeConfig,
  TenantPrivacySettings,
  VerificationStatusType,
  PublicationStatusType,
  WEDDING_THEMES,
  WeddingThemeSpec,
  resolveWeddingTheme,
  SHAGUNLY_IMAGES,
} from '../data/shagunlyData';
import {
  normalizeCoupleSlug,
  validateAndCheckSlug,
  SlugValidationResult,
  sanitizeUserText,
} from '../utils/slugEngine';
import {
  calculateDetailedCommissionBreakdownPaise,
} from '../services/cashfreeSplitPrep';
import {
  AdminPermissions,
  FULL_OWNER_PERMISSIONS,
} from './AuthContext';
import {
  SavedWeddingCard,
  WeddingCardTemplateSpec,
  WEDDING_CARD_TEMPLATES,
  PredefinedShagunMessageOption,
  POLITE_SHAGUN_MESSAGES,
  QR_CODE_CAPTION_OPTIONS,
  buildInitialSeededWeddingCards,
  buildDefaultCardFromWedding,
} from '../data/weddingCardData';

const TENANT_STORAGE_KEY = 'shagunly_saas_tenants_v3';
const DRAFTS_STORAGE_KEY = 'shagunly_saas_drafts_v3';
const ACTIVE_TENANT_ID_KEY = 'shagunly_active_wedding_id_v3';
const COMMISSION_STORAGE_KEY = 'shagunly_commission_settings_v3';
const COMMISSION_HISTORY_KEY = 'shagunly_commission_history_v3';
const THEMES_STORAGE_KEY = 'shagunly_managed_themes_v3';
const PLATFORM_SETTINGS_KEY = 'shagunly_platform_settings_v3';
const REPORTS_STORAGE_KEY = 'shagunly_content_reports_v3';
const ANNOUNCEMENTS_STORAGE_KEY = 'shagunly_announcements_v3';
const ADMINS_STORAGE_KEY = 'shagunly_admin_registry_v3';
const AUDIT_LOGS_STORAGE_KEY = 'shagunly_audit_logs_v3';
const WEDDING_CARDS_STORAGE_KEY = 'shagunshri_wedding_cards_v1';
const CARD_TEMPLATES_STORAGE_KEY = 'shagunshri_card_templates_v1';
const SHAGUN_MESSAGES_STORAGE_KEY = 'shagunshri_shagun_messages_v1';
const QR_CAPTIONS_STORAGE_KEY = 'shagunshri_qr_captions_v1';

export interface CommissionSettingsState {
  id: string;
  commissionPercent: number; // default 3%
  commissionBps: number; // default 300 bps
  feeEnabled: boolean;
  effectiveAtIso: string;
  updatedByAdmin: string;
  updatedAtIso: string;
}

export interface CommissionRevisionEntry {
  id: string;
  previousPercent: number;
  newPercent: number;
  feeEnabled: boolean;
  effectiveDateIso: string;
  reason: string;
  adminEmail: string;
  createdAtIso: string;
  displayDate: string;
}

export interface ContentReportItem {
  id: string;
  weddingId: string;
  slug: string;
  coupleNames: string;
  reporterEmail: string;
  reasonCategory: 'Inappropriate imagery' | 'Fake/impersonated couple' | 'Spam or misleading links' | 'Other violation';
  description: string;
  status: 'open' | 'under_review' | 'resolved' | 'dismissed';
  adminNotes?: string;
  createdAtIso: string;
  displayDate: string;
}

export interface PlatformAnnouncement {
  id: string;
  title: string;
  description: string;
  startDateIso: string;
  endDateIso: string;
  isEnabled: boolean;
  bannerColor: 'maroon' | 'gold' | 'emerald' | 'slate';
  iconName: 'sparkles' | 'shield' | 'heart' | 'bell';
}

export interface PlatformAdministratorRecord {
  id: string;
  name: string;
  email: string;
  role: 'platform_owner' | 'platform_admin';
  status: 'active' | 'revoked';
  permissions: AdminPermissions;
  addedAtDisplay: string;
}

export interface PlatformSettingsState {
  id: string;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  registrationEnabled: boolean;
  websiteCreationEnabled: boolean;
  guestbookEnabled: boolean;
  giftContributionDemoMode: boolean;
  livePaymentsEnabled: false; // Strictly locked to false in Step 3
  platformBrandName: string;
  supportEmail: string;
  grievanceOfficerEmail: string;
  privacyPolicySummary: string;
  termsOfServiceSummary: string;
  refundPolicySummary: string;
  updatedAtIso: string;
}

export interface AuditLogEntry {
  id: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  targetId: string;
  details: string;
  createdAtIso: string;
  displayDate: string;
}

export interface SparkFirestoreUsageMetrics {
  estimatedReadsToday: number;
  estimatedWritesToday: number;
  estimatedDeletesToday: number;
  cacheHitsCount: number;
  activeListenersCount: number;
  sparkDailyReadLimit: number;
  sparkDailyWriteLimit: number;
}

export interface SimulateContributionInput {
  weddingId: string;
  goalId: string;
  giftAmountInr: number;
  contributorName: string;
  relation: string;
  blessingMessage: string;
  isAnonymous: boolean;
}

interface TenantContextType {
  weddings: DemoWeddingData[];
  activeWeddingId: string;
  activeWedding: DemoWeddingData;
  activeDraft: DemoWeddingData;
  slugRegistry: Record<string, string>;
  // Step 3 Super Admin & Governance State
  commissionSettings: CommissionSettingsState;
  commissionHistory: CommissionRevisionEntry[];
  managedThemes: WeddingThemeSpec[];
  platformSettings: PlatformSettingsState;
  contentReports: ContentReportItem[];
  announcements: PlatformAnnouncement[];
  administrators: PlatformAdministratorRecord[];
  auditLogs: AuditLogEntry[];
  firestoreUsage: SparkFirestoreUsageMetrics;
  // Core Tenant Methods
  setActiveWeddingById: (weddingId: string) => void;
  setActiveWeddingBySlug: (slug: string) => DemoWeddingData | null;
  getWeddingBySlug: (slug: string) => DemoWeddingData | null;
  getWeddingById: (weddingId: string) => DemoWeddingData | null;
  checkSlugAvailability: (
    requestedSlug: string,
    currentWeddingId?: string,
    partnerOne?: string,
    partnerTwo?: string,
    weddingDate?: string
  ) => SlugValidationResult;
  createOrRegisterCoupleTenant: (payload: Partial<DemoWeddingData> & { email?: string }) => DemoWeddingData;
  saveDraftChanges: (weddingId: string, changes: Partial<DemoWeddingData>) => void;
  discardDraftChanges: (weddingId: string) => void;
  publishWeddingChanges: (
    weddingId: string,
    changes?: Partial<DemoWeddingData>
  ) => { success: boolean; error?: string; wedding?: DemoWeddingData };
  setPublicationStatus: (weddingId: string, status: PublicationStatusType, actorEmail?: string) => void;
  updateWeddingDirect: (weddingId: string, changes: Partial<DemoWeddingData>) => void;
  updateThemeConfig: (weddingId: string, themeConfig: Partial<TenantThemeConfig>, applyThemeId?: string) => void;
  updatePrivacySettings: (weddingId: string, privacy: Partial<TenantPrivacySettings>) => void;
  updateVerificationStatus: (
    weddingId: string,
    status: VerificationStatusType,
    note?: string,
    actorEmail?: string
  ) => void;
  // Wishlist management
  addWishlistGoal: (weddingId: string, goal: Omit<WishlistGoal, 'id' | 'raisedAmount' | 'contributorsCount'>) => WishlistGoal;
  updateWishlistGoal: (weddingId: string, goalId: string, updates: Partial<WishlistGoal>) => void;
  duplicateWishlistGoal: (weddingId: string, goalId: string) => void;
  deleteWishlistGoal: (weddingId: string, goalId: string) => void;
  reorderWishlistGoals: (weddingId: string, goalId: string, direction: 'up' | 'down') => void;
  // Photo gallery management
  addGalleryPhoto: (weddingId: string, photo: Omit<GalleryPhoto, 'id' | 'orderIndex'>) => void;
  deleteGalleryPhoto: (weddingId: string, photoId: string) => void;
  // Guestbook management
  addGuestbookEntry: (weddingId: string, guestName: string, relation: string, message: string) => GuestbookEntry;
  moderateGuestbookEntry: (weddingId: string, entryId: string, status: 'approved' | 'hidden' | 'pending') => void;
  deleteGuestbookEntry: (weddingId: string, entryId: string) => void;
  // Contribution simulation (locks current commission rate)
  simulateGuestContribution: (input: SimulateContributionInput) => ContributionRecord;
  incrementVisitCount: (slug: string) => void;
  resetAllDemoTenants: () => void;
  // Step 3 Super Admin Methods
  updateCommissionSettings: (params: {
    newPercent: number;
    feeEnabled: boolean;
    effectiveDateIso: string;
    reason: string;
    adminEmail: string;
  }) => void;
  suspendCoupleAccount: (weddingId: string, reason: string, adminEmail: string) => void;
  reactivateCoupleAccount: (weddingId: string, adminEmail: string) => void;
  suspendWeddingWebsite: (weddingId: string, reason: string, adminEmail: string) => void;
  restoreWeddingWebsite: (weddingId: string, adminEmail: string) => void;
  updateManagedTheme: (themeId: string, updates: Partial<WeddingThemeSpec>, adminEmail: string) => void;
  createManagedTheme: (newTheme: WeddingThemeSpec, adminEmail: string) => void;
  submitContentReport: (report: Omit<ContentReportItem, 'id' | 'status' | 'createdAtIso' | 'displayDate'>) => ContentReportItem;
  updateContentReportStatus: (
    reportId: string,
    status: ContentReportItem['status'],
    adminNotes: string,
    adminEmail: string
  ) => void;
  createAnnouncement: (
    announcement: Omit<PlatformAnnouncement, 'id'>,
    adminEmail: string
  ) => void;
  toggleAnnouncement: (announcementId: string, isEnabled: boolean, adminEmail: string) => void;
  deleteAnnouncement: (announcementId: string, adminEmail: string) => void;
  addAdministrator: (
    name: string,
    email: string,
    role: 'platform_admin',
    permissions: AdminPermissions,
    actorEmail: string
  ) => void;
  updateAdministratorPermissions: (
    adminId: string,
    permissions: AdminPermissions,
    actorEmail: string
  ) => void;
  revokeAdministrator: (adminId: string, actorEmail: string) => void;
  updatePlatformSettings: (
    updates: Partial<Omit<PlatformSettingsState, 'id' | 'livePaymentsEnabled'>>,
    adminEmail: string
  ) => void;
  recordAuditLog: (
    actorEmail: string,
    actorRole: string,
    action: string,
    targetId: string,
    details: string
  ) => void;
  // Digital Wedding Card Studio State & Methods
  weddingCards: SavedWeddingCard[];
  activeCoupleCards: SavedWeddingCard[];
  cardTemplates: WeddingCardTemplateSpec[];
  managedShagunMessages: PredefinedShagunMessageOption[];
  managedQrCaptions: string[];
  saveWeddingCard: (card: SavedWeddingCard, isDraft?: boolean) => SavedWeddingCard;
  duplicateWeddingCard: (cardId: string) => SavedWeddingCard | null;
  renameWeddingCard: (cardId: string, newTitle: string) => void;
  deleteWeddingCard: (cardId: string) => void;
  recordCardDownload: (cardId: string) => void;
  recordCardInvitationVisit: (cardSlug: string) => void;
  getWeddingCardBySlug: (cardSlug: string) => SavedWeddingCard | null;
  createCardTemplate: (template: WeddingCardTemplateSpec, adminEmail: string) => void;
  updateCardTemplate: (
    templateId: string,
    updates: Partial<WeddingCardTemplateSpec>,
    adminEmail: string
  ) => void;
  reorderCardTemplate: (templateId: string, direction: 'up' | 'down', adminEmail: string) => void;
  updatePredefinedShagunMessages: (
    messages: PredefinedShagunMessageOption[],
    adminEmail: string
  ) => void;
  updatePredefinedQrCaptions: (captions: string[], adminEmail: string) => void;
}

const DEFAULT_COMMISSION_SETTINGS: CommissionSettingsState = {
  id: 'global_commission_config',
  commissionPercent: 3,
  commissionBps: 300,
  feeEnabled: true,
  effectiveAtIso: '2026-11-01T00:00:00.000Z',
  updatedByAdmin: 'founder@shagunly.in',
  updatedAtIso: '2026-11-01T00:00:00.000Z',
};

const DEFAULT_COMMISSION_HISTORY: CommissionRevisionEntry[] = [
  {
    id: 'comm_rev_initial',
    previousPercent: 3,
    newPercent: 3,
    feeEnabled: true,
    effectiveDateIso: '2026-11-01T00:00:00.000Z',
    reason: 'Initial ShagunShri SaaS launch commission configuration (3.00% / 300 bps standard platform service fee).',
    adminEmail: 'founder@shagunly.in',
    createdAtIso: '2026-11-01T00:00:00.000Z',
    displayDate: '01 Nov 2026 · 09:00 AM',
  },
];

const DEFAULT_PLATFORM_SETTINGS: PlatformSettingsState = {
  id: 'global_platform_settings',
  maintenanceMode: false,
  maintenanceMessage:
    'ShagunShri is undergoing a scheduled 15-minute maintenance window to upgrade wedding wishlist performance.',
  registrationEnabled: true,
  websiteCreationEnabled: true,
  guestbookEnabled: true,
  giftContributionDemoMode: true,
  livePaymentsEnabled: false,
  platformBrandName: 'ShagunShri',
  supportEmail: 'concierge@shagunly.in',
  grievanceOfficerEmail: 'compliance@shagunly.in',
  privacyPolicySummary:
    'ShagunShri isolates couple account PII from public /w/couple-slug pages and never collects Aadhaar, PAN, or raw bank credentials directly.',
  termsOfServiceSummary:
    'Couples create free personalised wedding websites and dream wishlists on ShagunShri. A transparent 3% platform service fee applies to gift contributions.',
  refundPolicySummary:
    'All contributions are simulated demonstration records. Live payment settlements and refund processing require future licensed provider activation.',
  updatedAtIso: '2026-11-27T10:00:00.000Z',
};

const DEFAULT_CONTENT_REPORTS: ContentReportItem[] = [
  {
    id: 'rep_2026_101',
    weddingId: 'wedding_aman_riya',
    slug: 'aman-riya',
    coupleNames: 'Aman & Riya',
    reporterEmail: 'guest.observer@example.com',
    reasonCategory: 'Spam or misleading links',
    description: 'Automated check requested on external venue directions note in reception itinerary.',
    status: 'resolved',
    adminNotes: 'Reviewed itinerary — verified authentic Taj Lands End reception address. Cleared.',
    createdAtIso: '2026-11-25T14:20:00.000Z',
    displayDate: '25 Nov 2026',
  },
];

const DEFAULT_ANNOUNCEMENTS: PlatformAnnouncement[] = [
  {
    id: 'ann_2026_1',
    title: 'Step 3 Firebase Spark & Multi-Tenant Governance Live',
    description:
      'Every couple can now publish their personalised /w/couple-slug website with real-time wishlist simulation and transparent 3% platform service fee breakdown.',
    startDateIso: '2026-11-01T00:00:00.000Z',
    endDateIso: '2027-12-31T23:59:59.000Z',
    isEnabled: false,
    bannerColor: 'maroon',
    iconName: 'sparkles',
  },
];

const DEFAULT_ADMINS: PlatformAdministratorRecord[] = [
  {
    id: 'admin_owner_1',
    name: 'Aditya (Platform Owner)',
    email: 'adityaa.451485@gmail.com',
    role: 'platform_owner',
    status: 'active',
    permissions: FULL_OWNER_PERMISSIONS,
    addedAtDisplay: '01 Nov 2026',
  },
  {
    id: 'admin_owner_2',
    name: 'ShagunShri Super Admin Test Account',
    email: 'superadmin@shagunly.in',
    role: 'platform_owner',
    status: 'active',
    permissions: FULL_OWNER_PERMISSIONS,
    addedAtDisplay: '01 Nov 2026',
  },
  {
    id: 'admin_ops_1',
    name: 'Meera Kapoor (Compliance & Moderation Lead)',
    email: 'meera.ops@shagunly.in',
    role: 'platform_admin',
    status: 'active',
    permissions: {
      manageCouples: true,
      manageWebsites: true,
      viewTransactions: true,
      manageCommission: false,
      viewRevenueReports: true,
      manageKyc: true,
      manageThemes: true,
      manageSettings: false,
      manageAdmins: false,
    },
    addedAtDisplay: '12 Nov 2026',
  },
];

const DEFAULT_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'audit_init_1',
    actorEmail: 'founder@shagunly.in',
    actorRole: 'platform_owner',
    action: 'COMMISSION_INITIALIZED',
    targetId: 'global_commission_config',
    details: 'Set default ShagunShri platform commission to 3.00% (300 bps) with integer-paise calculation engine.',
    createdAtIso: '2026-11-01T09:00:00.000Z',
    displayDate: '01 Nov 2026 · 09:00 AM',
  },
  {
    id: 'audit_init_2',
    actorEmail: 'meera.ops@shagunly.in',
    actorRole: 'platform_admin',
    action: 'KYC_STATUS_VERIFIED',
    targetId: 'wedding_aarav_ananya',
    details: 'Updated provider-managed beneficiary onboarding status for Aarav & Ananya (/w/aarav-ananya) to Verified (Demo).',
    createdAtIso: '2026-11-24T11:30:00.000Z',
    displayDate: '24 Nov 2026 · 11:30 AM',
  },
  {
    id: 'audit_init_3',
    actorEmail: 'meera.ops@shagunly.in',
    actorRole: 'platform_admin',
    action: 'REPORT_RESOLVED',
    targetId: 'rep_2026_101',
    details: 'Reviewed and cleared content moderation report rep_2026_101 for /w/aman-riya.',
    createdAtIso: '2026-11-25T15:10:00.000Z',
    displayDate: '25 Nov 2026 · 03:10 PM',
  },
];

const TenantContext = createContext<TenantContextType | undefined>(undefined);

function enrichSeededWeddings(rawList: DemoWeddingData[]): DemoWeddingData[] {
  return rawList.map((w, idx) => ({
    ...w,
    accountStatus: w.accountStatus || 'active',
    createdAtIso: w.createdAtIso || `2026-11-${10 + idx * 5}T10:00:00.000Z`,
    contributions: (w.contributions || []).map((c) => {
      const calc = calculateDetailedCommissionBreakdownPaise(
        c.giftAmountInr,
        c.appliedCommissionPercent ?? 3,
        true
      );
      return {
        ...c,
        appliedCommissionPercent: c.appliedCommissionPercent ?? 3,
        appliedCommissionBps: c.appliedCommissionBps ?? 300,
        paymentProcessingChargePaise:
          c.paymentProcessingChargePaise ?? calc.paymentProcessingChargePaise,
        settlementExpensePaise: c.settlementExpensePaise ?? calc.settlementExpensePaise,
        applicableTaxesPaise: c.applicableTaxesPaise ?? calc.applicableTaxesPaise,
        refundAdjustmentPaise: c.refundAdjustmentPaise ?? 0,
        estimatedNetPlatformRevenuePaise:
          c.estimatedNetPlatformRevenuePaise ?? calc.estimatedNetPlatformRevenuePaise,
        refundStatus: c.refundStatus || 'none',
      };
    }),
  }));
}

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      return JSON.parse(raw) as T;
    }
  } catch {
    // ignore storage parse error
  }
  return fallback;
}

export const TenantProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [weddings, setWeddings] = useState<DemoWeddingData[]>(() =>
    enrichSeededWeddings(loadFromStorage(TENANT_STORAGE_KEY, INITIAL_SEEDED_WEDDINGS))
  );
  const [drafts, setDrafts] = useState<Record<string, DemoWeddingData>>(() =>
    loadFromStorage(DRAFTS_STORAGE_KEY, {})
  );
  const [activeWeddingId, setActiveWeddingId] = useState<string>(() =>
    loadFromStorage(ACTIVE_TENANT_ID_KEY, INITIAL_AARAV_ANANYA_DEMO.id || 'wedding_aarav_ananya')
  );

  const [commissionSettings, setCommissionSettings] = useState<CommissionSettingsState>(() =>
    loadFromStorage(COMMISSION_STORAGE_KEY, DEFAULT_COMMISSION_SETTINGS)
  );
  const [commissionHistory, setCommissionHistory] = useState<CommissionRevisionEntry[]>(() =>
    loadFromStorage(COMMISSION_HISTORY_KEY, DEFAULT_COMMISSION_HISTORY)
  );
  const [managedThemes, setManagedThemes] = useState<WeddingThemeSpec[]>(() =>
    loadFromStorage(
      THEMES_STORAGE_KEY,
      WEDDING_THEMES.map((t) => ({ ...t, isEnabled: t.isEnabled ?? true }))
    )
  );
  const [platformSettings, setPlatformSettings] = useState<PlatformSettingsState>(() =>
    loadFromStorage(PLATFORM_SETTINGS_KEY, DEFAULT_PLATFORM_SETTINGS)
  );
  const [contentReports, setContentReports] = useState<ContentReportItem[]>(() =>
    loadFromStorage(REPORTS_STORAGE_KEY, DEFAULT_CONTENT_REPORTS)
  );
  const [announcements, setAnnouncements] = useState<PlatformAnnouncement[]>(() =>
    loadFromStorage(ANNOUNCEMENTS_STORAGE_KEY, DEFAULT_ANNOUNCEMENTS)
  );
  const [administrators, setAdministrators] = useState<PlatformAdministratorRecord[]>(() =>
    loadFromStorage(ADMINS_STORAGE_KEY, DEFAULT_ADMINS)
  );
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(() =>
    loadFromStorage(AUDIT_LOGS_STORAGE_KEY, DEFAULT_AUDIT_LOGS)
  );

  // Spark free-tier telemetry counters
  const [firestoreUsage, setFirestoreUsage] = useState<SparkFirestoreUsageMetrics>({
    estimatedReadsToday: 18,
    estimatedWritesToday: 6,
    estimatedDeletesToday: 0,
    cacheHitsCount: 42,
    activeListenersCount: 0, // Zero idle real-time listeners on public pages to protect Spark quota
    sparkDailyReadLimit: 50000,
    sparkDailyWriteLimit: 20000,
  });

  const recordSparkRead = (count = 1) => {
    setFirestoreUsage((prev) => ({
      ...prev,
      estimatedReadsToday: prev.estimatedReadsToday + count,
    }));
  };

  const recordSparkWrite = (count = 1) => {
    setFirestoreUsage((prev) => ({
      ...prev,
      estimatedWritesToday: prev.estimatedWritesToday + count,
    }));
  };

  // Sync global commissionSettings & platformSettings from Firestore on mount (single one-shot getDoc)
  useEffect(() => {
    let mounted = true;
    async function syncPublicConfigsFromFirestore() {
      try {
        const commSnap = await getDoc(doc(db, 'commissionSettings', 'global_commission_config'));
        recordSparkRead(1);
        if (mounted && commSnap.exists()) {
          const data = commSnap.data();
          setCommissionSettings((prev) => ({
            ...prev,
            commissionPercent: Number(data.commissionPercent ?? prev.commissionPercent),
            commissionBps: Number(data.commissionBps ?? prev.commissionBps),
            feeEnabled: Boolean(data.feeEnabled ?? prev.feeEnabled),
          }));
        }
      } catch {
        // Offline or initial seed
      }
    }
    void syncPublicConfigsFromFirestore();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(TENANT_STORAGE_KEY, JSON.stringify(weddings));
    } catch {
      // ignore
    }
  }, [weddings]);

  useEffect(() => {
    try {
      localStorage.setItem(DRAFTS_STORAGE_KEY, JSON.stringify(drafts));
    } catch {
      // ignore
    }
  }, [drafts]);

  useEffect(() => {
    try {
      localStorage.setItem(ACTIVE_TENANT_ID_KEY, JSON.stringify(activeWeddingId));
    } catch {
      // ignore
    }
  }, [activeWeddingId]);

  useEffect(() => {
    try {
      localStorage.setItem(COMMISSION_STORAGE_KEY, JSON.stringify(commissionSettings));
    } catch {
      // ignore
    }
  }, [commissionSettings]);

  useEffect(() => {
    try {
      localStorage.setItem(COMMISSION_HISTORY_KEY, JSON.stringify(commissionHistory));
    } catch {
      // ignore
    }
  }, [commissionHistory]);

  useEffect(() => {
    try {
      localStorage.setItem(THEMES_STORAGE_KEY, JSON.stringify(managedThemes));
    } catch {
      // ignore
    }
  }, [managedThemes]);

  useEffect(() => {
    try {
      localStorage.setItem(PLATFORM_SETTINGS_KEY, JSON.stringify(platformSettings));
    } catch {
      // ignore
    }
  }, [platformSettings]);

  useEffect(() => {
    try {
      localStorage.setItem(REPORTS_STORAGE_KEY, JSON.stringify(contentReports));
    } catch {
      // ignore
    }
  }, [contentReports]);

  useEffect(() => {
    try {
      localStorage.setItem(ANNOUNCEMENTS_STORAGE_KEY, JSON.stringify(announcements));
    } catch {
      // ignore
    }
  }, [announcements]);

  useEffect(() => {
    try {
      localStorage.setItem(ADMINS_STORAGE_KEY, JSON.stringify(administrators));
    } catch {
      // ignore
    }
  }, [administrators]);

  useEffect(() => {
    try {
      localStorage.setItem(AUDIT_LOGS_STORAGE_KEY, JSON.stringify(auditLogs));
    } catch {
      // ignore
    }
  }, [auditLogs]);

  // Digital Wedding Card Studio State
  const [cardTemplates, setCardTemplates] = useState<WeddingCardTemplateSpec[]>(() => {
    try {
      const saved = localStorage.getItem(CARD_TEMPLATES_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length >= 10) {
          // Ensure Royal Heritage and updated template palette defaults stay synchronized
          return WEDDING_CARD_TEMPLATES.map((freshTpl) => {
            const existing = parsed.find((p: WeddingCardTemplateSpec) => p.id === freshTpl.id);
            return existing
              ? {
                  ...freshTpl,
                  isEnabled: existing.isEnabled ?? freshTpl.isEnabled,
                  tier: existing.tier ?? freshTpl.tier,
                  orderIndex: existing.orderIndex ?? freshTpl.orderIndex,
                  popularityCount: existing.popularityCount ?? freshTpl.popularityCount,
                }
              : freshTpl;
          });
        }
      }
    } catch {
      // fallback
    }
    return WEDDING_CARD_TEMPLATES;
  });

  const [managedShagunMessages, setManagedShagunMessages] = useState<
    PredefinedShagunMessageOption[]
  >(() => {
    try {
      const saved = localStorage.getItem(SHAGUN_MESSAGES_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // fallback
    }
    return POLITE_SHAGUN_MESSAGES;
  });

  const [managedQrCaptions, setManagedQrCaptions] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(QR_CAPTIONS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // fallback
    }
    return QR_CODE_CAPTION_OPTIONS;
  });

  const [weddingCards, setWeddingCards] = useState<SavedWeddingCard[]>(() => {
    const freshSeeded = buildInitialSeededWeddingCards(enrichSeededWeddings(INITIAL_SEEDED_WEDDINGS));
    try {
      const saved = localStorage.getItem(WEDDING_CARDS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((c: SavedWeddingCard) => ({
            ...c,
            formatId: c.formatId === 'premium-portrait' ? 'portrait' : c.formatId || 'portrait',
            layoutMode: c.layoutMode || (c.cardMode === 'multi-page' ? 'multi-page' : 'detailed'),
            showAuspiciousInvocation: c.showAuspiciousInvocation ?? true,
          }));
        }
      }
    } catch {
      // fallback
    }
    return freshSeeded;
  });

  useEffect(() => {
    try {
      localStorage.setItem(CARD_TEMPLATES_STORAGE_KEY, JSON.stringify(cardTemplates));
    } catch {
      // ignore
    }
  }, [cardTemplates]);

  useEffect(() => {
    try {
      localStorage.setItem(SHAGUN_MESSAGES_STORAGE_KEY, JSON.stringify(managedShagunMessages));
    } catch {
      // ignore
    }
  }, [managedShagunMessages]);

  useEffect(() => {
    try {
      localStorage.setItem(QR_CAPTIONS_STORAGE_KEY, JSON.stringify(managedQrCaptions));
    } catch {
      // ignore
    }
  }, [managedQrCaptions]);

  useEffect(() => {
    try {
      localStorage.setItem(WEDDING_CARDS_STORAGE_KEY, JSON.stringify(weddingCards));
    } catch {
      // ignore
    }
  }, [weddingCards]);

  const recordAuditLog = (
    actorEmail: string,
    actorRole: string,
    action: string,
    targetId: string,
    details: string
  ) => {
    const now = new Date();
    const entry: AuditLogEntry = {
      id: `audit_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      actorEmail: actorEmail || 'superadmin@shagunly.in',
      actorRole: actorRole || 'platform_owner',
      action,
      targetId,
      details,
      createdAtIso: now.toISOString(),
      displayDate: now.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
    setAuditLogs((prev) => [entry, ...prev]);

    // Mirror to Firestore auditLogs collection if signed in as verified Firebase Admin
    if (auth.currentUser && auth.currentUser.emailVerified) {
      setDoc(doc(db, 'auditLogs', entry.id), {
        id: entry.id,
        actorEmail: entry.actorEmail,
        actorRole: entry.actorRole,
        action: entry.action,
        targetId: entry.targetId,
        details: entry.details.slice(0, 580),
        createdAt: Date.now(),
      })
        .then(() => recordSparkWrite(1))
        .catch(() => {
          // non-admin or demo session
        });
    }
  };

  // Build atomic slug registry map: normalizedSlug -> weddingId
  const slugRegistry: Record<string, string> = {};
  for (const w of weddings) {
    const norm = normalizeCoupleSlug(w.slug);
    if (norm && w.id) {
      slugRegistry[norm] = w.id;
    }
  }

  const activeWedding =
    weddings.find((w) => w.id === activeWeddingId) || weddings[0] || INITIAL_AARAV_ANANYA_DEMO;

  const activeDraft: DemoWeddingData = drafts[activeWedding.id || ''] || activeWedding;

  const setActiveWeddingById = (weddingId: string) => {
    const found = weddings.find((w) => w.id === weddingId);
    if (found && found.id) {
      setActiveWeddingId(found.id);
      setFirestoreUsage((prev) => ({ ...prev, cacheHitsCount: prev.cacheHitsCount + 1 }));
    }
  };

  const getWeddingBySlug = (slug: string): DemoWeddingData | null => {
    const clean = normalizeCoupleSlug(slug);
    if (clean === 'aarav-and-ananya') {
      return weddings.find((w) => w.slug === 'aarav-ananya') || weddings[0] || null;
    }
    return weddings.find((w) => normalizeCoupleSlug(w.slug) === clean) || null;
  };

  const getWeddingById = (weddingId: string): DemoWeddingData | null => {
    return weddings.find((w) => w.id === weddingId) || null;
  };

  const setActiveWeddingBySlug = (slug: string): DemoWeddingData | null => {
    const found = getWeddingBySlug(slug);
    if (found && found.id) {
      setActiveWeddingId(found.id);
    }
    return found;
  };

  const checkSlugAvailability = (
    requestedSlug: string,
    currentWeddingId?: string,
    partnerOne = '',
    partnerTwo = '',
    weddingDate = ''
  ): SlugValidationResult => {
    return validateAndCheckSlug(
      requestedSlug,
      slugRegistry,
      currentWeddingId,
      partnerOne,
      partnerTwo,
      weddingDate
    );
  };

  // Sync published wedding & public projection to Firestore when signed in with verified Firebase Auth
  const syncWeddingToFirestoreIfAuthenticated = async (wedding: DemoWeddingData) => {
    const fbUser = auth.currentUser;
    if (!fbUser || !fbUser.emailVerified || !wedding.id) return;
    try {
      const uid = fbUser.uid;
      await setDoc(doc(db, 'weddings', wedding.id), {
        id: wedding.id,
        ownerUserId: uid,
        slug: normalizeCoupleSlug(wedding.slug),
        coupleNames: wedding.coupleNames.slice(0, 140),
        partnerOne: wedding.partnerOne,
        partnerTwo: wedding.partnerTwo,
        weddingDate: wedding.weddingDate,
        city: wedding.city,
        venue: wedding.venue,
        welcomeNote: wedding.welcomeNote,
        thankYouNote: wedding.thankYouNote || '',
        storyExcerpt: wedding.storyExcerpt,
        fullStory: wedding.fullStory || '',
        heroImageUrl: wedding.heroImage.startsWith('data:image')
          ? SHAGUNLY_IMAGES.heroWedding
          : wedding.heroImage,
        coupleImageUrl: wedding.coupleImage.startsWith('data:image')
          ? SHAGUNLY_IMAGES.demoCouple
          : wedding.coupleImage,
        themeId: wedding.themeId,
        publicationStatus: wedding.publicationStatus || 'published',
        visibility: wedding.privacy?.visibility || 'public',
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });

      const cleanSlug = normalizeCoupleSlug(wedding.slug);
      await setDoc(doc(db, 'publicWeddingPages', cleanSlug), {
        slug: cleanSlug,
        weddingId: wedding.id,
        ownerUserId: uid,
        coupleNames: wedding.coupleNames.slice(0, 140),
        partnerOne: wedding.partnerOne,
        partnerTwo: wedding.partnerTwo,
        weddingDate: wedding.weddingDate,
        city: wedding.city,
        venue: wedding.privacy?.hideVenue ? 'Private Family Venue' : wedding.venue,
        welcomeNote: wedding.welcomeNote,
        thankYouNote: wedding.thankYouNote || '',
        storyExcerpt: wedding.storyExcerpt,
        heroImageUrl: wedding.heroImage.startsWith('data:image')
          ? SHAGUNLY_IMAGES.heroWedding
          : wedding.heroImage,
        coupleImageUrl: wedding.coupleImage.startsWith('data:image')
          ? SHAGUNLY_IMAGES.demoCouple
          : wedding.coupleImage,
        themeId: wedding.themeId,
        publicationStatus:
          wedding.publicationStatus === 'draft' ? 'unpublished' : wedding.publicationStatus || 'published',
        visibility: wedding.privacy?.visibility || 'public',
        updatedAt: Date.now(),
      });
      recordSparkWrite(2);
    } catch {
      // ignore if rules block demo owner mismatch
    }
  };

  const createOrRegisterCoupleTenant = (
    payload: Partial<DemoWeddingData> & { email?: string }
  ): DemoWeddingData => {
    const p1 = sanitizeUserText(payload.partnerOne || 'Partner One', 80);
    const p2 = sanitizeUserText(payload.partnerTwo || 'Partner Two', 80);
    const short1 = p1.split(/\s+/)[0] || 'Partner';
    const short2 = p2.split(/\s+/)[0] || 'Partner';
    const coupleNames = payload.coupleNames || `${short1} & ${short2}`;
    const newId = payload.id || `wedding_${Date.now().toString(36)}`;
    const ownerUserId = auth.currentUser?.uid || payload.ownerUserId || `user_${Date.now().toString(36)}`;

    let candidateSlug = normalizeCoupleSlug(payload.slug || `${short1}-${short2}`);
    const check = checkSlugAvailability(candidateSlug, newId, p1, p2, payload.weddingDate || '2027');
    if (!check.isAvailable) {
      candidateSlug = check.suggestions[0] || `${candidateSlug}-${Date.now().toString(36).slice(-3)}`;
    }

    const themeSpec = resolveWeddingTheme(payload.themeId || 'royal-heritage');

    const newWedding: DemoWeddingData = {
      id: newId,
      ownerUserId,
      ownerEmail:
        payload.email ||
        payload.ownerEmail ||
        `${short1.toLowerCase()}.${short2.toLowerCase()}@demo.shagunly.in`,
      accountStatus: 'active',
      createdAtIso: new Date().toISOString(),
      slug: candidateSlug,
      coupleNames,
      partnerOne: p1,
      partnerTwo: p2,
      hashtag: payload.hashtag || `#${short1}Weds${short2}`,
      weddingDate: payload.weddingDate || '18 December 2027',
      weddingDateIso: payload.weddingDateIso || '2027-12-18',
      city: payload.city || 'Udaipur, Rajasthan',
      venue: payload.venue || 'The Heritage Palace Courtyard',
      welcomeNote:
        payload.welcomeNote ||
        'Your love and blessings are the greatest gift as we begin our married life together. Thank you for celebrating our dreams with us.',
      thankYouNote:
        payload.thankYouNote ||
        'Thank you from the bottom of our hearts for celebrating our wedding and blessing our new beginning.',
      storyExcerpt:
        payload.storyExcerpt ||
        'Two souls, one shared journey—celebrating love, family, and a lifetime of new adventures together.',
      fullStory:
        payload.fullStory ||
        payload.storyExcerpt ||
        'From our very first conversation to planning our wedding celebration surrounded by our dearest family and friends, every step of our journey has been filled with gratitude.',
      heroImage: payload.heroImage || SHAGUNLY_IMAGES.heroWedding,
      coupleImage: payload.coupleImage || SHAGUNLY_IMAGES.demoCouple,
      partnerOneImage: payload.partnerOneImage || SHAGUNLY_IMAGES.demoCouple,
      partnerTwoImage: payload.partnerTwoImage || SHAGUNLY_IMAGES.heroWedding,
      themeId: themeSpec.id,
      publicationStatus: payload.publicationStatus || 'published',
      visitsCount: 1,
      onboardingCompleted: payload.onboardingCompleted ?? true,
      onboardingStep: payload.onboardingStep ?? 10,
      themeConfig: payload.themeConfig || {
        themeId: themeSpec.id,
        primaryColor: themeSpec.primaryColor,
        accentColor: themeSpec.accentColor,
        canvasBg: themeSpec.canvasBg,
        fontPairing: themeSpec.defaultFontPairing,
        coverLayout: themeSpec.defaultCoverLayout,
        animationsEnabled: true,
        sectionVisibility: {
          story: true,
          milestones: true,
          wishlist: true,
          events: true,
          gallery: true,
          guestbook: true,
          thankYou: true,
        },
      },
      privacy: payload.privacy || {
        visibility: 'public',
        hideVenue: false,
        hideTargetAmounts: false,
        hideContributionProgress: false,
        hideContributorNamesPublicly: false,
        disableGuestbook: false,
        guestbookModerationEnabled: false,
        deletionRequested: false,
      },
      verification: payload.verification || {
        status: 'not_started',
        providerName: 'Cashfree Easy Split (Prepared Workflow)',
        lastUpdatedDisplay: 'Not started · Step 3 Prepared Architecture',
        statusMessage:
          'Beneficiary onboarding is managed via approved payment partner flow. No Aadhaar, PAN, or bank details are collected directly.',
      },
      milestones: payload.milestones || [
        {
          id: `ms_${Date.now()}_1`,
          year: 'Our First Meeting',
          title: 'Where Our Story Began',
          description: 'The moment a simple hello turned into a lifelong bond.',
        },
      ],
      events: payload.events || [
        {
          id: `evt_${Date.now()}_1`,
          title: 'Wedding Ceremony & Reception',
          date: payload.weddingDate || '18 December 2027',
          time: '5:00 PM Onwards',
          venue: payload.venue || 'The Heritage Palace Courtyard',
          dressCode: 'Traditional Indian Festive',
          description: 'Join us for sacred vows followed by dinner and music.',
        },
      ],
      wishlist:
        payload.wishlist && payload.wishlist.length > 0
          ? payload.wishlist
          : [
              {
                id: `goal_${Date.now()}_1`,
                title: 'Our Dream Honeymoon Getaway',
                category: 'Dream honeymoon',
                description:
                  'Contribute towards unforgettable memories on our very first trip as a married couple.',
                coupleNote: 'Thank you for making our honeymoon adventure extra special!',
                targetAmount: 150000,
                raisedAmount: 0,
                contributorsCount: 0,
                image: SHAGUNLY_IMAGES.goalHoneymoon,
                suggestedAmounts: [501, 1001, 2101, 5001],
                isActive: true,
                orderIndex: 0,
              },
              {
                id: `goal_${Date.now()}_2`,
                title: 'Our First Home Sanctuary Fund',
                category: 'First home',
                description:
                  'Helping us set up our new home with warm furniture and timeless keepsakes.',
                coupleNote: 'We cannot wait to host you in our new living room!',
                targetAmount: 250000,
                raisedAmount: 0,
                contributorsCount: 0,
                image: SHAGUNLY_IMAGES.goalHome,
                suggestedAmounts: [501, 1001, 2101, 5001],
                isActive: true,
                orderIndex: 1,
              },
            ],
      gallery: payload.gallery || [
        {
          id: `gal_${Date.now()}_1`,
          url: payload.coupleImage || SHAGUNLY_IMAGES.demoCouple,
          caption: `${coupleNames} — Save the Date`,
          eventTag: 'Pre-Wedding',
          orderIndex: 0,
        },
      ],
      guestbook: payload.guestbook || [],
      contributions: payload.contributions || [],
      recentBlessings: payload.recentBlessings || [],
    };

    setWeddings((prev) => [...prev, newWedding]);
    setActiveWeddingId(newId);
    void syncWeddingToFirestoreIfAuthenticated(newWedding);
    return newWedding;
  };

  const saveDraftChanges = (weddingId: string, changes: Partial<DemoWeddingData>) => {
    const base = weddings.find((w) => w.id === weddingId);
    if (!base) return;
    const currentDraft = drafts[weddingId] || base;
    const nowDisplay = new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const updatedDraft: DemoWeddingData = {
      ...currentDraft,
      ...changes,
      hasUnpublishedDraft: true,
      lastSavedDraftAt: `Today at ${nowDisplay}`,
    };

    setDrafts((prev) => ({
      ...prev,
      [weddingId]: updatedDraft,
    }));

    setWeddings((prev) =>
      prev.map((w) =>
        w.id === weddingId
          ? {
              ...w,
              hasUnpublishedDraft: true,
              lastSavedDraftAt: `Today at ${nowDisplay}`,
            }
          : w
      )
    );
  };

  const discardDraftChanges = (weddingId: string) => {
    setDrafts((prev) => {
      const next = { ...prev };
      delete next[weddingId];
      return next;
    });
    setWeddings((prev) =>
      prev.map((w) =>
        w.id === weddingId
          ? {
              ...w,
              hasUnpublishedDraft: false,
            }
          : w
      )
    );
  };

  const publishWeddingChanges = (
    weddingId: string,
    changes?: Partial<DemoWeddingData>
  ): { success: boolean; error?: string; wedding?: DemoWeddingData } => {
    const base = weddings.find((w) => w.id === weddingId);
    if (!base) return { success: false, error: 'Wedding tenant not found.' };
    if (base.publicationStatus === 'suspended' || base.accountStatus === 'suspended') {
      return {
        success: false,
        error: 'This wedding website is currently suspended by platform administration.',
      };
    }

    const draftOrBase = drafts[weddingId] || base;
    const merged: DemoWeddingData = {
      ...draftOrBase,
      ...(changes || {}),
    };

    const slugCheck = checkSlugAvailability(
      merged.slug,
      weddingId,
      merged.partnerOne,
      merged.partnerTwo,
      merged.weddingDate
    );

    if (!slugCheck.isAvailable) {
      return {
        success: false,
        error: slugCheck.statusMessage,
      };
    }

    const nowDisplay = new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const finalWedding: DemoWeddingData = {
      ...merged,
      slug: slugCheck.normalizedSlug,
      publicationStatus: 'published',
      hasUnpublishedDraft: false,
      lastPublishedAt: `Published at ${nowDisplay}`,
    };

    setWeddings((prev) => prev.map((w) => (w.id === weddingId ? finalWedding : w)));
    setDrafts((prev) => {
      const next = { ...prev };
      delete next[weddingId];
      return next;
    });

    void syncWeddingToFirestoreIfAuthenticated(finalWedding);
    return { success: true, wedding: finalWedding };
  };

  const setPublicationStatus = (
    weddingId: string,
    status: PublicationStatusType,
    actorEmail?: string
  ) => {
    setWeddings((prev) =>
      prev.map((w) =>
        w.id === weddingId
          ? {
              ...w,
              publicationStatus: status,
            }
          : w
      )
    );
    if (actorEmail) {
      recordAuditLog(
        actorEmail,
        'platform_admin',
        `WEBSITE_STATUS_${status.toUpperCase()}`,
        weddingId,
        `Updated wedding website ${weddingId} publication status to "${status}".`
      );
    }
  };

  const updateWeddingDirect = (weddingId: string, changes: Partial<DemoWeddingData>) => {
    setWeddings((prev) =>
      prev.map((w) => {
        if (w.id !== weddingId) return w;
        const next = {
          ...w,
          ...changes,
        };
        void syncWeddingToFirestoreIfAuthenticated(next);
        return next;
      })
    );
  };

  const updateThemeConfig = (
    weddingId: string,
    themeConfigUpdates: Partial<TenantThemeConfig>,
    applyThemeId?: string
  ) => {
    setWeddings((prev) =>
      prev.map((w) => {
        if (w.id !== weddingId) return w;
        const themeSpec = resolveWeddingTheme(
          applyThemeId || themeConfigUpdates.themeId || w.themeId
        );
        const existingConfig: TenantThemeConfig = w.themeConfig || {
          themeId: themeSpec.id,
          primaryColor: themeSpec.primaryColor,
          accentColor: themeSpec.accentColor,
          canvasBg: themeSpec.canvasBg,
          fontPairing: themeSpec.defaultFontPairing,
          coverLayout: themeSpec.defaultCoverLayout,
          animationsEnabled: true,
          sectionVisibility: {
            story: true,
            milestones: true,
            wishlist: true,
            events: true,
            gallery: true,
            guestbook: true,
            thankYou: true,
          },
        };

        const nextConfig: TenantThemeConfig = {
          ...existingConfig,
          ...themeConfigUpdates,
          themeId: themeSpec.id,
          sectionVisibility: {
            ...existingConfig.sectionVisibility,
            ...(themeConfigUpdates.sectionVisibility || {}),
          },
        };

        return {
          ...w,
          themeId: themeSpec.id,
          themeConfig: nextConfig,
        };
      })
    );
  };

  const updatePrivacySettings = (
    weddingId: string,
    privacyUpdates: Partial<TenantPrivacySettings>
  ) => {
    setWeddings((prev) =>
      prev.map((w) => {
        if (w.id !== weddingId) return w;
        const currentPrivacy: TenantPrivacySettings = w.privacy || {
          visibility: 'public',
          hideVenue: false,
          hideTargetAmounts: false,
          hideContributionProgress: false,
          hideContributorNamesPublicly: false,
          disableGuestbook: false,
          guestbookModerationEnabled: false,
          deletionRequested: false,
        };
        return {
          ...w,
          privacy: {
            ...currentPrivacy,
            ...privacyUpdates,
          },
        };
      })
    );
  };

  const updateVerificationStatus = (
    weddingId: string,
    status: VerificationStatusType,
    note?: string,
    actorEmail?: string
  ) => {
    const statusDescriptions: Record<VerificationStatusType, string> = {
      not_started:
        'Beneficiary onboarding has not been started. Real gift collection remains disabled in Step 3.',
      pending:
        'Provider-managed beneficiary onboarding submitted and awaiting automated provider checks.',
      under_review:
        'Under compliance review by payment partner (Cashfree Easy Split prepared workflow).',
      verified:
        'Provider-managed beneficiary status verified (Demo). Live payment settlement remains disabled until production launch.',
      rejected:
        note ||
        'Beneficiary onboarding rejected by simulated provider review. Contact compliance support.',
      action_required:
        note ||
        'Additional beneficiary clarification requested by simulated payment provider workflow.',
    };

    setWeddings((prev) =>
      prev.map((w) => {
        if (w.id !== weddingId) return w;
        return {
          ...w,
          verification: {
            status,
            providerName: 'Cashfree Easy Split (Prepared Workflow)',
            lastUpdatedDisplay: 'Updated just now · Provider Status',
            statusMessage: statusDescriptions[status],
            actionRequiredNote:
              status === 'action_required' || status === 'rejected' ? note : undefined,
          },
        };
      })
    );

    if (actorEmail) {
      recordAuditLog(
        actorEmail,
        'platform_admin',
        'KYC_STATUS_UPDATED',
        weddingId,
        `Updated KYC & Beneficiary Verification status for ${weddingId} to "${status}".${
          note ? ` Note: ${note}` : ''
        }`
      );
    }
  };

  const addWishlistGoal = (
    weddingId: string,
    goalInput: Omit<WishlistGoal, 'id' | 'raisedAmount' | 'contributorsCount'>
  ): WishlistGoal => {
    const newGoal: WishlistGoal = {
      ...goalInput,
      id: `goal_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: sanitizeUserText(goalInput.title, 120),
      description: sanitizeUserText(goalInput.description, 400),
      coupleNote: sanitizeUserText(goalInput.coupleNote, 240),
      targetAmount: Math.max(500, Math.round(Number(goalInput.targetAmount) || 25000)),
      raisedAmount: 0,
      contributorsCount: 0,
      isActive: goalInput.isActive ?? true,
      suggestedAmounts: goalInput.suggestedAmounts || [501, 1001, 2101, 5001],
    };

    setWeddings((prev) =>
      prev.map((w) => {
        if (w.id !== weddingId) return w;
        return {
          ...w,
          wishlist: [...w.wishlist, { ...newGoal, orderIndex: w.wishlist.length }],
        };
      })
    );

    if (auth.currentUser && auth.currentUser.emailVerified) {
      setDoc(doc(db, 'wishlistGoals', newGoal.id), {
        id: newGoal.id,
        weddingId,
        ownerUserId: auth.currentUser.uid,
        title: newGoal.title,
        category: newGoal.category,
        description: newGoal.description,
        coupleNote: newGoal.coupleNote,
        imageUrl: newGoal.image.startsWith('data:image')
          ? SHAGUNLY_IMAGES.goalHoneymoon
          : newGoal.image,
        targetAmountPaise: newGoal.targetAmount * 100,
        verifiedRaisedPaise: 0,
        contributorsCount: 0,
        isActive: Boolean(newGoal.isActive),
        orderIndex: 0,
        updatedAt: Date.now(),
      })
        .then(() => recordSparkWrite(1))
        .catch(() => {});
    }

    return newGoal;
  };

  const updateWishlistGoal = (
    weddingId: string,
    goalId: string,
    updates: Partial<WishlistGoal>
  ) => {
    const { raisedAmount: _ignoreRaised, contributorsCount: _ignoreCount, ...safeUpdates } = updates;
    setWeddings((prev) =>
      prev.map((w) => {
        if (w.id !== weddingId) return w;
        return {
          ...w,
          wishlist: w.wishlist.map((g) => (g.id === goalId ? { ...g, ...safeUpdates } : g)),
        };
      })
    );
  };

  const duplicateWishlistGoal = (weddingId: string, goalId: string) => {
    setWeddings((prev) =>
      prev.map((w) => {
        if (w.id !== weddingId) return w;
        const target = w.wishlist.find((g) => g.id === goalId);
        if (!target) return w;
        const copy: WishlistGoal = {
          ...target,
          id: `goal_copy_${Date.now()}`,
          title: `${target.title} (Copy)`,
          raisedAmount: 0,
          contributorsCount: 0,
          orderIndex: w.wishlist.length,
        };
        return {
          ...w,
          wishlist: [...w.wishlist, copy],
        };
      })
    );
  };

  const deleteWishlistGoal = (weddingId: string, goalId: string) => {
    setWeddings((prev) =>
      prev.map((w) => {
        if (w.id !== weddingId) return w;
        return {
          ...w,
          wishlist: w.wishlist.filter((g) => g.id !== goalId),
        };
      })
    );
    if (auth.currentUser && auth.currentUser.emailVerified) {
      deleteDoc(doc(db, 'wishlistGoals', goalId)).catch(() => {});
    }
  };

  const reorderWishlistGoals = (
    weddingId: string,
    goalId: string,
    direction: 'up' | 'down'
  ) => {
    setWeddings((prev) =>
      prev.map((w) => {
        if (w.id !== weddingId) return w;
        const list = [...w.wishlist];
        const idx = list.findIndex((g) => g.id === goalId);
        if (idx === -1) return w;
        const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
        if (swapIdx < 0 || swapIdx >= list.length) return w;
        const temp = list[idx];
        list[idx] = list[swapIdx];
        list[swapIdx] = temp;
        return {
          ...w,
          wishlist: list.map((item, i) => ({ ...item, orderIndex: i })),
        };
      })
    );
  };

  const addGalleryPhoto = (
    weddingId: string,
    photo: Omit<GalleryPhoto, 'id' | 'orderIndex'>
  ) => {
    setWeddings((prev) =>
      prev.map((w) => {
        if (w.id !== weddingId) return w;
        const currentGallery = w.gallery || [];
        const newPhoto: GalleryPhoto = {
          id: `gal_${Date.now()}`,
          url: photo.url || SHAGUNLY_IMAGES.demoCouple,
          caption: sanitizeUserText(photo.caption, 140) || 'Celebration Moment',
          eventTag: sanitizeUserText(photo.eventTag, 60) || 'Wedding Gallery',
          orderIndex: currentGallery.length,
        };
        return {
          ...w,
          gallery: [...currentGallery, newPhoto],
        };
      })
    );
  };

  const deleteGalleryPhoto = (weddingId: string, photoId: string) => {
    setWeddings((prev) =>
      prev.map((w) => {
        if (w.id !== weddingId) return w;
        return {
          ...w,
          gallery: (w.gallery || []).filter((p) => p.id !== photoId),
        };
      })
    );
  };

  const addGuestbookEntry = (
    weddingId: string,
    guestName: string,
    relation: string,
    message: string
  ): GuestbookEntry => {
    const cleanName = sanitizeUserText(guestName, 80) || 'Wedding Well-Wisher';
    const cleanRel = sanitizeUserText(relation, 60) || 'Family & Friends';
    const cleanMsg =
      sanitizeUserText(message, 500) ||
      'Wishing you both a lifetime of love and happiness!';
    const targetWedding = weddings.find((w) => w.id === weddingId);
    const moderationOn = Boolean(targetWedding?.privacy?.guestbookModerationEnabled);

    const newEntry: GuestbookEntry = {
      id: `gb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      weddingId,
      guestName: cleanName,
      relation: cleanRel,
      message: cleanMsg,
      createdAtIso: new Date().toISOString(),
      displayDate: 'Just now',
      status: moderationOn ? 'pending' : 'approved',
    };

    setWeddings((prev) =>
      prev.map((w) => {
        if (w.id !== weddingId) return w;
        return {
          ...w,
          guestbook: [newEntry, ...(w.guestbook || [])],
        };
      })
    );

    return newEntry;
  };

  const moderateGuestbookEntry = (
    weddingId: string,
    entryId: string,
    status: 'approved' | 'hidden' | 'pending'
  ) => {
    setWeddings((prev) =>
      prev.map((w) => {
        if (w.id !== weddingId) return w;
        return {
          ...w,
          guestbook: (w.guestbook || []).map((entry) =>
            entry.id === entryId ? { ...entry, status } : entry
          ),
        };
      })
    );
  };

  const deleteGuestbookEntry = (weddingId: string, entryId: string) => {
    setWeddings((prev) =>
      prev.map((w) => {
        if (w.id !== weddingId) return w;
        return {
          ...w,
          guestbook: (w.guestbook || []).filter((entry) => entry.id !== entryId),
        };
      })
    );
  };

  // Locks the active commissionSettings rate at the moment of contribution creation
  const simulateGuestContribution = (input: SimulateContributionInput): ContributionRecord => {
    const breakdown = calculateDetailedCommissionBreakdownPaise(
      input.giftAmountInr,
      commissionSettings.commissionPercent,
      commissionSettings.feeEnabled
    );

    const cleanName = sanitizeUserText(input.contributorName, 80) || 'Wedding Well-Wisher';
    const cleanRelation = sanitizeUserText(input.relation, 60) || 'Loved One';
    const cleanMessage =
      sanitizeUserText(input.blessingMessage, 500) ||
      'Wishing you both a lifetime of joy, togetherness, and cherished memories!';
    const refNumber = `SHG-DEMO-2026-${Math.floor(10000 + Math.random() * 89999)}`;

    const targetWedding = weddings.find((w) => w.id === input.weddingId) || activeWedding;
    const targetGoal =
      targetWedding.wishlist.find((g) => g.id === input.goalId) || targetWedding.wishlist[0];

    const record: ContributionRecord = {
      id: `contrib_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      transactionRef: refNumber,
      weddingId: targetWedding.id || 'wedding_aarav_ananya',
      goalId: targetGoal?.id || 'goal-custom',
      goalTitle: targetGoal?.title || 'Wedding Dream Wishlist',
      contributorName: cleanName,
      relation: cleanRelation,
      isAnonymous: input.isAnonymous,
      appliedCommissionPercent: breakdown.appliedCommissionPercent,
      appliedCommissionBps: breakdown.appliedCommissionBps,
      giftAmountInr: breakdown.giftAmountInr,
      serviceFeeInr: breakdown.platformServiceFeeInr,
      totalPayableInr: breakdown.totalPayableInr,
      giftAmountPaise: breakdown.giftAmountPaise,
      serviceFeePaise: breakdown.platformServiceFeePaise,
      totalPayablePaise: breakdown.totalPayablePaise,
      paymentProcessingChargePaise: breakdown.paymentProcessingChargePaise,
      settlementExpensePaise: breakdown.settlementExpensePaise,
      applicableTaxesPaise: breakdown.applicableTaxesPaise,
      refundAdjustmentPaise: 0,
      estimatedNetPlatformRevenuePaise: breakdown.estimatedNetPlatformRevenuePaise,
      blessingMessage: cleanMessage,
      createdAtIso: new Date().toISOString(),
      displayDate: 'Just now (Demo)',
      paymentStatus: 'succeeded',
      settlementStatus: 'allocated_demo',
      refundStatus: 'none',
    };

    const publicBlessing: GuestBlessing = {
      id: `blessing_${Date.now()}`,
      guestName: input.isAnonymous ? 'Anonymous Well-Wisher' : cleanName,
      relation: input.isAnonymous ? 'Private Blessing' : cleanRelation,
      goalTitle: record.goalTitle,
      giftAmount: record.giftAmountInr,
      serviceFeeAmount: record.serviceFeeInr,
      totalPaidByGuest: record.totalPayableInr,
      message: cleanMessage,
      timestamp: 'Just now (Simulated Demo)',
      isAnonymous: input.isAnonymous,
      transactionRef: refNumber,
    };

    const guestbookItem: GuestbookEntry = {
      id: `gb_from_gift_${Date.now()}`,
      weddingId: record.weddingId,
      guestName: input.isAnonymous ? 'Anonymous Well-Wisher' : cleanName,
      relation: input.isAnonymous ? 'Wedding Guest' : cleanRelation,
      message: cleanMessage,
      createdAtIso: record.createdAtIso,
      displayDate: 'Just now',
      status: targetWedding.privacy?.guestbookModerationEnabled ? 'pending' : 'approved',
    };

    setWeddings((prev) =>
      prev.map((w) => {
        if (w.id !== targetWedding.id) return w;
        return {
          ...w,
          wishlist: w.wishlist.map((g) =>
            g.id === record.goalId
              ? {
                  ...g,
                  raisedAmount: g.raisedAmount + record.giftAmountInr,
                  contributorsCount: g.contributorsCount + 1,
                }
              : g
          ),
          contributions: [record, ...(w.contributions || [])],
          recentBlessings: [publicBlessing, ...(w.recentBlessings || [])],
          guestbook: [guestbookItem, ...(w.guestbook || [])],
        };
      })
    );

    recordSparkWrite(1);
    return record;
  };

  const incrementVisitCount = (slug: string) => {
    const clean = normalizeCoupleSlug(slug);
    setWeddings((prev) =>
      prev.map((w) =>
        normalizeCoupleSlug(w.slug) === clean
          ? { ...w, visitsCount: (w.visitsCount || 100) + 1 }
          : w
      )
    );
  };

  // ---------------------------------------------------------------------------
  // Step 3 Super Admin Operations
  // ---------------------------------------------------------------------------

  const updateCommissionSettings = (params: {
    newPercent: number;
    feeEnabled: boolean;
    effectiveDateIso: string;
    reason: string;
    adminEmail: string;
  }) => {
    const safePercent = Math.min(15, Math.max(0, Number(params.newPercent) || 0));
    const safeBps = Math.round(safePercent * 100);
    const prevPercent = commissionSettings.commissionPercent;
    const now = new Date();

    const updatedConfig: CommissionSettingsState = {
      id: 'global_commission_config',
      commissionPercent: safePercent,
      commissionBps: safeBps,
      feeEnabled: params.feeEnabled,
      effectiveAtIso: params.effectiveDateIso || now.toISOString(),
      updatedByAdmin: params.adminEmail,
      updatedAtIso: now.toISOString(),
    };

    const revision: CommissionRevisionEntry = {
      id: `comm_rev_${Date.now()}`,
      previousPercent: prevPercent,
      newPercent: safePercent,
      feeEnabled: params.feeEnabled,
      effectiveDateIso: params.effectiveDateIso || now.toISOString(),
      reason:
        sanitizeUserText(params.reason, 360) ||
        'Updated platform service fee percentage for new gift transactions.',
      adminEmail: params.adminEmail,
      createdAtIso: now.toISOString(),
      displayDate: now.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    setCommissionSettings(updatedConfig);
    setCommissionHistory((prev) => [revision, ...prev]);

    recordAuditLog(
      params.adminEmail,
      'platform_owner',
      'COMMISSION_RATE_CHANGED',
      'global_commission_config',
      `Changed commission from ${prevPercent}% to ${safePercent}% (Fee Enabled: ${
        params.feeEnabled ? 'Yes' : 'No'
      }). Historical transactions remain locked at their creation-time rate. Reason: ${
        revision.reason
      }`
    );

    if (auth.currentUser && auth.currentUser.emailVerified) {
      setDoc(doc(db, 'commissionSettings', 'global_commission_config'), {
        id: 'global_commission_config',
        commissionPercent: safePercent,
        commissionBps: safeBps,
        feeEnabled: params.feeEnabled,
        effectiveAt: Date.now(),
        updatedByAdmin: params.adminEmail,
        updatedAt: Date.now(),
      })
        .then(() => recordSparkWrite(1))
        .catch(() => {});

      setDoc(doc(db, 'commissionHistory', revision.id), {
        id: revision.id,
        previousPercent: prevPercent,
        newPercent: safePercent,
        feeEnabled: params.feeEnabled,
        effectiveDate: revision.effectiveDateIso,
        reason: revision.reason,
        adminEmail: params.adminEmail,
        createdAt: Date.now(),
      })
        .then(() => recordSparkWrite(1))
        .catch(() => {});
    }
  };

  const suspendCoupleAccount = (weddingId: string, reason: string, adminEmail: string) => {
    setWeddings((prev) =>
      prev.map((w) =>
        w.id === weddingId
          ? {
              ...w,
              accountStatus: 'suspended',
              publicationStatus: 'suspended',
            }
          : w
      )
    );
    recordAuditLog(
      adminEmail,
      'platform_admin',
      'COUPLE_ACCOUNT_SUSPENDED',
      weddingId,
      `Suspended couple account and wedding website ${weddingId}. Reason: ${reason}`
    );
  };

  const reactivateCoupleAccount = (weddingId: string, adminEmail: string) => {
    setWeddings((prev) =>
      prev.map((w) =>
        w.id === weddingId
          ? {
              ...w,
              accountStatus: 'active',
              publicationStatus: 'published',
            }
          : w
      )
    );
    recordAuditLog(
      adminEmail,
      'platform_admin',
      'COUPLE_ACCOUNT_REACTIVATED',
      weddingId,
      `Reactivated couple account and restored wedding website ${weddingId}.`
    );
  };

  const suspendWeddingWebsite = (weddingId: string, reason: string, adminEmail: string) => {
    setWeddings((prev) =>
      prev.map((w) =>
        w.id === weddingId
          ? {
              ...w,
              publicationStatus: 'suspended',
            }
          : w
      )
    );
    recordAuditLog(
      adminEmail,
      'platform_admin',
      'WEDDING_WEBSITE_SUSPENDED',
      weddingId,
      `Suspended public wedding website ${weddingId}. Reason: ${reason}`
    );
  };

  const restoreWeddingWebsite = (weddingId: string, adminEmail: string) => {
    setWeddings((prev) =>
      prev.map((w) =>
        w.id === weddingId
          ? {
              ...w,
              publicationStatus: 'published',
            }
          : w
      )
    );
    recordAuditLog(
      adminEmail,
      'platform_admin',
      'WEDDING_WEBSITE_RESTORED',
      weddingId,
      `Restored public wedding website ${weddingId} to published state.`
    );
  };

  const updateManagedTheme = (
    themeId: string,
    updates: Partial<WeddingThemeSpec>,
    adminEmail: string
  ) => {
    setManagedThemes((prev) =>
      prev.map((t) => (t.id === themeId ? { ...t, ...updates } : t))
    );
    recordAuditLog(
      adminEmail,
      'platform_admin',
      'THEME_CONFIG_UPDATED',
      themeId,
      `Updated wedding theme "${themeId}" (${Object.keys(updates).join(', ')}). Existing published websites remain intact.`
    );
  };

  const createManagedTheme = (newTheme: WeddingThemeSpec, adminEmail: string) => {
    setManagedThemes((prev) => [...prev, { ...newTheme, isEnabled: true }]);
    recordAuditLog(
      adminEmail,
      'platform_admin',
      'THEME_CREATED',
      newTheme.id,
      `Created new wedding website theme "${newTheme.name}" (${newTheme.tier}).`
    );
  };

  const submitContentReport = (
    reportInput: Omit<ContentReportItem, 'id' | 'status' | 'createdAtIso' | 'displayDate'>
  ): ContentReportItem => {
    const now = new Date();
    const newReport: ContentReportItem = {
      ...reportInput,
      id: `rep_${Date.now()}`,
      status: 'open',
      createdAtIso: now.toISOString(),
      displayDate: now.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
    };
    setContentReports((prev) => [newReport, ...prev]);
    setWeddings((prev) =>
      prev.map((w) => (w.id === reportInput.weddingId ? { ...w, isReported: true } : w))
    );
    return newReport;
  };

  const updateContentReportStatus = (
    reportId: string,
    status: ContentReportItem['status'],
    adminNotes: string,
    adminEmail: string
  ) => {
    setContentReports((prev) =>
      prev.map((r) => (r.id === reportId ? { ...r, status, adminNotes } : r))
    );
    recordAuditLog(
      adminEmail,
      'platform_admin',
      `CONTENT_REPORT_${status.toUpperCase()}`,
      reportId,
      `Updated content report ${reportId} to "${status}". Notes: ${adminNotes}`
    );
  };

  const createAnnouncement = (
    announcementInput: Omit<PlatformAnnouncement, 'id'>,
    adminEmail: string
  ) => {
    const item: PlatformAnnouncement = {
      ...announcementInput,
      id: `ann_${Date.now()}`,
    };
    setAnnouncements((prev) => [item, ...prev]);
    recordAuditLog(
      adminEmail,
      'platform_admin',
      'ANNOUNCEMENT_CREATED',
      item.id,
      `Created platform announcement "${item.title}".`
    );
  };

  const toggleAnnouncement = (
    announcementId: string,
    isEnabled: boolean,
    adminEmail: string
  ) => {
    setAnnouncements((prev) =>
      prev.map((a) => (a.id === announcementId ? { ...a, isEnabled } : a))
    );
    recordAuditLog(
      adminEmail,
      'platform_admin',
      isEnabled ? 'ANNOUNCEMENT_ENABLED' : 'ANNOUNCEMENT_DISABLED',
      announcementId,
      `${isEnabled ? 'Activated' : 'Deactivated'} platform announcement ${announcementId}.`
    );
  };

  const deleteAnnouncement = (announcementId: string, adminEmail: string) => {
    setAnnouncements((prev) => prev.filter((a) => a.id !== announcementId));
    recordAuditLog(
      adminEmail,
      'platform_admin',
      'ANNOUNCEMENT_DELETED',
      announcementId,
      `Deleted platform announcement ${announcementId}.`
    );
  };

  const addAdministrator = (
    name: string,
    email: string,
    role: 'platform_admin',
    permissions: AdminPermissions,
    actorEmail: string
  ) => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) return;
    const newAdmin: PlatformAdministratorRecord = {
      id: `admin_${Date.now()}`,
      name: sanitizeUserText(name, 80) || 'Platform Administrator',
      email: cleanEmail,
      role,
      status: 'active',
      permissions,
      addedAtDisplay: new Date().toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
    };
    setAdministrators((prev) => [...prev, newAdmin]);
    recordAuditLog(
      actorEmail,
      'platform_owner',
      'ADMIN_GRANTED',
      newAdmin.id,
      `Granted platform_admin access to ${cleanEmail}.`
    );
  };

  const updateAdministratorPermissions = (
    adminId: string,
    permissions: AdminPermissions,
    actorEmail: string
  ) => {
    setAdministrators((prev) =>
      prev.map((a) => {
        // Prevent modifying platform_owner root permissions
        if (a.id !== adminId || a.role === 'platform_owner') return a;
        return { ...a, permissions };
      })
    );
    recordAuditLog(
      actorEmail,
      'platform_owner',
      'ADMIN_PERMISSIONS_UPDATED',
      adminId,
      `Updated granular RBAC permissions for administrator ${adminId}.`
    );
  };

  const revokeAdministrator = (adminId: string, actorEmail: string) => {
    setAdministrators((prev) =>
      prev.map((a) => {
        if (a.id !== adminId || a.role === 'platform_owner') return a;
        return { ...a, status: a.status === 'active' ? 'revoked' : 'active' };
      })
    );
    recordAuditLog(
      actorEmail,
      'platform_owner',
      'ADMIN_ACCESS_TOGGLED',
      adminId,
      `Toggled administrator access status for ${adminId}.`
    );
  };

  const updatePlatformSettings = (
    updates: Partial<Omit<PlatformSettingsState, 'id' | 'livePaymentsEnabled'>>,
    adminEmail: string
  ) => {
    setPlatformSettings((prev) => ({
      ...prev,
      ...updates,
      livePaymentsEnabled: false, // Never enable live payments in Step 3
      updatedAtIso: new Date().toISOString(),
    }));
    recordAuditLog(
      adminEmail,
      'platform_owner',
      'PLATFORM_SETTINGS_UPDATED',
      'global_platform_settings',
      `Updated platform settings (${Object.keys(updates).join(', ')}). Live payment collection remains locked to disabled.`
    );
  };

  // Filter saved wedding cards strictly to the active couple tenant
  const activeCoupleCards = weddingCards.filter(
    (c) => c.weddingId === activeWedding.id || c.weddingSlug === activeWedding.slug
  );

  // Sync Wedding Card metadata to Firestore without storing Base64 or rendered images
  const syncWeddingCardToFirestoreIfAuthenticated = async (card: SavedWeddingCard) => {
    const fbUser = auth.currentUser;
    if (!fbUser || !fbUser.emailVerified || !card.id) return;
    try {
      const uid = fbUser.uid;
      const safePhotoUrl = card.couplePhotoUrl.startsWith('data:image')
        ? SHAGUNLY_IMAGES.demoCouple
        : card.couplePhotoUrl.slice(0, 480);

      const firestoreFormatMap: Record<string, string> = {
        portrait: 'portrait_1080_1920',
        'portrait-4-5': 'portrait_1080_1920',
        square: 'square_1080_1080',
        'premium-portrait': 'premium_portrait_1200_1800',
        landscape: 'landscape_1920_1080',
        'printable-a5': 'printable_a5',
        'printable-a4': 'printable_a4',
        'multi-page': 'multipage_digital',
      };
      const mappedFormatId = firestoreFormatMap[card.formatId] || 'portrait_1080_1920';
      const mappedCardMode =
        card.cardMode === 'multi-page' || card.layoutMode === 'multi-page'
          ? 'multipage'
          : 'single';

      await setDoc(doc(db, 'weddingCards', card.id), {
        id: card.id,
        cardSlug: normalizeCoupleSlug(card.cardSlug),
        weddingId: card.weddingId,
        ownerUserId: uid,
        weddingSlug: normalizeCoupleSlug(card.weddingSlug),
        cardTitle: sanitizeUserText(card.cardTitle, 120),
        templateId: card.templateId.slice(0, 64),
        templateVersion: card.templateVersion || 1,
        formatId: mappedFormatId,
        cardMode: mappedCardMode,
        status: card.status,
        coupleNamesDisplay: sanitizeUserText(card.coupleNamesDisplay, 140),
        weddingDate: sanitizeUserText(card.weddingDate, 60),
        weddingVenue: sanitizeUserText(card.weddingVenue, 160),
        couplePhotoUrl: safePhotoUrl,
        shagunSectionEnabled: Boolean(card.shagunSectionEnabled),
        shagunRequestMessage: sanitizeUserText(card.shagunRequestMessage, 500),
        personalisedWebsiteUrl: card.personalisedWebsiteUrl.slice(0, 300),
        showQrCode: Boolean(card.showQrCode),
        showWebsiteUrl: Boolean(card.showWebsiteUrl),
        qrCodeCaption: sanitizeUserText(card.qrCodeCaption, 120),
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });

      if (card.status === 'published' && activeWedding.privacy?.visibility !== 'private') {
        const cleanCardSlug = normalizeCoupleSlug(card.cardSlug);
        await setDoc(doc(db, 'publicWeddingCards', cleanCardSlug), {
          cardSlug: cleanCardSlug,
          cardId: card.id,
          weddingId: card.weddingId,
          ownerUserId: uid,
          weddingSlug: normalizeCoupleSlug(card.weddingSlug),
          cardTitle: sanitizeUserText(card.cardTitle, 120),
          templateId: card.templateId.slice(0, 64),
          formatId: mappedFormatId,
          cardMode: mappedCardMode,
          status: 'published',
          websiteVisibility: activeWedding.privacy?.visibility || 'public',
          coupleNamesDisplay: sanitizeUserText(card.coupleNamesDisplay, 140),
          weddingDate: sanitizeUserText(card.weddingDate, 60),
          weddingVenue: activeWedding.privacy?.hideVenue
            ? ''
            : sanitizeUserText(card.weddingVenue, 160),
          couplePhotoUrl: safePhotoUrl,
          shagunSectionEnabled: Boolean(card.shagunSectionEnabled),
          shagunRequestMessage: sanitizeUserText(card.shagunRequestMessage, 500),
          personalisedWebsiteUrl: card.personalisedWebsiteUrl.slice(0, 300),
          showQrCode: Boolean(card.showQrCode),
          showWebsiteUrl: Boolean(card.showWebsiteUrl),
          qrCodeCaption: sanitizeUserText(card.qrCodeCaption, 120),
          updatedAt: Date.now(),
        });
        recordSparkWrite(2);
      } else {
        recordSparkWrite(1);
      }
    } catch {
      // Demo tenant fallback
    }
  };

  const saveWeddingCard = (card: SavedWeddingCard, isDraft = false): SavedWeddingCard => {
    const cleanTitle = sanitizeUserText(card.cardTitle || 'Wedding Invitation', 120);
    const slugSuffix =
      cleanTitle
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'card';
    const cardSlug = normalizeCoupleSlug(
      card.cardSlug || `${card.weddingSlug}-${slugSuffix}`
    );

    const updatedCard: SavedWeddingCard = {
      ...card,
      cardTitle: cleanTitle,
      cardSlug,
      weddingId: card.weddingId || activeWedding.id || `wedding_${activeWedding.slug}`,
      ownerUserId: card.ownerUserId || activeWedding.ownerUserId || `uid_${activeWedding.slug}`,
      weddingSlug: card.weddingSlug || activeWedding.slug,
      status: isDraft ? 'draft' : card.status || 'published',
      updatedAtIso: new Date().toISOString(),
    };

    setWeddingCards((prev) => {
      const exists = prev.some((c) => c.id === updatedCard.id);
      if (exists) {
        return prev.map((c) => (c.id === updatedCard.id ? updatedCard : c));
      }
      return [updatedCard, ...prev];
    });

    // Update template popularity if newly saved
    setCardTemplates((prev) =>
      prev.map((t) =>
        t.id === updatedCard.templateId
          ? { ...t, popularityCount: t.popularityCount + 1 }
          : t
      )
    );

    void syncWeddingCardToFirestoreIfAuthenticated(updatedCard);
    return updatedCard;
  };

  const duplicateWeddingCard = (cardId: string): SavedWeddingCard | null => {
    const source = weddingCards.find((c) => c.id === cardId);
    if (!source) return null;
    // Enforce tenant ownership check
    if (
      source.weddingId !== activeWedding.id &&
      source.weddingSlug !== activeWedding.slug
    ) {
      return null;
    }
    const nowIso = new Date().toISOString();
    const newId = `card-${source.weddingSlug}-${Date.now().toString(36)}`;
    const copyTitle = `${source.cardTitle} (Copy)`;
    const copySlug = normalizeCoupleSlug(`${source.cardSlug}-copy-${Date.now().toString(36).slice(-3)}`);

    const duplicated: SavedWeddingCard = {
      ...source,
      id: newId,
      cardTitle: copyTitle,
      cardSlug: copySlug,
      downloadsCount: 0,
      invitationVisitsCount: 0,
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
    };

    setWeddingCards((prev) => [duplicated, ...prev]);
    void syncWeddingCardToFirestoreIfAuthenticated(duplicated);
    return duplicated;
  };

  const renameWeddingCard = (cardId: string, newTitle: string) => {
    const clean = sanitizeUserText(newTitle, 120);
    if (!clean) return;
    setWeddingCards((prev) =>
      prev.map((c) => {
        if (c.id !== cardId) return c;
        if (c.weddingId !== activeWedding.id && c.weddingSlug !== activeWedding.slug) return c;
        return {
          ...c,
          cardTitle: clean,
          updatedAtIso: new Date().toISOString(),
        };
      })
    );
  };

  const deleteWeddingCard = (cardId: string) => {
    const target = weddingCards.find((c) => c.id === cardId);
    if (!target) return;
    if (target.weddingId !== activeWedding.id && target.weddingSlug !== activeWedding.slug) {
      return;
    }
    setWeddingCards((prev) => prev.filter((c) => c.id !== cardId));
    if (auth.currentUser && auth.currentUser.emailVerified) {
      deleteDoc(doc(db, 'weddingCards', cardId)).catch(() => {});
      deleteDoc(doc(db, 'publicWeddingCards', normalizeCoupleSlug(target.cardSlug))).catch(() => {});
    }
  };

  const recordCardDownload = (cardId: string) => {
    setWeddingCards((prev) =>
      prev.map((c) =>
        c.id === cardId ? { ...c, downloadsCount: (c.downloadsCount || 0) + 1 } : c
      )
    );
  };

  const recordCardInvitationVisit = (cardSlug: string) => {
    const clean = normalizeCoupleSlug(cardSlug);
    setWeddingCards((prev) =>
      prev.map((c) =>
        normalizeCoupleSlug(c.cardSlug) === clean
          ? { ...c, invitationVisitsCount: (c.invitationVisitsCount || 0) + 1 }
          : c
      )
    );
  };

  const getWeddingCardBySlug = (cardSlug: string): SavedWeddingCard | null => {
    const clean = normalizeCoupleSlug(cardSlug);
    return (
      weddingCards.find((c) => normalizeCoupleSlug(c.cardSlug) === clean) ||
      weddingCards.find((c) => normalizeCoupleSlug(c.weddingSlug) === clean) ||
      null
    );
  };

  const createCardTemplate = (template: WeddingCardTemplateSpec, adminEmail: string) => {
    setCardTemplates((prev) => [...prev, { ...template, orderIndex: prev.length + 1 }]);
    if (auth.currentUser && auth.currentUser.emailVerified) {
      setDoc(doc(db, 'weddingCardTemplates', template.id), {
        id: template.id,
        name: template.name.slice(0, 100),
        category: template.category,
        tier: template.tier,
        isEnabled: template.isEnabled,
        orderIndex: template.orderIndex,
        backgroundColor: template.backgroundColor,
        primaryTextColor: template.primaryTextColor,
        accentGoldColor: template.accentGoldColor,
        updatedAt: Date.now(),
      })
        .then(() => recordSparkWrite(1))
        .catch(() => {});
    }
    recordAuditLog(
      adminEmail,
      'platform_admin',
      'CARD_TEMPLATE_CREATED',
      template.id,
      `Added wedding card template "${template.name}" (${template.tier}).`
    );
  };

  const updateCardTemplate = (
    templateId: string,
    updates: Partial<WeddingCardTemplateSpec>,
    adminEmail: string
  ) => {
    setCardTemplates((prev) =>
      prev.map((t) => (t.id === templateId ? { ...t, ...updates } : t))
    );
    recordAuditLog(
      adminEmail,
      'platform_admin',
      'CARD_TEMPLATE_UPDATED',
      templateId,
      `Updated wedding card template ${templateId} (${Object.keys(updates).join(', ')}). Existing couple cards remain intact.`
    );
  };

  const reorderCardTemplate = (
    templateId: string,
    direction: 'up' | 'down',
    adminEmail: string
  ) => {
    setCardTemplates((prev) => {
      const idx = prev.findIndex((t) => t.id === templateId);
      if (idx === -1) return prev;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= prev.length) return prev;
      const copy = [...prev];
      const temp = copy[idx];
      copy[idx] = copy[targetIdx];
      copy[targetIdx] = temp;
      return copy.map((item, i) => ({ ...item, orderIndex: i + 1 }));
    });
    recordAuditLog(
      adminEmail,
      'platform_admin',
      'CARD_TEMPLATE_REORDERED',
      templateId,
      `Reordered wedding card template ${templateId} (${direction}).`
    );
  };

  const updatePredefinedShagunMessages = (
    messages: PredefinedShagunMessageOption[],
    adminEmail: string
  ) => {
    setManagedShagunMessages(messages);
    recordAuditLog(
      adminEmail,
      'platform_admin',
      'SHAGUN_MESSAGES_UPDATED',
      'polite_shagun_messages',
      `Updated predefined polite shagun request messages catalog (${messages.length} options).`
    );
  };

  const updatePredefinedQrCaptions = (captions: string[], adminEmail: string) => {
    setManagedQrCaptions(captions);
    recordAuditLog(
      adminEmail,
      'platform_admin',
      'QR_CAPTIONS_UPDATED',
      'qr_code_captions',
      `Updated predefined QR code captions (${captions.length} options).`
    );
  };

  const resetAllDemoTenants = () => {
    localStorage.removeItem(TENANT_STORAGE_KEY);
    localStorage.removeItem(DRAFTS_STORAGE_KEY);
    localStorage.removeItem(WEDDING_CARDS_STORAGE_KEY);
    const freshWeddings = enrichSeededWeddings(INITIAL_SEEDED_WEDDINGS);
    setWeddings(freshWeddings);
    setWeddingCards(buildInitialSeededWeddingCards(freshWeddings));
    setDrafts({});
    setActiveWeddingId(INITIAL_AARAV_ANANYA_DEMO.id || 'wedding_aarav_ananya');
  };

  return (
    <TenantContext.Provider
      value={{
        weddings,
        activeWeddingId,
        activeWedding,
        activeDraft,
        slugRegistry,
        commissionSettings,
        commissionHistory,
        managedThemes,
        platformSettings,
        contentReports,
        announcements,
        administrators,
        auditLogs,
        firestoreUsage,
        setActiveWeddingById,
        setActiveWeddingBySlug,
        getWeddingBySlug,
        getWeddingById,
        checkSlugAvailability,
        createOrRegisterCoupleTenant,
        saveDraftChanges,
        discardDraftChanges,
        publishWeddingChanges,
        setPublicationStatus,
        updateWeddingDirect,
        updateThemeConfig,
        updatePrivacySettings,
        updateVerificationStatus,
        addWishlistGoal,
        updateWishlistGoal,
        duplicateWishlistGoal,
        deleteWishlistGoal,
        reorderWishlistGoals,
        addGalleryPhoto,
        deleteGalleryPhoto,
        addGuestbookEntry,
        moderateGuestbookEntry,
        deleteGuestbookEntry,
        simulateGuestContribution,
        incrementVisitCount,
        resetAllDemoTenants,
        updateCommissionSettings,
        suspendCoupleAccount,
        reactivateCoupleAccount,
        suspendWeddingWebsite,
        restoreWeddingWebsite,
        updateManagedTheme,
        createManagedTheme,
        submitContentReport,
        updateContentReportStatus,
        createAnnouncement,
        toggleAnnouncement,
        deleteAnnouncement,
        addAdministrator,
        updateAdministratorPermissions,
        revokeAdministrator,
        updatePlatformSettings,
        recordAuditLog,
        weddingCards,
        activeCoupleCards,
        cardTemplates,
        managedShagunMessages,
        managedQrCaptions,
        saveWeddingCard,
        duplicateWeddingCard,
        renameWeddingCard,
        deleteWeddingCard,
        recordCardDownload,
        recordCardInvitationVisit,
        getWeddingCardBySlug,
        createCardTemplate,
        updateCardTemplate,
        reorderCardTemplate,
        updatePredefinedShagunMessages,
        updatePredefinedQrCaptions,
      }}
    >
      {children}
    </TenantContext.Provider>
  );
};

export const useTenant = (): TenantContextType => {
  const ctx = useContext(TenantContext);
  if (!ctx) {
    throw new Error('useTenant must be used within a TenantProvider');
  }
  return ctx;
};
