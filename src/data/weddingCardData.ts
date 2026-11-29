/**
 * ShagunShri Digital Wedding Card Studio — Templates, Predefined Shagun Messages,
 * Formats, Auto-Population Engine & Pre-Seeded Multi-Tenant Cards
 *
 * Brand Name: ShagunShri
 * Official Tagline: Shagun se sapno tak...
 */
import { DemoWeddingData, SHAGUNLY_IMAGES } from './shagunlyData';
import { getCelebrationProfile, normalizeCelebrationCategorySlug } from './celebrationProfiles';
import { getDynamicWeddingUrl, sanitizeUserText } from '../utils/slugEngine';

export type WeddingCardTemplateId =
  | 'royal-heritage'
  | 'timeless-ivory'
  | 'floral-romance'
  | 'elegant-sage'
  | 'royal-sapphire'
  | 'indian-heritage'
  | 'modern-minimal'
  | 'champagne-luxury'
  | 'pastel-dreams'
  | 'traditional-celebration'
  | string;

export type WeddingCardFormatId =
  | 'portrait'
  | 'portrait-4-5'
  | 'square'
  | 'premium-portrait'
  | 'landscape'
  | 'printable-a5'
  | 'printable-a4'
  | 'multi-page';

export type WeddingCardLayoutMode = 'compact' | 'detailed' | 'multi-page';

export type WeddingCardEventCategory =
  | 'Engagement'
  | 'Mehendi'
  | 'Haldi'
  | 'Sangeet'
  | 'Wedding ceremony'
  | 'Reception'
  | 'Custom event';

export const WEDDING_CARD_EVENT_CATEGORIES: ReadonlyArray<WeddingCardEventCategory> = [
  'Engagement',
  'Mehendi',
  'Haldi',
  'Sangeet',
  'Wedding ceremony',
  'Reception',
  'Custom event',
];

export type CardFontStyleId =
  | 'cormorant-serif'
  | 'classic-imperial'
  | 'modern-editorial'
  | 'devanagari-classic';

export type CardOrnamentStyleId =
  | 'royal-kalash'
  | 'minimal-lotus'
  | 'floral-garland'
  | 'botanical-vine'
  | 'celestial-mandala'
  | 'palace-jharokha'
  | 'clean-hairline'
  | 'art-deco-crest'
  | 'pastel-blossom'
  | 'festive-toran';

export type CardBorderStyleId =
  | 'mughlai-arch'
  | 'double-hairline'
  | 'floral-corner'
  | 'botanical-frame'
  | 'mandala-corner'
  | 'palace-pillars'
  | 'minimal-inset'
  | 'champagne-bevel'
  | 'scalloped-pastel'
  | 'traditional-festive';

export type CardLayoutVariantId =
  | 'regal-arch-center'
  | 'minimal-double-frame'
  | 'floral-crest-oval'
  | 'botanical-split-grid'
  | 'celestial-mandala-dark'
  | 'palace-skyline-banner'
  | 'modern-asymmetric'
  | 'editorial-couture'
  | 'pastel-scallop-medallion'
  | 'festive-toran-pillars';

export interface WeddingCardTemplateSpec {
  id: WeddingCardTemplateId;
  name: string;
  category: 'Royal & Traditional' | 'Minimal & Editorial' | 'Floral & Pastel' | 'Heritage & Festive';
  tier: 'Included Free' | 'Future Premium Preview';
  isEnabled: boolean;
  orderIndex: number;
  popularityCount: number;
  description: string;
  thumbnailUrl: string;
  backgroundColor: string;
  secondaryBgColor: string;
  primaryTextColor: string;
  secondaryTextColor: string;
  accentGoldColor: string;
  urlTextColor: string;
  fontStyle: CardFontStyleId;
  ornamentStyle: CardOrnamentStyleId;
  borderStyle: CardBorderStyleId;
  layoutVariant: CardLayoutVariantId;
}

export const WEDDING_CARD_TEMPLATES: WeddingCardTemplateSpec[] = [
  {
    id: 'royal-heritage',
    name: 'Royal Heritage Sindoor',
    category: 'Royal & Traditional',
    tier: 'Included Free',
    isEnabled: true,
    orderIndex: 1,
    popularityCount: 342,
    description: 'Vibrant Banarasi sindoor crimson with 24K kundan golden double border, warm ivory typography, and royal palace jharokha motifs.',
    thumbnailUrl: SHAGUNLY_IMAGES.demoCouple,
    backgroundColor: '#7A1124',
    secondaryBgColor: '#560A18',
    primaryTextColor: '#FFF9F0',
    secondaryTextColor: '#FDE6C4',
    accentGoldColor: '#F5B82E',
    urlTextColor: '#560A18',
    fontStyle: 'cormorant-serif',
    ornamentStyle: 'royal-kalash',
    borderStyle: 'mughlai-arch',
    layoutVariant: 'regal-arch-center',
  },
  {
    id: 'timeless-ivory',
    name: 'Kesar Saffron & Gold Silk',
    category: 'Minimal & Editorial',
    tier: 'Included Free',
    isEnabled: true,
    orderIndex: 2,
    popularityCount: 289,
    description: 'Sunlit kesar-saffron cream canvas with rich kumkum crimson typography and shimmering marigold-gold double frames.',
    thumbnailUrl: SHAGUNLY_IMAGES.demoCouple,
    backgroundColor: '#FFF6E5',
    secondaryBgColor: '#FDE8C4',
    primaryTextColor: '#9E1B32',
    secondaryTextColor: '#4A2511',
    accentGoldColor: '#D97706',
    urlTextColor: '#FFF9F0',
    fontStyle: 'cormorant-serif',
    ornamentStyle: 'minimal-lotus',
    borderStyle: 'double-hairline',
    layoutVariant: 'minimal-double-frame',
  },
  {
    id: 'floral-romance',
    name: 'Jaipur Gulabi & Lotus',
    category: 'Floral & Pastel',
    tier: 'Included Free',
    isEnabled: true,
    orderIndex: 3,
    popularityCount: 264,
    description: 'Radiant Jaipur rani-pink and rose-petal blush canvas with sunset coral-gold floral garlands and oval portrait crest.',
    thumbnailUrl: SHAGUNLY_IMAGES.heroWedding,
    backgroundColor: '#FFE8F0',
    secondaryBgColor: '#FFD1E1',
    primaryTextColor: '#AD1457',
    secondaryTextColor: '#4A152B',
    accentGoldColor: '#D97706',
    urlTextColor: '#FFFFFF',
    fontStyle: 'classic-imperial',
    ornamentStyle: 'floral-garland',
    borderStyle: 'floral-corner',
    layoutVariant: 'floral-crest-oval',
  },
  {
    id: 'elegant-sage',
    name: 'Mehendi Peacock Emerald',
    category: 'Floral & Pastel',
    tier: 'Included Free',
    isEnabled: true,
    orderIndex: 4,
    popularityCount: 218,
    description: 'Lush jewel emerald green and mint-pistachio canvas paired with festive henna-gold lotus vines and ceremony grid.',
    thumbnailUrl: SHAGUNLY_IMAGES.demoCouple,
    backgroundColor: '#E6F9F0',
    secondaryBgColor: '#C6F1DE',
    primaryTextColor: '#065F46',
    secondaryTextColor: '#134E4A',
    accentGoldColor: '#D97706',
    urlTextColor: '#FFFFFF',
    fontStyle: 'cormorant-serif',
    ornamentStyle: 'botanical-vine',
    borderStyle: 'botanical-frame',
    layoutVariant: 'botanical-split-grid',
  },
  {
    id: 'royal-sapphire',
    name: 'Starlit Sangeet Sapphire',
    category: 'Royal & Traditional',
    tier: 'Included Free',
    isEnabled: true,
    orderIndex: 5,
    popularityCount: 251,
    description: 'Electric royal sapphire blue with luminous 24K gold celestial mandala detailing and starlit Sangeet glamour.',
    thumbnailUrl: SHAGUNLY_IMAGES.themePalace,
    backgroundColor: '#10214B',
    secondaryBgColor: '#0A1533',
    primaryTextColor: '#FFFBEB',
    secondaryTextColor: '#DBEAFE',
    accentGoldColor: '#FBBF24',
    urlTextColor: '#0A1533',
    fontStyle: 'classic-imperial',
    ornamentStyle: 'celestial-mandala',
    borderStyle: 'mandala-corner',
    layoutVariant: 'celestial-mandala-dark',
  },
  {
    id: 'indian-heritage',
    name: 'Udaipur Sunset & Sandstone',
    category: 'Heritage & Festive',
    tier: 'Included Free',
    isEnabled: true,
    orderIndex: 6,
    popularityCount: 310,
    description: 'Warm Rajasthani golden-apricot sandstone, carved palace jharokha arches, and festive sindoor red typography.',
    thumbnailUrl: SHAGUNLY_IMAGES.themePalace,
    backgroundColor: '#FFEDD5',
    secondaryBgColor: '#FED7AA',
    primaryTextColor: '#9A1B2E',
    secondaryTextColor: '#431407',
    accentGoldColor: '#C2410C',
    urlTextColor: '#FFFBEB',
    fontStyle: 'devanagari-classic',
    ornamentStyle: 'palace-jharokha',
    borderStyle: 'palace-pillars',
    layoutVariant: 'palace-skyline-banner',
  },
  {
    id: 'modern-minimal',
    name: 'Jodhpur Cobalt & Terracotta',
    category: 'Minimal & Editorial',
    tier: 'Included Free',
    isEnabled: true,
    orderIndex: 7,
    popularityCount: 195,
    description: 'Vibrant Jodhpur royal cobalt blue and desert terracotta accents on a crisp sky-tinted architectural canvas.',
    thumbnailUrl: SHAGUNLY_IMAGES.demoCouple,
    backgroundColor: '#EEF4FF',
    secondaryBgColor: '#DBEAFE',
    primaryTextColor: '#1E3A8A',
    secondaryTextColor: '#1E293B',
    accentGoldColor: '#EA580C',
    urlTextColor: '#FFFFFF',
    fontStyle: 'modern-editorial',
    ornamentStyle: 'clean-hairline',
    borderStyle: 'minimal-inset',
    layoutVariant: 'modern-asymmetric',
  },
  {
    id: 'champagne-luxury',
    name: 'Paithani Plum & Champagne Gold',
    category: 'Minimal & Editorial',
    tier: 'Included Free',
    isEnabled: true,
    orderIndex: 8,
    popularityCount: 276,
    description: 'Regal Paithani plum-magenta and gilded champagne silk tones with Art-Deco bevels and couture typography.',
    thumbnailUrl: SHAGUNLY_IMAGES.demoCouple,
    backgroundColor: '#FDF2F8',
    secondaryBgColor: '#FCE7F3',
    primaryTextColor: '#7E1F52',
    secondaryTextColor: '#4A153B',
    accentGoldColor: '#D97706',
    urlTextColor: '#FFFFFF',
    fontStyle: 'cormorant-serif',
    ornamentStyle: 'art-deco-crest',
    borderStyle: 'champagne-bevel',
    layoutVariant: 'editorial-couture',
  },
  {
    id: 'pastel-dreams',
    name: 'Orchid Lavender & Rose Gold',
    category: 'Floral & Pastel',
    tier: 'Included Free',
    isEnabled: true,
    orderIndex: 9,
    popularityCount: 184,
    description: 'Vibrant orchid lavender, warm peach-coral, and blooming lotus medallions with a scalloped festive frame.',
    thumbnailUrl: SHAGUNLY_IMAGES.heroWedding,
    backgroundColor: '#F5ECFE',
    secondaryBgColor: '#E9D5FF',
    primaryTextColor: '#6B21A8',
    secondaryTextColor: '#3B0764',
    accentGoldColor: '#D97706',
    urlTextColor: '#FFFFFF',
    fontStyle: 'classic-imperial',
    ornamentStyle: 'pastel-blossom',
    borderStyle: 'scalloped-pastel',
    layoutVariant: 'pastel-scallop-medallion',
  },
  {
    id: 'traditional-celebration',
    name: 'Haldi Marigold & Kumkum Utsav',
    category: 'Heritage & Festive',
    tier: 'Included Free',
    isEnabled: true,
    orderIndex: 10,
    popularityCount: 329,
    description: 'Joyful Indian festive marigold yellow and kumkum vermilion colours with traditional mango-leaf toran borders.',
    thumbnailUrl: SHAGUNLY_IMAGES.heroWedding,
    backgroundColor: '#FEF3C7',
    secondaryBgColor: '#FDE68A',
    primaryTextColor: '#991B1B',
    secondaryTextColor: '#451A03',
    accentGoldColor: '#D97706',
    urlTextColor: '#FFFBEB',
    fontStyle: 'devanagari-classic',
    ornamentStyle: 'festive-toran',
    borderStyle: 'traditional-festive',
    layoutVariant: 'festive-toran-pillars',
  },
];

export interface PredefinedShagunMessageOption {
  id: string;
  label: string;
  language: 'en' | 'hi';
  message: string;
  isDefault?: boolean;
}

export const POLITE_SHAGUN_MESSAGES: PredefinedShagunMessageOption[] = [
  {
    id: 'option-1',
    label: 'Option 1 — Traditional and Warm',
    language: 'en',
    message:
      'Your presence and blessings are the most precious gifts to us. Should you wish to give us a shagun, we would be delighted if you contributed towards our dreams through our wedding wishlist.',
  },
  {
    id: 'option-2',
    label: 'Option 2 — Polite and Emotional (Default)',
    language: 'en',
    isDefault: true,
    message:
      'Your presence and blessings are our greatest gifts. Should you wish to give us a shagun, we would love for you to be a part of our shared dreams through our wedding wishlist.',
  },
  {
    id: 'option-3',
    label: 'Option 3 — Simple Hindi (Devanagari)',
    language: 'hi',
    message:
      'आपका स्नेह और आशीर्वाद ही हमारे लिए सबसे अनमोल उपहार है। यदि आप शगुन देना चाहें, तो हमारी नई शुरुआत और सपनों में अपना प्यार जोड़ सकते हैं।',
  },
  {
    id: 'option-4',
    label: 'Option 4 — Warm and Family-Friendly',
    language: 'en',
    message:
      'Your presence is our greatest gift. Should you wish to give us a shagun, help us turn our shared dreams into beautiful memories.',
  },
  {
    id: 'option-5',
    label: 'Option 5 — Short and Elegant',
    language: 'en',
    message:
      'With your blessings, we begin a beautiful new chapter of our lives. If you wish to offer us a shagun, we would be grateful to have you be a part of our dreams.',
  },
  {
    id: 'option-6',
    label: 'Option 6 — Modern and Graceful',
    language: 'en',
    message:
      'Your blessings mean the world to us. If you wish to give a shagun, you may visit our personalised wedding website.',
  },
  {
    id: 'option-7',
    label: 'Option 7 — Custom Message',
    language: 'en',
    message: '',
  },
];

export const QR_CODE_CAPTION_OPTIONS: string[] = [
  'Scan or visit our wedding website',
  'Explore Our Wedding Wishlist',
  'Be Part of Our Dreams',
  'Send Your Blessings',
  'A Little Shagun, A Beautiful Beginning',
  'Shagun se sapno tak...',
];

export interface WeddingCardFormatSpec {
  id: WeddingCardFormatId;
  name: string;
  dimensionsLabel: string;
  widthPx: number;
  heightPx: number;
  aspectRatioCss: string;
  description: string;
  isMultiPage?: boolean;
  isPrintable?: boolean;
}

export const WEDDING_CARD_FORMATS: WeddingCardFormatSpec[] = [
  {
    id: 'portrait',
    name: 'Mobile & WhatsApp Portrait (9:16)',
    dimensionsLabel: '1080 × 1920 px (Default)',
    widthPx: 1080,
    heightPx: 1920,
    aspectRatioCss: '9 / 16',
    description: 'Default 9:16 mobile & WhatsApp vertical invitation for full-screen clarity without zooming.',
  },
  {
    id: 'portrait-4-5',
    name: 'Compact Portrait (4:5)',
    dimensionsLabel: '1080 × 1350 px',
    widthPx: 1080,
    heightPx: 1350,
    aspectRatioCss: '4 / 5',
    description: '4:5 vertical portrait ideal for compact social posts and chat previews.',
  },
  {
    id: 'square',
    name: 'Square (1:1)',
    dimensionsLabel: '1080 × 1080 px',
    widthPx: 1080,
    heightPx: 1080,
    aspectRatioCss: '1 / 1',
    description: 'Compact 1:1 square invitation card for chat previews and social feeds.',
  },
  {
    id: 'premium-portrait',
    name: 'Classic Portrait (2:3)',
    dimensionsLabel: '1200 × 1800 px',
    widthPx: 1200,
    heightPx: 1800,
    aspectRatioCss: '2 / 3',
    description: 'Classic 2:3 editorial wedding invitation proportions.',
  },
  {
    id: 'landscape',
    name: 'Landscape (16:9)',
    dimensionsLabel: '1920 × 1080 px',
    widthPx: 1920,
    heightPx: 1080,
    aspectRatioCss: '16 / 9',
    description: 'Wide desktop & tablet presentation card.',
  },
  {
    id: 'printable-a5',
    name: 'Printable A5 PDF',
    dimensionsLabel: '148 × 210 mm (1748 × 2480 px)',
    widthPx: 1748,
    heightPx: 2480,
    aspectRatioCss: '148 / 210',
    description: 'Print-ready 300 DPI A5 wedding card with crisp margins and scannable QR code.',
    isPrintable: true,
  },
  {
    id: 'printable-a4',
    name: 'Printable A4 PDF',
    dimensionsLabel: '210 × 297 mm (2480 × 3508 px)',
    widthPx: 2480,
    heightPx: 3508,
    aspectRatioCss: '210 / 297',
    description: 'Full A4 ceremonial print sheet suitable for physical distribution.',
    isPrintable: true,
  },
  {
    id: 'multi-page',
    name: 'Multi-Page Digital Invitation (3 Pages · 9:16)',
    dimensionsLabel: '3 Pages · 1080 × 1920 px',
    widthPx: 1080,
    heightPx: 1920,
    aspectRatioCss: '9 / 16',
    description: 'Page 1: Main Invitation, Page 2: Wedding Events & Ceremonies, Page 3: Shagun & QR Code.',
    isMultiPage: true,
  },
];

export interface WeddingCardCeremonyEvent {
  id: string;
  category: WeddingCardEventCategory;
  eventName: string;
  date: string;
  time: string;
  venue: string;
  dressCode: string;
  description?: string;
}

export interface SavedWeddingCard {
  id: string;
  cardSlug: string;
  weddingId: string;
  ownerUserId: string;
  weddingSlug: string;
  celebrationCategory?: string;
  cardTitle: string;
  templateId: WeddingCardTemplateId;
  templateVersion: number;
  formatId: WeddingCardFormatId;
  cardMode: 'single-page' | 'multi-page';
  layoutMode?: WeddingCardLayoutMode;
  status: 'draft' | 'published';
  languageMode: 'en' | 'hi' | 'bilingual';
  // Card-specific editable info (never overwrites original website data)
  auspiciousInvocation: string;
  showAuspiciousInvocation?: boolean;
  partnerOneName: string;
  partnerTwoName: string;
  coupleNamesDisplay: string;
  partnerOneParents: string;
  partnerTwoParents: string;
  familyHostLine: string;
  invitationWording: string;
  weddingDate: string;
  weddingTime: string;
  weddingVenue: string;
  city: string;
  couplePhotoUrl: string;
  showCouplePhoto: boolean;
  // Additional wedding ceremonies & events
  events: WeddingCardCeremonyEvent[];
  showEventsSection: boolean;
  // Visual customisation
  backgroundColor: string;
  secondaryBgColor: string;
  fontStyle: CardFontStyleId;
  primaryTextColor: string;
  secondaryTextColor: string;
  accentGoldColor: string;
  fontSizeScale: 'small' | 'medium' | 'large';
  ornamentStyle: CardOrnamentStyleId;
  showFloralIllustrations: boolean;
  borderStyle: CardBorderStyleId;
  sectionAlignment: 'center' | 'left' | 'editorial-split';
  // Polite Shagun Request Section ("Your Blessings, Our Dreams")
  shagunSectionEnabled: boolean;
  shagunSectionTitle: string;
  selectedShagunOptionId: string;
  shagunRequestMessage: string;
  shagunSectionPlacement: 'bottom' | 'above-events' | 'dedicated-page';
  // Personalised Website URL & QR Code
  personalisedWebsiteUrl: string;
  showWebsiteUrl: boolean;
  websiteUrlTextColor: string;
  showQrCode: boolean;
  qrCodeSize: 'small' | 'medium' | 'large';
  qrCodePosition: 'center' | 'left' | 'right';
  qrCodeCaption: string;
  // WhatsApp sharing accompanying message
  whatsAppMessage: string;
  // Counters & Timestamps
  downloadsCount: number;
  invitationVisitsCount: number;
  createdAtIso: string;
  updatedAtIso: string;
}

export function buildDefaultWhatsAppShareMessage(
  coupleNames: string,
  personalisedWebsiteUrl: string,
  celebrationCategory?: string
): string {
  const profile = getCelebrationProfile(celebrationCategory);
  return `${profile.defaultWhatsAppIntro}

Your presence and blessings mean everything to us.

Should you wish to send a Shagun or blessing with 0% commission, you may explore our ${profile.celebrationNoun} wishlist here:

${personalisedWebsiteUrl}

With love,
${coupleNames}`;
}

/**
 * Ensures wishlist product photographs, appliances, kitchenware, home furniture,
 * or honeymoon stock photos are NEVER used as couple photographs on wedding cards.
 */
export function isValidDesignatedCouplePhoto(
  photoUrl: string | undefined | null,
  wedding?: DemoWeddingData
): boolean {
  if (!photoUrl || !photoUrl.trim()) return false;
  const clean = photoUrl.trim();
  const forbiddenWishlistAssets = [
    SHAGUNLY_IMAGES.goalHome,
    SHAGUNLY_IMAGES.goalCulinary,
    SHAGUNLY_IMAGES.goalHoneymoon,
  ].filter(Boolean);

  if (forbiddenWishlistAssets.includes(clean)) {
    return false;
  }

  // Also reject any image URL that belongs to the couple's wishlist items
  if (wedding?.wishlist && wedding.wishlist.some((item) => item.image === clean)) {
    return false;
  }

  return true;
}

export function sanitizeDesignatedCouplePhoto(
  photoUrl: string | undefined | null,
  wedding?: DemoWeddingData
): string {
  if (isValidDesignatedCouplePhoto(photoUrl, wedding)) {
    return (photoUrl || '').trim();
  }
  if (wedding && isValidDesignatedCouplePhoto(wedding.coupleImage, wedding)) {
    return wedding.coupleImage;
  }
  return '';
}

/**
 * Avoids displaying duplicate city or location names when combining venue and city.
 */
export function formatCleanVenueAndCity(
  rawVenue: string,
  rawCity: string
): {
  venueLine: string;
  cityLine: string;
  combinedLine: string;
} {
  const venue = (rawVenue || '').trim();
  const city = (rawCity || '').trim();

  if (!venue && !city) {
    return { venueLine: '', cityLine: '', combinedLine: '' };
  }
  if (!venue) {
    return { venueLine: city, cityLine: '', combinedLine: city };
  }
  if (!city) {
    return { venueLine: venue, cityLine: '', combinedLine: venue };
  }

  // Check if venue already contains the primary city name (e.g., "Udaipur" in "The Oberoi Udaivilas, Udaipur")
  const primaryCityToken = city.split(',')[0].trim().toLowerCase();
  const venueLower = venue.toLowerCase();

  if (primaryCityToken && venueLower.includes(primaryCityToken)) {
    // Strip trailing duplicate city token from venue if city has full "City, State"
    const regex = new RegExp(`,?\\s*${primaryCityToken}\\s*$`, 'i');
    const strippedVenue = venue.replace(regex, '').trim();
    return {
      venueLine: strippedVenue || venue,
      cityLine: city,
      combinedLine: strippedVenue ? `${strippedVenue}, ${city}` : city,
    };
  }

  return {
    venueLine: venue,
    cityLine: city,
    combinedLine: `${venue}, ${city}`,
  };
}

/**
 * Strips internal system labels such as "(Custom event)" or "(Wedding ceremony)"
 * from event titles unless explicitly part of a custom name.
 */
export function formatCleanCeremonyTitle(eventName: string): string {
  if (!eventName) return '';
  return eventName
    .replace(/\s*\((Custom event|Wedding ceremony|Engagement|Mehendi|Haldi|Sangeet|Reception)\)\s*/gi, '')
    .trim();
}

/**
 * Automatically recommends Compact, Detailed, or Multi-Page layout mode based on content volume.
 */
export function recommendCardLayoutMode(card: SavedWeddingCard): {
  recommendedMode: WeddingCardLayoutMode;
  reason: string;
} {
  const activeEventsCount = card.showEventsSection ? card.events.length : 0;
  const totalTextLen =
    (card.invitationWording?.length || 0) +
    (card.shagunRequestMessage?.length || 0) +
    (card.familyHostLine?.length || 0);

  if (activeEventsCount >= 4 || (activeEventsCount >= 3 && totalTextLen > 280)) {
    return {
      recommendedMode: 'multi-page',
      reason: `You have ${activeEventsCount} wedding ceremonies. A 3-page Multi-Page Invitation keeps every ceremony and your QR code large and readable on mobile screens.`,
    };
  }

  if (activeEventsCount === 0 && !card.showCouplePhoto) {
    return {
      recommendedMode: 'compact',
      reason:
        'A Compact Invitation highlights your names, wedding date, venue, and Shagun QR code with maximum typography scale.',
    };
  }

  return {
    recommendedMode: 'detailed',
    reason:
      'Detailed Invitation (9:16) fits your couple portrait, wedding details, ceremonies, and Shagun QR section in a balanced single-page mobile card.',
  };
}

export function resolveCardTemplate(
  templateId: WeddingCardTemplateId,
  customCatalog?: WeddingCardTemplateSpec[]
): WeddingCardTemplateSpec {
  const list = customCatalog && customCatalog.length > 0 ? customCatalog : WEDDING_CARD_TEMPLATES;
  return list.find((t) => t.id === templateId) || list[0];
}

export function mapWeddingEventToCardCeremony(
  ev: { id: string; title: string; date: string; time: string; venue: string; dressCode: string; description: string },
  hideVenuePrivacy?: boolean
): WeddingCardCeremonyEvent {
  const lower = ev.title.toLowerCase();
  let category: WeddingCardEventCategory = 'Custom event';
  if (lower.includes('engagement') || lower.includes('ring')) category = 'Engagement';
  else if (lower.includes('mehendi') || lower.includes('mehndi')) category = 'Mehendi';
  else if (lower.includes('haldi')) category = 'Haldi';
  else if (lower.includes('sangeet') || lower.includes('cocktail')) category = 'Sangeet';
  else if (lower.includes('wedding') || lower.includes('phera') || lower.includes('muhurat') || lower.includes('nikah') || lower.includes('anand'))
    category = 'Wedding ceremony';
  else if (lower.includes('reception')) category = 'Reception';

  return {
    id: ev.id,
    category,
    eventName: formatCleanCeremonyTitle(ev.title),
    date: ev.date,
    time: ev.time,
    venue: hideVenuePrivacy ? '' : ev.venue,
    dressCode: ev.dressCode || 'Traditional Indian Attire',
    description: ev.description || '',
  };
}

/**
 * Automatically populates a new Wedding Card from the couple's existing wedding website
 * without asking them to re-enter available information, and strictly respecting privacy settings
 * (e.g., does not auto-include hidden venue or private details, and never uses wishlist product photos).
 */
export function buildDefaultCardFromWedding(
  wedding: DemoWeddingData,
  templateId: WeddingCardTemplateId = 'royal-heritage',
  cardTitle?: string,
  customId?: string
): SavedWeddingCard {
  const profile = getCelebrationProfile(wedding.celebrationCategory);
  const resolvedTitle = cardTitle || profile.defaultCardTitle;
  const template = resolveCardTemplate(templateId);
  const websiteUrl = getDynamicWeddingUrl(wedding.slug);
  const hideVenue = Boolean(wedding.privacy?.hideVenue);
  const primaryEvent =
    wedding.events?.find(
      (e) =>
        e.title.toLowerCase().includes('wedding') ||
        e.title.toLowerCase().includes('phera') ||
        e.title.toLowerCase().includes('roka') ||
        e.title.toLowerCase().includes('puja') ||
        e.title.toLowerCase().includes('dinner')
    ) || wedding.events?.[0];

  const defaultOption2 =
    POLITE_SHAGUN_MESSAGES.find((m) => m.id === 'option-2') || POLITE_SHAGUN_MESSAGES[1];

  const cardId = customId || `card-${wedding.slug}-${Date.now().toString(36)}`;
  const normalizedTitleSlug = sanitizeUserText(resolvedTitle, 40)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'invitation';
  const cardSlug = `${wedding.slug}-${normalizedTitleSlug}`;

  const nowIso = new Date().toISOString();
  const safeCouplePhoto = sanitizeDesignatedCouplePhoto(wedding.coupleImage, wedding);
  const p1 = wedding.partnerOne || wedding.coupleNames.split('&')[0]?.trim() || 'Host One';
  const p2 = wedding.partnerTwo ?? (wedding.coupleNames.includes('&') ? wedding.coupleNames.split('&')[1]?.trim() || '' : '');
  const hasSecondHonoree = Boolean(p2 && p2.trim());

  return {
    id: cardId,
    cardSlug,
    weddingId: wedding.id || `wedding-${wedding.slug}`,
    ownerUserId: wedding.ownerUserId || `uid-${wedding.slug}`,
    weddingSlug: wedding.slug,
    celebrationCategory: normalizeCelebrationCategorySlug(wedding.celebrationCategory),
    cardTitle: resolvedTitle,
    templateId: template.id,
    templateVersion: 1,
    formatId: 'portrait', // Default 9:16 (1080 × 1920) mobile & WhatsApp format
    cardMode: 'single-page',
    layoutMode: 'detailed',
    status: wedding.publicationStatus === 'published' ? 'published' : 'draft',
    languageMode: 'en',
    auspiciousInvocation: profile.defaultInvocation,
    showAuspiciousInvocation: true,
    partnerOneName: p1,
    partnerTwoName: p2,
    coupleNamesDisplay: wedding.coupleNames,
    partnerOneParents: `Smt. & Shri ${p1.split(' ')[1] || 'Sharma'} Family`,
    partnerTwoParents: hasSecondHonoree
      ? `Smt. & Shri ${p2.split(' ')[1] || 'Verma'} Family`
      : '',
    familyHostLine: profile.defaultCardHostLine,
    invitationWording: wedding.welcomeNote || profile.defaultWelcomeNote,
    weddingDate: wedding.weddingDate || '14 February 2027',
    weddingTime: primaryEvent?.time || '7:00 PM Onwards',
    weddingVenue: hideVenue ? '' : wedding.venue || primaryEvent?.venue || '',
    city: wedding.city || '',
    couplePhotoUrl: safeCouplePhoto,
    showCouplePhoto: Boolean(safeCouplePhoto),
    events: (wedding.events || []).map((ev) => mapWeddingEventToCardCeremony(ev, hideVenue)),
    showEventsSection: true,
    backgroundColor: template.backgroundColor,
    secondaryBgColor: template.secondaryBgColor,
    fontStyle: template.fontStyle,
    primaryTextColor: template.primaryTextColor,
    secondaryTextColor: template.secondaryTextColor,
    accentGoldColor: template.accentGoldColor,
    fontSizeScale: 'medium',
    ornamentStyle: template.ornamentStyle,
    showFloralIllustrations: true,
    borderStyle: template.borderStyle,
    sectionAlignment: template.layoutVariant === 'modern-asymmetric' ? 'left' : 'center',
    shagunSectionEnabled: true,
    shagunSectionTitle: 'Your Blessings, Our Dreams',
    selectedShagunOptionId: defaultOption2.id,
    shagunRequestMessage: defaultOption2.message,
    shagunSectionPlacement: 'bottom',
    personalisedWebsiteUrl: websiteUrl,
    showWebsiteUrl: true,
    websiteUrlTextColor: template.urlTextColor,
    showQrCode: true,
    qrCodeSize: 'medium',
    qrCodePosition: 'center',
    qrCodeCaption: profile.defaultQrCaption,
    whatsAppMessage: buildDefaultWhatsAppShareMessage(
      wedding.coupleNames,
      websiteUrl,
      wedding.celebrationCategory
    ),
    downloadsCount: 4,
    invitationVisitsCount: 28,
    createdAtIso: nowIso,
    updatedAtIso: nowIso,
  };
}

/**
 * Generates pre-seeded saved digital invitation cards across all active celebration demos
 * so Weddings, Engagements, Housewarmings, and Birthdays can be previewed immediately.
 */
export function buildInitialSeededWeddingCards(weddings: DemoWeddingData[]): SavedWeddingCard[] {
  const seeded: SavedWeddingCard[] = [];

  for (const w of weddings) {
    if (w.slug === 'aarav-ananya') {
      const mainCard = buildDefaultCardFromWedding(
        w,
        'royal-heritage',
        'Main Wedding Invitation',
        'card-aarav-ananya-main'
      );
      mainCard.cardSlug = 'aarav-ananya-main-wedding';
      mainCard.partnerOneParents = 'Smt. Kavita & Shri Rajeshwar Singhania';
      mainCard.partnerTwoParents = 'Smt. Meenakshi & Shri Vikramaditya Rathore';
      mainCard.downloadsCount = 19;
      mainCard.invitationVisitsCount = 142;

      const sangeetCard = buildDefaultCardFromWedding(
        w,
        'royal-sapphire',
        'Sangeet & Mehendi Soirée',
        'card-aarav-ananya-sangeet'
      );
      sangeetCard.cardSlug = 'aarav-ananya-sangeet';
      sangeetCard.formatId = 'portrait';
      sangeetCard.selectedShagunOptionId = 'option-1';
      sangeetCard.shagunRequestMessage = POLITE_SHAGUN_MESSAGES[0].message;
      sangeetCard.qrCodeCaption = 'Explore Our Wedding Wishlist';
      sangeetCard.downloadsCount = 11;
      sangeetCard.invitationVisitsCount = 84;

      const hindiCard = buildDefaultCardFromWedding(
        w,
        'traditional-celebration',
        'Family Hindi & Shagun Invitation',
        'card-aarav-ananya-hindi'
      );
      hindiCard.cardSlug = 'aarav-ananya-family-hindi';
      hindiCard.languageMode = 'bilingual';
      hindiCard.selectedShagunOptionId = 'option-3';
      hindiCard.shagunRequestMessage = POLITE_SHAGUN_MESSAGES[2].message;
      hindiCard.qrCodeCaption = 'Shagun se sapno tak...';
      hindiCard.downloadsCount = 14;
      hindiCard.invitationVisitsCount = 96;

      seeded.push(mainCard, sangeetCard, hindiCard);
    } else if (w.slug === 'rahul-priya') {
      const mainCard = buildDefaultCardFromWedding(
        w,
        'floral-romance',
        'Roka & Engagement Invitation',
        'card-rahul-priya-main'
      );
      mainCard.cardSlug = 'rahul-priya-engagement';
      mainCard.partnerOneParents = 'Smt. Anjali & Shri Devendra Malhotra';
      mainCard.partnerTwoParents = 'Smt. Seema & Shri Harshvardhan Sharma';
      mainCard.downloadsCount = 12;
      mainCard.invitationVisitsCount = 78;
      seeded.push(mainCard);
    } else if (w.slug === 'aman-riya') {
      const mainCard = buildDefaultCardFromWedding(
        w,
        'elegant-sage',
        'Griha Pravesh Invitation',
        'card-aman-riya-main'
      );
      mainCard.cardSlug = 'aman-riya-griha-pravesh';
      mainCard.partnerOneParents = 'Smt. & Shri Gill Family';
      mainCard.partnerTwoParents = 'Smt. & Shri Sen Family';
      mainCard.downloadsCount = 9;
      mainCard.invitationVisitsCount = 63;
      seeded.push(mainCard);
    } else if (w.slug === 'kavya-50th') {
      const mainCard = buildDefaultCardFromWedding(
        w,
        'champagne-luxury',
        '50th Birthday Celebration Invite',
        'card-kavya-50th-main'
      );
      mainCard.cardSlug = 'kavya-50th-birthday-invite';
      mainCard.partnerOneParents = 'Hosted with love by the Deshmukh Family';
      mainCard.partnerTwoParents = '';
      mainCard.downloadsCount = 8;
      mainCard.invitationVisitsCount = 54;
      seeded.push(mainCard);
    } else {
      const profile = getCelebrationProfile(w.celebrationCategory);
      seeded.push(
        buildDefaultCardFromWedding(
          w,
          (w.themeId as WeddingCardTemplateId) || profile.recommendedThemeId || 'royal-heritage',
          profile.defaultCardTitle
        )
      );
    }
  }

  return seeded;
}
