/**
 * ShagunShri Phase 4 — Website Customisation Studio Pure Engine
 *
 * Handles:
 * - Sanitization & XSS stripping on custom copy and URLs (blocks <script>, javascript:, on*=, data:image)
 * - Default ordered 14 website sections per celebration category
 * - Resolving active theme + custom config cleanly (preserving backward compatibility)
 * - Child-celebration safe privacy defaults (naming_ceremony, baby_shower, kid birthdays)
 * - Invitation Card Studio one-click Website Theme sync without touching guest lists or QR locks
 * - Compact JSON serialization (`<= 2000` chars) for Firestore `websiteConfigSummary`
 */
import type {
  DemoWeddingData,
  TenantPrivacySettings,
  TenantThemeConfig,
  WebsiteSectionId,
  WebsiteSectionSetting,
  WeddingThemeSpec,
} from '../data/shagunlyData';
import type { CelebrationCategoryType } from '../data/membershipArchitecture';
import type { SavedWeddingCard } from '../data/weddingCardData';
import {
  ALL_WEBSITE_THEMES,
  resolveWebsiteThemeSpec,
  type WebsiteFontPairingId,
} from '../data/websiteThemes';
import { SHAGUNLY_IMAGES } from '../data/shagunlyData';

export interface SectionRegistryMeta {
  id: WebsiteSectionId;
  label: string;
  description: string;
  defaultHeading: string;
  defaultSubtitle: string;
}

export const WEBSITE_SECTION_CATALOG: SectionRegistryMeta[] = [
  {
    id: 'welcome',
    label: 'Cover & Welcome Banner',
    description: 'Primary hero frame, celebration title, hashtag & date.',
    defaultHeading: 'Warm Welcome',
    defaultSubtitle: 'Together with our loved ones',
  },
  {
    id: 'honoree',
    label: 'Honoree Spotlight',
    description: 'Dedicated portrait card celebrating single or dual honorees.',
    defaultHeading: 'Celebration Honoree',
    defaultSubtitle: 'Moments, warmth, and cherished blessings',
  },
  {
    id: 'countdown',
    label: 'Celebration Countdown',
    description: 'Live countdown to your celebration date and muhurat.',
    defaultHeading: 'Counting the Moments',
    defaultSubtitle: 'We look forward to celebrating with you',
  },
  {
    id: 'schedule',
    label: 'Ceremony Schedule & Itinerary',
    description: 'Synchronised directly from your Phase 3 Event & Schedule manager.',
    defaultHeading: 'Celebration Itinerary',
    defaultSubtitle: 'Join us across our auspicious gatherings',
  },
  {
    id: 'story',
    label: 'Our Story & Milestones',
    description: 'Personal narrative & relationship/family milestone chapters.',
    defaultHeading: 'Our Story',
    defaultSubtitle: 'A journey of gratitude and togetherness',
  },
  {
    id: 'gallery',
    label: 'Photo Gallery',
    description: 'Curated celebration photographs with full-screen lightbox.',
    defaultHeading: 'Photo Moments',
    defaultSubtitle: 'Candid highlights from our journey',
  },
  {
    id: 'venue',
    label: 'Venue & Directions',
    description: 'Venue details, arrival notes, and one-tap maps direction.',
    defaultHeading: 'Venue & Arrival',
    defaultSubtitle: 'Directions & hospitality notes for guests',
  },
  {
    id: 'rsvp',
    label: 'RSVP Invitation Info',
    description: 'Guides invited guests to use their personalised `/rsvp/:token` invite.',
    defaultHeading: 'Kindly Confirm Attendance',
    defaultSubtitle: 'Respond via your personalised family RSVP invitation link',
  },
  {
    id: 'direct_shagun',
    label: 'Direct UPI Shagun',
    description: 'Protected by Secure QR Lock · 0% platform commission.',
    defaultHeading: 'Direct UPI Shagun Blessing',
    defaultSubtitle: '100% goes directly to the family with zero commission',
  },
  {
    id: 'wishlist',
    label: 'Dedicated Gift Wishlist',
    description: 'Contribute towards curated future dreams and milestones.',
    defaultHeading: 'Dedicated Gift Wishlist',
    defaultSubtitle: 'Every blessing builds our cherished next chapter',
  },
  {
    id: 'guestbook',
    label: 'Blessings & Guestbook',
    description: 'Moderation-safe wall of warm blessings from loved ones.',
    defaultHeading: 'Wall of Blessings',
    defaultSubtitle: 'Leave a cherished note for our family',
  },
  {
    id: 'memories',
    label: 'Celebration Memories Book',
    description: 'Keepsake album of family notes, photographs & milestone reflections.',
    defaultHeading: 'Celebration Memories Book',
    defaultSubtitle: 'A digital keepsake treasured for years to come',
  },
  {
    id: 'thank_you',
    label: 'Thank-You Gratitude Note',
    description: 'Closing heartfelt appreciation note from the host family.',
    defaultHeading: 'With Heartfelt Gratitude',
    defaultSubtitle: 'Your presence and blessings mean everything',
  },
  {
    id: 'footer',
    label: 'Signature Footer',
    description: 'Displays ShagunShri signature or White-Label celebration footer.',
    defaultHeading: 'Celebration Signature',
    defaultSubtitle: 'Shagun se sapno tak...',
  },
];

export const DEFAULT_SECTION_ORDER: WebsiteSectionId[] = WEBSITE_SECTION_CATALOG.map(
  (s) => s.id
);

export function sanitizeStudioCopy(value: string | undefined | null, maxLen = 400): string {
  if (!value || typeof value !== 'string') return '';
  return value
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<\/?[^>]+(>|$)/g, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+\s*=/gi, '')
    .trim()
    .slice(0, maxLen);
}

export function sanitizeStudioUrl(url: string | undefined | null, fallback = ''): string {
  if (!url || typeof url !== 'string') return fallback;
  const trimmed = url.trim();
  if (
    !trimmed ||
    trimmed.startsWith('data:image') ||
    trimmed.toLowerCase().startsWith('javascript:')
  ) {
    return fallback;
  }
  if (trimmed.startsWith('https://') || trimmed.startsWith('/src/assets/')) {
    return trimmed.slice(0, 500);
  }
  return fallback;
}

export function isChildOrientedCategory(category?: CelebrationCategoryType | string): boolean {
  const norm = String(category || '').toLowerCase();
  return (
    norm.includes('naming') ||
    norm.includes('baby_shower') ||
    norm.includes('baby shower') ||
    norm.includes('godh') ||
    norm.includes('namkaran') ||
    norm.includes('first birthday') ||
    norm.includes('kid')
  );
}

export function applyChildCelebrationPrivacyDefaults(
  category: CelebrationCategoryType | string | undefined,
  existingPrivacy?: Partial<TenantPrivacySettings>
): TenantPrivacySettings {
  const childSafe = isChildOrientedCategory(category);
  return {
    visibility: existingPrivacy?.visibility || (childSafe ? 'unlisted' : 'public'),
    hideVenue: existingPrivacy?.hideVenue ?? childSafe,
    hideTargetAmounts: existingPrivacy?.hideTargetAmounts ?? false,
    hideContributionProgress: existingPrivacy?.hideContributionProgress ?? false,
    hideContributorNamesPublicly: existingPrivacy?.hideContributorNamesPublicly ?? childSafe,
    disableGuestbook: existingPrivacy?.disableGuestbook ?? false,
    guestbookModerationEnabled: existingPrivacy?.guestbookModerationEnabled ?? childSafe,
    deletionRequested: existingPrivacy?.deletionRequested ?? false,
    deletionRequestedAt: existingPrivacy?.deletionRequestedAt,
  };
}

export function getDefaultSectionsForWedding(
  wedding: DemoWeddingData
): WebsiteSectionSetting[] {
  const vis = wedding.themeConfig?.sectionVisibility;
  return WEBSITE_SECTION_CATALOG.map((meta, index) => {
    let enabled = true;
    if (meta.id === 'countdown') enabled = vis?.countdown ?? true;
    else if (meta.id === 'schedule') enabled = vis?.events ?? true;
    else if (meta.id === 'story') enabled = vis?.story ?? true;
    else if (meta.id === 'gallery') enabled = vis?.gallery ?? true;
    else if (meta.id === 'venue') enabled = vis?.venue ?? true;
    else if (meta.id === 'rsvp') enabled = vis?.rsvp ?? true;
    else if (meta.id === 'wishlist') enabled = vis?.wishlist ?? true;
    else if (meta.id === 'guestbook') enabled = (vis?.guestbook ?? true) && !wedding.privacy?.disableGuestbook;
    else if (meta.id === 'memories') enabled = vis?.memories ?? false;
    else if (meta.id === 'thank_you') enabled = vis?.thankYou ?? true;

    return {
      id: meta.id,
      enabled,
      orderIndex: index,
      customHeading: meta.defaultHeading,
      customSubtitle: meta.defaultSubtitle,
      layoutVariant: 'card-grid',
    };
  });
}

export function mergeAndNormalizeSections(
  wedding: DemoWeddingData,
  existing?: WebsiteSectionSetting[]
): WebsiteSectionSetting[] {
  const defaults = getDefaultSectionsForWedding(wedding);
  if (!existing || existing.length === 0) return defaults;

  const byId = new Map<WebsiteSectionId, WebsiteSectionSetting>();
  for (const d of defaults) {
    byId.set(d.id, d);
  }
  for (const item of existing) {
    const def = byId.get(item.id);
    if (def) {
      byId.set(item.id, {
        ...def,
        ...item,
        customHeading: sanitizeStudioCopy(item.customHeading, 90) || def.customHeading,
        customSubtitle: sanitizeStudioCopy(item.customSubtitle, 160) || def.customSubtitle,
      });
    }
  }
  return Array.from(byId.values())
    .sort((a, b) => a.orderIndex - b.orderIndex)
    .map((s, idx) => ({ ...s, orderIndex: idx }));
}

export function buildResolvedWebsiteStudioConfig(
  wedding: DemoWeddingData,
  themeCatalog: WeddingThemeSpec[] = ALL_WEBSITE_THEMES
): { theme: WeddingThemeSpec; config: TenantThemeConfig } {
  const spec = resolveWebsiteThemeSpec(
    wedding.themeConfig?.themeId || wedding.themeId,
    themeCatalog
  );
  const existing = wedding.themeConfig;
  const sections = mergeAndNormalizeSections(wedding, existing?.sections);

  const sectionVisibility = {
    story: sections.find((s) => s.id === 'story')?.enabled ?? existing?.sectionVisibility?.story ?? true,
    milestones: existing?.sectionVisibility?.milestones ?? true,
    wishlist: sections.find((s) => s.id === 'wishlist')?.enabled ?? existing?.sectionVisibility?.wishlist ?? true,
    events: sections.find((s) => s.id === 'schedule')?.enabled ?? existing?.sectionVisibility?.events ?? true,
    gallery: sections.find((s) => s.id === 'gallery')?.enabled ?? existing?.sectionVisibility?.gallery ?? true,
    guestbook: sections.find((s) => s.id === 'guestbook')?.enabled ?? existing?.sectionVisibility?.guestbook ?? true,
    thankYou: sections.find((s) => s.id === 'thank_you')?.enabled ?? existing?.sectionVisibility?.thankYou ?? true,
    memories: sections.find((s) => s.id === 'memories')?.enabled ?? existing?.sectionVisibility?.memories ?? false,
    venue: sections.find((s) => s.id === 'venue')?.enabled ?? existing?.sectionVisibility?.venue ?? true,
    rsvp: sections.find((s) => s.id === 'rsvp')?.enabled ?? existing?.sectionVisibility?.rsvp ?? true,
    countdown: sections.find((s) => s.id === 'countdown')?.enabled ?? existing?.sectionVisibility?.countdown ?? true,
  };

  const config: TenantThemeConfig = {
    themeId: spec.id,
    themeVersionLocked: existing?.themeVersionLocked ?? spec.version ?? 1,
    primaryColor: existing?.primaryColor || spec.primaryColor,
    accentColor: existing?.accentColor || spec.accentColor,
    secondaryAccentColor: existing?.secondaryAccentColor || spec.secondaryAccentColor || spec.accentColor,
    canvasBg: existing?.canvasBg || spec.canvasBg,
    textColor: existing?.textColor || spec.textColor || '#1C1412',
    borderColor: existing?.borderColor || spec.borderColor || '#E5D3B3',
    fontPairing: existing?.fontPairing || spec.defaultFontPairing,
    fontScale: existing?.fontScale || 'balanced',
    coverLayout: existing?.coverLayout || spec.defaultCoverLayout,
    buttonStyle: existing?.buttonStyle || 'rounded',
    cardStyle: existing?.cardStyle || 'elevated',
    sectionSpacing: existing?.sectionSpacing || 'balanced',
    animationsEnabled: existing?.animationsEnabled ?? true,
    animationId: existing?.animationId || spec.defaultAnimationId || 'soft-reveal',
    reduceMotionOverride: existing?.reduceMotionOverride ?? false,
    heroImageTransform: {
      aspectRatio: existing?.heroImageTransform?.aspectRatio || '16:9',
      focalPoint: existing?.heroImageTransform?.focalPoint || 'center',
      zoomPct: existing?.heroImageTransform?.zoomPct ?? 100,
      overlayOpacityPct: existing?.heroImageTransform?.overlayOpacityPct ?? 36,
    },
    coupleImageTransform: {
      aspectRatio: existing?.coupleImageTransform?.aspectRatio || '3:4',
      focalPoint: existing?.coupleImageTransform?.focalPoint || 'center',
      zoomPct: existing?.coupleImageTransform?.zoomPct ?? 100,
      overlayOpacityPct: existing?.coupleImageTransform?.overlayOpacityPct ?? 12,
    },
    backgroundConfig: {
      styleType: existing?.backgroundConfig?.styleType || 'pattern',
      presetId: existing?.backgroundConfig?.presetId || spec.defaultBackgroundPreset || 'clean-ivory',
      customImageUrl: sanitizeStudioUrl(existing?.backgroundConfig?.customImageUrl),
      customImageBrightnessPct: existing?.backgroundConfig?.customImageBrightnessPct ?? 18,
      overlayColor: existing?.backgroundConfig?.overlayColor || spec.canvasBg,
    },
    musicConfig: {
      enabled: existing?.musicConfig?.enabled ?? false,
      trackId: existing?.musicConfig?.trackId || 'shehnai-morning',
      defaultPlaying: false, // Never auto-play without visitor click
      volumePct: existing?.musicConfig?.volumePct ?? 35,
    },
    sections,
    rsvpSectionTitle: sanitizeStudioCopy(existing?.rsvpSectionTitle, 90) || 'Confirm Your Presence',
    rsvpButtonLabel: sanitizeStudioCopy(existing?.rsvpButtonLabel, 50) || 'Open Personal RSVP Link',
    venueDirectionsNote:
      sanitizeStudioCopy(existing?.venueDirectionsNote, 240) ||
      'Valet hospitality and family welcome desk available at the main entrance.',
    venueMapQuery:
      sanitizeStudioCopy(existing?.venueMapQuery, 160) || `${wedding.venue}, ${wedding.city}`,
    hideShagunShriBranding: existing?.hideShagunShriBranding ?? false,
    customDomainDisplay: sanitizeStudioCopy(existing?.customDomainDisplay, 120),
    passwordDemo: {
      enabled: existing?.passwordDemo?.enabled ?? false,
      passcode: sanitizeStudioCopy(existing?.passwordDemo?.passcode, 24),
      hint: sanitizeStudioCopy(existing?.passwordDemo?.hint, 120),
    },
    childPrivacySafeDefaults:
      existing?.childPrivacySafeDefaults ?? isChildOrientedCategory(wedding.celebrationCategory),
    sectionVisibility,
  };

  return { theme: spec, config };
}

export function getHeadingFontClass(pairing?: WebsiteFontPairingId | string): string {
  switch (pairing) {
    case 'playfair-dm':
      return 'font-heading-playfair';
    case 'fraunces-manrope':
      return 'font-heading-fraunces';
    case 'bodoni-jakarta':
      return 'font-heading-bodoni';
    case 'lora-poppins':
      return 'font-heading-lora';
    case 'editorial-clean':
      return 'font-body-jakarta';
    case 'botanical-modern':
      return 'font-heading-fraunces';
    case 'classic-serif':
      return 'font-heading-playfair';
    case 'cormorant-jakarta':
    default:
      return 'font-heading-cormorant';
  }
}

export function getBodyFontClass(pairing?: WebsiteFontPairingId | string): string {
  switch (pairing) {
    case 'playfair-dm':
      return 'font-body-dm';
    case 'fraunces-manrope':
      return 'font-body-manrope';
    case 'lora-poppins':
      return 'font-body-poppins';
    default:
      return 'font-body-jakarta';
  }
}

export function mapWebsiteFontToCardFontStyle(
  fontPairing?: WebsiteFontPairingId | string
): SavedWeddingCard['fontStyle'] {
  switch (fontPairing) {
    case 'editorial-clean':
    case 'botanical-modern':
      return 'modern-editorial';
    case 'classic-serif':
    case 'playfair-dm':
    case 'bodoni-jakarta':
      return 'classic-imperial';
    case 'lora-poppins':
      return 'devanagari-classic';
    case 'cormorant-jakarta':
    case 'fraunces-manrope':
    default:
      return 'cormorant-serif';
  }
}

/**
 * Synchronises active Website Customisation Studio theme colours, fonts, and
 * honoree/venue metadata onto a Digital Invitation Card without touching
 * guest lists, RSVP tokens, or Secure QR Lock state.
 */
export function syncWebsiteThemeToWeddingCard(params: {
  card: SavedWeddingCard;
  wedding: DemoWeddingData;
  themeSpec: WeddingThemeSpec;
  themeConfig: TenantThemeConfig;
  canRemoveBranding: boolean;
}): SavedWeddingCard {
  const { card, wedding, themeSpec, themeConfig, canRemoveBranding } = params;
  const primary = themeConfig.primaryColor || themeSpec.primaryColor;
  const accent = themeConfig.accentColor || themeSpec.accentColor;
  const canvas = themeConfig.canvasBg || themeSpec.canvasBg;
  const secondarySurface = themeSpec.surfaceBg || canvas;
  const textCol = themeConfig.textColor || themeSpec.textColor || '#1C1412';
  const contrastCanvasPrimary = getRelativeContrastRatio(canvas, primary);
  const resolvedPrimaryText = contrastCanvasPrimary >= 3.2 ? primary : textCol;
  const urlBgDarkContrast = getRelativeContrastRatio(resolvedPrimaryText, '#FFFFFF');
  const resolvedUrlText = urlBgDarkContrast >= 3.5 ? '#FFFFFF' : '#18181B';
  const syncedAtIso = new Date().toISOString();

  return {
    ...card,
    coupleNamesDisplay: wedding.coupleNames,
    weddingDate: wedding.weddingDate,
    weddingVenue: wedding.privacy?.hideVenue
      ? ''
      : `${wedding.venue}, ${wedding.city}`,
    city: wedding.city,
    couplePhotoUrl: wedding.coupleImage
      ? sanitizeStudioUrl(wedding.coupleImage, SHAGUNLY_IMAGES.demoCouple)
      : card.couplePhotoUrl,
    backgroundColor: canvas,
    secondaryBgColor: secondarySurface,
    primaryTextColor: resolvedPrimaryText,
    secondaryTextColor: textCol,
    accentGoldColor: accent,
    websiteUrlTextColor: resolvedUrlText,
    fontStyle: mapWebsiteFontToCardFontStyle(themeConfig.fontPairing),
    hideShagunShriBranding: canRemoveBranding
      ? Boolean(themeConfig.hideShagunShriBranding ?? card.hideShagunShriBranding)
      : false,
    linkedThemeSyncMeta: {
      themeId: themeSpec.id,
      themeName: themeSpec.name,
      syncedAtIso,
    },
    updatedAtIso: syncedAtIso,
  };
}

/**
 * Produces a compact, XSS-free JSON string (<= 1900 chars) representing key Website
 * Studio settings for Firestore `weddings` and `publicWeddingPages` documents.
 */
export function serializeCompactWebsiteConfigSummary(
  wedding: DemoWeddingData
): string {
  const { theme, config } = buildResolvedWebsiteStudioConfig(wedding);
  const compact = {
    t: theme.id,
    v: config.themeVersionLocked || 1,
    p: config.primaryColor,
    a: config.accentColor,
    bg: config.canvasBg,
    fp: config.fontPairing,
    cl: config.coverLayout,
    bs: config.buttonStyle || 'rounded',
    cs: config.cardStyle || 'elevated',
    sp: config.sectionSpacing || 'balanced',
    an: config.animationsEnabled ? config.animationId || 'soft-reveal' : 'none',
    bp: config.backgroundConfig?.presetId || 'clean-ivory',
    mu: config.musicConfig?.enabled ? config.musicConfig.trackId : '',
    rb: Boolean(config.hideShagunShriBranding),
    sec: (config.sections || [])
      .filter((s) => s.enabled)
      .map((s) => s.id)
      .slice(0, 14),
  };
  const json = JSON.stringify(compact);
  if (json.length <= 1900) return json;
  return JSON.stringify({
    t: compact.t,
    v: compact.v,
    p: compact.p,
    a: compact.a,
    bg: compact.bg,
    fp: compact.fp,
    cl: compact.cl,
    an: compact.an,
  });
}

export function getRelativeContrastRatio(hexA: string, hexB: string): number {
  const parse = (hex: string): [number, number, number] => {
    const clean = hex.replace('#', '').trim();
    const norm =
      clean.length === 3
        ? clean
            .split('')
            .map((c) => c + c)
            .join('')
        : clean.padEnd(6, '0').slice(0, 6);
    const r = parseInt(norm.slice(0, 2), 16) / 255;
    const g = parseInt(norm.slice(2, 4), 16) / 255;
    const b = parseInt(norm.slice(4, 6), 16) / 255;
    const lin = (c: number) =>
      c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    return [lin(r), lin(g), lin(b)];
  };
  const lum = (rgb: [number, number, number]) =>
    0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  const l1 = lum(parse(hexA));
  const l2 = lum(parse(hexB));
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}
