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

export type WeddingCardTemplateCategoryGroup =
  | 'traditional_indian'
  | 'modern_minimal'
  | 'floral_pastel'
  | 'luxury'
  | 'celebration_specific'
  | 'exclusive_shahi';

export type TemplateTierCategory = 'standard' | 'premium' | 'exclusive';

export type InvitationAnimationEffectId =
  | 'soft-fade'
  | 'liquid-silk'
  | 'liquid-gold-shimmer'
  | 'liquid-aura'
  | 'envelope-opening'
  | 'floral-reveal'
  | 'royal-curtain'
  | 'palace-door'
  | 'typography-reveal'
  | 'floating-petals'
  | 'golden-particles';

export type InvitationQrTargetMode = 'website' | 'guest_rsvp' | 'venue_map';

export type InvitationCardLayerType =
  | 'auspicious_invocation'
  | 'couple_names'
  | 'family_host'
  | 'date_venue'
  | 'couple_photo'
  | 'ceremonies'
  | 'shagun_message'
  | 'qr_code'
  | 'website_url'
  | 'branding'
  | 'custom_text'
  | 'decorative_motif';

export interface InvitationCardLayer {
  id: string;
  label: string;
  type: InvitationCardLayerType;
  zIndex: number;
  visible: boolean;
  alignment: 'left' | 'center' | 'right';
  fontSizeScale: 'sm' | 'md' | 'lg' | 'xl';
  offsetX: number;
  offsetY: number;
  customText?: string;
  locked?: boolean;
}

export type InvitationMultiPageKind =
  | 'welcome'
  | 'ceremony'
  | 'schedule'
  | 'shagun_wishlist'
  | 'rsvp_directions'
  | 'custom';

export interface InvitationCardPage {
  id: string;
  pageNumber: number;
  kind: InvitationMultiPageKind;
  title: string;
  subtitle?: string;
  bodyText?: string;
  linkedEventId?: string;
  eventTitle?: string;
  eventDate?: string;
  eventTime?: string;
  eventVenue?: string;
  dressCode?: string;
  showQrCode?: boolean;
  showRsvpCta?: boolean;
  showVenueMapLink?: boolean;
  backgroundColorOverride?: string;
}

export interface InvitationAnimationConfig {
  enabled: boolean;
  effectId: InvitationAnimationEffectId;
  durationMs: number;
  reducedMotionFallback: boolean;
}

export interface VideoInvitationPreviewConfig {
  enabled: boolean;
  sceneDurationSec: number;
  transitionEffect: 'crossfade' | 'palace-slide' | 'zoom-ken-burns';
  musicTrackId:
    | 'none'
    | 'shehnai-dawn'
    | 'sitar-serenade'
    | 'santoor-blessing'
    | 'flute-vrindavan';
  loopPreview: boolean;
  mp4ExportAvailable: false;
}

export interface InvitationVersionSnapshot {
  snapshotId: string;
  label: string;
  savedAtIso: string;
  templateId: WeddingCardTemplateId;
  formatId: WeddingCardFormatId;
  cardMode: 'single-page' | 'multi-page';
  status: 'draft' | 'published' | 'archived';
  coupleNamesDisplay: string;
  invitationWording: string;
  backgroundColor: string;
  primaryTextColor: string;
  accentGoldColor: string;
  fontStyle: CardFontStyleId;
  eventsCount: number;
  pagesCount: number;
}

export interface ThankYouCardConfig {
  modeEnabled: boolean;
  language: 'en' | 'hi' | 'bilingual';
  giftClassification:
    | 'direct_shagun'
    | 'gift_wishlist'
    | 'cash_gift'
    | 'physical_gift'
    | 'attendee';
  recipientName: string;
  giftContextLabel: string;
  customThankYouMessage: string;
  linkedContributionId?: string;
  containsFinancialDetails: false;
}

export interface LinkedThemeSyncMeta {
  themeId: string;
  themeName: string;
  syncedAtIso: string;
}

export interface WeddingCardTemplateSpec {
  id: WeddingCardTemplateId;
  name: string;
  category: 'Royal & Traditional' | 'Minimal & Editorial' | 'Floral & Pastel' | 'Heritage & Festive';
  templateCategoryGroup?: WeddingCardTemplateCategoryGroup;
  tier: 'Included Free' | 'Future Premium Preview';
  tierCategory?: TemplateTierCategory;
  minTierOrder?: number;
  templateVersion?: number;
  recommendedCategories?: string[];
  defaultAnimationEffect?: InvitationAnimationEffectId;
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
    templateCategoryGroup: 'traditional_indian',
    tier: 'Included Free',
    tierCategory: 'standard',
    minTierOrder: 0,
    templateVersion: 1,
    recommendedCategories: ['wedding', 'engagement', 'religious_celebration'],
    defaultAnimationEffect: 'royal-curtain',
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
    templateCategoryGroup: 'modern_minimal',
    tier: 'Included Free',
    tierCategory: 'standard',
    minTierOrder: 0,
    templateVersion: 1,
    recommendedCategories: ['wedding', 'housewarming', 'anniversary', 'religious_celebration'],
    defaultAnimationEffect: 'liquid-silk',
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
    templateCategoryGroup: 'floral_pastel',
    tier: 'Included Free',
    tierCategory: 'standard',
    minTierOrder: 1,
    templateVersion: 1,
    recommendedCategories: ['engagement', 'wedding', 'baby_shower', 'birthday'],
    defaultAnimationEffect: 'floral-reveal',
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
    templateCategoryGroup: 'floral_pastel',
    tier: 'Included Free',
    tierCategory: 'standard',
    minTierOrder: 1,
    templateVersion: 1,
    recommendedCategories: ['housewarming', 'wedding', 'naming_ceremony', 'engagement'],
    defaultAnimationEffect: 'floating-petals',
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
    templateCategoryGroup: 'luxury',
    tier: 'Included Free',
    tierCategory: 'standard',
    minTierOrder: 1,
    templateVersion: 1,
    recommendedCategories: ['wedding', 'anniversary', 'farewell', 'graduation'],
    defaultAnimationEffect: 'golden-particles',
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
    templateCategoryGroup: 'traditional_indian',
    tier: 'Included Free',
    tierCategory: 'standard',
    minTierOrder: 2,
    templateVersion: 1,
    recommendedCategories: ['wedding', 'housewarming', 'religious_celebration'],
    defaultAnimationEffect: 'palace-door',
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
    templateCategoryGroup: 'modern_minimal',
    tier: 'Included Free',
    tierCategory: 'standard',
    minTierOrder: 2,
    templateVersion: 1,
    recommendedCategories: ['engagement', 'graduation', 'business_inauguration', 'farewell'],
    defaultAnimationEffect: 'typography-reveal',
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
    templateCategoryGroup: 'luxury',
    tier: 'Included Free',
    tierCategory: 'standard',
    minTierOrder: 2,
    templateVersion: 1,
    recommendedCategories: ['birthday', 'anniversary', 'retirement', 'wedding'],
    defaultAnimationEffect: 'envelope-opening',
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
    templateCategoryGroup: 'floral_pastel',
    tier: 'Included Free',
    tierCategory: 'standard',
    minTierOrder: 2,
    templateVersion: 1,
    recommendedCategories: ['birthday', 'naming_ceremony', 'baby_shower', 'engagement'],
    defaultAnimationEffect: 'floral-reveal',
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
    templateCategoryGroup: 'traditional_indian',
    tier: 'Included Free',
    tierCategory: 'standard',
    minTierOrder: 2,
    templateVersion: 1,
    recommendedCategories: ['wedding', 'housewarming', 'religious_celebration', 'naming_ceremony'],
    defaultAnimationEffect: 'floating-petals',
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
  // Templates 11–15: Unlocked at Utsav (Tier 3)
  {
    id: 'banarasi-zari-crimson',
    name: 'Banarasi Zari Crimson & Silk',
    category: 'Royal & Traditional',
    templateCategoryGroup: 'traditional_indian',
    tier: 'Included Free',
    tierCategory: 'premium',
    minTierOrder: 3,
    templateVersion: 1,
    recommendedCategories: ['wedding', 'anniversary', 'religious_celebration'],
    defaultAnimationEffect: 'royal-curtain',
    isEnabled: true,
    orderIndex: 11,
    popularityCount: 162,
    description: 'Woven Varanasi zari brocade crimson paired with brushed temple gold frames and auspicious Devanagari typography.',
    thumbnailUrl: SHAGUNLY_IMAGES.demoCouple,
    backgroundColor: '#691220',
    secondaryBgColor: '#4C0A15',
    primaryTextColor: '#FFF8EB',
    secondaryTextColor: '#F9DEC0',
    accentGoldColor: '#E6B34B',
    urlTextColor: '#4C0A15',
    fontStyle: 'devanagari-classic',
    ornamentStyle: 'royal-kalash',
    borderStyle: 'mughlai-arch',
    layoutVariant: 'regal-arch-center',
  },
  {
    id: 'jaipur-jharokha-vermilion',
    name: 'Jaipur Jharokha Terracotta',
    category: 'Heritage & Festive',
    templateCategoryGroup: 'traditional_indian',
    tier: 'Included Free',
    tierCategory: 'premium',
    minTierOrder: 3,
    templateVersion: 1,
    recommendedCategories: ['wedding', 'engagement', 'housewarming'],
    defaultAnimationEffect: 'palace-door',
    isEnabled: true,
    orderIndex: 12,
    popularityCount: 149,
    description: 'Pink-city terracotta courtyard tones framed with hand-carved sandstone pillars and antique brass linework.',
    thumbnailUrl: SHAGUNLY_IMAGES.themePalace,
    backgroundColor: '#FFF1E8',
    secondaryBgColor: '#FCD9C5',
    primaryTextColor: '#8B261D',
    secondaryTextColor: '#4A1B14',
    accentGoldColor: '#B45309',
    urlTextColor: '#FFF8F1',
    fontStyle: 'cormorant-serif',
    ornamentStyle: 'palace-jharokha',
    borderStyle: 'palace-pillars',
    layoutVariant: 'palace-skyline-banner',
  },
  {
    id: 'mogra-jasmine-mint',
    name: 'Mogra Jasmine & Mint Ivory',
    category: 'Floral & Pastel',
    templateCategoryGroup: 'floral_pastel',
    tier: 'Included Free',
    tierCategory: 'premium',
    minTierOrder: 3,
    templateVersion: 1,
    recommendedCategories: ['naming_ceremony', 'baby_shower', 'engagement'],
    defaultAnimationEffect: 'floral-reveal',
    isEnabled: true,
    orderIndex: 13,
    popularityCount: 138,
    description: 'Fresh courtyard mogra jasmine cream accented with pistachio mint leaves and soft gold botanical sprigs.',
    thumbnailUrl: SHAGUNLY_IMAGES.heroWedding,
    backgroundColor: '#F0FDF7',
    secondaryBgColor: '#D6F6E7',
    primaryTextColor: '#14532D',
    secondaryTextColor: '#1E3A2F',
    accentGoldColor: '#B89A5E',
    urlTextColor: '#FFFFFF',
    fontStyle: 'classic-imperial',
    ornamentStyle: 'botanical-vine',
    borderStyle: 'floral-corner',
    layoutVariant: 'floral-crest-oval',
  },
  {
    id: 'noir-ivory-editorial',
    name: 'Noir & Ivory Couture Edit',
    category: 'Minimal & Editorial',
    templateCategoryGroup: 'modern_minimal',
    tier: 'Included Free',
    tierCategory: 'premium',
    minTierOrder: 3,
    templateVersion: 1,
    recommendedCategories: ['wedding', 'anniversary', 'graduation', 'business_inauguration'],
    defaultAnimationEffect: 'typography-reveal',
    isEnabled: true,
    orderIndex: 14,
    popularityCount: 144,
    description: 'Architectural charcoal-obsidian ink on warm linen ivory with asymmetric Swiss editorial typography.',
    thumbnailUrl: SHAGUNLY_IMAGES.demoCouple,
    backgroundColor: '#FAF8F5',
    secondaryBgColor: '#EFECE6',
    primaryTextColor: '#18181B',
    secondaryTextColor: '#3F3F46',
    accentGoldColor: '#A16207',
    urlTextColor: '#FFFFFF',
    fontStyle: 'modern-editorial',
    ornamentStyle: 'clean-hairline',
    borderStyle: 'minimal-inset',
    layoutVariant: 'modern-asymmetric',
  },
  {
    id: 'birthday-confetti-sunburst',
    name: 'Sunburst Milestone Celebration',
    category: 'Heritage & Festive',
    templateCategoryGroup: 'celebration_specific',
    tier: 'Included Free',
    tierCategory: 'premium',
    minTierOrder: 3,
    templateVersion: 1,
    recommendedCategories: ['birthday', 'graduation', 'farewell', 'custom_celebration'],
    defaultAnimationEffect: 'envelope-opening',
    isEnabled: true,
    orderIndex: 15,
    popularityCount: 127,
    description: 'Vibrant celebratory sunburst coral and amber gold layout tailored for milestone birthdays, graduations, and farewells.',
    thumbnailUrl: SHAGUNLY_IMAGES.heroWedding,
    backgroundColor: '#FFF5EB',
    secondaryBgColor: '#FFE0C2',
    primaryTextColor: '#9A3412',
    secondaryTextColor: '#431407',
    accentGoldColor: '#D97706',
    urlTextColor: '#FFFBF5',
    fontStyle: 'modern-editorial',
    ornamentStyle: 'art-deco-crest',
    borderStyle: 'champagne-bevel',
    layoutVariant: 'editorial-couture',
  },
  // Templates 16–20: Unlocked at Maharaja (Tier 4)
  {
    id: 'south-temple-silk',
    name: 'Kanjeevaram Temple Gold',
    category: 'Royal & Traditional',
    templateCategoryGroup: 'traditional_indian',
    tier: 'Included Free',
    tierCategory: 'premium',
    minTierOrder: 4,
    templateVersion: 1,
    recommendedCategories: ['wedding', 'religious_celebration', 'housewarming'],
    defaultAnimationEffect: 'palace-door',
    isEnabled: true,
    orderIndex: 16,
    popularityCount: 156,
    description: 'Classic Kanjeevaram peacock-teal and temple korvai gold border celebrating auspicious South & Pan-Indian rituals.',
    thumbnailUrl: SHAGUNLY_IMAGES.themePalace,
    backgroundColor: '#0F3D3E',
    secondaryBgColor: '#092B2C',
    primaryTextColor: '#FFFDF7',
    secondaryTextColor: '#D1FAE5',
    accentGoldColor: '#F59E0B',
    urlTextColor: '#092B2C',
    fontStyle: 'devanagari-classic',
    ornamentStyle: 'festive-toran',
    borderStyle: 'traditional-festive',
    layoutVariant: 'festive-toran-pillars',
  },
  {
    id: 'terracotta-architect',
    name: 'Terracotta Atelier Minimal',
    category: 'Minimal & Editorial',
    templateCategoryGroup: 'modern_minimal',
    tier: 'Included Free',
    tierCategory: 'premium',
    minTierOrder: 4,
    templateVersion: 1,
    recommendedCategories: ['housewarming', 'business_inauguration', 'retirement'],
    defaultAnimationEffect: 'typography-reveal',
    isEnabled: true,
    orderIndex: 17,
    popularityCount: 112,
    description: 'Earthy baked clay terracotta and limestone chalk minimalism with structured ceremony cards.',
    thumbnailUrl: SHAGUNLY_IMAGES.demoCouple,
    backgroundColor: '#FCF6F1',
    secondaryBgColor: '#F4E3D6',
    primaryTextColor: '#7C2D12',
    secondaryTextColor: '#44403C',
    accentGoldColor: '#B45309',
    urlTextColor: '#FFFFFF',
    fontStyle: 'modern-editorial',
    ornamentStyle: 'clean-hairline',
    borderStyle: 'double-hairline',
    layoutVariant: 'modern-asymmetric',
  },
  {
    id: 'peach-marigold-meadow',
    name: 'Peach Blossom & Marigold',
    category: 'Floral & Pastel',
    templateCategoryGroup: 'floral_pastel',
    tier: 'Included Free',
    tierCategory: 'premium',
    minTierOrder: 4,
    templateVersion: 1,
    recommendedCategories: ['wedding', 'engagement', 'baby_shower'],
    defaultAnimationEffect: 'floating-petals',
    isEnabled: true,
    orderIndex: 18,
    popularityCount: 121,
    description: 'Sun-washed apricot peach petals with hand-painted lotus borders and graceful editorial serif names.',
    thumbnailUrl: SHAGUNLY_IMAGES.heroWedding,
    backgroundColor: '#FFF0EA',
    secondaryBgColor: '#FFDCD0',
    primaryTextColor: '#9F1239',
    secondaryTextColor: '#4C1D24',
    accentGoldColor: '#D97706',
    urlTextColor: '#FFFFFF',
    fontStyle: 'cormorant-serif',
    ornamentStyle: 'pastel-blossom',
    borderStyle: 'scalloped-pastel',
    layoutVariant: 'pastel-scallop-medallion',
  },
  {
    id: 'emerald-kundan-velvet',
    name: 'Emerald Kundan Velvet',
    category: 'Royal & Traditional',
    templateCategoryGroup: 'luxury',
    tier: 'Included Free',
    tierCategory: 'premium',
    minTierOrder: 4,
    templateVersion: 1,
    recommendedCategories: ['wedding', 'engagement', 'anniversary'],
    defaultAnimationEffect: 'golden-particles',
    isEnabled: true,
    orderIndex: 19,
    popularityCount: 168,
    description: 'Deep jewel forest emerald velvet surface lit by fine kundan gold filigree and palace crest proportions.',
    thumbnailUrl: SHAGUNLY_IMAGES.themePalace,
    backgroundColor: '#0E3124',
    secondaryBgColor: '#072017',
    primaryTextColor: '#FFFDF5',
    secondaryTextColor: '#D1FAE5',
    accentGoldColor: '#EAB308',
    urlTextColor: '#072017',
    fontStyle: 'classic-imperial',
    ornamentStyle: 'celestial-mandala',
    borderStyle: 'mughlai-arch',
    layoutVariant: 'celestial-mandala-dark',
  },
  {
    id: 'griha-pravesh-kalash',
    name: 'Mangal Kalash Griha Pravesh',
    category: 'Heritage & Festive',
    templateCategoryGroup: 'celebration_specific',
    tier: 'Included Free',
    tierCategory: 'premium',
    minTierOrder: 4,
    templateVersion: 1,
    recommendedCategories: ['housewarming', 'religious_celebration', 'naming_ceremony'],
    defaultAnimationEffect: 'floral-reveal',
    isEnabled: true,
    orderIndex: 20,
    popularityCount: 134,
    description: 'Auspicious mango-leaf toran, sacred kalash motifs, and warm sandalwood cream designed for Griha Pravesh & Pujas.',
    thumbnailUrl: SHAGUNLY_IMAGES.heroWedding,
    backgroundColor: '#FFF9EC',
    secondaryBgColor: '#FDECC8',
    primaryTextColor: '#881337',
    secondaryTextColor: '#422006',
    accentGoldColor: '#CA8A04',
    urlTextColor: '#FFFFFF',
    fontStyle: 'devanagari-classic',
    ornamentStyle: 'royal-kalash',
    borderStyle: 'traditional-festive',
    layoutVariant: 'festive-toran-pillars',
  },
  // Templates 21–30: Unlocked at Rajsi (Tier 5) -> Completes all 30 Standard & Premium Templates
  {
    id: 'monochrome-crest',
    name: 'Platinum Slate & Parchment',
    category: 'Minimal & Editorial',
    templateCategoryGroup: 'modern_minimal',
    tier: 'Included Free',
    tierCategory: 'premium',
    minTierOrder: 5,
    templateVersion: 1,
    recommendedCategories: ['retirement', 'graduation', 'business_inauguration', 'farewell'],
    defaultAnimationEffect: 'soft-fade',
    isEnabled: true,
    orderIndex: 21,
    popularityCount: 92,
    description: 'Distinguished slate-charcoal monochrome monogram on archival cotton parchment for formal milestones.',
    thumbnailUrl: SHAGUNLY_IMAGES.demoCouple,
    backgroundColor: '#F8FAFC',
    secondaryBgColor: '#E2E8F0',
    primaryTextColor: '#0F172A',
    secondaryTextColor: '#334155',
    accentGoldColor: '#B89A5E',
    urlTextColor: '#FFFFFF',
    fontStyle: 'modern-editorial',
    ornamentStyle: 'clean-hairline',
    borderStyle: 'double-hairline',
    layoutVariant: 'minimal-double-frame',
  },
  {
    id: 'ivory-linen-serif',
    name: 'Alabaster Linen Monogram',
    category: 'Minimal & Editorial',
    templateCategoryGroup: 'modern_minimal',
    tier: 'Included Free',
    tierCategory: 'premium',
    minTierOrder: 5,
    templateVersion: 1,
    recommendedCategories: ['wedding', 'anniversary', 'engagement'],
    defaultAnimationEffect: 'envelope-opening',
    isEnabled: true,
    orderIndex: 22,
    popularityCount: 105,
    description: 'Understated warm alabaster cotton texture with tailored serif hierarchy and clean gilded divider rules.',
    thumbnailUrl: SHAGUNLY_IMAGES.demoCouple,
    backgroundColor: '#FAF6F0',
    secondaryBgColor: '#EFE7DA',
    primaryTextColor: '#4A2C2A',
    secondaryTextColor: '#57534E',
    accentGoldColor: '#A17C43',
    urlTextColor: '#FFFFFF',
    fontStyle: 'cormorant-serif',
    ornamentStyle: 'minimal-lotus',
    borderStyle: 'minimal-inset',
    layoutVariant: 'minimal-double-frame',
  },
  {
    id: 'blush-peony-garden',
    name: 'Blush Peony Courtyard',
    category: 'Floral & Pastel',
    templateCategoryGroup: 'floral_pastel',
    tier: 'Included Free',
    tierCategory: 'premium',
    minTierOrder: 5,
    templateVersion: 1,
    recommendedCategories: ['wedding', 'engagement', 'baby_shower', 'anniversary'],
    defaultAnimationEffect: 'floating-petals',
    isEnabled: true,
    orderIndex: 23,
    popularityCount: 118,
    description: 'Romantic garden peony blush and antique dusty rose framed with botanical vines and circular crest.',
    thumbnailUrl: SHAGUNLY_IMAGES.heroWedding,
    backgroundColor: '#FFF1F3',
    secondaryBgColor: '#FFE0E6',
    primaryTextColor: '#881337',
    secondaryTextColor: '#500724',
    accentGoldColor: '#B89A5E',
    urlTextColor: '#FFFFFF',
    fontStyle: 'classic-imperial',
    ornamentStyle: 'floral-garland',
    borderStyle: 'floral-corner',
    layoutVariant: 'floral-crest-oval',
  },
  {
    id: 'pearl-zardozi-champagne',
    name: 'Pearl Zardozi Champagne',
    category: 'Royal & Traditional',
    templateCategoryGroup: 'luxury',
    tier: 'Included Free',
    tierCategory: 'premium',
    minTierOrder: 5,
    templateVersion: 1,
    recommendedCategories: ['wedding', 'anniversary', 'engagement'],
    defaultAnimationEffect: 'royal-curtain',
    isEnabled: true,
    orderIndex: 24,
    popularityCount: 152,
    description: 'Lustrous ivory pearl satin infused with delicate zardozi champagne borders and regal burgundy typography.',
    thumbnailUrl: SHAGUNLY_IMAGES.demoCouple,
    backgroundColor: '#FBF7EE',
    secondaryBgColor: '#F2E7D2',
    primaryTextColor: '#6D1D33',
    secondaryTextColor: '#3F2E28',
    accentGoldColor: '#B8893A',
    urlTextColor: '#FFFFFF',
    fontStyle: 'cormorant-serif',
    ornamentStyle: 'art-deco-crest',
    borderStyle: 'champagne-bevel',
    layoutVariant: 'editorial-couture',
  },
  {
    id: 'midnight-amethyst-gold',
    name: 'Midnight Amethyst & Gold',
    category: 'Royal & Traditional',
    templateCategoryGroup: 'luxury',
    tier: 'Included Free',
    tierCategory: 'premium',
    minTierOrder: 5,
    templateVersion: 1,
    recommendedCategories: ['wedding', 'anniversary', 'farewell'],
    defaultAnimationEffect: 'golden-particles',
    isEnabled: true,
    orderIndex: 25,
    popularityCount: 129,
    description: 'Evening cocktail plum-amethyst backdrop illuminated with champagne gold corner mandalas for gala nights.',
    thumbnailUrl: SHAGUNLY_IMAGES.themePalace,
    backgroundColor: '#2A123D',
    secondaryBgColor: '#1B0A29',
    primaryTextColor: '#FFFDF7',
    secondaryTextColor: '#E9D5FF',
    accentGoldColor: '#F4C44E',
    urlTextColor: '#1B0A29',
    fontStyle: 'classic-imperial',
    ornamentStyle: 'celestial-mandala',
    borderStyle: 'mandala-corner',
    layoutVariant: 'celestial-mandala-dark',
  },
  {
    id: 'obsidian-rajwada-crest',
    name: 'Obsidian Rajwada Foil',
    category: 'Royal & Traditional',
    templateCategoryGroup: 'luxury',
    tier: 'Included Free',
    tierCategory: 'premium',
    minTierOrder: 5,
    templateVersion: 1,
    recommendedCategories: ['wedding', 'business_inauguration', 'anniversary'],
    defaultAnimationEffect: 'palace-door',
    isEnabled: true,
    orderIndex: 26,
    popularityCount: 141,
    description: 'Dramatic black-onyx evening invitation styled with luminous 24K gold arch foil for grand receptions.',
    thumbnailUrl: SHAGUNLY_IMAGES.themePalace,
    backgroundColor: '#171316',
    secondaryBgColor: '#262024',
    primaryTextColor: '#FAF5EB',
    secondaryTextColor: '#E4D5C3',
    accentGoldColor: '#EAB308',
    urlTextColor: '#171316',
    fontStyle: 'cormorant-serif',
    ornamentStyle: 'art-deco-crest',
    borderStyle: 'champagne-bevel',
    layoutVariant: 'celestial-mandala-dark',
  },
  {
    id: 'ruby-velvet-atelier',
    name: 'Ruby Velvet Darbar',
    category: 'Royal & Traditional',
    templateCategoryGroup: 'luxury',
    tier: 'Included Free',
    tierCategory: 'premium',
    minTierOrder: 5,
    templateVersion: 1,
    recommendedCategories: ['wedding', 'engagement', 'anniversary'],
    defaultAnimationEffect: 'royal-curtain',
    isEnabled: true,
    orderIndex: 27,
    popularityCount: 133,
    description: 'Velvety ruby garnet surface with sculpted gold jharokha crest and ceremonial banquet schedule framing.',
    thumbnailUrl: SHAGUNLY_IMAGES.demoCouple,
    backgroundColor: '#5B1124',
    secondaryBgColor: '#3F0917',
    primaryTextColor: '#FFF9F2',
    secondaryTextColor: '#FDE2D4',
    accentGoldColor: '#F5B82E',
    urlTextColor: '#3F0917',
    fontStyle: 'classic-imperial',
    ornamentStyle: 'royal-kalash',
    borderStyle: 'mughlai-arch',
    layoutVariant: 'regal-arch-center',
  },
  {
    id: 'anniversary-ruby-milestone',
    name: 'Silver & Ruby Milestone Waltz',
    category: 'Heritage & Festive',
    templateCategoryGroup: 'celebration_specific',
    tier: 'Included Free',
    tierCategory: 'premium',
    minTierOrder: 5,
    templateVersion: 1,
    recommendedCategories: ['anniversary', 'retirement', 'wedding'],
    defaultAnimationEffect: 'envelope-opening',
    isEnabled: true,
    orderIndex: 28,
    popularityCount: 98,
    description: 'Honours 25th, 40th, and 50th milestones with heirloom wine tones, refined silver-gold rules, and blessing note.',
    thumbnailUrl: SHAGUNLY_IMAGES.demoCouple,
    backgroundColor: '#FDF6F7',
    secondaryBgColor: '#F6E4E7',
    primaryTextColor: '#782F40',
    secondaryTextColor: '#3F2A2E',
    accentGoldColor: '#B89A5E',
    urlTextColor: '#FFFFFF',
    fontStyle: 'cormorant-serif',
    ornamentStyle: 'art-deco-crest',
    borderStyle: 'double-hairline',
    layoutVariant: 'editorial-couture',
  },
  {
    id: 'naming-moonbeam-cradle',
    name: 'Chandamama Moonbeam Blessings',
    category: 'Floral & Pastel',
    templateCategoryGroup: 'celebration_specific',
    tier: 'Included Free',
    tierCategory: 'premium',
    minTierOrder: 5,
    templateVersion: 1,
    recommendedCategories: ['naming_ceremony', 'baby_shower', 'birthday'],
    defaultAnimationEffect: 'floating-petals',
    isEnabled: true,
    orderIndex: 29,
    popularityCount: 109,
    description: 'Serene sky-mist blue and silver-gold moonbeam accents crafted gently for Naamkaran & Godh Bharai blessings.',
    thumbnailUrl: SHAGUNLY_IMAGES.heroWedding,
    backgroundColor: '#EFF6FF',
    secondaryBgColor: '#DBEAFE',
    primaryTextColor: '#1E3A8A',
    secondaryTextColor: '#1E293B',
    accentGoldColor: '#D97706',
    urlTextColor: '#FFFFFF',
    fontStyle: 'classic-imperial',
    ornamentStyle: 'pastel-blossom',
    borderStyle: 'scalloped-pastel',
    layoutVariant: 'pastel-scallop-medallion',
  },
  {
    id: 'inauguration-corporate-gold',
    name: 'Shubharambh Ribbon & Crest',
    category: 'Minimal & Editorial',
    templateCategoryGroup: 'celebration_specific',
    tier: 'Included Free',
    tierCategory: 'premium',
    minTierOrder: 5,
    templateVersion: 1,
    recommendedCategories: ['business_inauguration', 'graduation', 'retirement', 'custom_celebration'],
    defaultAnimationEffect: 'typography-reveal',
    isEnabled: true,
    orderIndex: 30,
    popularityCount: 87,
    description: 'Crisp ceremonial ivory and forest-bronze executive crest crafted for Business Inaugurations, Convocations, and Retirements.',
    thumbnailUrl: SHAGUNLY_IMAGES.themePalace,
    backgroundColor: '#F9F8F4',
    secondaryBgColor: '#EAE6DB',
    primaryTextColor: '#1F3A2E',
    secondaryTextColor: '#292524',
    accentGoldColor: '#B89A5E',
    urlTextColor: '#FFFFFF',
    fontStyle: 'modern-editorial',
    ornamentStyle: 'clean-hairline',
    borderStyle: 'champagne-bevel',
    layoutVariant: 'modern-asymmetric',
  },
  // Templates 31–33: Exclusive Luxury Shahi Collection (Tier 6 or ₹149 Exclusive Add-On)
  {
    id: 'imperial-palace',
    name: 'Imperial Palace — Shahi Edition',
    category: 'Royal & Traditional',
    templateCategoryGroup: 'exclusive_shahi',
    tier: 'Future Premium Preview',
    tierCategory: 'exclusive',
    minTierOrder: 6,
    templateVersion: 1,
    recommendedCategories: ['wedding', 'anniversary', 'engagement'],
    defaultAnimationEffect: 'palace-door',
    isEnabled: true,
    orderIndex: 31,
    popularityCount: 215,
    description: 'Exclusive Shahi couture invitation featuring palace jharokha filigree, antique royal maroon silk, and 24K gold foil.',
    thumbnailUrl: SHAGUNLY_IMAGES.themePalace,
    backgroundColor: '#4A0E1B',
    secondaryBgColor: '#310711',
    primaryTextColor: '#FFF9EE',
    secondaryTextColor: '#F3DFC1',
    accentGoldColor: '#D4AF37',
    urlTextColor: '#310711',
    fontStyle: 'cormorant-serif',
    ornamentStyle: 'palace-jharokha',
    borderStyle: 'mughlai-arch',
    layoutVariant: 'palace-skyline-banner',
  },
  {
    id: 'maharani-collection',
    name: 'Maharani Collection — Shahi Couture',
    category: 'Royal & Traditional',
    templateCategoryGroup: 'exclusive_shahi',
    tier: 'Future Premium Preview',
    tierCategory: 'exclusive',
    minTierOrder: 6,
    templateVersion: 1,
    recommendedCategories: ['wedding', 'engagement', 'baby_shower'],
    defaultAnimationEffect: 'royal-curtain',
    isEnabled: true,
    orderIndex: 32,
    popularityCount: 198,
    description: 'Exclusive Shahi Udaipur ivory silk and gilded kundan rosework designed for royal heritage multi-day celebrations.',
    thumbnailUrl: SHAGUNLY_IMAGES.heroWedding,
    backgroundColor: '#FDF8EE',
    secondaryBgColor: '#F6E8CC',
    primaryTextColor: '#6E1426',
    secondaryTextColor: '#3D231A',
    accentGoldColor: '#C59B27',
    urlTextColor: '#FFFFFF',
    fontStyle: 'classic-imperial',
    ornamentStyle: 'royal-kalash',
    borderStyle: 'palace-pillars',
    layoutVariant: 'editorial-couture',
  },
  {
    id: 'eternal-royalty',
    name: 'Eternal Royalty — Sovereign Midnight',
    category: 'Royal & Traditional',
    templateCategoryGroup: 'exclusive_shahi',
    tier: 'Future Premium Preview',
    tierCategory: 'exclusive',
    minTierOrder: 6,
    templateVersion: 1,
    recommendedCategories: ['wedding', 'anniversary', 'business_inauguration'],
    defaultAnimationEffect: 'liquid-aura',
    isEnabled: true,
    orderIndex: 33,
    popularityCount: 189,
    description: 'Exclusive Shahi sovereign midnight indigo & burnished champagne gold arch crest with luminous foil accents.',
    thumbnailUrl: SHAGUNLY_IMAGES.themePalace,
    backgroundColor: '#0E172E',
    secondaryBgColor: '#080E1E',
    primaryTextColor: '#FFFDF7',
    secondaryTextColor: '#E2D6B8',
    accentGoldColor: '#EAB308',
    urlTextColor: '#080E1E',
    fontStyle: 'cormorant-serif',
    ornamentStyle: 'celestial-mandala',
    borderStyle: 'mandala-corner',
    layoutVariant: 'celestial-mandala-dark',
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
    name: 'Multi-Page Digital Deck (3 to 8 Pages · 9:16)',
    dimensionsLabel: 'Up to 8 Pages · 1080 × 1920 px',
    widthPx: 1080,
    heightPx: 1920,
    aspectRatioCss: '9 / 16',
    description: 'Interactive multi-page deck with cover welcome, individual ceremony pages (Haldi, Mehendi, Sangeet, Wedding, Reception), Shagun QR, and RSVP & Directions.',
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
  status: 'draft' | 'published' | 'archived';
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
  // Phase 8: Advanced Studio Extensions (all optional for full backward compatibility)
  layers?: InvitationCardLayer[];
  multiPages?: InvitationCardPage[];
  animationConfig?: InvitationAnimationConfig;
  videoPreviewConfig?: VideoInvitationPreviewConfig;
  qrTargetMode?: InvitationQrTargetMode;
  venueMapUrl?: string;
  customStickerUrl?: string;
  hideShagunShriBranding?: boolean;
  savedVersions?: InvitationVersionSnapshot[];
  archivedAtIso?: string;
  thankYouCardConfig?: ThankYouCardConfig;
  linkedThemeSyncMeta?: LinkedThemeSyncMeta;
  guestShareClickCount?: number;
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
