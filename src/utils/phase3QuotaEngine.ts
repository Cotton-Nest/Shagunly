/**
 * ShagunShri V2.0 — Phase 3: Shared Host-Level Quota, Guest, Ceremony & RSVP Engine
 *
 * Pure business logic shared by TenantContext.tsx and Phase 3 verification tests.
 * Separates celebration allowance (first-publish lifecycle) from internal ceremony
 * schedule entries (`events[]`), enforces shared host-level guest attendee limits
 * across all celebrations under one membership, blocks deletion/archive bypasses,
 * and ensures sanitized tokenized RSVP submissions never leak private contact info.
 */

import type { DemoWeddingData, WeddingEventItem } from '../data/shagunlyData';
import {
  type AccountUsageSummary,
  type ManagedCelebrationGuest,
  type MembershipUpgradePolicyConfig,
  type PublicGuestRsvpViewPayload,
  type UserMembershipSnapshot,
  DEFAULT_UPGRADE_POLICY,
  createInitialFreeShubhMembership,
  evaluateMembershipExpiry,
  generateUnguessableRsvpToken,
  getGuestInvitedAttendees,
  normalizeGuestRecord,
  normalizeGuestRsvpForDisplay,
  resolveThresholdAlert,
} from '../data/membershipArchitecture';
import { getCelebrationProfile } from '../data/celebrationProfiles';
import { buildGuestDuplicateKeys } from './guestCsvEngine';
import { normalizeCoupleSlug, sanitizeUserText } from './slugEngine';

export interface HostConsumedLedger {
  consumedDeletedInvitedAttendees: number;
  consumedArchivedOrDeletedCelebrations: number;
}

export function resolveOwnerUserIdForWedding(
  wedding: Pick<DemoWeddingData, 'id' | 'ownerUserId'> | undefined | null
): string {
  if (!wedding) return 'user_default';
  return wedding.ownerUserId || `user_${wedding.id || 'default'}`;
}

export function resolveHostMembershipSnapshot(params: {
  ownerUserId: string;
  weddings: DemoWeddingData[];
  userMemberships: Record<string, UserMembershipSnapshot>;
}): UserMembershipSnapshot {
  const hostWeddings = params.weddings.filter(
    (w) => resolveOwnerUserIdForWedding(w) === params.ownerUserId
  );
  const hostSnapshots = hostWeddings
    .map((w) => (w.id ? params.userMemberships[w.id] : undefined))
    .filter((m): m is UserMembershipSnapshot => Boolean(m));

  // Also check any membership record keyed by ownerUserId directly
  const ownerMatched = Object.values(params.userMemberships).filter(
    (m) => m.ownerUserId === params.ownerUserId
  );
  const allCandidates = [...hostSnapshots, ...ownerMatched];

  if (allCandidates.length > 0) {
    // Pick highest tier / most recently updated active membership for the host account
    const sorted = [...allCandidates].sort((a, b) => {
      if (b.tierOrder !== a.tierOrder) return b.tierOrder - a.tierOrder;
      return (
        new Date(b.updatedAtIso || 0).getTime() - new Date(a.updatedAtIso || 0).getTime()
      );
    });
    const best = sorted[0];
    return {
      ...best,
      planSlug: best.planSlug || best.planId,
      baseAllowedGuests: best.baseAllowedGuests ?? best.baseGuestLimit,
      addOnGuests: best.addOnGuests ?? best.addOnGuestsAllowance,
      totalAllowedGuests: best.totalAllowedGuests ?? best.totalGuestAllowance,
      baseAllowedEvents: best.baseAllowedEvents ?? best.baseEventLimit,
      addOnEvents: best.addOnEvents ?? best.addOnEventsAllowance,
      totalAllowedEvents: best.totalAllowedEvents ?? best.totalEventAllowance,
    };
  }

  const primary = hostWeddings[0];
  return createInitialFreeShubhMembership(
    primary?.id || params.ownerUserId,
    params.ownerUserId,
    primary?.ownerEmail || 'host@shagunshri.in',
    primary?.coupleNames || 'Celebration Host'
  );
}

export function hasCelebrationConsumedAllowance(w: DemoWeddingData): boolean {
  if (w.hasConsumedCelebrationAllowance !== undefined) {
    return Boolean(
      w.hasConsumedCelebrationAllowance ||
        w.firstPublishedAtIso ||
        w.publicationStatus === 'published'
    );
  }
  if (w.firstPublishedAtIso) return true;
  if (
    w.publicationStatus === 'published' ||
    w.publicationStatus === 'unpublished' ||
    w.publicationStatus === 'suspended'
  ) {
    return true;
  }
  return false;
}

export function computeHostAccountUsageSummary(params: {
  ownerUserId: string;
  weddings: DemoWeddingData[];
  userMemberships: Record<string, UserMembershipSnapshot>;
  consumedLedgerByOwner?: Record<string, HostConsumedLedger>;
  upgradePolicy?: MembershipUpgradePolicyConfig;
}): {
  membership: UserMembershipSnapshot;
  summary: AccountUsageSummary;
  hostWeddings: DemoWeddingData[];
} {
  const policy = params.upgradePolicy || DEFAULT_UPGRADE_POLICY;
  const membership = resolveHostMembershipSnapshot({
    ownerUserId: params.ownerUserId,
    weddings: params.weddings,
    userMemberships: params.userMemberships,
  });

  const hostWeddings = params.weddings.filter(
    (w) => resolveOwnerUserIdForWedding(w) === params.ownerUserId
  );
  const ledger = params.consumedLedgerByOwner?.[params.ownerUserId] || {
    consumedDeletedInvitedAttendees: 0,
    consumedArchivedOrDeletedCelebrations: 0,
  };

  // Shared guest allowance across ALL celebrations under this host membership (counting invitedAttendees)
  let activeGuestsAttendees = 0;
  for (const w of hostWeddings) {
    for (const g of w.managedGuests || []) {
      activeGuestsAttendees += getGuestInvitedAttendees(g);
    }
  }
  const guestsUsed = activeGuestsAttendees + Math.max(0, ledger.consumedDeletedInvitedAttendees || 0);
  const totalGuestAllowance = Math.max(
    1,
    membership.totalGuestAllowance ?? membership.totalAllowedGuests ?? membership.baseGuestLimit
  );
  const guestsRemaining = Math.max(0, totalGuestAllowance - guestsUsed);

  // Independent celebration allowance (consumed on first publish; internal events[] do NOT consume it)
  let publishedConsumedCount = 0;
  let activePublishedCount = 0;
  let archivedCount = 0;
  let draftsCount = 0;

  for (const w of hostWeddings) {
    if (hasCelebrationConsumedAllowance(w)) {
      publishedConsumedCount += 1;
    } else if (w.publicationStatus === 'draft') {
      draftsCount += 1;
    }

    if (w.archivedAtIso || w.publicationStatus === 'unpublished') {
      archivedCount += 1;
    } else if (w.publicationStatus === 'published') {
      activePublishedCount += 1;
    }
  }

  const celebrationsUsed =
    publishedConsumedCount + Math.max(0, ledger.consumedArchivedOrDeletedCelebrations || 0);
  const totalCelebrationAllowance = Math.max(
    0,
    membership.totalEventAllowance ?? membership.totalAllowedEvents ?? membership.baseEventLimit
  );
  const celebrationsRemaining = Math.max(0, totalCelebrationAllowance - celebrationsUsed);

  const expiry = evaluateMembershipExpiry(membership);
  const thresholds = policy.usageNotificationThresholds || [80, 90, 100];

  const guestUtilizationPct = Math.min(100, Math.round((guestsUsed / totalGuestAllowance) * 100));
  const celebrationUtilizationPct =
    totalCelebrationAllowance > 0
      ? Math.min(100, Math.round((celebrationsUsed / totalCelebrationAllowance) * 100))
      : 0;

  const summary: AccountUsageSummary = {
    ownerUserId: params.ownerUserId,
    activeMembershipName: membership.planName,
    planId: membership.planId,
    tierOrder: membership.tierOrder,
    planVersion: membership.planVersion,
    status: membership.status,
    totalGuestAllowance,
    guestsUsed,
    guestsRemaining,
    guestUtilizationPct,
    guestAlertThreshold: resolveThresholdAlert(guestsUsed, totalGuestAllowance, thresholds),
    totalCelebrationAllowance,
    celebrationsUsed,
    celebrationsRemaining,
    celebrationUtilizationPct,
    celebrationAlertThreshold: resolveThresholdAlert(
      celebrationsUsed,
      totalCelebrationAllowance,
      thresholds
    ),
    activePublishedCelebrationsCount: activePublishedCount,
    archivedCelebrationsCount: archivedCount,
    draftCelebrationsCount: draftsCount,
    draftCelebrationsLimit: Math.max(1, policy.draftCelebrationsLimit || 3),
    scheduleEntriesLimit: Math.max(1, policy.scheduleEntriesPerCelebrationLimit || 20),
    purchasedAddOnsCount: membership.purchasedAddOns?.length || 0,
    purchasedAddOnGuests: membership.addOnGuestsAllowance || 0,
    purchasedAddOnCelebrations: membership.addOnEventsAllowance || 0,
    purchasedAddOnValidityDays: membership.addOnValidityDays || 0,
    activationDateIso: membership.purchasedAtIso,
    expiryDateIso: membership.expiresAtIso,
    remainingValidityDays: expiry.daysRemaining,
    isExpired: expiry.isExpired,
    isApproachingExpiry: expiry.isApproachingExpiry,
    consumedDeletedInvitedAttendees: ledger.consumedDeletedInvitedAttendees || 0,
    updatedAtIso: new Date().toISOString(),
  };

  return { membership, summary, hostWeddings };
}

export function validateNewCelebrationDraftOrPublish(params: {
  ownerUserId: string;
  targetStatus: 'draft' | 'published';
  weddings: DemoWeddingData[];
  userMemberships: Record<string, UserMembershipSnapshot>;
  consumedLedgerByOwner?: Record<string, HostConsumedLedger>;
  upgradePolicy?: MembershipUpgradePolicyConfig;
}): { allowed: boolean; error?: string; summary: AccountUsageSummary } {
  const { summary } = computeHostAccountUsageSummary(params);
  if (summary.isExpired) {
    return {
      allowed: false,
      error:
        'Your membership validity period has expired. Please extend validity or upgrade to create or publish new celebrations.',
      summary,
    };
  }
  if (params.targetStatus === 'draft') {
    if (summary.draftCelebrationsCount >= summary.draftCelebrationsLimit) {
      return {
        allowed: false,
        error: `Draft celebration limit reached (${summary.draftCelebrationsCount}/${summary.draftCelebrationsLimit} unpublished drafts). Publish or remove an existing draft first.`,
        summary,
      };
    }
    return { allowed: true, summary };
  }
  if (summary.totalCelebrationAllowance <= 0) {
    return {
      allowed: false,
      error: `Free ${summary.activeMembershipName} accounts include 0 Website Publication Credits. Save your celebration as a private draft and upgrade to Samriddhi (₹499) or higher to publish publicly.`,
      summary,
    };
  }
  if (summary.celebrationsUsed >= summary.totalCelebrationAllowance) {
    return {
      allowed: false,
      error: `Website Publication Credits exhausted (${summary.celebrationsUsed}/${summary.totalCelebrationAllowance} used under ${summary.activeMembershipName}). Purchase Additional Website Credits or upgrade your membership to publish another celebration website.`,
      summary,
    };
  }
  return { allowed: true, summary };
}

export function validateScheduleEntryAdd(params: {
  wedding: DemoWeddingData;
  upgradePolicy?: MembershipUpgradePolicyConfig;
}): { allowed: boolean; error?: string; limit: number } {
  const limit = Math.max(1, params.upgradePolicy?.scheduleEntriesPerCelebrationLimit || 20);
  const currentCount = params.wedding.events?.length || 0;
  if (currentCount >= limit) {
    return {
      allowed: false,
      limit,
      error: `Schedule entry limit reached (${currentCount}/${limit} ceremonies in this celebration).`,
    };
  }
  return { allowed: true, limit };
}

export function findDuplicateGuestInCelebration(
  existingGuests: ManagedCelebrationGuest[],
  candidate: {
    idToIgnore?: string;
    name?: string;
    mobileNumber?: string;
    email?: string;
    phoneOrEmail?: string;
    groupName?: string;
  }
): ManagedCelebrationGuest | null {
  const candKeys = new Set(
    buildGuestDuplicateKeys({
      name: candidate.name,
      mobileNumber: candidate.mobileNumber,
      email: candidate.email,
      phoneOrEmail: candidate.phoneOrEmail,
      groupName: candidate.groupName,
    })
  );
  if (candKeys.size === 0) return null;

  for (const g of existingGuests) {
    if (candidate.idToIgnore && g.id === candidate.idToIgnore) continue;
    const keys = buildGuestDuplicateKeys({
      name: g.name || g.fullName,
      mobileNumber: g.mobileNumber,
      email: g.email,
      phoneOrEmail: g.phoneOrEmail,
      groupName: g.groupName || g.sideOrGroup,
    });
    if (keys.some((k) => candKeys.has(k))) {
      return g;
    }
  }
  return null;
}

export function validateAndBuildNewGuestRecord(params: {
  weddingId: string;
  weddings: DemoWeddingData[];
  userMemberships: Record<string, UserMembershipSnapshot>;
  consumedLedgerByOwner?: Record<string, HostConsumedLedger>;
  upgradePolicy?: MembershipUpgradePolicyConfig;
  input: {
    name: string;
    mobileNumber?: string;
    email?: string;
    phoneOrEmail?: string;
    groupName?: string;
    invitedAttendees?: number;
    assignedEvents?: string[];
    invitationStatus?: ManagedCelebrationGuest['invitationStatus'];
    rsvpStatus?: ManagedCelebrationGuest['rsvpStatus'];
    privateNotes?: string;
  };
}): { success: boolean; error?: string; guest?: ManagedCelebrationGuest; summary?: AccountUsageSummary } {
  const targetWedding = params.weddings.find((w) => w.id === params.weddingId);
  if (!targetWedding) {
    return { success: false, error: 'Target celebration not found.' };
  }
  const ownerUserId = resolveOwnerUserIdForWedding(targetWedding);
  const { membership, summary } = computeHostAccountUsageSummary({
    ownerUserId,
    weddings: params.weddings,
    userMemberships: params.userMemberships,
    consumedLedgerByOwner: params.consumedLedgerByOwner,
    upgradePolicy: params.upgradePolicy,
  });

  if (summary.isExpired) {
    return {
      success: false,
      error:
        'Your membership validity period has expired. Please extend validity or upgrade to invite guests.',
      summary,
    };
  }

  const minTier = params.upgradePolicy?.guestCrudMinTier ?? 0;
  if (membership.tierOrder < minTier) {
    return {
      success: false,
      error: `Guest management requires membership tier ${minTier} or higher.`,
      summary,
    };
  }

  const cleanName = sanitizeUserText(params.input.name || '', 80);
  if (!cleanName || cleanName.length < 2) {
    return { success: false, error: 'Guest name must be at least 2 characters.', summary };
  }

  const invitedAttendees = Math.max(
    1,
    Math.min(50, Math.floor(Number(params.input.invitedAttendees) || 1))
  );

  if (summary.guestsUsed + invitedAttendees > summary.totalGuestAllowance) {
    return {
      success: false,
      error: `Adding ${invitedAttendees} attendee(s) exceeds your shared ${membership.planName} guest allowance (${summary.guestsUsed}/${summary.totalGuestAllowance} used, ${summary.guestsRemaining} remaining). Upgrade or add a Guest Pack to invite more guests.`,
      summary,
    };
  }

  const rawContact = (params.input.phoneOrEmail || '').trim();
  const cleanMobile = sanitizeUserText(
    params.input.mobileNumber ?? (rawContact && !rawContact.includes('@') ? rawContact : ''),
    24
  );
  const cleanEmail = sanitizeUserText(
    params.input.email ?? (rawContact && rawContact.includes('@') ? rawContact : ''),
    120
  );
  const cleanGroup = sanitizeUserText(params.input.groupName || 'Family', 50) || 'Family';

  if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { success: false, error: 'Please enter a valid email address.', summary };
  }

  const existingGuests = targetWedding.managedGuests || [];
  const duplicate = findDuplicateGuestInCelebration(existingGuests, {
    name: cleanName,
    mobileNumber: cleanMobile,
    email: cleanEmail,
    groupName: cleanGroup,
  });
  if (duplicate) {
    return {
      success: false,
      error: `Duplicate guest detected: "${duplicate.name || duplicate.fullName}" already exists in this celebration with matching contact/name details.`,
      summary,
    };
  }

  const invStatus = params.input.invitationStatus || 'link_generated';
  const normRsvp = normalizeGuestRsvpForDisplay(params.input.rsvpStatus || 'awaiting_response');
  const assignedEvents =
    params.input.assignedEvents && params.input.assignedEvents.length > 0
      ? params.input.assignedEvents.map((e) => sanitizeUserText(e, 80)).filter(Boolean)
      : ['Main Celebration'];

  const guest = normalizeGuestRecord(
    {
      id: `gst_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      weddingId: params.weddingId,
      ownerUserId,
      name: cleanName,
      fullName: cleanName,
      mobileNumber: cleanMobile,
      email: cleanEmail,
      phoneOrEmail: cleanMobile || cleanEmail,
      groupName: cleanGroup,
      sideOrGroup: cleanGroup,
      invitationStatus: invStatus,
      rsvpStatus: normRsvp,
      guestCount: invitedAttendees,
      invitedAttendees,
      confirmedAttendees: normRsvp === 'attending' ? invitedAttendees : 0,
      assignedEvents,
      invitedEvents: assignedEvents,
      privateNotes: sanitizeUserText(params.input.privateNotes || '', 240),
      rsvpToken: generateUnguessableRsvpToken(),
      consumedQuotaLocked: invStatus !== 'draft_uninvited' || normRsvp !== 'awaiting_response',
      addedAtIso: new Date().toISOString(),
    },
    ownerUserId
  );

  return { success: true, guest, summary };
}

export function computeGuestRsvpAnalytics(
  guests: ManagedCelebrationGuest[],
  ceremonies: WeddingEventItem[]
): {
  totalGuestCards: number;
  totalInvitedAttendees: number;
  confirmedAttendeesCount: number;
  declinedAttendeesCount: number;
  maybeAttendeesCount: number;
  awaitingAttendeesCount: number;
  byGroup: Array<{ groupName: string; invitedAttendees: number; attendingAttendees: number; cardsCount: number }>;
  byCeremony: Array<{ ceremonyTitle: string; invitedAttendees: number; attendingAttendees: number }>;
} {
  let totalInvitedAttendees = 0;
  let confirmedAttendeesCount = 0;
  let declinedAttendeesCount = 0;
  let maybeAttendeesCount = 0;
  let awaitingAttendeesCount = 0;

  const groupMap = new Map<string, { invitedAttendees: number; attendingAttendees: number; cardsCount: number }>();
  const ceremonyMap = new Map<string, { invitedAttendees: number; attendingAttendees: number }>();

  for (const ev of ceremonies) {
    ceremonyMap.set(ev.title, { invitedAttendees: 0, attendingAttendees: 0 });
  }

  for (const raw of guests) {
    const g = normalizeGuestRecord(raw);
    const invited = getGuestInvitedAttendees(g);
    const rsvp = normalizeGuestRsvpForDisplay(g.rsvpStatus);
    const confirmed =
      rsvp === 'attending'
        ? Math.min(invited, Math.max(1, g.confirmedAttendees ?? invited))
        : 0;

    totalInvitedAttendees += invited;
    if (rsvp === 'attending') {
      confirmedAttendeesCount += confirmed;
    } else if (rsvp === 'not_attending') {
      declinedAttendeesCount += invited;
    } else if (rsvp === 'maybe') {
      maybeAttendeesCount += invited;
    } else {
      awaitingAttendeesCount += invited;
    }

    const grp = g.groupName || g.sideOrGroup || 'Other';
    const prevGrp = groupMap.get(grp) || { invitedAttendees: 0, attendingAttendees: 0, cardsCount: 0 };
    groupMap.set(grp, {
      invitedAttendees: prevGrp.invitedAttendees + invited,
      attendingAttendees: prevGrp.attendingAttendees + confirmed,
      cardsCount: prevGrp.cardsCount + 1,
    });

    for (const cTitle of g.assignedEvents || ['Main Celebration']) {
      const prevCer = ceremonyMap.get(cTitle) || { invitedAttendees: 0, attendingAttendees: 0 };
      ceremonyMap.set(cTitle, {
        invitedAttendees: prevCer.invitedAttendees + invited,
        attendingAttendees: prevCer.attendingAttendees + confirmed,
      });
    }
  }

  return {
    totalGuestCards: guests.length,
    totalInvitedAttendees,
    confirmedAttendeesCount,
    declinedAttendeesCount,
    maybeAttendeesCount,
    awaitingAttendeesCount,
    byGroup: Array.from(groupMap.entries()).map(([groupName, stats]) => ({
      groupName,
      ...stats,
    })),
    byCeremony: Array.from(ceremonyMap.entries()).map(([ceremonyTitle, stats]) => ({
      ceremonyTitle,
      ...stats,
    })),
  };
}

export function buildSanitizedPublicRsvpPayload(
  weddings: DemoWeddingData[],
  token: string
): PublicGuestRsvpViewPayload | null {
  const cleanToken = (token || '').trim();
  if (!cleanToken) return null;
  for (const w of weddings) {
    const found = (w.managedGuests || []).find((g) => g.rsvpToken === cleanToken);
    if (found) {
      const normalized = normalizeGuestRecord(found);
      const profile = getCelebrationProfile(w.celebrationCategory);
      const maxAllowed = getGuestInvitedAttendees(normalized);
      const rsvp = normalizeGuestRsvpForDisplay(normalized.rsvpStatus);
      const assignedTitles =
        normalized.assignedEvents && normalized.assignedEvents.length > 0
          ? normalized.assignedEvents
          : ['Main Celebration'];
      const assignedSet = new Set(assignedTitles.map((t) => t.toLowerCase().trim()));
      const assignedCeremonyDetails = (w.events || [])
        .filter((ev) => assignedSet.has(ev.title.toLowerCase().trim()))
        .map((ev) => ({
          title: ev.title,
          date: ev.date,
          time: ev.time,
          venue: w.privacy?.hideVenue ? 'Private Family Venue' : ev.venue,
          dressCode: ev.dressCode,
        }));
      const guestDisplayName = normalized.name || normalized.fullName || 'Honoured Guest';
      // STRICT PII FILTER: Only return celebration summary, guest display name, assigned ceremonies, and RSVP headcount cap!
      // NEVER return mobileNumber, email, phoneOrEmail, privateNotes, or other guests!
      return {
        token: cleanToken,
        weddingId: w.id || '',
        celebrationSlug: normalizeCoupleSlug(w.slug),
        celebrationTitle: w.coupleNames,
        celebrationCategoryLabel: profile.title,
        celebrationDate: w.weddingDate,
        celebrationCity: w.city,
        celebrationVenue: w.privacy?.hideVenue ? 'Private Family Venue' : w.venue,
        guestDisplayName,
        assignedCeremonies: assignedTitles,
        assignedCeremonyDetails,
        personalizedInvitationMessage:
          w.welcomeNote ||
          `With joyful hearts, we invite ${guestDisplayName} to join us and bless ${w.coupleNames}.`,
        defaultLanguage: w.themeConfig?.defaultLanguage || 'en',
        allowGuestLanguageSwitch: w.themeConfig?.allowGuestLanguageSwitch ?? true,
        countdownTimezone: w.themeConfig?.countdownTimezone || 'Asia/Kolkata',
        isPostCelebrationRsvpClosed: Boolean(
          w.themeConfig?.postCelebrationMode?.enabled &&
            w.themeConfig?.postCelebrationMode?.closeRsvp
        ),
        maxAllowedAttendees: maxAllowed,
        currentRsvpStatus: rsvp,
        currentConfirmedAttendees:
          rsvp === 'attending'
            ? Math.min(maxAllowed, Math.max(1, normalized.confirmedAttendees ?? maxAllowed))
            : 0,
        respondedAtIso: normalized.rsvpRespondedAtIso,
        isArchivedOrUnavailable:
          Boolean(w.archivedAtIso) ||
          w.publicationStatus === 'unpublished' ||
          w.publicationStatus === 'suspended',
      };
    }
  }
  return null;
}

export function buildGuestSpecificRsvpUrl(token: string, origin?: string): string {
  const base =
    origin ||
    (typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://shagunshri.in');
  return `${base}/rsvp/${encodeURIComponent(token)}`;
}
