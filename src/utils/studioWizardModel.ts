import {
  DemoWeddingData,
  SHAGUNLY_IMAGES,
  WishlistGoal,
  WebsiteVisibilityType,
  CoverLayoutStyle,
  FontPairingStyle,
  WebsiteLayoutStyleId,
  CoverImageTransform,
  WeddingEventItem,
  GalleryPhoto,
  RelationshipMilestone,
  WebsiteSectionSetting,
  WebsiteSectionId,
  WebsiteMusicTrackId,
  WebsiteIdentityConfig,
  WishlistAppearanceConfig,
} from '../data/shagunlyData';
import {
  CelebrationCategorySlug,
  WebsiteStudioEntitlementSnapshot,
  AccountUsageSummary,
} from '../data/membershipArchitecture';
import {
  getCelebrationProfile,
  formatHonoreeDisplayNames,
  buildStarterWishlistFromProfile,
} from '../data/celebrationProfiles';
import {
  ALL_WEBSITE_THEMES,
  WEBSITE_ANIMATIONS,
  WEBSITE_BACKGROUND_PRESETS,
  WEBSITE_COVER_LAYOUTS,
  resolveWebsiteThemeSpec,
  type WebsiteAnimationId,
  type WebsiteBackgroundPresetId,
  type WebsiteThemeExtendedSpec,
} from '../data/websiteThemes';
import {
  HERO_DECORATIVE_DIVIDERS,
  HERO_PHOTO_FRAMES,
  resolveHeroDesignSpec,
  type HeroDesignId,
  type HeroDividerId,
  type HeroPhotoFrameId,
} from '../data/heroDesigns';
import {
  ALL_WEBSITE_DESIGN_PRESETS,
  resolveWebsiteDesignPresetSpec,
  type WebsiteDesignPresetSpec,
} from '../data/websiteDesignPresets';
import {
  DEFAULT_MEMBERSHIP_PLANS,
  evaluateWebsiteStudioEntitlements,
  isHeroDesignEntitled,
  isHeroDividerEntitled,
  isHeroPhotoFrameEntitled,
  validateHeroCustomisationForPublish,
  type MembershipPlanSpec,
  type UserMembershipSnapshot,
} from '../data/membershipArchitecture';
import {
  DEFAULT_WISHLIST_APPEARANCE,
  WEBSITE_SECTION_CATALOG,
  normalizeWishlistAppearanceConfig,
  sanitizeStudioCopy,
} from './websiteStudioEngine';
import {
  MONOGRAM_STYLES,
  computeCelebrationInitials,
  normalizeWebsiteIdentityConfig,
} from './celebrationBrandingEngine';
import {
  DEFAULT_CREATIVE_STUDIO_CONFIG,
  normalizeCreativeStudioConfig,
  type CreativeStudioDesignConfig,
} from './creativeStudioEngine';
import { generateSlugFromPartnerNames } from './slugEngine';

export interface ColorPalettePreset {
  id: string;
  label: string;
  primaryColor: string;
  accentColor: string;
  canvasBg: string;
}

export const SUGGESTED_COLOUR_PALETTES: ColorPalettePreset[] = [
  {
    id: 'royal-crimson-gold',
    label: 'Crimson & 24K Zari',
    primaryColor: '#9E1B32',
    accentColor: '#D99B26',
    canvasBg: '#FFF6EB',
  },
  {
    id: 'sandalwood-ivory',
    label: 'Sandalwood & Brass',
    primaryColor: '#782F40',
    accentColor: '#B89A5E',
    canvasBg: '#FAF7F2',
  },
  {
    id: 'marigold-terracotta',
    label: 'Marigold & Terracotta',
    primaryColor: '#B45309',
    accentColor: '#F59E0B',
    canvasBg: '#FFFBEB',
  },
  {
    id: 'emerald-champagne',
    label: 'Emerald & Champagne',
    primaryColor: '#065F46',
    accentColor: '#C59B43',
    canvasBg: '#F4F9F6',
  },
  {
    id: 'sapphire-silver',
    label: 'Sangeet Sapphire',
    primaryColor: '#1E3A8A',
    accentColor: '#E5B84B',
    canvasBg: '#F5F7FC',
  },
  {
    id: 'rose-blush',
    label: 'Rosewater & Pearl',
    primaryColor: '#9D174D',
    accentColor: '#D4A373',
    canvasBg: '#FFF5F7',
  },
];

export const DEFAULT_HERO_TRANSFORM: CoverImageTransform = {
  aspectRatio: '16:9',
  focalPoint: 'center',
  zoomPct: 100,
  overlayOpacityPct: 28,
};

export const DEFAULT_COUPLE_TRANSFORM: CoverImageTransform = {
  aspectRatio: '3:4',
  focalPoint: 'center',
  zoomPct: 100,
  overlayOpacityPct: 12,
};

export const WIZARD_DRAFT_STORAGE_KEY = 'shagunly_onboarding_wizard_draft_v5';

export interface WizardStudioDraft {
  // Step 1: Celebration Details
  celebrationCategory: CelebrationCategorySlug;
  celebrationTitle: string;
  email: string;
  partnerOne: string;
  partnerTwo: string;
  weddingDate: string;
  weddingDateIso: string;
  celebrationTime: string;
  city: string;
  customSlug: string;
  slugTouchedManually: boolean;

  // Step 2 & 3: Theme & Visual Personalisation
  selectedThemeId: string;
  designPresetId?: string;
  compositionType?: string;
  navStyle?: string;
  countdownStyle?: string;
  footerVariant?: string;
  heroImageWidthMode?: 'compact' | 'standard' | 'wide' | 'full';
  primaryColor: string;
  accentColor: string;
  secondaryAccentColor: string;
  canvasBg: string;
  websiteLayout: WebsiteLayoutStyleId;
  fontPairing: FontPairingStyle;
  fontScale?: 'compact' | 'balanced' | 'editorial';
  coverLayout: CoverLayoutStyle;
  buttonStyle: 'rounded' | 'sharp' | 'soft-pill';
  cardStyle: 'elevated' | 'bordered' | 'soft-tinted';
  sectionSpacing: 'cozy' | 'balanced' | 'airy';
  animationsEnabled: boolean;
  animationId: WebsiteAnimationId;
  backgroundStyleType?: 'solid' | 'gradient' | 'pattern' | 'texture' | 'custom_image';
  backgroundPresetId: WebsiteBackgroundPresetId;
  backgroundGradientCss?: string;
  backgroundPatternScalePct?: number;
  backgroundPosition?: 'center' | 'top' | 'bottom' | 'repeat';
  backgroundOpacityPct?: number;
  customBackgroundImageUrl: string;
  musicEnabled: boolean;
  musicTrackId: WebsiteMusicTrackId;
  heroDesignId: HeroDesignId;
  heroPhotoFrameId: HeroPhotoFrameId;
  heroDividerId: HeroDividerId;
  heroTagline: string;
  heroAnimatedDivider: boolean;
  heroPhotoPlacement: 'auto' | 'top' | 'left' | 'right' | 'center' | 'background';
  heroDecorIntensity: 'minimal' | 'balanced' | 'ornate' | 'grand';
  heroPhotoAspectRatio?: '16:9' | '4:3' | '3:4' | '1:1';
  heroCtaEnabled?: boolean;
  heroQuickTilesEnabled?: boolean;

  // Step 3: Media, Copy, Sections, Gallery & Privacy
  heroImage: string;
  coupleImage: string;
  heroImageTransform: CoverImageTransform;
  coupleImageTransform: CoverImageTransform;
  welcomeNote: string;
  storyExcerpt: string;
  fullStory: string;
  thankYouNote: string;
  milestones: RelationshipMilestone[];
  gallery: GalleryPhoto[];
  sections: WebsiteSectionSetting[];

  // Privacy & Visibility
  visibility: WebsiteVisibilityType;
  hideVenue: boolean;
  hideTargetAmounts: boolean;
  hideContributionProgress: boolean;
  hideContributorNamesPublicly: boolean;
  disableGuestbook: boolean;
  guestbookModerationEnabled: boolean;
  hideShagunShriBranding: boolean;
  websiteIdentity: WebsiteIdentityConfig;

  // Step 4: Itinerary & Venue
  venue: string;
  venueDirectionsNote: string;
  venueMapQuery: string;
  events: WeddingEventItem[];

  // Step 5: Gift Wishlist
  wishlistEnabled: boolean;
  wishlistGoals: WishlistGoal[];
  wishlistAppearance: WishlistAppearanceConfig;

  // Phase 8.6: Canva-Inspired Creative Studio visual blocks & element overrides
  creativeStudio: CreativeStudioDesignConfig;
}

export function buildEventsFromProfile(
  categorySlug: CelebrationCategorySlug,
  displayDate: string,
  venueName: string
): WeddingEventItem[] {
  const prof = getCelebrationProfile(categorySlug);
  return prof.starterEvents.map((ev, idx) => ({
    id: `wiz_evt_${categorySlug}_${idx + 1}`,
    title: ev.title,
    date: displayDate,
    time: ev.time,
    venue: venueName,
    dressCode: ev.dressCode,
    description: ev.description,
  }));
}

export function buildDefaultSectionsList(
  disableGuestbook = false,
  wishlistEnabled = true
): WebsiteSectionSetting[] {
  return WEBSITE_SECTION_CATALOG.map((meta, idx) => ({
    id: meta.id,
    enabled:
      meta.id === 'guestbook'
        ? !disableGuestbook
        : meta.id === 'wishlist'
        ? wishlistEnabled
        : meta.id === 'memories'
        ? true
        : true,
    orderIndex: idx,
    customHeading: meta.defaultHeading,
    customSubtitle: meta.defaultSubtitle,
    safeIconId: meta.defaultIconId,
    layoutVariant: 'card-grid',
  }));
}

export function buildInitialWizardDraft(
  initialCategory?: CelebrationCategorySlug
): WizardStudioDraft {
  const catSlug: CelebrationCategorySlug = initialCategory || 'wedding';
  const prof = getCelebrationProfile(catSlug);
  const themeSpec =
    ALL_WEBSITE_THEMES.find((t) => t.id === prof.recommendedThemeId) ||
    ALL_WEBSITE_THEMES[0];
  const defaultHeroSpec = resolveHeroDesignSpec(undefined, catSlug);
  const initialPreset = resolveWebsiteDesignPresetSpec('classic-invitation');

  const defaultPartnerOne =
    prof.slug === 'wedding'
      ? 'Kabir Oberoi'
      : prof.honoreeOnePlaceholder.replace(/^e\.g\.\s*/i, '');
  const defaultPartnerTwo =
    prof.slug === 'wedding'
      ? 'Meera Rathore'
      : prof.requireSecondHonoree
      ? prof.honoreeTwoPlaceholder.replace(/^e\.g\.\s*/i, '')
      : '';

  const displayDate = '18 December 2027';
  const venueName = 'Umaid Bhawan Gardens, Jodhpur';

  return {
    celebrationCategory: catSlug,
    celebrationTitle: prof.shortTag,
    email: 'kabir.meera@demo.shagunly.in',
    partnerOne: defaultPartnerOne,
    partnerTwo: defaultPartnerTwo,
    weddingDate: displayDate,
    weddingDateIso: '2027-12-18',
    celebrationTime: '7:00 PM Onwards',
    city: 'Jodhpur, Rajasthan',
    customSlug: generateSlugFromPartnerNames(defaultPartnerOne, defaultPartnerTwo),
    slugTouchedManually: false,

    selectedThemeId: initialPreset.recommendedThemeId || themeSpec.id,
    designPresetId: initialPreset.id,
    compositionType: initialPreset.compositionType,
    navStyle: initialPreset.navStyle,
    countdownStyle: initialPreset.countdownStyle,
    footerVariant: initialPreset.footerVariant,
    heroImageWidthMode: initialPreset.heroImageWidthMode,
    primaryColor: initialPreset.palette.primaryColor || themeSpec.primaryColor,
    accentColor: initialPreset.palette.accentColor || themeSpec.accentColor,
    secondaryAccentColor:
      initialPreset.palette.secondaryAccentColor || themeSpec.secondaryAccentColor,
    canvasBg: initialPreset.palette.canvasBg || themeSpec.canvasBg,
    websiteLayout: initialPreset.websiteLayout,
    fontPairing: initialPreset.fontPairing || (themeSpec.defaultFontPairing as FontPairingStyle),
    fontScale: initialPreset.fontScale,
    coverLayout: (initialPreset.coverLayout as CoverLayoutStyle) || 'arch-frame',
    buttonStyle: initialPreset.buttonStyle === 'pill' ? 'soft-pill' : initialPreset.buttonStyle,
    cardStyle:
      initialPreset.cardStyle === 'heritage-border'
        ? 'bordered'
        : initialPreset.cardStyle === 'minimal-flat'
        ? 'soft-tinted'
        : 'elevated',
    sectionSpacing:
      initialPreset.sectionSpacing === 'compact' ? 'cozy' : initialPreset.sectionSpacing,
    animationsEnabled: initialPreset.animationId !== 'none',
    animationId: initialPreset.animationId,
    backgroundStyleType: initialPreset.backgroundConfig.styleType || 'solid',
    backgroundPresetId: initialPreset.backgroundConfig.presetId || 'clean-ivory',
    backgroundGradientCss: initialPreset.backgroundConfig.gradientCss,
    backgroundPatternScalePct: initialPreset.backgroundConfig.patternScalePct ?? 100,
    backgroundPosition: initialPreset.backgroundConfig.backgroundPosition || 'center',
    backgroundOpacityPct: initialPreset.backgroundConfig.opacityPct ?? 100,
    customBackgroundImageUrl: '',
    musicEnabled: false,
    musicTrackId: 'shehnai-morning',
    heroDesignId: initialPreset.heroDesignId || defaultHeroSpec.id,
    heroPhotoFrameId: initialPreset.heroPhotoFrameId,
    heroDividerId: initialPreset.heroDividerId,
    heroTagline: '',
    heroAnimatedDivider: false,
    heroPhotoPlacement: initialPreset.heroPhotoPlacement,
    heroDecorIntensity: initialPreset.heroDecorIntensity,
    heroPhotoAspectRatio: initialPreset.heroPhotoAspectRatio || '4:3',
    heroCtaEnabled: initialPreset.heroCtaEnabled ?? true,
    heroQuickTilesEnabled: initialPreset.heroQuickTilesEnabled ?? false,

    heroImage: SHAGUNLY_IMAGES.demoCouple,
    coupleImage: SHAGUNLY_IMAGES.demoCouple,
    heroImageTransform: {
      ...DEFAULT_HERO_TRANSFORM,
      aspectRatio: initialPreset.heroPhotoAspectRatio || '4:3',
    },
    coupleImageTransform: { ...DEFAULT_COUPLE_TRANSFORM },
    welcomeNote: prof.defaultWelcomeNote,
    storyExcerpt: prof.defaultStoryExcerpt,
    fullStory: prof.defaultFullStory,
    thankYouNote: prof.defaultThankYouNote,
    milestones: [
      {
        id: `wiz_ms_${catSlug}_1`,
        year: 'Chapter 01',
        title: prof.milestonesHeading,
        description: prof.defaultStoryExcerpt,
      },
    ],
    gallery: [
      {
        id: 'wiz_gal_1',
        url: SHAGUNLY_IMAGES.demoCouple,
        caption: 'Joyful Celebration Portrait',
        eventTag: prof.title,
        orderIndex: 0,
      },
      {
        id: 'wiz_gal_2',
        url: SHAGUNLY_IMAGES.heroWedding,
        caption: 'Evening Celebrations & Mandap Glow',
        eventTag: prof.starterEvents[0]?.title || 'Ceremony',
        orderIndex: 1,
      },
    ],
    sections: buildDefaultSectionsList(false, true),

    visibility: 'public',
    hideVenue: false,
    hideTargetAmounts: false,
    hideContributionProgress: false,
    hideContributorNamesPublicly: false,
    disableGuestbook: false,
    guestbookModerationEnabled: false,
    hideShagunShriBranding: false,
    websiteIdentity: normalizeWebsiteIdentityConfig({
      headerMode: 'monogram',
      monogramStyle: 'royal-crest',
      showShareButton: true,
    }),

    venue: venueName,
    venueDirectionsNote:
      'Valet parking available at Gate 2. Please arrive 20 minutes prior to ceremony commencement.',
    venueMapQuery: 'Umaid Bhawan Palace, Jodhpur, Rajasthan',
    events: buildEventsFromProfile(catSlug, displayDate, venueName),

    wishlistEnabled: true,
    wishlistGoals: buildStarterWishlistFromProfile(prof, 1),
    wishlistAppearance: { ...DEFAULT_WISHLIST_APPEARANCE },
    creativeStudio: normalizeCreativeStudioConfig(DEFAULT_CREATIVE_STUDIO_CONFIG),
  };
}

export function convertWizardDraftToPreviewWeddingData(
  draft: WizardStudioDraft,
  themeSpecParam?: WebsiteThemeExtendedSpec
): DemoWeddingData {
  const designPreset = resolveWebsiteDesignPresetSpec(draft.designPresetId);
  const themeSpec =
    themeSpecParam ||
    ALL_WEBSITE_THEMES.find((t) => t.id === draft.selectedThemeId) ||
    ALL_WEBSITE_THEMES.find((t) => t.id === designPreset.recommendedThemeId) ||
    ALL_WEBSITE_THEMES[0];
  const profile = getCelebrationProfile(draft.celebrationCategory);
  const p1 = draft.partnerOne.trim() || 'Your Honoree Name';
  const p2 = draft.partnerTwo.trim();
  const displayHonorees = formatHonoreeDisplayNames(
    p1,
    p2,
    draft.celebrationCategory
  );
  const firstWord1 = p1.split(/\s+/)[0] || 'ShagunShri';
  const firstWord2 = p2 ? p2.split(/\s+/)[0] || '' : '';
  const hashtag = firstWord2
    ? `#${firstWord1}${profile.defaultHashtagPrefix}${firstWord2}`
    : `#${firstWord1}${profile.defaultHashtagPrefix}`;

  const effectiveDate = draft.weddingDate.trim() || 'Celebration Date';
  const effectiveCity = draft.city.trim() || 'Celebration City';
  const effectiveVenue = draft.venue.trim() || 'Venue Name (Add in Step 4)';
  const effectiveWelcome =
    draft.welcomeNote.trim() ||
    'Share a warm welcome message here for your family and loved ones.';
  const effectiveStoryExcerpt =
    draft.storyExcerpt.trim() || 'Add your headline story quote in Step 3.';
  const effectiveFullStory =
    draft.fullStory.trim() ||
    'Tell your guests the heartfelt story behind this celebration.';
  const effectiveThankYou =
    draft.thankYouNote.trim() ||
    'With heartfelt gratitude for your love, presence, and blessings.';

  const orderRank = new Map<WebsiteSectionId, number>(
    designPreset.sectionOrder.map((id, idx) => [id, idx])
  );
  const syncedSections = [...draft.sections]
    .map((s) => {
      if (s.id === 'wishlist') {
        return { ...s, enabled: draft.wishlistEnabled };
      }
      if (s.id === 'guestbook') {
        return { ...s, enabled: s.enabled && !draft.disableGuestbook };
      }
      return s;
    })
    .sort(
      (a, b) =>
        (orderRank.get(a.id) ?? a.orderIndex + 100) -
        (orderRank.get(b.id) ?? b.orderIndex + 100)
    )
    .map((s, idx) => ({ ...s, orderIndex: idx }));

  const secVisMap = new Map<WebsiteSectionId, boolean>(
    syncedSections.map((s) => [s.id, s.enabled])
  );

  const canonicalCoverPhoto =
    draft.heroImage || draft.coupleImage || SHAGUNLY_IMAGES.demoCouple;
  const resolvedAspectRatio =
    designPreset.heroPhotoAspectRatio ||
    draft.heroPhotoAspectRatio ||
    draft.heroImageTransform?.aspectRatio ||
    '4:3';

  return {
    id: 'studio_live_preview_draft',
    ownerUserId: 'studio_preview_owner',
    ownerEmail: draft.email || 'host@shagunshri.in',
    accountStatus: 'active',
    publicationStatus: 'draft',
    hasUnpublishedDraft: true,
    slug: draft.customSlug || 'your-celebration',
    coupleNames: displayHonorees,
    partnerOne: p1,
    partnerTwo: p2,
    hashtag,
    weddingDate: effectiveDate,
    weddingDateIso: draft.weddingDateIso || '2027-12-18',
    city: effectiveCity,
    venue: effectiveVenue,
    welcomeNote: effectiveWelcome,
    thankYouNote: effectiveThankYou,
    storyExcerpt: effectiveStoryExcerpt,
    fullStory: effectiveFullStory,
    heroImage: canonicalCoverPhoto,
    coupleImage: canonicalCoverPhoto,
    partnerOneImage: canonicalCoverPhoto,
    partnerTwoImage: SHAGUNLY_IMAGES.heroWedding,
    themeId: themeSpec.id,
    celebrationCategory: draft.celebrationCategory,
    honoreeRoleLabel: profile.honoreeHeading,
    recipientUpiId: '',
    recipientAccountHolder: '',
    milestones: draft.milestones,
    events: draft.events,
    wishlist: draft.wishlistGoals,
    gallery: draft.gallery,
    guestbook: [
      {
        id: 'preview_gb_1',
        weddingId: 'studio_live_preview_draft',
        guestName: 'Meera & Devendra Sharma',
        relation: 'Family Well-Wishers',
        message: 'Wishing you endless joy, harmony, and auspicious beginnings!',
        createdAtIso: '2026-10-01T10:00:00Z',
        displayDate: 'Sample Blessing',
        status: 'approved',
      },
    ],
    contributions: [],
    recentBlessings: [],
    themeConfig: {
      themeId: themeSpec.id,
      designPresetId: designPreset.id,
      compositionType: designPreset.compositionType,
      navStyle: designPreset.navStyle,
      countdownStyle: designPreset.countdownStyle,
      footerVariant: designPreset.footerVariant,
      heroImageWidthMode: designPreset.heroImageWidthMode,
      websiteLayout: designPreset.websiteLayout,
      primaryColor: draft.primaryColor || themeSpec.primaryColor,
      accentColor: draft.accentColor || themeSpec.accentColor,
      secondaryAccentColor:
        draft.secondaryAccentColor || themeSpec.secondaryAccentColor,
      canvasBg: draft.canvasBg || themeSpec.canvasBg,
      textColor: themeSpec.textColor,
      borderColor: themeSpec.borderColor,
      fontPairing: designPreset.fontPairing,
      fontScale: designPreset.fontScale || 'balanced',
      coverLayout: designPreset.coverLayout as CoverLayoutStyle,
      buttonStyle:
        designPreset.buttonStyle === 'pill'
          ? 'soft-pill'
          : designPreset.buttonStyle,
      cardStyle:
        designPreset.cardStyle === 'heritage-border'
          ? 'bordered'
          : designPreset.cardStyle === 'minimal-flat'
          ? 'soft-tinted'
          : 'elevated',
      sectionSpacing:
        designPreset.sectionSpacing === 'compact'
          ? 'cozy'
          : designPreset.sectionSpacing,
      animationsEnabled: draft.animationsEnabled,
      animationId: designPreset.animationId,
      heroImageTransform: {
        ...draft.heroImageTransform,
        aspectRatio: resolvedAspectRatio,
      },
      coupleImageTransform: draft.coupleImageTransform,
      backgroundConfig: {
        styleType: draft.customBackgroundImageUrl
          ? 'custom_image'
          : designPreset.backgroundConfig.styleType || 'solid',
        presetId:
          designPreset.backgroundConfig.presetId || 'clean-ivory',
        gradientCss: designPreset.backgroundConfig.gradientCss,
        patternScalePct:
          designPreset.backgroundConfig.patternScalePct ?? 100,
        backgroundPosition:
          designPreset.backgroundConfig.backgroundPosition || 'center',
        opacityPct: designPreset.backgroundConfig.opacityPct ?? 100,
        customImageUrl: draft.customBackgroundImageUrl || undefined,
        customImageBrightnessPct: 18,
      },
      musicConfig: {
        enabled: draft.musicEnabled,
        trackId: draft.musicTrackId,
        defaultPlaying: false,
        volumePct: 35,
      },
      sections: syncedSections,
      celebrationTitle: sanitizeStudioCopy(draft.celebrationTitle, 110),
      celebrationTime: sanitizeStudioCopy(draft.celebrationTime, 60),
      heroDesignId: designPreset.heroDesignId,
      heroDesignVersion: resolveHeroDesignSpec(
        designPreset.heroDesignId,
        draft.celebrationCategory
      ).version,
      heroPhotoFrameId: designPreset.heroPhotoFrameId,
      heroDividerId: designPreset.heroDividerId,
      heroTagline: sanitizeStudioCopy(draft.heroTagline, 120),
      heroAnimatedDivider: draft.heroAnimatedDivider,
      heroPhotoPlacement: designPreset.heroPhotoPlacement,
      heroDecorIntensity: designPreset.heroDecorIntensity,
      heroPhotoAspectRatio: resolvedAspectRatio,
      heroCtaEnabled: designPreset.heroCtaEnabled ?? true,
      heroQuickTilesEnabled: Boolean(designPreset.heroQuickTilesEnabled),
      wishlistAppearance: normalizeWishlistAppearanceConfig(draft.wishlistAppearance),
      creativeStudio: normalizeCreativeStudioConfig(draft.creativeStudio),
      venueDirectionsNote: draft.venueDirectionsNote,
      venueMapQuery: draft.venueMapQuery,
      hideShagunShriBranding: draft.hideShagunShriBranding,
      websiteIdentity: normalizeWebsiteIdentityConfig(draft.websiteIdentity),
      sectionVisibility: {
        story: secVisMap.get('story') ?? true,
        milestones: true,
        wishlist: draft.wishlistEnabled,
        events: secVisMap.get('schedule') ?? true,
        gallery: secVisMap.get('gallery') ?? true,
        venue: secVisMap.get('venue') ?? true,
        rsvp: secVisMap.get('rsvp') ?? true,
        countdown: secVisMap.get('countdown') ?? true,
        guestbook: !draft.disableGuestbook && (secVisMap.get('guestbook') ?? true),
        memories: secVisMap.get('memories') ?? true,
        thankYou: secVisMap.get('thank_you') ?? true,
        digital_invitation: secVisMap.get('digital_invitation') ?? true,
      },
    },
    privacy: {
      visibility: draft.visibility,
      hideVenue: draft.hideVenue,
      hideTargetAmounts: draft.hideTargetAmounts,
      hideContributionProgress: draft.hideContributionProgress,
      hideContributorNamesPublicly: draft.hideContributorNamesPublicly,
      disableGuestbook: draft.disableGuestbook,
      guestbookModerationEnabled: draft.guestbookModerationEnabled,
      deletionRequested: false,
    },
    verification: {
      status: 'not_started',
      providerName: 'ShagunShri Direct UPI · Secure QR Lock',
      lastUpdatedDisplay: 'Preview Mode',
      statusMessage: 'Configure Direct UPI details after creating your website.',
    },
  };
}

let cachedInitialPreviewDraft: WizardStudioDraft | null = null;

export function buildCanonicalDesignPreviewData(params: {
  preset: WebsiteDesignPresetSpec;
  activeThemePalette?: {
    themeId?: string;
    primaryColor: string;
    accentColor: string;
    secondaryAccentColor: string;
    canvasBg: string;
    surfaceBg?: string;
    textColor: string;
    borderColor: string;
    isDarkTheme?: boolean;
  };
  baseDraft?: WizardStudioDraft;
}): DemoWeddingData {
  const { preset, activeThemePalette, baseDraft } = params;
  if (!cachedInitialPreviewDraft) {
    cachedInitialPreviewDraft = buildInitialWizardDraft('wedding');
  }
  const sourceDraft = baseDraft || cachedInitialPreviewDraft;
  const resolvedThemeId =
    activeThemePalette?.themeId || preset.recommendedThemeId || sourceDraft.selectedThemeId;
  const resolvedThemeSpec =
    ALL_WEBSITE_THEMES.find((t) => t.id === resolvedThemeId) ||
    ALL_WEBSITE_THEMES.find((t) => t.id === preset.recommendedThemeId) ||
    ALL_WEBSITE_THEMES[0];

  const palette = activeThemePalette || {
    themeId: resolvedThemeSpec.id,
    primaryColor: preset.palette.primaryColor,
    accentColor: preset.palette.accentColor,
    secondaryAccentColor: preset.palette.secondaryAccentColor,
    canvasBg: preset.palette.canvasBg,
    surfaceBg: preset.palette.surfaceBg,
    textColor: preset.palette.textColor,
    borderColor: preset.palette.borderColor,
    isDarkTheme: preset.palette.isDarkTheme,
  };

  const mergedThemeSpec: WebsiteThemeExtendedSpec = {
    ...resolvedThemeSpec,
    id: palette.themeId || resolvedThemeSpec.id,
    primaryColor: palette.primaryColor,
    accentColor: palette.accentColor,
    secondaryAccentColor: palette.secondaryAccentColor,
    canvasBg: palette.canvasBg,
    surfaceBg: palette.surfaceBg || resolvedThemeSpec.surfaceBg,
    textColor: palette.textColor,
    borderColor: palette.borderColor,
    isDarkTheme: Boolean(palette.isDarkTheme ?? preset.palette.isDarkTheme),
  };

  const canonicalDraft: WizardStudioDraft = {
    ...sourceDraft,
    selectedThemeId: mergedThemeSpec.id,
    designPresetId: preset.id,
    compositionType: preset.compositionType,
    navStyle: preset.navStyle,
    countdownStyle: preset.countdownStyle,
    footerVariant: preset.footerVariant,
    heroImageWidthMode: preset.heroImageWidthMode,
    primaryColor: palette.primaryColor,
    accentColor: palette.accentColor,
    secondaryAccentColor: palette.secondaryAccentColor,
    canvasBg: palette.canvasBg,
    websiteLayout: preset.websiteLayout,
    fontPairing: preset.fontPairing,
    fontScale: preset.fontScale,
    coverLayout: preset.coverLayout as CoverLayoutStyle,
    buttonStyle: preset.buttonStyle === 'pill' ? 'soft-pill' : preset.buttonStyle,
    cardStyle:
      preset.cardStyle === 'heritage-border'
        ? 'bordered'
        : preset.cardStyle === 'minimal-flat'
        ? 'soft-tinted'
        : 'elevated',
    sectionSpacing:
      preset.sectionSpacing === 'compact' ? 'cozy' : preset.sectionSpacing,
    animationsEnabled: preset.animationId !== 'none',
    animationId: preset.animationId,
    backgroundStyleType: preset.backgroundConfig.styleType || 'solid',
    backgroundPresetId: preset.backgroundConfig.presetId || 'clean-ivory',
    backgroundGradientCss: preset.backgroundConfig.gradientCss,
    backgroundPatternScalePct: preset.backgroundConfig.patternScalePct ?? 100,
    backgroundPosition: preset.backgroundConfig.backgroundPosition || 'center',
    backgroundOpacityPct: preset.backgroundConfig.opacityPct ?? 100,
    heroDesignId: preset.heroDesignId,
    heroPhotoFrameId: preset.heroPhotoFrameId,
    heroDividerId: preset.heroDividerId,
    heroPhotoPlacement: preset.heroPhotoPlacement,
    heroDecorIntensity: preset.heroDecorIntensity,
    heroPhotoAspectRatio: preset.heroPhotoAspectRatio || '4:3',
    heroCtaEnabled: preset.heroCtaEnabled ?? true,
    heroQuickTilesEnabled: Boolean(preset.heroQuickTilesEnabled),
  };

  return convertWizardDraftToPreviewWeddingData(canonicalDraft, mergedThemeSpec);
}

export interface StudioReadinessItem {
  id: string;
  label: string;
  detail: string;
  status: 'ready' | 'attention' | 'upgrade_required';
  jumpStep: number;
}

export function evaluateStudioReadiness(params: {
  draft: WizardStudioDraft;
  activeTheme: WebsiteThemeExtendedSpec;
  entitlements: WebsiteStudioEntitlementSnapshot;
  usageSummary: AccountUsageSummary;
  slugAvailable: boolean;
  wishlistCapLimit: number;
}): {
  items: StudioReadinessItem[];
  readyCount: number;
  hasPublishBlockers: boolean;
  requiresUpgradeForPublish: boolean;
} {
  const { draft, activeTheme, entitlements, usageSummary, slugAvailable, wishlistCapLimit } = params;
  const prof = getCelebrationProfile(draft.celebrationCategory);

  const hasDetails =
    Boolean(draft.email.includes('@')) &&
    Boolean(draft.weddingDate.trim()) &&
    Boolean(draft.city.trim()) &&
    slugAvailable;
  const hasHonoree =
    Boolean(draft.partnerOne.trim()) &&
    (!prof.requireSecondHonoree || Boolean(draft.partnerTwo.trim()));
  const hasCover = Boolean(draft.heroImage.trim());
  const hasItinerary = draft.events.length > 0;
  const hasVenue = Boolean(draft.venue.trim());
  const wishlistWithinPlan =
    wishlistCapLimit < 0 ||
    wishlistCapLimit >= 999 ||
    draft.wishlistGoals.length <= wishlistCapLimit;

  const activeDesignPreset = draft.designPresetId
    ? ALL_WEBSITE_DESIGN_PRESETS.find((p) => p.id === draft.designPresetId)
    : undefined;
  const presetRequiresHigherTier = Boolean(
    activeDesignPreset && activeDesignPreset.minTierOrder > entitlements.tierOrder
  );
  const presetCoversTheme = Boolean(
    activeDesignPreset &&
      !presetRequiresHigherTier &&
      resolveWebsiteThemeSpec(activeDesignPreset.recommendedThemeId, ALL_WEBSITE_THEMES)
        .id === activeTheme.id
  );
  const themeRequiresHigherTier =
    !presetCoversTheme && activeTheme.minTierOrder > entitlements.tierOrder;

  const heroSpec = resolveHeroDesignSpec(draft.heroDesignId, draft.celebrationCategory);
  const frameSpec =
    HERO_PHOTO_FRAMES.find((f) => f.id === draft.heroPhotoFrameId) || HERO_PHOTO_FRAMES[0];
  const dividerSpec =
    HERO_DECORATIVE_DIVIDERS.find((d) => d.id === draft.heroDividerId) ||
    HERO_DECORATIVE_DIVIDERS[0];
  const heroDesignUnlockedViaAddon =
    !heroSpec.isShahiExclusive &&
    entitlements.tierOrder >= 1 &&
    (entitlements.unlockedHeroDesignIds || []).includes(heroSpec.id);
  const presetCoversHero = Boolean(
    activeDesignPreset &&
      !presetRequiresHigherTier &&
      activeDesignPreset.heroDesignId === heroSpec.id
  );
  const presetCoversFrame = Boolean(
    activeDesignPreset &&
      !presetRequiresHigherTier &&
      activeDesignPreset.heroPhotoFrameId === frameSpec.id
  );
  const presetCoversDivider = Boolean(
    activeDesignPreset &&
      !presetRequiresHigherTier &&
      activeDesignPreset.heroDividerId === dividerSpec.id
  );
  const heroDesignNeedsUpgrade =
    !presetCoversHero &&
    heroSpec.minTierOrder > entitlements.tierOrder &&
    !heroDesignUnlockedViaAddon;
  const heroFrameNeedsUpgrade =
    !presetCoversFrame && frameSpec.minTierOrder > entitlements.tierOrder;
  const heroDividerNeedsUpgrade =
    !presetCoversDivider && dividerSpec.minTierOrder > entitlements.tierOrder;

  const bgPresetSpec = WEBSITE_BACKGROUND_PRESETS.find(
    (b) => b.id === draft.backgroundPresetId
  );
  const presetCoversBg = Boolean(
    activeDesignPreset &&
      !presetRequiresHigherTier &&
      activeDesignPreset.backgroundConfig.presetId === draft.backgroundPresetId
  );
  const themeCoversBg = Boolean(
    activeTheme.minTierOrder <= entitlements.tierOrder &&
      activeTheme.defaultBackgroundPreset === draft.backgroundPresetId
  );
  const bgNeedsUpgrade =
    (Boolean(draft.customBackgroundImageUrl?.trim()) &&
      draft.backgroundStyleType === 'custom_image' &&
      !entitlements.canUseCustomBackgroundUpload) ||
    (!presetCoversBg &&
      !themeCoversBg &&
      Boolean(bgPresetSpec && bgPresetSpec.minTierOrder > entitlements.tierOrder && !entitlements.canUseCustomBackgrounds));

  const animSpec = WEBSITE_ANIMATIONS.find((a) => a.id === draft.animationId);
  const presetCoversAnim = Boolean(
    activeDesignPreset &&
      !presetRequiresHigherTier &&
      activeDesignPreset.animationId === draft.animationId
  );
  const themeCoversAnim = Boolean(
    activeTheme.minTierOrder <= entitlements.tierOrder &&
      activeTheme.defaultAnimationId === draft.animationId
  );
  const animNeedsUpgrade =
    Boolean(draft.animationsEnabled) &&
    draft.animationId !== 'none' &&
    !presetCoversAnim &&
    !themeCoversAnim &&
    Boolean(animSpec && animSpec.minTierOrder > entitlements.tierOrder);

  const designOrComponentNeedsUpgrade =
    presetRequiresHigherTier ||
    themeRequiresHigherTier ||
    heroDesignNeedsUpgrade ||
    heroFrameNeedsUpgrade ||
    heroDividerNeedsUpgrade ||
    bgNeedsUpgrade ||
    animNeedsUpgrade;

  const requiredUpgradeTiers: number[] = [];
  if (presetRequiresHigherTier && activeDesignPreset) {
    requiredUpgradeTiers.push(activeDesignPreset.minTierOrder);
  }
  if (themeRequiresHigherTier) requiredUpgradeTiers.push(activeTheme.minTierOrder);
  if (heroDesignNeedsUpgrade) requiredUpgradeTiers.push(heroSpec.minTierOrder);
  if (heroFrameNeedsUpgrade) requiredUpgradeTiers.push(frameSpec.minTierOrder);
  if (heroDividerNeedsUpgrade) requiredUpgradeTiers.push(dividerSpec.minTierOrder);
  if (bgNeedsUpgrade) requiredUpgradeTiers.push(bgPresetSpec?.minTierOrder ?? 4);
  if (animNeedsUpgrade && animSpec) requiredUpgradeTiers.push(animSpec.minTierOrder);

  const highestRequiredTierOrder = requiredUpgradeTiers.length
    ? Math.max(...requiredUpgradeTiers)
    : 0;
  const highestRequiredPlanName =
    DEFAULT_MEMBERSHIP_PLANS.find((p) => p.tierOrder >= highestRequiredTierOrder)?.name ||
    activeDesignPreset?.tierLabel ||
    'a higher plan';

  const hasCredit = usageSummary.celebrationsRemaining > 0;

  const normalizedIdentity = normalizeWebsiteIdentityConfig(draft.websiteIdentity);
  const selectedMonogramMeta = MONOGRAM_STYLES.find(
    (m) => m.id === normalizedIdentity.monogramStyle
  );
  const customLogoNeedsUpgrade =
    normalizedIdentity.headerMode === 'custom_logo' &&
    !entitlements.canUseCustomHeaderLogo;
  const coutureMonogramNeedsUpgrade =
    normalizedIdentity.headerMode === 'monogram' &&
    Boolean(selectedMonogramMeta?.isCouture) &&
    !entitlements.canUseCoutureMonogramStyles;
  const footerRemovalNeedsUpgrade =
    Boolean(draft.hideShagunShriBranding) && !entitlements.canRemoveBranding;
  const identityNeedsUpgrade =
    customLogoNeedsUpgrade || coutureMonogramNeedsUpgrade || footerRemovalNeedsUpgrade;
  const computedInitials = computeCelebrationInitials(
    draft.partnerOne,
    draft.partnerTwo,
    normalizedIdentity.customInitials
  );

  const designDisplayLabel = activeDesignPreset
    ? `${activeDesignPreset.name} · ${activeTheme.name}`
    : `Custom Website Design · ${activeTheme.name}`;

  const items: StudioReadinessItem[] = [
    {
      id: 'details',
      label: 'Celebration Details & Custom URL',
      detail: hasDetails
        ? `${prof.title} · /${prof.slug === 'wedding' ? 'w' : 'c'}/${draft.customSlug} ready`
        : 'Add valid email, date, city, and an available URL slug.',
      status: hasDetails ? 'ready' : 'attention',
      jumpStep: 1,
    },
    {
      id: 'honoree',
      label: 'Honoree / Couple Names',
      detail: hasHonoree
        ? formatHonoreeDisplayNames(draft.partnerOne, draft.partnerTwo, draft.celebrationCategory)
        : `Enter ${prof.honoreeOneLabel}.`,
      status: hasHonoree ? 'ready' : 'attention',
      jumpStep: 1,
    },
    {
      id: 'website_design',
      label: `Website Design: ${designDisplayLabel}`,
      detail: designOrComponentNeedsUpgrade
        ? `Previewing "${activeDesignPreset?.name || heroSpec.name}" (${highestRequiredPlanName}). Private draft previews are free — upgrade to ${highestRequiredPlanName} when ready to publish live.`
        : `Complete website template & ${activeTheme.name} palette included cleanly on your ${entitlements.planName} plan.`,
      status: designOrComponentNeedsUpgrade ? 'upgrade_required' : 'ready',
      jumpStep: 2,
    },
    {
      id: 'cover',
      label: 'Cover Photograph & Welcome Copy',
      detail: hasCover
        ? 'Cover photograph and welcome note configured.'
        : 'Add a cover photo in Step 1 or Step 3 for best first impression.',
      status: hasCover ? 'ready' : 'attention',
      jumpStep: 3,
    },
    {
      id: 'website_identity',
      label: 'Personalised Website Identity & Header',
      detail: identityNeedsUpgrade
        ? customLogoNeedsUpgrade
          ? 'Custom Header Logo unlocks on Maharaja+ or via ₹299 Remove Branding Add-On.'
          : footerRemovalNeedsUpgrade
          ? 'White-Label Footer Branding Removal unlocks on Rajsi+ or via ₹299 Add-On.'
          : 'Couture Monogram frames unlock from Saubhagya (₹899) onwards.'
        : `Zero ShagunShri header branding · Mode: ${normalizedIdentity.headerMode} (${computedInitials}).`,
      status: identityNeedsUpgrade ? 'upgrade_required' : 'ready',
      jumpStep: 3,
    },
    {
      id: 'itinerary',
      label: `Itinerary (${draft.events.length} Gatherings)`,
      detail: hasItinerary
        ? `${draft.events[0].title}${draft.events.length > 1 ? ` + ${draft.events.length - 1} more` : ''}`
        : 'Add at least one ceremony or gathering.',
      status: hasItinerary ? 'ready' : 'attention',
      jumpStep: 4,
    },
    {
      id: 'venue',
      label: 'Primary Venue & Map Guidance',
      detail: hasVenue
        ? `${draft.venue}, ${draft.city}`
        : 'Specify your celebration venue address.',
      status: hasVenue ? 'ready' : 'attention',
      jumpStep: 4,
    },
    {
      id: 'wishlist',
      label: draft.wishlistEnabled
        ? `Gift Wishlist (${draft.wishlistGoals.length} Items)`
        : 'Gift Wishlist Hidden (Direct Shagun Only)',
      detail: !wishlistWithinPlan
        ? `Your ${entitlements.planName} plan includes up to ${wishlistCapLimit} wishlist items (currently ${draft.wishlistGoals.length}). Upgrade plan or trim items before publishing.`
        : draft.wishlistEnabled
        ? `${draft.wishlistGoals.length} goal(s) active · 0% gift commission`
        : 'Skipped or hidden from landing page — Direct Shagun stays ready.',
      status: wishlistWithinPlan ? 'ready' : 'upgrade_required',
      jumpStep: 5,
    },
    {
      id: 'credits',
      label: 'Website Publication Credit',
      detail: hasCredit
        ? `${usageSummary.celebrationsRemaining} credit ready to publish live.`
        : 'Free Shubh Preview has 0 Publication Credits — choose any plan (from ₹499) when publishing.',
      status: hasCredit ? 'ready' : 'upgrade_required',
      jumpStep: 6,
    },
  ];

  const readyCount = items.filter((i) => i.status === 'ready').length;
  const hasPublishBlockers = !hasDetails || !hasHonoree;
  const requiresUpgradeForPublish =
    !hasCredit ||
    designOrComponentNeedsUpgrade ||
    !wishlistWithinPlan ||
    identityNeedsUpgrade;

  return {
    items,
    readyCount,
    hasPublishBlockers,
    requiresUpgradeForPublish,
  };
}

export function validateWebsiteDesignForPublish(params: {
  designPresetId?: string;
  themeId?: string;
  coverLayout?: string;
  animationId?: string;
  animationsEnabled?: boolean;
  backgroundPresetId?: string;
  customBackgroundImageUrl?: string;
  backgroundStyleType?: string;
  heroDesignId?: string;
  heroPhotoFrameId?: string;
  heroDividerId?: string;
  heroAnimatedDivider?: boolean;
  heroPhotoPlacement?: string;
  heroDecorIntensity?: string;
  previousPublishedConfig?: {
    designPresetId?: string;
    themeId?: string;
    coverLayout?: string;
    animationId?: string;
    backgroundPresetId?: string;
    heroDesignId?: string;
    heroPhotoFrameId?: string;
    heroDividerId?: string;
  };
  membership: UserMembershipSnapshot;
  weddingId?: string;
  plans?: MembershipPlanSpec[];
}): { valid: boolean; error?: string; requiredTierOrder?: number; requiredTierName?: string } {
  const {
    designPresetId,
    themeId,
    coverLayout,
    animationId,
    animationsEnabled,
    backgroundPresetId,
    customBackgroundImageUrl,
    backgroundStyleType,
    heroDesignId,
    heroPhotoFrameId,
    heroDividerId,
    previousPublishedConfig,
    membership,
    weddingId,
    plans = DEFAULT_MEMBERSHIP_PLANS,
  } = params;

  const entitlements = evaluateWebsiteStudioEntitlements(membership, plans, weddingId);
  const preset: WebsiteDesignPresetSpec | undefined = designPresetId
    ? ALL_WEBSITE_DESIGN_PRESETS.find((p) => p.id === designPresetId)
    : undefined;

  if (
    preset &&
    preset.id !== previousPublishedConfig?.designPresetId &&
    preset.minTierOrder > entitlements.tierOrder
  ) {
    return {
      valid: false,
      requiredTierOrder: preset.minTierOrder,
      requiredTierName: preset.tierLabel,
      error: `The "${preset.name}" complete website template requires ${preset.tierLabel} membership or higher before publishing. Continue previewing privately in drafts or upgrade cleanly to publish.`,
    };
  }

  const presetEntitled = Boolean(preset && preset.minTierOrder <= entitlements.tierOrder);
  const themeSpec = themeId ? resolveWebsiteThemeSpec(themeId) : undefined;
  const presetCoversTheme = Boolean(
    presetEntitled &&
      preset &&
      themeSpec &&
      resolveWebsiteThemeSpec(preset.recommendedThemeId, ALL_WEBSITE_THEMES).id === themeSpec.id
  );
  if (
    themeSpec &&
    !presetCoversTheme &&
    themeSpec.id !== previousPublishedConfig?.themeId
  ) {
    const isExclusive = themeSpec.tierCategory === 'exclusive' || themeSpec.minTierOrder >= 6;
    if (isExclusive && !entitlements.canUseExclusiveShahiThemes) {
      return {
        valid: false,
        requiredTierOrder: 6,
        requiredTierName: 'Shahi',
        error: `"${themeSpec.name}" is a Shahi Exclusive colour theme. Upgrade to Shahi before publishing.`,
      };
    }
    if (themeSpec.minTierOrder > entitlements.tierOrder) {
      const reqPlan =
        plans.find((p) => p.tierOrder >= themeSpec.minTierOrder)?.name || 'a higher plan';
      return {
        valid: false,
        requiredTierOrder: themeSpec.minTierOrder,
        requiredTierName: reqPlan,
        error: `"${themeSpec.name}" colour theme requires ${reqPlan} membership before publishing.`,
      };
    }
  }

  const heroCoveredByPreset = Boolean(
    presetEntitled &&
      (!heroDesignId || preset?.heroDesignId === heroDesignId) &&
      (!heroPhotoFrameId || preset?.heroPhotoFrameId === heroPhotoFrameId) &&
      (!heroDividerId || preset?.heroDividerId === heroDividerId)
  );
  if (!heroCoveredByPreset) {
    const heroCheck = validateHeroCustomisationForPublish({
      heroDesignId:
        presetEntitled && heroDesignId === preset?.heroDesignId ? undefined : heroDesignId,
      heroPhotoFrameId:
        presetEntitled && heroPhotoFrameId === preset?.heroPhotoFrameId
          ? undefined
          : heroPhotoFrameId,
      heroDividerId:
        presetEntitled && heroDividerId === preset?.heroDividerId ? undefined : heroDividerId,
      heroAnimatedDivider: params.heroAnimatedDivider,
      heroPhotoPlacement: params.heroPhotoPlacement,
      heroDecorIntensity: params.heroDecorIntensity,
      previousPublishedConfig,
      membership,
      weddingId,
      plans,
    });
    if (!heroCheck.valid) {
      return { valid: false, error: heroCheck.error };
    }
  }

  if (
    customBackgroundImageUrl?.trim() &&
    backgroundStyleType === 'custom_image' &&
    !entitlements.canUseCustomBackgroundUpload
  ) {
    return {
      valid: false,
      requiredTierOrder: 4,
      requiredTierName: 'Maharaja',
      error:
        'Custom backdrop images require Maharaja membership or higher before publishing.',
    };
  }

  const bgSpec = backgroundPresetId
    ? WEBSITE_BACKGROUND_PRESETS.find((b) => b.id === backgroundPresetId)
    : undefined;
  const bgCovered = Boolean(
    (presetEntitled && preset?.backgroundConfig.presetId === backgroundPresetId) ||
      (themeSpec &&
        themeSpec.minTierOrder <= entitlements.tierOrder &&
        themeSpec.defaultBackgroundPreset === backgroundPresetId)
  );
  if (
    bgSpec &&
    !bgCovered &&
    backgroundPresetId !== previousPublishedConfig?.backgroundPresetId &&
    bgSpec.minTierOrder > entitlements.tierOrder &&
    !entitlements.canUseCustomBackgrounds
  ) {
    const reqPlan = plans.find((p) => p.tierOrder >= bgSpec.minTierOrder)?.name || 'Maharaja';
    return {
      valid: false,
      requiredTierOrder: bgSpec.minTierOrder,
      requiredTierName: reqPlan,
      error: `Backdrop texture "${bgSpec.label}" requires ${reqPlan} membership before publishing.`,
    };
  }

  const animSpec = animationId
    ? WEBSITE_ANIMATIONS.find((a) => a.id === animationId)
    : undefined;
  const animCovered = Boolean(
    (presetEntitled && preset?.animationId === animationId) ||
      (themeSpec &&
        themeSpec.minTierOrder <= entitlements.tierOrder &&
        themeSpec.defaultAnimationId === animationId)
  );
  if (
    animationsEnabled !== false &&
    animationId &&
    animationId !== 'none' &&
    animSpec &&
    !animCovered &&
    animationId !== previousPublishedConfig?.animationId &&
    animSpec.minTierOrder > entitlements.tierOrder
  ) {
    const reqPlan = plans.find((p) => p.tierOrder >= animSpec.minTierOrder)?.name || 'Utsav';
    return {
      valid: false,
      requiredTierOrder: animSpec.minTierOrder,
      requiredTierName: reqPlan,
      error: `Entrance animation "${animSpec.label}" requires ${reqPlan} membership before publishing.`,
    };
  }

  const coverSpec = coverLayout
    ? WEBSITE_COVER_LAYOUTS.find((c) => c.id === coverLayout)
    : undefined;
  const coverCovered = Boolean(presetEntitled && preset?.coverLayout === coverLayout);
  if (
    coverSpec &&
    !coverCovered &&
    coverLayout !== previousPublishedConfig?.coverLayout &&
    coverSpec.minTierOrder > entitlements.tierOrder &&
    !entitlements.canUseCustomLayouts
  ) {
    const reqPlan = plans.find((p) => p.tierOrder >= coverSpec.minTierOrder)?.name || 'Rajsi';
    return {
      valid: false,
      requiredTierOrder: coverSpec.minTierOrder,
      requiredTierName: reqPlan,
      error: `Cover architecture "${coverSpec.label}" requires ${reqPlan} membership before publishing.`,
    };
  }

  return { valid: true };
}

export function isHeroDesignUnlockedQuickHelper(
  designId: HeroDesignId,
  membership: UserMembershipSnapshot,
  weddingId?: string
): boolean {
  return isHeroDesignEntitled(designId, membership, weddingId);
}
export { isHeroPhotoFrameEntitled, isHeroDividerEntitled, resolveWebsiteDesignPresetSpec };

