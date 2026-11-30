/**
 * ShagunShri V2.0 — Phase 8: Advanced Invitation & Digital Card Engine
 *
 * Pure TypeScript architecture powering:
 * - 33+ Tiered Card Templates (30 Standard/Premium + 3 Exclusive Shahi)
 * - Membership & Add-On Entitlement Evaluation (with conflict preservation check)
 * - Multi-Layer Card Composition (z-index, visibility, alignment, offsets, custom text)
 * - Multi-Page Digital Invitation Builder (3 to 8+ ceremony & info pages)
 * - 8 Smooth Animation Effects + Reduced Motion fallback + Interactive Video Preview config
 * - Draft / Publish / Archive / Version History Snapshot & Restore
 * - Strict QR Target Validation (Website / Guest RSVP / Venue Map — NO UPI/Bank/Guest Lists)
 * - Hindi Devanagari Safe Rendering Metrics & Bilingual Copy Helpers
 * - Smart Bahi-Khata Thank-You Card Builder (strictly 0 monetary disclosure)
 * - On-Demand Bulk Guest Personalisation Batch Generator & Honest Tracking Metrics
 */

import type { DemoWeddingData, ContributionRecord } from '../data/shagunlyData';
import {
  DEFAULT_ADDON_PACKAGES,
  DEFAULT_MEMBERSHIP_PLANS,
  FEATURE_ENTITLEMENTS_CATALOG,
  getInheritedFeatureKeysForTier,
  evaluateMembershipExpiry,
  getGuestInvitedAttendees,
  normalizeGuestRecord,
  type AddOnPackageSpec,
  type FeatureEntitlementKey,
  type GuestGroupSpec,
  type ManagedCelebrationGuest,
  type MembershipPlanSpec,
  type MembershipUpgradePolicyConfig,
  type UserMembershipSnapshot,
} from '../data/membershipArchitecture';
import { getCelebrationProfile } from '../data/celebrationProfiles';
import {
  type InvitationAnimationConfig,
  type InvitationAnimationEffectId,
  type InvitationCardLayer,
  type InvitationCardPage,
  type InvitationQrTargetMode,
  type InvitationVersionSnapshot,
  type SavedWeddingCard,
  type ThankYouCardConfig,
  type VideoInvitationPreviewConfig,
  type WeddingCardTemplateCategoryGroup,
  type WeddingCardTemplateSpec,
  WEDDING_CARD_TEMPLATES,
  resolveCardTemplate,
} from '../data/weddingCardData';
import { buildGuestSpecificRsvpUrl } from './phase3QuotaEngine';
import { sanitizeUserText, normalizeCoupleSlug } from './slugEngine';
import { buildBilingualGiftThankYouPackage } from './smartBahiKhataEngine';

// ============================================================================
// 1. TEMPLATE GROUPS, ANIMATIONS & MUSIC CATALOG
// ============================================================================

export const TEMPLATE_CATEGORY_GROUPS: ReadonlyArray<{
  id: 'all' | WeddingCardTemplateCategoryGroup;
  label: string;
  description: string;
}> = [
  { id: 'all', label: 'All Collections (33)', description: 'Complete ShagunShri invitation library' },
  {
    id: 'traditional_indian',
    label: 'Traditional Indian',
    description: 'Sindoor, Banarasi Zari, Sandstone & Temple Silk',
  },
  {
    id: 'modern_minimal',
    label: 'Modern & Minimal',
    description: 'Editorial ivory, slate monogram & architectural lines',
  },
  {
    id: 'floral_pastel',
    label: 'Floral & Pastel',
    description: 'Jaipur gulabi, mogra jasmine, sage & peony pastels',
  },
  {
    id: 'luxury',
    label: 'Luxury Couture',
    description: 'Sapphire, emerald kundan velvet, ruby & pearl foil',
  },
  {
    id: 'celebration_specific',
    label: 'Celebration-Specific',
    description: 'Birthdays, Anniversaries, Griha Pravesh, Naming & More',
  },
  {
    id: 'exclusive_shahi',
    label: 'Exclusive Shahi',
    description: 'Imperial Palace, Maharani Collection & Eternal Royalty',
  },
];

export interface InvitationAnimationSpec {
  id: InvitationAnimationEffectId;
  label: string;
  description: string;
  minTierOrder: number;
  unlockedByAddOnId?: string;
  cssClass: string;
  tierLabel: string;
}

export const INVITATION_ANIMATION_CATALOG: ReadonlyArray<InvitationAnimationSpec> = [
  {
    id: 'soft-fade',
    label: 'Soft Serene Fade',
    description: 'Gentle editorial fade-in suitable for all celebration cards.',
    minTierOrder: 0,
    cssClass: 'shagun-anim-fade-in',
    tierLabel: 'Included Free (Shubh+)',
  },
  {
    id: 'liquid-silk',
    label: 'Liquid Silk Flow',
    description: 'Fluid silk blur-to-crisp reveal with gentle organic motion.',
    minTierOrder: 1,
    cssClass: 'shagun-anim-liquid-silk',
    tierLabel: 'Samriddhi+',
  },
  {
    id: 'liquid-gold-shimmer',
    label: 'Liquid Gold Shimmer',
    description: 'Sweeping molten zari foil light wave over the invitation frame.',
    minTierOrder: 3,
    unlockedByAddOnId: 'addon_premium_animated_invite',
    cssClass: 'shagun-anim-liquid-gold-shimmer shagun-liquid-sheen-ambient',
    tierLabel: 'Utsav+ or ₹199 Add-On',
  },
  {
    id: 'liquid-aura',
    label: 'Shahi Liquid Aura',
    description: 'Organic morphing ambient aura and golden shimmer pulse for Shahi editions.',
    minTierOrder: 6,
    unlockedByAddOnId: 'addon_exclusive_invite_template',
    cssClass: 'shagun-anim-liquid-silk shagun-liquid-sheen-ambient',
    tierLabel: 'Shahi or ₹149 Exclusive Add-On',
  },
  {
    id: 'envelope-opening',
    label: 'Envelope Reveal',
    description: 'Layered ceremonial card slide opening with subtle gold highlight.',
    minTierOrder: 1,
    cssClass: 'shagun-anim-layered-entrance',
    tierLabel: 'Samriddhi+',
  },
  {
    id: 'floral-reveal',
    label: 'Floral Lotus Reveal',
    description: 'Graceful rising lotus & arch reveal framed around honoree names.',
    minTierOrder: 3,
    unlockedByAddOnId: 'addon_premium_animated_invite',
    cssClass: 'shagun-anim-floral-entrance',
    tierLabel: 'Utsav+ or ₹199 Add-On',
  },
  {
    id: 'royal-curtain',
    label: 'Royal Velvet Curtain',
    description: 'Ceremonial twin curtain parting reveal when guests open /card/:slug.',
    minTierOrder: 3,
    unlockedByAddOnId: 'addon_premium_animated_invite',
    cssClass: 'shagun-anim-royal-curtain',
    tierLabel: 'Utsav+ or ₹199 Add-On',
  },
  {
    id: 'palace-door',
    label: 'Palace Jharokha Arch',
    description: 'Architectural Rajasthan arch rise entrance with warm depth.',
    minTierOrder: 3,
    unlockedByAddOnId: 'addon_premium_animated_invite',
    cssClass: 'shagun-anim-palace-arch',
    tierLabel: 'Utsav+ or ₹199 Add-On',
  },
  {
    id: 'typography-reveal',
    label: 'Couture Typography Glide',
    description: 'Precision upward headline cadence crafted for modern minimalism.',
    minTierOrder: 4,
    cssClass: 'shagun-anim-gentle-slide',
    tierLabel: 'Maharaja+',
  },
  {
    id: 'floating-petals',
    label: 'Floating Marigold & Petals',
    description: 'Continuous gentle blossom float motion over top ornamental crests.',
    minTierOrder: 4,
    cssClass: 'shagun-anim-floating-elements',
    tierLabel: 'Maharaja+',
  },
  {
    id: 'golden-particles',
    label: 'Shahi Golden Shimmer',
    description: 'Warm radiant 24K gold shimmer pulse for luxury royal evening cards.',
    minTierOrder: 6,
    unlockedByAddOnId: 'addon_exclusive_invite_template',
    cssClass: 'shagun-anim-golden-particles',
    tierLabel: 'Shahi or ₹149 Exclusive Add-On',
  },
];

export const INVITATION_MUSIC_TRACKS: ReadonlyArray<{
  id: VideoInvitationPreviewConfig['musicTrackId'];
  label: string;
  mood: string;
  frequencyPatternHz: number[];
}> = [
  { id: 'none', label: 'Silent Preview (No Audio)', mood: 'Quiet visual playback', frequencyPatternHz: [] },
  {
    id: 'shehnai-dawn',
    label: 'Mangal Shehnai Chime (Opt-In)',
    mood: 'Traditional Indian auspicious melody',
    frequencyPatternHz: [392, 440, 493.88, 587.33],
  },
  {
    id: 'sitar-serenade',
    label: 'Sitar Evening Raga (Opt-In)',
    mood: 'Warm classical acoustic chime',
    frequencyPatternHz: [293.66, 369.99, 440, 587.33],
  },
  {
    id: 'santoor-blessing',
    label: 'Santoor Mist Bell (Opt-In)',
    mood: 'Soft celebratory shimmer',
    frequencyPatternHz: [329.63, 415.3, 493.88, 659.25],
  },
  {
    id: 'flute-vrindavan',
    label: 'Bansuri Peace Tone (Opt-In)',
    mood: 'Gentle devotional flute cadence',
    frequencyPatternHz: [261.63, 329.63, 392, 523.25],
  },
];

// ============================================================================
// 2. MEMBERSHIP ENTITLEMENT EVALUATION & CONFLICT AUDIT
// ============================================================================

export interface MembershipEntitlementConflictNote {
  code: string;
  field: string;
  approvedValueSummary: string;
  proposedPhase8Note: string;
  resolutionApplied: string;
}

export interface InvitationStudioEntitlementSnapshot {
  tierOrder: number;
  planId: string;
  planName: string;
  isReadOnlyExpired: boolean;
  unlockedCardTemplatesLimit: number;
  canCreateMultipleCards: boolean;
  canCustomiseFontsAndBilingual: boolean;
  canUseGuestPersonalisedCards: boolean;
  canUseThankYouCardStudio: boolean;
  canUseEventWiseMultiPage: boolean;
  maxMultiPageCount: number;
  canUseAnimatedCards: boolean;
  canUsePremiumAnimations: boolean;
  canUseExclusiveAnimations: boolean;
  canUseVideoPreview: boolean;
  canDownloadMp4Video: false;
  videoExportNotice: string;
  canRemoveBranding: boolean;
  canUseExclusiveShahiTemplates: boolean;
  canUseBulkGuestPersonalisation: boolean;
  maxBulkPersonalisationBatchSize: number;
  purchasedAddOnIds: string[];
  grantedFeatures: Set<FeatureEntitlementKey>;
  conflictAuditNotes: MembershipEntitlementConflictNote[];
}

const INVITATION_TEMPLATE_TIER_MAP: Record<number, number> = {
  0: 2, // Shubh: 2 standard card templates
  1: 5, // Samriddhi: 5 card templates
  2: 10, // Saubhagya: 10 card templates
  3: 15, // Utsav: 15 card templates
  4: 20, // Maharaja: 20 card templates
  5: 30, // Rajsi: all 30 standard & premium card templates (note: Website Studio stays 25 per plan.themesAllowance)
  6: 33, // Shahi: all 30 + 3 Exclusive Shahi templates
};

export function detectInvitationEntitlementConflicts(
  plans: MembershipPlanSpec[] = DEFAULT_MEMBERSHIP_PLANS,
  upgradePolicy?: Partial<MembershipUpgradePolicyConfig>
): MembershipEntitlementConflictNote[] {
  const notes: MembershipEntitlementConflictNote[] = [];

  const rajsiPlan = plans.find((p) => p.id === 'rajsi');
  if (rajsiPlan && rajsiPlan.themesAllowance < 30) {
    notes.push({
      code: 'RAJSI_THEME_VS_CARD_COUNT',
      field: 'DEFAULT_MEMBERSHIP_PLANS[rajsi].themesAllowance',
      approvedValueSummary: `Approved Rajsi plan defines themesAllowance = ${rajsiPlan.themesAllowance} ("All Premium Themes") for Website Studio.`,
      proposedPhase8Note:
        'Phase 8 card catalog offers 30 Standard & Premium digital card templates before Exclusive Shahi (31–33).',
      resolutionApplied:
        'Preserved Rajsi themesAllowance = 25 in membershipArchitecture.ts without modification; Card Studio grants Rajsi access to all 30 Standard & Premium card templates while locking the 3 Exclusive Shahi templates to Shahi or ₹149 add-on.',
    });
  }

  const personalisedFeature = FEATURE_ENTITLEMENTS_CATALOG.find(
    (f) => f.key === 'personalised_guest_invitations'
  );
  if (
    personalisedFeature &&
    upgradePolicy?.personalisedCardInviteMinTier !== undefined &&
    upgradePolicy.personalisedCardInviteMinTier < personalisedFeature.tierOrder
  ) {
    notes.push({
      code: 'PERSONALISED_INVITE_TIER_BASELINE',
      field: 'FEATURE_ENTITLEMENTS_CATALOG[personalised_guest_invitations]',
      approvedValueSummary: `Catalog marks personalised_guest_invitations at ${personalisedFeature.introducedInPlanId} (tierOrder ${personalisedFeature.tierOrder}).`,
      proposedPhase8Note: `upgradePolicy.personalisedCardInviteMinTier allows configuration at tierOrder ${upgradePolicy.personalisedCardInviteMinTier}.`,
      resolutionApplied:
        'Preserved existing membershipArchitecture catalog tier (Saubhagya Tier 2) while honouring active Super Admin upgradePolicy configuration.',
    });
  }

  const videoFeature = FEATURE_ENTITLEMENTS_CATALOG.find((f) => f.key === 'video_invitations');
  if (videoFeature && videoFeature.implementationStatus === 'coming_soon') {
    notes.push({
      code: 'VIDEO_MP4_EXPORT_HONESTY',
      field: 'FEATURE_ENTITLEMENTS_CATALOG[video_invitations].implementationStatus',
      approvedValueSummary:
        'Approved Maharaja catalog marks downloadable MP4 video_invitations as coming_soon.',
      proposedPhase8Note:
        'Phase 8 introduces interactive Motion / Video Preview reels with optional audio.',
      resolutionApplied:
        'Enabled interactive animated web reel preview in Card Studio & Public Card View while explicitly keeping MP4 video download disabled/planned (no paid external video transcoding API introduced).',
    });
  }

  return notes;
}

export function evaluateInvitationStudioEntitlements(
  membership: UserMembershipSnapshot,
  plans: MembershipPlanSpec[] = DEFAULT_MEMBERSHIP_PLANS,
  upgradePolicy?: Partial<MembershipUpgradePolicyConfig>
): InvitationStudioEntitlementSnapshot {
  const plan = plans.find((p) => p.id === membership.planId);
  const tierOrder = plan?.tierOrder ?? membership.tierOrder ?? 0;
  const expiry = evaluateMembershipExpiry(membership);

  const purchasedAddOnIds = (membership.purchasedAddOns || []).map((a) => a.addOnId);
  const granted = new Set<FeatureEntitlementKey>(membership.featureEntitlements || []);
  for (const fk of getInheritedFeatureKeysForTier(tierOrder)) {
    granted.add(fk);
  }
  if (membership.removeBrandingEntitled || plan?.removeBrandingIncluded) {
    granted.add('remove_shagunshri_branding');
  }
  if (purchasedAddOnIds.includes('addon_exclusive_invite_template')) {
    granted.add('exclusive_luxury_website_themes');
  }
  if (purchasedAddOnIds.includes('addon_premium_animated_invite')) {
    granted.add('animated_website_entrance');
  }
  if (purchasedAddOnIds.includes('addon_remove_branding')) {
    granted.add('remove_shagunshri_branding');
  }

  const hasExclusiveUnlock =
    tierOrder >= 6 || granted.has('exclusive_luxury_website_themes');
  const baseCount = INVITATION_TEMPLATE_TIER_MAP[tierOrder] ?? 2;
  const unlockedCardTemplatesLimit = hasExclusiveUnlock
    ? 33
    : Math.max(baseCount, purchasedAddOnIds.includes('addon_exclusive_invite_template') ? baseCount + 3 : baseCount);

  const minPersonalisedTier = upgradePolicy?.personalisedCardInviteMinTier ?? 2;

  return {
    tierOrder,
    planId: membership.planId,
    planName: plan?.name || membership.planName || 'Shubh',
    isReadOnlyExpired: expiry.isExpired,
    unlockedCardTemplatesLimit,
    canCreateMultipleCards: tierOrder >= 1 || granted.has('invitation_studio'),
    canCustomiseFontsAndBilingual: tierOrder >= 2 || granted.has('custom_fonts'),
    canUseGuestPersonalisedCards:
      tierOrder >= minPersonalisedTier ||
      tierOrder >= 2 ||
      granted.has('personalised_guest_invitations'),
    canUseThankYouCardStudio:
      tierOrder >= 2 || granted.has('thank_you_card_studio'),
    canUseEventWiseMultiPage:
      tierOrder >= 1 || granted.has('event_wise_invitations'),
    maxMultiPageCount: tierOrder >= 3 || granted.has('event_wise_invitations') ? 8 : 3,
    canUseAnimatedCards:
      tierOrder >= 3 || granted.has('animated_website_entrance'),
    canUsePremiumAnimations:
      tierOrder >= 4 || granted.has('premium_animations'),
    canUseExclusiveAnimations: hasExclusiveUnlock,
    canUseVideoPreview:
      tierOrder >= 4 ||
      granted.has('premium_animations') ||
      granted.has('video_invitations'),
    canDownloadMp4Video: false,
    videoExportNotice:
      'Interactive animated invitation preview is ready. Downloadable MP4 video export is planned for a future release (no paid video rendering service is active).',
    canRemoveBranding:
      tierOrder >= 5 || granted.has('remove_shagunshri_branding'),
    canUseExclusiveShahiTemplates: hasExclusiveUnlock,
    canUseBulkGuestPersonalisation:
      tierOrder >= 2 || granted.has('personalised_guest_invitations'),
    maxBulkPersonalisationBatchSize:
      tierOrder >= 5 ? 100 : tierOrder >= 3 ? 50 : tierOrder >= 2 ? 25 : 0,
    purchasedAddOnIds,
    grantedFeatures: granted,
    conflictAuditNotes: detectInvitationEntitlementConflicts(plans, upgradePolicy),
  };
}

export function isCardTemplateUnlocked(params: {
  template: WeddingCardTemplateSpec;
  entitlements: InvitationStudioEntitlementSnapshot;
  existingCardTemplateId?: string;
}): {
  unlocked: boolean;
  reason?: string;
  requiredTierLabel: string;
  unlockAddOnId?: string;
} {
  const { template, entitlements, existingCardTemplateId } = params;
  // Retroactive preservation: if card already uses this template, keep it accessible
  if (existingCardTemplateId && existingCardTemplateId === template.id) {
    return {
      unlocked: true,
      requiredTierLabel: 'Preserved on Existing Card',
    };
  }

  const isExclusive =
    template.tierCategory === 'exclusive' ||
    template.templateCategoryGroup === 'exclusive_shahi' ||
    template.tier === 'Future Premium Preview';

  if (isExclusive) {
    if (entitlements.canUseExclusiveShahiTemplates) {
      return { unlocked: true, requiredTierLabel: 'Shahi / ₹149 Add-On' };
    }
    return {
      unlocked: false,
      requiredTierLabel: 'Shahi (₹5,999) or ₹149 Exclusive Add-On',
      unlockAddOnId: 'addon_exclusive_invite_template',
      reason: `Exclusive Shahi template "${template.name}" unlocks on Shahi (₹5,999) or via the ₹149 Exclusive Invitation Template Add-On.`,
    };
  }

  const minTier = template.minTierOrder ?? 0;
  if (entitlements.tierOrder >= minTier) {
    return {
      unlocked: true,
      requiredTierLabel:
        minTier === 0
          ? 'Free (Shubh+)'
          : `${DEFAULT_MEMBERSHIP_PLANS.find((p) => p.tierOrder === minTier)?.name || `Tier ${minTier}`}+`,
    };
  }

  const targetPlan =
    DEFAULT_MEMBERSHIP_PLANS.find((p) => p.tierOrder >= minTier) ||
    DEFAULT_MEMBERSHIP_PLANS[1];

  return {
    unlocked: false,
    requiredTierLabel: `${targetPlan.name} (₹${targetPlan.joiningFeeInr.toLocaleString('en-IN')})`,
    reason: `"${template.name}" unlocks on ${targetPlan.name} (₹${targetPlan.joiningFeeInr.toLocaleString(
      'en-IN'
    )}) membership or higher. You can preview the full template anytime before upgrading.`,
  };
}

export function isInvitationAnimationUnlocked(params: {
  effectId: InvitationAnimationEffectId;
  entitlements: InvitationStudioEntitlementSnapshot;
}): {
  unlocked: boolean;
  reason?: string;
  spec: InvitationAnimationSpec;
} {
  const spec =
    INVITATION_ANIMATION_CATALOG.find((a) => a.id === params.effectId) ||
    INVITATION_ANIMATION_CATALOG[0];

  if (spec.id === 'soft-fade' || spec.minTierOrder === 0) {
    return { unlocked: true, spec };
  }
  if (spec.minTierOrder === 1 && params.entitlements.tierOrder >= 1) {
    return { unlocked: true, spec };
  }
  if (
    spec.minTierOrder === 3 &&
    (params.entitlements.canUseAnimatedCards || params.entitlements.tierOrder >= 3)
  ) {
    return { unlocked: true, spec };
  }
  if (spec.minTierOrder === 4 && params.entitlements.canUsePremiumAnimations) {
    return { unlocked: true, spec };
  }
  if (spec.minTierOrder >= 6 && params.entitlements.canUseExclusiveAnimations) {
    return { unlocked: true, spec };
  }
  return {
    unlocked: false,
    spec,
    reason: `"${spec.label}" unlocks on ${spec.tierLabel}. Static reduced-motion presentation always stays free.`,
  };
}

// ============================================================================
// 3. LAYER MANAGER (ORDER, VISIBILITY, ALIGNMENT, OFFSETS, CUSTOM TEXT)
// ============================================================================

export function buildDefaultCardLayers(card?: Partial<SavedWeddingCard>): InvitationCardLayer[] {
  return [
    {
      id: 'layer_invocation',
      label: 'Auspicious Opening / Invocation',
      type: 'auspicious_invocation',
      zIndex: 1,
      visible: card?.showAuspiciousInvocation !== false,
      alignment: 'center',
      fontSizeScale: 'md',
      offsetX: 0,
      offsetY: 0,
    },
    {
      id: 'layer_couple_photo',
      label: 'Honoree / Couple Portrait',
      type: 'couple_photo',
      zIndex: 2,
      visible: Boolean(card?.showCouplePhoto),
      alignment: 'center',
      fontSizeScale: 'md',
      offsetX: 0,
      offsetY: 0,
    },
    {
      id: 'layer_couple_names',
      label: 'Honoree Display Headline',
      type: 'couple_names',
      zIndex: 3,
      visible: true,
      alignment: card?.sectionAlignment === 'left' ? 'left' : 'center',
      fontSizeScale: 'lg',
      offsetX: 0,
      offsetY: 0,
    },
    {
      id: 'layer_family_host',
      label: 'Family Host & Invitation Note',
      type: 'family_host',
      zIndex: 4,
      visible: true,
      alignment: card?.sectionAlignment === 'left' ? 'left' : 'center',
      fontSizeScale: 'md',
      offsetX: 0,
      offsetY: 0,
    },
    {
      id: 'layer_date_venue',
      label: 'Date, Time & Venue Details',
      type: 'date_venue',
      zIndex: 5,
      visible: true,
      alignment: card?.sectionAlignment === 'left' ? 'left' : 'center',
      fontSizeScale: 'md',
      offsetX: 0,
      offsetY: 0,
    },
    {
      id: 'layer_ceremonies',
      label: 'Ceremony Schedule Cards',
      type: 'ceremonies',
      zIndex: 6,
      visible: card?.showEventsSection !== false,
      alignment: card?.sectionAlignment === 'left' ? 'left' : 'center',
      fontSizeScale: 'md',
      offsetX: 0,
      offsetY: 0,
    },
    {
      id: 'layer_shagun_message',
      label: 'Blessings & Shagun Note',
      type: 'shagun_message',
      zIndex: 7,
      visible: card?.shagunSectionEnabled !== false,
      alignment: 'center',
      fontSizeScale: 'md',
      offsetX: 0,
      offsetY: 0,
    },
    {
      id: 'layer_qr_url',
      label: 'Scannable QR & Website URL',
      type: 'qr_code',
      zIndex: 8,
      visible: card?.showQrCode !== false || card?.showWebsiteUrl !== false,
      alignment: card?.qrCodePosition || 'center',
      fontSizeScale: 'md',
      offsetX: 0,
      offsetY: 0,
    },
    {
      id: 'layer_branding',
      label: 'ShagunShri Footer Branding',
      type: 'branding',
      zIndex: 9,
      visible: !card?.hideShagunShriBranding,
      alignment: 'center',
      fontSizeScale: 'sm',
      offsetX: 0,
      offsetY: 0,
    },
  ];
}

export function normalizeCardLayers(card: SavedWeddingCard): InvitationCardLayer[] {
  const existing = card.layers && card.layers.length > 0 ? card.layers : buildDefaultCardLayers(card);
  return [...existing].sort((a, b) => a.zIndex - b.zIndex);
}

export function reorderCardLayer(
  layers: InvitationCardLayer[],
  layerId: string,
  direction: 'up' | 'down'
): InvitationCardLayer[] {
  const sorted = [...layers].sort((a, b) => a.zIndex - b.zIndex);
  const idx = sorted.findIndex((l) => l.id === layerId);
  if (idx === -1) return sorted;
  const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= sorted.length) return sorted;

  const swapped = [...sorted];
  const temp = swapped[idx];
  swapped[idx] = swapped[targetIdx];
  swapped[targetIdx] = temp;
  return swapped.map((l, i) => ({ ...l, zIndex: i + 1 }));
}

export function addCustomTextLayer(
  layers: InvitationCardLayer[],
  text: string,
  label = 'Custom Blessing / Monogram'
): InvitationCardLayer[] {
  const cleanText = sanitizeUserText(text, 180);
  if (!cleanText) return layers;
  const maxZ = layers.reduce((m, l) => Math.max(m, l.zIndex), 0);
  return [
    ...layers,
    {
      id: `layer_custom_${Date.now().toString(36)}`,
      label: sanitizeUserText(label, 50) || 'Custom Overlay Text',
      type: 'custom_text',
      zIndex: maxZ + 1,
      visible: true,
      alignment: 'center',
      fontSizeScale: 'md',
      offsetX: 0,
      offsetY: 0,
      customText: cleanText,
    },
  ];
}

// ============================================================================
// 4. MULTI-PAGE BUILDER (UP TO 6–8 PAGES WITHOUT DUPLICATING WEBSITE EVENTS)
// ============================================================================

export function buildDefaultMultiPagesForCard(
  card: SavedWeddingCard,
  maxPages = 8
): InvitationCardPage[] {
  const profile = getCelebrationProfile(card.celebrationCategory);
  const pages: InvitationCardPage[] = [
    {
      id: 'page_welcome',
      pageNumber: 1,
      kind: 'welcome',
      title: `Cover & ${profile.shortTag} Welcome`,
      subtitle: card.auspiciousInvocation,
      bodyText: card.invitationWording,
      showQrCode: false,
    },
  ];

  // Add one dedicated page per ceremony (up to maxPages - 3) reading from card.events
  const ceremonyBudget = Math.max(1, maxPages - 3);
  const eventsToInclude = (card.events || []).slice(0, ceremonyBudget);

  if (eventsToInclude.length > 0) {
    for (const ev of eventsToInclude) {
      pages.push({
        id: `page_evt_${ev.id}`,
        pageNumber: pages.length + 1,
        kind: 'ceremony',
        title: ev.eventName,
        subtitle: `${ev.date} · ${ev.time}`,
        bodyText: ev.description || `${ev.eventName} celebration with family & loved ones.`,
        linkedEventId: ev.id,
        eventTitle: ev.eventName,
        eventDate: ev.date,
        eventTime: ev.time,
        eventVenue: ev.venue,
        dressCode: ev.dressCode,
        showQrCode: false,
      });
    }
  } else {
    pages.push({
      id: 'page_schedule_summary',
      pageNumber: pages.length + 1,
      kind: 'schedule',
      title: 'Celebration Schedule & Highlights',
      subtitle: `${card.weddingDate} · ${card.weddingTime}`,
      bodyText: card.weddingVenue || card.city || 'Join us for blessings and joyful celebration.',
    });
  }

  // Page: Shagun & Wishlist QR
  if (pages.length < maxPages) {
    pages.push({
      id: 'page_shagun_qr',
      pageNumber: pages.length + 1,
      kind: 'shagun_wishlist',
      title: card.shagunSectionTitle || 'Your Blessings, Our Dreams',
      subtitle: card.qrCodeCaption || 'Scan or visit our celebration wishlist',
      bodyText: card.shagunRequestMessage,
      showQrCode: true,
    });
  }

  // Page: RSVP & Directions
  if (pages.length < maxPages) {
    pages.push({
      id: 'page_rsvp_directions',
      pageNumber: pages.length + 1,
      kind: 'rsvp_directions',
      title: 'RSVP & Venue Directions',
      subtitle: card.weddingDate,
      bodyText: card.weddingVenue
        ? `Venue: ${[card.weddingVenue, card.city].filter(Boolean).join(', ')}. Confirm your attendance online via our celebration website or your personal RSVP link.`
        : 'Confirm your attendance via your personalised ShagunShri invitation link.',
      showQrCode: true,
      showRsvpCta: true,
      showVenueMapLink: Boolean(card.weddingVenue || card.venueMapUrl),
    });
  }

  return pages.map((p, idx) => ({ ...p, pageNumber: idx + 1 }));
}

export function normalizeCardMultiPages(
  card: SavedWeddingCard,
  maxPages = 8
): InvitationCardPage[] {
  if (card.multiPages && card.multiPages.length > 0) {
    return card.multiPages
      .slice(0, maxPages)
      .map((p, idx) => ({ ...p, pageNumber: idx + 1 }));
  }
  return buildDefaultMultiPagesForCard(card, maxPages);
}

// ============================================================================
// 5. QR TARGET VALIDATION & STRICT ANTI-PAYMENT SAFETY
// ============================================================================

export interface QrPayloadResolutionResult {
  valid: boolean;
  targetMode: InvitationQrTargetMode;
  resolvedUrl: string;
  caption: string;
  rejectionReason?: string;
}

const FORBIDDEN_QR_SCHEMES_RE = /^(upi:|javascript:|data:|vbscript:|file:|intent:|paytmmp:|tez:|phonepe:)/i;
const SENSITIVE_BANK_PATTERN_RE = /\b(ifsc|ac\s*no|account\s*no|upi\s*id|@okicici|@oksbi|@okhdfcbank|@ybl|@paytm)\b/i;

export function validateInvitationQrPayload(rawUrl: string): {
  safe: boolean;
  reason?: string;
} {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) {
    return { safe: false, reason: 'QR destination URL cannot be empty.' };
  }
  if (FORBIDDEN_QR_SCHEMES_RE.test(trimmed)) {
    return {
      safe: false,
      reason:
        'Invitation QR codes strictly disallow payment URIs (upi://), bank apps, or executable script schemes.',
    };
  }
  if (SENSITIVE_BANK_PATTERN_RE.test(trimmed)) {
    return {
      safe: false,
      reason:
        'Invitation QR codes must never embed UPI handles or bank account identifiers.',
    };
  }
  return { safe: true };
}

export function resolveInvitationQrPayload(params: {
  card: SavedWeddingCard;
  guest?: ManagedCelebrationGuest | null;
  hideVenuePrivacy?: boolean;
}): QrPayloadResolutionResult {
  const mode: InvitationQrTargetMode = params.card.qrTargetMode || 'website';

  if (mode === 'guest_rsvp' && params.guest) {
    const norm = normalizeGuestRecord(params.guest);
    if (norm.rsvpToken) {
      const url = buildGuestSpecificRsvpUrl(norm.rsvpToken);
      const check = validateInvitationQrPayload(url);
      if (check.safe) {
        return {
          valid: true,
          targetMode: 'guest_rsvp',
          resolvedUrl: url,
          caption: `Personal RSVP QR for ${norm.name || norm.fullName}`,
        };
      }
    }
  }

  if (mode === 'venue_map') {
    if (params.hideVenuePrivacy) {
      return {
        valid: false,
        targetMode: 'venue_map',
        resolvedUrl: params.card.personalisedWebsiteUrl,
        caption: params.card.qrCodeCaption,
        rejectionReason:
          'Venue Map QR is blocked because "Hide Venue Publicly" is enabled. Defaulted to Celebration Website QR.',
      };
    }
    const rawMapUrl = (params.card.venueMapUrl || '').trim();
    const mapQuery = [params.card.weddingVenue, params.card.city].filter(Boolean).join(', ');
    const targetMapUrl =
      rawMapUrl && /^https:\/\//i.test(rawMapUrl)
        ? rawMapUrl
        : mapQuery
          ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`
          : params.card.personalisedWebsiteUrl;

    const check = validateInvitationQrPayload(targetMapUrl);
    if (!check.safe) {
      return {
        valid: false,
        targetMode: 'venue_map',
        resolvedUrl: params.card.personalisedWebsiteUrl,
        caption: params.card.qrCodeCaption,
        rejectionReason: check.reason,
      };
    }
    return {
      valid: true,
      targetMode: 'venue_map',
      resolvedUrl: targetMapUrl,
      caption: 'Scan for Venue Directions',
    };
  }

  const check = validateInvitationQrPayload(params.card.personalisedWebsiteUrl);
  if (!check.safe) {
    return {
      valid: false,
      targetMode: 'website',
      resolvedUrl: `https://shagunshri.in/w/${normalizeCoupleSlug(params.card.weddingSlug)}`,
      caption: params.card.qrCodeCaption,
      rejectionReason: check.reason,
    };
  }

  return {
    valid: true,
    targetMode: 'website',
    resolvedUrl: params.card.personalisedWebsiteUrl,
    caption: params.card.qrCodeCaption,
  };
}

// ============================================================================
// 6. BILINGUAL HINDI DEVANAGARI SAFE RENDERING HELPERS
// ============================================================================

const DEVANAGARI_RE = /[\u0900-\u097F]/;

export function containsDevanagariText(text?: string | null): boolean {
  if (!text) return false;
  return DEVANAGARI_RE.test(text);
}

export function computeDevanagariSafeLineMetrics(
  baseFontPx: number,
  textSamples: Array<string | undefined | null>
): {
  hasDevanagari: boolean;
  lineHeightMultiplier: number;
  lineGapPx: number;
  recommendedFontStack: string;
} {
  const hasDevanagari = textSamples.some((s) => containsDevanagariText(s));
  const lineHeightMultiplier = hasDevanagari ? 1.48 : 1.3;
  return {
    hasDevanagari,
    lineHeightMultiplier,
    lineGapPx: Math.round(baseFontPx * lineHeightMultiplier),
    recommendedFontStack:
      '"Noto Serif Devanagari", "Cormorant Garamond", "Poppins", "Plus Jakarta Sans", sans-serif',
  };
}

export function buildBilingualInvitationCopy(params: {
  languageMode: SavedWeddingCard['languageMode'];
  celebrationCategory?: string;
  exactHonoreeNames: string;
}): {
  auspiciousHeader: string;
  invitationTitle: string;
  ceremoniesHeading: string;
  shagunHeading: string;
  preservesExactNames: true;
} {
  const profile = getCelebrationProfile(params.celebrationCategory);
  if (params.languageMode === 'hi') {
    return {
      auspiciousHeader: profile.defaultInvocation || '॥ श्री गणेशाय नमः ॥',
      invitationTitle: `${profile.hindiSubtitle} — ${params.exactHonoreeNames}`,
      ceremoniesHeading: 'मांगलिक कार्यक्रम',
      shagunHeading: 'आपका स्नेह एवं आशीर्वाद',
      preservesExactNames: true,
    };
  }
  if (params.languageMode === 'bilingual') {
    return {
      auspiciousHeader: profile.defaultInvocation || '॥ श्री गणेशाय नमः ॥',
      invitationTitle: `${profile.shortTag} · ${profile.hindiSubtitle}`,
      ceremoniesHeading: 'Ceremonies · मांगलिक कार्यक्रम',
      shagunHeading: 'Your Blessings, Our Dreams · स्नेह एवं आशीर्वाद',
      preservesExactNames: true,
    };
  }
  return {
    auspiciousHeader: profile.defaultInvocation,
    invitationTitle: `${profile.shortTag} Invitation`,
    ceremoniesHeading: 'Ceremonies & Schedule',
    shagunHeading: 'Your Blessings, Our Dreams',
    preservesExactNames: true,
  };
}

// ============================================================================
// 7. VERSION SNAPSHOTS, DRAFT / PUBLISH / ARCHIVE LIFECYCLE
// ============================================================================

export function createCardVersionSnapshot(
  card: SavedWeddingCard,
  label?: string
): InvitationVersionSnapshot {
  const tpl = resolveCardTemplate(card.templateId, WEDDING_CARD_TEMPLATES);
  return {
    snapshotId: `snap_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    label:
      sanitizeUserText(label || '', 80) ||
      `${tpl.name} · ${new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`,
    savedAtIso: new Date().toISOString(),
    templateId: card.templateId,
    formatId: card.formatId,
    cardMode: card.cardMode,
    status: card.status,
    coupleNamesDisplay: card.coupleNamesDisplay,
    invitationWording: card.invitationWording,
    backgroundColor: card.backgroundColor,
    primaryTextColor: card.primaryTextColor,
    accentGoldColor: card.accentGoldColor,
    fontStyle: card.fontStyle,
    eventsCount: card.events.length,
    pagesCount: card.multiPages?.length || (card.cardMode === 'multi-page' ? 3 : 1),
  };
}

export function restoreCardFromSnapshot(
  card: SavedWeddingCard,
  snapshotId: string
): SavedWeddingCard | null {
  const snap = (card.savedVersions || []).find((s) => s.snapshotId === snapshotId);
  if (!snap) return null;
  const tpl = resolveCardTemplate(snap.templateId, WEDDING_CARD_TEMPLATES);
  return {
    ...card,
    templateId: snap.templateId,
    formatId: snap.formatId,
    cardMode: snap.cardMode,
    layoutMode: snap.cardMode === 'multi-page' ? 'multi-page' : card.layoutMode || 'detailed',
    coupleNamesDisplay: snap.coupleNamesDisplay,
    invitationWording: snap.invitationWording,
    backgroundColor: snap.backgroundColor || tpl.backgroundColor,
    primaryTextColor: snap.primaryTextColor || tpl.primaryTextColor,
    accentGoldColor: snap.accentGoldColor || tpl.accentGoldColor,
    fontStyle: snap.fontStyle || tpl.fontStyle,
    updatedAtIso: new Date().toISOString(),
  };
}

// ============================================================================
// 8. SMART BAHI-KHATA THANK-YOU CARD GENERATOR (STRICT 0 MONETARY LEAK)
// ============================================================================

const FINANCIAL_LEAK_RE = /(₹|\brs\.?\b|\binr\b|\butr\b|\bupi\b|\bamount\b|\d{4,})/gi;

export function stripMonetaryDetailsFromThankYouCopy(rawText: string): string {
  return rawText
    .replace(/₹\s*[\d,]+(?:\.\d+)?/g, '[Blessing]')
    .replace(/\b(?:INR|Rs\.?)\s*[\d,]+(?:\.\d+)?/gi, '[Blessing]')
    .replace(/\bUTR[:\s-]*[A-Za-z0-9]{6,}/gi, '[Verified]')
    .trim();
}

export function buildThankYouCardDraftFromContribution(params: {
  baseCard: SavedWeddingCard;
  wedding: DemoWeddingData;
  contribution?: ContributionRecord | null;
  guest?: ManagedCelebrationGuest | null;
  language: 'en' | 'hi' | 'bilingual';
  giftClassification?: ThankYouCardConfig['giftClassification'];
}): {
  thankYouCard: SavedWeddingCard;
  thankYouConfig: ThankYouCardConfig;
  manualWhatsAppShareUrl: string;
} {
  const { baseCard, wedding, contribution, guest, language } = params;

  if (contribution) {
    const pkg = buildBilingualGiftThankYouPackage({
      contribution,
      coupleOrHonoreeNames: baseCard.coupleNamesDisplay || wedding.coupleNames,
      celebrationTitle: wedding.coupleNames,
      language: language === 'hi' ? 'hi' : 'en',
    });

    const mappedCategory: ThankYouCardConfig['giftClassification'] =
      pkg.giftCategory === 'gift_wishlist'
        ? 'gift_wishlist'
        : pkg.giftCategory === 'cash_gift' || pkg.giftCategory === 'other_manual_gift'
          ? 'cash_gift'
          : pkg.giftCategory === 'physical_gift'
            ? 'physical_gift'
            : 'direct_shagun';

    const safeBody = stripMonetaryDetailsFromThankYouCopy(pkg.messageBody);
    const config: ThankYouCardConfig = {
      modeEnabled: true,
      language,
      giftClassification: mappedCategory,
      recipientName: pkg.contributorDisplayName,
      giftContextLabel: contribution.giftDescription || contribution.goalTitle || 'Blessings & Shagun',
      customThankYouMessage: safeBody,
      linkedContributionId: contribution.id,
      containsFinancialDetails: false,
    };

    const thankYouCard: SavedWeddingCard = {
      ...baseCard,
      cardTitle: `Thank You — ${pkg.contributorDisplayName}`,
      languageMode: language,
      auspiciousInvocation:
        language === 'hi'
          ? '॥ हृदय से आभार एवं धन्यवाद ॥'
          : 'With Heartfelt Gratitude & Blessings',
      invitationWording: safeBody,
      shagunSectionTitle:
        language === 'hi' ? 'आपके स्नेह के लिए आभार' : 'Thank You for Celebrating With Us',
      shagunRequestMessage: pkg.digitalCardPreview.footerSignOff,
      showEventsSection: false,
      thankYouCardConfig: config,
      whatsAppMessage: safeBody,
    };

    return {
      thankYouCard,
      thankYouConfig: config,
      manualWhatsAppShareUrl: pkg.manualWhatsAppShareUrl,
    };
  }

  const recipientName =
    (guest ? normalizeGuestRecord(guest).name || normalizeGuestRecord(guest).fullName : '') ||
    'Dear Family & Friends';
  const classification = params.giftClassification || 'attendee';
  const honorees = baseCard.coupleNamesDisplay || wedding.coupleNames;

  const messageEn = `Dear ${recipientName},\n\nThank you for gracing our ${getCelebrationProfile(
    wedding.celebrationCategory
  ).shortTag.toLowerCase()} with your warm presence, prayers, and blessings. Your love made every moment unforgettable.\n\nWith heartfelt gratitude,\n${honorees}`;

  const messageHi = `आदरणीय ${recipientName} जी,\n\nहमारे उत्सव में पधारने और अपने स्नेह व आशीर्वाद से हमें अनुग्रहीत करने के लिए हृदय से धन्यवाद। आपका साथ हमारे परिवार के लिए सदैव अनमोल रहेगा।\n\nसादर एवं सप्रेम,\n${honorees}`;

  const rawBody =
    language === 'hi'
      ? messageHi
      : language === 'bilingual'
        ? `${messageEn}\n\n${messageHi}`
        : messageEn;
  const safeBody = stripMonetaryDetailsFromThankYouCopy(rawBody);

  const config: ThankYouCardConfig = {
    modeEnabled: true,
    language,
    giftClassification: classification,
    recipientName,
    giftContextLabel: 'Gracious Presence & Blessings',
    customThankYouMessage: safeBody,
    containsFinancialDetails: false,
  };

  const thankYouCard: SavedWeddingCard = {
    ...baseCard,
    cardTitle: `Thank You — ${recipientName}`,
    languageMode: language,
    auspiciousInvocation:
      language === 'hi'
        ? '॥ हृदय से आभार एवं धन्यवाद ॥'
        : 'With Heartfelt Gratitude & Blessings',
    invitationWording: safeBody,
    shagunSectionTitle:
      language === 'hi' ? 'आपके स्नेह के लिए आभार' : 'Thank You for Celebrating With Us',
    shagunRequestMessage: `With Love & Gratitude — ${honorees}`,
    showEventsSection: false,
    thankYouCardConfig: config,
    whatsAppMessage: safeBody,
  };

  return {
    thankYouCard,
    thankYouConfig: config,
    manualWhatsAppShareUrl: `https://wa.me/?text=${encodeURIComponent(safeBody)}`,
  };
}

export function validateThankYouCardPrivacy(card: SavedWeddingCard): {
  clean: boolean;
  warning?: string;
} {
  const combined = `${card.invitationWording} ${card.shagunRequestMessage} ${
    card.thankYouCardConfig?.customThankYouMessage || ''
  }`;
  if (FINANCIAL_LEAK_RE.test(combined)) {
    FINANCIAL_LEAK_RE.lastIndex = 0;
    return {
      clean: false,
      warning:
        'Thank-you cards must not expose ₹ monetary amounts, INR figures, or UPI UTR references.',
    };
  }
  return { clean: true };
}

// ============================================================================
// 9. BULK GUEST PERSONALISATION & HONEST INVITATION TRACKING
// ============================================================================

export interface PersonalisedGuestInvitationItem {
  guestId: string;
  guestName: string;
  groupName?: string;
  invitedSeats: number;
  assignedCeremonies: string[];
  rsvpStatus: ManagedCelebrationGuest['rsvpStatus'];
  rsvpLink: string;
  qrPayloadUrl: string;
  personalisedCard: SavedWeddingCard;
  whatsAppMessage: string;
  manualWhatsAppUrl: string;
}

export function generateGuestPersonalisedCardsBatch(params: {
  baseCard: SavedWeddingCard;
  guests: ManagedCelebrationGuest[];
  groups?: GuestGroupSpec[];
  selectedGroupId?: string;
  selectedGuestIds?: string[];
  maxBatchSize?: number;
  hideVenuePrivacy?: boolean;
}): {
  items: PersonalisedGuestInvitationItem[];
  truncatedCount: number;
  privacyNote: string;
} {
  const limit = Math.max(1, params.maxBatchSize ?? 50);
  const groupMap = new Map((params.groups || []).map((g) => [g.id, g.name]));

  let filtered = params.guests.map((g) => normalizeGuestRecord(g));
  if (params.selectedGroupId && params.selectedGroupId !== 'all') {
    const selectedGroupName = groupMap.get(params.selectedGroupId);
    filtered = filtered.filter(
      (g) =>
        g.sideOrGroup === params.selectedGroupId ||
        g.groupName === params.selectedGroupId ||
        (selectedGroupName &&
          (g.groupName === selectedGroupName || g.sideOrGroup === selectedGroupName))
    );
  }
  if (params.selectedGuestIds && params.selectedGuestIds.length > 0) {
    const idSet = new Set(params.selectedGuestIds);
    filtered = filtered.filter((g) => idSet.has(g.id));
  }

  const truncatedCount = Math.max(0, filtered.length - limit);
  const batchGuests = filtered.slice(0, limit);

  const items: PersonalisedGuestInvitationItem[] = batchGuests.map((guest) => {
    const guestName = guest.name || guest.fullName || 'Honoured Guest';
    const seats = getGuestInvitedAttendees(guest);
    const assignedCeremonies =
      guest.assignedEvents && guest.assignedEvents.length > 0
        ? guest.assignedEvents
        : ['Main Celebration'];
    const rsvpLink = guest.rsvpToken
      ? buildGuestSpecificRsvpUrl(guest.rsvpToken)
      : params.baseCard.personalisedWebsiteUrl;

    // Filter events strictly to ceremonies assigned to this guest (when matching titles exist)
    const assignedLower = assignedCeremonies.map((c) => c.toLowerCase());
    const guestEvents = (params.baseCard.events || []).filter((ev) =>
      assignedLower.some(
        (a) =>
          ev.eventName.toLowerCase().includes(a) ||
          ev.category.toLowerCase().includes(a) ||
          a.includes('main')
      )
    );

    const resolvedQr = resolveInvitationQrPayload({
      card: { ...params.baseCard, qrTargetMode: 'guest_rsvp' },
      guest,
      hideVenuePrivacy: params.hideVenuePrivacy,
    });

    const whatsAppMessage =
      params.baseCard.languageMode === 'hi'
        ? `नमस्ते ${guestName} जी!\n\n${params.baseCard.coupleNamesDisplay} के पावन उत्सव (${assignedCeremonies.join(
            ', '
          )}) में सपरिवार (${seats} आमंत्रित सदस्य) पधारने का स्नेहभरा निमंत्रण है।\n\nअपनी उपस्थिति (RSVP) यहाँ दर्ज करें:\n${rsvpLink}\n\nसमारोह विवरण:\n${
            params.baseCard.personalisedWebsiteUrl
          }`
        : `Namaste ${guestName}!\n\nYou are warmly invited (${seats} ${
            seats === 1 ? 'seat' : 'seats'
          }) to ${params.baseCard.coupleNamesDisplay}'s celebration (${assignedCeremonies.join(
            ', '
          )}).\n\nConfirm your personal RSVP:\n${rsvpLink}\n\nCelebration Website:\n${
            params.baseCard.personalisedWebsiteUrl
          }`;

    const personalisedCard: SavedWeddingCard = {
      ...params.baseCard,
      cardTitle: `${params.baseCard.cardTitle} — ${guestName}`,
      familyHostLine: `Specially Invited: ${guestName} (${seats} ${
        seats === 1 ? 'Guest' : 'Guests'
      })`,
      events: guestEvents.length > 0 ? guestEvents : params.baseCard.events,
      personalisedWebsiteUrl: rsvpLink,
      qrTargetMode: 'guest_rsvp',
      qrCodeCaption: `Personal RSVP for ${guestName}`,
      whatsAppMessage,
    };

    const digitsOnlyPhone = (guest.mobileNumber || guest.phoneOrEmail || '').replace(/\D/g, '');
    const waBase = digitsOnlyPhone.length >= 10 ? `https://wa.me/${digitsOnlyPhone}` : 'https://wa.me/';
    const manualWhatsAppUrl = `${waBase}?text=${encodeURIComponent(whatsAppMessage)}`;

    return {
      guestId: guest.id,
      guestName,
      groupName: guest.groupName || guest.sideOrGroup || undefined,
      invitedSeats: seats,
      assignedCeremonies,
      rsvpStatus: guest.rsvpStatus,
      rsvpLink,
      qrPayloadUrl: resolvedQr.resolvedUrl,
      personalisedCard,
      whatsAppMessage,
      manualWhatsAppUrl,
    };
  });

  return {
    items,
    truncatedCount,
    privacyNote:
      'Each personalised invitation embeds only that guest’s own RSVP token and assigned ceremonies. Full celebration guest lists are never exposed.',
  };
}

export interface HonestInvitationTrackingMetrics {
  totalSavedCardsCount: number;
  publishedCardsCount: number;
  draftCardsCount: number;
  archivedCardsCount: number;
  sessionDownloadsCount: number;
  publicLinkViewsCount: number;
  manualWhatsAppSharesMarkedCount: number;
  rsvpConfirmedCount: number;
  rsvpAwaitingCount: number;
  whatsappDeliveryReceiptTracked: false;
  trackingAccuracyNotice: string;
}

export function computeHonestInvitationMetrics(params: {
  cards: SavedWeddingCard[];
  guests: ManagedCelebrationGuest[];
}): HonestInvitationTrackingMetrics {
  const { cards, guests } = params;
  const normalizedGuests = guests.map((g) => normalizeGuestRecord(g));

  return {
    totalSavedCardsCount: cards.length,
    publishedCardsCount: cards.filter((c) => c.status === 'published').length,
    draftCardsCount: cards.filter((c) => c.status === 'draft').length,
    archivedCardsCount: cards.filter((c) => c.status === 'archived').length,
    sessionDownloadsCount: cards.reduce((s, c) => s + (c.downloadsCount || 0), 0),
    publicLinkViewsCount: cards.reduce((s, c) => s + (c.invitationVisitsCount || 0), 0),
    manualWhatsAppSharesMarkedCount: normalizedGuests.filter(
      (g) => Boolean(g.lastSharedAtIso) || g.invitationStatus === 'shared_manual'
    ).length,
    rsvpConfirmedCount: normalizedGuests.filter((g) => g.rsvpStatus === 'attending').length,
    rsvpAwaitingCount: normalizedGuests.filter(
      (g) =>
        g.rsvpStatus === 'awaiting_response' ||
        g.rsvpStatus === 'invited' ||
        g.rsvpStatus === 'maybe'
    ).length,
    whatsappDeliveryReceiptTracked: false,
    trackingAccuracyNotice:
      'Public views & downloads reflect recorded session/card counters. WhatsApp share counts reflect manual host actions only—WhatsApp delivery/read receipts are not tracked.',
  };
}
