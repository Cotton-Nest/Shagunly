/**
 * ShagunShri V2.0 — Phase 2: Repository & Data-Access Separation Layer
 *
 * Isolates all browser storage (localStorage) and Firebase Client SDK persistence
 * behind a clean interface (`ShagunShriDataRepository`), separating application
 * business logic in `TenantContext.tsx` from underlying storage mechanics.
 *
 * COMPATIBILITY ARCHITECTURE:
 * - Active Mode (Starter Tier Option A): `StarterLocalAndFirestoreRepository`
 *   persists development state safely in isolated browser storage and mirrors
 *   client-permitted collections to Firestore ONLY when a verified Firebase Auth
 *   user is active. It NEVER writes to restricted backend security collections
 *   (`secureQrConfigs`, `otpChallenges`, `otpRateLimits`, `securitySecrets`,
 *   `securityAuditLogs`).
 * - Future Mode (Option C Pre-Launch): Swap the repository implementation with an
 *   authenticated backend API / server-managed Firestore adapter without
 *   refactoring React UI components or TenantContext business logic.
 */
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  startAfter,
  type QueryDocumentSnapshot,
  type DocumentData,
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import {
  SHAGUNLY_IMAGES,
  type DemoWeddingData,
  type WishlistGoal,
  type WeddingThemeSpec,
} from '../data/shagunlyData';
import type { SavedWeddingCard, WeddingCardTemplateSpec } from '../data/weddingCardData';
import {
  type MembershipPlanSpec,
  type MembershipPlanVersionSnapshot,
  type AddOnPackageSpec,
  type PromotionalDiscountSpec,
  type UserMembershipSnapshot,
  type MembershipOrderRecord,
  type ManagedCelebrationGuest,
  type GuestGroupSpec,
  type AccountUsageSummary,
  type PublicGuestRsvpViewPayload,
  getGuestInvitedAttendees,
  normalizeGuestRsvpForDisplay,
} from '../data/membershipArchitecture';
import { normalizeCoupleSlug, sanitizeUserText } from '../utils/slugEngine';
import { serializeCompactWebsiteConfigSummary } from '../utils/websiteStudioEngine';

export enum FirestoreOperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface StructuredFirestoreErrorInfo {
  error: string;
  operationType: FirestoreOperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function buildStructuredFirestoreError(
  error: unknown,
  operationType: FirestoreOperationType,
  path: string | null
): Error {
  const errInfo: StructuredFirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
  };
  return new Error(JSON.stringify(errInfo));
}

export interface PaginatedQueryResult<T> {
  items: T[];
  nextCursor: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
}

export type ShagunShriStorageBackendMode =
  | 'starter_local_and_client_sdk'
  | 'option_c_server_firestore';

export interface RepositorySyncMetricsCallbacks {
  onRead?: (count?: number) => void;
  onWrite?: (count?: number) => void;
}

export interface RemoteCommissionSnapshot {
  commissionPercent?: number;
  commissionBps?: number;
  feeEnabled?: boolean;
}

export interface AuditLogSyncPayload {
  id: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  targetId: string;
  details: string;
}

export interface CommissionConfigSyncPayload {
  commissionPercent: number;
  commissionBps: number;
  feeEnabled: boolean;
  effectiveAtIso: string;
  updatedByAdmin: string;
}

export interface CommissionHistorySyncPayload {
  id: string;
  previousPercent: number;
  newPercent: number;
  feeEnabled: boolean;
  effectiveDateIso: string;
  reason: string;
  adminEmail: string;
}

export interface ShagunShriDataRepository {
  readonly backendMode: ShagunShriStorageBackendMode;
  readonly supportsTrustedServerPersistence: boolean;
  loadLocal<T>(key: string, fallback: T): T;
  saveLocal<T>(key: string, value: T): void;
  fetchPublicCommissionConfig(
    callbacks?: RepositorySyncMetricsCallbacks
  ): Promise<RemoteCommissionSnapshot | null>;
  syncCelebrationAndPublicPage(
    wedding: DemoWeddingData,
    callbacks?: RepositorySyncMetricsCallbacks
  ): Promise<void>;
  syncWishlistGoalCreate(
    weddingId: string,
    goal: WishlistGoal,
    callbacks?: RepositorySyncMetricsCallbacks
  ): Promise<void>;
  syncWishlistGoalDelete(goalId: string): Promise<void>;
  syncWeddingCardAndPublicCard(
    card: SavedWeddingCard,
    weddingVisibility: string | undefined,
    hideVenue: boolean | undefined,
    callbacks?: RepositorySyncMetricsCallbacks
  ): Promise<void>;
  syncWeddingCardDelete(cardId: string, cardSlug: string): Promise<void>;
  syncAuditLog(
    entry: AuditLogSyncPayload,
    callbacks?: RepositorySyncMetricsCallbacks
  ): Promise<void>;
  syncCommissionSettings(
    settings: CommissionConfigSyncPayload,
    revision: CommissionHistorySyncPayload,
    callbacks?: RepositorySyncMetricsCallbacks
  ): Promise<void>;
  syncCardTemplate(
    template: WeddingCardTemplateSpec,
    callbacks?: RepositorySyncMetricsCallbacks
  ): Promise<void>;
  syncWebsiteThemeSpec(
    theme: WeddingThemeSpec,
    callbacks?: RepositorySyncMetricsCallbacks
  ): Promise<void>;
  syncMembershipActivation(
    membership: UserMembershipSnapshot,
    order: MembershipOrderRecord,
    callbacks?: RepositorySyncMetricsCallbacks
  ): Promise<void>;
  syncPlanUpdate(
    plan: MembershipPlanSpec,
    versionRecord: MembershipPlanVersionSnapshot,
    adminEmail: string,
    callbacks?: RepositorySyncMetricsCallbacks
  ): Promise<void>;
  syncAddOnUpdate(
    addOn: AddOnPackageSpec,
    callbacks?: RepositorySyncMetricsCallbacks
  ): Promise<void>;
  syncPromotionUpdate(
    promo: PromotionalDiscountSpec,
    callbacks?: RepositorySyncMetricsCallbacks
  ): Promise<void>;
  /** Phase 3: Lightweight Account Usage Summary & Cursor-Paginated Guest / Event Queries */
  fetchAccountUsageSummary(
    ownerUserId: string,
    callbacks?: RepositorySyncMetricsCallbacks
  ): Promise<Partial<AccountUsageSummary> | null>;
  syncAccountUsageSummary(
    summary: AccountUsageSummary,
    callbacks?: RepositorySyncMetricsCallbacks
  ): Promise<void>;
  fetchCelebrationsPage(params: {
    ownerUserId: string;
    pageSize?: number;
    cursor?: QueryDocumentSnapshot<DocumentData> | null;
    callbacks?: RepositorySyncMetricsCallbacks;
  }): Promise<PaginatedQueryResult<Record<string, unknown>>>;
  fetchGuestsPage(params: {
    ownerUserId: string;
    weddingId: string;
    rsvpStatus?: string;
    pageSize?: number;
    cursor?: QueryDocumentSnapshot<DocumentData> | null;
    callbacks?: RepositorySyncMetricsCallbacks;
  }): Promise<PaginatedQueryResult<ManagedCelebrationGuest>>;
  syncManagedGuest(
    guest: ManagedCelebrationGuest,
    ownerUserId: string,
    weddingContext: {
      slug: string;
      coupleNames: string;
      categoryLabel: string;
      weddingDate: string;
      city: string;
      venue: string;
      hideVenue?: boolean;
      isArchivedOrUnavailable?: boolean;
    },
    callbacks?: RepositorySyncMetricsCallbacks
  ): Promise<void>;
  deleteUninvitedDraftGuest(
    guestId: string,
    rsvpToken?: string,
    callbacks?: RepositorySyncMetricsCallbacks
  ): Promise<void>;
  syncGuestGroup(
    group: GuestGroupSpec,
    callbacks?: RepositorySyncMetricsCallbacks
  ): Promise<void>;
  deleteGuestGroup(
    groupId: string,
    callbacks?: RepositorySyncMetricsCallbacks
  ): Promise<void>;
  fetchPublicRsvpInviteByToken(
    token: string,
    callbacks?: RepositorySyncMetricsCallbacks
  ): Promise<PublicGuestRsvpViewPayload | null>;
  submitPublicRsvpInviteByToken(params: {
    token: string;
    rsvpStatus: 'awaiting_response' | 'attending' | 'not_attending' | 'maybe';
    confirmedAttendees: number;
    callbacks?: RepositorySyncMetricsCallbacks;
  }): Promise<boolean>;
}

const FIRESTORE_CARD_FORMAT_MAP: Record<string, string> = {
  portrait: 'portrait_1080_1920',
  'portrait-4-5': 'portrait_1080_1920',
  square: 'square_1080_1080',
  'premium-portrait': 'premium_portrait_1200_1800',
  landscape: 'landscape_1920_1080',
  'printable-a5': 'printable_a5',
  'printable-a4': 'printable_a4',
  'multi-page': 'multipage_digital',
};

function hasVerifiedFirebaseClientSession(): boolean {
  return Boolean(auth.currentUser && auth.currentUser.emailVerified);
}

/**
 * Starter Tier Option A Implementation:
 * Persists demo/workspace state in isolated browser storage and mirrors allowed
 * client-owned documents into Firestore when a verified Firebase Auth user exists.
 * Never touches restricted security collections (`secureQrConfigs`, `otpChallenges`,
 * `otpRateLimits`, `securitySecrets`, `securityAuditLogs`).
 */
export class StarterLocalAndFirestoreRepository implements ShagunShriDataRepository {
  public readonly backendMode: ShagunShriStorageBackendMode = 'starter_local_and_client_sdk';
  public readonly supportsTrustedServerPersistence = false;

  loadLocal<T>(key: string, fallback: T): T {
    if (typeof localStorage === 'undefined') return fallback;
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        return JSON.parse(raw) as T;
      }
    } catch {
      // ignore corrupted storage entry
    }
    return fallback;
  }

  saveLocal<T>(key: string, value: T): void {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // ignore storage quota errors
    }
  }

  async fetchPublicCommissionConfig(
    callbacks?: RepositorySyncMetricsCallbacks
  ): Promise<RemoteCommissionSnapshot | null> {
    try {
      const commSnap = await getDoc(doc(db, 'commissionSettings', 'global_commission_config'));
      callbacks?.onRead?.(1);
      if (commSnap.exists()) {
        const data = commSnap.data();
        return {
          commissionPercent:
            data.commissionPercent !== undefined ? Number(data.commissionPercent) : undefined,
          commissionBps:
            data.commissionBps !== undefined ? Number(data.commissionBps) : undefined,
          feeEnabled:
            data.feeEnabled !== undefined ? Boolean(data.feeEnabled) : undefined,
        };
      }
    } catch {
      // Offline or initial Starter seed
    }
    return null;
  }

  async syncCelebrationAndPublicPage(
    wedding: DemoWeddingData,
    callbacks?: RepositorySyncMetricsCallbacks
  ): Promise<void> {
    if (!hasVerifiedFirebaseClientSession() || !wedding.id || !auth.currentUser) return;
    try {
      const uid = auth.currentUser.uid;
      const cleanCategory = sanitizeUserText(String(wedding.celebrationCategory || 'wedding'), 64);
      const cleanHonoreeLabel = sanitizeUserText(String(wedding.honoreeRoleLabel || ''), 80);
      const websiteConfigSummary = serializeCompactWebsiteConfigSummary(wedding);

      await setDoc(doc(db, 'weddings', wedding.id), {
        id: wedding.id,
        ownerUserId: uid,
        slug: normalizeCoupleSlug(wedding.slug),
        coupleNames: wedding.coupleNames.slice(0, 140),
        partnerOne: wedding.partnerOne,
        partnerTwo: wedding.partnerTwo,
        celebrationCategory: cleanCategory,
        ...(cleanHonoreeLabel ? { honoreeRoleLabel: cleanHonoreeLabel } : {}),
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
        websiteConfigSummary,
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
        celebrationCategory: cleanCategory,
        ...(cleanHonoreeLabel ? { honoreeRoleLabel: cleanHonoreeLabel } : {}),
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
        websiteConfigSummary,
        publicationStatus:
          wedding.publicationStatus === 'draft'
            ? 'unpublished'
            : wedding.publicationStatus || 'published',
        visibility: wedding.privacy?.visibility || 'public',
        updatedAt: Date.now(),
      });
      callbacks?.onWrite?.(2);
    } catch {
      // Ignore if rules block demo owner mismatch or unverified tenant
    }
  }

  async syncWebsiteThemeSpec(
    theme: WeddingThemeSpec,
    callbacks?: RepositorySyncMetricsCallbacks
  ): Promise<void> {
    if (!hasVerifiedFirebaseClientSession()) return;
    try {
      await setDoc(doc(db, 'themes', theme.id), {
        id: theme.id,
        name: sanitizeUserText(theme.name, 100),
        tier: theme.tier,
        tierCategory: theme.tierCategory || 'Standard',
        minTierOrder: Number(theme.minTierOrder ?? 0),
        orderIndex: Number(theme.orderIndex ?? 0),
        version: Number(theme.version ?? 1),
        defaultAnimationId: theme.defaultAnimationId || 'soft-reveal',
        defaultFontPairing: theme.defaultFontPairing || 'cormorant-jakarta',
        isEnabled: Boolean(theme.isEnabled ?? true),
        primaryColor: theme.primaryColor,
        accentColor: theme.accentColor,
        canvasBg: theme.canvasBg,
        updatedAt: Date.now(),
      });
      callbacks?.onWrite?.(1);
    } catch {
      // Ignore client write guard on Starter Tier / non-admin demo sessions
    }
  }

  async syncWishlistGoalCreate(
    weddingId: string,
    goal: WishlistGoal,
    callbacks?: RepositorySyncMetricsCallbacks
  ): Promise<void> {
    if (!hasVerifiedFirebaseClientSession() || !auth.currentUser) return;
    try {
      await setDoc(doc(db, 'wishlistGoals', goal.id), {
        id: goal.id,
        weddingId,
        ownerUserId: auth.currentUser.uid,
        title: goal.title,
        category: goal.category,
        description: goal.description,
        coupleNote: goal.coupleNote,
        imageUrl: goal.image.startsWith('data:image')
          ? SHAGUNLY_IMAGES.goalHoneymoon
          : goal.image,
        targetAmountPaise: goal.targetAmount * 100,
        verifiedRaisedPaise: 0,
        contributorsCount: 0,
        isActive: Boolean(goal.isActive),
        orderIndex: 0,
        updatedAt: Date.now(),
      });
      callbacks?.onWrite?.(1);
    } catch {
      // Ignore client write guard
    }
  }

  async syncWishlistGoalDelete(goalId: string): Promise<void> {
    if (!hasVerifiedFirebaseClientSession()) return;
    try {
      await deleteDoc(doc(db, 'wishlistGoals', goalId));
    } catch {
      // Ignore
    }
  }

  async syncWeddingCardAndPublicCard(
    card: SavedWeddingCard,
    weddingVisibility: string | undefined,
    hideVenue: boolean | undefined,
    callbacks?: RepositorySyncMetricsCallbacks
  ): Promise<void> {
    if (!hasVerifiedFirebaseClientSession() || !auth.currentUser) return;
    try {
      const uid = auth.currentUser.uid;
      const safePhotoUrl = card.couplePhotoUrl.startsWith('data:image')
        ? SHAGUNLY_IMAGES.demoCouple
        : card.couplePhotoUrl;
      const mappedFormatId = FIRESTORE_CARD_FORMAT_MAP[card.formatId] || 'portrait_1080_1920';
      const mappedCardMode =
        card.cardMode === 'multi-page' || card.layoutMode === 'multi-page'
          ? 'multipage'
          : 'single';
      const cleanCategory = card.celebrationCategory
        ? sanitizeUserText(String(card.celebrationCategory), 64)
        : undefined;

      const firestoreSafeStatus: 'draft' | 'published' =
        card.status === 'published' ? 'published' : 'draft';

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
        status: firestoreSafeStatus,
        ...(cleanCategory ? { celebrationCategory: cleanCategory } : {}),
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

      const cleanCardSlug = normalizeCoupleSlug(card.cardSlug);
      if (card.status === 'published' && weddingVisibility !== 'private') {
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
          ...(cleanCategory ? { celebrationCategory: cleanCategory } : {}),
          websiteVisibility: weddingVisibility || 'public',
          coupleNamesDisplay: sanitizeUserText(card.coupleNamesDisplay, 140),
          weddingDate: sanitizeUserText(card.weddingDate, 60),
          weddingVenue: hideVenue ? '' : sanitizeUserText(card.weddingVenue, 160),
          couplePhotoUrl: safePhotoUrl,
          shagunSectionEnabled: Boolean(card.shagunSectionEnabled),
          shagunRequestMessage: sanitizeUserText(card.shagunRequestMessage, 500),
          personalisedWebsiteUrl: card.personalisedWebsiteUrl.slice(0, 300),
          showQrCode: Boolean(card.showQrCode),
          showWebsiteUrl: Boolean(card.showWebsiteUrl),
          qrCodeCaption: sanitizeUserText(card.qrCodeCaption, 120),
          updatedAt: Date.now(),
        });
        callbacks?.onWrite?.(2);
      } else {
        try {
          await deleteDoc(doc(db, 'publicWeddingCards', cleanCardSlug));
        } catch {
          // Ignore if public doc never existed
        }
        callbacks?.onWrite?.(1);
      }
    } catch {
      // Demo tenant fallback
    }
  }

  async syncWeddingCardDelete(cardId: string, cardSlug: string): Promise<void> {
    if (!hasVerifiedFirebaseClientSession()) return;
    try {
      await deleteDoc(doc(db, 'weddingCards', cardId));
      await deleteDoc(doc(db, 'publicWeddingCards', normalizeCoupleSlug(cardSlug)));
    } catch {
      // Ignore
    }
  }

  async syncAuditLog(
    entry: AuditLogSyncPayload,
    callbacks?: RepositorySyncMetricsCallbacks
  ): Promise<void> {
    if (!hasVerifiedFirebaseClientSession()) return;
    try {
      await setDoc(doc(db, 'auditLogs', entry.id), {
        id: entry.id,
        actorEmail: entry.actorEmail,
        actorRole: entry.actorRole,
        action: entry.action,
        targetId: entry.targetId,
        details: entry.details.slice(0, 580),
        createdAt: Date.now(),
      });
      callbacks?.onWrite?.(1);
    } catch {
      // Non-admin or demo session
    }
  }

  async syncCommissionSettings(
    settings: CommissionConfigSyncPayload,
    revision: CommissionHistorySyncPayload,
    callbacks?: RepositorySyncMetricsCallbacks
  ): Promise<void> {
    if (!hasVerifiedFirebaseClientSession()) return;
    try {
      await setDoc(doc(db, 'commissionSettings', 'global_commission_config'), {
        id: 'global_commission_config',
        commissionPercent: settings.commissionPercent,
        commissionBps: settings.commissionBps,
        feeEnabled: settings.feeEnabled,
        effectiveAt: settings.effectiveAtIso,
        updatedByAdmin: settings.updatedByAdmin,
        updatedAt: Date.now(),
      });
      await setDoc(doc(db, 'commissionHistory', revision.id), {
        id: revision.id,
        previousPercent: revision.previousPercent,
        newPercent: revision.newPercent,
        feeEnabled: revision.feeEnabled,
        effectiveDate: revision.effectiveDateIso,
        reason: revision.reason,
        adminEmail: revision.adminEmail,
        createdAt: Date.now(),
      });
      callbacks?.onWrite?.(2);
    } catch {
      // Non-admin session
    }
  }

  async syncCardTemplate(
    template: WeddingCardTemplateSpec,
    callbacks?: RepositorySyncMetricsCallbacks
  ): Promise<void> {
    if (!hasVerifiedFirebaseClientSession()) return;
    try {
      await setDoc(doc(db, 'weddingCardTemplates', template.id), {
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
      });
      callbacks?.onWrite?.(1);
    } catch {
      // Non-admin session
    }
  }

  async syncMembershipActivation(
    membership: UserMembershipSnapshot,
    order: MembershipOrderRecord,
    callbacks?: RepositorySyncMetricsCallbacks
  ): Promise<void> {
    if (!hasVerifiedFirebaseClientSession() || !auth.currentUser) return;
    try {
      await setDoc(doc(db, 'userMemberships', membership.id), {
        id: membership.id,
        weddingId: membership.weddingId,
        ownerUserId: auth.currentUser.uid,
        planId: membership.planId,
        planSlug: membership.planSlug,
        planName: membership.planName,
        planVersion: membership.planVersion,
        status: membership.status,
        isComplimentary: membership.isComplimentary,
        baseAllowedGuests: membership.baseAllowedGuests,
        addOnGuests: membership.addOnGuests,
        totalAllowedGuests: membership.totalAllowedGuests,
        baseAllowedEvents: membership.baseAllowedEvents,
        addOnEvents: membership.addOnEvents,
        totalAllowedEvents: membership.totalAllowedEvents,
        baseValidityDays: membership.baseValidityDays,
        addOnValidityDays: membership.addOnValidityDays,
        totalValidityDays: membership.totalValidityDays,
        wishlistItemsLimit: membership.wishlistItemsLimit,
        removePlatformBranding: membership.removeBrandingEntitled,
        purchasedAtIso: membership.purchasedAtIso,
        expiresAtIso: membership.expiresAtIso,
        totalPaidPaise: membership.totalPaidPaise,
        updatedAt: Date.now(),
      });

      await setDoc(doc(db, 'membershipOrders', order.id), {
        id: order.id,
        orderRef: order.orderRef,
        weddingId: order.weddingId,
        ownerUserId: auth.currentUser.uid,
        planId: order.planId,
        planName: order.planName,
        planVersion: order.planVersion,
        orderType: 'membership_purchase',
        planBasePricePaise: order.baseMembershipFeePaise,
        addOnsTotalPaise:
          order.guestAddOnsTotalPaise +
          order.eventAddOnsTotalPaise +
          order.validityAddOnsTotalPaise +
          order.premiumAddOnsTotalPaise,
        netPayablePaise: order.totalPayablePaise,
        paymentMode: 'test_mode_simulated',
        paymentStatus: 'succeeded_test_mode',
        createdAt: Date.now(),
      });
      callbacks?.onWrite?.(2);
    } catch {
      // Non-admin or unverified client session
    }
  }

  async syncPlanUpdate(
    plan: MembershipPlanSpec,
    versionRecord: MembershipPlanVersionSnapshot,
    adminEmail: string,
    callbacks?: RepositorySyncMetricsCallbacks
  ): Promise<void> {
    if (!hasVerifiedFirebaseClientSession()) return;
    try {
      await setDoc(doc(db, 'membershipPlans', plan.id), {
        id: plan.id,
        slug: plan.id,
        name: plan.name,
        isRecommended: plan.isRecommended,
        isActive: plan.isEnabled,
        pricePaise: plan.joiningFeePaise,
        allowedGuests: plan.guestLimit,
        allowedEvents: plan.eventLimit,
        validityDays: plan.validityDays,
        wishlistItemsLimit: plan.wishlistItemsLimit,
        removePlatformBranding: plan.removeBrandingIncluded,
        orderIndex: plan.tierOrder,
        version: plan.version,
        updatedAt: Date.now(),
      });
      await setDoc(doc(db, 'membershipPlanVersions', versionRecord.id), {
        id: versionRecord.id,
        planId: versionRecord.planId,
        version: versionRecord.version,
        pricePaise: plan.joiningFeePaise,
        allowedGuests: plan.guestLimit,
        allowedEvents: plan.eventLimit,
        validityDays: plan.validityDays,
        wishlistItemsLimit: plan.wishlistItemsLimit,
        createdByAdminEmail: adminEmail,
        changeReason: versionRecord.changeReason,
        createdAt: Date.now(),
      });
      callbacks?.onWrite?.(2);
    } catch {
      // Non-admin session
    }
  }

  async syncAddOnUpdate(
    addOn: AddOnPackageSpec,
    callbacks?: RepositorySyncMetricsCallbacks
  ): Promise<void> {
    if (!hasVerifiedFirebaseClientSession()) return;
    try {
      const cat =
        addOn.category === 'guest_pack'
          ? 'guests'
          : addOn.category === 'event_pack'
            ? 'events'
            : 'premium';
      await setDoc(doc(db, 'addOnPackages', addOn.id), {
        id: addOn.id,
        code: addOn.id,
        category: cat,
        name: addOn.name,
        description: addOn.description,
        pricePaise: addOn.feePaise,
        isActive: addOn.isEnabled,
        guestsAdded: addOn.guestsAdded ?? addOn.additionalGuests ?? 0,
        eventsAdded: addOn.eventsAdded ?? addOn.additionalEvents ?? 0,
        validityDaysAdded: addOn.validityDaysAdded ?? addOn.additionalValidityDays ?? 0,
        orderIndex: addOn.orderIndex ?? 0,
      });
      callbacks?.onWrite?.(1);
    } catch {
      // Non-admin session
    }
  }

  async syncPromotionUpdate(
    promo: PromotionalDiscountSpec,
    callbacks?: RepositorySyncMetricsCallbacks
  ): Promise<void> {
    if (!hasVerifiedFirebaseClientSession()) return;
    try {
      await setDoc(doc(db, 'promotions', promo.id), {
        id: promo.id,
        code: promo.code,
        title: promo.title,
        discountType: promo.discountType,
        discountValue:
          promo.discountType === 'percentage'
            ? promo.discountPercent || 0
            : promo.discountFlatPaise || 0,
        minOrderPaise: promo.minOrderPaise,
        isActive: promo.isEnabled,
        validUntilIso: promo.validUntilIso || null,
        usageCount: promo.redemptionsCount,
        maxRedemptions: promo.usageLimit,
      });
      callbacks?.onWrite?.(1);
    } catch {
      // Non-admin session
    }
  }

  async fetchAccountUsageSummary(
    ownerUserId: string,
    callbacks?: RepositorySyncMetricsCallbacks
  ): Promise<Partial<AccountUsageSummary> | null> {
    if (!hasVerifiedFirebaseClientSession() || !auth.currentUser) return null;
    const path = `accountUsageSummaries/${ownerUserId}`;
    try {
      const snap = await getDoc(doc(db, 'accountUsageSummaries', ownerUserId));
      callbacks?.onRead?.(1);
      if (!snap.exists()) return null;
      const data = snap.data();
      return {
        ownerUserId: String(data.ownerUserId || ownerUserId),
        activeMembershipName: String(data.activeMembershipName || 'Shubh'),
        planId: String(data.planId || 'shubh'),
        totalGuestAllowance: Number(data.totalGuestAllowance ?? 5),
        guestsUsed: Number(data.guestsUsed ?? 0),
        totalCelebrationAllowance: Number(data.totalCelebrationAllowance ?? 1),
        celebrationsUsed: Number(data.celebrationsUsed ?? 0),
        consumedDeletedInvitedAttendees: Number(data.consumedDeletedInvitedAttendees ?? 0),
      };
    } catch (err) {
      buildStructuredFirestoreError(err, FirestoreOperationType.GET, path);
      return null;
    }
  }

  async syncAccountUsageSummary(
    summary: AccountUsageSummary,
    callbacks?: RepositorySyncMetricsCallbacks
  ): Promise<void> {
    if (!hasVerifiedFirebaseClientSession() || !auth.currentUser) return;
    if (auth.currentUser.uid !== summary.ownerUserId) return;
    const path = `accountUsageSummaries/${summary.ownerUserId}`;
    try {
      await setDoc(doc(db, 'accountUsageSummaries', summary.ownerUserId), {
        ownerUserId: summary.ownerUserId,
        activeMembershipName: summary.activeMembershipName.slice(0, 64),
        planId: summary.planId.slice(0, 64),
        totalGuestAllowance: Math.max(0, Math.floor(summary.totalGuestAllowance)),
        guestsUsed: Math.max(0, Math.floor(summary.guestsUsed)),
        totalCelebrationAllowance: Math.max(0, Math.floor(summary.totalCelebrationAllowance)),
        celebrationsUsed: Math.max(0, Math.floor(summary.celebrationsUsed)),
        consumedDeletedInvitedAttendees: Math.max(
          0,
          Math.floor(summary.consumedDeletedInvitedAttendees)
        ),
        updatedAt: Date.now(),
      });
      callbacks?.onWrite?.(1);
    } catch (err) {
      buildStructuredFirestoreError(err, FirestoreOperationType.WRITE, path);
    }
  }

  async fetchCelebrationsPage(params: {
    ownerUserId: string;
    pageSize?: number;
    cursor?: QueryDocumentSnapshot<DocumentData> | null;
    callbacks?: RepositorySyncMetricsCallbacks;
  }): Promise<PaginatedQueryResult<Record<string, unknown>>> {
    if (!hasVerifiedFirebaseClientSession() || !auth.currentUser) {
      return { items: [], nextCursor: null, hasMore: false };
    }
    const pageSize = Math.max(1, Math.min(50, params.pageSize ?? 20));
    const path = 'weddings';
    try {
      const constraints = [
        where('ownerUserId', '==', params.ownerUserId),
        orderBy('updatedAt', 'desc'),
        limit(pageSize + 1),
      ];
      const q = params.cursor
        ? query(collection(db, 'weddings'), ...constraints, startAfter(params.cursor))
        : query(collection(db, 'weddings'), ...constraints);
      const snap = await getDocs(q);
      params.callbacks?.onRead?.(Math.max(1, snap.size));
      const docs = snap.docs;
      const hasMore = docs.length > pageSize;
      const pageDocs = hasMore ? docs.slice(0, pageSize) : docs;
      return {
        items: pageDocs.map((d) => d.data()),
        nextCursor: pageDocs.length > 0 ? pageDocs[pageDocs.length - 1] : null,
        hasMore,
      };
    } catch (err) {
      buildStructuredFirestoreError(err, FirestoreOperationType.LIST, path);
      return { items: [], nextCursor: null, hasMore: false };
    }
  }

  async fetchGuestsPage(params: {
    ownerUserId: string;
    weddingId: string;
    rsvpStatus?: string;
    pageSize?: number;
    cursor?: QueryDocumentSnapshot<DocumentData> | null;
    callbacks?: RepositorySyncMetricsCallbacks;
  }): Promise<PaginatedQueryResult<ManagedCelebrationGuest>> {
    if (!hasVerifiedFirebaseClientSession() || !auth.currentUser) {
      return { items: [], nextCursor: null, hasMore: false };
    }
    const pageSize = Math.max(1, Math.min(50, params.pageSize ?? 20));
    const path = 'managedGuests';
    try {
      const baseFilters = [
        where('ownerUserId', '==', params.ownerUserId),
        where('weddingId', '==', params.weddingId),
        ...(params.rsvpStatus && params.rsvpStatus !== 'all'
          ? [where('rsvpStatus', '==', params.rsvpStatus)]
          : []),
        orderBy('createdAt', 'desc'),
        limit(pageSize + 1),
      ];
      const q = params.cursor
        ? query(collection(db, 'managedGuests'), ...baseFilters, startAfter(params.cursor))
        : query(collection(db, 'managedGuests'), ...baseFilters);
      const snap = await getDocs(q);
      params.callbacks?.onRead?.(Math.max(1, snap.size));
      const docs = snap.docs;
      const hasMore = docs.length > pageSize;
      const pageDocs = hasMore ? docs.slice(0, pageSize) : docs;
      return {
        items: pageDocs.map((d) => {
          const data = d.data();
          const mobileNumber = String(data.mobileNumber || '');
          const email = String(data.email || '');
          return {
            id: String(data.id || d.id),
            weddingId: String(data.weddingId || params.weddingId),
            ownerUserId: String(data.ownerUserId || params.ownerUserId),
            name: String(data.name || 'Guest'),
            fullName: String(data.name || 'Guest'),
            mobileNumber,
            email,
            phoneOrEmail: mobileNumber || email,
            groupName: String(data.groupName || 'Family'),
            sideOrGroup: String(data.groupName || 'Family'),
            invitationStatus: (data.invitationStatus || 'draft_uninvited') as ManagedCelebrationGuest['invitationStatus'],
            rsvpStatus: (data.rsvpStatus || 'awaiting_response') as ManagedCelebrationGuest['rsvpStatus'],
            guestCount: Number(data.invitedAttendees || 1),
            invitedAttendees: Number(data.invitedAttendees || 1),
            confirmedAttendees: Number(data.confirmedAttendees || 0),
            assignedEvents: Array.isArray(data.assignedEvents)
              ? data.assignedEvents.map(String)
              : ['Main Celebration'],
            invitedEvents: Array.isArray(data.assignedEvents)
              ? data.assignedEvents.map(String)
              : ['Main Celebration'],
            privateNotes: String(data.privateNotes || ''),
            rsvpToken: String(data.rsvpToken || ''),
            consumedQuotaLocked: Boolean(data.consumedQuotaLocked),
            addedAtIso: new Date(Number(data.createdAt || Date.now())).toISOString(),
          };
        }),
        nextCursor: pageDocs.length > 0 ? pageDocs[pageDocs.length - 1] : null,
        hasMore,
      };
    } catch (err) {
      buildStructuredFirestoreError(err, FirestoreOperationType.LIST, path);
      return { items: [], nextCursor: null, hasMore: false };
    }
  }

  async syncManagedGuest(
    guest: ManagedCelebrationGuest,
    ownerUserId: string,
    weddingContext: {
      slug: string;
      coupleNames: string;
      categoryLabel: string;
      weddingDate: string;
      city: string;
      venue: string;
      hideVenue?: boolean;
      isArchivedOrUnavailable?: boolean;
    },
    callbacks?: RepositorySyncMetricsCallbacks
  ): Promise<void> {
    if (!hasVerifiedFirebaseClientSession() || !auth.currentUser) return;
    if (auth.currentUser.uid !== ownerUserId) return;
    const guestPath = `managedGuests/${guest.id}`;
    try {
      const invitedAttendees = getGuestInvitedAttendees(guest);
      const normalizedRsvp = normalizeGuestRsvpForDisplay(guest.rsvpStatus);
      const confirmedAttendees = Math.min(
        invitedAttendees,
        Math.max(0, Math.floor(guest.confirmedAttendees ?? (normalizedRsvp === 'attending' ? invitedAttendees : 0)))
      );
      const nowMs = Date.now();
      const createdAtMs = new Date(guest.addedAtIso).getTime() || nowMs;
      const rsvpToken = guest.rsvpToken || `rsvp_${guest.id}`;

      await setDoc(doc(db, 'managedGuests', guest.id), {
        id: guest.id,
        weddingId: guest.weddingId,
        ownerUserId,
        name: sanitizeUserText(guest.name || guest.fullName || 'Guest', 80) || 'Guest',
        mobileNumber: sanitizeUserText(guest.mobileNumber || '', 24),
        email: sanitizeUserText(guest.email || '', 120),
        groupName: sanitizeUserText(guest.groupName || guest.sideOrGroup || 'Family', 50) || 'Family',
        invitationStatus: guest.invitationStatus || 'draft_uninvited',
        rsvpStatus: normalizedRsvp,
        invitedAttendees,
        confirmedAttendees,
        assignedEvents: (guest.assignedEvents || ['Main Celebration']).slice(0, 25),
        privateNotes: sanitizeUserText(guest.privateNotes || '', 240),
        rsvpToken,
        consumedQuotaLocked: Boolean(guest.consumedQuotaLocked),
        createdAt: createdAtMs,
        updatedAt: nowMs,
      });

      // Strictly sanitized public RSVP token projection: NEVER writes mobileNumber, email, or privateNotes!
      await setDoc(doc(db, 'publicRsvpInvites', rsvpToken), {
        token: rsvpToken,
        weddingId: guest.weddingId,
        ownerUserId,
        celebrationSlug: normalizeCoupleSlug(weddingContext.slug),
        celebrationTitle: sanitizeUserText(weddingContext.coupleNames, 140),
        celebrationCategoryLabel: sanitizeUserText(weddingContext.categoryLabel, 80),
        celebrationDate: sanitizeUserText(weddingContext.weddingDate, 64),
        celebrationCity: sanitizeUserText(weddingContext.city, 80),
        celebrationVenue: weddingContext.hideVenue
          ? 'Private Family Venue'
          : sanitizeUserText(weddingContext.venue, 160),
        guestId: guest.id,
        guestDisplayName: sanitizeUserText(guest.name || guest.fullName || 'Honoured Guest', 80),
        assignedCeremonies: (guest.assignedEvents || ['Main Celebration']).slice(0, 25),
        maxAllowedAttendees: invitedAttendees,
        rsvpStatus: normalizedRsvp,
        confirmedAttendees,
        isArchivedOrUnavailable: Boolean(weddingContext.isArchivedOrUnavailable),
        updatedAt: nowMs,
      });
      callbacks?.onWrite?.(2);
    } catch (err) {
      buildStructuredFirestoreError(err, FirestoreOperationType.WRITE, guestPath);
    }
  }

  async deleteUninvitedDraftGuest(
    guestId: string,
    rsvpToken?: string,
    callbacks?: RepositorySyncMetricsCallbacks
  ): Promise<void> {
    if (!hasVerifiedFirebaseClientSession() || !auth.currentUser) return;
    try {
      await deleteDoc(doc(db, 'managedGuests', guestId));
      if (rsvpToken) {
        await deleteDoc(doc(db, 'publicRsvpInvites', rsvpToken));
      }
      callbacks?.onWrite?.(rsvpToken ? 2 : 1);
    } catch (err) {
      buildStructuredFirestoreError(err, FirestoreOperationType.DELETE, `managedGuests/${guestId}`);
    }
  }

  async syncGuestGroup(
    group: GuestGroupSpec,
    callbacks?: RepositorySyncMetricsCallbacks
  ): Promise<void> {
    if (!hasVerifiedFirebaseClientSession() || !auth.currentUser) return;
    if (auth.currentUser.uid !== group.ownerUserId) return;
    try {
      await setDoc(doc(db, 'guestGroups', group.id), {
        id: group.id,
        ownerUserId: group.ownerUserId,
        ...(group.weddingId ? { weddingId: group.weddingId } : {}),
        name: sanitizeUserText(group.name, 50),
        isDefault: Boolean(group.isDefault),
        createdAt: new Date(group.createdAtIso).getTime() || Date.now(),
      });
      callbacks?.onWrite?.(1);
    } catch (err) {
      buildStructuredFirestoreError(err, FirestoreOperationType.WRITE, `guestGroups/${group.id}`);
    }
  }

  async deleteGuestGroup(
    groupId: string,
    callbacks?: RepositorySyncMetricsCallbacks
  ): Promise<void> {
    if (!hasVerifiedFirebaseClientSession() || !auth.currentUser) return;
    try {
      await deleteDoc(doc(db, 'guestGroups', groupId));
      callbacks?.onWrite?.(1);
    } catch (err) {
      buildStructuredFirestoreError(err, FirestoreOperationType.DELETE, `guestGroups/${groupId}`);
    }
  }

  async fetchPublicRsvpInviteByToken(
    token: string,
    callbacks?: RepositorySyncMetricsCallbacks
  ): Promise<PublicGuestRsvpViewPayload | null> {
    const cleanToken = (token || '').trim();
    if (!cleanToken) return null;
    try {
      const snap = await getDoc(doc(db, 'publicRsvpInvites', cleanToken));
      callbacks?.onRead?.(1);
      if (!snap.exists()) return null;
      const d = snap.data();
      return {
        token: String(d.token || cleanToken),
        weddingId: String(d.weddingId || ''),
        celebrationSlug: String(d.celebrationSlug || ''),
        celebrationTitle: String(d.celebrationTitle || 'Celebration'),
        celebrationCategoryLabel: String(d.celebrationCategoryLabel || 'Celebration'),
        celebrationDate: String(d.celebrationDate || ''),
        celebrationCity: String(d.celebrationCity || ''),
        celebrationVenue: String(d.celebrationVenue || ''),
        guestDisplayName: String(d.guestDisplayName || 'Guest'),
        assignedCeremonies: Array.isArray(d.assignedCeremonies)
          ? d.assignedCeremonies.map(String)
          : [],
        maxAllowedAttendees: Number(d.maxAllowedAttendees || 1),
        currentRsvpStatus: normalizeGuestRsvpForDisplay(d.rsvpStatus),
        currentConfirmedAttendees: Number(d.confirmedAttendees || 0),
        isArchivedOrUnavailable: Boolean(d.isArchivedOrUnavailable),
      };
    } catch {
      return null;
    }
  }

  async submitPublicRsvpInviteByToken(params: {
    token: string;
    rsvpStatus: 'awaiting_response' | 'attending' | 'not_attending' | 'maybe';
    confirmedAttendees: number;
    callbacks?: RepositorySyncMetricsCallbacks;
  }): Promise<boolean> {
    const cleanToken = (params.token || '').trim();
    if (!cleanToken) return false;
    try {
      await updateDoc(doc(db, 'publicRsvpInvites', cleanToken), {
        rsvpStatus: params.rsvpStatus,
        confirmedAttendees: Math.max(0, Math.floor(params.confirmedAttendees)),
        updatedAt: Date.now(),
      });
      params.callbacks?.onWrite?.(1);
      return true;
    } catch {
      return false;
    }
  }
}

export const defaultCelebrationRepository: ShagunShriDataRepository =
  new StarterLocalAndFirestoreRepository();
