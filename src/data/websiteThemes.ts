/**
 * ShagunShri V2.0 — Phase 4: 23 Original Celebration Website Themes Catalog
 *
 * - 20 Standard & Premium Themes (tiers 0..5, backward-compatible IDs preserved)
 * - 3 Exclusive Shahi Couture Themes (maharani-palace, imperial-gold, eternal-elegance)
 * - Total: 23 original curated Indian & contemporary celebration themes
 */
import type { CelebrationCategorySlug } from './membershipArchitecture';
import type { CoverLayoutStyle, FontPairingStyle } from './shagunlyData';

const SHAGUNLY_IMAGES = {
  heroWedding: '/src/assets/images/shagunly_hero_wedding_1795844178760.jpg',
  demoCouple: '/src/assets/images/shagunly_demo_couple_1795844179111.jpg',
  goalHoneymoon: '/src/assets/images/shagunly_goal_honeymoon_1795844181425.jpg',
  goalHome: '/src/assets/images/shagunly_goal_home_1795844181424.jpg',
  goalCulinary: '/src/assets/images/shagunly_goal_culinary_1795844185082.jpg',
  themePalace: '/src/assets/images/shagunly_theme_palace_1795844182728.jpg',
};

export type WebsiteCoverLayoutId =
  | CoverLayoutStyle
  | 'palace-courtyard'
  | 'asymmetric-gallery'
  | 'royal-scroll';

export type WebsiteFontPairingId =
  | FontPairingStyle
  | 'playfair-dm'
  | 'fraunces-manrope'
  | 'bodoni-jakarta'
  | 'lora-poppins';

export type WebsiteAnimationId =
  | 'none'
  | 'fade-in'
  | 'gentle-slide'
  | 'soft-reveal'
  | 'liquid-silk'
  | 'liquid-gold-shimmer'
  | 'liquid-aura'
  | 'floral-entrance'
  | 'floating-elements'
  | 'royal-curtain'
  | 'palace-arch'
  | 'golden-particles'
  | 'layered-entrance'
  | 'festive-confetti'
  | 'luxury-opening'
  | 'cinematic-palace'
  | 'premium-layered';

export type WebsiteBackgroundPresetId =
  | 'clean-ivory'
  | 'silk-grain'
  | 'zari-weave'
  | 'lotus-watermark'
  | 'mandala-border'
  | 'botanical-vine'
  | 'starlit-velvet'
  | 'sandstone-arch';

export type WebsiteThemeTierCategory = 'standard' | 'premium' | 'exclusive';

export interface WebsiteThemeExtendedSpec {
  id: string;
  name: string;
  tier: 'Included Free' | 'Future Premium Preview';
  tierCategory: WebsiteThemeTierCategory;
  minTierOrder: number; // 0=Shubh, 1=Samriddhi, 2=Saubhagya, 3=Utsav, 4=Maharaja, 5=Rajsi, 6=Shahi
  requiredAddOnId?: string;
  version: number;
  orderIndex: number;
  isEnabled: boolean;
  tagline: string;
  description: string;
  canvasBg: string;
  surfaceBg: string;
  primaryColor: string;
  accentColor: string;
  secondaryAccentColor: string;
  heroBannerGradient: string;
  badgeBg: string;
  festiveMoodTag: string;
  isDarkTheme?: boolean;
  textColor: string;
  borderColor: string;
  previewImage: string;
  typographyNote: string;
  defaultCoverLayout: WebsiteCoverLayoutId;
  defaultFontPairing: WebsiteFontPairingId;
  defaultAnimationId: WebsiteAnimationId;
  defaultBackgroundPreset: WebsiteBackgroundPresetId;
  ornamentStyle:
    | 'heritage-jharokha'
    | 'minimal-hairline'
    | 'floral-lotus'
    | 'botanical-sage'
    | 'champagne-monogram'
    | 'marigold-toran'
    | 'celestial-sangeet'
    | 'peacock-mehendi';
  allowedCategories: CelebrationCategorySlug[];
}

const ALL_13_CATEGORIES: CelebrationCategorySlug[] = [
  'wedding',
  'engagement',
  'birthday',
  'anniversary',
  'housewarming',
  'naming_ceremony',
  'baby_shower',
  'farewell',
  'graduation',
  'retirement',
  'business_inauguration',
  'religious_celebration',
  'custom_celebration',
];

export const ALL_WEBSITE_THEMES: WebsiteThemeExtendedSpec[] = [
  // =========================================================================
  // TIER 0: SHUBH (2 Standard Starter Themes)
  // =========================================================================
  {
    id: 'royal-heritage',
    name: 'Royal Heritage',
    tier: 'Included Free',
    tierCategory: 'standard',
    minTierOrder: 0,
    version: 2,
    orderIndex: 1,
    isEnabled: true,
    tagline: 'Banarasi sindoor crimson, 24K kundan gold & Udaipur palace jharokha motifs.',
    description:
      'Inspired by lakeside sandstone palaces and Banarasi zari brocade, featuring luminous crimson-and-gold accents, warm ivory surfaces, and regal arch-framed portraits.',
    canvasBg: '#FFF6EB',
    surfaceBg: '#FFFDF9',
    primaryColor: '#9E1B32',
    accentColor: '#D99B26',
    secondaryAccentColor: '#E85D04',
    heroBannerGradient: 'linear-gradient(135deg, #FFF3E0 0%, #FFE4CC 50%, #FDE8E8 100%)',
    badgeBg: '#FCE7EB',
    festiveMoodTag: 'Regal Crimson & 24K Zari Gold',
    textColor: '#2A1216',
    borderColor: '#E8C59B',
    previewImage: SHAGUNLY_IMAGES.themePalace,
    typographyNote: 'Cormorant Garamond Display · Plus Jakarta Sans Body',
    defaultCoverLayout: 'arch-frame',
    defaultFontPairing: 'cormorant-jakarta',
    defaultAnimationId: 'liquid-silk',
    defaultBackgroundPreset: 'silk-grain',
    ornamentStyle: 'heritage-jharokha',
    allowedCategories: ALL_13_CATEGORIES,
  },
  {
    id: 'ivory-elegance',
    name: 'Ivory Elegance',
    tier: 'Included Free',
    tierCategory: 'standard',
    minTierOrder: 0,
    version: 1,
    orderIndex: 2,
    isEnabled: true,
    tagline: 'Warm sandalwood ivory, soft antique brass & serene courtyard minimalism.',
    description:
      'Timeless ivory plaster warmth paired with muted sandalwood serif typography, understated brass borders, and generous editorial whitespace.',
    canvasBg: '#FAF7F2',
    surfaceBg: '#FFFFFF',
    primaryColor: '#782F40',
    accentColor: '#B89A5E',
    secondaryAccentColor: '#8C6239',
    heroBannerGradient: 'linear-gradient(135deg, #FAF7F2 0%, #F4ECE1 60%, #EFE2D0 100%)',
    badgeBg: '#F4ECE1',
    festiveMoodTag: 'Sandalwood Ivory & Antique Brass',
    textColor: '#262626',
    borderColor: '#E4D5C3',
    previewImage: SHAGUNLY_IMAGES.demoCouple,
    typographyNote: 'Lora Literary Serif · Plus Jakarta Sans',
    defaultCoverLayout: 'editorial-split',
    defaultFontPairing: 'lora-poppins',
    defaultAnimationId: 'gentle-slide',
    defaultBackgroundPreset: 'clean-ivory',
    ornamentStyle: 'minimal-hairline',
    allowedCategories: ALL_13_CATEGORIES,
  },

  // =========================================================================
  // TIER 1: SAMRIDDHI (+3 Themes -> 5 Total)
  // =========================================================================
  {
    id: 'shubh-aarambh',
    name: 'Shubh Aarambh',
    tier: 'Included Free',
    tierCategory: 'standard',
    minTierOrder: 1,
    version: 1,
    orderIndex: 3,
    isEnabled: true,
    tagline: 'Auspicious kumkum vermilion, mango-leaf green & sacred brass diya glow.',
    description:
      'Crafted for auspicious new beginnings—weddings, Griha Pravesh, business inaugurations, and pujas—with sacred mango-toran geometry and vibrant kumkum highlights.',
    canvasBg: '#FFF8F0',
    surfaceBg: '#FFFFFF',
    primaryColor: '#B91C1C',
    accentColor: '#D97706',
    secondaryAccentColor: '#15803D',
    heroBannerGradient: 'linear-gradient(135deg, #FEF2F2 0%, #FFF7ED 55%, #ECFDF5 100%)',
    badgeBg: '#FEE2E2',
    festiveMoodTag: 'Kumkum Red & Mango-Leaf Brass',
    textColor: '#291512',
    borderColor: '#F3C7A8',
    previewImage: SHAGUNLY_IMAGES.heroWedding,
    typographyNote: 'Cormorant Garamond · Devanagari Friendly',
    defaultCoverLayout: 'royal-scroll',
    defaultFontPairing: 'cormorant-jakarta',
    defaultAnimationId: 'soft-reveal',
    defaultBackgroundPreset: 'mandala-border',
    ornamentStyle: 'marigold-toran',
    allowedCategories: [
      'wedding',
      'housewarming',
      'business_inauguration',
      'religious_celebration',
      'naming_ceremony',
      'custom_celebration',
    ],
  },
  {
    id: 'pastel-celebration',
    name: 'Pastel Celebration',
    tier: 'Included Free',
    tierCategory: 'standard',
    minTierOrder: 1,
    version: 1,
    orderIndex: 4,
    isEnabled: true,
    tagline: 'Blush rosewater mist, pistachio sage & delicate pearl champagne accents.',
    description:
      'Airy daytime celebration palette tailored for baby showers, naming ceremonies, garden engagements, and spring brunches.',
    canvasBg: '#FDF6F8',
    surfaceBg: '#FFFFFF',
    primaryColor: '#9D4E6D',
    accentColor: '#C59B6D',
    secondaryAccentColor: '#4D7C6F',
    heroBannerGradient: 'linear-gradient(135deg, #FCEEF2 0%, #F4F9F6 55%, #FFF8EE 100%)',
    badgeBg: '#FCEEF2',
    festiveMoodTag: 'Blush Rosewater & Pistachio Mist',
    textColor: '#2E1E24',
    borderColor: '#ECCFD9',
    previewImage: SHAGUNLY_IMAGES.goalHoneymoon,
    typographyNote: 'Fraunces Soft Display · Manrope Body',
    defaultCoverLayout: 'arch-frame',
    defaultFontPairing: 'fraunces-manrope',
    defaultAnimationId: 'floral-entrance',
    defaultBackgroundPreset: 'lotus-watermark',
    ornamentStyle: 'floral-lotus',
    allowedCategories: [
      'baby_shower',
      'naming_ceremony',
      'birthday',
      'engagement',
      'anniversary',
      'custom_celebration',
    ],
  },
  {
    id: 'modern-minimal',
    name: 'Modern Moments',
    tier: 'Included Free',
    tierCategory: 'standard',
    minTierOrder: 1,
    version: 2,
    orderIndex: 5,
    isEnabled: true,
    tagline: 'Jodhpur cobalt blue, desert terracotta & sharp architectural editorial split.',
    description:
      'Colour-forward contemporary layout inspired by Jodhpur’s blue heritage houses and desert sunset terracotta, offering high contrast and crisp geometry.',
    canvasBg: '#F0F5FF',
    surfaceBg: '#FFFFFF',
    primaryColor: '#1E3A8A',
    accentColor: '#EA580C',
    secondaryAccentColor: '#0284C7',
    heroBannerGradient: 'linear-gradient(135deg, #E0ECFF 0%, #EEF2FF 50%, #FFEDD5 100%)',
    badgeBg: '#DBEAFE',
    festiveMoodTag: 'Jodhpur Cobalt & Terracotta',
    textColor: '#111C38',
    borderColor: '#B6CCF5',
    previewImage: SHAGUNLY_IMAGES.demoCouple,
    typographyNote: 'Playfair Display · DM Sans Geometric',
    defaultCoverLayout: 'editorial-split',
    defaultFontPairing: 'playfair-dm',
    defaultAnimationId: 'gentle-slide',
    defaultBackgroundPreset: 'clean-ivory',
    ornamentStyle: 'minimal-hairline',
    allowedCategories: ALL_13_CATEGORIES,
  },

  // =========================================================================
  // TIER 2: SAUBHAGYA (+5 Themes -> 10 Total)
  // =========================================================================
  {
    id: 'haldi-marigold',
    name: 'Marigold Magic',
    tier: 'Included Free',
    tierCategory: 'standard',
    minTierOrder: 2,
    version: 2,
    orderIndex: 6,
    isEnabled: true,
    tagline: 'Joyful turmeric gold, festive genda-phool tangerine & vermilion highlights.',
    description:
      'Radiates the infectious warmth of Indian daytime Haldi, Diwali gatherings, and dhol mornings with sunlit marigold yellow and vivid tangerine.',
    canvasBg: '#FFFBEB',
    surfaceBg: '#FFFFFF',
    primaryColor: '#C2410C',
    accentColor: '#EAB308',
    secondaryAccentColor: '#E11D48',
    heroBannerGradient: 'linear-gradient(135deg, #FEF3C7 0%, #FDE68A 48%, #FFEDD5 100%)',
    badgeBg: '#FEF3C7',
    festiveMoodTag: 'Genda Phool Marigold & Turmeric',
    textColor: '#2E1909',
    borderColor: '#F5C469',
    previewImage: SHAGUNLY_IMAGES.heroWedding,
    typographyNote: 'Cormorant Garamond · Festive Toran Header',
    defaultCoverLayout: 'arch-frame',
    defaultFontPairing: 'cormorant-jakarta',
    defaultAnimationId: 'floating-elements',
    defaultBackgroundPreset: 'mandala-border',
    ornamentStyle: 'marigold-toran',
    allowedCategories: ALL_13_CATEGORIES,
  },
  {
    id: 'floral-romance',
    name: 'Rose Romance',
    tier: 'Included Free',
    tierCategory: 'standard',
    minTierOrder: 2,
    version: 2,
    orderIndex: 7,
    isEnabled: true,
    tagline: 'Radiant Jaipur rani pink, sunset coral peach & blooming lotus garlands.',
    description:
      'A celebration of Pink City courtyard pheras, anniversaries, and romantic engagements pairing saturated rani magenta with lotus line art.',
    canvasBg: '#FFF0F5',
    surfaceBg: '#FFFFFF',
    primaryColor: '#C2185B',
    accentColor: '#E67E22',
    secondaryAccentColor: '#FF5E7E',
    heroBannerGradient: 'linear-gradient(135deg, #FFE4EE 0%, #FFD6E4 50%, #FFE8D6 100%)',
    badgeBg: '#FCE4EC',
    festiveMoodTag: 'Jaipur Rani Pink & Coral Lotus',
    textColor: '#2E111D',
    borderColor: '#F4B8CE',
    previewImage: SHAGUNLY_IMAGES.heroWedding,
    typographyNote: 'Cormorant Italic · Jaipur Floral Motifs',
    defaultCoverLayout: 'arch-frame',
    defaultFontPairing: 'classic-serif',
    defaultAnimationId: 'floral-entrance',
    defaultBackgroundPreset: 'lotus-watermark',
    ornamentStyle: 'floral-lotus',
    allowedCategories: [
      'wedding',
      'engagement',
      'anniversary',
      'baby_shower',
      'birthday',
      'custom_celebration',
    ],
  },
  {
    id: 'elegant-sage',
    name: 'Garden Celebration',
    tier: 'Included Free',
    tierCategory: 'standard',
    minTierOrder: 2,
    version: 2,
    orderIndex: 8,
    isEnabled: true,
    tagline: 'Lush botanical emerald, warm brass henna gold & sunlit courtyard greens.',
    description:
      'Crafted for Mehendi afternoons, housewarmings, and outdoor estate celebrations with botanical leaves and shimmering brass highlights.',
    canvasBg: '#ECFDF5',
    surfaceBg: '#FFFFFF',
    primaryColor: '#047857',
    accentColor: '#D97706',
    secondaryAccentColor: '#0D9488',
    heroBannerGradient: 'linear-gradient(135deg, #D1FAE5 0%, #E6F9F0 50%, #FEF3C7 100%)',
    badgeBg: '#D1FAE5',
    festiveMoodTag: 'Courtyard Sage & Brass Gold',
    textColor: '#0F291E',
    borderColor: '#94D8B9',
    previewImage: SHAGUNLY_IMAGES.goalHome,
    typographyNote: 'Fraunces Display · Botanical Modern',
    defaultCoverLayout: 'editorial-split',
    defaultFontPairing: 'botanical-modern',
    defaultAnimationId: 'soft-reveal',
    defaultBackgroundPreset: 'botanical-vine',
    ornamentStyle: 'botanical-sage',
    allowedCategories: ALL_13_CATEGORIES,
  },
  {
    id: 'golden-memories',
    name: 'Golden Memories',
    tier: 'Included Free',
    tierCategory: 'standard',
    minTierOrder: 2,
    version: 1,
    orderIndex: 9,
    isEnabled: true,
    tagline: 'Burnished antique ochre, sepia espresso ink & heirloom photo-album framing.',
    description:
      'Warm nostalgia crafted for silver & golden jubilee anniversaries, retirement tributes, and milestone 50th/60th birthdays.',
    canvasBg: '#FBF5EA',
    surfaceBg: '#FFFFFF',
    primaryColor: '#854D0E',
    accentColor: '#CA8A04',
    secondaryAccentColor: '#B45309',
    heroBannerGradient: 'linear-gradient(135deg, #FEF9C3 0%, #FDE68A 40%, #FAF0DD 100%)',
    badgeBg: '#FEF3C7',
    festiveMoodTag: 'Burnished Ochre & Heirloom Sepia',
    textColor: '#2B1F0E',
    borderColor: '#E5CE9A',
    previewImage: SHAGUNLY_IMAGES.goalCulinary,
    typographyNote: 'Lora Serif · Heirloom Editorial',
    defaultCoverLayout: 'asymmetric-gallery',
    defaultFontPairing: 'lora-poppins',
    defaultAnimationId: 'fade-in',
    defaultBackgroundPreset: 'silk-grain',
    ornamentStyle: 'champagne-monogram',
    allowedCategories: [
      'anniversary',
      'retirement',
      'birthday',
      'farewell',
      'graduation',
      'wedding',
      'custom_celebration',
    ],
  },
  {
    id: 'minimal-white',
    name: 'Minimal White',
    tier: 'Included Free',
    tierCategory: 'standard',
    minTierOrder: 2,
    version: 1,
    orderIndex: 10,
    isEnabled: true,
    tagline: 'Crisp alabaster gallery white, graphite obsidian ink & quiet champagne borders.',
    description:
      'Gallery-grade minimalism allowing photographs, typography hierarchy, and bespoke ceremony schedules to breathe effortlessly.',
    canvasBg: '#FAFAFA',
    surfaceBg: '#FFFFFF',
    primaryColor: '#1F2937',
    accentColor: '#B89A5E',
    secondaryAccentColor: '#4B5563',
    heroBannerGradient: 'linear-gradient(135deg, #FFFFFF 0%, #F3F4F6 60%, #FAF7F2 100%)',
    badgeBg: '#F3F4F6',
    festiveMoodTag: 'Alabaster White & Graphite',
    textColor: '#111827',
    borderColor: '#E5E7EB',
    previewImage: SHAGUNLY_IMAGES.demoCouple,
    typographyNote: 'Bodoni Moda Display · Plus Jakarta Sans',
    defaultCoverLayout: 'editorial-split',
    defaultFontPairing: 'bodoni-jakarta',
    defaultAnimationId: 'gentle-slide',
    defaultBackgroundPreset: 'clean-ivory',
    ornamentStyle: 'minimal-hairline',
    allowedCategories: ALL_13_CATEGORIES,
  },

  // =========================================================================
  // TIER 3: UTSAV (+5 Themes -> 15 Total)
  // =========================================================================
  {
    id: 'sangeet-sapphire',
    name: 'Midnight Luxury',
    tier: 'Future Premium Preview',
    tierCategory: 'premium',
    minTierOrder: 3,
    requiredAddOnId: 'addon_exclusive_invite_template',
    version: 2,
    orderIndex: 11,
    isEnabled: true,
    tagline: 'Dramatic midnight sapphire navy, luminous champagne gold & starlit glamour.',
    description:
      'Crafted for evening Sangeets, cocktail receptions, and black-tie milestone galas with high-contrast ivory ink on deep sapphire surfaces.',
    canvasBg: '#0F1A36',
    surfaceBg: '#17254A',
    primaryColor: '#F59E0B',
    accentColor: '#FBBF24',
    secondaryAccentColor: '#EC4899',
    heroBannerGradient: 'linear-gradient(135deg, #162447 0%, #1F305E 50%, #2B1E4A 100%)',
    badgeBg: '#233563',
    festiveMoodTag: 'Midnight Sapphire & Starlit Gold',
    isDarkTheme: true,
    textColor: '#FAF7F2',
    borderColor: '#3A4F82',
    previewImage: SHAGUNLY_IMAGES.themePalace,
    typographyNote: 'Cormorant Garamond · Celestial Mandala',
    defaultCoverLayout: 'cinematic-monogram',
    defaultFontPairing: 'cormorant-jakarta',
    defaultAnimationId: 'golden-particles',
    defaultBackgroundPreset: 'starlit-velvet',
    ornamentStyle: 'celestial-sangeet',
    allowedCategories: ALL_13_CATEGORIES,
  },
  {
    id: 'floral-bliss',
    name: 'Floral Bliss',
    tier: 'Future Premium Preview',
    tierCategory: 'premium',
    minTierOrder: 3,
    requiredAddOnId: 'addon_exclusive_invite_template',
    version: 1,
    orderIndex: 12,
    isEnabled: true,
    tagline: 'Lavender mogra mist, wild hibiscus coral & botanical petal borders.',
    description:
      'Luminous garden celebration canvas woven with delicate mogra garlands and playful botanical curves for joyful family events.',
    canvasBg: '#FAF5FF',
    surfaceBg: '#FFFFFF',
    primaryColor: '#7E22CE',
    accentColor: '#DB2777',
    secondaryAccentColor: '#D97706',
    heroBannerGradient: 'linear-gradient(135deg, #F3E8FF 0%, #FCE7F3 55%, #FFF7ED 100%)',
    badgeBg: '#F3E8FF',
    festiveMoodTag: 'Orchid Lavender & Mogra Bliss',
    textColor: '#27133B',
    borderColor: '#E2C6FA',
    previewImage: SHAGUNLY_IMAGES.heroWedding,
    typographyNote: 'Playfair Display Italic · Botanical Script',
    defaultCoverLayout: 'asymmetric-gallery',
    defaultFontPairing: 'classic-serif',
    defaultAnimationId: 'floral-entrance',
    defaultBackgroundPreset: 'lotus-watermark',
    ornamentStyle: 'floral-lotus',
    allowedCategories: [
      'wedding',
      'engagement',
      'birthday',
      'baby_shower',
      'naming_ceremony',
      'anniversary',
      'custom_celebration',
    ],
  },
  {
    id: 'mehendi-emerald',
    name: 'Emerald Palace',
    tier: 'Future Premium Preview',
    tierCategory: 'premium',
    minTierOrder: 3,
    requiredAddOnId: 'addon_exclusive_invite_template',
    version: 2,
    orderIndex: 13,
    isEnabled: true,
    tagline: 'Jewel peacock emerald, Banarasi magenta silk & ornate gold palace archways.',
    description:
      'Celebrates dual-tone handwoven Banarasi silk—pairing deep peacock teal with magenta rose and carved courtyard arches.',
    canvasBg: '#F0FDFA',
    surfaceBg: '#FFFFFF',
    primaryColor: '#0F766E',
    accentColor: '#C2185B',
    secondaryAccentColor: '#D97706',
    heroBannerGradient: 'linear-gradient(135deg, #CCFBF1 0%, #FCE7F3 55%, #FEF3C7 100%)',
    badgeBg: '#CCFBF1',
    festiveMoodTag: 'Peacock Emerald & Zari Magenta',
    textColor: '#0D2926',
    borderColor: '#8CE0D3',
    previewImage: SHAGUNLY_IMAGES.demoCouple,
    typographyNote: 'Cormorant Garamond · Peacock Crest',
    defaultCoverLayout: 'palace-courtyard',
    defaultFontPairing: 'classic-serif',
    defaultAnimationId: 'palace-arch',
    defaultBackgroundPreset: 'zari-weave',
    ornamentStyle: 'peacock-mehendi',
    allowedCategories: ALL_13_CATEGORIES,
  },
  {
    id: 'champagne-luxury',
    name: 'Champagne Gold',
    tier: 'Future Premium Preview',
    tierCategory: 'premium',
    minTierOrder: 3,
    requiredAddOnId: 'addon_exclusive_invite_template',
    version: 2,
    orderIndex: 14,
    isEnabled: true,
    tagline: 'Saffron champagne silk, regal Paithani plum & double-hairline monogram frames.',
    description:
      'Gilded champagne surfaces, couture monogram crests, and jewel plum accents tailored for grand receptions and milestone gala dinners.',
    canvasBg: '#FFF7ED',
    surfaceBg: '#FFFFFF',
    primaryColor: '#7E1F52',
    accentColor: '#D97706',
    secondaryAccentColor: '#B45309',
    heroBannerGradient: 'linear-gradient(135deg, #FFEDD5 0%, #FDE8F0 50%, #FEF3C7 100%)',
    badgeBg: '#FCE7F3',
    festiveMoodTag: 'Kesar Champagne & Paithani Plum',
    textColor: '#28131E',
    borderColor: '#E9C29C',
    previewImage: SHAGUNLY_IMAGES.goalCulinary,
    typographyNote: 'Bodoni Moda · Couture Monogram',
    defaultCoverLayout: 'cinematic-monogram',
    defaultFontPairing: 'bodoni-jakarta',
    defaultAnimationId: 'liquid-gold-shimmer',
    defaultBackgroundPreset: 'silk-grain',
    ornamentStyle: 'champagne-monogram',
    allowedCategories: ALL_13_CATEGORIES,
  },
  {
    id: 'festive-india',
    name: 'Festive India',
    tier: 'Future Premium Preview',
    tierCategory: 'premium',
    minTierOrder: 3,
    requiredAddOnId: 'addon_exclusive_invite_template',
    version: 1,
    orderIndex: 15,
    isEnabled: true,
    tagline: 'Rajasthani bandhani scarlet, saffron turmeric & festive temple bell celebration.',
    description:
      'Vibrant pan-Indian celebration aesthetic blending bandhani scarlet, deep indigo-peacock notes, and joyful marigold festival accents.',
    canvasBg: '#FFF5EB',
    surfaceBg: '#FFFFFF',
    primaryColor: '#C81E3A',
    accentColor: '#EA580C',
    secondaryAccentColor: '#0F766E',
    heroBannerGradient: 'linear-gradient(135deg, #FFE4E6 0%, #FFEDD5 50%, #FEF3C7 100%)',
    badgeBg: '#FFE4E6',
    festiveMoodTag: 'Bandhani Scarlet & Saffron Glow',
    textColor: '#2A1214',
    borderColor: '#F3BA9E',
    previewImage: SHAGUNLY_IMAGES.themePalace,
    typographyNote: 'Cormorant Garamond · Devanagari Bilingual',
    defaultCoverLayout: 'royal-scroll',
    defaultFontPairing: 'cormorant-jakarta',
    defaultAnimationId: 'festive-confetti',
    defaultBackgroundPreset: 'mandala-border',
    ornamentStyle: 'marigold-toran',
    allowedCategories: ALL_13_CATEGORIES,
  },

  // =========================================================================
  // TIER 4 & 5: MAHARAJA & RAJSI (+5 Themes -> 20 Total)
  // =========================================================================
  {
    id: 'celestial-dreams',
    name: 'Celestial Dreams',
    tier: 'Future Premium Preview',
    tierCategory: 'premium',
    minTierOrder: 4,
    requiredAddOnId: 'addon_exclusive_invite_template',
    version: 1,
    orderIndex: 16,
    isEnabled: true,
    tagline: 'Twilight indigo velvet, moonlit silver-gold constellations & dreamy ambience.',
    description:
      'Atmospheric evening constellation theme built for starlit sangeets, twilight anniversaries, and intimate rooftop celebrations.',
    canvasBg: '#13162D',
    surfaceBg: '#1C2042',
    primaryColor: '#EAB308',
    accentColor: '#C084FC',
    secondaryAccentColor: '#38BDF8',
    heroBannerGradient: 'linear-gradient(135deg, #13162D 0%, #241B47 50%, #1B284D 100%)',
    badgeBg: '#272B56',
    festiveMoodTag: 'Twilight Indigo & Constellation Gold',
    isDarkTheme: true,
    textColor: '#F8FAFC',
    borderColor: '#3B4275',
    previewImage: SHAGUNLY_IMAGES.themePalace,
    typographyNote: 'Playfair Display · Celestial Starlit Sans',
    defaultCoverLayout: 'cinematic-monogram',
    defaultFontPairing: 'playfair-dm',
    defaultAnimationId: 'golden-particles',
    defaultBackgroundPreset: 'starlit-velvet',
    ornamentStyle: 'celestial-sangeet',
    allowedCategories: ALL_13_CATEGORIES,
  },
  {
    id: 'elegant-monochrome',
    name: 'Elegant Monochrome',
    tier: 'Future Premium Preview',
    tierCategory: 'premium',
    minTierOrder: 4,
    requiredAddOnId: 'addon_exclusive_invite_template',
    version: 1,
    orderIndex: 17,
    isEnabled: true,
    tagline: 'Editorial obsidian black, archival newsprint cream & crisp couture hairlines.',
    description:
      'High-fashion magazine aesthetic built with bold serif headlines, archival cream cards, and restrained monochrome discipline.',
    canvasBg: '#F6F4EF',
    surfaceBg: '#FFFFFF',
    primaryColor: '#171717',
    accentColor: '#A16207',
    secondaryAccentColor: '#525252',
    heroBannerGradient: 'linear-gradient(135deg, #F6F4EF 0%, #E7E5E4 60%, #FAF7F2 100%)',
    badgeBg: '#E7E5E4',
    festiveMoodTag: 'Editorial Obsidian & Archival Cream',
    textColor: '#171717',
    borderColor: '#D6D3D1',
    previewImage: SHAGUNLY_IMAGES.goalHome,
    typographyNote: 'Bodoni Moda Couture · DM Sans Clean',
    defaultCoverLayout: 'editorial-split',
    defaultFontPairing: 'bodoni-jakarta',
    defaultAnimationId: 'layered-entrance',
    defaultBackgroundPreset: 'clean-ivory',
    ornamentStyle: 'minimal-hairline',
    allowedCategories: [
      'wedding',
      'engagement',
      'graduation',
      'retirement',
      'farewell',
      'business_inauguration',
      'anniversary',
      'custom_celebration',
    ],
  },
  {
    id: 'contemporary-celebration',
    name: 'Contemporary Celebration',
    tier: 'Future Premium Preview',
    tierCategory: 'premium',
    minTierOrder: 4,
    requiredAddOnId: 'addon_exclusive_invite_template',
    version: 1,
    orderIndex: 18,
    isEnabled: true,
    tagline: 'Terracotta clay, forest eucalyptus & modern sunlit asymmetric storytelling.',
    description:
      'Built for modern destination hosts, housewarmings, business openings, and milestone farewells seeking vibrant editorial clarity.',
    canvasBg: '#F9F5F0',
    surfaceBg: '#FFFFFF',
    primaryColor: '#9A3412',
    accentColor: '#047857',
    secondaryAccentColor: '#D97706',
    heroBannerGradient: 'linear-gradient(135deg, #FFEDD5 0%, #F9F5F0 50%, #ECFDF5 100%)',
    badgeBg: '#FFEDD5',
    festiveMoodTag: 'Sunbaked Clay & Eucalyptus',
    textColor: '#231612',
    borderColor: '#E6CEBA',
    previewImage: SHAGUNLY_IMAGES.goalHome,
    typographyNote: 'Fraunces Expressive · Manrope Clean',
    defaultCoverLayout: 'asymmetric-gallery',
    defaultFontPairing: 'fraunces-manrope',
    defaultAnimationId: 'soft-reveal',
    defaultBackgroundPreset: 'sandstone-arch',
    ornamentStyle: 'botanical-sage',
    allowedCategories: ALL_13_CATEGORIES,
  },
  {
    id: 'heritage-art',
    name: 'Heritage Art',
    tier: 'Future Premium Preview',
    tierCategory: 'premium',
    minTierOrder: 4,
    requiredAddOnId: 'addon_exclusive_invite_template',
    version: 1,
    orderIndex: 19,
    isEnabled: true,
    tagline: 'Handcrafted Pichwai indigo, Pichola ochre & museum fresco borders.',
    description:
      'Pays homage to Indian miniature art and palace frescoes with textured sandstone parchment, Pichwai indigo, and temple gold framing.',
    canvasBg: '#F8F1E5',
    surfaceBg: '#FFFDF8',
    primaryColor: '#1E40AF',
    accentColor: '#B45309',
    secondaryAccentColor: '#9E1B32',
    heroBannerGradient: 'linear-gradient(135deg, #FEF3C7 0%, #E0E7FF 55%, #FDE8E8 100%)',
    badgeBg: '#E0E7FF',
    festiveMoodTag: 'Pichwai Indigo & Palace Ochre',
    textColor: '#1F1B18',
    borderColor: '#DEC6A2',
    previewImage: SHAGUNLY_IMAGES.themePalace,
    typographyNote: 'Cormorant Garamond · Miniature Fresco',
    defaultCoverLayout: 'palace-courtyard',
    defaultFontPairing: 'cormorant-jakarta',
    defaultAnimationId: 'palace-arch',
    defaultBackgroundPreset: 'sandstone-arch',
    ornamentStyle: 'heritage-jharokha',
    allowedCategories: ALL_13_CATEGORIES,
  },
  {
    id: 'timeless-luxury',
    name: 'Timeless Luxury',
    tier: 'Future Premium Preview',
    tierCategory: 'premium',
    minTierOrder: 4,
    requiredAddOnId: 'addon_exclusive_invite_template',
    version: 1,
    orderIndex: 20,
    isEnabled: true,
    tagline: 'Deep burgundy garnet, champagne bronze & couture ballroom typography.',
    description:
      'An opulent ballroom design marrying deep garnet wine with luminous bronze borders and sweeping serif hierarchy.',
    canvasBg: '#FAF3EF',
    surfaceBg: '#FFFFFF',
    primaryColor: '#5B1A28',
    accentColor: '#B89A5E',
    secondaryAccentColor: '#9E1B32',
    heroBannerGradient: 'linear-gradient(135deg, #F5E6E8 0%, #FAF3EF 50%, #F7EBDC 100%)',
    badgeBg: '#F5E6E8',
    festiveMoodTag: 'Garnet Wine & Champagne Bronze',
    textColor: '#231317',
    borderColor: '#DFC5B2',
    previewImage: SHAGUNLY_IMAGES.themePalace,
    typographyNote: 'Playfair Display · Couture Ballroom',
    defaultCoverLayout: 'cinematic-monogram',
    defaultFontPairing: 'playfair-dm',
    defaultAnimationId: 'royal-curtain',
    defaultBackgroundPreset: 'zari-weave',
    ornamentStyle: 'champagne-monogram',
    allowedCategories: ALL_13_CATEGORIES,
  },

  // =========================================================================
  // TIER 6: SHAHI EXCLUSIVE COUTURE THEMES (3 Exclusive Themes -> 23 Total)
  // =========================================================================
  {
    id: 'maharani-palace',
    name: 'Maharani Palace',
    tier: 'Future Premium Preview',
    tierCategory: 'exclusive',
    minTierOrder: 6,
    requiredAddOnId: 'addon_exclusive_invite_template',
    version: 1,
    orderIndex: 21,
    isEnabled: true,
    tagline: 'Shahi Exclusive · Velvet vermilion velveteen, kundan mirror work & Udaipur jharokha crest.',
    description:
      'Signature couture theme crafted for Shahi suite hosts—layering deep palace velvet, hand-chiselled gold arch borders, and royal palace entrance reveal.',
    canvasBg: '#2A0A14',
    surfaceBg: '#3A111E',
    primaryColor: '#F3C669',
    accentColor: '#FDE68A',
    secondaryAccentColor: '#E11D48',
    heroBannerGradient: 'linear-gradient(135deg, #2A0A14 0%, #4A1424 52%, #2E1019 100%)',
    badgeBg: '#4A1424',
    festiveMoodTag: 'Shahi Exclusive · Palace Velvet & Gold',
    isDarkTheme: true,
    textColor: '#FDF8F0',
    borderColor: '#9C7338',
    previewImage: SHAGUNLY_IMAGES.themePalace,
    typographyNote: 'Bodoni Moda Couture · Zari Crest Architecture',
    defaultCoverLayout: 'palace-courtyard',
    defaultFontPairing: 'bodoni-jakarta',
    defaultAnimationId: 'cinematic-palace',
    defaultBackgroundPreset: 'zari-weave',
    ornamentStyle: 'heritage-jharokha',
    allowedCategories: ALL_13_CATEGORIES,
  },
  {
    id: 'imperial-gold',
    name: 'Imperial Gold',
    tier: 'Future Premium Preview',
    tierCategory: 'exclusive',
    minTierOrder: 6,
    requiredAddOnId: 'addon_exclusive_invite_template',
    version: 1,
    orderIndex: 22,
    isEnabled: true,
    tagline: 'Shahi Exclusive · 24K liquid-gold filigree, warm alabaster silk & royal sovereign monogram.',
    description:
      'Luminous couture celebration edition blending molten 24K gold borders, sculpted serif display headings, and luxury layered curtain reveal.',
    canvasBg: '#FDF9EE',
    surfaceBg: '#FFFFFF',
    primaryColor: '#8B5E1A',
    accentColor: '#D4A017',
    secondaryAccentColor: '#782F40',
    heroBannerGradient: 'linear-gradient(135deg, #FEF3C7 0%, #FDF9EE 50%, #FDE68A 100%)',
    badgeBg: '#FEF3C7',
    festiveMoodTag: 'Shahi Exclusive · 24K Imperial Gold',
    textColor: '#261C0B',
    borderColor: '#D4A853',
    previewImage: SHAGUNLY_IMAGES.goalCulinary,
    typographyNote: 'Playfair Display · 24K Filigree Crest',
    defaultCoverLayout: 'royal-scroll',
    defaultFontPairing: 'playfair-dm',
    defaultAnimationId: 'liquid-gold-shimmer',
    defaultBackgroundPreset: 'zari-weave',
    ornamentStyle: 'champagne-monogram',
    allowedCategories: ALL_13_CATEGORIES,
  },
  {
    id: 'eternal-elegance',
    name: 'Eternal Elegance',
    tier: 'Future Premium Preview',
    tierCategory: 'exclusive',
    minTierOrder: 6,
    requiredAddOnId: 'addon_exclusive_invite_template',
    version: 1,
    orderIndex: 23,
    isEnabled: true,
    tagline: 'Shahi Exclusive · Obsidian emerald silk, champagne pearl & multi-layered gallery grandeur.',
    description:
      'An understated heirloom theme pairing deep obsidian forest emerald with luminous champagne pearl accents and poetic serif cadence.',
    canvasBg: '#0E1F1B',
    surfaceBg: '#162D27',
    primaryColor: '#E5C57B',
    accentColor: '#34D399',
    secondaryAccentColor: '#FBBF24',
    heroBannerGradient: 'linear-gradient(135deg, #0E1F1B 0%, #17362F 55%, #1E2924 100%)',
    badgeBg: '#1C3B33',
    festiveMoodTag: 'Shahi Exclusive · Emerald Obsidian & Pearl',
    isDarkTheme: true,
    textColor: '#F5F7F5',
    borderColor: '#3F6A5E',
    previewImage: SHAGUNLY_IMAGES.demoCouple,
    typographyNote: 'Fraunces Display · Couture Layered Gallery',
    defaultCoverLayout: 'asymmetric-gallery',
    defaultFontPairing: 'fraunces-manrope',
    defaultAnimationId: 'liquid-aura',
    defaultBackgroundPreset: 'botanical-vine',
    ornamentStyle: 'botanical-sage',
    allowedCategories: ALL_13_CATEGORIES,
  },
];

export const WEBSITE_THEME_ALIAS_MAP: Record<string, string> = {
  'udaipur-heritage': 'royal-heritage',
  'ivory-mogra': 'ivory-elegance',
  'jaipur-velvet': 'floral-romance',
  'malabar-courtyard': 'elegant-sage',
  'pastel-dreams': 'pastel-celebration',
  'royal-sapphire': 'sangeet-sapphire',
  'indian-heritage': 'festive-india',
  'timeless-ivory': 'ivory-elegance',
  'traditional-celebration': 'shubh-aarambh',
  'rose-romance': 'floral-romance',
  'midnight-luxury': 'sangeet-sapphire',
  'marigold-magic': 'haldi-marigold',
  'emerald-palace': 'mehendi-emerald',
  'garden-celebration': 'elegant-sage',
  'champagne-gold': 'champagne-luxury',
  'modern-moments': 'modern-minimal',
};

export const WEBSITE_COVER_LAYOUTS: Array<{
  id: WebsiteCoverLayoutId;
  label: string;
  description: string;
  minTierOrder: number;
}> = [
  {
    id: 'arch-frame',
    label: 'Royal Arch Frame',
    description: 'Traditional Rajasthani jharokha arch with balanced honoree portrait.',
    minTierOrder: 0,
  },
  {
    id: 'editorial-split',
    label: 'Modern Editorial Split',
    description: 'Two-column magazine cover with story excerpt and hero photograph.',
    minTierOrder: 0,
  },
  {
    id: 'cinematic-monogram',
    label: 'Centered Monogram Crest',
    description: 'Regal monogram medallion centered over auspicious date and venue.',
    minTierOrder: 2,
  },
  {
    id: 'palace-courtyard',
    label: 'Palace Courtyard Banner',
    description: 'Panoramic heritage courtyard header with gold filigree border.',
    minTierOrder: 5,
  },
  {
    id: 'asymmetric-gallery',
    label: 'Asymmetric Couture Gallery',
    description: 'Curated dual-image editorial composition for luxury celebrations.',
    minTierOrder: 5,
  },
  {
    id: 'royal-scroll',
    label: 'Auspicious Royal Scroll',
    description: 'Ceremonial invitation scroll layout with kalash and floral header.',
    minTierOrder: 5,
  },
];

export const WEBSITE_FONT_PAIRINGS: Array<{
  id: WebsiteFontPairingId;
  label: string;
  sample: string;
}> = [
  {
    id: 'cormorant-jakarta',
    label: 'Cormorant Garamond + Plus Jakarta Sans',
    sample: 'Royal Indian Heritage Serif with Clean Modern Body',
  },
  {
    id: 'playfair-dm',
    label: 'Playfair Display + DM Sans',
    sample: 'High-Contrast Editorial Headlines with Crisp Geometry',
  },
  {
    id: 'fraunces-manrope',
    label: 'Fraunces Display + Manrope',
    sample: 'Warm Artisanal Soft-Serif with Contemporary Precision',
  },
  {
    id: 'bodoni-jakarta',
    label: 'Bodoni Moda + Plus Jakarta Sans',
    sample: 'Couture Vogue Serif with Balanced Sans Readability',
  },
  {
    id: 'lora-poppins',
    label: 'Lora Serif + Poppins',
    sample: 'Poetic Calligraphic Serif with Friendly Geometric Body',
  },
  {
    id: 'editorial-clean',
    label: 'Plus Jakarta Display + Sans',
    sample: 'Contemporary Minimalist Architectural Typography',
  },
  {
    id: 'classic-serif',
    label: 'Classic Imperial Serif',
    sample: 'Timeless Formal Invitation Serif Hierarchy',
  },
  {
    id: 'botanical-modern',
    label: 'Botanical Soft Display',
    sample: 'Organic Garden & Daylight Celebration Typography',
  },
];

export const WEBSITE_ANIMATIONS: Array<{
  id: WebsiteAnimationId;
  label: string;
  description: string;
  tier: 'free' | 'standard' | 'premium' | 'exclusive';
  minTierOrder: number;
}> = [
  {
    id: 'none',
    label: 'No Motion (Instant Static)',
    description: 'Zero entrance animation for maximum simplicity.',
    tier: 'free',
    minTierOrder: 0,
  },
  {
    id: 'fade-in',
    label: 'Gentle Fade In',
    description: 'Subtle opacity entrance as sections load.',
    tier: 'standard',
    minTierOrder: 3,
  },
  {
    id: 'gentle-slide',
    label: 'Gentle Upward Glide',
    description: 'Smooth vertical reveal with balanced easing.',
    tier: 'standard',
    minTierOrder: 3,
  },
  {
    id: 'soft-reveal',
    label: 'Soft Editorial Reveal',
    description: 'Refined fade and micro-elevation transition.',
    tier: 'standard',
    minTierOrder: 3,
  },
  {
    id: 'liquid-silk',
    label: 'Liquid Silk Flow',
    description: 'Fluid morphing silk entrance with soft blur-to-crisp editorial cadence.',
    tier: 'standard',
    minTierOrder: 3,
  },
  {
    id: 'liquid-gold-shimmer',
    label: 'Liquid Gold Shimmer',
    description: 'Molten zari light sheen paired with fluid silk settling across frames.',
    tier: 'premium',
    minTierOrder: 4,
  },
  {
    id: 'liquid-aura',
    label: 'Shahi Liquid Aura',
    description: 'Exclusive organic morphing gradient aura with luminous foil glow.',
    tier: 'exclusive',
    minTierOrder: 6,
  },
  {
    id: 'floral-entrance',
    label: 'Floral Breeze Entrance',
    description: 'Graceful floating motion inspired by marigold petals.',
    tier: 'standard',
    minTierOrder: 3,
  },
  {
    id: 'floating-elements',
    label: 'Floating Diya Glow',
    description: 'Soft ambient elevation across celebration cards.',
    tier: 'standard',
    minTierOrder: 3,
  },
  {
    id: 'royal-curtain',
    label: 'Royal Curtain Opening',
    description: 'Ceremonial darbar header reveal with golden trim.',
    tier: 'premium',
    minTierOrder: 4,
  },
  {
    id: 'palace-arch',
    label: 'Palace Arch Rise',
    description: 'Majestic architectural rise for heritage celebrations.',
    tier: 'premium',
    minTierOrder: 4,
  },
  {
    id: 'golden-particles',
    label: 'Golden Shimmer Pulse',
    description: 'Warm zari lustre across borders and headings.',
    tier: 'premium',
    minTierOrder: 4,
  },
  {
    id: 'layered-entrance',
    label: 'Layered Editorial Cascade',
    description: 'Staggered multi-section editorial depth.',
    tier: 'premium',
    minTierOrder: 4,
  },
  {
    id: 'festive-confetti',
    label: 'Festive Celebration Spark',
    description: 'Joyful celebratory entrance for milestone occasions.',
    tier: 'premium',
    minTierOrder: 4,
  },
  {
    id: 'luxury-opening',
    label: 'Shahi Couture Opening',
    description: 'Exclusive grand heritage unveiling sequence.',
    tier: 'exclusive',
    minTierOrder: 6,
  },
  {
    id: 'cinematic-palace',
    label: 'Cinematic Palace Grandeur',
    description: 'Exclusive slow-eased royal court presentation.',
    tier: 'exclusive',
    minTierOrder: 6,
  },
  {
    id: 'premium-layered',
    label: 'Heirloom Layered Silk',
    description: 'Exclusive multi-plane couture reveal.',
    tier: 'exclusive',
    minTierOrder: 6,
  },
];

export const WEBSITE_BACKGROUND_PRESETS: Array<{
  id: WebsiteBackgroundPresetId;
  label: string;
  description: string;
  minTierOrder: number;
}> = [
  {
    id: 'clean-ivory',
    label: 'Clean Heritage Canvas',
    description: 'Pure Solid Theme Canvas without pattern overlay.',
    minTierOrder: 0,
  },
  {
    id: 'silk-grain',
    label: 'Banarasi Silk Grain',
    description: 'Subtle micro-dot woven silk texture.',
    minTierOrder: 4,
  },
  {
    id: 'zari-weave',
    label: 'Diagonal Zari Weave',
    description: 'Delicate metallic diagonal brocade lines.',
    minTierOrder: 4,
  },
  {
    id: 'lotus-watermark',
    label: 'Lotus Glow Watermark',
    description: 'Soft radial lotus aura in corners.',
    minTierOrder: 4,
  },
  {
    id: 'mandala-border',
    label: 'Auspicious Mandala Aura',
    description: 'Warm geometric ambient corner radiance.',
    minTierOrder: 4,
  },
  {
    id: 'botanical-vine',
    label: 'Garden Foliage Mist',
    description: 'Soft botanical radial wash.',
    minTierOrder: 4,
  },
  {
    id: 'starlit-velvet',
    label: 'Starlit Sangeet Dust',
    description: 'Fine celestial gold speckle pattern.',
    minTierOrder: 4,
  },
  {
    id: 'sandstone-arch',
    label: 'Jodhpur Sandstone Gradient',
    description: 'Warm architectural vertical depth gradient.',
    minTierOrder: 4,
  },
];

export function resolveWebsiteThemeSpec(
  themeId?: string,
  customCatalog?: Array<WebsiteThemeExtendedSpec | (Partial<WebsiteThemeExtendedSpec> & { id: string })>
): WebsiteThemeExtendedSpec {
  const catalog = (
    customCatalog && customCatalog.length > 0 ? customCatalog : ALL_WEBSITE_THEMES
  ) as WebsiteThemeExtendedSpec[];
  if (!themeId) return catalog[0] || ALL_WEBSITE_THEMES[0];
  const lower = themeId.trim().toLowerCase();
  const normalizedId = WEBSITE_THEME_ALIAS_MAP[lower] || lower;
  return (
    catalog.find((t) => t.id === normalizedId) ||
    ALL_WEBSITE_THEMES.find((t) => t.id === normalizedId) ||
    catalog[0] ||
    ALL_WEBSITE_THEMES[0]
  );
}
