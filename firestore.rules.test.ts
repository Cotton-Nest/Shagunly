/**
 * ShagunShri — Executable Firestore Security Rules Test Suite
 *
 * Run against Firebase Local Emulator Suite (requires Java 11+ & firebase-tools):
 *   npx firebase emulators:exec --only firestore "npx tsx --test firestore.rules.test.ts"
 */
import fs from 'node:fs';
import path from 'node:path';
import { before, after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc } from 'firebase/firestore';

const PROJECT_ID = 'gen-lang-client-0838797128';
let testEnv: RulesTestEnvironment;

describe('ShagunShri Hardened Firestore Security Rules', () => {
  before(async () => {
    const rules = fs.readFileSync(path.join(process.cwd(), 'firestore.rules'), 'utf8');
    testEnv = await initializeTestEnvironment({
      projectId: PROJECT_ID,
      firestore: {
        rules,
        host: '127.0.0.1',
        port: 8080,
      },
    });

    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, 'users', 'hostA'), {
        id: 'hostA',
        email: 'hosta@example.com',
        role: 'wedding_owner',
        accountStatus: 'active',
        createdAt: 1700000000000,
      });
      await setDoc(doc(db, 'weddings', 'wedA'), {
        id: 'wedA',
        ownerUserId: 'hostA',
        slug: 'aarav-ananya',
        coupleNames: 'Aarav & Ananya',
        publicationStatus: 'published',
        visibility: 'public',
        createdAt: 1700000000000,
      });
      await setDoc(doc(db, 'weddings', 'wedB'), {
        id: 'wedB',
        ownerUserId: 'hostB',
        slug: 'rahul-priya',
        coupleNames: 'Rahul & Priya',
        publicationStatus: 'published',
        visibility: 'public',
        createdAt: 1700000000000,
      });
      await setDoc(doc(db, 'userMemberships', 'wedA'), {
        id: 'wedA',
        weddingId: 'wedA',
        ownerUserId: 'hostA',
        planId: 'shubh',
        planSlug: 'shubh',
        planName: 'Shubh',
        planVersion: 1,
        status: 'active',
        isComplimentary: false,
        baseAllowedGuests: 5,
        addOnGuests: 0,
        totalAllowedGuests: 5,
        baseAllowedEvents: 1,
        addOnEvents: 0,
        totalAllowedEvents: 1,
        baseValidityDays: 15,
        addOnValidityDays: 0,
        totalValidityDays: 15,
        wishlistItemsLimit: 3,
        removePlatformBranding: false,
        totalPaidPaise: 0,
      });
      await setDoc(doc(db, 'secureQrConfigs', 'wedA'), {
        weddingId: 'wedA',
        ownerUserId: 'hostA',
        lockStatus: 'locked_active',
        giftingFrozen: false,
        activeRecipientName: 'Aarav & Ananya',
        activeUpiId: 'aarav.ananya@okicici',
        activeVersion: 1,
        activeConfigHash: 'hash_v1',
        updatedAt: 1700000000000,
      });
      await setDoc(doc(db, 'secureQrConfigs', 'wedFrozen'), {
        weddingId: 'wedFrozen',
        ownerUserId: 'hostA',
        lockStatus: 'emergency_frozen',
        giftingFrozen: true,
        activeRecipientName: 'Aarav & Ananya',
        activeUpiId: 'aarav.ananya@okicici',
        activeVersion: 1,
        activeConfigHash: 'hash_v1',
        updatedAt: 1700000000000,
      });
      await setDoc(doc(db, 'otpChallenges', 'chal_1'), {
        challengeId: 'chal_1',
        weddingId: 'wedA',
        hmacDigestHex: 'deadbeef',
        expiresAtMs: 1800000000000,
      });
      await setDoc(doc(db, 'otpRateLimits', 'acct:hosta'), {
        rateKey: 'acct:hosta',
        updatedAtMs: 1700000000000,
      });
      await setDoc(doc(db, 'securitySecrets', 'otp_hmac'), {
        id: 'otp_hmac',
        updatedAtMs: 1700000000000,
      });
      await setDoc(doc(db, 'securityAuditLogs', 'log_1'), {
        id: 'log_1',
        weddingId: 'wedA',
        ownerUserId: 'hostA',
        actorEmail: 'hosta@example.com',
        actorRole: 'wedding_owner',
        eventType: 'INITIAL_QR_LOCKED',
        summary: 'Locked initial QR',
        createdAt: 1700000000000,
      });
    });
  });

  after(async () => {
    if (testEnv) {
      await testEnv.cleanup();
    }
  });

  it('denies unauthenticated access to private users and weddings', async () => {
    const anonDb = testEnv.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(anonDb, 'users', 'hostA')));
    await assertFails(getDoc(doc(anonDb, 'weddings', 'wedA')));
    await assertFails(getDoc(doc(anonDb, 'userMemberships', 'wedA')));
  });

  it('blocks Host A from reading or modifying Host B private weddings and QR state', async () => {
    const hostADb = testEnv
      .authenticatedContext('hostA', { email: 'hosta@example.com', email_verified: true })
      .firestore();

    await assertSucceeds(getDoc(doc(hostADb, 'weddings', 'wedA')));
    await assertFails(getDoc(doc(hostADb, 'weddings', 'wedB')));
    await assertFails(updateDoc(doc(hostADb, 'weddings', 'wedB'), { coupleNames: 'Hacked' }));
    await assertFails(getDoc(doc(hostADb, 'userMemberships', 'wedB')));
  });

  it('prevents hosts from escalating membership limits or extending validity', async () => {
    const hostADb = testEnv
      .authenticatedContext('hostA', { email: 'hosta@example.com', email_verified: true })
      .firestore();

    await assertFails(
      updateDoc(doc(hostADb, 'userMemberships', 'wedA'), {
        totalAllowedGuests: 9999,
        totalAllowedEvents: 99,
        totalValidityDays: 9999,
      })
    );
  });

  it('prevents hosts from creating non-free memberships or modifying plan pricing', async () => {
    const hostADb = testEnv
      .authenticatedContext('hostA', { email: 'hosta@example.com', email_verified: true })
      .firestore();

    await assertFails(
      setDoc(doc(hostADb, 'userMemberships', 'wedNew'), {
        id: 'wedNew',
        weddingId: 'wedA',
        ownerUserId: 'hostA',
        planId: 'shahi',
        planSlug: 'shahi',
        planName: 'Shahi',
        planVersion: 1,
        status: 'active',
        isComplimentary: false,
        baseAllowedGuests: 5000,
        addOnGuests: 0,
        totalAllowedGuests: 5000,
        baseAllowedEvents: 25,
        addOnEvents: 0,
        totalAllowedEvents: 25,
        baseValidityDays: 365,
        addOnValidityDays: 0,
        totalValidityDays: 365,
        wishlistItemsLimit: 100,
        removePlatformBranding: true,
        totalPaidPaise: 0,
      })
    );

    await assertFails(
      setDoc(doc(hostADb, 'membershipPlans', 'shahi'), {
        id: 'shahi',
        slug: 'shahi',
        name: 'Free Shahi',
        version: 2,
        isActive: true,
        pricePaise: 0,
        allowedGuests: 5000,
        allowedEvents: 25,
        validityDays: 365,
        wishlistItemsLimit: 100,
      })
    );
  });

  it('prevents users from self-elevating to platform_owner or platform_admin', async () => {
    const attackerDb = testEnv
      .authenticatedContext('attacker', { email: 'attacker@example.com', email_verified: true })
      .firestore();

    await assertFails(
      setDoc(doc(attackerDb, 'users', 'attacker'), {
        id: 'attacker',
        email: 'attacker@example.com',
        role: 'platform_owner',
        accountStatus: 'active',
        createdAt: 1700000000000,
      })
    );

    await assertFails(
      setDoc(doc(attackerDb, 'admins', 'attacker'), {
        id: 'attacker',
        email: 'attacker@example.com',
        role: 'platform_owner',
        createdAt: 1700000000000,
      })
    );
  });

  it('denies all client-side writes to secureQrConfigs, securityAuditLogs, otpChallenges, otpRateLimits, securitySecrets', async () => {
    const hostADb = testEnv
      .authenticatedContext('hostA', { email: 'hosta@example.com', email_verified: true })
      .firestore();
    const adminDb = testEnv
      .authenticatedContext('admin_uid', {
        email: 'adityaa.451485@gmail.com',
        email_verified: true,
      })
      .firestore();

    // secureQrConfigs must fail client writes even for owner or admin
    await assertFails(
      updateDoc(doc(hostADb, 'secureQrConfigs', 'wedA'), {
        activeUpiId: 'hijacked@okaxis',
      })
    );
    await assertFails(
      updateDoc(doc(adminDb, 'secureQrConfigs', 'wedA'), {
        activeUpiId: 'admin.hijack@okaxis',
      })
    );

    // Frozen QR config must not be readable by unauthenticated guests
    const anonDb = testEnv.unauthenticatedContext().firestore();
    await assertSucceeds(getDoc(doc(anonDb, 'secureQrConfigs', 'wedA')));
    await assertFails(getDoc(doc(anonDb, 'secureQrConfigs', 'wedFrozen')));

    // Client writes to protected security audit logs must fail
    await assertFails(
      setDoc(doc(hostADb, 'securityAuditLogs', 'log_forged'), {
        id: 'log_forged',
        weddingId: 'wedA',
        ownerUserId: 'hostA',
        actorEmail: 'hosta@example.com',
        actorRole: 'wedding_owner',
        eventType: 'FORGED',
        summary: 'Should fail',
        createdAt: 1700000000000,
      })
    );
    await assertFails(deleteDoc(doc(hostADb, 'securityAuditLogs', 'log_1')));

    // Client reads/writes to OTP challenges, rate limits, and secrets must fail for all users
    for (const db of [anonDb, hostADb, adminDb]) {
      await assertFails(getDoc(doc(db, 'otpChallenges', 'chal_1')));
      await assertFails(setDoc(doc(db, 'otpChallenges', 'chal_2'), { test: true }));
      await assertFails(getDoc(doc(db, 'otpRateLimits', 'acct:hosta')));
      await assertFails(setDoc(doc(db, 'otpRateLimits', 'acct:hosta'), { count: 0 }));
      await assertFails(getDoc(doc(db, 'securitySecrets', 'otp_hmac')));
      await assertFails(setDoc(doc(db, 'securitySecrets', 'otp_hmac'), { val: 'x' }));
    }
  });

  it('forbids ordinary wedding edits from writing recipientUpiId or livePaymentsEnabled == true', async () => {
    const hostADb = testEnv
      .authenticatedContext('hostA', { email: 'hosta@example.com', email_verified: true })
      .firestore();
    const adminDb = testEnv
      .authenticatedContext('admin_uid', {
        email: 'adityaa.451485@gmail.com',
        email_verified: true,
      })
      .firestore();

    await assertSucceeds(
      updateDoc(doc(hostADb, 'weddings', 'wedA'), {
        celebrationCategory: 'housewarming',
        honoreeRoleLabel: 'New Home Hosts',
      })
    );

    await assertFails(
      updateDoc(doc(hostADb, 'weddings', 'wedA'), {
        recipientUpiId: 'attacker@okicici',
      } as Record<string, unknown>)
    );

    await assertFails(
      setDoc(doc(adminDb, 'platformSettings', 'global_platform_settings'), {
        id: 'global_platform_settings',
        maintenanceMode: false,
        registrationEnabled: true,
        livePaymentsEnabled: true,
      })
    );

    // emailQuotaMetrics must reject all client writes even by admin
    await assertFails(
      setDoc(doc(adminDb, 'emailQuotaMetrics', 'resend_daily'), {
        id: 'resend_daily',
        dailySent: 0,
        monthlySent: 0,
        updatedAtMs: 1700000000000,
      })
    );

    // Cross-tenant weddingCards read/write must fail
    await assertFails(
      setDoc(doc(hostADb, 'weddingCards', 'card_forged_b'), {
        id: 'card_forged_b',
        cardSlug: 'rahul-priya-card',
        weddingId: 'wedB',
        ownerUserId: 'hostB',
        weddingSlug: 'rahul-priya',
        cardTitle: 'Forged Card',
        templateId: 'royal-marigold',
        formatId: 'portrait_1080_1920',
        cardMode: 'single',
        status: 'draft',
        coupleNamesDisplay: 'Hacked',
        personalisedWebsiteUrl: 'https://shagunshri.in/w/rahul-priya',
        createdAt: 1700000000000,
      })
    );

    // Contributions are strictly immutable after creation
    await assertFails(
      updateDoc(doc(hostADb, 'contributions', 'contrib_1'), {
        giftAmountPaise: 99999900,
        paymentStatus: 'succeeded',
      })
    );
    await assertFails(deleteDoc(doc(adminDb, 'contributions', 'contrib_1')));
    assert.ok(true);
  });

  it('enforces Phase 3 guest privacy, quota non-bypass, and sanitized public RSVP headcount caps', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, 'managedGuests', 'gst_locked_a'), {
        id: 'gst_locked_a',
        weddingId: 'wedA',
        ownerUserId: 'hostA',
        name: 'Asha Mehta',
        mobileNumber: '+91 98200 11111',
        email: 'asha@example.com',
        groupName: 'Family',
        invitationStatus: 'link_generated',
        rsvpStatus: 'awaiting_response',
        invitedAttendees: 3,
        confirmedAttendees: 0,
        assignedEvents: ['Main Celebration'],
        privateNotes: 'VIP family elder',
        rsvpToken: 'rsvp_token_asha_0001',
        consumedQuotaLocked: true,
        createdAt: 1700000000000,
        updatedAt: 1700000000000,
      });
      await setDoc(doc(db, 'accountUsageSummaries', 'hostA'), {
        ownerUserId: 'hostA',
        activeMembershipName: 'Shubh',
        planId: 'shubh',
        totalGuestAllowance: 5,
        guestsUsed: 3,
        totalCelebrationAllowance: 1,
        celebrationsUsed: 1,
        consumedDeletedInvitedAttendees: 0,
        updatedAt: 1700000000000,
      });
      await setDoc(doc(db, 'publicRsvpInvites', 'rsvp_token_asha_0001'), {
        token: 'rsvp_token_asha_0001',
        weddingId: 'wedA',
        ownerUserId: 'hostA',
        celebrationSlug: 'aarav-ananya',
        celebrationTitle: 'Aarav & Ananya',
        celebrationCategoryLabel: 'Wedding',
        celebrationDate: '18 December 2027',
        celebrationCity: 'Udaipur',
        celebrationVenue: 'Heritage Palace',
        guestId: 'gst_locked_a',
        guestDisplayName: 'Asha Mehta',
        assignedCeremonies: ['Main Celebration'],
        maxAllowedAttendees: 3,
        rsvpStatus: 'awaiting_response',
        confirmedAttendees: 0,
        isArchivedOrUnavailable: false,
        updatedAt: 1700000000000,
      });
    });

    const anonDb = testEnv.unauthenticatedContext().firestore();
    const hostADb = testEnv
      .authenticatedContext('hostA', { email: 'hosta@example.com', email_verified: true })
      .firestore();
    const hostBDb = testEnv
      .authenticatedContext('hostB', { email: 'hostb@example.com', email_verified: true })
      .firestore();

    // Unauthenticated & Host B cannot read Host A's private guest record
    await assertFails(getDoc(doc(anonDb, 'managedGuests', 'gst_locked_a')));
    await assertFails(getDoc(doc(hostBDb, 'managedGuests', 'gst_locked_a')));
    await assertSucceeds(getDoc(doc(hostADb, 'managedGuests', 'gst_locked_a')));

    // Host A cannot delete a previously invited (quota-locked) guest or unlock quota
    await assertFails(deleteDoc(doc(hostADb, 'managedGuests', 'gst_locked_a')));
    await assertFails(
      updateDoc(doc(hostADb, 'managedGuests', 'gst_locked_a'), {
        consumedQuotaLocked: false,
      })
    );

    // Host A cannot escalate accountUsageSummaries limits or roll back celebrationsUsed
    await assertFails(
      updateDoc(doc(hostADb, 'accountUsageSummaries', 'hostA'), {
        totalGuestAllowance: 500,
      })
    );
    await assertFails(
      updateDoc(doc(hostADb, 'accountUsageSummaries', 'hostA'), {
        celebrationsUsed: 0,
      })
    );

    // Public RSVP token read succeeds (no phone/email/notes stored), and headcount exceeding max fails
    await assertSucceeds(getDoc(doc(anonDb, 'publicRsvpInvites', 'rsvp_token_asha_0001')));
    await assertFails(
      updateDoc(doc(anonDb, 'publicRsvpInvites', 'rsvp_token_asha_0001'), {
        rsvpStatus: 'attending',
        confirmedAttendees: 5,
        updatedAt: 1700000001000,
      })
    );
    await assertSucceeds(
      updateDoc(doc(anonDb, 'publicRsvpInvites', 'rsvp_token_asha_0001'), {
        rsvpStatus: 'attending',
        confirmedAttendees: 2,
        updatedAt: 1700000001000,
      })
    );
  });

  it('Phase 4: protects websiteConfigSummary from XSS/Base64 blobs and restricts theme mutations to Super Admin', async () => {
    const hostADb = testEnv
      .authenticatedContext('hostA', { email: 'hosta@example.com', email_verified: true })
      .firestore();
    const adminDb = testEnv
      .authenticatedContext('admin_uid', {
        email: 'adityaa.451485@gmail.com',
        email_verified: true,
      })
      .firestore();

    // Host A can save compact clean websiteConfigSummary
    await assertSucceeds(
      updateDoc(doc(hostADb, 'weddings', 'wedA'), {
        themeId: 'maharani-palace',
        websiteConfigSummary: '{"t":"maharani-palace","v":1,"p":"#641220"}',
        updatedAt: 1700000002000,
      })
    );

    // Base64 or script payloads in websiteConfigSummary are blocked by rules
    await assertFails(
      updateDoc(doc(hostADb, 'weddings', 'wedA'), {
        websiteConfigSummary: '{"bg":"data:image/png;base64,AAAA"}',
        updatedAt: 1700000003000,
      })
    );
    await assertFails(
      updateDoc(doc(hostADb, 'weddings', 'wedA'), {
        websiteConfigSummary: '<script>alert(1)</script>',
        updatedAt: 1700000004000,
      })
    );

    // Non-admin host cannot mutate theme catalog
    await assertFails(
      setDoc(doc(hostADb, 'themes', 'maharani-palace'), {
        id: 'maharani-palace',
        name: 'Maharani Palace',
        tier: 'Future Premium Preview',
        tierCategory: 'Shahi Exclusive',
        minTierOrder: 0,
        isEnabled: true,
      })
    );

    // Super Admin can manage versioned themes
    await assertSucceeds(
      setDoc(doc(adminDb, 'themes', 'maharani-palace'), {
        id: 'maharani-palace',
        name: 'Maharani Palace',
        tier: 'Future Premium Preview',
        tierCategory: 'Shahi Exclusive',
        minTierOrder: 6,
        orderIndex: 20,
        version: 1,
        defaultAnimationId: 'royal-curtain',
        defaultFontPairing: 'cormorant-jakarta',
        isEnabled: true,
        primaryColor: '#641220',
        accentColor: '#D4AF37',
        canvasBg: '#FCF7F0',
        updatedAt: 1700000005000,
      })
    );
  });

  it('Phase 8.5+: enforces Shubh 0 website credits, private drafts, retired design service lock, and historical read-only preservation', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, 'weddings', 'wedDraftA'), {
        id: 'wedDraftA',
        ownerUserId: 'hostA',
        slug: 'rohan-meera-draft',
        coupleNames: 'Rohan & Meera',
        publicationStatus: 'draft',
        visibility: 'private',
        createdAt: 1700000000000,
      });
      await setDoc(doc(db, 'designAssistancePackages', 'premium_design'), {
        id: 'premium_design',
        name: 'Premium Design Assistance',
        feePaise: 99900,
        revisionLimit: 1,
        summary: 'Historical archived service tier.',
        isEnabled: false,
        version: 1,
        orderIndex: 2,
        updatedAtIso: '2026-11-29T00:00:00.000Z',
      });
      await setDoc(doc(db, 'designServiceRequests', 'desreq_assigned'), {
        id: 'desreq_assigned',
        requestRef: 'DSG-2026-001',
        weddingId: 'wedA',
        celebrationSlug: 'aarav-ananya',
        ownerUserId: 'hostA',
        coupleNames: 'Aarav & Ananya',
        packageId: 'premium_design',
        packageName: 'Premium Design Assistance',
        packageVersion: 1,
        unitFeePaise: 99900,
        revisionLimit: 1,
        revisionsUsed: 0,
        status: 'completed',
        assignedDesignStaffEmail: 'designer1@shagunshri.in',
        assignedDesignStaffName: 'Kavya Studio',
        createdAtIso: '2026-11-29T00:00:00.000Z',
        updatedAtIso: '2026-11-29T00:00:00.000Z',
      });
      await setDoc(doc(db, 'designServiceRequests', 'desreq_unassigned'), {
        id: 'desreq_unassigned',
        requestRef: 'DSG-2026-002',
        weddingId: 'wedB',
        celebrationSlug: 'rahul-priya',
        ownerUserId: 'hostB',
        coupleNames: 'Rahul & Priya',
        packageId: 'basic_design',
        packageName: 'Basic Design Assistance',
        packageVersion: 1,
        unitFeePaise: 49900,
        revisionLimit: 0,
        revisionsUsed: 0,
        status: 'request_submitted',
        createdAtIso: '2026-11-29T00:00:00.000Z',
        updatedAtIso: '2026-11-29T00:00:00.000Z',
      });
    });

    const anonDb = testEnv.unauthenticatedContext().firestore();
    const hostADb = testEnv
      .authenticatedContext('hostA', { email: 'hosta@example.com', email_verified: true })
      .firestore();
    const staffDb = testEnv
      .authenticatedContext('staff_1', {
        email: 'designer1@shagunshri.in',
        email_verified: true,
      })
      .firestore();

    // Unauthenticated visitors cannot read draft weddings or create draft public pages
    await assertFails(getDoc(doc(anonDb, 'weddings', 'wedDraftA')));
    await assertFails(getDoc(doc(anonDb, 'designAssistancePackages', 'premium_design')));
    await assertFails(getDoc(doc(anonDb, 'designServiceRequests', 'desreq_assigned')));
    await assertFails(
      setDoc(doc(hostADb, 'publicWeddingPages', 'rohan-meera-draft'), {
        slug: 'rohan-meera-draft',
        weddingId: 'wedDraftA',
        ownerUserId: 'hostA',
        coupleNames: 'Rohan & Meera',
        publicationStatus: 'draft',
        visibility: 'private',
      })
    );

    // Host self-provisioning Shubh with 0 Website Publication Credits succeeds
    await assertSucceeds(
      setDoc(doc(hostADb, 'userMemberships', 'wedDraftA'), {
        id: 'mem_wedDraftA',
        weddingId: 'wedDraftA',
        ownerUserId: 'hostA',
        planId: 'shubh',
        planSlug: 'shubh',
        planName: 'Shubh',
        planVersion: 2,
        status: 'active',
        isComplimentary: false,
        removePlatformBranding: false,
        baseAllowedGuests: 5,
        addOnGuests: 0,
        totalAllowedGuests: 5,
        baseAllowedEvents: 0,
        addOnEvents: 0,
        totalAllowedEvents: 0,
        baseValidityDays: 15,
        addOnValidityDays: 0,
        totalValidityDays: 15,
        wishlistItemsLimit: 3,
        totalPaidPaise: 0,
      })
    );

    // Host self-provisioning Shubh with forged 1 credit must fail
    await assertFails(
      setDoc(doc(hostADb, 'userMemberships', 'wedDraftForged'), {
        id: 'mem_wedDraftForged',
        weddingId: 'wedDraftForged',
        ownerUserId: 'hostA',
        planId: 'shubh',
        planSlug: 'shubh',
        planName: 'Shubh',
        planVersion: 2,
        status: 'active',
        isComplimentary: false,
        removePlatformBranding: false,
        baseAllowedGuests: 5,
        addOnGuests: 0,
        totalAllowedGuests: 5,
        baseAllowedEvents: 1,
        addOnEvents: 0,
        totalAllowedEvents: 1,
        baseValidityDays: 15,
        addOnValidityDays: 0,
        totalValidityDays: 15,
        wishlistItemsLimit: 3,
        totalPaidPaise: 0,
      })
    );

    // Design Staff permissions are completely removed (cannot read or update even historically assigned records)
    await assertFails(getDoc(doc(staffDb, 'designServiceRequests', 'desreq_assigned')));
    await assertFails(getDoc(doc(staffDb, 'designServiceRequests', 'desreq_unassigned')));
    await assertFails(
      updateDoc(doc(staffDb, 'designServiceRequests', 'desreq_assigned'), {
        status: 'preview_ready',
        updatedAtIso: '2026-11-30T01:00:00.000Z',
      })
    );
    await assertFails(getDoc(doc(staffDb, 'weddings', 'wedA')));
    await assertFails(getDoc(doc(staffDb, 'managedGuests', 'gst_locked_a')));
    await assertFails(getDoc(doc(staffDb, 'contributions', 'contrib_1')));
    await assertFails(getDoc(doc(staffDb, 'secureQrConfigs', 'wedFrozen')));
    await assertFails(getDoc(doc(staffDb, 'otpChallenges', 'chal_1')));

    // Historical records remain safely readable by the original host, while new creates/updates/deletes are blocked
    await assertSucceeds(getDoc(doc(hostADb, 'designServiceRequests', 'desreq_assigned')));
    await assertFails(getDoc(doc(hostADb, 'designServiceRequests', 'desreq_unassigned')));
    await assertFails(
      setDoc(doc(hostADb, 'designServiceRequests', 'desreq_new'), {
        id: 'desreq_new',
        requestRef: 'DSG-2026-NEW',
        weddingId: 'wedA',
        celebrationSlug: 'aarav-ananya',
        ownerUserId: 'hostA',
        coupleNames: 'Aarav & Ananya',
        packageId: 'premium_design',
        packageName: 'Premium Design Assistance',
        packageVersion: 1,
        unitFeePaise: 99900,
        revisionLimit: 1,
        revisionsUsed: 0,
        status: 'request_submitted',
        createdAtIso: '2026-11-30T02:00:00.000Z',
        updatedAtIso: '2026-11-30T02:00:00.000Z',
      })
    );
    await assertFails(
      updateDoc(doc(hostADb, 'designServiceRequests', 'desreq_assigned'), {
        status: 'revision_requested',
        revisionsUsed: 1,
        updatedAtIso: '2026-11-30T02:00:00.000Z',
      })
    );
  });
});


