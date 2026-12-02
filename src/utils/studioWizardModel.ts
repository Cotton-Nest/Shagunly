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

export const WIZARD_DRAFT_STORAGE_KEY = 'shagunly_onboarding_wizard_draft_v3';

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

    selectedThemeId: themeSpec.id,
    designPresetId: 'classic-invitation',
    compositionType: 'centered-invitation',
    navStyle: 'ivory-sticky',
    countdownStyle: 'royal-boxes',
    footerVariant: 'classic-centered',
    heroImageWidthMode: 'standard',
    primaryColor: themeSpec.primaryColor,
    accentColor: themeSpec.accentColor,
    secondaryAccentColor: themeSpec.secondaryAccentColor,
    canvasBg: themeSpec.canvasBg,
    websiteLayout: 'premium-tab-grid',
    fontPairing: (themeSpec.defaultFontPairing as FontPairingStyle) || 'cormorant-jakarta',
    fontScale: 'balanced',
    coverLayout: (themeSpec.defaultCoverLayout as CoverLayoutStyle) || 'arch-frame',
    buttonStyle: 'rounded',
    cardStyle: 'elevated',
    sectionSpacing: 'balanced',
    animationsEnabled: true,
    animationId: themeSpec.defaultAnimationId || 'liquid-silk',
    backgroundStyleType: 'pattern',
    backgroundPresetId: themeSpec.defaultBackgroundPreset || 'clean-ivory',
    backgroundPatternScalePct: 100,
    backgroundPosition: 'center',
    backgroundOpacityPct: 100,
    customBackgroundImageUrl: '',
    musicEnabled: false,
    musicTrackId: 'shehnai-morning',
    heroDesignId: defaultHeroSpec.id,
    heroPhotoFrameId:
      HERO_PHOTO_FRAMES.find(
        (f) => f.id === defaultHeroSpec.defaultFrameId && f.minTierOrder === 0
      )?.id || 'soft-rounded',
    heroDividerId:
      HERO_DECORATIVE_DIVIDERS.find(
        (d) => d.id === defaultHeroSpec.defaultDividerId && d.minTierOrder === 0
      )?.id || 'hairline-gold',
    heroTagline: '',
    heroAnimatedDivider: false,
    heroPhotoPlacement: 'auto',
    heroDecorIntensity: 'balanced',

    heroImage: SHAGUNLY_IMAGES.heroWedding,
    coupleImage: SHAGUNLY_IMAGES.demoCouple,
    heroImageTransform: { ...DEFAULT_HERO_TRANSFORM },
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
  const themeSpec =
    themeSpecParam ||
    ALL_WEBSITE_THEMES.find((t) => t.id === draft.selectedThemeId) ||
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

  const syncedSections = draft.sections.map((s) => {
    if (s.id === 'wishlist') {
      return { ...s, enabled: draft.wishlistEnabled };
    }
    if (s.id === 'guestbook') {
      return { ...s, enabled: s.enabled && !draft.disableGuestbook };
    }
    return s;
  });

  const secVisMap = new Map<WebsiteSectionId, boolean>(
    syncedSections.map((s) => [s.id, s.enabled])
  );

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
    heroImage: draft.heroImage,
    coupleImage: draft.coupleImage || draft.heroImage || SHAGUNLY_IMAGES.demoCouple,
    partnerOneImage: draft.coupleImage || SHAGUNLY_IMAGES.demoCouple,
    partnerTwoImage: draft.heroImage || SHAGUNLY_IMAGES.heroWedding,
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
      designPresetId: draft.designPresetId,
      compositionType: draft.compositionType,
      navStyle: draft.navStyle,
      countdownStyle: draft.countdownStyle,
      footerVariant: draft.footerVariant,
      heroImageWidthMode: draft.heroImageWidthMode,
      websiteLayout: draft.websiteLayout,
      primaryColor: draft.primaryColor,
      accentColor: draft.accentColor,
      secondaryAccentColor: draft.secondaryAccentColor || themeSpec.secondaryAccentColor,
      canvasBg: draft.canvasBg,
      textColor: themeSpec.textColor,
      borderColor: themeSpec.borderColor,
      fontPairing: draft.fontPairing,
      fontScale: draft.fontScale || 'balanced',
      coverLayout: draft.coverLayout,
      buttonStyle: draft.buttonStyle,
      cardStyle: draft.cardStyle,
      sectionSpacing: draft.sectionSpacing,
      animationsEnabled: draft.animationsEnabled,
      animationId: draft.animationId,
      heroImageTransform: draft.heroImageTransform,
      coupleImageTransform: draft.coupleImageTransform,
      backgroundConfig: {
        styleType: draft.customBackgroundImageUrl
          ? 'custom_image'
          : draft.backgroundStyleType || 'pattern',
        presetId: draft.backgroundPresetId,
        gradientCss: draft.backgroundGradientCss,
        patternScalePct: draft.backgroundPatternScalePct ?? 100,
        backgroundPosition: draft.backgroundPosition || 'center',
        opacityPct: draft.backgroundOpacityPct ?? 100,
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
      heroDesignId: draft.heroDesignId,
      heroDesignVersion: resolveHeroDesignSpec(draft.heroDesignId, draft.celebrationCategory).version,
      heroPhotoFrameId: draft.heroPhotoFrameId,
      heroDividerId: draft.heroDividerId,
      heroTagline: sanitizeStudioCopy(draft.heroTagline, 120),
      heroAnimatedDivider: draft.heroAnimatedDivider,
      heroPhotoPlacement: draft.heroPhotoPlacement,
      heroDecorIntensity: draft.heroDecorIntensity,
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

  const themeRequiresHigherTier =
    activeTheme.minTierOrder > entitlements.tierOrder;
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
  const heroDesignNeedsUpgrade =
    heroSpec.minTierOrder > entitlements.tierOrder && !heroDesignUnlockedViaAddon;
  const heroFrameNeedsUpgrade = frameSpec.minTierOrder > entitlements.tierOrder;
  const heroDividerNeedsUpgrade = dividerSpec.minTierOrder > entitlements.tierOrder;
  const heroStylingNeedsUpgrade =
    heroDesignNeedsUpgrade || heroFrameNeedsUpgrade || heroDividerNeedsUpgrade;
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
      id: 'theme',
      label: `Theme: ${activeTheme.name}`,
      detail: themeRequiresHigherTier
        ? `Previewing a Tier ${activeTheme.minTierOrder}+ theme (${activeTheme.tierCategory}). Publishing unlocks automatically when upgrading plan.`
        : `Included cleanly in your ${entitlements.planName} tier.`,
      status: themeRequiresHigherTier ? 'upgrade_required' : 'ready',
      jumpStep: 2,
    },
    {
      id: 'hero_design',
      label: `Header & Hero: ${heroSpec.name}`,
      detail: heroDesignNeedsUpgrade
        ? heroSpec.isShahiExclusive
          ? `${heroSpec.name} is Shahi Exclusive — upgrade to Shahi to publish.`
          : `Previewing "${heroSpec.name}" (${heroSpec.tierName}). Unlock for ₹99 on any paid plan or upgrade to ${heroSpec.tierName}.`
        : heroFrameNeedsUpgrade
        ? `Photo frame "${frameSpec.name}" requires ${frameSpec.tierName} before publishing.`
        : heroDividerNeedsUpgrade
        ? `Decorative divider "${dividerSpec.name}" requires ${dividerSpec.tierName} before publishing.`
        : `Hero layout, "${frameSpec.name}" frame & "${dividerSpec.name}" divider ready.`,
      status: heroStylingNeedsUpgrade ? 'upgrade_required' : 'ready',
      jumpStep: 3,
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
        : 'Hidden from main landing page per your Step 5 toggle.',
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
    themeRequiresHigherTier ||
    heroStylingNeedsUpgrade ||
    !wishlistWithinPlan ||
    identityNeedsUpgrade;

  return {
    items,
    readyCount,
    hasPublishBlockers,
    requiresUpgradeForPublish,
  };
}
