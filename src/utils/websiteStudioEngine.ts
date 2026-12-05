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
  WebsiteLayoutStyleId,
  WebsiteSectionId,
  WebsiteSectionSetting,
  WebsiteTileIconId,
  WeddingThemeSpec,
  WishlistAppearanceConfig,
  WishlistHeadingPreset,
  WishlistVisualStyleId,
} from '../data/shagunlyData';
import type { CelebrationCategoryType } from '../data/membershipArchitecture';
import {
  normalizeCelebrationCategorySlug,
  type CanonicalCelebrationSlug,
} from '../data/celebrationProfiles';
import type { SavedWeddingCard } from '../data/weddingCardData';
import {
  ALL_WEBSITE_THEMES,
  resolveWebsiteThemeSpec,
  type WebsiteFontPairingId,
} from '../data/websiteThemes';
import {
  HERO_DECORATIVE_DIVIDERS,
  HERO_DESIGNS_CATALOG,
  HERO_PHOTO_FRAMES,
  type HeroDesignId,
  type HeroDividerId,
  type HeroPhotoFrameId,
} from '../data/heroDesigns';
import { SHAGUNLY_IMAGES } from '../data/shagunlyData';
import { resolveWebsiteDesignPresetSpec } from '../data/websiteDesignPresets';
import { normalizeWebsiteIdentityConfig } from './celebrationBrandingEngine';
import { normalizeCreativeStudioConfig } from './creativeStudioEngine';

export interface SectionRegistryMeta {
  id: WebsiteSectionId;
  label: string;
  description: string;
  defaultHeading: string;
  defaultSubtitle: string;
  defaultIconId: WebsiteTileIconId;
  locked?: boolean;
}

export interface WebsiteLayoutOptionMeta {
  id: WebsiteLayoutStyleId;
  label: string;
  badge: string;
  description: string;
}

export const WEBSITE_LAYOUT_OPTIONS: ReadonlyArray<WebsiteLayoutOptionMeta> = [
  {
    id: 'premium-tab-grid',
    label: 'Premium Tab Grid',
    badge: 'Recommended Default',
    description:
      'Clean landing hero, countdown & direct Gift Wishlist with large tap-friendly interactive section tiles.',
  },
  {
    id: 'elegant-tile-list',
    label: 'Elegant Tile List',
    badge: 'Editorial',
    description:
      'Main landing hero, countdown & direct Gift Wishlist paired with wide horizontal interactive section tiles.',
  },
  {
    id: 'classic-scroll',
    label: 'Classic Scroll',
    badge: 'Traditional',
    description:
      'Displays all enabled celebration sections continuously down one vertical page.',
  },
];

export const MODULAR_INTERACTIVE_SECTION_IDS: ReadonlyArray<WebsiteSectionId> = [
  'schedule',
  'venue',
  'story',
  'gallery',
  'rsvp',
  'digital_invitation',
  'direct_shagun',
  'guestbook',
  'memories',
  'thank_you',
];

export const PREMIUM_BLOCK_A_TILE_IDS: ReadonlyArray<WebsiteSectionId> = [
  'schedule',
  'venue',
];

export const PREMIUM_BLOCK_C_TILE_IDS: ReadonlyArray<WebsiteSectionId> = [
  'story',
  'gallery',
  'rsvp',
  'digital_invitation',
  'direct_shagun',
  'guestbook',
  'memories',
  'thank_you',
];

export function getPremiumTabGridTileGroups(
  eligibleSections: WebsiteSectionSetting[]
): {
  blockATiles: WebsiteSectionSetting[];
  blockCTiles: WebsiteSectionSetting[];
} {
  const byId = new Map<WebsiteSectionId, WebsiteSectionSetting>();
  for (const s of eligibleSections) {
    byId.set(s.id, s);
  }
  const blockATiles = PREMIUM_BLOCK_A_TILE_IDS.map((id) => byId.get(id)).filter(
    (item): item is WebsiteSectionSetting => Boolean(item)
  );
  const blockCTiles = PREMIUM_BLOCK_C_TILE_IDS.map((id) => byId.get(id)).filter(
    (item): item is WebsiteSectionSetting => Boolean(item)
  );
  return { blockATiles, blockCTiles };
}

export const SAFE_WEBSITE_TILE_ICONS: ReadonlyArray<{
  id: WebsiteTileIconId;
  label: string;
}> = [
  { id: 'calendar', label: 'Schedule / Calendar' },
  { id: 'map-pin', label: 'Venue / Map Pin' },
  { id: 'book-open', label: 'Story / Keepsake Book' },
  { id: 'images', label: 'Photo Gallery' },
  { id: 'mail-check', label: 'RSVP Confirmation' },
  { id: 'message-heart', label: 'Guestbook & Wishes' },
  { id: 'camera', label: 'Memories Book' },
  { id: 'sparkles', label: 'Digital Invitation' },
  { id: 'qr-code', label: 'Direct Shagun QR' },
  { id: 'heart-handshake', label: 'Thank-You Note' },
  { id: 'gift', label: 'Gift & Blessings' },
  { id: 'star', label: 'Celebration Highlight' },
];

const SAFE_TILE_ICON_SET = new Set<string>(SAFE_WEBSITE_TILE_ICONS.map((i) => i.id));

export function sanitizeTileIconId(
  iconId: string | undefined | null,
  fallback: WebsiteTileIconId = 'sparkles'
): WebsiteTileIconId {
  if (iconId && SAFE_TILE_ICON_SET.has(iconId)) {
    return iconId as WebsiteTileIconId;
  }
  return fallback;
}

export function resolveEffectiveWebsiteLayout(
  config?: Partial<TenantThemeConfig> | null
): WebsiteLayoutStyleId {
  const raw = config?.websiteLayout;
  if (raw === 'premium-tab-grid' || raw === 'elegant-tile-list' || raw === 'classic-scroll') {
    return raw;
  }
  // Preserve Classic Scroll as safe backward-compatible fallback for pre-redesign websites
  return 'classic-scroll';
}

export const WEBSITE_SECTION_CATALOG: SectionRegistryMeta[] = [
  {
    id: 'welcome',
    label: 'Cover & Welcome Banner',
    description: 'Primary hero frame, celebration title, hashtag & date.',
    defaultHeading: 'Warm Welcome',
    defaultSubtitle: 'Together with our loved ones',
    defaultIconId: 'sparkles',
  },
  {
    id: 'honoree',
    label: 'Honoree Spotlight',
    description: 'Dedicated portrait card celebrating single or dual honorees.',
    defaultHeading: 'Celebration Honoree',
    defaultSubtitle: 'Moments, warmth, and cherished blessings',
    defaultIconId: 'star',
  },
  {
    id: 'countdown',
    label: 'Celebration Countdown',
    description: 'Live countdown to your celebration date and muhurat.',
    defaultHeading: 'Counting the Moments',
    defaultSubtitle: 'We look forward to celebrating with you',
    defaultIconId: 'calendar',
  },
  {
    id: 'schedule',
    label: 'Ceremony Schedule & Itinerary',
    description: 'Synchronised directly from your Phase 3 Event & Schedule manager.',
    defaultHeading: 'Itinerary & Schedule',
    defaultSubtitle: 'Join us across our auspicious gatherings',
    defaultIconId: 'calendar',
  },
  {
    id: 'venue',
    label: 'Venue & Directions',
    description: 'Venue details, arrival notes, and one-tap maps direction.',
    defaultHeading: 'Venue & Directions',
    defaultSubtitle: 'Directions & hospitality notes for guests',
    defaultIconId: 'map-pin',
  },
  {
    id: 'story',
    label: 'Our Story & Milestones',
    description: 'Personal narrative & relationship/family milestone chapters.',
    defaultHeading: 'Our Story',
    defaultSubtitle: 'A journey of gratitude and togetherness',
    defaultIconId: 'book-open',
  },
  {
    id: 'gallery',
    label: 'Photo Gallery',
    description: 'Curated celebration photographs with full-screen lightbox.',
    defaultHeading: 'Photo Gallery',
    defaultSubtitle: 'Candid highlights from our journey',
    defaultIconId: 'images',
  },
  {
    id: 'rsvp',
    label: 'RSVP Invitation Info',
    description: 'Guides invited guests to use their personalised `/rsvp/:token` invite.',
    defaultHeading: 'RSVP',
    defaultSubtitle: 'Confirm attendance via your family RSVP invite',
    defaultIconId: 'mail-check',
  },
  {
    id: 'guestbook',
    label: 'Guestbook & Blessings',
    description: 'Moderation-safe wall of warm blessings from loved ones.',
    defaultHeading: 'Guestbook & Blessings',
    defaultSubtitle: 'Leave a cherished note for our family',
    defaultIconId: 'message-heart',
  },
  {
    id: 'memories',
    label: 'Memories Book',
    description: 'Keepsake album of family notes, photographs & milestone reflections.',
    defaultHeading: 'Memories Book',
    defaultSubtitle: 'A digital keepsake treasured for years to come',
    defaultIconId: 'camera',
  },
  {
    id: 'digital_invitation',
    label: 'Digital Invitation',
    description: 'Showcases your published Digital Invitation Card with secure view & link.',
    defaultHeading: 'Digital Invitation',
    defaultSubtitle: 'View the official celebration e-invitation card',
    defaultIconId: 'sparkles',
  },
  {
    id: 'direct_shagun',
    label: 'Direct Shagun',
    description: 'Protected by Secure QR Lock · 0% platform commission.',
    defaultHeading: 'Direct Shagun',
    defaultSubtitle: '100% direct to family with 0% commission',
    defaultIconId: 'qr-code',
  },
  {
    id: 'wishlist',
    label: 'Dedicated Gift Wishlist',
    description: 'Contribute towards curated future dreams and milestones.',
    defaultHeading: 'Dedicated Gift Wishlist',
    defaultSubtitle: 'Every blessing builds our cherished next chapter',
    defaultIconId: 'gift',
  },
  {
    id: 'thank_you',
    label: 'Thank-You Message',
    description: 'Closing heartfelt appreciation note from the host family.',
    defaultHeading: 'Thank-You Message',
    defaultSubtitle: 'Your presence and blessings mean everything',
    defaultIconId: 'heart-handshake',
  },
  {
    id: 'footer',
    label: 'Signature Footer',
    description: 'Displays ShagunShri signature or White-Label celebration footer.',
    defaultHeading: 'Celebration Signature',
    defaultSubtitle: 'Shagun se sapno tak...',
    defaultIconId: 'star',
  },
];

export const DEFAULT_SECTION_ORDER: WebsiteSectionId[] = WEBSITE_SECTION_CATALOG.map(
  (s) => s.id
);

const STORY_COPY_BY_CATEGORY: Record<
  CanonicalCelebrationSlug,
  {
    enTitle: string;
    enSubtitle: string;
    hiTitle: string;
    hiSubtitle: string;
  }
> = {
  wedding: {
    enTitle: 'Our Story',
    enSubtitle: 'How two hearts and families came together',
    hiTitle: 'हमारी कहानी',
    hiSubtitle: 'दो दिलों और परिवारों के मिलन की यात्रा',
  },
  engagement: {
    enTitle: 'Our Story',
    enSubtitle: 'The promise and moments before our forever',
    hiTitle: 'हमारी कहानी',
    hiSubtitle: 'सगाई और हमारे नए सफर की शुरुआत',
  },
  birthday: {
    enTitle: 'Celebration Journey',
    enSubtitle: 'Cherished memories, laughter & milestones',
    hiTitle: 'जन्मदिन की यात्रा',
    hiSubtitle: 'यादगार पल और जीवन की सुंदर उपलब्धियां',
  },
  anniversary: {
    enTitle: 'Our Journey Together',
    enSubtitle: 'Years of love, companionship & family memories',
    hiTitle: 'साथ के सुनहरे वर्ष',
    hiSubtitle: 'प्रेम, विश्वास और परिवार की अनमोल यादें',
  },
  housewarming: {
    enTitle: 'Our New Home Story',
    enSubtitle: 'From blueprint dreams to an auspicious Griha Pravesh',
    hiTitle: 'नए घर की कहानी',
    hiSubtitle: 'सपनों के आशियाने और गृह प्रवेश की यात्रा',
  },
  naming_ceremony: {
    enTitle: 'Little One’s Arrival Story',
    enSubtitle: 'First blessings & precious family moments',
    hiTitle: 'नन्हे मेहमान की कहानी',
    hiSubtitle: 'नामकरण और परिवार के पहले आशीर्वाद',
  },
  baby_shower: {
    enTitle: 'Journey to Parenthood',
    enSubtitle: 'Warm anticipation and family blessings for baby',
    hiTitle: 'मातृत्व एवं परिवार यात्रा',
    hiSubtitle: 'गोद भराई और नन्हे जीवन के लिए स्नेहिल आशीर्वाद',
  },
  farewell: {
    enTitle: 'Memories & Tribute',
    enSubtitle: 'Celebrating shared years, mentorship & friendships',
    hiTitle: 'यादें एवं सम्मान',
    hiSubtitle: 'साथ बिताए वर्षों और मित्रता की झलक',
  },
  graduation: {
    enTitle: 'Academic Journey',
    enSubtitle: 'Dedication, late nights & proud milestone moments',
    hiTitle: 'शैक्षणिक यात्रा',
    hiSubtitle: 'परिश्रम, उपलब्धियां और गौरव के पल',
  },
  retirement: {
    enTitle: 'Career & Legacy Story',
    enSubtitle: 'Honouring decades of service and the chapter ahead',
    hiTitle: 'सेवा एवं सम्मान यात्रा',
    hiSubtitle: 'गौरवशाली कार्यकाल और नए जीवन की शुरुआत',
  },
  business_inauguration: {
    enTitle: 'Our Venture & Vision',
    enSubtitle: 'The purpose, team and dream behind our grand opening',
    hiTitle: 'हमारी व्यावसायिक यात्रा',
    hiSubtitle: 'नए प्रतिष्ठान का उद्देश्य और शुभ शुभारंभ',
  },
  religious_celebration: {
    enTitle: 'Sacred Significance',
    enSubtitle: 'Devotion, family tradition and auspicious prayers',
    hiTitle: 'पावन महत्व एवं परंपरा',
    hiSubtitle: 'भक्ति, पारिवारिक परंपरा और मंगल कामना',
  },
  custom_celebration: {
    enTitle: 'Celebration Story',
    enSubtitle: 'Moments & meaning behind our gathering',
    hiTitle: 'समारोह की कहानी',
    hiSubtitle: 'हमारे विशेष उत्सव के पीछे की सुंदर यात्रा',
  },
};

export function getCategoryAdaptedSectionCopy(
  sectionId: WebsiteSectionId,
  category?: CelebrationCategoryType | string,
  lang: 'en' | 'hi' = 'en'
): { title: string; subtitle: string; defaultIconId: WebsiteTileIconId } {
  const catSlug = normalizeCelebrationCategorySlug(category);
  const isHi = lang === 'hi';
  const catalogMeta = WEBSITE_SECTION_CATALOG.find((c) => c.id === sectionId);
  const fallbackIcon = catalogMeta?.defaultIconId || 'sparkles';

  switch (sectionId) {
    case 'schedule':
      return {
        title: isHi ? 'समारोह कार्यक्रम' : 'Itinerary',
        subtitle: isHi
          ? 'शुभ मुहूर्त, समय और समारोह विवरण देखें'
          : 'Ceremony timings & gatherings',
        defaultIconId: 'calendar',
      };
    case 'venue':
      return {
        title: isHi ? 'स्थान एवं दिशाएं' : 'Location',
        subtitle: isHi
          ? 'समारोह स्थल, पता और मैप निर्देश'
          : 'Venue details & directions',
        defaultIconId: 'map-pin',
      };
    case 'story': {
      const s = STORY_COPY_BY_CATEGORY[catSlug] || STORY_COPY_BY_CATEGORY.custom_celebration;
      return {
        title: isHi ? s.hiTitle : 'Our Moments',
        subtitle: isHi ? s.hiSubtitle : s.enSubtitle,
        defaultIconId: 'book-open',
      };
    }
    case 'gallery':
      return {
        title: isHi ? 'फोटो गैलरी' : 'Photo Gallery',
        subtitle: isHi
          ? 'समारोह की चुनिंदा यादगार तस्वीरें'
          : 'Curated portraits & highlights',
        defaultIconId: 'images',
      };
    case 'rsvp':
      return {
        title: isHi ? 'आरएसवीपी (उपस्थिति)' : 'RSVP',
        subtitle: isHi
          ? 'अपनी उपस्थिति और आमंत्रित कार्यक्रम देखें'
          : 'Confirm via your personal invite',
        defaultIconId: 'mail-check',
      };
    case 'guestbook':
      return {
        title: isHi ? 'शुभकामना पुस्तिका' : 'Guestbook',
        subtitle: isHi
          ? 'स्नेहिल आशीर्वाद और शुभकामना संदेश पढ़े व लिखें'
          : 'Read & share warm blessings',
        defaultIconId: 'message-heart',
      };
    case 'memories':
      return {
        title: isHi ? 'मेमोरीज़ बुक' : 'Memories Book',
        subtitle: isHi
          ? 'तस्वीरें, स्मृतियां और पारिवारिक संदेश'
          : 'Keepsake album & guest photos',
        defaultIconId: 'camera',
      };
    case 'digital_invitation':
      return {
        title: isHi ? 'डिजिटल निमंत्रण' : 'Digital Invitation',
        subtitle: isHi
          ? 'आधिकारिक डिजिटल निमंत्रण कार्ड देखें'
          : 'View the official e-invitation card',
        defaultIconId: 'sparkles',
      };
    case 'direct_shagun':
      return {
        title: isHi ? 'डायरेक्ट शगुन' : 'Send Shagun',
        subtitle: isHi
          ? '0% कमीशन · सीधा परिवार को सुरक्षित शगुन'
          : '0% commission · Direct UPI gifting',
        defaultIconId: 'qr-code',
      };
    case 'thank_you':
      return {
        title: isHi ? 'आभार संदेश' : 'Thank You',
        subtitle: isHi
          ? 'मेजबान परिवार की ओर से हार्दिक धन्यवाद'
          : 'Heartfelt note from the hosts',
        defaultIconId: 'heart-handshake',
      };
    default:
      return {
        title: catalogMeta?.defaultHeading || sectionId,
        subtitle: catalogMeta?.defaultSubtitle || '',
        defaultIconId: fallbackIcon,
      };
  }
}

export const CANONICAL_SECTION_ALIAS_MAP: Record<string, WebsiteSectionId> = {
  schedule: 'schedule',
  itinerary: 'schedule',
  events: 'schedule',
  venue: 'venue',
  location: 'venue',
  story: 'story',
  our_story: 'story',
  our_moments: 'story',
  moments: 'story',
  milestones: 'story',
  gallery: 'gallery',
  photo_gallery: 'gallery',
  photos: 'gallery',
  rsvp: 'rsvp',
  digital_invitation: 'digital_invitation',
  invitation: 'digital_invitation',
  card: 'digital_invitation',
  direct_shagun: 'direct_shagun',
  gifting: 'direct_shagun',
  shagun: 'direct_shagun',
  guestbook: 'guestbook',
  blessings: 'guestbook',
  memories: 'memories',
  memories_book: 'memories',
  thank_you: 'thank_you',
  thankyou: 'thank_you',
};

export function resolveCanonicalSectionId(
  rawSectionId: string | null | undefined
): WebsiteSectionId | null {
  if (!rawSectionId || typeof rawSectionId !== 'string') return null;
  const cleaned = rawSectionId
    .replace(/<\/?[^>]+(>|$)/g, '')
    .trim()
    .toLowerCase()
    .replace(/-/g, '_');
  if (!cleaned || cleaned.length > 40) return null;
  return CANONICAL_SECTION_ALIAS_MAP[cleaned] || null;
}

export type SectionTileContentState =
  | 'loaded'
  | 'empty'
  | 'restricted'
  | 'error'
  | 'loading';

export interface SectionReadinessEvaluation {
  sectionId: WebsiteSectionId;
  state: SectionTileContentState;
  setupRequired: boolean;
  itemCount: number;
  summaryLabel: string;
}

export function evaluateSectionTileState(
  sectionId: WebsiteSectionId,
  wedding: DemoWeddingData,
  options?: {
    hasPublishedCard?: boolean;
    secureQrStatus?: 'loading' | 'ready' | 'error';
    isGiftingFrozen?: boolean;
    isPostCelebrationGiftingClosed?: boolean;
    canUseMemoriesBook?: boolean;
  }
): SectionReadinessEvaluation {
  switch (sectionId) {
    case 'schedule': {
      const count = (wedding.events || []).length;
      return {
        sectionId,
        state: count > 0 ? 'loaded' : 'empty',
        setupRequired: count === 0,
        itemCount: count,
        summaryLabel:
          count > 0 ? `${count} ceremony item${count === 1 ? '' : 's'}` : 'Setup Required',
      };
    }
    case 'venue': {
      if (wedding.privacy?.hideVenue) {
        return {
          sectionId,
          state: 'restricted',
          setupRequired: false,
          itemCount: 1,
          summaryLabel: 'Private venue mode active',
        };
      }
      const hasLocation = Boolean(wedding.venue?.trim() || wedding.city?.trim());
      return {
        sectionId,
        state: hasLocation ? 'loaded' : 'empty',
        setupRequired: !hasLocation,
        itemCount: hasLocation ? 1 : 0,
        summaryLabel: hasLocation
          ? `${wedding.venue || wedding.city}`
          : 'Setup Required',
      };
    }
    case 'story': {
      const milestoneCount = (wedding.milestones || []).length;
      const hasCopy = Boolean(wedding.storyExcerpt?.trim() || wedding.fullStory?.trim());
      const hasContent = hasCopy || milestoneCount > 0;
      return {
        sectionId,
        state: hasContent ? 'loaded' : 'empty',
        setupRequired: !hasContent,
        itemCount: (hasCopy ? 1 : 0) + milestoneCount,
        summaryLabel: hasContent
          ? milestoneCount > 0
            ? `${milestoneCount} milestone${milestoneCount === 1 ? '' : 's'}`
            : 'Story ready'
          : 'Setup Required',
      };
    }
    case 'gallery': {
      const count = (wedding.gallery || []).length;
      return {
        sectionId,
        state: count > 0 ? 'loaded' : 'empty',
        setupRequired: count === 0,
        itemCount: count,
        summaryLabel:
          count > 0 ? `${count} photograph${count === 1 ? '' : 's'}` : 'Setup Required',
      };
    }
    case 'rsvp': {
      const guestCount = (wedding.managedGuests || []).length;
      return {
        sectionId,
        state: 'loaded',
        setupRequired: false,
        itemCount: guestCount,
        summaryLabel:
          guestCount > 0 ? `${guestCount} invited families` : 'Private /rsvp/:token enabled',
      };
    }
    case 'digital_invitation': {
      const hasCard = Boolean(options?.hasPublishedCard);
      return {
        sectionId,
        state: hasCard ? 'loaded' : 'empty',
        setupRequired: !hasCard,
        itemCount: hasCard ? 1 : 0,
        summaryLabel: hasCard ? 'Published e-card linked' : 'Setup Required',
      };
    }
    case 'direct_shagun': {
      if (options?.secureQrStatus === 'loading') {
        return {
          sectionId,
          state: 'loading',
          setupRequired: false,
          itemCount: 0,
          summaryLabel: 'Verifying Secure QR Lock',
        };
      }
      if (options?.secureQrStatus === 'error') {
        return {
          sectionId,
          state: 'error',
          setupRequired: false,
          itemCount: 0,
          summaryLabel: 'Security verification retry needed',
        };
      }
      if (
        options?.isGiftingFrozen ||
        options?.isPostCelebrationGiftingClosed ||
        !wedding.recipientUpiId
      ) {
        return {
          sectionId,
          state: 'restricted',
          setupRequired: !wedding.recipientUpiId,
          itemCount: 0,
          summaryLabel: !wedding.recipientUpiId ? 'Setup Required' : 'Gifting paused',
        };
      }
      return {
        sectionId,
        state: 'loaded',
        setupRequired: false,
        itemCount: 1,
        summaryLabel: 'Secure QR Lock verified',
      };
    }
    case 'guestbook': {
      if (wedding.privacy?.disableGuestbook) {
        return {
          sectionId,
          state: 'restricted',
          setupRequired: false,
          itemCount: 0,
          summaryLabel: 'Disabled in Privacy Settings',
        };
      }
      const wishes = (wedding.guestbook || []).filter((g) => g.status === 'approved').length;
      return {
        sectionId,
        state: 'loaded',
        setupRequired: false,
        itemCount: wishes,
        summaryLabel: wishes > 0 ? `${wishes} approved wishes` : 'Accepting wishes',
      };
    }
    case 'memories': {
      const canUse = options?.canUseMemoriesBook ?? true;
      if (!canUse) {
        return {
          sectionId,
          state: 'restricted',
          setupRequired: false,
          itemCount: 0,
          summaryLabel: 'Upgrade to unlock Memories Book',
        };
      }
      const memCount = (wedding.memories || []).filter(
        (m) => (m.status || 'approved') === 'approved'
      ).length;
      return {
        sectionId,
        state: memCount > 0 ? 'loaded' : 'empty',
        setupRequired: memCount === 0,
        itemCount: memCount,
        summaryLabel: memCount > 0 ? `${memCount} memories` : 'Setup Required',
      };
    }
    case 'thank_you': {
      const hasNote = Boolean(wedding.thankYouNote?.trim());
      return {
        sectionId,
        state: hasNote ? 'loaded' : 'empty',
        setupRequired: !hasNote,
        itemCount: hasNote ? 1 : 0,
        summaryLabel: hasNote ? 'Gratitude note ready' : 'Setup Required',
      };
    }
    default:
      return {
        sectionId,
        state: 'loaded',
        setupRequired: false,
        itemCount: 0,
        summaryLabel: 'Active',
      };
  }
}

export function getModularNavigationSections(params: {
  sections: WebsiteSectionSetting[];
  disableGuestbook?: boolean;
  canUseMemoriesBook?: boolean;
  isStudioPreview?: boolean;
  closeGifting?: boolean;
  hasGalleryPhotos?: boolean;
  hasThankYouNote?: boolean;
  hasEvents?: boolean;
  hasStoryContent?: boolean;
}): WebsiteSectionSetting[] {
  const interactiveSet = new Set<WebsiteSectionId>(MODULAR_INTERACTIVE_SECTION_IDS);
  return (params.sections || []).filter((s) => {
    if (!interactiveSet.has(s.id)) return false;
    if (!s.enabled) return false;
    if (s.id === 'guestbook' && params.disableGuestbook) return false;
    if (s.id === 'memories' && !params.canUseMemoriesBook && !params.isStudioPreview) return false;
    if (s.id === 'direct_shagun' && params.closeGifting) return false;
    if (s.id === 'gallery' && params.hasGalleryPhotos === false && !params.isStudioPreview) {
      return false;
    }
    if (s.id === 'thank_you' && params.hasThankYouNote === false && !params.isStudioPreview) {
      return false;
    }
    if (s.id === 'schedule' && params.hasEvents === false && !params.isStudioPreview) {
      return false;
    }
    if (s.id === 'story' && params.hasStoryContent === false && !params.isStudioPreview) {
      return false;
    }
    return true;
  });
}

export function resolveDirectSectionOpen(
  rawSectionParam: string | null | undefined,
  eligibleInteractiveSections: WebsiteSectionSetting[]
): WebsiteSectionId | null {
  const canonicalId = resolveCanonicalSectionId(rawSectionParam);
  if (!canonicalId) return null;
  const matched = eligibleInteractiveSections.find((s) => s.id === canonicalId);
  return matched ? matched.id : null;
}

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
    else if (meta.id === 'digital_invitation') enabled = vis?.digital_invitation ?? true;
    else if (meta.id === 'thank_you') enabled = vis?.thankYou ?? true;

    return {
      id: meta.id,
      enabled,
      orderIndex: index,
      customHeading: meta.defaultHeading,
      customSubtitle: meta.defaultSubtitle,
      safeIconId: meta.defaultIconId,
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
        safeIconId: sanitizeTileIconId(item.safeIconId, def.safeIconId || 'sparkles'),
        customHeading: sanitizeStudioCopy(item.customHeading, 90) || def.customHeading,
        customSubtitle: sanitizeStudioCopy(item.customSubtitle, 160) || def.customSubtitle,
      });
    }
  }
  return Array.from(byId.values())
    .sort((a, b) => a.orderIndex - b.orderIndex)
    .map((s, idx) => ({ ...s, orderIndex: idx }));
}

export const WISHLIST_HEADING_PRESETS: ReadonlyArray<{
  id: WishlistHeadingPreset;
  label: string;
}> = [
  { id: 'Our Little Wishes', label: 'Our Little Wishes' },
  { id: 'Our Gift Wishlist', label: 'Our Gift Wishlist' },
  { id: 'Wishes for Our New Beginning', label: 'Wishes for Our New Beginning' },
  { id: 'Gifts of Love', label: 'Gifts of Love' },
  { id: 'Our Dream Wishlist', label: 'Our Dream Wishlist' },
  { id: 'custom', label: 'Custom Heading' },
];

export const WISHLIST_VISUAL_STYLES: ReadonlyArray<{
  id: WishlistVisualStyleId;
  label: string;
  badge: string;
  description: string;
}> = [
  {
    id: 'minimal',
    label: 'Minimal Collection',
    badge: 'Quiet Editorial',
    description: 'Product image, gift name and View Wish button.',
  },
  {
    id: 'elegant',
    label: 'Elegant Collection',
    badge: 'Default',
    description: 'Product image, gift name, optional target amount and View Wish button.',
  },
  {
    id: 'gallery',
    label: 'Gallery Collection',
    badge: 'Portrait Focus',
    description: 'Larger photographs with subtle gift names and discreet opening controls.',
  },
];

export const DEFAULT_WISHLIST_APPEARANCE: WishlistAppearanceConfig = {
  headingPreset: 'Our Gift Wishlist',
  customHeading: '',
  supportingMessage: 'Your presence is our greatest gift.',
  showSupportingMessage: true,
  style: 'elegant',
  showTargetAmountOnCards: true,
  cardImageAspectRatio: '4:3',
  viewWishButtonLabel: 'View Wish',
  initialVisibleCount: 4,
  fulfilledStatusLabel: 'Wish Fulfilled',
};

export function normalizeWishlistAppearanceConfig(
  raw?: Partial<WishlistAppearanceConfig> | null,
  fallbackCustomHeading?: string,
  fallbackSubtitle?: string
): WishlistAppearanceConfig {
  const validHeadingPresets = new Set<string>(WISHLIST_HEADING_PRESETS.map((p) => p.id));
  let headingPreset: WishlistHeadingPreset = DEFAULT_WISHLIST_APPEARANCE.headingPreset;
  let customHeading = sanitizeStudioCopy(raw?.customHeading, 90);

  if (raw?.headingPreset && validHeadingPresets.has(raw.headingPreset)) {
    headingPreset = raw.headingPreset as WishlistHeadingPreset;
  } else if (
    fallbackCustomHeading &&
    fallbackCustomHeading.trim() &&
    fallbackCustomHeading.trim() !== 'Dedicated Gift Wishlist'
  ) {
    const trimmed = sanitizeStudioCopy(fallbackCustomHeading, 90);
    if (validHeadingPresets.has(trimmed) && trimmed !== 'custom') {
      headingPreset = trimmed as WishlistHeadingPreset;
    } else {
      headingPreset = 'custom';
      customHeading = customHeading || trimmed;
    }
  }

  const style: WishlistVisualStyleId =
    raw?.style === 'minimal' || raw?.style === 'elegant' || raw?.style === 'gallery'
      ? raw.style
      : 'elegant';

  const cardImageAspectRatio: '4:3' | '1:1' | '3:4' =
    raw?.cardImageAspectRatio === '4:3' ||
    raw?.cardImageAspectRatio === '1:1' ||
    raw?.cardImageAspectRatio === '3:4'
      ? raw.cardImageAspectRatio
      : '4:3';

  const rawSupport =
    raw?.supportingMessage !== undefined
      ? sanitizeStudioCopy(raw.supportingMessage, 160)
      : fallbackSubtitle &&
        fallbackSubtitle.trim() &&
        fallbackSubtitle.trim() !== 'Every blessing builds our cherished next chapter'
      ? sanitizeStudioCopy(fallbackSubtitle, 160)
      : DEFAULT_WISHLIST_APPEARANCE.supportingMessage;

  const initialCountRaw = Number(raw?.initialVisibleCount);
  const initialVisibleCount =
    Number.isFinite(initialCountRaw) && initialCountRaw >= 2 && initialCountRaw <= 24
      ? Math.round(initialCountRaw)
      : 4;

  const fulfilledStatusLabel: 'Wish Fulfilled' | 'With Gratitude' =
    raw?.fulfilledStatusLabel === 'With Gratitude' ? 'With Gratitude' : 'Wish Fulfilled';

  const viewWishButtonLabel =
    sanitizeStudioCopy(raw?.viewWishButtonLabel, 32) || DEFAULT_WISHLIST_APPEARANCE.viewWishButtonLabel;

  return {
    headingPreset,
    customHeading,
    supportingMessage: rawSupport,
    showSupportingMessage: raw?.showSupportingMessage ?? true,
    style,
    showTargetAmountOnCards: raw?.showTargetAmountOnCards ?? (style !== 'minimal'),
    cardImageAspectRatio,
    viewWishButtonLabel,
    initialVisibleCount,
    fulfilledStatusLabel,
  };
}

export function resolveWishlistSectionHeadingText(
  config: WishlistAppearanceConfig,
  lang: 'en' | 'hi' = 'en'
): string {
  if (config.headingPreset === 'custom') {
    const custom = sanitizeStudioCopy(config.customHeading, 90);
    if (custom) return custom;
  }
  if (lang === 'hi') {
    switch (config.headingPreset) {
      case 'Our Little Wishes':
        return 'हमारी छोटी सी इच्छाएं';
      case 'Wishes for Our New Beginning':
        return 'नई शुरुआत के लिए शुभकामनाएं';
      case 'Gifts of Love':
        return 'स्नेह के उपहार';
      case 'Our Dream Wishlist':
        return 'हमारे सपनों की विशलिस्ट';
      case 'Our Gift Wishlist':
      default:
        return 'हमारी उपहार विशलिस्ट';
    }
  }
  return config.headingPreset === 'custom' ? 'Our Gift Wishlist' : config.headingPreset;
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
  const designPreset = existing?.designPresetId
    ? resolveWebsiteDesignPresetSpec(existing.designPresetId)
    : undefined;

  const rawSections = mergeAndNormalizeSections(wedding, existing?.sections);
  const sections = designPreset?.sectionOrder?.length
    ? (() => {
        const orderRank = new Map<WebsiteSectionId, number>(
          designPreset.sectionOrder.map((id, idx) => [id, idx])
        );
        return [...rawSections]
          .sort(
            (a, b) =>
              (orderRank.get(a.id) ?? a.orderIndex + 100) -
              (orderRank.get(b.id) ?? b.orderIndex + 100)
          )
          .map((s, idx) => ({ ...s, orderIndex: idx }));
      })()
    : rawSections;
  const wishlistSec = sections.find((s) => s.id === 'wishlist');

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
    digital_invitation:
      sections.find((s) => s.id === 'digital_invitation')?.enabled ??
      existing?.sectionVisibility?.digital_invitation ??
      true,
  };

  const resolvedAspectRatio =
    designPreset?.heroPhotoAspectRatio ||
    existing?.heroPhotoAspectRatio ||
    existing?.heroImageTransform?.aspectRatio ||
    '4:3';

  const customBgUrl = sanitizeStudioUrl(existing?.backgroundConfig?.customImageUrl);

  const config: TenantThemeConfig = {
    themeId: spec.id,
    designPresetId: designPreset?.id || existing?.designPresetId,
    compositionType: designPreset?.compositionType || existing?.compositionType,
    navStyle: designPreset?.navStyle || existing?.navStyle,
    countdownStyle: designPreset?.countdownStyle || existing?.countdownStyle,
    footerVariant: designPreset?.footerVariant || existing?.footerVariant,
    heroImageWidthMode: designPreset?.heroImageWidthMode || existing?.heroImageWidthMode,
    websiteLayout: designPreset
      ? designPreset.websiteLayout
      : resolveEffectiveWebsiteLayout(existing),
    themeVersionLocked: existing?.themeVersionLocked ?? spec.version ?? 1,
    primaryColor: existing?.primaryColor || spec.primaryColor,
    accentColor: existing?.accentColor || spec.accentColor,
    secondaryAccentColor:
      existing?.secondaryAccentColor || spec.secondaryAccentColor || spec.accentColor,
    canvasBg: existing?.canvasBg || spec.canvasBg,
    textColor: existing?.textColor || spec.textColor || '#1C1412',
    borderColor: existing?.borderColor || spec.borderColor || '#E5D3B3',
    fontPairing:
      designPreset?.fontPairing || existing?.fontPairing || spec.defaultFontPairing,
    fontScale: designPreset?.fontScale || existing?.fontScale || 'balanced',
    coverLayout:
      designPreset?.coverLayout || existing?.coverLayout || spec.defaultCoverLayout,
    buttonStyle: designPreset
      ? designPreset.buttonStyle === 'pill'
        ? 'soft-pill'
        : designPreset.buttonStyle
      : existing?.buttonStyle || 'rounded',
    cardStyle: designPreset
      ? designPreset.cardStyle === 'heritage-border'
        ? 'bordered'
        : designPreset.cardStyle === 'minimal-flat'
        ? 'soft-tinted'
        : 'elevated'
      : existing?.cardStyle || 'elevated',
    sectionSpacing: designPreset
      ? designPreset.sectionSpacing === 'compact'
        ? 'cozy'
        : designPreset.sectionSpacing
      : existing?.sectionSpacing || 'balanced',
    animationsEnabled: existing?.animationsEnabled ?? true,
    animationId:
      designPreset?.animationId ||
      existing?.animationId ||
      spec.defaultAnimationId ||
      'soft-reveal',
    reduceMotionOverride: existing?.reduceMotionOverride ?? false,
    heroImageTransform: {
      aspectRatio: resolvedAspectRatio,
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
      styleType: customBgUrl
        ? 'custom_image'
        : designPreset?.backgroundConfig?.styleType ||
          existing?.backgroundConfig?.styleType ||
          'pattern',
      presetId:
        designPreset?.backgroundConfig?.presetId ||
        existing?.backgroundConfig?.presetId ||
        spec.defaultBackgroundPreset ||
        'clean-ivory',
      gradientCss:
        designPreset?.backgroundConfig?.gradientCss ??
        existing?.backgroundConfig?.gradientCss,
      patternScalePct:
        designPreset?.backgroundConfig?.patternScalePct ??
        existing?.backgroundConfig?.patternScalePct ??
        100,
      backgroundPosition: existing?.backgroundConfig?.backgroundPosition || 'center',
      opacityPct:
        designPreset?.backgroundConfig?.opacityPct ??
        existing?.backgroundConfig?.opacityPct ??
        100,
      customImageUrl: customBgUrl,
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
    websiteIdentity: normalizeWebsiteIdentityConfig(existing?.websiteIdentity),
    customDomainDisplay: sanitizeStudioCopy(existing?.customDomainDisplay, 120),
    passwordDemo: {
      enabled: existing?.passwordDemo?.enabled ?? false,
      passcode: sanitizeStudioCopy(existing?.passwordDemo?.passcode, 24),
      hint: sanitizeStudioCopy(existing?.passwordDemo?.hint, 120),
    },
    childPrivacySafeDefaults:
      existing?.childPrivacySafeDefaults ?? isChildOrientedCategory(wedding.celebrationCategory),
    celebrationTitle: sanitizeStudioCopy(existing?.celebrationTitle, 110),
    celebrationTime: sanitizeStudioCopy(existing?.celebrationTime, 60),
    heroDesignId:
      designPreset?.heroDesignId ||
      (existing?.heroDesignId && HERO_DESIGNS_CATALOG.some((d) => d.id === existing.heroDesignId)
        ? (existing.heroDesignId as HeroDesignId)
        : undefined),
    heroDesignVersion:
      existing?.heroDesignVersion ??
      HERO_DESIGNS_CATALOG.find(
        (d) => d.id === (designPreset?.heroDesignId || existing?.heroDesignId)
      )?.version,
    heroPhotoFrameId:
      designPreset?.heroPhotoFrameId ||
      (existing?.heroPhotoFrameId &&
      HERO_PHOTO_FRAMES.some((f) => f.id === existing.heroPhotoFrameId)
        ? (existing.heroPhotoFrameId as HeroPhotoFrameId)
        : undefined),
    heroDividerId:
      designPreset?.heroDividerId ||
      (existing?.heroDividerId &&
      HERO_DECORATIVE_DIVIDERS.some((d) => d.id === existing.heroDividerId)
        ? (existing.heroDividerId as HeroDividerId)
        : undefined),
    heroTagline: sanitizeStudioCopy(existing?.heroTagline, 120),
    heroAnimatedDivider: Boolean(existing?.heroAnimatedDivider),
    heroPhotoPlacement:
      designPreset?.heroPhotoPlacement &&
      designPreset.heroPhotoPlacement !== 'auto'
        ? designPreset.heroPhotoPlacement
        : existing?.heroPhotoPlacement === 'top' ||
          existing?.heroPhotoPlacement === 'left' ||
          existing?.heroPhotoPlacement === 'right' ||
          existing?.heroPhotoPlacement === 'center' ||
          existing?.heroPhotoPlacement === 'background' ||
          existing?.heroPhotoPlacement === 'auto'
        ? existing.heroPhotoPlacement
        : 'auto',
    heroDecorIntensity:
      designPreset?.heroDecorIntensity ||
      (existing?.heroDecorIntensity === 'minimal' ||
      existing?.heroDecorIntensity === 'balanced' ||
      existing?.heroDecorIntensity === 'ornate' ||
      existing?.heroDecorIntensity === 'grand'
        ? existing.heroDecorIntensity
        : 'balanced'),
    heroPhotoAspectRatio: resolvedAspectRatio,
    heroCtaEnabled: designPreset
      ? designPreset.heroCtaEnabled ?? true
      : existing?.heroCtaEnabled ?? true,
    heroQuickTilesEnabled: designPreset
      ? Boolean(designPreset.heroQuickTilesEnabled)
      : Boolean(existing?.heroQuickTilesEnabled),
    wishlistAppearance: normalizeWishlistAppearanceConfig(
      existing?.wishlistAppearance,
      wishlistSec?.customHeading,
      wishlistSec?.customSubtitle
    ),
    creativeStudio: normalizeCreativeStudioConfig(existing?.creativeStudio),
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
  weddingOrConfig: DemoWeddingData | TenantThemeConfig
): string {
  const wedding: DemoWeddingData =
    'themeConfig' in weddingOrConfig || 'partnerOne' in weddingOrConfig
      ? (weddingOrConfig as DemoWeddingData)
      : ({
          themeId: (weddingOrConfig as TenantThemeConfig).themeId,
          themeConfig: weddingOrConfig as TenantThemeConfig,
        } as unknown as DemoWeddingData);
  const { theme, config } = buildResolvedWebsiteStudioConfig(wedding);
  const compact = {
    t: theme.id,
    wl: config.websiteLayout || 'classic-scroll',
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
    hm: config.websiteIdentity?.headerMode || 'monogram',
    ms: config.websiteIdentity?.monogramStyle || 'royal-crest',
    hd: config.heroDesignId || '',
    dp: config.designPresetId || '',
    ct: config.compositionType || '',
    bc: config.creativeStudio?.canvasState || '',
    hf: config.heroPhotoFrameId || '',
    hv: config.heroDividerId || '',
    cb: (config.creativeStudio?.customBlocks || []).length,
    em: config.creativeStudio?.lastEditedMode || 'quick_builder',
    sec: (config.sections || [])
      .filter((s) => s.enabled)
      .map((s) => s.id)
      .slice(0, 15),
  };
  const json = JSON.stringify(compact);
  if (json.length <= 1900) return json;
  return JSON.stringify({
    t: compact.t,
    wl: compact.wl,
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
