import React, { createContext, useContext, useState, useEffect } from 'react';
import { auth } from '../firebase';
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
  WebsiteMemoryItem,
  resolveWeddingTheme,
  SHAGUNLY_IMAGES,
} from '../data/shagunlyData';
import {
  sanitizeStudioCopy,
  sanitizeStudioUrl,
  buildResolvedWebsiteStudioConfig,
  syncWebsiteThemeToWeddingCard,
} from '../utils/websiteStudioEngine';
import {
  getCelebrationProfile,
  formatHonoreeDisplayNames,
  buildStarterWishlistFromProfile,
} from '../data/celebrationProfiles';
import { defaultCelebrationRepository } from '../repositories/celebrationRepository';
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
import {
  MembershipPlanId,
  MembershipPlanSpec,
  MembershipPlanVersionSnapshot,
  AddOnPackageSpec,
  PromotionalDiscountSpec,
  MembershipUpgradePolicyConfig,
  UserMembershipSnapshot,
  MembershipOrderRecord,
  ManagedCelebrationGuest,
  GuestGroupSpec,
  AccountUsageSummary,
  PublicGuestRsvpViewPayload,
  DesignAssistancePackageId,
  DesignAssistancePackageSpec,
  DesignAssistanceRequestStatus,
  DesignServiceRequestRecord,
  DesignStaffSanitizedWebsiteBrief,
  SeparatedPlatformRevenueReport,
  DEFAULT_MEMBERSHIP_PLANS,
  DEFAULT_ADDON_PACKAGES,
  DEFAULT_PROMOTIONS,
  DEFAULT_UPGRADE_POLICY,
  DEFAULT_GUEST_GROUPS,
  DEFAULT_DESIGN_ASSISTANCE_PACKAGES,
  DESIGN_ASSISTANCE_STATUS_LABELS,
  INITIAL_USER_MEMBERSHIPS,
  INITIAL_MEMBERSHIP_ORDERS,
  INITIAL_SEEDED_GUESTS,
  calculatePackageBuilderSummary,
  calculateSeparatedRevenueReport,
  buildSanitizedDesignStaffBrief,
  evaluateMembershipExpiry,
  evaluateWebsiteStudioEntitlements,
  createInitialFreeShubhMembership,
  getGuestInvitedAttendees,
  normalizeGuestRecord,
  normalizeGuestRsvpForDisplay,
} from '../data/membershipArchitecture';
import {
  type HostConsumedLedger,
  resolveOwnerUserIdForWedding,
  resolveHostMembershipSnapshot,
  hasCelebrationConsumedAllowance,
  computeHostAccountUsageSummary,
  validateNewCelebrationDraftOrPublish,
  validateScheduleEntryAdd,
  validateAndBuildNewGuestRecord,
  findDuplicateGuestInCelebration,
  buildSanitizedPublicRsvpPayload,
} from '../utils/phase3QuotaEngine';
import type { ParsedGuestCsvRowPreview } from '../utils/guestCsvEngine';
import type { WeddingEventItem } from '../data/shagunlyData';
import {
  SecureQrConfigState,
  EmailQuotaMetrics,
} from '../data/secureQrLock';
import {
  DEFAULT_GUESTBOOK_MODERATION_CONFIG,
  DEFAULT_GUEST_REMINDER_TEMPLATES,
  DEFAULT_PLATFORM_LANGUAGES,
  type GuestbookModerationPolicyConfig,
  type GuestReminderTemplateSpec,
  type PlatformLanguageConfigItem,
  isChildRelatedCelebration,
  isGuestMemoriesContributionAllowed,
  validateAndSanitizeGuestSubmission,
} from '../utils/phase5EngagementEngine';
import {
  DEFAULT_PAYMENT_MODE_GOVERNANCE_CONFIG,
  defaultMockSandboxPaymentAdapter,
  buildBahiKhataRecordFromPaymentRequest,
  buildOfflineCashOrPhysicalBahiKhataRecord,
  type PaymentModeGovernanceConfig,
  type GiftingExecutionMode,
  type CommonBahiKhataGiftCategory,
  type ProviderIndependentPaymentRequest,
  type SimulatedProviderWebhookEvent,
  type ProviderWebhookProcessResult,
} from '../services/providerIndependentGiftingEngine';
import {
  DEFAULT_SUPER_ADMIN_BAHI_KHATA_GOVERNANCE_CONFIG,
  buildManualBahiKhataGiftRecord,
  applyControlledBahiKhataCorrection,
  buildUpdatedCelebrationModeState,
  type SuperAdminBahiKhataGovernanceConfig,
  type CreateManualBahiKhataGiftInput,
} from '../utils/smartBahiKhataEngine';
import type {
  BahiKhataCorrectionAuditEntry,
  BahiKhataReconciliationDiscrepancyType,
  BahiKhataThankYouStatus,
} from '../data/shagunlyData';

const TENANT_STORAGE_KEY = 'shagunly_saas_tenants_v4';
const DRAFTS_STORAGE_KEY = 'shagunly_saas_drafts_v3';
const ACTIVE_TENANT_ID_KEY = 'shagunly_active_wedding_id_v3';
const COMMISSION_STORAGE_KEY = 'shagunly_commission_settings_v3';
const COMMISSION_HISTORY_KEY = 'shagunly_commission_history_v3';
const THEMES_STORAGE_KEY = 'shagunly_managed_themes_v5_phase4';
const PLATFORM_SETTINGS_KEY = 'shagunly_platform_settings_v4';
const REPORTS_STORAGE_KEY = 'shagunly_content_reports_v3';
const ANNOUNCEMENTS_STORAGE_KEY = 'shagunly_announcements_v4';
const ADMINS_STORAGE_KEY = 'shagunly_admin_registry_v3';
const AUDIT_LOGS_STORAGE_KEY = 'shagunly_audit_logs_v3';
const WEDDING_CARDS_STORAGE_KEY = 'shagunshri_wedding_cards_v2';
const CARD_TEMPLATES_STORAGE_KEY = 'shagunshri_card_templates_v2_vibrant';
const SHAGUN_MESSAGES_STORAGE_KEY = 'shagunshri_shagun_messages_v1';
const QR_CAPTIONS_STORAGE_KEY = 'shagunshri_qr_captions_v1';
// V2.0 Membership & Package Storage Keys
const MEMBERSHIP_PLANS_STORAGE_KEY = 'shagunshri_v2_membership_plans';
const MEMBERSHIP_VERSIONS_STORAGE_KEY = 'shagunshri_v2_membership_versions';
const USER_MEMBERSHIPS_STORAGE_KEY = 'shagunshri_v2_user_memberships_p2';
const ADDON_PACKAGES_STORAGE_KEY = 'shagunshri_v2_addon_packages';
const MEMBERSHIP_ORDERS_STORAGE_KEY = 'shagunshri_v2_membership_orders';
const PROMOTIONS_STORAGE_KEY = 'shagunshri_v2_promotions';
const UPGRADE_POLICY_STORAGE_KEY = 'shagunshri_v2_upgrade_policy';
// Phase 3 Storage Keys
const CONSUMED_LEDGER_STORAGE_KEY = 'shagunshri_v3_consumed_ledger';
const GUEST_GROUPS_STORAGE_KEY = 'shagunshri_v3_guest_groups';
// Phase 5 Storage Keys
const REMINDER_TEMPLATES_STORAGE_KEY = 'shagunshri_v5_reminder_templates';
// Phase 6 & 7 Isolated Sandbox Storage Keys
const PAYMENT_GOVERNANCE_STORAGE_KEY = 'shagunshri_v6_payment_governance_sandbox';
const ISOLATED_PAYMENT_REQUESTS_STORAGE_KEY = 'shagunshri_v6_isolated_payment_requests_sandbox';
const BAHI_KHATA_GOVERNANCE_STORAGE_KEY = 'shagunshri_v7_bahi_khata_governance_sandbox';
// Phase 8.5 Revised Business Model & Design Assistance Storage Keys
const CATALOG_PHASE85_MIGRATED_KEY = 'shagunshri_v85_catalog_migrated_v2';
const DESIGN_PACKAGES_STORAGE_KEY = 'shagunshri_v85_design_assistance_packages';
const DESIGN_REQUESTS_STORAGE_KEY = 'shagunshri_v85_design_service_requests';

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
  /** Phase 5: Feature availability toggles, Guestbook moderation & Supported languages */
  guestMemoriesContributionEnabled?: boolean;
  multilingualSupportEnabled?: boolean;
  postCelebrationModeEnabled?: boolean;
  guestbookModerationConfig?: GuestbookModerationPolicyConfig;
  supportedLanguages?: PlatformLanguageConfigItem[];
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
  upiTransactionRef?: string;
  contributionMode?: 'direct_upi_shagun' | 'wishlist_goal_upi';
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
  ) => { success: boolean; error?: string; requiresUpgrade?: boolean; wedding?: DemoWeddingData };
  setPublicationStatus: (
    weddingId: string,
    status: PublicationStatusType,
    actorEmail?: string
  ) => { success: boolean; error?: string; requiresUpgrade?: boolean };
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
  submitGuestbookWish: (params: {
    weddingId: string;
    guestName: string;
    relation: string;
    message: string;
  }) => { success: boolean; error?: string; entry?: GuestbookEntry };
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
  reorderManagedTheme: (themeId: string, direction: 'up' | 'down', adminEmail: string) => void;
  addCelebrationMemory: (
    weddingId: string,
    memory: Omit<WebsiteMemoryItem, 'id' | 'createdAtDisplay'>
  ) => { success: boolean; error?: string; memory?: WebsiteMemoryItem };
  submitGuestMemoryContribution: (
    weddingId: string,
    input: {
      title: string;
      authorName: string;
      authorRelation: string;
      message: string;
      photoUrl: string;
      eventTag?: string;
    }
  ) => { success: boolean; error?: string; memory?: WebsiteMemoryItem };
  moderateCelebrationMemory: (
    weddingId: string,
    memoryId: string,
    status: 'approved' | 'pending' | 'hidden'
  ) => void;
  deleteCelebrationMemory: (weddingId: string, memoryId: string) => void;
  // Phase 5: Guest Reminder Templates
  reminderTemplates: GuestReminderTemplateSpec[];
  updateReminderTemplate: (
    templateId: string,
    updates: Partial<GuestReminderTemplateSpec>,
    actorEmail?: string
  ) => void;
  syncWebsiteThemeToCoupleCards: (
    weddingId: string,
    cardId?: string
  ) => { syncedCount: number };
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
  archiveWeddingCard: (cardId: string) => SavedWeddingCard | null;
  restoreWeddingCard: (cardId: string, targetStatus?: 'draft' | 'published') => SavedWeddingCard | null;
  syncSingleCardWithWebsiteTheme: (cardId: string) => SavedWeddingCard | null;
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
  // V2.0 Membership Architecture, Direct UPI & Digital Bahi-Khata State & Methods
  membershipPlans: MembershipPlanSpec[];
  membershipPlanVersions: MembershipPlanVersionSnapshot[];
  userMemberships: Record<string, UserMembershipSnapshot>;
  activeMembership: UserMembershipSnapshot;
  addOnPackages: AddOnPackageSpec[];
  membershipOrders: MembershipOrderRecord[];
  promotions: PromotionalDiscountSpec[];
  upgradePolicy: MembershipUpgradePolicyConfig;
  getUserMembershipForWedding: (weddingId: string) => UserMembershipSnapshot;
  purchaseOrUpgradeMembershipTestMode: (params: {
    weddingId?: string;
    planId: MembershipPlanId;
    selectedAddOnQuantities: Record<string, number>;
    promoCode?: string;
    selectedDesignPackageId?: DesignAssistancePackageId | null;
    designWebsitesCount?: number;
    resumePublishWeddingId?: string;
  }) => {
    success: boolean;
    error?: string;
    membership?: UserMembershipSnapshot;
    order?: MembershipOrderRecord;
    designRequests?: DesignServiceRequestRecord[];
    autoPublishedWedding?: DemoWeddingData;
  };
  reportGuestDirectUpiContribution: (input: SimulateContributionInput) => ContributionRecord;
  reconcileBahiKhataContribution: (
    weddingId: string,
    contributionId: string,
    action: 'confirm' | 'reject'
  ) => { success: boolean; error?: string };
  bulkConfirmPendingContributions: (
    weddingId: string,
    options?: {
      selectedIds?: string[];
      hostAcknowledged?: boolean;
    }
  ) => {
    success: boolean;
    confirmedCount: number;
    skippedSuspiciousCount?: number;
    error?: string;
  };
  addManagedGuest: (
    weddingId: string,
    guestInput: Omit<ManagedCelebrationGuest, 'id' | 'weddingId' | 'addedAtIso'>
  ) => { success: boolean; error?: string; guest?: ManagedCelebrationGuest };
  updateManagedGuest: (
    weddingId: string,
    guestId: string,
    updates: Partial<ManagedCelebrationGuest>
  ) => { success: boolean; error?: string; guest?: ManagedCelebrationGuest };
  bulkImportManagedGuests: (
    weddingId: string,
    rows: ParsedGuestCsvRowPreview[]
  ) => {
    success: boolean;
    importedCount: number;
    skippedDuplicatesCount: number;
    skippedOverQuotaCount: number;
    error?: string;
  };
  updateManagedGuestRsvp: (
    weddingId: string,
    guestId: string,
    rsvpStatus: ManagedCelebrationGuest['rsvpStatus'],
    confirmedAttendees?: number
  ) => { success: boolean; error?: string };
  markGuestInvitationSharedManual: (weddingId: string, guestId: string) => void;
  removeManagedGuest: (
    weddingId: string,
    guestId: string
  ) => { success: boolean; quotaRestored: boolean; message: string };
  // Phase 3: Host Account Usage, Celebration Lifecycle, Ceremony Schedule, Groups & Tokenized RSVP
  activeAccountUsageSummary: AccountUsageSummary;
  activeHostCelebrations: DemoWeddingData[];
  getAccountUsageSummaryForWedding: (weddingId: string) => AccountUsageSummary;
  getGuestGroupsForWedding: (weddingId: string) => GuestGroupSpec[];
  addCustomGuestGroup: (
    weddingId: string,
    groupName: string
  ) => { success: boolean; error?: string; group?: GuestGroupSpec };
  removeCustomGuestGroup: (weddingId: string, groupId: string) => void;
  createIndependentCelebration: (
    payload: Partial<DemoWeddingData> & { email?: string; targetStatus?: 'draft' | 'published' }
  ) => { success: boolean; error?: string; celebration?: DemoWeddingData };
  archiveCelebration: (weddingId: string) => { success: boolean; error?: string };
  deleteCelebration: (weddingId: string) => { success: boolean; error?: string };
  addCelebrationCeremony: (
    weddingId: string,
    ceremony: Omit<WeddingEventItem, 'id'>
  ) => { success: boolean; error?: string };
  removeCelebrationCeremony: (weddingId: string, eventId: string) => void;
  getSanitizedPublicRsvpByToken: (token: string) => Promise<PublicGuestRsvpViewPayload | null>;
  submitPublicGuestRsvpByToken: (params: {
    token: string;
    rsvpStatus: 'awaiting_response' | 'attending' | 'not_attending' | 'maybe';
    confirmedAttendees: number;
  }) => Promise<{ success: boolean; error?: string; payload?: PublicGuestRsvpViewPayload }>;
  // Super Admin V2.0 Membership & Revenue Controls
  updateMembershipPlan: (
    planId: MembershipPlanId,
    updates: Partial<MembershipPlanSpec>,
    reason: string,
    adminEmail: string
  ) => void;
  createMembershipPlan: (newPlan: MembershipPlanSpec, adminEmail: string) => void;
  updateAddOnPackage: (
    addOnId: string,
    updates: Partial<AddOnPackageSpec>,
    adminEmail: string
  ) => void;
  createAddOnPackage: (newAddOn: AddOnPackageSpec, adminEmail: string) => void;
  createOrUpdatePromotion: (promo: PromotionalDiscountSpec, adminEmail: string) => void;
  togglePromotionStatus: (promoId: string, isEnabled: boolean, adminEmail: string) => void;
  updateUpgradePolicy: (
    updates: Partial<MembershipUpgradePolicyConfig>,
    adminEmail: string
  ) => void;
  grantComplimentaryMembership: (params: {
    weddingId: string;
    planId: MembershipPlanId;
    reason: string;
    adminEmail: string;
  }) => { success: boolean; membership?: UserMembershipSnapshot };
  // Phase 1.5 — Secure QR Lock & Payment Security State & Methods
  secureQrStateByWedding: Record<string, SecureQrConfigState>;
  secureQrFetchStatusByWedding: Record<string, 'idle' | 'loading' | 'verified' | 'error'>;
  activeSecureQrState: SecureQrConfigState | null;
  emailQuotaMetrics: EmailQuotaMetrics | null;
  refreshSecureQrState: (weddingId?: string, bearerToken?: string) => Promise<SecureQrConfigState | null>;
  applyAuthoritativeSecureQrState: (state: SecureQrConfigState) => void;
  triggerEmergencyFreezeGifting: (params: {
    weddingId: string;
    actorEmail: string;
    actorRole: 'wedding_owner' | 'platform_owner' | 'platform_admin';
    reason?: string;
    bearerToken?: string;
  }) => Promise<{ success: boolean; error?: string; state?: SecureQrConfigState }>;
  // Phase 6 — Provider-Independent Digital Gifting Architecture & Isolated Payment Lifecycle
  paymentGovernanceConfig: PaymentModeGovernanceConfig;
  updatePaymentGovernanceConfig: (
    patch: Partial<PaymentModeGovernanceConfig>,
    adminEmail?: string
  ) => void;
  toggleCelebrationGiftingSuspension: (
    weddingId: string,
    suspended: boolean,
    reason: string,
    adminEmail?: string
  ) => void;
  isolatedPaymentRequests: ProviderIndependentPaymentRequest[];
  createSimulatedPaymentRequest: (params: {
    weddingId: string;
    giftingModeOverride?: GiftingExecutionMode;
    giftCategory: CommonBahiKhataGiftCategory;
    goalId?: string | null;
    amountInr: number;
    contributorDisplayName: string;
    contributorRelation: string;
    isAnonymous: boolean;
    blessingMessage: string;
  }) => {
    success: boolean;
    error?: string;
    request?: ProviderIndependentPaymentRequest;
  };
  markGuestIHavePaid: (
    paymentRequestId: string,
    guestProvidedUtr?: string
  ) => {
    success: boolean;
    error?: string;
    request?: ProviderIndependentPaymentRequest;
    contribution?: ContributionRecord;
  };
  triggerSimulatedProviderNotification: (params: {
    paymentRequestId: string;
    scenario:
      | 'valid_verified'
      | 'duplicate_event'
      | 'wrong_amount'
      | 'wrong_recipient'
      | 'wrong_currency'
      | 'cross_celebration'
      | 'delayed_expired'
      | 'conflicting_status'
      | 'failed'
      | 'expired';
  }) => ProviderWebhookProcessResult;
  recordOfflineCashOrPhysicalGift: (params: {
    weddingId: string;
    giftCategory: 'cash_gift' | 'physical_gift';
    contributorDisplayName: string;
    contributorRelation: string;
    amountInr: number;
    physicalGiftDescription?: string;
    blessingMessage?: string;
  }) => {
    success: boolean;
    error?: string;
    record?: ContributionRecord;
  };
  // Phase 7 — Smart Bahi-Khata & Intelligent Reconciliation Methods
  bahiKhataGovernanceConfig: SuperAdminBahiKhataGovernanceConfig;
  updateBahiKhataGovernanceConfig: (
    patch: Partial<SuperAdminBahiKhataGovernanceConfig>,
    adminEmail?: string
  ) => void;
  recordManualSmartBahiKhataGift: (
    input: Omit<CreateManualBahiKhataGiftInput, 'explicitManualWishlistGoal'> & {
      explicitManualWishlistGoalId?: string;
    }
  ) => {
    success: boolean;
    error?: string;
    record?: ContributionRecord;
  };
  updateContributionThankYouStatus: (params: {
    weddingId: string;
    contributionId: string;
    thankYouStatus: BahiKhataThankYouStatus;
    language?: 'en' | 'hi';
  }) => { success: boolean; error?: string };
  applySmartBahiKhataCorrection: (params: {
    weddingId: string;
    contributionId: string;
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
  }) => {
    success: boolean;
    error?: string;
    updatedRecord?: ContributionRecord;
    auditEntry?: BahiKhataCorrectionAuditEntry;
  };
  toggleHostCelebrationMode: (
    weddingId: string,
    enable: boolean
  ) => {
    success: boolean;
    bannerMessage: string;
    postCelebrationQueueCount: number;
  };
  // Phase 8.5 — We Design For You (Human-Delivered) & Separated Platform Revenue
  designAssistancePackages: DesignAssistancePackageSpec[];
  designServiceRequests: DesignServiceRequestRecord[];
  separatedRevenueReport: SeparatedPlatformRevenueReport;
  updateDesignAssistancePackage: (
    packageId: DesignAssistancePackageId,
    updates: Partial<DesignAssistancePackageSpec>,
    adminEmail: string
  ) => void;
  submitDesignServiceRequest: (params: {
    weddingId: string;
    packageId: DesignAssistancePackageId;
    preferredThemeId: string;
    preferredColours: string;
    celebrationDate: string;
    designInstructions: string;
    additionalRequirements?: string;
    approvedPhotoUrls?: string[];
  }) => {
    success: boolean;
    error?: string;
    request?: DesignServiceRequestRecord;
  };
  assignDesignStaffToRequest: (params: {
    requestId: string;
    staffEmail: string;
    staffName: string;
    adminEmail: string;
  }) => { success: boolean; error?: string };
  updateDesignServiceRequestStatus: (params: {
    requestId: string;
    status: DesignAssistanceRequestStatus;
    actorRole: 'host' | 'super_admin' | 'design_staff';
    actorEmail: string;
    previewNotes?: string;
    note?: string;
  }) => { success: boolean; error?: string; request?: DesignServiceRequestRecord };
  requestDesignRevision: (params: {
    requestId: string;
    revisionNote: string;
    hostEmail: string;
  }) => { success: boolean; error?: string; request?: DesignServiceRequestRecord };
  approveDesignServicePreview: (params: {
    requestId: string;
    hostEmail: string;
    note?: string;
  }) => { success: boolean; error?: string; request?: DesignServiceRequestRecord };
  getSanitizedDesignRequestsForStaff: (staffEmail?: string) => DesignStaffSanitizedWebsiteBrief[];
}

const DEFAULT_COMMISSION_SETTINGS: CommissionSettingsState = {
  id: 'global_commission_config',
  commissionPercent: 0,
  commissionBps: 0,
  feeEnabled: false,
  effectiveAtIso: '2026-11-28T00:00:00.000Z',
  updatedByAdmin: 'founder@shagunly.in',
  updatedAtIso: '2026-11-28T00:00:00.000Z',
};

const DEFAULT_COMMISSION_HISTORY: CommissionRevisionEntry[] = [
  {
    id: 'comm_rev_v2_zero',
    previousPercent: 3,
    newPercent: 0,
    feeEnabled: false,
    effectiveDateIso: '2026-11-28T00:00:00.000Z',
    reason:
      'ShagunShri V2.0 Migration: Deprecated compulsory 3% gift commission in favour of 100% Shagun Direct UPI gifting and one-time Membership Plans. Historical V1 records remain archived at creation-time rate.',
    adminEmail: 'founder@shagunly.in',
    createdAtIso: '2026-11-28T00:00:00.000Z',
    displayDate: '28 Nov 2026 · 09:00 AM',
  },
  {
    id: 'comm_rev_initial',
    previousPercent: 3,
    newPercent: 3,
    feeEnabled: true,
    effectiveDateIso: '2026-11-01T00:00:00.000Z',
    reason: 'Initial ShagunShri V1 launch commission configuration (3.00% / 300 bps standard platform service fee — Archived).',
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
    'ShagunShri isolates celebration host PII from public celebration pages and never collects Aadhaar, PAN, or raw bank credentials directly.',
  termsOfServiceSummary:
    'Free to Design. Pay to Publish. Celebrate Without Gift Commission. Families design private celebration previews on Shubh (15 days, up to 5 demo guests, 0 Website Publication Credits) and purchase one-time memberships from Samriddhi (₹499) for live publication across all 13 occasion categories with 0% ShagunShri gift commission. Optional third-party payment providers, if enabled later, may levy separate gateway charges.',
  refundPolicySummary:
    'Website Publication Credits are non-restorable once a celebration website is published. Archiving or deleting a published site does not restore credits. Human-delivered We Design For You packages are governed by package revision limits (0, 1, or 2 rounds) and exclude locked software entitlements. All sandbox checkouts operate with real billing disabled.',
  updatedAtIso: '2026-11-28T10:00:00.000Z',
  guestMemoriesContributionEnabled: true,
  multilingualSupportEnabled: true,
  postCelebrationModeEnabled: true,
  guestbookModerationConfig: DEFAULT_GUESTBOOK_MODERATION_CONFIG,
  supportedLanguages: DEFAULT_PLATFORM_LANGUAGES,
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
    adminNotes: 'Reviewed itinerary — verified authentic Alibaug residence address. Cleared.',
    createdAtIso: '2026-11-25T14:20:00.000Z',
    displayDate: '25 Nov 2026',
  },
];

const DEFAULT_ANNOUNCEMENTS: PlatformAnnouncement[] = [
  {
    id: 'ann_2026_1',
    title: 'ShagunShri V2.0 Multi-Celebration Architecture Live',
    description:
      'Create personalised celebration pages across all 13 occasions with Direct UPI Shagun, Dedicated Gift Wishlists, Digital Bahi-Khata, and 0% gift commission.',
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

const SYNTHETIC_DEMO_WEDDING_IDS = new Set([
  'wedding_aarav_ananya',
  'wedding_rahul_priya',
  'wedding_aman_riya',
  'wedding_kavya_50th',
]);

function enrichSeededWeddings(rawList: DemoWeddingData[]): DemoWeddingData[] {
  return rawList.map((w, idx) => {
    const isSyntheticDemo = SYNTHETIC_DEMO_WEDDING_IDS.has(w.id || '');
    const seededDemo = isSyntheticDemo
      ? INITIAL_SEEDED_WEDDINGS.find((s) => s.id === w.id)
      : undefined;
    const baseThemeConfig = w.themeConfig || seededDemo?.themeConfig;
    const migratedThemeConfig: DemoWeddingData['themeConfig'] =
      isSyntheticDemo && baseThemeConfig && !baseThemeConfig.websiteLayout
        ? {
            ...baseThemeConfig,
            websiteLayout: 'premium-tab-grid',
            sectionVisibility: {
              ...baseThemeConfig.sectionVisibility,
              memories: baseThemeConfig.sectionVisibility?.memories ?? true,
              digital_invitation:
                baseThemeConfig.sectionVisibility?.digital_invitation ?? true,
            },
          }
        : baseThemeConfig;

    return {
    ...w,
    themeConfig: migratedThemeConfig,
    accountStatus: w.accountStatus || 'active',
    createdAtIso: w.createdAtIso || `2026-11-${10 + idx * 5}T10:00:00.000Z`,
    celebrationCategory: w.celebrationCategory || 'Wedding',
    recipientUpiId: w.recipientUpiId || `${w.slug.replace(/-/g, '.')}@okicici`,
    recipientAccountHolder: w.recipientAccountHolder || w.coupleNames,
    hasConsumedCelebrationAllowance:
      w.hasConsumedCelebrationAllowance ?? (w.publicationStatus !== 'draft'),
    managedGuests: (
      w.managedGuests && w.managedGuests.length > 0
        ? w.managedGuests
        : INITIAL_SEEDED_GUESTS[w.id || ''] || []
    ).map((g) => normalizeGuestRecord(g, w.ownerUserId)),
    contributions: (w.contributions || []).map((c) => {
      const isLegacyV1 = c.contributionMode === 'legacy_v1_archive' || (c.appliedCommissionPercent ?? 0) > 0;
      const pct = isLegacyV1 ? (c.appliedCommissionPercent ?? 3) : 0;
      const calc = calculateDetailedCommissionBreakdownPaise(
        c.giftAmountInr,
        pct,
        isLegacyV1
      );
      return {
        ...c,
        appliedCommissionPercent: pct,
        appliedCommissionBps: Math.round(pct * 100),
        bahiKhataStatus:
          c.bahiKhataStatus ||
          (c.paymentStatus === 'pending' ? 'pending_verification' : 'confirmed'),
        contributionMode:
          c.contributionMode || (isLegacyV1 ? 'legacy_v1_archive' : 'wishlist_goal_upi'),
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
  };
  });
}

function loadFromStorage<T>(key: string, fallback: T): T {
  return defaultCelebrationRepository.loadLocal(key, fallback);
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
  const [managedThemes, setManagedThemes] = useState<WeddingThemeSpec[]>(() => {
    const stored = loadFromStorage<WeddingThemeSpec[] | null>(THEMES_STORAGE_KEY, null);
    if (Array.isArray(stored) && stored.length >= WEDDING_THEMES.length) {
      return stored;
    }
    return WEDDING_THEMES.map((t, idx) => ({
      ...t,
      orderIndex: t.orderIndex ?? idx,
      version: t.version ?? 1,
      isEnabled: t.isEnabled ?? true,
    }));
  });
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
  const [reminderTemplates, setReminderTemplates] = useState<GuestReminderTemplateSpec[]>(() =>
    loadFromStorage(REMINDER_TEMPLATES_STORAGE_KEY, DEFAULT_GUEST_REMINDER_TEMPLATES)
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

  // Sync global commissionSettings via repository on mount (single one-shot read)
  useEffect(() => {
    let mounted = true;
    async function syncPublicConfigsFromRepository() {
      const remote = await defaultCelebrationRepository.fetchPublicCommissionConfig({
        onRead: recordSparkRead,
      });
      if (mounted && remote) {
        setCommissionSettings((prev) => ({
          ...prev,
          commissionPercent: Number(remote.commissionPercent ?? prev.commissionPercent),
          commissionBps: Number(remote.commissionBps ?? prev.commissionBps),
          feeEnabled: Boolean(remote.feeEnabled ?? prev.feeEnabled),
        }));
      }
    }
    void syncPublicConfigsFromRepository();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    defaultCelebrationRepository.saveLocal(TENANT_STORAGE_KEY, weddings);
  }, [weddings]);

  useEffect(() => {
    defaultCelebrationRepository.saveLocal(DRAFTS_STORAGE_KEY, drafts);
  }, [drafts]);

  useEffect(() => {
    defaultCelebrationRepository.saveLocal(ACTIVE_TENANT_ID_KEY, activeWeddingId);
  }, [activeWeddingId]);

  useEffect(() => {
    defaultCelebrationRepository.saveLocal(COMMISSION_STORAGE_KEY, commissionSettings);
  }, [commissionSettings]);

  useEffect(() => {
    defaultCelebrationRepository.saveLocal(COMMISSION_HISTORY_KEY, commissionHistory);
  }, [commissionHistory]);

  useEffect(() => {
    defaultCelebrationRepository.saveLocal(THEMES_STORAGE_KEY, managedThemes);
  }, [managedThemes]);

  useEffect(() => {
    defaultCelebrationRepository.saveLocal(PLATFORM_SETTINGS_KEY, platformSettings);
  }, [platformSettings]);

  useEffect(() => {
    defaultCelebrationRepository.saveLocal(REPORTS_STORAGE_KEY, contentReports);
  }, [contentReports]);

  useEffect(() => {
    defaultCelebrationRepository.saveLocal(ANNOUNCEMENTS_STORAGE_KEY, announcements);
  }, [announcements]);

  useEffect(() => {
    defaultCelebrationRepository.saveLocal(ADMINS_STORAGE_KEY, administrators);
  }, [administrators]);

  useEffect(() => {
    defaultCelebrationRepository.saveLocal(AUDIT_LOGS_STORAGE_KEY, auditLogs);
  }, [auditLogs]);

  useEffect(() => {
    defaultCelebrationRepository.saveLocal(REMINDER_TEMPLATES_STORAGE_KEY, reminderTemplates);
  }, [reminderTemplates]);

  // Digital Celebration Card Studio State
  const [cardTemplates, setCardTemplates] = useState<WeddingCardTemplateSpec[]>(() => {
    const parsed = loadFromStorage<WeddingCardTemplateSpec[] | null>(CARD_TEMPLATES_STORAGE_KEY, null);
    if (Array.isArray(parsed) && parsed.length >= 10) {
      const mergedDefaults = WEDDING_CARD_TEMPLATES.map((freshTpl) => {
        const existing = parsed.find((p) => p.id === freshTpl.id);
        return existing
          ? {
              ...freshTpl,
              isEnabled: existing.isEnabled ?? freshTpl.isEnabled,
              tier: existing.tier ?? freshTpl.tier,
              tierCategory: existing.tierCategory ?? freshTpl.tierCategory,
              minTierOrder: existing.minTierOrder ?? freshTpl.minTierOrder,
              templateVersion: existing.templateVersion ?? freshTpl.templateVersion ?? 1,
              defaultAnimationEffect:
                existing.defaultAnimationEffect ?? freshTpl.defaultAnimationEffect,
              orderIndex: existing.orderIndex ?? freshTpl.orderIndex,
              popularityCount: existing.popularityCount ?? freshTpl.popularityCount,
            }
          : freshTpl;
      });
      const customExtras = parsed.filter(
        (p) => !WEDDING_CARD_TEMPLATES.some((d) => d.id === p.id)
      );
      return [...mergedDefaults, ...customExtras];
    }
    return WEDDING_CARD_TEMPLATES;
  });

  const [managedShagunMessages, setManagedShagunMessages] = useState<
    PredefinedShagunMessageOption[]
  >(() => {
    const parsed = loadFromStorage<PredefinedShagunMessageOption[] | null>(
      SHAGUN_MESSAGES_STORAGE_KEY,
      null
    );
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : POLITE_SHAGUN_MESSAGES;
  });

  const [managedQrCaptions, setManagedQrCaptions] = useState<string[]>(() => {
    const parsed = loadFromStorage<string[] | null>(QR_CAPTIONS_STORAGE_KEY, null);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : QR_CODE_CAPTION_OPTIONS;
  });

  const [weddingCards, setWeddingCards] = useState<SavedWeddingCard[]>(() => {
    const freshSeeded = buildInitialSeededWeddingCards(enrichSeededWeddings(INITIAL_SEEDED_WEDDINGS));
    const parsed = loadFromStorage<SavedWeddingCard[] | null>(WEDDING_CARDS_STORAGE_KEY, null);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.map((c) => ({
        ...c,
        formatId: c.formatId === 'premium-portrait' ? 'portrait' : c.formatId || 'portrait',
        layoutMode: c.layoutMode || (c.cardMode === 'multi-page' ? 'multi-page' : 'detailed'),
        showAuspiciousInvocation: c.showAuspiciousInvocation ?? true,
      }));
    }
    return freshSeeded;
  });

  useEffect(() => {
    defaultCelebrationRepository.saveLocal(CARD_TEMPLATES_STORAGE_KEY, cardTemplates);
  }, [cardTemplates]);

  useEffect(() => {
    defaultCelebrationRepository.saveLocal(SHAGUN_MESSAGES_STORAGE_KEY, managedShagunMessages);
  }, [managedShagunMessages]);

  useEffect(() => {
    defaultCelebrationRepository.saveLocal(QR_CAPTIONS_STORAGE_KEY, managedQrCaptions);
  }, [managedQrCaptions]);

  useEffect(() => {
    defaultCelebrationRepository.saveLocal(WEDDING_CARDS_STORAGE_KEY, weddingCards);
  }, [weddingCards]);

  // V2.0 -> Phase 8.5 Revised Business Model Catalog Migration (preserves historical userMemberships & membershipOrders!)
  const hasMigratedCatalogV2 = (() => {
    if (typeof window === 'undefined') return true;
    const flag = localStorage.getItem(CATALOG_PHASE85_MIGRATED_KEY);
    if (flag === 'true') return true;
    const storedPlans = loadFromStorage<MembershipPlanSpec[] | null>(MEMBERSHIP_PLANS_STORAGE_KEY, null);
    const needsMigration =
      !storedPlans ||
      storedPlans.some(
        (p) =>
          (p.id === 'samriddhi' && (p.joiningFeePaise === 39900 || p.version < 2)) ||
          (p.id === 'shubh' && p.eventLimit > 0 && p.version < 2)
      );
    if (needsMigration) {
      defaultCelebrationRepository.saveLocal(MEMBERSHIP_PLANS_STORAGE_KEY, DEFAULT_MEMBERSHIP_PLANS);
      defaultCelebrationRepository.saveLocal(ADDON_PACKAGES_STORAGE_KEY, DEFAULT_ADDON_PACKAGES);
      defaultCelebrationRepository.saveLocal(PROMOTIONS_STORAGE_KEY, DEFAULT_PROMOTIONS);
    }
    localStorage.setItem(CATALOG_PHASE85_MIGRATED_KEY, 'true');
    return true;
  })();
  void hasMigratedCatalogV2;

  const [membershipPlans, setMembershipPlans] = useState<MembershipPlanSpec[]>(() =>
    loadFromStorage(MEMBERSHIP_PLANS_STORAGE_KEY, DEFAULT_MEMBERSHIP_PLANS)
  );
  const [membershipPlanVersions, setMembershipPlanVersions] = useState<
    MembershipPlanVersionSnapshot[]
  >(() =>
    loadFromStorage(
      MEMBERSHIP_VERSIONS_STORAGE_KEY,
      DEFAULT_MEMBERSHIP_PLANS.map((p) => ({
        id: `${p.id}_v${p.version}`,
        planId: p.id,
        version: p.version,
        snapshot: p,
        changedByEmail: 'founder@shagunly.in',
        changeReason: 'Phase 8.5 Revised Business Model & Paid Website Publication Catalog',
        createdAtIso: p.updatedAtIso,
      }))
    )
  );
  const [userMemberships, setUserMemberships] = useState<Record<string, UserMembershipSnapshot>>(
    () => loadFromStorage(USER_MEMBERSHIPS_STORAGE_KEY, INITIAL_USER_MEMBERSHIPS)
  );
  const [addOnPackages, setAddOnPackages] = useState<AddOnPackageSpec[]>(() =>
    loadFromStorage(ADDON_PACKAGES_STORAGE_KEY, DEFAULT_ADDON_PACKAGES)
  );
  const [membershipOrders, setMembershipOrders] = useState<MembershipOrderRecord[]>(() =>
    loadFromStorage(MEMBERSHIP_ORDERS_STORAGE_KEY, INITIAL_MEMBERSHIP_ORDERS)
  );
  const [promotions, setPromotions] = useState<PromotionalDiscountSpec[]>(() =>
    loadFromStorage(PROMOTIONS_STORAGE_KEY, DEFAULT_PROMOTIONS)
  );
  const [designAssistancePackages, setDesignAssistancePackages] = useState<
    DesignAssistancePackageSpec[]
  >(() => loadFromStorage(DESIGN_PACKAGES_STORAGE_KEY, DEFAULT_DESIGN_ASSISTANCE_PACKAGES));
  const [designServiceRequests, setDesignServiceRequests] = useState<DesignServiceRequestRecord[]>(
    () => loadFromStorage(DESIGN_REQUESTS_STORAGE_KEY, [])
  );
  const [upgradePolicy, setUpgradePolicy] = useState<MembershipUpgradePolicyConfig>(() => ({
    ...DEFAULT_UPGRADE_POLICY,
    ...loadFromStorage<Partial<MembershipUpgradePolicyConfig>>(UPGRADE_POLICY_STORAGE_KEY, {}),
  }));
  const [consumedLedgerByOwner, setConsumedLedgerByOwner] = useState<
    Record<string, HostConsumedLedger>
  >(() => loadFromStorage(CONSUMED_LEDGER_STORAGE_KEY, {}));
  const [customGuestGroupsByOwner, setCustomGuestGroupsByOwner] = useState<
    Record<string, GuestGroupSpec[]>
  >(() => loadFromStorage(GUEST_GROUPS_STORAGE_KEY, {}));
  const [secureQrStateByWedding, setSecureQrStateByWedding] = useState<
    Record<string, SecureQrConfigState>
  >({});
  const [secureQrFetchStatusByWedding, setSecureQrFetchStatusByWedding] = useState<
    Record<string, 'idle' | 'loading' | 'verified' | 'error'>
  >({});
  const [emailQuotaMetrics, setEmailQuotaMetrics] = useState<EmailQuotaMetrics | null>(null);

  // Phase 6: Provider-Independent Payment Mode Governance & Isolated Payment Requests State
  const [paymentGovernanceConfig, setPaymentGovernanceConfig] =
    useState<PaymentModeGovernanceConfig>(() => ({
      ...DEFAULT_PAYMENT_MODE_GOVERNANCE_CONFIG,
      ...loadFromStorage<Partial<PaymentModeGovernanceConfig>>(
        PAYMENT_GOVERNANCE_STORAGE_KEY,
        {}
      ),
      // Hard-enforce production safety gates regardless of stored values
      liveProductionPaymentsEnabled: false,
      productionActivationLockoutActive: true,
    }));

  const [isolatedPaymentRequests, setIsolatedPaymentRequests] = useState<
    ProviderIndependentPaymentRequest[]
  >(() =>
    loadFromStorage<ProviderIndependentPaymentRequest[]>(
      ISOLATED_PAYMENT_REQUESTS_STORAGE_KEY,
      []
    )
  );
  const [processedWebhookEventIds, setProcessedWebhookEventIds] = useState<string[]>([]);

  // Phase 7: Super Admin Smart Bahi-Khata Governance Config
  const [bahiKhataGovernanceConfig, setBahiKhataGovernanceConfig] =
    useState<SuperAdminBahiKhataGovernanceConfig>(() => ({
      ...DEFAULT_SUPER_ADMIN_BAHI_KHATA_GOVERNANCE_CONFIG,
      ...loadFromStorage<Partial<SuperAdminBahiKhataGovernanceConfig>>(
        BAHI_KHATA_GOVERNANCE_STORAGE_KEY,
        {}
      ),
    }));

  useEffect(() => {
    defaultCelebrationRepository.saveLocal(
      BAHI_KHATA_GOVERNANCE_STORAGE_KEY,
      bahiKhataGovernanceConfig
    );
  }, [bahiKhataGovernanceConfig]);

  useEffect(() => {
    defaultCelebrationRepository.saveLocal(
      PAYMENT_GOVERNANCE_STORAGE_KEY,
      paymentGovernanceConfig
    );
  }, [paymentGovernanceConfig]);

  useEffect(() => {
    defaultCelebrationRepository.saveLocal(
      ISOLATED_PAYMENT_REQUESTS_STORAGE_KEY,
      isolatedPaymentRequests
    );
  }, [isolatedPaymentRequests]);

  useEffect(() => {
    defaultCelebrationRepository.saveLocal(MEMBERSHIP_PLANS_STORAGE_KEY, membershipPlans);
  }, [membershipPlans]);

  useEffect(() => {
    defaultCelebrationRepository.saveLocal(
      MEMBERSHIP_VERSIONS_STORAGE_KEY,
      membershipPlanVersions
    );
  }, [membershipPlanVersions]);

  useEffect(() => {
    defaultCelebrationRepository.saveLocal(USER_MEMBERSHIPS_STORAGE_KEY, userMemberships);
  }, [userMemberships]);

  useEffect(() => {
    defaultCelebrationRepository.saveLocal(ADDON_PACKAGES_STORAGE_KEY, addOnPackages);
  }, [addOnPackages]);

  useEffect(() => {
    defaultCelebrationRepository.saveLocal(MEMBERSHIP_ORDERS_STORAGE_KEY, membershipOrders);
  }, [membershipOrders]);

  useEffect(() => {
    defaultCelebrationRepository.saveLocal(PROMOTIONS_STORAGE_KEY, promotions);
  }, [promotions]);

  useEffect(() => {
    defaultCelebrationRepository.saveLocal(UPGRADE_POLICY_STORAGE_KEY, upgradePolicy);
  }, [upgradePolicy]);

  useEffect(() => {
    defaultCelebrationRepository.saveLocal(CONSUMED_LEDGER_STORAGE_KEY, consumedLedgerByOwner);
  }, [consumedLedgerByOwner]);

  useEffect(() => {
    defaultCelebrationRepository.saveLocal(GUEST_GROUPS_STORAGE_KEY, customGuestGroupsByOwner);
  }, [customGuestGroupsByOwner]);

  useEffect(() => {
    defaultCelebrationRepository.saveLocal(DESIGN_PACKAGES_STORAGE_KEY, designAssistancePackages);
  }, [designAssistancePackages]);

  useEffect(() => {
    defaultCelebrationRepository.saveLocal(DESIGN_REQUESTS_STORAGE_KEY, designServiceRequests);
  }, [designServiceRequests]);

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
    void defaultCelebrationRepository.syncAuditLog(
      {
        id: entry.id,
        actorEmail: entry.actorEmail,
        actorRole: entry.actorRole,
        action: entry.action,
        targetId: entry.targetId,
        details: entry.details,
      },
      { onWrite: recordSparkWrite }
    );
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

  const getUserMembershipForWedding = (weddingId: string): UserMembershipSnapshot => {
    const targetWedding = weddings.find((w) => w.id === weddingId);
    const ownerUserId = resolveOwnerUserIdForWedding(targetWedding);
    const { membership, summary } = computeHostAccountUsageSummary({
      ownerUserId,
      weddings,
      userMemberships,
      consumedLedgerByOwner,
      upgradePolicy,
    });
    return {
      ...membership,
      guestsUsedCount: summary.guestsUsed,
      lifetimeCelebrationsCreatedCount: Math.max(
        summary.celebrationsUsed,
        membership.lifetimeCelebrationsCreatedCount
      ),
      activeCelebrationsCount: summary.celebrationsUsed,
      featureEntitlements:
        membership.featureEntitlements ||
        DEFAULT_MEMBERSHIP_PLANS.find((p) => p.id === membership.planId)?.includedFeatureKeys ||
        [],
    };
  };

  const getAccountUsageSummaryForWedding = (weddingId: string): AccountUsageSummary => {
    const targetWedding = weddings.find((w) => w.id === weddingId);
    const ownerUserId = resolveOwnerUserIdForWedding(targetWedding);
    return computeHostAccountUsageSummary({
      ownerUserId,
      weddings,
      userMemberships,
      consumedLedgerByOwner,
      upgradePolicy,
    }).summary;
  };

  const activeMembership = getUserMembershipForWedding(
    activeWedding.id || 'wedding_aarav_ananya'
  );

  const activeOwnerUserId = resolveOwnerUserIdForWedding(activeWedding);
  const { summary: activeAccountUsageSummary, hostWeddings: activeHostCelebrations } =
    computeHostAccountUsageSummary({
      ownerUserId: activeOwnerUserId,
      weddings,
      userMemberships,
      consumedLedgerByOwner,
      upgradePolicy,
    });

  const syncAccountSummaryForOwner = (
    ownerUserId: string,
    nextWeddings: DemoWeddingData[],
    nextMemberships: Record<string, UserMembershipSnapshot> = userMemberships,
    nextLedger: Record<string, HostConsumedLedger> = consumedLedgerByOwner
  ) => {
    const { summary } = computeHostAccountUsageSummary({
      ownerUserId,
      weddings: nextWeddings,
      userMemberships: nextMemberships,
      consumedLedgerByOwner: nextLedger,
      upgradePolicy,
    });
    void defaultCelebrationRepository.syncAccountUsageSummary(summary, {
      onWrite: recordSparkWrite,
    });
  };

  const activeSecureQrState: SecureQrConfigState | null =
    secureQrStateByWedding[activeWedding.id || 'wedding_aarav_ananya'] || null;

  const applyAuthoritativeSecureQrState = (state: SecureQrConfigState) => {
    setSecureQrStateByWedding((prev) => ({
      ...prev,
      [state.weddingId]: state,
    }));
    setSecureQrFetchStatusByWedding((prev) => ({
      ...prev,
      [state.weddingId]: 'verified',
    }));
    // Sync authoritative activeConfig ONLY when verified and NOT frozen (never leak cached/frozen UPI IDs)
    if (!state.giftingFrozen && state.activeConfig) {
      setWeddings((prev) =>
        prev.map((w) =>
          w.id === state.weddingId
            ? {
                ...w,
                recipientUpiId: state.activeConfig!.upiId,
                recipientAccountHolder: state.activeConfig!.recipientName,
              }
            : w
        )
      );
    } else {
      setWeddings((prev) =>
        prev.map((w) =>
          w.id === state.weddingId
            ? {
                ...w,
                recipientUpiId: '',
                recipientAccountHolder: '',
              }
            : w
        )
      );
    }
  };

  const purgeCachedQrOnFailClosed = (targetId: string) => {
    setSecureQrFetchStatusByWedding((prev) => ({
      ...prev,
      [targetId]: 'error',
    }));
    setSecureQrStateByWedding((prev) => {
      const existing = prev[targetId];
      if (!existing) return prev;
      return {
        ...prev,
        [targetId]: {
          ...existing,
          giftingFrozen: true,
          activeConfig: null,
        },
      };
    });
    setWeddings((prev) =>
      prev.map((w) =>
        w.id === targetId
          ? {
              ...w,
              recipientUpiId: '',
              recipientAccountHolder: '',
            }
          : w
      )
    );
  };

  const refreshSecureQrState = async (
    weddingId?: string,
    bearerToken?: string
  ): Promise<SecureQrConfigState | null> => {
    const targetId = weddingId || activeWedding.id || 'wedding_aarav_ananya';
    try {
      const headers: Record<string, string> = {};
      if (bearerToken) {
        headers.Authorization = `Bearer ${bearerToken}`;
      }
      const res = await fetch(`/api/security/state/${encodeURIComponent(targetId)}`, {
        cache: 'no-store',
        headers,
      });
      if (!res.ok) {
        purgeCachedQrOnFailClosed(targetId);
        return null;
      }
      const data = await res.json();
      if (data.emailQuota) {
        setEmailQuotaMetrics(data.emailQuota);
      }
      if (data.state) {
        applyAuthoritativeSecureQrState(data.state);
        return data.state as SecureQrConfigState;
      }
      purgeCachedQrOnFailClosed(targetId);
    } catch {
      purgeCachedQrOnFailClosed(targetId);
    }
    return null;
  };

  useEffect(() => {
    void refreshSecureQrState(activeWedding.id);
  }, [activeWedding.id]);

  const triggerEmergencyFreezeGifting = async (params: {
    weddingId: string;
    actorEmail: string;
    actorRole: 'wedding_owner' | 'platform_owner' | 'platform_admin';
    reason?: string;
    bearerToken?: string;
  }): Promise<{ success: boolean; error?: string; state?: SecureQrConfigState }> => {
    try {
      let token = params.bearerToken || '';
      if (!token && auth.currentUser) {
        token = await auth.currentUser.getIdToken();
      }
      if (!token && import.meta.env.DEV) {
        const persona =
          params.actorRole === 'platform_owner' || params.actorRole === 'platform_admin'
            ? 'dev_super_admin'
            : 'wedding_owner';
        const sessionRes = await fetch('/api/demo/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            persona,
            weddingId: params.weddingId,
          }),
        });
        if (sessionRes.ok) {
          const sessionData = await sessionRes.json();
          token = String(sessionData.token || '');
        }
      }
      if (!token) {
        return {
          success: false,
          error: 'Verified authentication token is required to activate Emergency Freeze.',
        };
      }

      const res = await fetch('/api/security/qr/emergency-freeze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          weddingId: params.weddingId,
          reason: params.reason,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.error || 'Unable to activate Emergency Freeze.' };
      }
      if (data.state) {
        applyAuthoritativeSecureQrState(data.state);
      }
      recordAuditLog(
        params.actorEmail,
        params.actorRole,
        params.actorRole === 'wedding_owner'
          ? 'EMERGENCY_FREEZE_GIFTING_ACTIVATED'
          : 'ADMIN_SECURITY_FREEZE_GIFTING_ACTIVATED',
        params.weddingId,
        `Activated immediate Gifting Freeze on ${params.weddingId}. Direct UPI QR hidden and wishlist contributions paused.`
      );
      return { success: true, state: data.state };
    } catch (err) {
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Network error during Emergency Freeze.',
      };
    }
  };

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

  // Sync published celebration & public projection via repository
  const syncWeddingToFirestoreIfAuthenticated = async (wedding: DemoWeddingData) => {
    await defaultCelebrationRepository.syncCelebrationAndPublicPage(wedding, {
      onWrite: recordSparkWrite,
    });
  };

  const createOrRegisterCoupleTenant = (
    payload: Partial<DemoWeddingData> & { email?: string }
  ): DemoWeddingData => {
    const profile = getCelebrationProfile(payload.celebrationCategory);
    const p1 = sanitizeUserText(payload.partnerOne || 'Celebration Host', 80);
    const p2 = profile.hasSecondHonoree
      ? sanitizeUserText(payload.partnerTwo || '', 80)
      : sanitizeUserText(payload.partnerTwo || '', 80);
    const short1 = p1.split(/\s+/)[0] || 'Host';
    const short2 = p2 ? p2.split(/\s+/)[0] || '' : '';
    const coupleNames =
      payload.coupleNames || formatHonoreeDisplayNames(p1, p2, profile.slug);
    const newId = payload.id || `wedding_${Date.now().toString(36)}`;
    const ownerUserId = auth.currentUser?.uid || payload.ownerUserId || `user_${Date.now().toString(36)}`;

    let candidateSlug = normalizeCoupleSlug(
      payload.slug || (short2 ? `${short1}-${short2}` : `${short1}-${profile.slug.replace(/_/g, '-')}`)
    );
    const check = checkSlugAvailability(candidateSlug, newId, p1, p2, payload.weddingDate || '2027');
    if (!check.isAvailable) {
      candidateSlug = check.suggestions[0] || `${candidateSlug}-${Date.now().toString(36).slice(-3)}`;
    }

    const themeSpec = resolveWeddingTheme(payload.themeId || profile.recommendedThemeId || 'royal-heritage');
    const resolvedDate = payload.weddingDate || '18 December 2027';
    const resolvedVenue = payload.venue || 'The Heritage Palace Courtyard';

    const starterEvents =
      payload.events && payload.events.length > 0
        ? payload.events
        : profile.starterEvents.map((ev, idx) => ({
            id: `evt_${Date.now()}_${idx + 1}`,
            title: ev.title,
            date: resolvedDate,
            time: ev.time,
            venue: resolvedVenue,
            dressCode: ev.dressCode,
            description: ev.description,
          }));

    const starterWishlist =
      payload.wishlist && payload.wishlist.length > 0
        ? payload.wishlist
        : buildStarterWishlistFromProfile(profile);

    const desiredStatus: PublicationStatusType = payload.publicationStatus || 'published';
    const hostHasExistingMembership =
      weddings.some((w) => resolveOwnerUserIdForWedding(w) === ownerUserId) ||
      Boolean(userMemberships[newId]);

    const quotaCheck = validateNewCelebrationDraftOrPublish({
      ownerUserId,
      targetStatus: desiredStatus === 'draft' ? 'draft' : 'published',
      weddings,
      userMemberships,
      consumedLedgerByOwner,
      upgradePolicy,
    });

    const resolvedPublicationStatus: PublicationStatusType =
      desiredStatus === 'published' && !quotaCheck.allowed ? 'draft' : desiredStatus;

    const newWedding: DemoWeddingData = {
      id: newId,
      ownerUserId,
      ownerEmail:
        payload.email ||
        payload.ownerEmail ||
        `${short1.toLowerCase()}${short2 ? `.${short2.toLowerCase()}` : ''}@demo.shagunly.in`,
      accountStatus: 'active',
      createdAtIso: new Date().toISOString(),
      slug: candidateSlug,
      coupleNames,
      partnerOne: p1,
      partnerTwo: p2,
      hashtag:
        payload.hashtag ||
        `#${short1}${short2 ? `${profile.defaultHashtagPrefix}${short2}` : profile.defaultHashtagPrefix}`,
      weddingDate: resolvedDate,
      weddingDateIso: payload.weddingDateIso || '2027-12-18',
      city: payload.city || 'Udaipur, Rajasthan',
      venue: resolvedVenue,
      welcomeNote: payload.welcomeNote || profile.defaultWelcomeNote,
      thankYouNote: payload.thankYouNote || profile.defaultThankYouNote,
      storyExcerpt: payload.storyExcerpt || profile.defaultStoryExcerpt,
      fullStory: payload.fullStory || payload.storyExcerpt || profile.defaultFullStory,
      heroImage: payload.heroImage || SHAGUNLY_IMAGES.heroWedding,
      coupleImage: payload.coupleImage || SHAGUNLY_IMAGES.demoCouple,
      partnerOneImage: payload.partnerOneImage || SHAGUNLY_IMAGES.demoCouple,
      partnerTwoImage: payload.partnerTwoImage || SHAGUNLY_IMAGES.heroWedding,
      themeId: themeSpec.id,
      publicationStatus: resolvedPublicationStatus,
      hasConsumedCelebrationAllowance: resolvedPublicationStatus === 'published',
      firstPublishedAtIso:
        resolvedPublicationStatus === 'published' ? new Date().toISOString() : undefined,
      visitsCount: 1,
      onboardingCompleted: payload.onboardingCompleted ?? true,
      onboardingStep: payload.onboardingStep ?? 10,
      themeConfig: payload.themeConfig
        ? {
            ...payload.themeConfig,
            websiteLayout: payload.themeConfig.websiteLayout || 'premium-tab-grid',
          }
        : {
            themeId: themeSpec.id,
            websiteLayout: 'premium-tab-grid',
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
              digital_invitation: true,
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
        providerName: 'ShagunShri Direct UPI · Secure QR Lock',
        lastUpdatedDisplay: 'Not started · Secure QR Lock setup pending',
        statusMessage:
          'Configure and lock your verified Direct UPI destination inside Secure QR Lock after onboarding.',
      },
      milestones: payload.milestones || [
        {
          id: `ms_${Date.now()}_1`,
          year: 'Milestone Highlight',
          title: profile.milestonesHeading,
          description: profile.defaultStoryExcerpt,
        },
      ],
      events: starterEvents,
      wishlist: starterWishlist,
      gallery: payload.gallery || [
        {
          id: `gal_${Date.now()}_1`,
          url: payload.coupleImage || SHAGUNLY_IMAGES.demoCouple,
          caption: `${coupleNames} — ${profile.shortTag}`,
          eventTag: profile.title,
          orderIndex: 0,
        },
      ],
      guestbook: payload.guestbook || [],
      contributions: payload.contributions || [],
      recentBlessings: payload.recentBlessings || [],
      celebrationCategory: payload.celebrationCategory || profile.title,
      honoreeRoleLabel: payload.honoreeRoleLabel || profile.honoreeHeading,
      recipientUpiId: '',
      recipientAccountHolder: '',
      managedGuests: (payload.managedGuests || []).map((g) => normalizeGuestRecord(g, ownerUserId)),
    };

    const nextWeddings = [...weddings, newWedding];
    let nextMemberships = userMemberships;
    if (!hostHasExistingMembership) {
      const initialFreeMembership = createInitialFreeShubhMembership(
        newId,
        ownerUserId,
        newWedding.ownerEmail || 'host@shagunshri.in',
        coupleNames
      );
      nextMemberships = {
        ...userMemberships,
        [newId]: initialFreeMembership,
      };
      setUserMemberships(nextMemberships);
    }

    setWeddings(nextWeddings);
    setActiveWeddingId(newId);
    void syncWeddingToFirestoreIfAuthenticated(newWedding);
    syncAccountSummaryForOwner(ownerUserId, nextWeddings, nextMemberships);
    return newWedding;
  };

  const createIndependentCelebration = (
    payload: Partial<DemoWeddingData> & { email?: string; targetStatus?: 'draft' | 'published' }
  ): { success: boolean; error?: string; celebration?: DemoWeddingData } => {
    const ownerUserId =
      payload.ownerUserId || resolveOwnerUserIdForWedding(activeWedding);
    const targetStatus = payload.targetStatus || 'draft';
    const check = validateNewCelebrationDraftOrPublish({
      ownerUserId,
      targetStatus,
      weddings,
      userMemberships,
      consumedLedgerByOwner,
      upgradePolicy,
    });
    if (!check.allowed) {
      return { success: false, error: check.error };
    }
    const created = createOrRegisterCoupleTenant({
      ...payload,
      ownerUserId,
      ownerEmail: payload.ownerEmail || activeWedding.ownerEmail,
      publicationStatus: targetStatus,
    });
    return { success: true, celebration: created };
  };

  const saveDraftChanges = (weddingId: string, changes: Partial<DemoWeddingData>) => {
    const base = weddings.find((w) => w.id === weddingId);
    if (!base) return;
    const hostMembership = getUserMembershipForWedding(weddingId);
    if (evaluateMembershipExpiry(hostMembership).isExpired) {
      return;
    }
    // Phase 1.5 Section 2: Normal website editing must NEVER allow modification of recipient UPI details!
    const {
      recipientUpiId: _blockedUpi,
      recipientAccountHolder: _blockedHolder,
      ...safeWebsiteChanges
    } = changes;

    const currentDraft = drafts[weddingId] || base;
    const nowDisplay = new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const updatedDraft: DemoWeddingData = {
      ...currentDraft,
      ...safeWebsiteChanges,
      recipientUpiId: base.recipientUpiId,
      recipientAccountHolder: base.recipientAccountHolder,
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
  ): { success: boolean; error?: string; requiresUpgrade?: boolean; wedding?: DemoWeddingData } => {
    const base = weddings.find((w) => w.id === weddingId);
    if (!base) return { success: false, error: 'Celebration tenant not found.' };
    if (base.publicationStatus === 'suspended' || base.accountStatus === 'suspended') {
      return {
        success: false,
        error: 'This celebration website is currently suspended by platform administration.',
      };
    }

    const hostMembership = getUserMembershipForWedding(weddingId);
    const expiryStatus = evaluateMembershipExpiry(hostMembership);
    if (expiryStatus.isExpired) {
      return {
        success: false,
        requiresUpgrade: true,
        error:
          'Your membership validity period has expired. Existing data is preserved in read-only mode — please extend validity or upgrade your membership to publish new edits.',
      };
    }

    // Phase 1.5 Section 2: Strip recipientUpiId and recipientAccountHolder from ordinary website publish
    const {
      recipientUpiId: _blockedUpi,
      recipientAccountHolder: _blockedHolder,
      ...safeChanges
    } = changes || {};

    const draftOrBase = drafts[weddingId] || base;
    const merged: DemoWeddingData = {
      ...draftOrBase,
      ...safeChanges,
      recipientUpiId: base.recipientUpiId,
      recipientAccountHolder: base.recipientAccountHolder,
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

    const alreadyConsumedCelebrationQuota = hasCelebrationConsumedAllowance(base);
    if (!alreadyConsumedCelebrationQuota) {
      const ownerId = resolveOwnerUserIdForWedding(base);
      const { summary } = computeHostAccountUsageSummary({
        ownerUserId: ownerId,
        weddings,
        userMemberships,
        consumedLedgerByOwner,
        upgradePolicy,
      });
      if (
        summary.totalCelebrationAllowance <= 0 ||
        summary.celebrationsUsed >= summary.totalCelebrationAllowance
      ) {
        // Save the host's draft work safely before prompting for Upgrade to Publish
        if (changes && Object.keys(safeChanges).length > 0) {
          saveDraftChanges(weddingId, safeChanges);
        }
        return {
          success: false,
          requiresUpgrade: true,
          error:
            summary.totalCelebrationAllowance <= 0
              ? 'Free Shubh Preview includes 0 Website Publication Credits. Your design is safely saved as a private draft — upgrade to Samriddhi (₹499) or higher to publish your website live.'
              : `You have used ${summary.celebrationsUsed}/${summary.totalCelebrationAllowance} Website Publication Credits on your ${hostMembership.planName} plan. Upgrade your membership or add a Website Publication Credit pack to publish this celebration.`,
        };
      }
    }

    const nowDisplay = new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const nowIso = new Date().toISOString();
    const finalWedding: DemoWeddingData = {
      ...merged,
      slug: slugCheck.normalizedSlug,
      publicationStatus: 'published',
      hasConsumedCelebrationAllowance: true,
      firstPublishedAtIso: merged.firstPublishedAtIso || nowIso,
      archivedAtIso: undefined,
      hasUnpublishedDraft: false,
      lastPublishedAt: `Published at ${nowDisplay}`,
    };

    const nextWeddings = weddings.map((w) => (w.id === weddingId ? finalWedding : w));
    setWeddings(nextWeddings);
    setDrafts((prev) => {
      const next = { ...prev };
      delete next[weddingId];
      return next;
    });

    void syncWeddingToFirestoreIfAuthenticated(finalWedding);
    syncAccountSummaryForOwner(resolveOwnerUserIdForWedding(finalWedding), nextWeddings);
    return { success: true, wedding: finalWedding };
  };

  const archiveCelebration = (weddingId: string): { success: boolean; error?: string } => {
    const target = weddings.find((w) => w.id === weddingId);
    if (!target) return { success: false, error: 'Celebration not found.' };
    const nowIso = new Date().toISOString();
    const nextWeddings = weddings.map((w) =>
      w.id === weddingId
        ? {
            ...w,
            publicationStatus: 'unpublished' as const,
            archivedAtIso: nowIso,
            // Archiving NEVER restores consumed celebration allowance
            hasConsumedCelebrationAllowance: hasCelebrationConsumedAllowance(w),
          }
        : w
    );
    setWeddings(nextWeddings);
    const updated = nextWeddings.find((w) => w.id === weddingId);
    if (updated) {
      void syncWeddingToFirestoreIfAuthenticated(updated);
      syncAccountSummaryForOwner(resolveOwnerUserIdForWedding(updated), nextWeddings);
    }
    return { success: true };
  };

  const deleteCelebration = (weddingId: string): { success: boolean; error?: string } => {
    const target = weddings.find((w) => w.id === weddingId);
    if (!target) return { success: false, error: 'Celebration not found.' };
    const hostCelebrations = weddings.filter(
      (w) => resolveOwnerUserIdForWedding(w) === resolveOwnerUserIdForWedding(target)
    );
    if (hostCelebrations.length <= 1) {
      return {
        success: false,
        error: 'Your primary celebration cannot be deleted. You can edit or archive it instead.',
      };
    }

    const ownerUserId = resolveOwnerUserIdForWedding(target);
    const consumedCeleb = hasCelebrationConsumedAllowance(target) ? 1 : 0;
    const lockedGuestAttendees = (target.managedGuests || []).reduce((sum, g) => {
      const norm = normalizeGuestRecord(g, ownerUserId);
      return sum + (norm.consumedQuotaLocked ? getGuestInvitedAttendees(norm) : 0);
    }, 0);

    let nextLedger = consumedLedgerByOwner;
    if (consumedCeleb > 0 || lockedGuestAttendees > 0) {
      const prevOwnerLedger = consumedLedgerByOwner[ownerUserId] || {
        consumedDeletedInvitedAttendees: 0,
        consumedArchivedOrDeletedCelebrations: 0,
      };
      nextLedger = {
        ...consumedLedgerByOwner,
        [ownerUserId]: {
          consumedDeletedInvitedAttendees:
            prevOwnerLedger.consumedDeletedInvitedAttendees + lockedGuestAttendees,
          consumedArchivedOrDeletedCelebrations:
            prevOwnerLedger.consumedArchivedOrDeletedCelebrations + consumedCeleb,
        },
      };
      setConsumedLedgerByOwner(nextLedger);
    }

    const nextWeddings = weddings.filter((w) => w.id !== weddingId);
    setWeddings(nextWeddings);
    if (activeWeddingId === weddingId && nextWeddings[0]?.id) {
      setActiveWeddingId(nextWeddings[0].id);
    }
    syncAccountSummaryForOwner(ownerUserId, nextWeddings, userMemberships, nextLedger);
    return { success: true };
  };

  const addCelebrationCeremony = (
    weddingId: string,
    ceremony: Omit<WeddingEventItem, 'id'>
  ): { success: boolean; error?: string } => {
    const target = weddings.find((w) => w.id === weddingId);
    if (!target) return { success: false, error: 'Celebration not found.' };
    const check = validateScheduleEntryAdd({ wedding: target, upgradePolicy });
    if (!check.allowed) {
      return { success: false, error: check.error };
    }
    const newCeremony: WeddingEventItem = {
      id: `evt_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      title: sanitizeUserText(ceremony.title, 80) || 'Celebration Ceremony',
      date: sanitizeUserText(ceremony.date, 60),
      time: sanitizeUserText(ceremony.time, 40),
      venue: sanitizeUserText(ceremony.venue, 140),
      dressCode: sanitizeUserText(ceremony.dressCode, 80),
      description: sanitizeUserText(ceremony.description, 320),
    };
    const nextWeddings = weddings.map((w) =>
      w.id === weddingId ? { ...w, events: [...(w.events || []), newCeremony] } : w
    );
    setWeddings(nextWeddings);
    return { success: true };
  };

  const removeCelebrationCeremony = (weddingId: string, eventId: string) => {
    setWeddings((prev) =>
      prev.map((w) =>
        w.id === weddingId
          ? { ...w, events: (w.events || []).filter((e) => e.id !== eventId) }
          : w
      )
    );
  };

  const setPublicationStatus = (
    weddingId: string,
    status: PublicationStatusType,
    actorEmail?: string
  ): { success: boolean; error?: string; requiresUpgrade?: boolean } => {
    const target = weddings.find((w) => w.id === weddingId);
    if (!target) {
      return { success: false, error: 'Celebration website not found.' };
    }
    if (status === 'published' && !actorEmail) {
      const res = publishWeddingChanges(weddingId);
      return {
        success: res.success,
        error: res.error,
        requiresUpgrade: res.requiresUpgrade,
      };
    }

    setWeddings((prev) =>
      prev.map((w) =>
        w.id === weddingId
          ? {
              ...w,
              publicationStatus: status,
              hasConsumedCelebrationAllowance: hasCelebrationConsumedAllowance(w),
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
    return { success: true };
  };

  const updateWeddingDirect = (weddingId: string, changes: Partial<DemoWeddingData>) => {
    // Phase 1.5 Section 2: Block direct modification of recipientUpiId / recipientAccountHolder outside Secure QR Lock
    const {
      recipientUpiId: _blockedUpi,
      recipientAccountHolder: _blockedHolder,
      ...safeChanges
    } = changes;
    setWeddings((prev) =>
      prev.map((w) => {
        if (w.id !== weddingId) return w;
        const next = {
          ...w,
          ...safeChanges,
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
    const hostMembership = getUserMembershipForWedding(weddingId);
    const targetWedding = weddings.find((w) => w.id === weddingId);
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

    if (evaluateMembershipExpiry(hostMembership).isExpired) {
      return newGoal;
    }

    const effectiveWishlistCap =
      hostMembership.wishlistItemsLimit === -1
        ? hostMembership.wishlistFairUseCap || 500
        : hostMembership.wishlistItemsLimit;
    if ((targetWedding?.wishlist.length || 0) >= effectiveWishlistCap) {
      return newGoal;
    }

    setWeddings((prev) =>
      prev.map((w) => {
        if (w.id !== weddingId) return w;
        return {
          ...w,
          wishlist: [...w.wishlist, { ...newGoal, orderIndex: w.wishlist.length }],
        };
      })
    );

    void defaultCelebrationRepository.syncWishlistGoalCreate(weddingId, newGoal, {
      onWrite: recordSparkWrite,
    });

    return newGoal;
  };

  const updateWishlistGoal = (
    weddingId: string,
    goalId: string,
    updates: Partial<WishlistGoal>
  ) => {
    const hostMembership = getUserMembershipForWedding(weddingId);
    if (evaluateMembershipExpiry(hostMembership).isExpired) {
      return;
    }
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
    void defaultCelebrationRepository.syncWishlistGoalDelete(goalId);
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

  const submitGuestbookWish = (params: {
    weddingId: string;
    guestName: string;
    relation: string;
    message: string;
  }): { success: boolean; error?: string; entry?: GuestbookEntry } => {
    if (!platformSettings.guestbookEnabled) {
      return {
        success: false,
        error: 'The Digital Guestbook is currently disabled by platform settings.',
      };
    }
    const targetWedding = weddings.find((w) => w.id === params.weddingId);
    if (!targetWedding) {
      return { success: false, error: 'Celebration not found.' };
    }
    if (
      targetWedding.privacy?.disableGuestbook ||
      targetWedding.themeConfig?.sectionVisibility?.guestbook === false
    ) {
      return {
        success: false,
        error: 'The Digital Guestbook is currently closed by the celebration host.',
      };
    }

    const validation = validateAndSanitizeGuestSubmission({
      authorName: params.guestName,
      relation: params.relation,
      message: params.message,
      moderationConfig:
        platformSettings.guestbookModerationConfig || DEFAULT_GUESTBOOK_MODERATION_CONFIG,
    });

    if (!validation.valid) {
      return {
        success: false,
        error: validation.error || 'Could not validate guestbook wish.',
      };
    }

    const isChild = isChildRelatedCelebration({
      category: targetWedding.celebrationCategory,
      coupleNames: targetWedding.coupleNames,
      storyQuote: targetWedding.storyExcerpt,
    });
    const holdForModeration =
      Boolean(targetWedding.privacy?.guestbookModerationEnabled) ||
      validation.flaggedForReview ||
      isChild;

    const now = new Date();
    const newEntry: GuestbookEntry = {
      id: `gb_${now.getTime()}_${Math.random().toString(36).slice(2, 6)}`,
      weddingId: params.weddingId,
      guestName: validation.sanitizedAuthorName,
      relation: validation.sanitizedRelation,
      message: validation.sanitizedMessage,
      createdAtIso: now.toISOString(),
      displayDate: now.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
      status: holdForModeration ? 'pending' : 'approved',
    };

    setWeddings((prev) =>
      prev.map((w) => {
        if (w.id !== params.weddingId) return w;
        return {
          ...w,
          guestbook: [newEntry, ...(w.guestbook || [])],
        };
      })
    );

    recordSparkWrite(1);
    return { success: true, entry: newEntry };
  };

  const addGuestbookEntry = (
    weddingId: string,
    guestName: string,
    relation: string,
    message: string
  ): GuestbookEntry => {
    const res = submitGuestbookWish({ weddingId, guestName, relation, message });
    if (res.success && res.entry) {
      return res.entry;
    }
    const cleanName = sanitizeUserText(guestName, 80) || 'Celebration Well-Wisher';
    const cleanRel = sanitizeUserText(relation, 60) || 'Family & Friends';
    const cleanMsg =
      sanitizeUserText(message, 500) ||
      'Wishing you a lifetime of joy and happiness!';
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

    void defaultCelebrationRepository.syncCommissionSettings(
      {
        commissionPercent: safePercent,
        commissionBps: safeBps,
        feeEnabled: params.feeEnabled,
        effectiveAtIso: revision.effectiveDateIso,
        updatedByAdmin: params.adminEmail,
      },
      {
        id: revision.id,
        previousPercent: prevPercent,
        newPercent: safePercent,
        feeEnabled: params.feeEnabled,
        effectiveDateIso: revision.effectiveDateIso,
        reason: revision.reason,
        adminEmail: params.adminEmail,
      },
      { onWrite: recordSparkWrite }
    );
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
    let updatedTheme: WeddingThemeSpec | null = null;
    setManagedThemes((prev) =>
      prev.map((t) => {
        if (t.id !== themeId) return t;
        const next: WeddingThemeSpec = {
          ...t,
          ...updates,
          version: (t.version || 1) + 1,
          updatedAtIso: new Date().toISOString(),
        };
        updatedTheme = next;
        return next;
      })
    );
    if (updatedTheme) {
      void defaultCelebrationRepository.syncWebsiteThemeSpec(updatedTheme, {
        onWrite: recordSparkWrite,
      });
    }
    recordAuditLog(
      adminEmail,
      'platform_admin',
      'THEME_CONFIG_UPDATED',
      themeId,
      `Updated celebration theme "${themeId}" (${Object.keys(updates).join(', ')}). Existing published websites retain their locked colour/typography snapshot.`
    );
  };

  const createManagedTheme = (newTheme: WeddingThemeSpec, adminEmail: string) => {
    const enriched: WeddingThemeSpec = {
      ...newTheme,
      isEnabled: newTheme.isEnabled ?? true,
      orderIndex: newTheme.orderIndex ?? managedThemes.length,
      version: newTheme.version ?? 1,
      updatedAtIso: new Date().toISOString(),
    };
    setManagedThemes((prev) => [...prev, enriched]);
    void defaultCelebrationRepository.syncWebsiteThemeSpec(enriched, {
      onWrite: recordSparkWrite,
    });
    recordAuditLog(
      adminEmail,
      'platform_admin',
      'THEME_CREATED',
      newTheme.id,
      `Created new celebration website theme "${newTheme.name}" (${newTheme.tierCategory || newTheme.tier}).`
    );
  };

  const reorderManagedTheme = (
    themeId: string,
    direction: 'up' | 'down',
    adminEmail: string
  ) => {
    setManagedThemes((prev) => {
      const sorted = [...prev].sort(
        (a, b) => (a.orderIndex ?? 999) - (b.orderIndex ?? 999)
      );
      const idx = sorted.findIndex((t) => t.id === themeId);
      if (idx === -1) return prev;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= sorted.length) return prev;
      const temp = sorted[idx];
      sorted[idx] = sorted[targetIdx];
      sorted[targetIdx] = temp;
      return sorted.map((t, i) => ({ ...t, orderIndex: i }));
    });
    recordAuditLog(
      adminEmail,
      'platform_admin',
      'THEME_REORDERED',
      themeId,
      `Reordered theme "${themeId}" ${direction}.`
    );
  };

  const addCelebrationMemory = (
    weddingId: string,
    memoryInput: Omit<WebsiteMemoryItem, 'id' | 'createdAtDisplay'>
  ): { success: boolean; error?: string; memory?: WebsiteMemoryItem } => {
    const target = weddings.find((w) => w.id === weddingId);
    if (!target) return { success: false, error: 'Celebration not found.' };

    const cleanTitle = sanitizeStudioCopy(memoryInput.title, 90);
    const cleanMessage = sanitizeStudioCopy(memoryInput.message, 450);
    if (!cleanTitle || !cleanMessage) {
      return { success: false, error: 'Memory title and heartfelt note are required.' };
    }

    const now = new Date();
    const newMemory: WebsiteMemoryItem = {
      id: `mem_${now.getTime()}_${Math.random().toString(36).slice(2, 5)}`,
      title: cleanTitle,
      authorName: sanitizeStudioCopy(memoryInput.authorName, 70) || target.coupleNames,
      authorRelation: sanitizeStudioCopy(memoryInput.authorRelation, 50) || 'Family Keepsake',
      message: cleanMessage,
      photoUrl: sanitizeStudioUrl(memoryInput.photoUrl),
      createdAtDisplay: now.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
      createdAtIso: now.toISOString(),
      status: memoryInput.status || 'approved',
      submittedByRole: memoryInput.submittedByRole || 'host',
      eventTag: memoryInput.eventTag ? sanitizeStudioCopy(memoryInput.eventTag, 50) : undefined,
    };

    const currentDraft = drafts[weddingId] || target;
    saveDraftChanges(weddingId, {
      memories: [newMemory, ...(currentDraft.memories || [])],
    });
    return { success: true, memory: newMemory };
  };

  const submitGuestMemoryContribution = (
    weddingId: string,
    input: {
      title: string;
      authorName: string;
      authorRelation: string;
      message: string;
      photoUrl: string;
      eventTag?: string;
    }
  ): { success: boolean; error?: string; memory?: WebsiteMemoryItem } => {
    const target = weddings.find((w) => w.id === weddingId);
    if (!target) return { success: false, error: 'Celebration not found.' };

    const membership = getUserMembershipForWedding(weddingId);
    const entitlements = evaluateWebsiteStudioEntitlements(membership, membershipPlans);
    const check = isGuestMemoriesContributionAllowed({
      canUseMemoriesBook: entitlements.canUseMemoriesBook,
      memoriesSectionEnabled: Boolean(
        target.themeConfig?.sectionVisibility?.memories ?? true
      ),
      category: target.celebrationCategory,
      coupleNames: target.coupleNames,
      storyQuote: target.storyExcerpt,
      explicitAllowGuestMemoryUploads: target.themeConfig?.allowGuestMemoryUploads,
      platformGuestMemoriesEnabled: platformSettings.guestMemoriesContributionEnabled,
    });

    if (!check.allowed) {
      return {
        success: false,
        error:
          check.reason ||
          'Guest photo contributions are not enabled for this celebration.',
      };
    }

    const validation = validateAndSanitizeGuestSubmission({
      authorName: input.authorName,
      relation: input.authorRelation,
      title: input.title,
      message: input.message,
      photoUrl: input.photoUrl,
      moderationConfig:
        platformSettings.guestbookModerationConfig || DEFAULT_GUESTBOOK_MODERATION_CONFIG,
      requirePhotoUrl: true,
    });

    if (!validation.valid) {
      return {
        success: false,
        error: validation.error || 'Could not validate guest photo memory contribution.',
      };
    }

    const now = new Date();
    const guestMemory: WebsiteMemoryItem = {
      id: `mem_guest_${now.getTime()}_${Math.random().toString(36).slice(2, 6)}`,
      title: validation.sanitizedTitle,
      authorName: validation.sanitizedAuthorName,
      authorRelation: validation.sanitizedRelation,
      message: validation.sanitizedMessage,
      photoUrl: validation.sanitizedPhotoUrl,
      createdAtDisplay: now.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
      createdAtIso: now.toISOString(),
      status: 'pending', // ALWAYS requires host approval before public display
      submittedByRole: 'guest',
      eventTag: input.eventTag ? sanitizeStudioCopy(input.eventTag, 50) : undefined,
    };

    setWeddings((prev) =>
      prev.map((w) =>
        w.id === weddingId
          ? { ...w, memories: [guestMemory, ...(w.memories || [])] }
          : w
      )
    );
    setDrafts((prev) => {
      const existingDraft = prev[weddingId];
      if (!existingDraft) return prev;
      return {
        ...prev,
        [weddingId]: {
          ...existingDraft,
          memories: [guestMemory, ...(existingDraft.memories || [])],
        },
      };
    });

    recordSparkWrite(1);
    return { success: true, memory: guestMemory };
  };

  const moderateCelebrationMemory = (
    weddingId: string,
    memoryId: string,
    status: 'approved' | 'pending' | 'hidden'
  ) => {
    setWeddings((prev) =>
      prev.map((w) =>
        w.id === weddingId
          ? {
              ...w,
              memories: (w.memories || []).map((m) =>
                m.id === memoryId ? { ...m, status } : m
              ),
            }
          : w
      )
    );
    setDrafts((prev) => {
      const existingDraft = prev[weddingId];
      if (!existingDraft) return prev;
      return {
        ...prev,
        [weddingId]: {
          ...existingDraft,
          memories: (existingDraft.memories || []).map((m) =>
            m.id === memoryId ? { ...m, status } : m
          ),
        },
      };
    });
    recordSparkWrite(1);
  };

  const deleteCelebrationMemory = (weddingId: string, memoryId: string) => {
    const target = weddings.find((w) => w.id === weddingId);
    if (!target) return;
    setWeddings((prev) =>
      prev.map((w) =>
        w.id === weddingId
          ? {
              ...w,
              memories: (w.memories || []).filter((m) => m.id !== memoryId),
            }
          : w
      )
    );
    const currentDraft = drafts[weddingId] || target;
    saveDraftChanges(weddingId, {
      memories: (currentDraft.memories || []).filter((m) => m.id !== memoryId),
    });
  };

  const updateReminderTemplate = (
    templateId: string,
    updates: Partial<GuestReminderTemplateSpec>,
    actorEmail = 'host@shagunshri.in'
  ) => {
    setReminderTemplates((prev) =>
      prev.map((tpl) =>
        tpl.id === templateId
          ? {
              ...tpl,
              ...updates,
              updatedAtIso: new Date().toISOString(),
            }
          : tpl
      )
    );
    recordAuditLog(
      actorEmail,
      actorEmail.includes('admin') || actorEmail.includes('founder') || actorEmail.includes('adityaa')
        ? 'platform_admin'
        : 'wedding_owner',
      'REMINDER_TEMPLATE_UPDATED',
      templateId,
      `Updated guest reminder template "${templateId}".`
    );
  };

  const syncWebsiteThemeToCoupleCards = (
    weddingId: string,
    cardId?: string
  ): { syncedCount: number } => {
    const target = drafts[weddingId] || weddings.find((w) => w.id === weddingId);
    if (!target) return { syncedCount: 0 };
    const membership = getUserMembershipForWedding(weddingId);
    const entitlements = evaluateWebsiteStudioEntitlements(membership, membershipPlans);
    const { theme, config } = buildResolvedWebsiteStudioConfig(target, managedThemes);

    let syncedCount = 0;
    const nextCards = weddingCards.map((card) => {
      if (card.weddingId !== weddingId) return card;
      if (cardId && card.id !== cardId) return card;
      syncedCount += 1;
      return syncWebsiteThemeToWeddingCard({
        card,
        wedding: target,
        themeSpec: theme,
        themeConfig: config,
        canRemoveBranding: entitlements.canRemoveBranding,
      });
    });

    if (syncedCount > 0) {
      setWeddingCards(nextCards);
    }
    return { syncedCount };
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

  // Sync Celebration Card metadata via repository without storing Base64 blobs
  const syncWeddingCardToFirestoreIfAuthenticated = async (card: SavedWeddingCard) => {
    await defaultCelebrationRepository.syncWeddingCardAndPublicCard(
      card,
      activeWedding.privacy?.visibility,
      activeWedding.privacy?.hideVenue,
      { onWrite: recordSparkWrite }
    );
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

  const archiveWeddingCard = (cardId: string): SavedWeddingCard | null => {
    const target = weddingCards.find((c) => c.id === cardId);
    if (!target) return null;
    if (target.weddingId !== activeWedding.id && target.weddingSlug !== activeWedding.slug) {
      return null;
    }
    const archived: SavedWeddingCard = {
      ...target,
      status: 'archived',
      archivedAtIso: new Date().toISOString(),
      updatedAtIso: new Date().toISOString(),
    };
    setWeddingCards((prev) => prev.map((c) => (c.id === cardId ? archived : c)));
    void syncWeddingCardToFirestoreIfAuthenticated(archived);
    return archived;
  };

  const restoreWeddingCard = (
    cardId: string,
    targetStatus: 'draft' | 'published' = 'draft'
  ): SavedWeddingCard | null => {
    const target = weddingCards.find((c) => c.id === cardId);
    if (!target) return null;
    if (target.weddingId !== activeWedding.id && target.weddingSlug !== activeWedding.slug) {
      return null;
    }
    const restored: SavedWeddingCard = {
      ...target,
      status: targetStatus,
      archivedAtIso: undefined,
      updatedAtIso: new Date().toISOString(),
    };
    setWeddingCards((prev) => prev.map((c) => (c.id === cardId ? restored : c)));
    void syncWeddingCardToFirestoreIfAuthenticated(restored);
    return restored;
  };

  const syncSingleCardWithWebsiteTheme = (cardId: string): SavedWeddingCard | null => {
    const target = weddingCards.find((c) => c.id === cardId);
    if (!target) return null;
    if (target.weddingId !== activeWedding.id && target.weddingSlug !== activeWedding.slug) {
      return null;
    }
    const { theme, config } = buildResolvedWebsiteStudioConfig(activeWedding, managedThemes);
    const synced = syncWebsiteThemeToWeddingCard({
      card: target,
      wedding: activeWedding,
      themeSpec: theme,
      themeConfig: config,
      canRemoveBranding: activeMembership.removeBrandingEntitled || activeMembership.tierOrder >= 5,
    });
    setWeddingCards((prev) => prev.map((c) => (c.id === cardId ? synced : c)));
    void syncWeddingCardToFirestoreIfAuthenticated(synced);
    return synced;
  };

  const deleteWeddingCard = (cardId: string) => {
    const target = weddingCards.find((c) => c.id === cardId);
    if (!target) return;
    if (target.weddingId !== activeWedding.id && target.weddingSlug !== activeWedding.slug) {
      return;
    }
    setWeddingCards((prev) => prev.filter((c) => c.id !== cardId));
    void defaultCelebrationRepository.syncWeddingCardDelete(cardId, target.cardSlug);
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
    void defaultCelebrationRepository.syncCardTemplate(template, {
      onWrite: recordSparkWrite,
    });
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

  // ---------------------------------------------------------------------------
  // V2.0 Membership Purchase, Direct UPI Reporting & Digital Bahi-Khata Methods
  // ---------------------------------------------------------------------------

  const purchaseOrUpgradeMembershipTestMode = (params: {
    weddingId?: string;
    planId: MembershipPlanId;
    selectedAddOnQuantities: Record<string, number>;
    promoCode?: string;
    selectedDesignPackageId?: DesignAssistancePackageId | null;
    designWebsitesCount?: number;
    resumePublishWeddingId?: string;
  }): {
    success: boolean;
    error?: string;
    membership?: UserMembershipSnapshot;
    order?: MembershipOrderRecord;
    designRequests?: DesignServiceRequestRecord[];
    autoPublishedWedding?: DemoWeddingData;
  } => {
    const targetWeddingId = params.weddingId || activeWedding.id || 'wedding_aarav_ananya';
    const targetWedding = weddings.find((w) => w.id === targetWeddingId) || activeWedding;
    const ownerUserId = resolveOwnerUserIdForWedding(targetWedding);

    // Real gateway charges and production Firebase billing are strictly disabled.
    // Sandbox test-mode simulation remains active so hosts can test Upgrade-to-Publish & Package Configuration safely.
    if (paymentGovernanceConfig.liveProductionPaymentsEnabled) {
      return {
        success: false,
        error: 'Live payment gateways are disabled during sandbox development.',
      };
    }

    const currentMembership = getUserMembershipForWedding(targetWeddingId);

    const hasAddOns = Object.values(params.selectedAddOnQuantities).some((q) => q > 0);
    if (params.planId === 'shubh' && hasAddOns) {
      return {
        success: false,
        error:
          'Free Shubh preview members must upgrade to a paid membership (Samriddhi ₹499 or higher) before purchasing add-on packages.',
      };
    }

    const summary = calculatePackageBuilderSummary({
      selectedPlanId: params.planId,
      selectedAddOnQuantities: params.selectedAddOnQuantities,
      promoCodeInput: params.promoCode,
      selectedDesignPackageId: params.selectedDesignPackageId || null,
      designWebsitesCount: params.designWebsitesCount || 1,
      currentMembership,
      plans: membershipPlans,
      addOns: addOnPackages,
      designPackages: designAssistancePackages,
      promotions,
      upgradePolicy,
    });

    const selectedPlan = summary.selectedPlan;
    const now = new Date();
    const expiresAt = new Date(now.getTime() + summary.totalValidityDays * 86400 * 1000);

    const purchasedAddOnsList = summary.lineItems.map((li) => ({
      addOnId: li.addOn.id,
      name: li.addOn.name,
      category: li.addOn.category,
      quantity: li.quantity,
      unitFeePaise: li.addOn.feePaise,
      totalFeePaise: li.subtotalPaise,
      guestsAdded: li.guestsAdded,
      eventsAdded: li.eventsAdded,
      validityDaysAdded: li.validityDaysAdded,
      entitlementGranted: li.entitlementGranted,
      purchasedAtIso: now.toISOString(),
    }));

    const hasBrandingAddOn = purchasedAddOnsList.some(
      (a) => a.entitlementGranted === 'remove_shagunshri_branding'
    );
    const hasMemoriesAddOn = purchasedAddOnsList.some(
      (a) => a.entitlementGranted === 'celebration_memories_book'
    );
    const hasCustomDomainAddOn = purchasedAddOnsList.some(
      (a) => a.entitlementGranted === 'custom_domain_integration'
    );

    const preservedAddOnGuests = upgradePolicy.preserveExistingAddOnsOnUpgrade
      ? currentMembership.addOnGuestsAllowance || 0
      : 0;
    const preservedAddOnEvents = upgradePolicy.preserveExistingAddOnsOnUpgrade
      ? currentMembership.addOnEventsAllowance || 0
      : 0;
    const preservedAddOnValidity = upgradePolicy.preserveExistingAddOnsOnUpgrade
      ? currentMembership.addOnValidityDays || 0
      : 0;

    const totalAddOnGuests = preservedAddOnGuests + summary.addedGuests;
    const totalAddOnEvents = preservedAddOnEvents + summary.addedEvents;
    const totalAddOnValidity = preservedAddOnValidity + summary.addedValidityDays;

    const usageCalc = computeHostAccountUsageSummary({
      ownerUserId,
      weddings,
      userMemberships,
      consumedLedgerByOwner,
      upgradePolicy,
    }).summary;

    const newMembership: UserMembershipSnapshot = {
      id: currentMembership.id || `um_${targetWeddingId}`,
      weddingId: currentMembership.weddingId || targetWeddingId,
      ownerUserId,
      ownerEmail: targetWedding.ownerEmail || 'host@shagunshri.in',
      coupleNames: targetWedding.coupleNames,
      planId: selectedPlan.id,
      planSlug: selectedPlan.id,
      planName: selectedPlan.name,
      planVersion: selectedPlan.version,
      tierOrder: selectedPlan.tierOrder,
      baseJoiningFeePaise: selectedPlan.joiningFeePaise,
      baseGuestLimit: selectedPlan.guestLimit,
      baseEventLimit: selectedPlan.eventLimit,
      baseValidityDays: selectedPlan.validityDays,
      baseAllowedGuests: selectedPlan.guestLimit,
      addOnGuests: totalAddOnGuests,
      totalAllowedGuests: summary.totalGuests,
      baseAllowedEvents: selectedPlan.eventLimit,
      addOnEvents: totalAddOnEvents,
      totalAllowedEvents: summary.totalEvents,
      addOnGuestsAllowance: totalAddOnGuests,
      addOnEventsAllowance: totalAddOnEvents,
      addOnValidityDays: totalAddOnValidity,
      totalGuestAllowance: summary.totalGuests,
      totalEventAllowance: summary.totalEvents,
      totalValidityDays: summary.totalValidityDays,
      guestsUsedCount: usageCalc.guestsUsed,
      lifetimeCelebrationsCreatedCount: Math.max(
        usageCalc.celebrationsUsed,
        currentMembership.lifetimeCelebrationsCreatedCount
      ),
      activeCelebrationsCount: usageCalc.celebrationsUsed,
      wishlistItemsLimit: selectedPlan.wishlistItemsLimit,
      wishlistFairUseCap: selectedPlan.wishlistFairUseCap,
      removeBrandingEntitled:
        selectedPlan.removeBrandingIncluded ||
        hasBrandingAddOn ||
        currentMembership.removeBrandingEntitled,
      memoriesBookEntitled:
        selectedPlan.tierOrder >= 5 ||
        hasMemoriesAddOn ||
        currentMembership.memoriesBookEntitled,
      customDomainEntitled:
        selectedPlan.tierOrder >= 5 ||
        hasCustomDomainAddOn ||
        currentMembership.customDomainEntitled,
      purchasedAddOns: [...currentMembership.purchasedAddOns, ...purchasedAddOnsList],
      featureEntitlements: Array.from(
        new Set([
          ...(selectedPlan.includedFeatureKeys || []),
          ...(currentMembership.featureEntitlements || []),
        ])
      ),
      totalPaidPaise: currentMembership.totalPaidPaise + summary.totalPayablePaise,
      isComplimentary: false,
      isTestMode: true,
      status: 'active',
      purchasedAtIso: currentMembership.baseJoiningFeePaise > 0 ? currentMembership.purchasedAtIso : now.toISOString(),
      expiresAtIso: expiresAt.toISOString(),
      updatedAtIso: now.toISOString(),
    };

    const orderType: MembershipOrderRecord['orderType'] =
      currentMembership.planId === selectedPlan.id && !hasAddOns && summary.selectedDesignPackage
        ? 'design_assistance'
        : currentMembership.planId !== 'shubh' &&
          selectedPlan.tierOrder > currentMembership.tierOrder
        ? 'plan_upgrade'
        : currentMembership.planId === selectedPlan.id && hasAddOns
        ? 'addon_bundle'
        : 'membership_joining';

    const itemsSummaryList = [
      ...(summary.lineItems.map((li) => `${li.addOn.name} × ${li.quantity}`)),
      ...(summary.selectedDesignPackage
        ? [
            `${summary.selectedDesignPackage.name} × ${summary.designWebsitesCount} website${
              summary.designWebsitesCount > 1 ? 's' : ''
            }`,
          ]
        : []),
    ];

    const newOrder: MembershipOrderRecord = {
      id: `ord_v2_${Date.now()}`,
      orderRef: `SHG-MEM-2026-${Math.floor(10000 + Math.random() * 89999)}`,
      weddingId: targetWeddingId,
      ownerUserId: newMembership.ownerUserId,
      ownerEmail: newMembership.ownerEmail,
      coupleNames: targetWedding.coupleNames,
      orderType,
      planId: selectedPlan.id,
      planName: selectedPlan.name,
      planVersion: selectedPlan.version,
      previousPlanId: currentMembership.planId,
      baseMembershipFeePaise: summary.basePlanFeePaise,
      guestAddOnsTotalPaise: summary.guestAddOnsPaise,
      eventAddOnsTotalPaise: summary.eventAddOnsPaise,
      validityAddOnsTotalPaise: summary.validityAddOnsPaise,
      premiumAddOnsTotalPaise: summary.premiumAddOnsPaise,
      designAssistanceTotalPaise: summary.designAssistanceTotalPaise,
      designPackageId: summary.selectedDesignPackage?.id,
      designPackageName: summary.selectedDesignPackage?.name,
      designWebsitesCount: summary.selectedDesignPackage ? summary.designWebsitesCount : 0,
      subtotalBeforeDiscountsPaise: summary.subtotalBeforeDiscountPaise,
      promoCode: summary.appliedPromo?.code,
      promoDiscountPaise: summary.promoDiscountPaise,
      upgradeCreditPaise: summary.upgradeCreditPaise,
      applicableTaxesPaise: summary.applicableTaxesPaise,
      refundAmountPaise: 0,
      totalPayablePaise: summary.totalPayablePaise,
      addOnItemsSummary:
        itemsSummaryList.length > 0 ? itemsSummaryList : ['Base Membership Activation'],
      isTestMode: true,
      isComplimentary: false,
      status: 'activated_test',
      createdAtIso: now.toISOString(),
      displayDate: now.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
    };

    const nextMemberships: Record<string, UserMembershipSnapshot> = {
      ...userMemberships,
      [targetWeddingId]: newMembership,
    };
    setUserMemberships(nextMemberships);
    setMembershipOrders((prev) => [newOrder, ...prev]);

    // If We Design For You was purchased in this checkout, create request ticket(s) immediately
    const createdDesignRequests: DesignServiceRequestRecord[] = [];
    if (summary.selectedDesignPackage) {
      const pkg = summary.selectedDesignPackage;
      const count = Math.max(1, summary.designWebsitesCount || 1);
      for (let idx = 0; idx < count; idx++) {
        const reqId = `dsr_${Date.now()}_${idx + 1}`;
        const newReq: DesignServiceRequestRecord = {
          id: reqId,
          requestRef: `SHG-DES-${Math.floor(10000 + Math.random() * 89999)}`,
          weddingId: targetWeddingId,
          celebrationSlug: targetWedding.slug,
          ownerUserId,
          ownerEmail: newMembership.ownerEmail,
          coupleNames: targetWedding.coupleNames,
          packageId: pkg.id,
          packageName: pkg.name,
          packageVersion: pkg.version,
          unitFeePaise: pkg.feePaise,
          revisionLimit: pkg.revisionLimit,
          revisionsUsed: 0,
          preferredThemeId: targetWedding.themeId,
          preferredThemeName: resolveWeddingTheme(targetWedding.themeId).name,
          preferredColours: targetWedding.themeConfig?.primaryColor || '#782F40',
          celebrationDate: targetWedding.weddingDate || '',
          designInstructions:
            'Purchased via Configure Your Package. Host may refine instructions and upload approved photographs in Dashboard → Design Assistance.',
          additionalRequirements: count > 1 ? `Website slot #${idx + 1} of ${count}` : '',
          approvedPhotoUrls: [
            ...(targetWedding.heroImage ? [targetWedding.heroImage] : []),
            ...(targetWedding.coupleImage ? [targetWedding.coupleImage] : []),
          ],
          status: 'request_submitted',
          revisionNotesHistory: [],
          statusHistory: [
            {
              status: 'request_submitted',
              actorRole: 'host',
              note: `${pkg.name} order (${newOrder.orderRef}) submitted in sandbox mode.`,
              changedAtIso: now.toISOString(),
            },
          ],
          createdAtIso: now.toISOString(),
          updatedAtIso: now.toISOString(),
        };
        createdDesignRequests.push(newReq);
      }
      setDesignServiceRequests((prev) => [...createdDesignRequests, ...prev]);
    }

    if (summary.appliedPromo) {
      setPromotions((prev) =>
        prev.map((p) =>
          p.id === summary.appliedPromo?.id
            ? {
                ...p,
                redemptionsCount: p.redemptionsCount + 1,
                redeemedByWeddingIds: Array.from(
                  new Set([...(p.redeemedByWeddingIds || []), targetWeddingId])
                ),
              }
            : p
        )
      );
    }

    // Resume automatic draft publication if triggered by Upgrade-to-Publish flow
    let autoPublishedWedding: DemoWeddingData | undefined;
    if (params.resumePublishWeddingId && summary.totalEvents > 0) {
      const draftToPublish = weddings.find((w) => w.id === params.resumePublishWeddingId);
      if (draftToPublish) {
        const mergedDraft = drafts[params.resumePublishWeddingId] || draftToPublish;
        const alreadyConsumed = hasCelebrationConsumedAllowance(draftToPublish);
        const postUsage = computeHostAccountUsageSummary({
          ownerUserId: resolveOwnerUserIdForWedding(draftToPublish),
          weddings,
          userMemberships: nextMemberships,
          consumedLedgerByOwner,
          upgradePolicy,
        }).summary;

        if (
          alreadyConsumed ||
          postUsage.celebrationsUsed < postUsage.totalCelebrationAllowance
        ) {
          const nowDisplay = now.toLocaleTimeString('en-IN', {
            hour: '2-digit',
            minute: '2-digit',
          });
          const publishedVersion: DemoWeddingData = {
            ...mergedDraft,
            recipientUpiId: draftToPublish.recipientUpiId,
            recipientAccountHolder: draftToPublish.recipientAccountHolder,
            publicationStatus: 'published',
            hasConsumedCelebrationAllowance: true,
            firstPublishedAtIso: mergedDraft.firstPublishedAtIso || now.toISOString(),
            archivedAtIso: undefined,
            hasUnpublishedDraft: false,
            lastPublishedAt: `Published at ${nowDisplay}`,
          };
          autoPublishedWedding = publishedVersion;
          const nextWeddings = weddings.map((w) =>
            w.id === params.resumePublishWeddingId ? publishedVersion : w
          );
          setWeddings(nextWeddings);
          setDrafts((prev) => {
            const next = { ...prev };
            delete next[params.resumePublishWeddingId!];
            return next;
          });
          void syncWeddingToFirestoreIfAuthenticated(publishedVersion);
          syncAccountSummaryForOwner(
            resolveOwnerUserIdForWedding(publishedVersion),
            nextWeddings,
            nextMemberships
          );
        }
      }
    }

    void defaultCelebrationRepository.syncMembershipActivation(newMembership, newOrder, {
      onWrite: recordSparkWrite,
    });

    recordAuditLog(
      newMembership.ownerEmail,
      'couple_host',
      'MEMBERSHIP_TEST_PURCHASE_ACTIVATED',
      targetWeddingId,
      `Activated ${selectedPlan.name} membership (${newOrder.orderRef}) in Sandbox Mode. Total: ₹${Math.round(
        summary.totalPayablePaise / 100
      ).toLocaleString('en-IN')} (${summary.totalGuests} guests, ${summary.totalEvents} Website Publication Credits, ${
        summary.totalValidityDays
      } days${
        summary.selectedDesignPackage
          ? `, + ${summary.selectedDesignPackage.name} × ${summary.designWebsitesCount}`
          : ''
      }).`
    );

    return {
      success: true,
      membership: newMembership,
      order: newOrder,
      designRequests: createdDesignRequests,
      autoPublishedWedding,
    };
  };

  /**
   * V2.0 Direct UPI Gifting Reporting (0% Commission):
   * Records a guest-reported UPI contribution as a Pending Reported Contribution
   * in Digital Bahi-Khata. Does NOT increase confirmed raisedAmount until the
   * celebration host verifies & confirms it in their Digital Bahi-Khata.
   * Detects duplicate UPI UTRs across all contributions of the celebration so the
   * same bank transaction cannot fund multiple wishlist items or be bulk-confirmed.
   */
  const reportGuestDirectUpiContribution = (
    input: SimulateContributionInput
  ): ContributionRecord => {
    const safeGiftInr = Math.max(1, Math.round(Number(input.giftAmountInr) || 501));
    const giftAmountPaise = safeGiftInr * 100;
    const cleanName = sanitizeUserText(input.contributorName, 80) || 'Celebration Well-Wisher';
    const cleanRelation = sanitizeUserText(input.relation, 60) || 'Family & Friends';
    const cleanMessage =
      sanitizeUserText(input.blessingMessage, 500) ||
      'Sent with love and blessings via Direct UPI!';
    const rawUpiRef = sanitizeUserText(input.upiTransactionRef || '', 40).trim();
    const cleanUpiRef =
      rawUpiRef || `${Math.floor(400000000000 + Math.random() * 599999999999)}`;
    const normalizedUtr = cleanUpiRef.toUpperCase();
    const refNumber = `UPI-2026-${Math.floor(100000 + Math.random() * 899999)}`;

    const targetWedding = weddings.find((w) => w.id === input.weddingId) || activeWedding;
    const weddingIdKey = targetWedding.id || 'wedding_aarav_ananya';
    const fetchStatus = secureQrFetchStatusByWedding[weddingIdKey] || 'idle';
    const secState = secureQrStateByWedding[weddingIdKey];
    const isPaymentBlocked =
      fetchStatus !== 'verified' ||
      !secState ||
      Boolean(secState.giftingFrozen) ||
      !secState.activeConfig?.upiId;
    const isDirectShagun =
      input.contributionMode === 'direct_upi_shagun' || input.goalId === 'direct-upi-shagun';
    const targetGoal = isDirectShagun
      ? undefined
      : targetWedding.wishlist.find((g) => g.id === input.goalId) || targetWedding.wishlist[0];

    if (isPaymentBlocked) {
      return {
        id: `contrib_blocked_${Date.now()}`,
        transactionRef: `BLOCKED-${Date.now()}`,
        weddingId: weddingIdKey,
        goalId: isDirectShagun ? 'direct-upi-shagun' : targetGoal?.id || 'goal-custom',
        goalTitle: isDirectShagun
          ? 'Direct UPI Shagun Blessing'
          : targetGoal?.title || 'Celebration Gift Wishlist',
        contributorName: cleanName,
        relation: cleanRelation,
        isAnonymous: input.isAnonymous,
        appliedCommissionPercent: 0,
        appliedCommissionBps: 0,
        giftAmountInr: safeGiftInr,
        serviceFeeInr: 0,
        totalPayableInr: safeGiftInr,
        giftAmountPaise,
        serviceFeePaise: 0,
        totalPayablePaise: giftAmountPaise,
        paymentProcessingChargePaise: 0,
        settlementExpensePaise: 0,
        applicableTaxesPaise: 0,
        refundAdjustmentPaise: 0,
        estimatedNetPlatformRevenuePaise: 0,
        blessingMessage: cleanMessage,
        createdAtIso: new Date().toISOString(),
        displayDate: 'Blocked · Gifting Frozen by Secure QR Lock',
        paymentStatus: 'failed',
        settlementStatus: 'held_for_review',
        refundStatus: 'none',
        bahiKhataStatus: 'rejected',
        contributionMode: isDirectShagun ? 'direct_upi_shagun' : 'wishlist_goal_upi',
        upiTransactionRef: cleanUpiRef,
        isDuplicateUtr: false,
        suspiciousReason: 'Direct UPI gifting and wishlist contributions are frozen by Secure QR Lock.',
      };
    }

    // Check if any existing contribution (across all wishlist items / direct shagun) already uses this UTR
    const existingDuplicate = (targetWedding.contributions || []).find(
      (c) =>
        c.bahiKhataStatus !== 'rejected' &&
        c.upiTransactionRef &&
        c.upiTransactionRef.trim().toUpperCase() === normalizedUtr
    );
    const isDuplicateUtr = Boolean(existingDuplicate);
    const suspiciousReason = existingDuplicate
      ? `Duplicate UTR (${cleanUpiRef}) already reported on ${existingDuplicate.transactionRef} (${existingDuplicate.goalTitle}). Same bank transaction cannot fund multiple items.`
      : undefined;

    const record: ContributionRecord = {
      id: `contrib_upi_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      transactionRef: refNumber,
      weddingId: targetWedding.id || 'wedding_aarav_ananya',
      goalId: isDirectShagun ? 'direct-upi-shagun' : targetGoal?.id || 'goal-custom',
      goalTitle: isDirectShagun
        ? 'Direct UPI Shagun Blessing'
        : targetGoal?.title || 'Celebration Gift Wishlist',
      contributorName: cleanName,
      relation: cleanRelation,
      isAnonymous: input.isAnonymous,
      appliedCommissionPercent: 0,
      appliedCommissionBps: 0,
      giftAmountInr: safeGiftInr,
      serviceFeeInr: 0,
      totalPayableInr: safeGiftInr,
      giftAmountPaise,
      serviceFeePaise: 0,
      totalPayablePaise: giftAmountPaise,
      paymentProcessingChargePaise: 0,
      settlementExpensePaise: 0,
      applicableTaxesPaise: 0,
      refundAdjustmentPaise: 0,
      estimatedNetPlatformRevenuePaise: 0,
      blessingMessage: cleanMessage,
      createdAtIso: new Date().toISOString(),
      displayDate: isDuplicateUtr
        ? 'Just now · Flagged: Duplicate UTR Review Required'
        : 'Just now · Pending Bahi-Khata Verification',
      paymentStatus: 'pending',
      settlementStatus: 'pending_verification',
      refundStatus: 'none',
      bahiKhataStatus: 'pending_verification',
      contributionMode: isDirectShagun ? 'direct_upi_shagun' : 'wishlist_goal_upi',
      upiTransactionRef: cleanUpiRef,
      isDuplicateUtr,
      suspiciousReason,
    };

    const publicBlessing: GuestBlessing = {
      id: `blessing_upi_${Date.now()}`,
      guestName: input.isAnonymous ? 'Anonymous Well-Wisher' : cleanName,
      relation: input.isAnonymous ? 'Private UPI Shagun' : cleanRelation,
      goalTitle: record.goalTitle,
      giftAmount: record.giftAmountInr,
      serviceFeeAmount: 0,
      totalPaidByGuest: record.giftAmountInr,
      message: cleanMessage,
      timestamp: 'Just now (Direct UPI · 0% Commission)',
      isAnonymous: input.isAnonymous,
      transactionRef: refNumber,
    };

    const guestbookItem: GuestbookEntry = {
      id: `gb_from_upi_${Date.now()}`,
      weddingId: record.weddingId,
      guestName: input.isAnonymous ? 'Anonymous Well-Wisher' : cleanName,
      relation: input.isAnonymous ? 'Celebration Guest' : cleanRelation,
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
          wishlist: isDirectShagun
            ? w.wishlist
            : w.wishlist.map((g) =>
                g.id === record.goalId
                  ? {
                      ...g,
                      // Only add to pendingReportedAmount until confirmed in Digital Bahi-Khata!
                      pendingReportedAmount: (g.pendingReportedAmount || 0) + record.giftAmountInr,
                      pendingContributorsCount: (g.pendingContributorsCount || 0) + 1,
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

  const reconcileBahiKhataContribution = (
    weddingId: string,
    contributionId: string,
    action: 'confirm' | 'reject'
  ): { success: boolean; error?: string } => {
    const targetWedding = weddings.find((w) => w.id === weddingId);
    const targetContrib = (targetWedding?.contributions || []).find((c) => c.id === contributionId);
    // Idempotency guard: if already confirmed or rejected, do nothing so confirmed wishlist amounts are never incremented twice
    if (!targetContrib || targetContrib.bahiKhataStatus !== 'pending_verification') {
      return {
        success: false,
        error: 'This contribution has already been reconciled in Digital Bahi-Khata.',
      };
    }

    const normalizedUtr = (targetContrib.upiTransactionRef || '').trim().toUpperCase();
    if (action === 'confirm' && normalizedUtr) {
      const alreadyConfirmedWithSameUtr = (targetWedding?.contributions || []).find(
        (c) =>
          c.id !== contributionId &&
          (c.bahiKhataStatus === 'confirmed' || c.paymentStatus === 'succeeded') &&
          c.upiTransactionRef &&
          c.upiTransactionRef.trim().toUpperCase() === normalizedUtr
      );
      if (alreadyConfirmedWithSameUtr) {
        return {
          success: false,
          error: `Duplicate Bank/UPI Transaction Reference (${targetContrib.upiTransactionRef}) is already confirmed on ${alreadyConfirmedWithSameUtr.transactionRef} (${alreadyConfirmedWithSameUtr.goalTitle}). The same UPI transaction cannot fund multiple wishlist items or be confirmed twice.`,
        };
      }
    }

    const nowIso = new Date().toISOString();
    setWeddings((prev) =>
      prev.map((w) => {
        if (w.id !== weddingId) return w;
        const currentTarget = (w.contributions || []).find((c) => c.id === contributionId);
        if (!currentTarget || currentTarget.bahiKhataStatus !== 'pending_verification') {
          return w;
        }

        const updatedContributions = (w.contributions || []).map((c) => {
          if (c.id !== contributionId) return c;
          if (action === 'confirm') {
            return {
              ...c,
              bahiKhataStatus: 'confirmed' as const,
              paymentStatus: 'succeeded' as const,
              settlementStatus: 'allocated_demo' as const,
              verifiedAtIso: nowIso,
              reconciledAtIso: nowIso,
              displayDate: 'Host Manually Confirmed in Smart Bahi-Khata',
              isDuplicateUtr: false,
              suspiciousReason: undefined,
              // Phase 7 Section 7: Host manually confirming a contribution must NEVER make it appear bank/provider verified
              verificationClassification: 'host_manually_confirmed' as const,
              reconciliationDiscrepancyType: 'none' as const,
            };
          } else {
            return {
              ...c,
              bahiKhataStatus: 'rejected' as const,
              paymentStatus: 'failed' as const,
              settlementStatus: 'held_for_review' as const,
              verifiedAtIso: nowIso,
              reconciledAtIso: nowIso,
              displayDate: 'Rejected in Smart Bahi-Khata',
            };
          }
        });

        const updatedWishlist = w.wishlist.map((g) => {
          if (g.id !== currentTarget.goalId) return g;
          const nextPending = Math.max(
            0,
            (g.pendingReportedAmount || 0) - currentTarget.giftAmountInr
          );
          const nextPendingCount = Math.max(0, (g.pendingContributorsCount || 1) - 1);
          if (action === 'confirm') {
            const nextConfirmed = g.raisedAmount + currentTarget.giftAmountInr;
            const excess = Math.max(0, nextConfirmed - g.targetAmount);
            return {
              ...g,
              raisedAmount: nextConfirmed,
              pendingReportedAmount: nextPending,
              contributorsCount: g.contributorsCount + 1,
              pendingContributorsCount: nextPendingCount,
              isFulfilled: Boolean(g.isFulfilled) || nextConfirmed >= g.targetAmount,
              overfundedAmountInr: excess > 0 ? excess : g.overfundedAmountInr,
              overfundingNote:
                excess > 0
                  ? `Goal exceeded target of ₹${g.targetAmount.toLocaleString(
                      'en-IN'
                    )} by ₹${excess.toLocaleString(
                      'en-IN'
                    )}. Full contribution preserved in Smart Bahi-Khata.`
                  : g.overfundingNote,
            };
          } else {
            return {
              ...g,
              pendingReportedAmount: nextPending,
              pendingContributorsCount: nextPendingCount,
            };
          }
        });

        return {
          ...w,
          wishlist: updatedWishlist,
          contributions: updatedContributions,
        };
      })
    );

    recordAuditLog(
      targetWedding?.ownerEmail || 'host@shagunshri.in',
      'couple_host',
      action === 'confirm' ? 'BAHI_KHATA_CONTRIBUTION_CONFIRMED' : 'BAHI_KHATA_CONTRIBUTION_REJECTED',
      contributionId,
      `Host ${action === 'confirm' ? 'confirmed' : 'rejected'} reported UPI contribution ${
        targetContrib.transactionRef
      } (UTR: ${targetContrib.upiTransactionRef || 'N/A'}, ₹${targetContrib.giftAmountInr}) for "${
        targetContrib.goalTitle
      }".`
    );

    recordSparkWrite(1);
    return { success: true };
  };

  const bulkConfirmPendingContributions = (
    weddingId: string,
    options?: {
      selectedIds?: string[];
      hostAcknowledged?: boolean;
    }
  ): {
    success: boolean;
    confirmedCount: number;
    skippedSuspiciousCount?: number;
    error?: string;
  } => {
    const membership = getUserMembershipForWedding(weddingId);
    if (membership.tierOrder < 2) {
      return {
        success: false,
        confirmedCount: 0,
        error:
          'Bulk Gift Confirmation in Digital Bahi-Khata is available on Saubhagya (₹899) and higher memberships.',
      };
    }

    if (!options?.hostAcknowledged) {
      return {
        success: false,
        confirmedCount: 0,
        error:
          'Please review your selected pending records and check the Host Manual Bank/UPI Verification Acknowledgment box before running Bulk Confirmation.',
      };
    }

    const targetWedding = weddings.find((w) => w.id === weddingId);
    const allContribs = targetWedding?.contributions || [];
    const allPending = allContribs.filter((c) => c.bahiKhataStatus === 'pending_verification');
    if (allPending.length === 0) {
      return { success: true, confirmedCount: 0, skippedSuspiciousCount: 0 };
    }

    const selectedSet =
      options?.selectedIds && options.selectedIds.length > 0
        ? new Set(options.selectedIds)
        : new Set(allPending.map((c) => c.id));

    // Track already-confirmed UTRs and UTRs seen within this batch so duplicate/suspicious UTRs remain pending
    const seenConfirmedUtrs = new Set<string>();
    for (const c of allContribs) {
      if (
        (c.bahiKhataStatus === 'confirmed' || c.paymentStatus === 'succeeded') &&
        c.upiTransactionRef
      ) {
        seenConfirmedUtrs.add(c.upiTransactionRef.trim().toUpperCase());
      }
    }

    const eligibleIdsToConfirm = new Set<string>();
    let skippedSuspiciousCount = 0;

    for (const c of allPending) {
      if (!selectedSet.has(c.id)) continue;
      const utr = (c.upiTransactionRef || '').trim().toUpperCase();
      const isSuspiciousOrDuplicate =
        Boolean(c.isDuplicateUtr) ||
        Boolean(c.suspiciousReason) ||
        !utr ||
        seenConfirmedUtrs.has(utr);

      if (isSuspiciousOrDuplicate) {
        skippedSuspiciousCount += 1;
        continue;
      }
      seenConfirmedUtrs.add(utr);
      eligibleIdsToConfirm.add(c.id);
    }

    if (eligibleIdsToConfirm.size === 0) {
      return {
        success: false,
        confirmedCount: 0,
        skippedSuspiciousCount,
        error:
          skippedSuspiciousCount > 0
            ? `Skipped ${skippedSuspiciousCount} duplicate or suspicious UTR record(s). Duplicate/unmatched entries remain pending for individual manual review.`
            : 'No eligible pending contributions were selected for bulk confirmation.',
      };
    }

    const nowIso = new Date().toISOString();
    setWeddings((prev) =>
      prev.map((w) => {
        if (w.id !== weddingId) return w;
        const deltaByGoal: Record<string, { amount: number; count: number }> = {};
        for (const c of w.contributions || []) {
          if (
            c.bahiKhataStatus === 'pending_verification' &&
            eligibleIdsToConfirm.has(c.id)
          ) {
            if (!deltaByGoal[c.goalId]) {
              deltaByGoal[c.goalId] = { amount: 0, count: 0 };
            }
            deltaByGoal[c.goalId].amount += c.giftAmountInr;
            deltaByGoal[c.goalId].count += 1;
          }
        }

        return {
          ...w,
          contributions: (w.contributions || []).map((c) =>
            c.bahiKhataStatus === 'pending_verification' && eligibleIdsToConfirm.has(c.id)
              ? {
                  ...c,
                  bahiKhataStatus: 'confirmed' as const,
                  paymentStatus: 'succeeded' as const,
                  settlementStatus: 'allocated_demo' as const,
                  verifiedAtIso: nowIso,
                  reconciledAtIso: nowIso,
                  displayDate: 'Bulk Confirmed by Host in Smart Bahi-Khata',
                  verificationClassification: 'host_manually_confirmed' as const,
                  reconciliationDiscrepancyType: 'none' as const,
                }
              : c
          ),
          wishlist: w.wishlist.map((g) => {
            const delta = deltaByGoal[g.id];
            if (!delta) return g;
            const nextConfirmed = g.raisedAmount + delta.amount;
            const excess = Math.max(0, nextConfirmed - g.targetAmount);
            return {
              ...g,
              raisedAmount: nextConfirmed,
              pendingReportedAmount: Math.max(0, (g.pendingReportedAmount || 0) - delta.amount),
              contributorsCount: g.contributorsCount + delta.count,
              pendingContributorsCount: Math.max(
                0,
                (g.pendingContributorsCount || 0) - delta.count
              ),
              isFulfilled: Boolean(g.isFulfilled) || nextConfirmed >= g.targetAmount,
              overfundedAmountInr: excess > 0 ? excess : g.overfundedAmountInr,
              overfundingNote:
                excess > 0
                  ? `Goal exceeded target of ₹${g.targetAmount.toLocaleString(
                      'en-IN'
                    )} by ₹${excess.toLocaleString('en-IN')}.`
                  : g.overfundingNote,
            };
          }),
        };
      })
    );

    recordAuditLog(
      targetWedding?.ownerEmail || 'host@shagunshri.in',
      'couple_host',
      'BAHI_KHATA_BULK_CONFIRMED',
      weddingId,
      `Host explicitly acknowledged and bulk-confirmed ${eligibleIdsToConfirm.size} pending UPI contribution(s) in Digital Bahi-Khata (Skipped suspicious/duplicate UTRs: ${skippedSuspiciousCount}).`
    );

    recordSparkWrite(1);
    return {
      success: true,
      confirmedCount: eligibleIdsToConfirm.size,
      skippedSuspiciousCount,
    };
  };

  const addManagedGuest = (
    weddingId: string,
    guestInput: Omit<ManagedCelebrationGuest, 'id' | 'weddingId' | 'addedAtIso'>
  ): { success: boolean; error?: string; guest?: ManagedCelebrationGuest } => {
    const res = validateAndBuildNewGuestRecord({
      weddingId,
      weddings,
      userMemberships,
      consumedLedgerByOwner,
      upgradePolicy,
      input: {
        name: guestInput.name || guestInput.fullName || '',
        mobileNumber: guestInput.mobileNumber,
        email: guestInput.email,
        phoneOrEmail: guestInput.phoneOrEmail,
        groupName: guestInput.groupName || guestInput.sideOrGroup,
        invitedAttendees: guestInput.invitedAttendees ?? guestInput.guestCount ?? 1,
        assignedEvents: guestInput.assignedEvents || guestInput.invitedEvents,
        invitationStatus: guestInput.invitationStatus,
        rsvpStatus: guestInput.rsvpStatus,
        privateNotes: guestInput.privateNotes,
      },
    });
    if (!res.success || !res.guest) {
      return { success: false, error: res.error };
    }
    const newGuest = res.guest;
    const targetWedding = weddings.find((w) => w.id === weddingId);
    const ownerUserId = resolveOwnerUserIdForWedding(targetWedding);

    const nextWeddings = weddings.map((w) =>
      w.id === weddingId
        ? {
            ...w,
            managedGuests: [newGuest, ...(w.managedGuests || [])],
          }
        : w
    );
    setWeddings(nextWeddings);

    if (targetWedding) {
      const prof = getCelebrationProfile(targetWedding.celebrationCategory);
      void defaultCelebrationRepository.syncManagedGuest(
        newGuest,
        ownerUserId,
        {
          slug: targetWedding.slug,
          coupleNames: targetWedding.coupleNames,
          categoryLabel: prof.title,
          weddingDate: targetWedding.weddingDate,
          city: targetWedding.city,
          venue: targetWedding.venue,
          hideVenue: targetWedding.privacy?.hideVenue,
          isArchivedOrUnavailable: Boolean(targetWedding.archivedAtIso),
        },
        { onWrite: recordSparkWrite }
      );
    }
    syncAccountSummaryForOwner(ownerUserId, nextWeddings);
    return { success: true, guest: newGuest };
  };

  const updateManagedGuest = (
    weddingId: string,
    guestId: string,
    updates: Partial<ManagedCelebrationGuest>
  ): { success: boolean; error?: string; guest?: ManagedCelebrationGuest } => {
    const targetWedding = weddings.find((w) => w.id === weddingId);
    if (!targetWedding) return { success: false, error: 'Celebration not found.' };
    const existingRaw = (targetWedding.managedGuests || []).find((g) => g.id === guestId);
    if (!existingRaw) return { success: false, error: 'Guest record not found.' };

    const ownerUserId = resolveOwnerUserIdForWedding(targetWedding);
    const existing = normalizeGuestRecord(existingRaw, ownerUserId);
    const prevAttendees = getGuestInvitedAttendees(existing);
    const requestedAttendees =
      updates.invitedAttendees !== undefined || updates.guestCount !== undefined
        ? Math.max(1, Math.min(50, Math.floor(Number(updates.invitedAttendees ?? updates.guestCount) || 1)))
        : prevAttendees;

    // Anti-bypass check: previously invited guest cannot reduce headcount to reclaim quota
    if (existing.consumedQuotaLocked && requestedAttendees < prevAttendees) {
      return {
        success: false,
        error:
          'Guest allowance for an already-invited guest cannot be reduced below its locked attendee count. Only uninvited draft guests can release tentative allowance.',
      };
    }

    const delta = requestedAttendees - prevAttendees;
    if (delta > 0) {
      const { summary } = computeHostAccountUsageSummary({
        ownerUserId,
        weddings,
        userMemberships,
        consumedLedgerByOwner,
        upgradePolicy,
      });
      if (summary.guestsUsed + delta > summary.totalGuestAllowance) {
        return {
          success: false,
          error: `Increasing attendee count by ${delta} exceeds your remaining shared allowance (${summary.guestsRemaining} remaining).`,
        };
      }
    }

    const nextName = sanitizeUserText(updates.name ?? updates.fullName ?? existing.name ?? 'Guest', 80);
    const nextMobile = sanitizeUserText(updates.mobileNumber ?? existing.mobileNumber ?? '', 24);
    const nextEmail = sanitizeUserText(updates.email ?? existing.email ?? '', 120);
    const nextGroup = sanitizeUserText(
      updates.groupName ?? updates.sideOrGroup ?? existing.groupName ?? 'Family',
      50
    );

    const dup = findDuplicateGuestInCelebration(targetWedding.managedGuests || [], {
      idToIgnore: guestId,
      name: nextName,
      mobileNumber: nextMobile,
      email: nextEmail,
      groupName: nextGroup,
    });
    if (dup) {
      return {
        success: false,
        error: `Matches another guest ("${dup.name || dup.fullName}") in this celebration.`,
      };
    }

    const nextInvStatus = updates.invitationStatus ?? existing.invitationStatus ?? 'link_generated';
    const nextRsvp = normalizeGuestRsvpForDisplay(updates.rsvpStatus ?? existing.rsvpStatus);
    const nextConfirmed =
      nextRsvp === 'attending'
        ? Math.min(requestedAttendees, Math.max(1, updates.confirmedAttendees ?? existing.confirmedAttendees ?? requestedAttendees))
        : 0;

    const updatedGuest = normalizeGuestRecord(
      {
        ...existing,
        ...updates,
        name: nextName,
        fullName: nextName,
        mobileNumber: nextMobile,
        email: nextEmail,
        phoneOrEmail: nextMobile || nextEmail,
        groupName: nextGroup,
        sideOrGroup: nextGroup,
        invitationStatus: nextInvStatus,
        rsvpStatus: nextRsvp,
        guestCount: requestedAttendees,
        invitedAttendees: requestedAttendees,
        confirmedAttendees: nextConfirmed,
        privateNotes: sanitizeUserText(updates.privateNotes ?? existing.privateNotes ?? '', 240),
        consumedQuotaLocked:
          existing.consumedQuotaLocked ||
          nextInvStatus !== 'draft_uninvited' ||
          nextRsvp !== 'awaiting_response',
        updatedAtIso: new Date().toISOString(),
      },
      ownerUserId
    );

    const nextWeddings = weddings.map((w) =>
      w.id === weddingId
        ? {
            ...w,
            managedGuests: (w.managedGuests || []).map((g) => (g.id === guestId ? updatedGuest : g)),
          }
        : w
    );
    setWeddings(nextWeddings);

    const prof = getCelebrationProfile(targetWedding.celebrationCategory);
    void defaultCelebrationRepository.syncManagedGuest(
      updatedGuest,
      ownerUserId,
      {
        slug: targetWedding.slug,
        coupleNames: targetWedding.coupleNames,
        categoryLabel: prof.title,
        weddingDate: targetWedding.weddingDate,
        city: targetWedding.city,
        venue: targetWedding.venue,
        hideVenue: targetWedding.privacy?.hideVenue,
        isArchivedOrUnavailable: Boolean(targetWedding.archivedAtIso),
      },
      { onWrite: recordSparkWrite }
    );
    syncAccountSummaryForOwner(ownerUserId, nextWeddings);
    return { success: true, guest: updatedGuest };
  };

  const bulkImportManagedGuests = (
    weddingId: string,
    rows: ParsedGuestCsvRowPreview[]
  ): {
    success: boolean;
    importedCount: number;
    skippedDuplicatesCount: number;
    skippedOverQuotaCount: number;
    error?: string;
  } => {
    const targetWedding = weddings.find((w) => w.id === weddingId);
    if (!targetWedding) {
      return {
        success: false,
        importedCount: 0,
        skippedDuplicatesCount: 0,
        skippedOverQuotaCount: 0,
        error: 'Celebration not found.',
      };
    }

    const ownerUserId = resolveOwnerUserIdForWedding(targetWedding);
    const { membership, summary } = computeHostAccountUsageSummary({
      ownerUserId,
      weddings,
      userMemberships,
      consumedLedgerByOwner,
      upgradePolicy,
    });

    if (summary.isExpired) {
      return {
        success: false,
        importedCount: 0,
        skippedDuplicatesCount: 0,
        skippedOverQuotaCount: 0,
        error: 'Membership expired. Please renew or upgrade before importing guests.',
      };
    }
    if (membership.tierOrder < (upgradePolicy.csvImportMinTier ?? 1)) {
      const reqPlan = membershipPlans.find((p) => p.tierOrder === (upgradePolicy.csvImportMinTier ?? 1));
      return {
        success: false,
        importedCount: 0,
        skippedDuplicatesCount: 0,
        skippedOverQuotaCount: 0,
        error: `CSV Guest Import is available from ${reqPlan?.name || 'Samriddhi'} membership and higher.`,
      };
    }

    let remaining = summary.guestsRemaining;
    let workingList = [...(targetWedding.managedGuests || [])];
    const newlyAdded: ManagedCelebrationGuest[] = [];
    let skippedDuplicatesCount = 0;
    let skippedOverQuotaCount = 0;

    for (const row of rows) {
      if (!row.selectedForImport || !row.isValid || row.isDuplicate) {
        if (row.isDuplicate) skippedDuplicatesCount += 1;
        continue;
      }
      const dup = findDuplicateGuestInCelebration(workingList, {
        name: row.name,
        mobileNumber: row.mobileNumber,
        email: row.email,
        groupName: row.groupName,
      });
      if (dup) {
        skippedDuplicatesCount += 1;
        continue;
      }
      if (row.invitedAttendees > remaining) {
        skippedOverQuotaCount += 1;
        continue;
      }
      const normalized = normalizeGuestRecord(
        {
          id: `gst_csv_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          weddingId,
          ownerUserId,
          name: row.name,
          fullName: row.name,
          mobileNumber: row.mobileNumber,
          email: row.email,
          phoneOrEmail: row.mobileNumber || row.email,
          groupName: row.groupName,
          sideOrGroup: row.groupName,
          invitationStatus: row.invitationStatus,
          rsvpStatus: row.rsvpStatus,
          guestCount: row.invitedAttendees,
          invitedAttendees: row.invitedAttendees,
          confirmedAttendees: row.rsvpStatus === 'attending' ? row.invitedAttendees : 0,
          assignedEvents: row.assignedEvents,
          invitedEvents: row.assignedEvents,
          privateNotes: row.privateNotes,
          consumedQuotaLocked:
            row.invitationStatus !== 'draft_uninvited' || row.rsvpStatus !== 'awaiting_response',
          addedAtIso: new Date().toISOString(),
        },
        ownerUserId
      );
      newlyAdded.push(normalized);
      workingList = [normalized, ...workingList];
      remaining -= row.invitedAttendees;
    }

    if (newlyAdded.length === 0) {
      return {
        success: false,
        importedCount: 0,
        skippedDuplicatesCount,
        skippedOverQuotaCount,
        error:
          skippedOverQuotaCount > 0
            ? `Remaining guest allowance (${summary.guestsRemaining} slots) is insufficient for the selected guests. Upgrade or add a Guest Pack.`
            : 'No eligible new guests were selected for import.',
      };
    }

    const nextWeddings = weddings.map((w) =>
      w.id === weddingId ? { ...w, managedGuests: workingList } : w
    );
    setWeddings(nextWeddings);
    syncAccountSummaryForOwner(ownerUserId, nextWeddings);
    recordSparkWrite(1);
    return {
      success: true,
      importedCount: newlyAdded.length,
      skippedDuplicatesCount,
      skippedOverQuotaCount,
    };
  };

  const updateManagedGuestRsvp = (
    weddingId: string,
    guestId: string,
    rsvpStatus: ManagedCelebrationGuest['rsvpStatus'],
    confirmedAttendees?: number
  ): { success: boolean; error?: string } => {
    const targetWedding = weddings.find((w) => w.id === weddingId);
    const guestRaw = (targetWedding?.managedGuests || []).find((g) => g.id === guestId);
    if (!targetWedding || !guestRaw) {
      return { success: false, error: 'Guest record not found.' };
    }
    const maxAllowed = getGuestInvitedAttendees(guestRaw);
    const normRsvp = normalizeGuestRsvpForDisplay(rsvpStatus);

    if (normRsvp === 'attending' && confirmedAttendees !== undefined) {
      if (confirmedAttendees < 1 || confirmedAttendees > maxAllowed) {
        return {
          success: false,
          error: `Confirmed attendees must be between 1 and ${maxAllowed} (invited headcount limit).`,
        };
      }
    }

    const nextConfirmed =
      normRsvp === 'attending'
        ? Math.min(maxAllowed, Math.max(1, confirmedAttendees ?? maxAllowed))
        : 0;

    setWeddings((prev) =>
      prev.map((w) =>
        w.id === weddingId
          ? {
              ...w,
              managedGuests: (w.managedGuests || []).map((g) =>
                g.id === guestId
                  ? {
                      ...g,
                      rsvpStatus: normRsvp,
                      confirmedAttendees: nextConfirmed,
                      consumedQuotaLocked: true,
                      rsvpRespondedAtIso: new Date().toISOString(),
                    }
                  : g
              ),
            }
          : w
      )
    );
    return { success: true };
  };

  const markGuestInvitationSharedManual = (weddingId: string, guestId: string) => {
    const targetWedding = weddings.find((w) => w.id === weddingId);
    if (!targetWedding) return;
    const ownerUserId = resolveOwnerUserIdForWedding(targetWedding);
    const nowIso = new Date().toISOString();
    const nextWeddings = weddings.map((w) =>
      w.id === weddingId
        ? {
            ...w,
            managedGuests: (w.managedGuests || []).map((g) =>
              g.id === guestId
                ? {
                    ...g,
                    invitationStatus: 'shared_manual' as const,
                    consumedQuotaLocked: true,
                    lastSharedAtIso: nowIso,
                  }
                : g
            ),
          }
        : w
    );
    setWeddings(nextWeddings);
    syncAccountSummaryForOwner(ownerUserId, nextWeddings);
  };

  const removeManagedGuest = (
    weddingId: string,
    guestId: string
  ): { success: boolean; quotaRestored: boolean; message: string } => {
    const targetWedding = weddings.find((w) => w.id === weddingId);
    const guestRaw = (targetWedding?.managedGuests || []).find((g) => g.id === guestId);
    if (!targetWedding || !guestRaw) {
      return { success: false, quotaRestored: false, message: 'Guest record not found.' };
    }

    const ownerUserId = resolveOwnerUserIdForWedding(targetWedding);
    const normalized = normalizeGuestRecord(guestRaw, ownerUserId);
    const attendeesCount = getGuestInvitedAttendees(normalized);
    const wasAlreadyInvited =
      Boolean(normalized.consumedQuotaLocked) ||
      normalized.invitationStatus !== 'draft_uninvited';

    let nextLedger = consumedLedgerByOwner;
    if (wasAlreadyInvited) {
      const prevOwnerLedger = consumedLedgerByOwner[ownerUserId] || {
        consumedDeletedInvitedAttendees: 0,
        consumedArchivedOrDeletedCelebrations: 0,
      };
      nextLedger = {
        ...consumedLedgerByOwner,
        [ownerUserId]: {
          ...prevOwnerLedger,
          consumedDeletedInvitedAttendees:
            prevOwnerLedger.consumedDeletedInvitedAttendees + attendeesCount,
        },
      };
      setConsumedLedgerByOwner(nextLedger);
    } else {
      void defaultCelebrationRepository.deleteUninvitedDraftGuest(
        guestId,
        normalized.rsvpToken,
        { onWrite: recordSparkWrite }
      );
    }

    const nextWeddings = weddings.map((w) =>
      w.id === weddingId
        ? { ...w, managedGuests: (w.managedGuests || []).filter((g) => g.id !== guestId) }
        : w
    );
    setWeddings(nextWeddings);
    syncAccountSummaryForOwner(ownerUserId, nextWeddings, userMemberships, nextLedger);

    return {
      success: true,
      quotaRestored: !wasAlreadyInvited,
      message: wasAlreadyInvited
        ? `Removed "${normalized.name}" from view. Consumed guest allowance (${attendeesCount} attendee(s)) remains locked because an invitation was already generated/sent.`
        : `Deleted uninvited draft "${normalized.name}". Tentative allowance (${attendeesCount} attendee(s)) returned to remaining quota.`,
    };
  };

  const getGuestGroupsForWedding = (weddingId: string): GuestGroupSpec[] => {
    const targetWedding = weddings.find((w) => w.id === weddingId);
    const ownerUserId = resolveOwnerUserIdForWedding(targetWedding);
    const defaults: GuestGroupSpec[] = DEFAULT_GUEST_GROUPS.map((name, idx) => ({
      id: `grp_def_${idx}`,
      ownerUserId,
      name,
      isDefault: true,
      createdAtIso: '2026-11-01T00:00:00.000Z',
    }));
    const customs = customGuestGroupsByOwner[ownerUserId] || [];
    return [...defaults, ...customs];
  };

  const addCustomGuestGroup = (
    weddingId: string,
    groupName: string
  ): { success: boolean; error?: string; group?: GuestGroupSpec } => {
    const cleanName = sanitizeUserText(groupName, 50);
    if (!cleanName || cleanName.length < 2) {
      return { success: false, error: 'Group name must be at least 2 characters.' };
    }
    const existingGroups = getGuestGroupsForWedding(weddingId);
    if (existingGroups.some((g) => g.name.toLowerCase() === cleanName.toLowerCase())) {
      return { success: false, error: `Group "${cleanName}" already exists.` };
    }
    const targetWedding = weddings.find((w) => w.id === weddingId);
    const ownerUserId = resolveOwnerUserIdForWedding(targetWedding);
    const newGroup: GuestGroupSpec = {
      id: `grp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      ownerUserId,
      weddingId,
      name: cleanName,
      isDefault: false,
      createdAtIso: new Date().toISOString(),
    };
    setCustomGuestGroupsByOwner((prev) => ({
      ...prev,
      [ownerUserId]: [...(prev[ownerUserId] || []), newGroup],
    }));
    void defaultCelebrationRepository.syncGuestGroup(newGroup, { onWrite: recordSparkWrite });
    return { success: true, group: newGroup };
  };

  const removeCustomGuestGroup = (weddingId: string, groupId: string) => {
    const targetWedding = weddings.find((w) => w.id === weddingId);
    const ownerUserId = resolveOwnerUserIdForWedding(targetWedding);
    setCustomGuestGroupsByOwner((prev) => ({
      ...prev,
      [ownerUserId]: (prev[ownerUserId] || []).filter((g) => g.id !== groupId || g.isDefault),
    }));
    void defaultCelebrationRepository.deleteGuestGroup(groupId, { onWrite: recordSparkWrite });
  };

  const getSanitizedPublicRsvpByToken = async (
    token: string
  ): Promise<PublicGuestRsvpViewPayload | null> => {
    const localSanitized = buildSanitizedPublicRsvpPayload(weddings, token);
    if (localSanitized) return localSanitized;
    return defaultCelebrationRepository.fetchPublicRsvpInviteByToken(token, {
      onRead: recordSparkRead,
    });
  };

  const submitPublicGuestRsvpByToken = async (params: {
    token: string;
    rsvpStatus: 'awaiting_response' | 'attending' | 'not_attending' | 'maybe';
    confirmedAttendees: number;
  }): Promise<{ success: boolean; error?: string; payload?: PublicGuestRsvpViewPayload }> => {
    const existingLocal = buildSanitizedPublicRsvpPayload(weddings, params.token);
    const remotePayload = existingLocal
      ? null
      : await defaultCelebrationRepository.fetchPublicRsvpInviteByToken(params.token, {
          onRead: recordSparkRead,
        });
    const targetPayload = existingLocal || remotePayload;
    if (!targetPayload) {
      return { success: false, error: 'Invalid or expired invitation RSVP token.' };
    }
    if (targetPayload.isArchivedOrUnavailable) {
      return {
        success: false,
        error: 'This celebration is no longer accepting RSVP updates.',
      };
    }

    const normStatus = normalizeGuestRsvpForDisplay(params.rsvpStatus);
    const requestedCount = Math.floor(Number(params.confirmedAttendees) || 0);
    if (normStatus === 'attending') {
      if (requestedCount < 1 || requestedCount > targetPayload.maxAllowedAttendees) {
        return {
          success: false,
          error: `Confirmed attendee count must be between 1 and ${targetPayload.maxAllowedAttendees} for this invitation.`,
        };
      }
    }

    const finalConfirmed = normStatus === 'attending' ? requestedCount : 0;
    const nowIso = new Date().toISOString();

    if (existingLocal) {
      setWeddings((prev) =>
        prev.map((w) =>
          w.id === existingLocal.weddingId
            ? {
                ...w,
                managedGuests: (w.managedGuests || []).map((g) =>
                  g.rsvpToken === params.token
                    ? {
                        ...g,
                        rsvpStatus: normStatus,
                        confirmedAttendees: finalConfirmed,
                        consumedQuotaLocked: true,
                        rsvpRespondedAtIso: nowIso,
                      }
                    : g
                ),
              }
            : w
        )
      );
    }

    await defaultCelebrationRepository.submitPublicRsvpInviteByToken({
      token: params.token,
      rsvpStatus: normStatus,
      confirmedAttendees: finalConfirmed,
      callbacks: { onWrite: recordSparkWrite },
    });

    return {
      success: true,
      payload: {
        ...targetPayload,
        currentRsvpStatus: normStatus,
        currentConfirmedAttendees: finalConfirmed,
        respondedAtIso: nowIso,
      },
    };
  };

  // ---------------------------------------------------------------------------
  // Super Admin V2.0 Membership, Add-On & Promotion Management
  // ---------------------------------------------------------------------------

  const updateMembershipPlan = (
    planId: MembershipPlanId,
    updates: Partial<MembershipPlanSpec>,
    reason: string,
    adminEmail: string
  ) => {
    const nowIso = new Date().toISOString();
    let updatedSnapshot: MembershipPlanSpec | null = null;

    setMembershipPlans((prev) =>
      prev.map((p) => {
        if (p.id !== planId) return p;
        const nextVersion = p.version + 1;
        const merged: MembershipPlanSpec = {
          ...p,
          ...updates,
          version: nextVersion,
          updatedAtIso: nowIso,
        };
        updatedSnapshot = merged;
        return merged;
      })
    );

    if (updatedSnapshot) {
      const snap: MembershipPlanSpec = updatedSnapshot;
      const versionRecord: MembershipPlanVersionSnapshot = {
        id: `${planId}_v${snap.version}_${Date.now()}`,
        planId,
        version: snap.version,
        snapshot: snap,
        changedByEmail: adminEmail,
        changeReason:
          sanitizeUserText(reason, 300) ||
          'Updated membership plan parameters via Super Admin Membership Manager.',
        createdAtIso: nowIso,
      };
      setMembershipPlanVersions((prev) => [versionRecord, ...prev]);

      void defaultCelebrationRepository.syncPlanUpdate(snap, versionRecord, adminEmail, {
        onWrite: recordSparkWrite,
      });

      recordAuditLog(
        adminEmail,
        'platform_owner',
        'MEMBERSHIP_PLAN_UPDATED',
        planId,
        `Updated ${snap.name} membership to v${snap.version} (Fee: ₹${Math.round(
          snap.joiningFeePaise / 100
        )}, Guests: ${snap.guestLimit}, Events: ${snap.eventLimit}, Validity: ${
          snap.validityDays
        }d). Existing purchased user memberships remain locked to their purchase-time version. Reason: ${
          versionRecord.changeReason
        }`
      );
    }
  };

  const createMembershipPlan = (newPlan: MembershipPlanSpec, adminEmail: string) => {
    setMembershipPlans((prev) => [...prev, newPlan]);
    recordAuditLog(
      adminEmail,
      'platform_owner',
      'MEMBERSHIP_PLAN_CREATED',
      newPlan.id,
      `Created membership plan "${newPlan.name}" at ₹${Math.round(
        newPlan.joiningFeePaise / 100
      )}.`
    );
  };

  const updateAddOnPackage = (
    addOnId: string,
    updates: Partial<AddOnPackageSpec>,
    adminEmail: string
  ) => {
    setAddOnPackages((prev) =>
      prev.map((a) =>
        a.id === addOnId ? { ...a, ...updates, updatedAtIso: new Date().toISOString() } : a
      )
    );
    const target = addOnPackages.find((a) => a.id === addOnId);
    if (target) {
      const merged = { ...target, ...updates };
      void defaultCelebrationRepository.syncAddOnUpdate(merged, {
        onWrite: recordSparkWrite,
      });
    }
    recordAuditLog(
      adminEmail,
      'platform_owner',
      'ADDON_PACKAGE_UPDATED',
      addOnId,
      `Updated add-on package ${addOnId} (${Object.keys(updates).join(', ')}).`
    );
  };

  const createAddOnPackage = (newAddOn: AddOnPackageSpec, adminEmail: string) => {
    setAddOnPackages((prev) => [...prev, newAddOn]);
    recordAuditLog(
      adminEmail,
      'platform_owner',
      'ADDON_PACKAGE_CREATED',
      newAddOn.id,
      `Created add-on package "${newAddOn.name}" (${newAddOn.category}) at ₹${Math.round(
        newAddOn.feePaise / 100
      )}.`
    );
  };

  const createOrUpdatePromotion = (promo: PromotionalDiscountSpec, adminEmail: string) => {
    setPromotions((prev) => {
      const exists = prev.some((p) => p.id === promo.id || p.code === promo.code);
      if (exists) {
        return prev.map((p) => (p.id === promo.id || p.code === promo.code ? promo : p));
      }
      return [promo, ...prev];
    });
    void defaultCelebrationRepository.syncPromotionUpdate(promo, {
      onWrite: recordSparkWrite,
    });
    recordAuditLog(
      adminEmail,
      'platform_owner',
      'PROMOTION_CONFIGURED',
      promo.code,
      `Configured promotional discount code "${promo.code}" (${promo.title}).`
    );
  };

  const togglePromotionStatus = (promoId: string, isEnabled: boolean, adminEmail: string) => {
    setPromotions((prev) =>
      prev.map((p) => (p.id === promoId ? { ...p, isEnabled } : p))
    );
    recordAuditLog(
      adminEmail,
      'platform_owner',
      isEnabled ? 'PROMOTION_ENABLED' : 'PROMOTION_DISABLED',
      promoId,
      `${isEnabled ? 'Enabled' : 'Disabled'} promotion ${promoId}.`
    );
  };

  const updateUpgradePolicy = (
    updates: Partial<MembershipUpgradePolicyConfig>,
    adminEmail: string
  ) => {
    setUpgradePolicy((prev) => ({
      ...prev,
      ...updates,
      updatedByEmail: adminEmail,
      updatedAtIso: new Date().toISOString(),
    }));
    recordAuditLog(
      adminEmail,
      'platform_owner',
      'UPGRADE_POLICY_UPDATED',
      'global_upgrade_policy',
      `Updated membership upgrade credit & recommendation policy (${Object.keys(updates).join(
        ', '
      )}).`
    );
  };

  const grantComplimentaryMembership = (params: {
    weddingId: string;
    planId: MembershipPlanId;
    reason: string;
    adminEmail: string;
  }): { success: boolean; membership?: UserMembershipSnapshot } => {
    const targetWedding = weddings.find((w) => w.id === params.weddingId);
    const plan = membershipPlans.find((p) => p.id === params.planId);
    if (!targetWedding || !plan) return { success: false };

    const current = getUserMembershipForWedding(params.weddingId);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + plan.validityDays * 86400 * 1000);
    const cleanReason =
      sanitizeUserText(params.reason, 300) ||
      'Complimentary membership granted by Super Admin.';

    const compMembership: UserMembershipSnapshot = {
      id: `um_${params.weddingId}`,
      weddingId: params.weddingId,
      ownerUserId: targetWedding.ownerUserId || `user_${params.weddingId}`,
      ownerEmail: targetWedding.ownerEmail || 'host@shagunshri.in',
      coupleNames: targetWedding.coupleNames,
      planId: plan.id,
      planName: plan.name,
      planVersion: plan.version,
      tierOrder: plan.tierOrder,
      baseJoiningFeePaise: plan.joiningFeePaise,
      baseGuestLimit: plan.guestLimit,
      baseEventLimit: plan.eventLimit,
      baseValidityDays: plan.validityDays,
      addOnGuestsAllowance: current.addOnGuestsAllowance,
      addOnEventsAllowance: current.addOnEventsAllowance,
      addOnValidityDays: current.addOnValidityDays,
      totalGuestAllowance: plan.guestLimit + current.addOnGuestsAllowance,
      totalEventAllowance: plan.eventLimit + current.addOnEventsAllowance,
      totalValidityDays: plan.validityDays + current.addOnValidityDays,
      guestsUsedCount: targetWedding.managedGuests?.length ?? current.guestsUsedCount,
      lifetimeCelebrationsCreatedCount: Math.max(1, current.lifetimeCelebrationsCreatedCount),
      activeCelebrationsCount: Math.max(1, targetWedding.events?.length ?? 1),
      wishlistItemsLimit: plan.wishlistItemsLimit,
      wishlistFairUseCap: plan.wishlistFairUseCap,
      removeBrandingEntitled: plan.removeBrandingIncluded || current.removeBrandingEntitled,
      memoriesBookEntitled: plan.tierOrder >= 5 || current.memoriesBookEntitled,
      customDomainEntitled: plan.tierOrder >= 5 || current.customDomainEntitled,
      purchasedAddOns: current.purchasedAddOns,
      totalPaidPaise: current.totalPaidPaise,
      isComplimentary: true,
      complimentaryReason: cleanReason,
      complimentaryGrantedBy: params.adminEmail,
      isTestMode: true,
      status: 'active',
      purchasedAtIso: now.toISOString(),
      expiresAtIso: expiresAt.toISOString(),
      updatedAtIso: now.toISOString(),
    };

    const compOrder: MembershipOrderRecord = {
      id: `ord_comp_${Date.now()}`,
      orderRef: `SHG-COMP-2026-${Math.floor(10000 + Math.random() * 89999)}`,
      weddingId: params.weddingId,
      ownerUserId: compMembership.ownerUserId,
      ownerEmail: compMembership.ownerEmail,
      coupleNames: targetWedding.coupleNames,
      orderType: 'complimentary_grant',
      planId: plan.id,
      planName: plan.name,
      planVersion: plan.version,
      previousPlanId: current.planId,
      baseMembershipFeePaise: plan.joiningFeePaise,
      guestAddOnsTotalPaise: 0,
      eventAddOnsTotalPaise: 0,
      validityAddOnsTotalPaise: 0,
      premiumAddOnsTotalPaise: 0,
      subtotalBeforeDiscountsPaise: plan.joiningFeePaise,
      promoCode: 'COMPLIMENTARY_ADMIN_GRANT',
      promoDiscountPaise: plan.joiningFeePaise,
      upgradeCreditPaise: 0,
      applicableTaxesPaise: 0,
      refundAmountPaise: 0,
      totalPayablePaise: 0,
      addOnItemsSummary: [`Complimentary ${plan.name} Grant (${cleanReason})`],
      isTestMode: true,
      isComplimentary: true,
      grantedByAdminEmail: params.adminEmail,
      status: 'complimentary_active',
      createdAtIso: now.toISOString(),
      displayDate: now.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
    };

    setUserMemberships((prev) => ({
      ...prev,
      [params.weddingId]: compMembership,
    }));
    setMembershipOrders((prev) => [compOrder, ...prev]);

    recordAuditLog(
      params.adminEmail,
      'platform_owner',
      'COMPLIMENTARY_MEMBERSHIP_GRANTED',
      params.weddingId,
      `Granted complimentary ${plan.name} membership to ${targetWedding.coupleNames} (${params.weddingId}). Reason: ${cleanReason}`
    );

    return { success: true, membership: compMembership };
  };

  // ============================================================================
  // PHASE 6: PROVIDER-INDEPENDENT DIGITAL GIFTING & PAYMENT LIFECYCLE HANDLERS
  // ============================================================================

  const updatePaymentGovernanceConfig = (
    patch: Partial<PaymentModeGovernanceConfig>,
    adminEmail = 'adityaa.451485@gmail.com'
  ) => {
    const nowIso = new Date().toISOString();
    setPaymentGovernanceConfig((prev) => {
      const next: PaymentModeGovernanceConfig = {
        ...prev,
        ...patch,
        // Never allow any frontend caller to bypass production payment lockout
        liveProductionPaymentsEnabled: false,
        productionActivationLockoutActive: true,
        updatedAtIso: nowIso,
        updatedByAdminEmail: adminEmail,
      };
      return next;
    });
    recordAuditLog(
      adminEmail,
      'platform_owner',
      'PHASE6_PAYMENT_GOVERNANCE_UPDATED',
      'global_payment_governance',
      `Updated Phase 6 Payment Governance config (${JSON.stringify(Object.keys(patch))}). Production payments remain locked out.`
    );
  };

  const toggleCelebrationGiftingSuspension = (
    weddingId: string,
    suspended: boolean,
    reason: string,
    adminEmail = 'adityaa.451485@gmail.com'
  ) => {
    const nowIso = new Date().toISOString();
    const cleanReason =
      sanitizeUserText(reason, 220) ||
      (suspended
        ? 'Celebration digital gifting paused by Super Admin governance.'
        : 'Celebration digital gifting restored.');
    setPaymentGovernanceConfig((prev) => ({
      ...prev,
      celebrationGiftingSuspensionById: {
        ...(prev.celebrationGiftingSuspensionById || {}),
        [weddingId]: {
          celebrationId: weddingId,
          suspended,
          reason: cleanReason,
          updatedAtIso: nowIso,
          updatedByEmail: adminEmail,
        },
      },
      updatedAtIso: nowIso,
      updatedByAdminEmail: adminEmail,
    }));
    recordAuditLog(
      adminEmail,
      'platform_owner',
      suspended ? 'CELEBRATION_GIFTING_SUSPENDED' : 'CELEBRATION_GIFTING_RESTORED',
      weddingId,
      `${suspended ? 'Suspended' : 'Restored'} digital gifting for celebration ${weddingId}: ${cleanReason}`
    );
  };

  const createSimulatedPaymentRequest = (params: {
    weddingId: string;
    giftingModeOverride?: GiftingExecutionMode;
    giftCategory: CommonBahiKhataGiftCategory;
    goalId?: string | null;
    amountInr: number;
    contributorDisplayName: string;
    contributorRelation: string;
    isAnonymous: boolean;
    blessingMessage: string;
  }): {
    success: boolean;
    error?: string;
    request?: ProviderIndependentPaymentRequest;
  } => {
    const targetWedding = weddings.find((w) => w.id === params.weddingId) || activeWedding;
    const weddingIdKey = targetWedding.id || 'wedding_aarav_ananya';
    const isSyntheticDemoRecord = INITIAL_SEEDED_WEDDINGS.some(
      (w) => (w.id || 'wedding_aarav_ananya') === weddingIdKey
    );
    if (!isSyntheticDemoRecord) {
      return {
        success: false,
        error:
          'Preview Version — Payments Disabled: Payment testing is restricted exclusively to synthetic demonstration records.',
      };
    }
    const secState = secureQrStateByWedding[weddingIdKey];
    const fetchStatus = secureQrFetchStatusByWedding[weddingIdKey] || 'idle';

    if (!secState) {
      return {
        success: false,
        error:
          'Live Secure QR Lock state could not be verified for this celebration. Gifting is fail-closed.',
      };
    }

    const targetGoal =
      params.goalId && params.goalId !== 'direct-upi-shagun'
        ? targetWedding.wishlist.find((g) => g.id === params.goalId) || null
        : null;

    const cleanName =
      sanitizeUserText(params.contributorDisplayName, 80) || 'Celebration Well-Wisher';
    const cleanRelation = sanitizeUserText(params.contributorRelation, 60) || 'Family & Friends';
    const cleanMessage =
      sanitizeUserText(params.blessingMessage, 500) ||
      'Sent with warm blessings and best wishes!';

    const creation = defaultMockSandboxPaymentAdapter.createPaymentRequest({
      wedding: targetWedding,
      secureQrState: secState,
      secureQrFetchStatus: fetchStatus,
      governanceConfig: paymentGovernanceConfig,
      giftingModeOverride: params.giftingModeOverride,
      giftCategory: params.giftCategory,
      goal: targetGoal,
      amountInr: params.amountInr,
      contributorDisplayName: cleanName,
      contributorRelation: cleanRelation,
      isAnonymous: params.isAnonymous,
      blessingMessage: cleanMessage,
    });

    if (!creation.success || !creation.request) {
      return creation;
    }

    setIsolatedPaymentRequests((prev) => [creation.request!, ...prev]);
    return creation;
  };

  /**
   * Section 7 Critical Rule:
   * A guest clicking "I Have Paid" must NEVER automatically create a verified payment!
   * It transitions the request to `'pending_verification'` and adds a pending (unconfirmed)
   * record to the celebration's Digital Bahi-Khata.
   */
  const markGuestIHavePaid = (
    paymentRequestId: string,
    guestProvidedUtr?: string
  ): {
    success: boolean;
    error?: string;
    request?: ProviderIndependentPaymentRequest;
    contribution?: ContributionRecord;
  } => {
    const existingReq = isolatedPaymentRequests.find(
      (r) => r.paymentRequestId === paymentRequestId
    );
    if (!existingReq) {
      return {
        success: false,
        error: 'Payment request not found in isolated sandbox session.',
      };
    }

    const cleanUtr = sanitizeUserText(guestProvidedUtr || '', 40).trim();
    const res = defaultMockSandboxPaymentAdapter.markGuestReportedPayment({
      request: existingReq,
      guestProvidedUtr: cleanUtr || undefined,
    });

    if (!res.success) {
      setIsolatedPaymentRequests((prev) =>
        prev.map((r) => (r.paymentRequestId === paymentRequestId ? res.updatedRequest : r))
      );
      return {
        success: false,
        error: res.error,
        request: res.updatedRequest,
      };
    }

    const targetWedding =
      weddings.find((w) => w.id === existingReq.celebrationId) || activeWedding;
    const normalizedUtr = (res.updatedRequest.upiTransactionRef || '').trim().toUpperCase();

    // Check if UTR is already used on any non-rejected contribution in this celebration
    const duplicateEntry = (targetWedding.contributions || []).find(
      (c) =>
        c.bahiKhataStatus !== 'rejected' &&
        c.upiTransactionRef &&
        c.upiTransactionRef.trim().toUpperCase() === normalizedUtr
    );
    const isDuplicateUtr = Boolean(duplicateEntry);
    const suspiciousReason = duplicateEntry
      ? `Duplicate UTR (${normalizedUtr}) already reported on ${duplicateEntry.transactionRef} (${duplicateEntry.goalTitle}). Same transaction cannot fund multiple items.`
      : undefined;

    const bahiKhataRecord = buildBahiKhataRecordFromPaymentRequest({
      request: res.updatedRequest,
      isDuplicateUtr,
      suspiciousReason,
    });

    const linkedRequest: ProviderIndependentPaymentRequest = {
      ...res.updatedRequest,
      linkedBahiKhataContributionId: bahiKhataRecord.id,
    };

    setIsolatedPaymentRequests((prev) =>
      prev.map((r) => (r.paymentRequestId === paymentRequestId ? linkedRequest : r))
    );

    const isDirectShagun = linkedRequest.giftCategory === 'direct_shagun';

    setWeddings((prev) =>
      prev.map((w) => {
        if (w.id !== targetWedding.id) return w;
        // Avoid adding duplicate Bahi-Khata rows if this paymentRequestId was already reported
        const alreadyRecorded = (w.contributions || []).some(
          (c) => c.paymentRequestId === paymentRequestId
        );
        if (alreadyRecorded) return w;

        return {
          ...w,
          wishlist: isDirectShagun
            ? w.wishlist
            : w.wishlist.map((g) =>
                g.id === linkedRequest.goalId
                  ? {
                      ...g,
                      // Only increments pendingReportedAmount — NEVER confirmed raisedAmount!
                      pendingReportedAmount:
                        (g.pendingReportedAmount || 0) + linkedRequest.amountInr,
                      pendingContributorsCount: (g.pendingContributorsCount || 0) + 1,
                    }
                  : g
              ),
          contributions: [bahiKhataRecord, ...(w.contributions || [])],
        };
      })
    );

    recordSparkWrite(1);
    return {
      success: true,
      request: linkedRequest,
      contribution: bahiKhataRecord,
    };
  };

  /**
   * Section 3, 7, 8, 9:
   * Processes a simulated provider webhook notification in Third-Party Verified Mode
   * (or runs negative security test scenarios).
   * When valid (`scenario === 'valid_verified'`), it automatically records a verified
   * simulated contribution and atomically updates Digital Bahi-Khata and Wishlist progress
   * while preventing duplicate event/UTR double-counting.
   */
  const triggerSimulatedProviderNotification = (params: {
    paymentRequestId: string;
    scenario:
      | 'valid_verified'
      | 'duplicate_event'
      | 'wrong_amount'
      | 'wrong_recipient'
      | 'wrong_currency'
      | 'cross_celebration'
      | 'delayed_expired'
      | 'conflicting_status'
      | 'failed'
      | 'expired';
  }): ProviderWebhookProcessResult => {
    const targetRequest = isolatedPaymentRequests.find(
      (r) => r.paymentRequestId === params.paymentRequestId
    );
    if (!targetRequest) {
      return {
        accepted: false,
        isIdempotentDuplicate: false,
        rejectionCode: 'UNKNOWN_PAYMENT_REFERENCE',
        resultingState: 'reconciliation_required',
        shouldCreditBahiKhataAndWishlist: false,
        summaryMessage: `Unknown paymentRequestId "${params.paymentRequestId}".`,
      };
    }

    const targetWedding =
      weddings.find((w) => w.id === targetRequest.celebrationId) || activeWedding;

    // Collect already-confirmed UTRs in this celebration
    const confirmedUtrs = new Set<string>();
    for (const c of targetWedding.contributions || []) {
      if (
        (c.bahiKhataStatus === 'confirmed' || c.paymentStatus === 'succeeded') &&
        c.upiTransactionRef
      ) {
        confirmedUtrs.add(c.upiTransactionRef.trim().toUpperCase());
      }
    }

    const nowMs = Date.now();
    const baseEventId = `EVT-SIM-${targetRequest.paymentRequestId}`;
    const eventId =
      params.scenario === 'duplicate_event'
        ? baseEventId // Reuse exact same eventId to trigger duplicate event detection
        : `${baseEventId}-${params.scenario}-${nowMs}`;

    const processedSet = new Set<string>(processedWebhookEventIds);
    if (params.scenario === 'duplicate_event') {
      processedSet.add(baseEventId);
    }

    const syntheticUtr =
      targetRequest.upiTransactionRef ||
      `UTR3PV${targetRequest.paymentRequestId.replace(/[^A-Z0-9]/gi, '').slice(-8)}`;

    const syntheticEvent: SimulatedProviderWebhookEvent = {
      eventId,
      providerAdapterId: targetRequest.providerAdapterId,
      eventType:
        params.scenario === 'failed'
          ? 'payment.failed'
          : params.scenario === 'expired'
          ? 'payment.expired'
          : params.scenario === 'delayed_expired'
          ? 'payment.delayed_notification'
          : params.scenario === 'conflicting_status'
          ? 'payment.conflicting_status'
          : 'payment.verified',
      paymentRequestId: targetRequest.paymentRequestId,
      providerTransactionReference:
        targetRequest.providerTransactionReference || `PTX-${targetRequest.providerOrderReference}`,
      upiUtrReference: syntheticUtr,
      celebrationId:
        params.scenario === 'cross_celebration'
          ? 'wedding_other_cross_tenant'
          : targetRequest.celebrationId,
      recipientConfigHash:
        params.scenario === 'wrong_recipient'
          ? 'cfg_tampered_invalid_recipient_hash'
          : targetRequest.recipientConfigRef.lockedConfigHash,
      amountPaise:
        params.scenario === 'wrong_amount'
          ? Math.max(100, targetRequest.amountPaise - 50000)
          : targetRequest.amountPaise,
      currency: params.scenario === 'wrong_currency' ? 'USD' : 'INR',
      occurredAtIso:
        params.scenario === 'delayed_expired'
          ? new Date(new Date(targetRequest.expiresAtIso).getTime() + 30 * 60 * 1000).toISOString()
          : new Date(nowMs).toISOString(),
      deliveryAttemptNumber: params.scenario === 'duplicate_event' ? 2 : 1,
      simulatedSignatureHeader: 'sha256=simulated_provider_hmac_valid',
      isSyntheticTestFixture: true,
    };

    const result = defaultMockSandboxPaymentAdapter.processProviderWebhookNotification({
      event: syntheticEvent,
      existingRequests: isolatedPaymentRequests,
      processedEventIds: processedSet,
      confirmedUtrsInCelebration: confirmedUtrs,
      nowMs,
    });

    if (result.accepted && result.resultingState === 'verified') {
      setProcessedWebhookEventIds((prev) => Array.from(new Set([...prev, eventId, baseEventId])));
    }

    if (result.updatedRequest) {
      const updatedReq = result.updatedRequest;

      // If this webhook verified the payment and should credit Bahi-Khata & Wishlist:
      if (result.shouldCreditBahiKhataAndWishlist && updatedReq.lifecycleState === 'verified') {
        const bahiRecord = buildBahiKhataRecordFromPaymentRequest({
          request: updatedReq,
          isDuplicateUtr: false,
        });
        const linkedReq: ProviderIndependentPaymentRequest = {
          ...updatedReq,
          linkedBahiKhataContributionId: bahiRecord.id,
        };

        setIsolatedPaymentRequests((prev) =>
          prev.map((r) => (r.paymentRequestId === linkedReq.paymentRequestId ? linkedReq : r))
        );

        const isDirectShagun = linkedReq.giftCategory === 'direct_shagun';

        setWeddings((prev) =>
          prev.map((w) => {
            if (w.id !== targetWedding.id) return w;

            // Check if a pending contribution already existed for this paymentRequestId
            const existingContrib = (w.contributions || []).find(
              (c) => c.paymentRequestId === linkedReq.paymentRequestId
            );

            // Idempotency guard: if already confirmed in Bahi-Khata, never double-increment wishlist!
            if (existingContrib && existingContrib.bahiKhataStatus === 'confirmed') {
              return w;
            }

            const nextContributions = existingContrib
              ? (w.contributions || []).map((c) =>
                  c.paymentRequestId === linkedReq.paymentRequestId ? bahiRecord : c
                )
              : [bahiRecord, ...(w.contributions || [])];

            const nextWishlist = isDirectShagun
              ? w.wishlist
              : w.wishlist.map((g) => {
                  if (g.id !== linkedReq.goalId) return g;
                  const nextConfirmed = g.raisedAmount + linkedReq.amountInr;
                  const nextPending = existingContrib
                    ? Math.max(0, (g.pendingReportedAmount || 0) - linkedReq.amountInr)
                    : g.pendingReportedAmount || 0;
                  const nextPendingCount = existingContrib
                    ? Math.max(0, (g.pendingContributorsCount || 1) - 1)
                    : g.pendingContributorsCount || 0;
                  return {
                    ...g,
                    raisedAmount: nextConfirmed,
                    pendingReportedAmount: nextPending,
                    contributorsCount: g.contributorsCount + 1,
                    pendingContributorsCount: nextPendingCount,
                    isFulfilled: Boolean(g.isFulfilled) || nextConfirmed >= g.targetAmount,
                  };
                });

            const publicBlessing: GuestBlessing = {
              id: `blessing_3pv_${nowMs}`,
              guestName: linkedReq.isAnonymous
                ? 'Anonymous Well-Wisher'
                : linkedReq.contributorDisplayName,
              relation: linkedReq.isAnonymous
                ? 'Verified Digital Shagun'
                : linkedReq.contributorRelation,
              goalTitle: linkedReq.goalTitle,
              giftAmount: linkedReq.amountInr,
              serviceFeeAmount: 0,
              totalPaidByGuest: linkedReq.amountInr,
              message: linkedReq.blessingMessage,
              timestamp: 'Just now (Simulated Verified QR · 0% Commission)',
              isAnonymous: linkedReq.isAnonymous,
              transactionRef: linkedReq.providerOrderReference,
            };

            return {
              ...w,
              wishlist: nextWishlist,
              contributions: nextContributions,
              recentBlessings: [publicBlessing, ...(w.recentBlessings || [])],
            };
          })
        );

        recordSparkWrite(1);
      } else {
        setIsolatedPaymentRequests((prev) =>
          prev.map((r) => (r.paymentRequestId === updatedReq.paymentRequestId ? updatedReq : r))
        );
      }
    }

    return result;
  };

  /**
   * Section 9: Record offline Cash Gift or Physical Gift in the Common Smart Bahi-Khata ledger
   */
  const recordOfflineCashOrPhysicalGift = (params: {
    weddingId: string;
    giftCategory: 'cash_gift' | 'physical_gift';
    contributorDisplayName: string;
    contributorRelation: string;
    amountInr: number;
    physicalGiftDescription?: string;
    blessingMessage?: string;
  }): {
    success: boolean;
    error?: string;
    record?: ContributionRecord;
  } => {
    const targetWedding = weddings.find((w) => w.id === params.weddingId);
    if (!targetWedding) {
      return { success: false, error: 'Celebration not found.' };
    }
    const cleanName = sanitizeUserText(params.contributorDisplayName, 80);
    if (!cleanName) {
      return { success: false, error: 'Please enter the contributor name.' };
    }

    const record = buildOfflineCashOrPhysicalBahiKhataRecord({
      celebrationId: targetWedding.id || 'wedding_aarav_ananya',
      giftCategory: params.giftCategory,
      contributorDisplayName: cleanName,
      contributorRelation:
        sanitizeUserText(params.contributorRelation, 60) || 'Family & Friends',
      amountInr: params.amountInr,
      physicalGiftDescription: sanitizeUserText(params.physicalGiftDescription || '', 120),
      blessingMessage: sanitizeUserText(params.blessingMessage || '', 300),
    });

    setWeddings((prev) =>
      prev.map((w) =>
        w.id === targetWedding.id
          ? {
              ...w,
              contributions: [record, ...(w.contributions || [])],
            }
          : w
      )
    );

    recordAuditLog(
      targetWedding.ownerEmail || 'host@shagunshri.in',
      'couple_host',
      'BAHI_KHATA_OFFLINE_GIFT_RECORDED',
      record.id,
      `Recorded ${params.giftCategory === 'cash_gift' ? 'Cash Shagun' : 'Physical Gift'} (${record.transactionRef}, ₹${record.giftAmountInr}) from ${record.contributorName} in Smart Bahi-Khata.`
    );

    recordSparkWrite(1);
    return { success: true, record };
  };

  /**
   * Phase 7 Section 16: Super Admin Smart Bahi-Khata Governance Controls
   */
  const updateBahiKhataGovernanceConfig = (
    patch: Partial<SuperAdminBahiKhataGovernanceConfig>,
    adminEmail = 'adityaa.451485@gmail.com'
  ) => {
    const nowIso = new Date().toISOString();
    setBahiKhataGovernanceConfig((prev) => ({
      ...prev,
      ...patch,
      csvExportPermissionsByPlan: {
        ...prev.csvExportPermissionsByPlan,
        ...(patch.csvExportPermissionsByPlan || {}),
      },
      updatedAtIso: nowIso,
      updatedByEmail: adminEmail,
    }));
    recordAuditLog(
      adminEmail,
      'platform_owner',
      'BAHI_KHATA_GOVERNANCE_UPDATED',
      'smart_bahi_khata_governance',
      `Updated Smart Bahi-Khata & Reconciliation governance configuration.`
    );
  };

  /**
   * Phase 7 Section 5, 7, 11: Record manual cash gift, physical gift, or other manual gift
   */
  const recordManualSmartBahiKhataGift = (
    input: Omit<CreateManualBahiKhataGiftInput, 'explicitManualWishlistGoal'> & {
      explicitManualWishlistGoalId?: string;
    }
  ): {
    success: boolean;
    error?: string;
    record?: ContributionRecord;
  } => {
    const targetWedding = weddings.find((w) => w.id === input.celebrationId);
    if (!targetWedding) {
      return { success: false, error: 'Celebration not found.' };
    }

    if (
      input.giftCategory === 'cash_gift' &&
      !bahiKhataGovernanceConfig.manualCashGiftRecordingEnabled
    ) {
      return {
        success: false,
        error: 'Manual cash gift recording is currently paused by Super Admin.',
      };
    }
    if (
      input.giftCategory === 'physical_gift' &&
      !bahiKhataGovernanceConfig.manualPhysicalGiftRecordingEnabled
    ) {
      return {
        success: false,
        error: 'Manual physical gift recording is currently paused by Super Admin.',
      };
    }
    if (
      input.giftCategory === 'other_manual_gift' &&
      !bahiKhataGovernanceConfig.otherManualGiftRecordingEnabled
    ) {
      return {
        success: false,
        error: 'Manual celebration gift recording is currently paused by Super Admin.',
      };
    }

    const explicitGoal =
      input.explicitManualWishlistGoalId &&
      input.giftCategory !== 'physical_gift'
        ? targetWedding.wishlist.find((g) => g.id === input.explicitManualWishlistGoalId) ||
          null
        : null;

    const creation = buildManualBahiKhataGiftRecord({
      ...input,
      contributorName: sanitizeUserText(input.contributorName, 80),
      contributorRelation: sanitizeUserText(input.contributorRelation || '', 60),
      giftDescription: sanitizeUserText(input.giftDescription, 160),
      privateNotes: sanitizeUserText(input.privateNotes || '', 300),
      explicitManualWishlistGoal: explicitGoal,
    });

    if (!creation.success || !creation.record) {
      return creation;
    }

    const newRecord = creation.record;

    setWeddings((prev) =>
      prev.map((w) => {
        if (w.id !== targetWedding.id) return w;

        const nextWishlist =
          explicitGoal && newRecord.giftAmountInr > 0
            ? w.wishlist.map((g) => {
                if (g.id !== explicitGoal.id) return g;
                const nextRaised = g.raisedAmount + newRecord.giftAmountInr;
                const excess = Math.max(0, nextRaised - g.targetAmount);
                return {
                  ...g,
                  raisedAmount: nextRaised,
                  contributorsCount: g.contributorsCount + 1,
                  isFulfilled: Boolean(g.isFulfilled) || nextRaised >= g.targetAmount,
                  overfundedAmountInr: excess > 0 ? excess : g.overfundedAmountInr,
                  overfundingNote:
                    excess > 0
                      ? `Goal exceeded target of ₹${g.targetAmount.toLocaleString(
                          'en-IN'
                        )} by ₹${excess.toLocaleString(
                          'en-IN'
                        )} via explicit manual host allocation.`
                      : g.overfundingNote,
                };
              })
            : w.wishlist;

        return {
          ...w,
          wishlist: nextWishlist,
          contributions: [newRecord, ...(w.contributions || [])],
        };
      })
    );

    recordAuditLog(
      targetWedding.ownerEmail || 'host@shagunshri.in',
      'couple_host',
      'SMART_BAHI_KHATA_MANUAL_GIFT_RECORDED',
      newRecord.id,
      `Recorded manual ${newRecord.giftCategory} (${newRecord.transactionRef}) from ${
        newRecord.contributorName
      } in Smart Bahi-Khata.`
    );

    recordSparkWrite(1);
    return { success: true, record: newRecord };
  };

  /**
   * Phase 7 Section 12: Update Thank-You Status on a Bahi-Khata Contribution
   */
  const updateContributionThankYouStatus = (params: {
    weddingId: string;
    contributionId: string;
    thankYouStatus: BahiKhataThankYouStatus;
    language?: 'en' | 'hi';
  }): { success: boolean; error?: string } => {
    const targetWedding = weddings.find((w) => w.id === params.weddingId);
    if (!targetWedding) {
      return { success: false, error: 'Celebration not found.' };
    }
    const nowIso = new Date().toISOString();
    setWeddings((prev) =>
      prev.map((w) =>
        w.id === params.weddingId
          ? {
              ...w,
              contributions: (w.contributions || []).map((c) =>
                c.id === params.contributionId
                  ? {
                      ...c,
                      thankYouStatus: params.thankYouStatus,
                      thankYouLanguage: params.language || c.thankYouLanguage || 'en',
                      thankYouAcknowledgedAtIso:
                        params.thankYouStatus === 'sent_acknowledged'
                          ? nowIso
                          : c.thankYouAcknowledgedAtIso,
                    }
                  : c
              ),
            }
          : w
      )
    );
    recordSparkWrite(1);
    return { success: true };
  };

  /**
   * Phase 7 Section 15: Controlled Correction Workflow with Immutable Audit History
   */
  const applySmartBahiKhataCorrection = (params: {
    weddingId: string;
    contributionId: string;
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
  }): {
    success: boolean;
    error?: string;
    updatedRecord?: ContributionRecord;
    auditEntry?: BahiKhataCorrectionAuditEntry;
  } => {
    const targetWedding = weddings.find((w) => w.id === params.weddingId);
    if (!targetWedding) {
      return { success: false, error: 'Celebration not found.' };
    }
    const targetRecord = (targetWedding.contributions || []).find(
      (c) => c.id === params.contributionId
    );
    if (!targetRecord) {
      return { success: false, error: 'Contribution record not found.' };
    }

    const correction = applyControlledBahiKhataCorrection({
      record: targetRecord,
      actorRole: params.actorRole,
      authorisedActorReference: params.authorisedActorReference,
      correctionReason: sanitizeUserText(params.correctionReason, 240),
      updates: {
        ...params.updates,
        contributorName:
          params.updates.contributorName !== undefined
            ? sanitizeUserText(params.updates.contributorName, 80)
            : undefined,
        relation:
          params.updates.relation !== undefined
            ? sanitizeUserText(params.updates.relation, 60)
            : undefined,
        giftDescription:
          params.updates.giftDescription !== undefined
            ? sanitizeUserText(params.updates.giftDescription, 160)
            : undefined,
        privateNotes:
          params.updates.privateNotes !== undefined
            ? sanitizeUserText(params.updates.privateNotes, 300)
            : undefined,
        hostReconciliationReviewNote:
          params.updates.hostReconciliationReviewNote !== undefined
            ? sanitizeUserText(params.updates.hostReconciliationReviewNote, 240)
            : undefined,
      },
    });

    if (!correction.success || !correction.updatedRecord || !correction.auditEntry) {
      return correction;
    }

    const updatedRec = correction.updatedRecord;
    const auditEntry = correction.auditEntry;

    setWeddings((prev) =>
      prev.map((w) =>
        w.id === params.weddingId
          ? {
              ...w,
              contributions: (w.contributions || []).map((c) =>
                c.id === params.contributionId ? updatedRec : c
              ),
            }
          : w
      )
    );

    recordAuditLog(
      params.authorisedActorReference,
      params.actorRole,
      'SMART_BAHI_KHATA_RECORD_CORRECTED',
      params.contributionId,
      `Correction ${auditEntry.correctionId} on ${targetRecord.transactionRef}: ${auditEntry.correctionReason} (${auditEntry.previousStatus} -> ${auditEntry.updatedStatus})`
    );

    recordSparkWrite(1);
    return correction;
  };

  /**
   * Phase 7 Section 9: Toggle Host Celebration Mode
   * Never automatically approves pending contributions when Celebration Mode ends!
   */
  const toggleHostCelebrationMode = (
    weddingId: string,
    enable: boolean
  ): {
    success: boolean;
    bannerMessage: string;
    postCelebrationQueueCount: number;
  } => {
    const targetWedding = weddings.find((w) => w.id === weddingId) || activeWedding;
    const evaluation = buildUpdatedCelebrationModeState({
      currentConfig: targetWedding.celebrationModeConfig,
      enable,
      contributions: targetWedding.contributions || [],
    });

    setWeddings((prev) =>
      prev.map((w) =>
        w.id === targetWedding.id
          ? {
              ...w,
              celebrationModeConfig: evaluation.updatedConfig,
            }
          : w
      )
    );

    recordAuditLog(
      targetWedding.ownerEmail || 'host@shagunshri.in',
      'couple_host',
      enable ? 'CELEBRATION_MODE_ACTIVATED' : 'CELEBRATION_MODE_DEACTIVATED',
      targetWedding.id || weddingId,
      evaluation.bannerMessage
    );

    recordSparkWrite(1);
    return {
      success: true,
      bannerMessage: evaluation.bannerMessage,
      postCelebrationQueueCount: evaluation.postCelebrationQueueIds.length,
    };
  };

  // ===========================================================================
  // Phase 8.5: We Design For You (Human-Delivered) & Revenue Separation
  // ===========================================================================

  const updateDesignAssistancePackage = (
    packageId: DesignAssistancePackageId,
    updates: Partial<DesignAssistancePackageSpec>,
    adminEmail: string
  ) => {
    const nowIso = new Date().toISOString();
    setDesignAssistancePackages((prev) =>
      prev.map((pkg) => {
        if (pkg.id !== packageId) return pkg;
        const nextFeePaise =
          updates.feePaise !== undefined ? Math.max(0, Math.round(updates.feePaise)) : pkg.feePaise;
        return {
          ...pkg,
          ...updates,
          feePaise: nextFeePaise,
          feeInr: Math.round(nextFeePaise / 100),
          version: pkg.version + 1,
          updatedAtIso: nowIso,
        };
      })
    );
    recordAuditLog(
      adminEmail,
      'platform_owner',
      'DESIGN_PACKAGE_UPDATED',
      packageId,
      `Updated We Design For You package "${packageId}" (${Object.keys(updates).join(', ')}).`
    );
  };

  const submitDesignServiceRequest = (params: {
    weddingId: string;
    packageId: DesignAssistancePackageId;
    preferredThemeId: string;
    preferredColours: string;
    celebrationDate: string;
    designInstructions: string;
    additionalRequirements?: string;
    approvedPhotoUrls?: string[];
  }): {
    success: boolean;
    error?: string;
    request?: DesignServiceRequestRecord;
  } => {
    const targetWedding = weddings.find((w) => w.id === params.weddingId);
    if (!targetWedding) {
      return { success: false, error: 'Celebration website not found.' };
    }
    const pkg = designAssistancePackages.find((p) => p.id === params.packageId && p.isEnabled);
    if (!pkg) {
      return { success: false, error: 'Selected Design Assistance package is currently unavailable.' };
    }
    const cleanInstructions = sanitizeUserText(params.designInstructions, 1200);
    if (!cleanInstructions) {
      return { success: false, error: 'Please provide brief instructions for the design team.' };
    }

    const now = new Date();
    const nowIso = now.toISOString();
    const ownerUserId = resolveOwnerUserIdForWedding(targetWedding);
    const ownerEmail = targetWedding.ownerEmail || 'host@shagunshri.in';
    const cleanPhotos = (params.approvedPhotoUrls || [])
      .map((u) => sanitizeStudioUrl(u))
      .filter(Boolean)
      .slice(0, 12);

    const requestRecord: DesignServiceRequestRecord = {
      id: `dsr_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      requestRef: `SHG-DES-${Math.floor(10000 + Math.random() * 89999)}`,
      weddingId: targetWedding.id || params.weddingId,
      celebrationSlug: targetWedding.slug,
      ownerUserId,
      ownerEmail,
      coupleNames: targetWedding.coupleNames,
      packageId: pkg.id,
      packageName: pkg.name,
      packageVersion: pkg.version,
      unitFeePaise: pkg.feePaise,
      revisionLimit: pkg.revisionLimit,
      revisionsUsed: 0,
      preferredThemeId: params.preferredThemeId || targetWedding.themeId,
      preferredThemeName: resolveWeddingTheme(params.preferredThemeId || targetWedding.themeId).name,
      preferredColours: sanitizeUserText(params.preferredColours, 120) || '#782F40, #B89A5E',
      celebrationDate: sanitizeUserText(params.celebrationDate, 80) || targetWedding.weddingDate,
      designInstructions: cleanInstructions,
      additionalRequirements: sanitizeUserText(params.additionalRequirements || '', 800),
      approvedPhotoUrls:
        cleanPhotos.length > 0
          ? cleanPhotos
          : [
              ...(targetWedding.heroImage ? [targetWedding.heroImage] : []),
              ...(targetWedding.coupleImage ? [targetWedding.coupleImage] : []),
            ],
      status: 'request_submitted',
      revisionNotesHistory: [],
      statusHistory: [
        {
          status: 'request_submitted',
          actorRole: 'host',
          note: `Submitted ${pkg.name} design brief (Sandbox Preview Order).`,
          changedAtIso: nowIso,
        },
      ],
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
    };

    const currentMem = getUserMembershipForWedding(targetWedding.id || params.weddingId);
    const taxPaise = Math.round(
      (pkg.feePaise * Math.max(0, upgradePolicy.applicableTaxBps || 0)) / 10000
    );
    const designOrder: MembershipOrderRecord = {
      id: `ord_des_${Date.now()}`,
      orderRef: requestRecord.requestRef,
      weddingId: targetWedding.id || params.weddingId,
      ownerUserId,
      ownerEmail,
      coupleNames: targetWedding.coupleNames,
      orderType: 'design_assistance',
      planId: currentMem.planId,
      planName: currentMem.planName,
      planVersion: currentMem.planVersion,
      baseMembershipFeePaise: 0,
      guestAddOnsTotalPaise: 0,
      eventAddOnsTotalPaise: 0,
      validityAddOnsTotalPaise: 0,
      premiumAddOnsTotalPaise: 0,
      designAssistanceTotalPaise: pkg.feePaise,
      designPackageId: pkg.id,
      designPackageName: pkg.name,
      designWebsitesCount: 1,
      subtotalBeforeDiscountsPaise: pkg.feePaise,
      promoDiscountPaise: 0,
      upgradeCreditPaise: 0,
      applicableTaxesPaise: taxPaise,
      refundAmountPaise: 0,
      totalPayablePaise: pkg.feePaise + taxPaise,
      addOnItemsSummary: [`${pkg.name} (Human-Delivered Design Assistance)`],
      isTestMode: true,
      isComplimentary: false,
      status: 'activated_test',
      createdAtIso: nowIso,
      displayDate: now.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
    };

    setDesignServiceRequests((prev) => [requestRecord, ...prev]);
    setMembershipOrders((prev) => [designOrder, ...prev]);

    recordAuditLog(
      ownerEmail,
      'couple_host',
      'DESIGN_SERVICE_REQUEST_SUBMITTED',
      requestRecord.id,
      `Submitted ${pkg.name} request ${requestRecord.requestRef} for ${targetWedding.coupleNames}.`
    );

    return { success: true, request: requestRecord };
  };

  const assignDesignStaffToRequest = (params: {
    requestId: string;
    staffEmail: string;
    staffName: string;
    adminEmail: string;
  }): { success: boolean; error?: string } => {
    const cleanEmail = params.staffEmail.trim().toLowerCase();
    const cleanName = sanitizeUserText(params.staffName, 80);
    if (!cleanEmail || !cleanName) {
      return { success: false, error: 'Design staff name and email are required.' };
    }
    const target = designServiceRequests.find((r) => r.id === params.requestId);
    if (!target) return { success: false, error: 'Design service request not found.' };

    const nowIso = new Date().toISOString();
    setDesignServiceRequests((prev) =>
      prev.map((r) =>
        r.id === params.requestId
          ? {
              ...r,
              assignedDesignStaffEmail: cleanEmail,
              assignedDesignStaffName: cleanName,
              updatedAtIso: nowIso,
            }
          : r
      )
    );
    recordAuditLog(
      params.adminEmail,
      'platform_owner',
      'DESIGN_STAFF_ASSIGNED',
      params.requestId,
      `Assigned design staff ${cleanName} (${cleanEmail}) to request ${target.requestRef}. Restricted sanitized brief only.`
    );
    return { success: true };
  };

  const updateDesignServiceRequestStatus = (params: {
    requestId: string;
    status: DesignAssistanceRequestStatus;
    actorRole: 'host' | 'super_admin' | 'design_staff';
    actorEmail: string;
    previewNotes?: string;
    note?: string;
  }): { success: boolean; error?: string; request?: DesignServiceRequestRecord } => {
    const target = designServiceRequests.find((r) => r.id === params.requestId);
    if (!target) {
      return { success: false, error: 'Design service request not found.' };
    }
    if (!(params.status in DESIGN_ASSISTANCE_STATUS_LABELS)) {
      return { success: false, error: 'Unsupported design request status.' };
    }
    if (
      params.status === 'completed' &&
      target.status !== 'host_approved' &&
      params.actorRole !== 'super_admin'
    ) {
      return {
        success: false,
        error: 'Requests should reach "Host approved" before being marked Completed.',
      };
    }

    const nowIso = new Date().toISOString();
    const updated: DesignServiceRequestRecord = {
      ...target,
      status: params.status,
      previewNotes:
        params.previewNotes !== undefined
          ? sanitizeUserText(params.previewNotes, 600)
          : target.previewNotes,
      hostApprovedAtIso:
        params.status === 'host_approved' ? nowIso : target.hostApprovedAtIso,
      completedAtIso: params.status === 'completed' ? nowIso : target.completedAtIso,
      statusHistory: [
        ...target.statusHistory,
        {
          status: params.status,
          actorRole: params.actorRole,
          note: sanitizeUserText(
            params.note || DESIGN_ASSISTANCE_STATUS_LABELS[params.status],
            240
          ),
          changedAtIso: nowIso,
        },
      ],
      updatedAtIso: nowIso,
    };

    setDesignServiceRequests((prev) =>
      prev.map((r) => (r.id === params.requestId ? updated : r))
    );
    recordAuditLog(
      params.actorEmail,
      params.actorRole,
      'DESIGN_SERVICE_STATUS_UPDATED',
      params.requestId,
      `Design request ${target.requestRef} moved to "${DESIGN_ASSISTANCE_STATUS_LABELS[params.status]}".`
    );
    return { success: true, request: updated };
  };

  const requestDesignRevision = (params: {
    requestId: string;
    revisionNote: string;
    hostEmail: string;
  }): { success: boolean; error?: string; request?: DesignServiceRequestRecord } => {
    const target = designServiceRequests.find((r) => r.id === params.requestId);
    if (!target) return { success: false, error: 'Design service request not found.' };
    if (target.revisionsUsed >= target.revisionLimit) {
      return {
        success: false,
        error: `This ${target.packageName} includes ${target.revisionLimit} revision round(s) and all rounds have been used.`,
      };
    }
    const cleanNote = sanitizeUserText(params.revisionNote, 600);
    if (!cleanNote) {
      return { success: false, error: 'Please describe the revision changes you want.' };
    }
    const nowIso = new Date().toISOString();
    const nextRound = target.revisionsUsed + 1;
    const updated: DesignServiceRequestRecord = {
      ...target,
      revisionsUsed: nextRound,
      status: 'revision_requested',
      revisionNotesHistory: [
        ...target.revisionNotesHistory,
        { round: nextRound, note: cleanNote, requestedAtIso: nowIso },
      ],
      statusHistory: [
        ...target.statusHistory,
        {
          status: 'revision_requested',
          actorRole: 'host',
          note: `Revision round #${nextRound}: ${cleanNote}`,
          changedAtIso: nowIso,
        },
      ],
      updatedAtIso: nowIso,
    };
    setDesignServiceRequests((prev) =>
      prev.map((r) => (r.id === params.requestId ? updated : r))
    );
    recordAuditLog(
      params.hostEmail,
      'couple_host',
      'DESIGN_SERVICE_REVISION_REQUESTED',
      params.requestId,
      `Host requested revision #${nextRound} on ${target.requestRef}.`
    );
    return { success: true, request: updated };
  };

  const approveDesignServicePreview = (params: {
    requestId: string;
    hostEmail: string;
    note?: string;
  }): { success: boolean; error?: string; request?: DesignServiceRequestRecord } => {
    return updateDesignServiceRequestStatus({
      requestId: params.requestId,
      status: 'host_approved',
      actorRole: 'host',
      actorEmail: params.hostEmail,
      note: params.note || 'Host approved final design preview.',
    });
  };

  const getSanitizedDesignRequestsForStaff = (
    staffEmail?: string
  ): DesignStaffSanitizedWebsiteBrief[] => {
    const cleanFilter = staffEmail?.trim().toLowerCase();
    return designServiceRequests
      .filter((r) =>
        cleanFilter ? (r.assignedDesignStaffEmail || '').toLowerCase() === cleanFilter : true
      )
      .map((req) => {
        const w = weddings.find((item) => item.id === req.weddingId) || null;
        return buildSanitizedDesignStaffBrief({
          request: req,
          website: w,
        });
      });
  };

  const allContributionsAcrossTenants = weddings.flatMap((w) => w.contributions || []);
  const separatedRevenueReport = calculateSeparatedRevenueReport({
    orders: membershipOrders,
    contributions: allContributionsAcrossTenants,
  });

  const resetAllDemoTenants = () => {
    localStorage.removeItem(TENANT_STORAGE_KEY);
    localStorage.removeItem(DRAFTS_STORAGE_KEY);
    localStorage.removeItem(WEDDING_CARDS_STORAGE_KEY);
    localStorage.removeItem(USER_MEMBERSHIPS_STORAGE_KEY);
    localStorage.removeItem(MEMBERSHIP_ORDERS_STORAGE_KEY);
    localStorage.removeItem(CONSUMED_LEDGER_STORAGE_KEY);
    localStorage.removeItem(GUEST_GROUPS_STORAGE_KEY);
    localStorage.removeItem(ISOLATED_PAYMENT_REQUESTS_STORAGE_KEY);
    const freshWeddings = enrichSeededWeddings(INITIAL_SEEDED_WEDDINGS);
    setWeddings(freshWeddings);
    setWeddingCards(buildInitialSeededWeddingCards(freshWeddings));
    setUserMemberships(INITIAL_USER_MEMBERSHIPS);
    setMembershipOrders(INITIAL_MEMBERSHIP_ORDERS);
    setConsumedLedgerByOwner({});
    setCustomGuestGroupsByOwner({});
    setIsolatedPaymentRequests([]);
    setProcessedWebhookEventIds([]);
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
        submitGuestbookWish,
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
        reorderManagedTheme,
        addCelebrationMemory,
        submitGuestMemoryContribution,
        moderateCelebrationMemory,
        deleteCelebrationMemory,
        reminderTemplates,
        updateReminderTemplate,
        syncWebsiteThemeToCoupleCards,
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
        archiveWeddingCard,
        restoreWeddingCard,
        syncSingleCardWithWebsiteTheme,
        deleteWeddingCard,
        recordCardDownload,
        recordCardInvitationVisit,
        getWeddingCardBySlug,
        createCardTemplate,
        updateCardTemplate,
        reorderCardTemplate,
        updatePredefinedShagunMessages,
        updatePredefinedQrCaptions,
        membershipPlans,
        membershipPlanVersions,
        userMemberships,
        activeMembership,
        addOnPackages,
        membershipOrders,
        promotions,
        upgradePolicy,
        getUserMembershipForWedding,
        purchaseOrUpgradeMembershipTestMode,
        reportGuestDirectUpiContribution,
        reconcileBahiKhataContribution,
        bulkConfirmPendingContributions,
        addManagedGuest,
        updateManagedGuest,
        bulkImportManagedGuests,
        updateManagedGuestRsvp,
        markGuestInvitationSharedManual,
        removeManagedGuest,
        activeAccountUsageSummary,
        activeHostCelebrations,
        getAccountUsageSummaryForWedding,
        getGuestGroupsForWedding,
        addCustomGuestGroup,
        removeCustomGuestGroup,
        createIndependentCelebration,
        archiveCelebration,
        deleteCelebration,
        addCelebrationCeremony,
        removeCelebrationCeremony,
        getSanitizedPublicRsvpByToken,
        submitPublicGuestRsvpByToken,
        updateMembershipPlan,
        createMembershipPlan,
        updateAddOnPackage,
        createAddOnPackage,
        createOrUpdatePromotion,
        togglePromotionStatus,
        updateUpgradePolicy,
        grantComplimentaryMembership,
        secureQrStateByWedding,
        secureQrFetchStatusByWedding,
        activeSecureQrState,
        emailQuotaMetrics,
        refreshSecureQrState,
        applyAuthoritativeSecureQrState,
        triggerEmergencyFreezeGifting,
        paymentGovernanceConfig,
        updatePaymentGovernanceConfig,
        toggleCelebrationGiftingSuspension,
        isolatedPaymentRequests,
        createSimulatedPaymentRequest,
        markGuestIHavePaid,
        triggerSimulatedProviderNotification,
        recordOfflineCashOrPhysicalGift,
        bahiKhataGovernanceConfig,
        updateBahiKhataGovernanceConfig,
        recordManualSmartBahiKhataGift,
        updateContributionThankYouStatus,
        applySmartBahiKhataCorrection,
        toggleHostCelebrationMode,
        designAssistancePackages,
        designServiceRequests,
        separatedRevenueReport,
        updateDesignAssistancePackage,
        submitDesignServiceRequest,
        assignDesignStaffToRequest,
        updateDesignServiceRequestStatus,
        requestDesignRevision,
        approveDesignServicePreview,
        getSanitizedDesignRequestsForStaff,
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
