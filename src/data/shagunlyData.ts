/**
 * ShagunShri Multi-Tenant SaaS Data Architecture & Seeded Couples
 *
 * Official Brand Name: ShagunShri
 * Official Tagline: Shagun se sapno tak...
 */
import { BRAND_CONFIG } from '../config/brandConfig';
import type { CelebrationCategoryType, ManagedCelebrationGuest } from './membershipArchitecture';

export const SHAGUNLY_BRAND = {
  name: BRAND_CONFIG.brandName,
  primaryTagline: BRAND_CONFIG.officialTagline,
  secondaryTagline: BRAND_CONFIG.officialTagline,
  primaryPositioning: BRAND_CONFIG.primaryPositioning,
  marketingHeadline: BRAND_CONFIG.marketingHeadline,
  coreMarketingMessage: BRAND_CONFIG.coreMarketingMessage,
  defaultServiceFeePercent: 0,
  defaultServiceFeeBps: 0, // V2.0: 0% Commission (100% Shagun goes directly to recipient)
  heroHeadline: BRAND_CONFIG.brandName,
  heroDescription: BRAND_CONFIG.heroSupportingDescription,
};

export const SHAGUNLY_IMAGES = {
  heroWedding: '/src/assets/images/shagunly_hero_wedding_1795844178760.jpg',
  demoCouple: '/src/assets/images/shagunly_demo_couple_1795844179111.jpg',
  goalHoneymoon: '/src/assets/images/shagunly_goal_honeymoon_1795844181425.jpg',
  goalHome: '/src/assets/images/shagunly_goal_home_1795844181424.jpg',
  goalCulinary: '/src/assets/images/shagunly_goal_culinary_1795844185082.jpg',
  themePalace: '/src/assets/images/shagunly_theme_palace_1795844182728.jpg',
};

export const WISHLIST_CATEGORIES = [
  'Dream honeymoon',
  'First home',
  'Home furniture',
  'Home appliances',
  'International travel',
  'Experiences',
  'Future dreams',
  'Custom goals',
] as const;

export type WishlistCategoryType = (typeof WISHLIST_CATEGORIES)[number] | string;

export const PRESET_SHAGUN_AMOUNTS = [501, 1001, 2101, 5001] as const;

export type WeddingThemeId =
  | 'royal-heritage'
  | 'modern-minimal'
  | 'floral-romance'
  | 'elegant-sage'
  | 'champagne-luxury'
  | 'haldi-marigold'
  | 'sangeet-sapphire'
  | 'mehendi-emerald';

export type CoverLayoutStyle = 'arch-frame' | 'editorial-split' | 'cinematic-monogram';

export type FontPairingStyle =
  | 'cormorant-jakarta'
  | 'editorial-clean'
  | 'classic-serif'
  | 'botanical-modern';

export type VerificationStatusType =
  | 'not_started'
  | 'pending'
  | 'under_review'
  | 'verified'
  | 'rejected'
  | 'action_required';

export type WebsiteVisibilityType = 'public' | 'unlisted' | 'private';

export type PublicationStatusType = 'published' | 'draft' | 'unpublished' | 'suspended';

export interface WishlistGoal {
  id: string;
  title: string;
  category: WishlistCategoryType;
  description: string;
  coupleNote: string;
  targetAmount: number; // in INR
  raisedAmount: number; // in INR (confirmed/reconciled contribution amount)
  /** Pending guest-reported UPI contribution amount awaiting host verification in Digital Bahi-Khata (in INR) */
  pendingReportedAmount?: number;
  contributorsCount: number;
  pendingContributorsCount?: number;
  image: string;
  /** Optional external product reference link (Section 14) */
  externalProductUrl?: string;
  /** Explicit fulfilled flag when confirmed contributions reach target or host marks fulfilled */
  isFulfilled?: boolean;
  suggestedAmounts: number[];
  isActive?: boolean;
  orderIndex?: number;
  hideTargetPublicly?: boolean;
  hideProgressPublicly?: boolean;
}

export interface GuestBlessing {
  id: string;
  guestName: string;
  relation: string;
  goalTitle: string;
  giftAmount: number;
  serviceFeeAmount: number;
  totalPaidByGuest: number;
  message: string;
  timestamp: string;
  isAnonymous?: boolean;
  transactionRef?: string;
}

export interface ContributionRecord {
  id: string;
  transactionRef: string;
  weddingId: string;
  goalId: string;
  goalTitle: string;
  contributorName: string;
  relation: string;
  isAnonymous: boolean;
  /** Applicable commission rate locked at creation time (0% in V2.0; 3% in archived V1 records) */
  appliedCommissionPercent?: number;
  appliedCommissionBps?: number;
  giftAmountInr: number;
  serviceFeeInr: number;
  totalPayableInr: number;
  giftAmountPaise: number;
  serviceFeePaise: number;
  totalPayablePaise: number;
  paymentProcessingChargePaise?: number;
  settlementExpensePaise?: number;
  applicableTaxesPaise?: number;
  refundAdjustmentPaise?: number;
  estimatedNetPlatformRevenuePaise?: number;
  blessingMessage: string;
  createdAtIso: string;
  displayDate: string;
  paymentStatus: 'succeeded' | 'pending' | 'failed' | 'refunded';
  settlementStatus: 'allocated_demo' | 'pending_verification' | 'settled_demo' | 'held_for_review';
  refundStatus?: 'none' | 'partial_refund_demo' | 'full_refund_demo';
  /** V2.0 Direct UPI & Digital Bahi-Khata reconciliation fields */
  bahiKhataStatus?: 'pending_verification' | 'confirmed' | 'rejected';
  contributionMode?: 'direct_upi_shagun' | 'wishlist_goal_upi' | 'legacy_v1_archive';
  upiTransactionRef?: string;
  verifiedAtIso?: string;
  isDuplicateUtr?: boolean;
  suspiciousReason?: string;
}

export interface GuestbookEntry {
  id: string;
  weddingId: string;
  guestName: string;
  relation: string;
  message: string;
  createdAtIso: string;
  displayDate: string;
  status: 'approved' | 'pending' | 'hidden';
}

export interface GalleryPhoto {
  id: string;
  url: string;
  caption: string;
  eventTag: string;
  orderIndex: number;
}

export interface RelationshipMilestone {
  id: string;
  year: string;
  title: string;
  description: string;
}

export interface WeddingEventItem {
  id: string;
  title: string;
  date: string;
  time: string;
  venue: string;
  dressCode: string;
  description: string;
}

export interface TenantThemeConfig {
  themeId: WeddingThemeId;
  primaryColor: string;
  accentColor: string;
  canvasBg: string;
  fontPairing: FontPairingStyle;
  coverLayout: CoverLayoutStyle;
  animationsEnabled: boolean;
  sectionVisibility: {
    story: boolean;
    milestones: boolean;
    wishlist: boolean;
    events: boolean;
    gallery: boolean;
    guestbook: boolean;
    thankYou: boolean;
  };
}

export interface TenantPrivacySettings {
  visibility: WebsiteVisibilityType;
  hideVenue: boolean;
  hideTargetAmounts: boolean;
  hideContributionProgress: boolean;
  hideContributorNamesPublicly: boolean;
  disableGuestbook: boolean;
  guestbookModerationEnabled: boolean;
  deletionRequested: boolean;
  deletionRequestedAt?: string;
}

export interface TenantVerificationRecord {
  status: VerificationStatusType;
  providerName: string;
  lastUpdatedDisplay: string;
  statusMessage: string;
  actionRequiredNote?: string;
}

export interface DemoWeddingData {
  id?: string;
  ownerUserId?: string;
  ownerEmail?: string;
  accountStatus?: 'active' | 'suspended';
  isReported?: boolean;
  createdAtIso?: string;
  slug: string;
  coupleNames: string;
  partnerOne: string;
  partnerTwo: string;
  hashtag: string;
  weddingDate: string;
  weddingDateIso?: string;
  city: string;
  venue: string;
  welcomeNote: string;
  thankYouNote?: string;
  storyExcerpt: string;
  fullStory?: string;
  heroImage: string;
  coupleImage: string;
  partnerOneImage?: string;
  partnerTwoImage?: string;
  themeId: string;
  publicationStatus?: PublicationStatusType;
  visitsCount?: number;
  onboardingCompleted?: boolean;
  onboardingStep?: number;
  events: WeddingEventItem[];
  milestones?: RelationshipMilestone[];
  wishlist: WishlistGoal[];
  gallery?: GalleryPhoto[];
  guestbook?: GuestbookEntry[];
  contributions?: ContributionRecord[];
  recentBlessings: GuestBlessing[];
  themeConfig?: TenantThemeConfig;
  privacy?: TenantPrivacySettings;
  verification?: TenantVerificationRecord;
  hasUnpublishedDraft?: boolean;
  lastSavedDraftAt?: string;
  lastPublishedAt?: string;
  /** Phase 3: Track first publish allowance consumption & archive lifecycle */
  hasConsumedCelebrationAllowance?: boolean;
  firstPublishedAtIso?: string;
  archivedAtIso?: string;
  /** V2.0 Celebration Category & Direct UPI Gifting */
  celebrationCategory?: CelebrationCategoryType;
  honoreeRoleLabel?: string;
  recipientUpiId?: string;
  recipientAccountHolder?: string;
  managedGuests?: ManagedCelebrationGuest[];
}

export interface WeddingThemeSpec {
  id: WeddingThemeId;
  name: string;
  tier: 'Included Free' | 'Future Premium Preview';
  isEnabled?: boolean;
  tagline: string;
  description: string;
  canvasBg: string;
  surfaceBg: string;
  primaryColor: string;
  accentColor: string;
  secondaryAccentColor?: string;
  heroBannerGradient?: string;
  badgeBg?: string;
  festiveMoodTag?: string;
  isDarkTheme?: boolean;
  textColor: string;
  borderColor: string;
  previewImage: string;
  typographyNote: string;
  defaultCoverLayout: CoverLayoutStyle;
  defaultFontPairing: FontPairingStyle;
  ornamentStyle:
    | 'heritage-jharokha'
    | 'minimal-hairline'
    | 'floral-lotus'
    | 'botanical-sage'
    | 'champagne-monogram'
    | 'marigold-toran'
    | 'celestial-sangeet'
    | 'peacock-mehendi';
}

/**
 * Eight Vibrant, Jewel-Toned Indian Celebration Website Themes
 */
export const WEDDING_THEMES: WeddingThemeSpec[] = [
  {
    id: 'royal-heritage',
    name: 'Royal Heritage Sindoor',
    tier: 'Included Free',
    tagline: 'Vibrant Banarasi sindoor crimson, 24K kundan gold & royal Udaipur palace jharokha motifs.',
    description:
      'Inspired by lakeside sandstone palaces, Banarasi zari brocade, and royal wedding processions. Features luminous crimson-and-kundan gold accents, warm saffron-ivory surfaces, and regal arch-framed portraits.',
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
    ornamentStyle: 'heritage-jharokha',
  },
  {
    id: 'floral-romance',
    name: 'Jaipur Gulabi & Bougainvillea',
    tier: 'Included Free',
    tagline: 'Radiant Jaipur rani pink, sunset coral peach, blooming lotus garlands & rose-petal canvas.',
    description:
      'A vibrant celebration of Pink City courtyard pheras and spring floral carnivals, pairing saturated rani magenta, warm marigold-coral highlights, and delicate lotus line art.',
    canvasBg: '#FFF0F5',
    surfaceBg: '#FFFFFF',
    primaryColor: '#C2185B',
    accentColor: '#E67E22',
    secondaryAccentColor: '#FF5E7E',
    heroBannerGradient: 'linear-gradient(135deg, #FFE4EE 0%, #FFD6E4 50%, #FFE8D6 100%)',
    badgeBg: '#FCE4EC',
    festiveMoodTag: 'Vibrant Rani Pink & Sunset Coral',
    textColor: '#2E111D',
    borderColor: '#F4B8CE',
    previewImage: SHAGUNLY_IMAGES.heroWedding,
    typographyNote: 'Cormorant Garamond Italic · Jaipur Floral Motifs',
    defaultCoverLayout: 'arch-frame',
    defaultFontPairing: 'classic-serif',
    ornamentStyle: 'floral-lotus',
  },
  {
    id: 'haldi-marigold',
    name: 'Haldi Sunshine & Marigold',
    tier: 'Included Free',
    tagline: 'Joyful turmeric gold, festive genda-phool tangerine & bright kumkum vermilion accents.',
    description:
      'Radiates the infectious energy of an Indian daytime Haldi and dhol carnival. Combines sunlit marigold yellow, vivid tangerine orange, and auspicious kumkum red details.',
    canvasBg: '#FFFBEB',
    surfaceBg: '#FFFFFF',
    primaryColor: '#C2410C',
    accentColor: '#EAB308',
    secondaryAccentColor: '#E11D48',
    heroBannerGradient: 'linear-gradient(135deg, #FEF3C7 0%, #FDE68A 48%, #FFEDD5 100%)',
    badgeBg: '#FEF3C7',
    festiveMoodTag: 'Festive Marigold & Turmeric Glow',
    textColor: '#2E1909',
    borderColor: '#F5C469',
    previewImage: SHAGUNLY_IMAGES.heroWedding,
    typographyNote: 'Festive Toran Header · Sunlit Haldi Palette',
    defaultCoverLayout: 'arch-frame',
    defaultFontPairing: 'cormorant-jakarta',
    ornamentStyle: 'marigold-toran',
  },
  {
    id: 'elegant-sage',
    name: 'Mehendi Forest & Peacock Emerald',
    tier: 'Included Free',
    tagline: 'Lush jewel emerald green, festive henna gold, peacock teal & vibrant botanical artistry.',
    description:
      'Crafted for joyful Mehendi afternoons and lush destination estates. Pairs rich jewel emerald green and peacock teal with shimmering brass-gold accents and mint-pistachio surfaces.',
    canvasBg: '#ECFDF5',
    surfaceBg: '#FFFFFF',
    primaryColor: '#047857',
    accentColor: '#D97706',
    secondaryAccentColor: '#0D9488',
    heroBannerGradient: 'linear-gradient(135deg, #D1FAE5 0%, #E6F9F0 50%, #FEF3C7 100%)',
    badgeBg: '#D1FAE5',
    festiveMoodTag: 'Jewel Emerald & Henna Gold',
    textColor: '#0F291E',
    borderColor: '#94D8B9',
    previewImage: SHAGUNLY_IMAGES.goalHome,
    typographyNote: 'Botanical Serif Display · Lush Mehendi Palette',
    defaultCoverLayout: 'editorial-split',
    defaultFontPairing: 'botanical-modern',
    ornamentStyle: 'botanical-sage',
  },
  {
    id: 'modern-minimal',
    name: 'Jodhpur Indigo & Terracotta',
    tier: 'Included Free',
    tagline: 'Vibrant Jodhpur royal cobalt blue, warm sandstone terracotta & crisp editorial geometry.',
    description:
      'An architectural, colour-forward contemporary layout inspired by Jodhpur’s iconic blue heritage houses and desert sunset terracotta, offering striking contrast and clean typography.',
    canvasBg: '#F0F5FF',
    surfaceBg: '#FFFFFF',
    primaryColor: '#1E3A8A',
    accentColor: '#EA580C',
    secondaryAccentColor: '#0284C7',
    heroBannerGradient: 'linear-gradient(135deg, #E0ECFF 0%, #EEF2FF 50%, #FFEDD5 100%)',
    badgeBg: '#DBEAFE',
    festiveMoodTag: 'Royal Cobalt & Desert Terracotta',
    textColor: '#111C38',
    borderColor: '#B6CCF5',
    previewImage: SHAGUNLY_IMAGES.demoCouple,
    typographyNote: 'Editorial Sans & High-Contrast Serif · Asymmetric Split',
    defaultCoverLayout: 'editorial-split',
    defaultFontPairing: 'editorial-clean',
    ornamentStyle: 'minimal-hairline',
  },
  {
    id: 'sangeet-sapphire',
    name: 'Starlit Sangeet Sapphire',
    tier: 'Included Free',
    tagline: 'Dramatic midnight sapphire blue, shimmering champagne gold & electric orchid highlights.',
    description:
      'Designed for dazzling evening Sangeets and cocktail receptions under the stars. Features a rich royal midnight sapphire canvas with high-contrast ivory typography and luminous gold borders.',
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
    typographyNote: 'Celestial Mandala Crest · Starlit Evening Glamour',
    defaultCoverLayout: 'cinematic-monogram',
    defaultFontPairing: 'cormorant-jakarta',
    ornamentStyle: 'celestial-sangeet',
  },
  {
    id: 'champagne-luxury',
    name: 'Kesar Champagne & Royal Plum',
    tier: 'Included Free',
    tagline: 'Saffron-infused champagne silk, regal Paithani plum-magenta & antique gold monogram frames.',
    description:
      'Gilded kesar-champagne surfaces, double-hairline couture frames, and vibrant Paithani plum-wine accents tailored for grand receptions and multi-day palace celebrations.',
    canvasBg: '#FFF7ED',
    surfaceBg: '#FFFFFF',
    primaryColor: '#7E1F52',
    accentColor: '#D97706',
    secondaryAccentColor: '#B45309',
    heroBannerGradient: 'linear-gradient(135deg, #FFEDD5 0%, #FDE8F0 50%, #FEF3C7 100%)',
    badgeBg: '#FCE7F3',
    festiveMoodTag: 'Kesar Gold & Paithani Plum',
    textColor: '#28131E',
    borderColor: '#E9C29C',
    previewImage: SHAGUNLY_IMAGES.goalCulinary,
    typographyNote: 'Couture Monogram Crest · Gilded Editorial Frames',
    defaultCoverLayout: 'cinematic-monogram',
    defaultFontPairing: 'cormorant-jakarta',
    ornamentStyle: 'champagne-monogram',
  },
  {
    id: 'mehendi-emerald',
    name: 'Banarasi Peacock & Magenta Silk',
    tier: 'Included Free',
    tagline: 'Vibrant peacock jewel turquoise, rich Banarasi magenta-rose & radiant zari gold borders.',
    description:
      'Celebrates the iconic dual-tone shimmer of handwoven Banarasi pattu silk—pairing jewel peacock teal with festive magenta-rose and ornate golden arches.',
    canvasBg: '#F0FDFA',
    surfaceBg: '#FFFFFF',
    primaryColor: '#0F766E',
    accentColor: '#C2185B',
    secondaryAccentColor: '#D97706',
    heroBannerGradient: 'linear-gradient(135deg, #CCFBF1 0%, #FCE7F3 55%, #FEF3C7 100%)',
    badgeBg: '#CCFBF1',
    festiveMoodTag: 'Peacock Teal & Banarasi Magenta',
    textColor: '#0D2926',
    borderColor: '#8CE0D3',
    previewImage: SHAGUNLY_IMAGES.demoCouple,
    typographyNote: 'Peacock Arch Motif · Dual-Tone Silk Palette',
    defaultCoverLayout: 'arch-frame',
    defaultFontPairing: 'classic-serif',
    ornamentStyle: 'peacock-mehendi',
  },
];

export function resolveWeddingTheme(themeId?: string): WeddingThemeSpec {
  if (!themeId) return WEDDING_THEMES[0];
  // Map legacy Step 1 theme IDs cleanly to the canonical themes
  const normalizedId =
    themeId === 'udaipur-heritage'
      ? 'royal-heritage'
      : themeId === 'ivory-mogra'
      ? 'modern-minimal'
      : themeId === 'jaipur-velvet'
      ? 'floral-romance'
      : themeId === 'malabar-courtyard'
      ? 'elegant-sage'
      : themeId;
  return WEDDING_THEMES.find((t) => t.id === normalizedId) || WEDDING_THEMES[0];
}

/**
 * Accurate Integer-Paise 3% Commission Calculation Engine (Step 2 Section 9)
 *
 * Example verified:
 * Wedding gift: ₹10,000 (1,000,000 paise)
 * Shagunly service fee (3%): ₹300 (30,000 paise)
 * Total payable: ₹10,300 (1,030,000 paise)
 * Intended couple allocation: ₹10,000
 * Gross Shagunly fee: ₹300
 */
export function calculateShagunBreakdown(
  giftAmountInr: number,
  feePercent = SHAGUNLY_BRAND.defaultServiceFeePercent
) {
  const safeGiftInr = Math.max(0, Math.round(Number(giftAmountInr) || 0));
  const giftAmountPaise = safeGiftInr * 100;
  const feeBasisPoints = Math.round(feePercent * 100); // 3% -> 300 bps
  const serviceFeePaise = Math.round((giftAmountPaise * feeBasisPoints) / 10000);
  const totalGuestPayablePaise = giftAmountPaise + serviceFeePaise;

  const serviceFee = Math.round(serviceFeePaise / 100);
  const totalGuestPayable = Math.round(totalGuestPayablePaise / 100);

  return {
    giftAmount: safeGiftInr,
    giftAmountPaise,
    serviceFeePercent: feePercent,
    serviceFee,
    serviceFeePaise,
    coupleAllocation: safeGiftInr,
    coupleAllocationPaise: giftAmountPaise,
    grossShagunlyFee: serviceFee,
    grossShagunlyFeePaise: serviceFeePaise,
    totalGuestPayable,
    totalGuestPayablePaise,
  };
}

export function formatInr(amount: number): string {
  return Math.round(Number(amount) || 0).toLocaleString('en-IN');
}

/**
 * TENANT 1: Aarav & Ananya (/w/aarav-ananya) — Royal Heritage Theme
 */
export const INITIAL_AARAV_ANANYA_DEMO: DemoWeddingData = {
  id: 'wedding_aarav_ananya',
  ownerUserId: 'user_aarav_ananya',
  ownerEmail: 'aarav.ananya@demo.shagunly.in',
  slug: 'aarav-ananya',
  celebrationCategory: 'Wedding',
  recipientUpiId: 'aarav.ananya@okicici',
  recipientAccountHolder: 'Aarav Singhania & Ananya Mehra',
  coupleNames: 'Aarav & Ananya',
  partnerOne: 'Aarav Singhania',
  partnerTwo: 'Ananya Mehra',
  hashtag: '#AaravKiAnanya',
  weddingDate: '14 February 2027',
  weddingDateIso: '2027-02-14',
  city: 'Udaipur, Rajasthan',
  venue: 'The Suryagarh Lake Courtyard, Udaipur',
  welcomeNote:
    'Your presence and blessings at our wedding mean the world to us. Instead of boxed household items, we have curated a few shared dreams we are building together as we begin our married life.',
  thankYouNote:
    'From the bottom of our hearts, thank you for celebrating our new beginning and blessing the dreams that will shape our life together. Every time we look at our home or reminisce on our journeys, we will remember your warmth and generosity.',
  storyExcerpt:
    'What began as a chance conversation over monsoon chai at an architecture exhibition in Mumbai blossomed into five years of shared travels, late-night cooking experiments, and an unshakeable partnership.',
  fullStory:
    'We first met on a rainy July afternoon in Kala Ghoda, debating over a miniature sandstone architectural model while waiting for our masala chai. Over the next five years, our friendship grew across Sunday morning farmers markets, road trips through Himachal, and building a life anchored in family, curiosity, and warmth. As we take our sacred vows overlooking Lake Pichola in Udaipur, we are grateful to have each of you beside us.',
  heroImage: SHAGUNLY_IMAGES.heroWedding,
  coupleImage: SHAGUNLY_IMAGES.demoCouple,
  partnerOneImage: SHAGUNLY_IMAGES.demoCouple,
  partnerTwoImage: SHAGUNLY_IMAGES.heroWedding,
  themeId: 'royal-heritage',
  publicationStatus: 'published',
  visitsCount: 428,
  onboardingCompleted: true,
  onboardingStep: 10,
  themeConfig: {
    themeId: 'royal-heritage',
    primaryColor: '#9E1B32',
    accentColor: '#D99B26',
    canvasBg: '#FFF6EB',
    fontPairing: 'cormorant-jakarta',
    coverLayout: 'arch-frame',
    animationsEnabled: true,
    sectionVisibility: {
      story: true,
      milestones: true,
      wishlist: true,
      events: true,
      gallery: true,
      guestbook: true,
      thankYou: true,
    },
  },
  privacy: {
    visibility: 'public',
    hideVenue: false,
    hideTargetAmounts: false,
    hideContributionProgress: false,
    hideContributorNamesPublicly: false,
    disableGuestbook: false,
    guestbookModerationEnabled: false,
    deletionRequested: false,
  },
  verification: {
    status: 'verified',
    providerName: 'Cashfree Easy Split (Prepared Workflow)',
    lastUpdatedDisplay: '18 Nov 2026 · Demo Verified',
    statusMessage:
      'Demonstration beneficiary verification complete. Real money settlements remain disabled until Step 3 live payment provider activation.',
  },
  milestones: [
    {
      id: 'ms-1',
      year: 'July 2021',
      title: 'Monsoon Chai in Mumbai',
      description: 'Our very first conversation at a heritage architecture exhibition in Kala Ghoda.',
    },
    {
      id: 'ms-2',
      year: 'October 2023',
      title: 'First Himalayan Road Trip',
      description: 'Stargazing in Spiti Valley when we first talked about building a home together.',
    },
    {
      id: 'ms-3',
      year: 'December 2025',
      title: 'Roka & Family Blessings',
      description: 'An intimate afternoon with both families in New Delhi filled with laughter and music.',
    },
  ],
  events: [
    {
      id: 'evt-mehendi',
      title: 'Mehendi & Mogra Courtyard Afternoon',
      date: '13 February 2027',
      time: '12:30 PM Onwards',
      venue: 'The Bougainvillea Terrace, Udaipur',
      dressCode: 'Pastel Handloom & Floral Prints',
      description: 'An intimate sunlit afternoon of artisanal henna, folk melodies, and Rajasthani hospitality.',
    },
    {
      id: 'evt-sangeet',
      title: 'Starlit Sangeet Soirée',
      date: '13 February 2027',
      time: '7:30 PM Onwards',
      venue: 'The Durbar Hall Pavilion',
      dressCode: 'Champagne Gold & Jewel Tone Indo-Western',
      description: 'An evening of family performances, live Sufi acoustic ensembles, and celebration under the stars.',
    },
    {
      id: 'evt-pheras',
      title: 'Sunset Pheras & Royal Reception Banquet',
      date: '14 February 2027',
      time: '5:15 PM Onwards',
      venue: 'The Lakefront Marble Mandap',
      dressCode: 'Traditional Heritage Silk & Bandhgala',
      description: 'Sacred vows overlooking the water at golden hour, followed by a candlelit sit-down dinner.',
    },
  ],
  wishlist: [
    {
      id: 'goal-honeymoon',
      title: 'Mediterranean & Coastal Honeymoon Retreat',
      category: 'Dream honeymoon',
      description:
        'Contribute towards our first journey as husband and wife—sunset sailing, coastal cliffside stays, and local culinary trails.',
      coupleNote: 'We have dreamed of watching the sunset together over the caldera after months of wedding planning.',
      targetAmount: 180000,
      raisedAmount: 135000,
      pendingReportedAmount: 11000,
      contributorsCount: 18,
      pendingContributorsCount: 1,
      image: SHAGUNLY_IMAGES.goalHoneymoon,
      externalProductUrl: 'https://www.makemytrip.com/holidays-international/',
      isFulfilled: false,
      suggestedAmounts: [501, 1001, 2101, 5001],
      isActive: true,
      orderIndex: 0,
    },
    {
      id: 'goal-home',
      title: 'Our First Home Sanctuary & Teak Living Room',
      category: 'First home',
      description:
        'Help us furnish our sunlit Mumbai apartment with handcrafted solid teak furniture, woven rugs, and indoor botanicals.',
      coupleNote: 'Every time you visit our home for coffee, you will sit in the living space your blessings helped us build.',
      targetAmount: 350000,
      raisedAmount: 245000,
      pendingReportedAmount: 5001,
      contributorsCount: 24,
      pendingContributorsCount: 1,
      image: SHAGUNLY_IMAGES.goalHome,
      externalProductUrl: 'https://www.nicobar.com/collections/home',
      isFulfilled: false,
      suggestedAmounts: [501, 1001, 2101, 5001],
      isActive: true,
      orderIndex: 1,
    },
    {
      id: 'goal-culinary',
      title: 'Artisanal Espresso Bar & Hosting Tableware',
      category: 'Home appliances',
      description:
        'A dual-boiler Italian espresso setup and hand-thrown ceramic dinnerware for hosting Sunday brunches with family and friends.',
      coupleNote: 'Our promise: endless cappuccinos and warm dinners whenever you drop by!',
      targetAmount: 65000,
      raisedAmount: 65000,
      pendingReportedAmount: 0,
      contributorsCount: 12,
      pendingContributorsCount: 0,
      image: SHAGUNLY_IMAGES.goalCulinary,
      externalProductUrl: 'https://www.somethingsbrewing.in/',
      isFulfilled: true,
      suggestedAmounts: [501, 1001, 2101, 5001],
      isActive: true,
      orderIndex: 2,
    },
    {
      id: 'goal-heirloom',
      title: 'Indian Art & Heritage Keepsake Fund',
      category: 'Future dreams',
      description:
        'Commissioning a timeless Pichwai painting and brass entryway heirlooms from master artisans in Rajasthan.',
      coupleNote: 'A lasting tribute to our Udaipur wedding celebration that we will cherish for decades.',
      targetAmount: 90000,
      raisedAmount: 63000,
      pendingReportedAmount: 0,
      contributorsCount: 9,
      pendingContributorsCount: 0,
      image: SHAGUNLY_IMAGES.themePalace,
      externalProductUrl: 'https://www.jaypore.com/',
      isFulfilled: false,
      suggestedAmounts: [501, 1001, 2101, 5001],
      isActive: true,
      orderIndex: 3,
    },
  ],
  gallery: [
    {
      id: 'gal-1',
      url: SHAGUNLY_IMAGES.demoCouple,
      caption: 'Golden Hour at City Palace Courtyard, Udaipur',
      eventTag: 'Pre-Wedding Portrait',
      orderIndex: 0,
    },
    {
      id: 'gal-2',
      url: SHAGUNLY_IMAGES.heroWedding,
      caption: 'Royal Mandap & Floral Marigold Tapestry',
      eventTag: 'Celebration Venue',
      orderIndex: 1,
    },
    {
      id: 'gal-3',
      url: SHAGUNLY_IMAGES.themePalace,
      caption: 'Evening Candlelight by the Heritage Archways',
      eventTag: 'Sangeet Preview',
      orderIndex: 2,
    },
    {
      id: 'gal-4',
      url: SHAGUNLY_IMAGES.goalHome,
      caption: 'Sketches of Our Future Living Room Sanctuary',
      eventTag: 'Our New Beginning',
      orderIndex: 3,
    },
  ],
  guestbook: [
    {
      id: 'gb-1',
      weddingId: 'wedding_aarav_ananya',
      guestName: 'Rohan & Meera Kapoor',
      relation: 'Groom’s Uncle & Aunt',
      message: 'May your new home always echo with laughter, warmth, and togetherness. Lots of love and blessings!',
      createdAtIso: '2026-11-26T14:20:00.000Z',
      displayDate: '26 Nov 2026',
      status: 'approved',
    },
    {
      id: 'gb-2',
      weddingId: 'wedding_aarav_ananya',
      guestName: 'Siddharth & Kavya Nair',
      relation: 'College Friends',
      message: 'Enjoy a sunset dinner by the sea on us! Cannot wait to dance at the Sangeet in Udaipur.',
      createdAtIso: '2026-11-25T18:10:00.000Z',
      displayDate: '25 Nov 2026',
      status: 'approved',
    },
    {
      id: 'gb-3',
      weddingId: 'wedding_aarav_ananya',
      guestName: 'Nandini & Vikramjit Deshmukh',
      relation: 'Bride’s Sister & Brother-in-Law',
      message: 'Reserving our spot for the very first Sunday morning espresso in your new kitchen!',
      createdAtIso: '2026-11-24T09:45:00.000Z',
      displayDate: '24 Nov 2026',
      status: 'approved',
    },
  ],
  contributions: [
    {
      id: 'contrib-v2-pending-1',
      transactionRef: 'UPI-2026-994180',
      weddingId: 'wedding_aarav_ananya',
      goalId: 'goal-honeymoon',
      goalTitle: 'Mediterranean & Coastal Honeymoon Retreat',
      contributorName: 'Vikram & Sunita Oberoi',
      relation: 'Family Friends',
      isAnonymous: false,
      appliedCommissionPercent: 0,
      appliedCommissionBps: 0,
      giftAmountInr: 11000,
      serviceFeeInr: 0,
      totalPayableInr: 11000,
      giftAmountPaise: 1100000,
      serviceFeePaise: 0,
      totalPayablePaise: 1100000,
      blessingMessage: 'Sent via Direct UPI! Wishing you both an unforgettable Mediterranean honeymoon.',
      createdAtIso: '2026-11-27T11:15:00.000Z',
      displayDate: '27 Nov 2026',
      paymentStatus: 'pending',
      settlementStatus: 'pending_verification',
      bahiKhataStatus: 'pending_verification',
      contributionMode: 'wishlist_goal_upi',
      upiTransactionRef: '433219884120',
    },
    {
      id: 'contrib-v2-pending-2',
      transactionRef: 'UPI-2026-994122',
      weddingId: 'wedding_aarav_ananya',
      goalId: 'goal-home',
      goalTitle: 'Our First Home Sanctuary & Teak Living Room',
      contributorName: 'Aditya & Neha Bansal',
      relation: 'Cousins',
      isAnonymous: false,
      appliedCommissionPercent: 0,
      appliedCommissionBps: 0,
      giftAmountInr: 5001,
      serviceFeeInr: 0,
      totalPayableInr: 5001,
      giftAmountPaise: 500100,
      serviceFeePaise: 0,
      totalPayablePaise: 500100,
      blessingMessage: 'Direct UPI Shagun for your new Mumbai living room!',
      createdAtIso: '2026-11-27T09:40:00.000Z',
      displayDate: '27 Nov 2026',
      paymentStatus: 'pending',
      settlementStatus: 'pending_verification',
      bahiKhataStatus: 'pending_verification',
      contributionMode: 'wishlist_goal_upi',
      upiTransactionRef: '433217502918',
    },
    {
      id: 'contrib-1',
      transactionRef: 'SHG-DEMO-2026-90142',
      weddingId: 'wedding_aarav_ananya',
      goalId: 'goal-home',
      goalTitle: 'Our First Home Sanctuary & Teak Living Room',
      contributorName: 'Rohan & Meera Kapoor',
      relation: 'Groom’s Uncle & Aunt',
      isAnonymous: false,
      appliedCommissionPercent: 0,
      appliedCommissionBps: 0,
      giftAmountInr: 21000,
      serviceFeeInr: 0,
      totalPayableInr: 21000,
      giftAmountPaise: 2100000,
      serviceFeePaise: 0,
      totalPayablePaise: 2100000,
      blessingMessage: 'May your new home always echo with laughter, warmth, and togetherness. Lots of love and blessings!',
      createdAtIso: '2026-11-26T14:20:00.000Z',
      displayDate: '26 Nov 2026',
      paymentStatus: 'succeeded',
      settlementStatus: 'allocated_demo',
      bahiKhataStatus: 'confirmed',
      contributionMode: 'wishlist_goal_upi',
      upiTransactionRef: '433114209811',
    },
    {
      id: 'contrib-2',
      transactionRef: 'SHG-DEMO-2026-88319',
      weddingId: 'wedding_aarav_ananya',
      goalId: 'goal-honeymoon',
      goalTitle: 'Mediterranean & Coastal Honeymoon Retreat',
      contributorName: 'Siddharth & Kavya Nair',
      relation: 'College Friends',
      isAnonymous: false,
      appliedCommissionPercent: 0,
      appliedCommissionBps: 0,
      giftAmountInr: 10000,
      serviceFeeInr: 0,
      totalPayableInr: 10000,
      giftAmountPaise: 1000000,
      serviceFeePaise: 0,
      totalPayablePaise: 1000000,
      blessingMessage: 'Enjoy a sunset dinner by the sea on us! Cannot wait to dance at the Sangeet in Udaipur.',
      createdAtIso: '2026-11-25T18:10:00.000Z',
      displayDate: '25 Nov 2026',
      paymentStatus: 'succeeded',
      settlementStatus: 'allocated_demo',
      bahiKhataStatus: 'confirmed',
      contributionMode: 'wishlist_goal_upi',
      upiTransactionRef: '433018104432',
    },
    {
      id: 'contrib-3',
      transactionRef: 'SHG-V1-ARCHIVE-87405',
      weddingId: 'wedding_aarav_ananya',
      goalId: 'goal-culinary',
      goalTitle: 'Artisanal Espresso Bar & Hosting Tableware',
      contributorName: 'Nandini & Vikramjit Deshmukh',
      relation: 'Bride’s Sister & Brother-in-Law',
      isAnonymous: false,
      appliedCommissionPercent: 3,
      appliedCommissionBps: 300,
      giftAmountInr: 5001,
      serviceFeeInr: 150,
      totalPayableInr: 5151,
      giftAmountPaise: 500100,
      serviceFeePaise: 15003,
      totalPayablePaise: 515103,
      blessingMessage: 'Reserving our spot for the very first Sunday morning espresso in your new kitchen!',
      createdAtIso: '2026-11-24T09:45:00.000Z',
      displayDate: '24 Nov 2026',
      paymentStatus: 'succeeded',
      settlementStatus: 'allocated_demo',
      bahiKhataStatus: 'confirmed',
      contributionMode: 'legacy_v1_archive',
    },
  ],
  recentBlessings: [
    {
      id: 'blessing-1',
      guestName: 'Rohan & Meera Kapoor',
      relation: 'Groom’s Uncle & Aunt',
      goalTitle: 'Our First Home Sanctuary & Teak Living Room',
      giftAmount: 21000,
      serviceFeeAmount: 630,
      totalPaidByGuest: 21630,
      message: 'May your new home always echo with laughter, warmth, and togetherness. Lots of love and blessings!',
      timestamp: '26 Nov 2026',
      transactionRef: 'SHG-DEMO-2026-90142',
    },
    {
      id: 'blessing-2',
      guestName: 'Siddharth & Kavya Nair',
      relation: 'College Friends',
      goalTitle: 'Mediterranean & Coastal Honeymoon Retreat',
      giftAmount: 10000,
      serviceFeeAmount: 300,
      totalPaidByGuest: 10300,
      message: 'Enjoy a sunset dinner by the sea on us! Cannot wait to dance at the Sangeet in Udaipur.',
      timestamp: '25 Nov 2026',
      transactionRef: 'SHG-DEMO-2026-88319',
    },
    {
      id: 'blessing-3',
      guestName: 'Nandini & Vikramjit Deshmukh',
      relation: 'Bride’s Sister & Brother-in-Law',
      goalTitle: 'Artisanal Espresso Bar & Hosting Tableware',
      giftAmount: 5001,
      serviceFeeAmount: 150,
      totalPaidByGuest: 5151,
      message: 'Reserving our spot for the very first Sunday morning espresso in your new kitchen!',
      timestamp: '24 Nov 2026',
      transactionRef: 'SHG-DEMO-2026-87405',
    },
  ],
};

/**
 * TENANT 2: Rahul & Priya (/w/rahul-priya · /c/rahul-priya) — Engagement & Roka Celebration (Floral Romance Theme)
 */
export const INITIAL_RAHUL_PRIYA_DEMO: DemoWeddingData = {
  id: 'wedding_rahul_priya',
  ownerUserId: 'user_rahul_priya',
  ownerEmail: 'rahul.priya@demo.shagunly.in',
  slug: 'rahul-priya',
  celebrationCategory: 'Engagement',
  honoreeRoleLabel: 'Engaged Couple',
  recipientUpiId: 'rahul.priya@okhdfcbank',
  recipientAccountHolder: 'Rahul Malhotra & Priya Sharma',
  coupleNames: 'Rahul & Priya',
  partnerOne: 'Rahul Malhotra',
  partnerTwo: 'Priya Sharma',
  hashtag: '#RahulEngagedToPriya',
  weddingDate: '22 March 2027',
  weddingDateIso: '2027-03-22',
  city: 'Jaipur, Rajasthan',
  venue: 'Rambagh Garden Pavilion, Jaipur',
  welcomeNote:
    'With joyful hearts, we invite you to celebrate our Roka & Engagement ceremony in Jaipur. Your blessings and Shagun toward our future together mean more to us than boxed gifts.',
  thankYouNote:
    'Thank you for showering our engagement milestone with warmth, blessings, and thoughtful Shagun gifts!',
  storyExcerpt:
    'From college debating rivals in Delhi to co-founders of a weekend book club in Bengaluru—seven years of laughter have led us to this spring Roka & Ring Ceremony.',
  fullStory:
    'Seven years ago at St. Stephen’s, we sat on opposite sides of an inter-college debate and ended up talking for four hours over cold coffee afterward. Today we are thrilled to celebrate our Roka & Engagement under the Jaipur bougainvilleas with our families.',
  heroImage: SHAGUNLY_IMAGES.themePalace,
  coupleImage: SHAGUNLY_IMAGES.heroWedding,
  partnerOneImage: SHAGUNLY_IMAGES.heroWedding,
  partnerTwoImage: SHAGUNLY_IMAGES.demoCouple,
  themeId: 'floral-romance',
  publicationStatus: 'published',
  visitsCount: 289,
  onboardingCompleted: true,
  onboardingStep: 10,
  themeConfig: {
    themeId: 'floral-romance',
    primaryColor: '#C2185B',
    accentColor: '#E67E22',
    canvasBg: '#FFF0F5',
    fontPairing: 'classic-serif',
    coverLayout: 'arch-frame',
    animationsEnabled: true,
    sectionVisibility: {
      story: true,
      milestones: true,
      wishlist: true,
      events: true,
      gallery: true,
      guestbook: true,
      thankYou: true,
    },
  },
  privacy: {
    visibility: 'public',
    hideVenue: false,
    hideTargetAmounts: false,
    hideContributionProgress: false,
    hideContributorNamesPublicly: false,
    disableGuestbook: false,
    guestbookModerationEnabled: false,
    deletionRequested: false,
  },
  verification: {
    status: 'verified',
    providerName: 'ShagunShri Direct UPI · Secure QR Lock',
    lastUpdatedDisplay: '25 Nov 2026 · Demo Verified',
    statusMessage:
      'Demonstration UPI QR destination is protected by Secure QR Lock. Real money transfers remain disabled in preview mode.',
  },
  milestones: [
    {
      id: 'rp-ms-1',
      year: 'September 2019',
      title: 'The Debate That Started It All',
      description: 'First met at an inter-college debate in New Delhi.',
    },
    {
      id: 'rp-ms-2',
      year: 'March 2026',
      title: 'Coorg Coffee Estate Proposal',
      description: 'A surprise sunrise proposal amidst misty coffee blossoms in Coorg.',
    },
  ],
  events: [
    {
      id: 'rp-evt-1',
      title: 'Mehendi & Family High Tea',
      date: '21 March 2027',
      time: '1:00 PM Onwards',
      venue: 'The Lotus Lawn, Jaipur',
      dressCode: 'Blush Pink & Mint Pastels',
      description: 'Intimate afternoon of henna, acoustic music, and traditional Rajasthani hospitality.',
    },
    {
      id: 'rp-evt-2',
      title: 'Roka & Ring Ceremony Soirée',
      date: '22 March 2027',
      time: '7:00 PM Onwards',
      venue: 'Rambagh Garden Pavilion, Jaipur',
      dressCode: 'Festive Indo-Western & Pastels',
      description: 'Exchange of rings, family blessings, and celebratory dinner.',
    },
  ],
  wishlist: [
    {
      id: 'rp-goal-1',
      title: 'Engagement & Pre-Wedding Portrait Weekend',
      category: 'Experiences',
      description:
        'A heritage portrait session in Udaipur capturing family memories before our big year ahead.',
      coupleNote: 'Every photograph will become a cherished keepsake for both families!',
      targetAmount: 140000,
      raisedAmount: 82000,
      contributorsCount: 15,
      image: SHAGUNLY_IMAGES.goalHoneymoon,
      suggestedAmounts: [501, 1001, 2101, 5001],
      isActive: true,
      orderIndex: 0,
    },
    {
      id: 'rp-goal-2',
      title: 'Solid Walnut Bookshelf & Reading Nook',
      category: 'Home furniture',
      description:
        'A floor-to-ceiling custom walnut library wall and twin lounge chairs for our Indiranagar home.',
      coupleNote: 'Help us build a shared reading sanctuary for our 600+ books.',
      targetAmount: 110000,
      raisedAmount: 82500,
      contributorsCount: 12,
      image: SHAGUNLY_IMAGES.goalHome,
      suggestedAmounts: [501, 1001, 2101, 5001],
      isActive: true,
      orderIndex: 1,
    },
  ],
  gallery: [
    {
      id: 'rp-gal-1',
      url: SHAGUNLY_IMAGES.heroWedding,
      caption: 'Jaipur Pink Sandstone Archways',
      eventTag: 'Roka Venue',
      orderIndex: 0,
    },
    {
      id: 'rp-gal-2',
      url: SHAGUNLY_IMAGES.demoCouple,
      caption: 'Coorg Proposal Weekend',
      eventTag: 'Proposal',
      orderIndex: 1,
    },
  ],
  guestbook: [
    {
      id: 'rp-gb-1',
      weddingId: 'wedding_rahul_priya',
      guestName: 'Anjali & Devendra Malhotra',
      relation: 'Rahul’s Parents',
      message: 'Seeing the two of you celebrate your Roka & Engagement fills both families with immense joy!',
      createdAtIso: '2026-11-26T10:00:00.000Z',
      displayDate: '26 Nov 2026',
      status: 'approved',
    },
  ],
  contributions: [
    {
      id: 'rp-contrib-1',
      transactionRef: 'SHG-DEMO-2026-77120',
      weddingId: 'wedding_rahul_priya',
      goalId: 'rp-goal-1',
      goalTitle: 'Engagement & Pre-Wedding Portrait Weekend',
      contributorName: 'Anjali & Devendra Malhotra',
      relation: 'Rahul’s Parents',
      isAnonymous: false,
      appliedCommissionPercent: 0,
      appliedCommissionBps: 0,
      giftAmountInr: 21000,
      serviceFeeInr: 0,
      totalPayableInr: 21000,
      giftAmountPaise: 2100000,
      serviceFeePaise: 0,
      totalPayablePaise: 2100000,
      blessingMessage: 'Heartiest congratulations on your Engagement & Roka! God bless you both.',
      createdAtIso: '2026-11-26T10:00:00.000Z',
      displayDate: '26 Nov 2026',
      paymentStatus: 'succeeded',
      settlementStatus: 'allocated_demo',
      bahiKhataStatus: 'confirmed',
      contributionMode: 'wishlist_goal_upi',
    },
  ],
  recentBlessings: [
    {
      id: 'rp-blessing-1',
      guestName: 'Anjali & Devendra Malhotra',
      relation: 'Rahul’s Parents',
      goalTitle: 'Engagement & Pre-Wedding Portrait Weekend',
      giftAmount: 21000,
      serviceFeeAmount: 0,
      totalPaidByGuest: 21000,
      message: 'Heartiest congratulations on your Engagement & Roka! God bless you both.',
      timestamp: '26 Nov 2026',
      transactionRef: 'SHG-DEMO-2026-77120',
    },
  ],
};

/**
 * TENANT 3: Aman & Riya (/w/aman-riya · /c/aman-riya) — Housewarming / Griha Pravesh (Elegant Sage Theme)
 */
export const INITIAL_AMAN_RIYA_DEMO: DemoWeddingData = {
  id: 'wedding_aman_riya',
  ownerUserId: 'user_aman_riya',
  ownerEmail: 'aman.riya@demo.shagunly.in',
  slug: 'aman-riya',
  celebrationCategory: 'Housewarming / Griha Pravesh',
  honoreeRoleLabel: 'New Home Hosts',
  recipientUpiId: 'aman.riya@oksbi',
  recipientAccountHolder: 'Aman Gill & Riya Sen',
  coupleNames: 'Aman & Riya',
  partnerOne: 'Aman Gill',
  partnerTwo: 'Riya Sen',
  hashtag: '#GillSenGrihaPravesh',
  weddingDate: '10 April 2027',
  weddingDateIso: '2027-04-10',
  city: 'Alibaug, Maharashtra',
  venue: 'The Banyan Courtyard Residence, Alibaug',
  welcomeNote:
    'Welcome to our Housewarming & Griha Pravesh celebration! We have just received the keys to our new home and would be honoured by your presence and blessings as we step inside.',
  thankYouNote:
    'Thank you for visiting our new home in Alibaug and blessing our hearth with your warmth, prayers, and thoughtful gifts.',
  storyExcerpt:
    'After three years of sketching floor plans and planting bougainvillea cuttings, we are opening the doors of our sun-lit courtyard home for Vastu Puja and celebratory lunch.',
  fullStory:
    'Designing our home from scratch taught us patience, gratitude, and the joy of gathering loved ones around one long wooden dining table. We look forward to lighting the inaugural lamp together at our Griha Pravesh.',
  heroImage: SHAGUNLY_IMAGES.goalHome,
  coupleImage: SHAGUNLY_IMAGES.goalCulinary,
  partnerOneImage: SHAGUNLY_IMAGES.goalCulinary,
  partnerTwoImage: SHAGUNLY_IMAGES.demoCouple,
  themeId: 'elegant-sage',
  publicationStatus: 'published',
  visitsCount: 194,
  onboardingCompleted: true,
  onboardingStep: 10,
  themeConfig: {
    themeId: 'elegant-sage',
    primaryColor: '#047857',
    accentColor: '#D97706',
    canvasBg: '#ECFDF5',
    fontPairing: 'botanical-modern',
    coverLayout: 'editorial-split',
    animationsEnabled: true,
    sectionVisibility: {
      story: true,
      milestones: true,
      wishlist: true,
      events: true,
      gallery: true,
      guestbook: true,
      thankYou: true,
    },
  },
  privacy: {
    visibility: 'public',
    hideVenue: false,
    hideTargetAmounts: false,
    hideContributionProgress: false,
    hideContributorNamesPublicly: false,
    disableGuestbook: false,
    guestbookModerationEnabled: false,
    deletionRequested: false,
  },
  verification: {
    status: 'verified',
    providerName: 'ShagunShri Direct UPI · Secure QR Lock',
    lastUpdatedDisplay: '27 Nov 2026 · Demo Verified',
    statusMessage:
      'Demonstration UPI QR destination is protected by Secure QR Lock. Real money transfers remain disabled in preview mode.',
  },
  milestones: [
    {
      id: 'ar-ms-1',
      year: 'February 2025',
      title: 'Bhoomi & Blueprint Day',
      description: 'Picked the sunlit corner plot and sketched the banyan courtyard dining room.',
    },
    {
      id: 'ar-ms-2',
      year: 'January 2027',
      title: 'Keys Received & Terrace Garden',
      description: 'Moved our terracotta pots in and prepared the home for Vastu Shanti.',
    },
  ],
  events: [
    {
      id: 'ar-evt-1',
      title: 'Vastu Shanti & Ganesh Puja',
      date: '10 April 2027',
      time: '8:30 AM Onwards',
      venue: 'The Banyan Courtyard Residence, Alibaug',
      dressCode: 'Ivory, Sage & Heritage Handloom',
      description: 'Traditional morning kalash sthapan, auspicious havan, and warm prasad.',
    },
    {
      id: 'ar-evt-2',
      title: 'Griha Pravesh Open-House Feast',
      date: '10 April 2027',
      time: '12:30 PM Onwards',
      venue: 'The Banyan Courtyard Lawn, Alibaug',
      dressCode: 'Smart Festive Casuals',
      description: 'Home-style coastal lunch, terrace tea, and guided house tour.',
    },
  ],
  wishlist: [
    {
      id: 'ar-goal-1',
      title: 'Chef’s Kitchen & Espresso Bar',
      category: 'Home appliances',
      description:
        'A backyard wood-fired pizza oven and bean-to-cup espresso station for Sunday brunches with friends.',
      coupleNote: 'Every guest at our home gets first dibs on fresh sourdough and coffee!',
      targetAmount: 95000,
      raisedAmount: 68500,
      contributorsCount: 14,
      image: SHAGUNLY_IMAGES.goalCulinary,
      suggestedAmounts: [501, 1001, 2101, 5001],
      isActive: true,
      orderIndex: 0,
    },
    {
      id: 'ar-goal-2',
      title: 'Teak Courtyard Dining Table & Lamps',
      category: 'Home furniture',
      description:
        'An 8-seater reclaimed Burma teak dining table and handcrafted brass pendant lights.',
      coupleNote: 'Built to host festivals, family dinners, and warm conversations.',
      targetAmount: 145000,
      raisedAmount: 92000,
      contributorsCount: 10,
      image: SHAGUNLY_IMAGES.goalHome,
      suggestedAmounts: [501, 1001, 2101, 5001],
      isActive: true,
      orderIndex: 1,
    },
  ],
  gallery: [
    {
      id: 'ar-gal-1',
      url: SHAGUNLY_IMAGES.goalHome,
      caption: 'Sunlit Courtyard Living Room',
      eventTag: 'New Home',
      orderIndex: 0,
    },
    {
      id: 'ar-gal-2',
      url: SHAGUNLY_IMAGES.goalCulinary,
      caption: 'Our New Open Kitchen & Breakfast Counter',
      eventTag: 'Kitchen Preview',
      orderIndex: 1,
    },
  ],
  guestbook: [
    {
      id: 'ar-gb-1',
      weddingId: 'wedding_aman_riya',
      guestName: 'Kabir & Tara Sen',
      relation: 'Family & Neighbours',
      message: 'Wishing your new home endless peace, laughter, and delicious sourdough mornings!',
      createdAtIso: '2026-11-26T16:30:00.000Z',
      displayDate: '26 Nov 2026',
      status: 'approved',
    },
  ],
  contributions: [
    {
      id: 'ar-contrib-1',
      transactionRef: 'SHG-DEMO-2026-65902',
      weddingId: 'wedding_aman_riya',
      goalId: 'ar-goal-1',
      goalTitle: 'Chef’s Kitchen & Espresso Bar',
      contributorName: 'Kabir & Tara Sen',
      relation: 'Family & Neighbours',
      isAnonymous: false,
      appliedCommissionPercent: 0,
      appliedCommissionBps: 0,
      giftAmountInr: 11000,
      serviceFeeInr: 0,
      totalPayableInr: 11000,
      giftAmountPaise: 1100000,
      serviceFeePaise: 0,
      totalPayablePaise: 1100000,
      blessingMessage: 'Wishing your new home endless peace, laughter, and delicious sourdough mornings!',
      createdAtIso: '2026-11-26T16:30:00.000Z',
      displayDate: '26 Nov 2026',
      paymentStatus: 'succeeded',
      settlementStatus: 'allocated_demo',
      bahiKhataStatus: 'confirmed',
      contributionMode: 'wishlist_goal_upi',
    },
  ],
  recentBlessings: [
    {
      id: 'ar-blessing-1',
      guestName: 'Kabir & Tara Sen',
      relation: 'Family & Neighbours',
      goalTitle: 'Chef’s Kitchen & Espresso Bar',
      giftAmount: 11000,
      serviceFeeAmount: 0,
      totalPaidByGuest: 11000,
      message: 'Wishing your new home endless peace, laughter, and delicious sourdough mornings!',
      timestamp: '26 Nov 2026',
      transactionRef: 'SHG-DEMO-2026-65902',
    },
  ],
};

/**
 * TENANT 4: Kavya Deshmukh (/w/kavya-50th · /c/kavya-50th) — Milestone Birthday Celebration (Champagne Luxury Theme)
 */
export const INITIAL_KAVYA_BIRTHDAY_DEMO: DemoWeddingData = {
  id: 'wedding_kavya_50th',
  ownerUserId: 'user_kavya_50th',
  ownerEmail: 'kavya.deshmukh@demo.shagunly.in',
  slug: 'kavya-50th',
  celebrationCategory: 'Birthday',
  honoreeRoleLabel: 'Birthday Honoree',
  recipientUpiId: 'kavya.50th@okicici',
  recipientAccountHolder: 'Kavya Deshmukh',
  coupleNames: 'Kavya Deshmukh',
  partnerOne: 'Kavya Deshmukh',
  partnerTwo: '',
  hashtag: '#KavyaTurns50',
  weddingDate: '18 May 2027',
  weddingDateIso: '2027-05-18',
  city: 'Pune, Maharashtra',
  venue: 'The Courtyard Pavilion, Koregaon Park, Pune',
  welcomeNote:
    'Fifty golden years of curiosity, classical music, and unforgettable friendships! Your presence and blessings at this milestone birthday evening are the finest gifts of all.',
  thankYouNote:
    'Thank you from the bottom of my heart for celebrating 50 wonderful years together and contributing toward my ceramics studio and Kashmir trek dream!',
  storyExcerpt:
    'Celebrating five vibrant decades of teaching architecture, classical sitar mornings, and gathering friends from three generations.',
  fullStory:
    'From my first sketchbook in Pune to mentoring young architects for twenty-five years, every chapter has been enriched by the people in this room. Instead of traditional hampers, help fund two lifelong dreams: a home pottery kiln and a spring trek through Kashmir.',
  heroImage: SHAGUNLY_IMAGES.themePalace,
  coupleImage: SHAGUNLY_IMAGES.demoCouple,
  partnerOneImage: SHAGUNLY_IMAGES.demoCouple,
  themeId: 'champagne-luxury',
  publicationStatus: 'published',
  visitsCount: 162,
  onboardingCompleted: true,
  onboardingStep: 10,
  themeConfig: {
    themeId: 'champagne-luxury',
    primaryColor: '#581C87',
    accentColor: '#F59E0B',
    canvasBg: '#F5F3FF',
    fontPairing: 'classic-serif',
    coverLayout: 'cinematic-monogram',
    animationsEnabled: true,
    sectionVisibility: {
      story: true,
      milestones: true,
      wishlist: true,
      events: true,
      gallery: true,
      guestbook: true,
      thankYou: true,
    },
  },
  privacy: {
    visibility: 'public',
    hideVenue: false,
    hideTargetAmounts: false,
    hideContributionProgress: false,
    hideContributorNamesPublicly: false,
    disableGuestbook: false,
    guestbookModerationEnabled: false,
    deletionRequested: false,
  },
  verification: {
    status: 'verified',
    providerName: 'ShagunShri Direct UPI · Secure QR Lock',
    lastUpdatedDisplay: '28 Nov 2026 · Demo Verified',
    statusMessage:
      'Demonstration UPI QR destination is protected by Secure QR Lock. Real money transfers remain disabled in preview mode.',
  },
  milestones: [
    {
      id: 'kd-ms-1',
      year: '1999',
      title: 'First Architectural Studio in Pune',
      description: 'Designed heritage courtyard homes across Maharashtra.',
    },
    {
      id: 'kd-ms-2',
      year: '2027',
      title: 'Golden 50th Milestone Evening',
      description: 'Bringing family, alumni, and music circle friends together.',
    },
  ],
  events: [
    {
      id: 'kd-evt-1',
      title: 'Sunset Jazz, Toast & Birthday Dinner',
      date: '18 May 2027',
      time: '7:00 PM Onwards',
      venue: 'The Courtyard Pavilion, Koregaon Park, Pune',
      dressCode: 'Champagne Gold & Jewel Plum',
      description: 'Candlelit lawn dinner, family memory reel, and live classical-jazz fusion.',
    },
  ],
  wishlist: [
    {
      id: 'kd-goal-1',
      title: 'Home Ceramic Wheel & Studio Kiln',
      category: 'Experiences',
      description:
        'Setting up a serene sunlit corner pottery studio for weekend stoneware crafting.',
      coupleNote: 'Every contributor receives a handmade glazed teacup from batch #1!',
      targetAmount: 85000,
      raisedAmount: 54000,
      contributorsCount: 11,
      image: SHAGUNLY_IMAGES.goalCulinary,
      suggestedAmounts: [501, 1001, 2101, 5001],
      isActive: true,
      orderIndex: 0,
    },
    {
      id: 'kd-goal-2',
      title: 'Kashmir Tulip Valley & Alpine Retreat',
      category: 'International travel',
      description:
        'A two-week sketching retreat through Srinagar, Pahalgam, and Gulmarg alpine meadows.',
      coupleNote: 'Thank you for turning my 50th birthday into an inspiring creative journey.',
      targetAmount: 120000,
      raisedAmount: 71000,
      contributorsCount: 9,
      image: SHAGUNLY_IMAGES.goalHoneymoon,
      suggestedAmounts: [501, 1001, 2101, 5001],
      isActive: true,
      orderIndex: 1,
    },
  ],
  gallery: [
    {
      id: 'kd-gal-1',
      url: SHAGUNLY_IMAGES.themePalace,
      caption: 'Koregaon Park Courtyard Celebration Venue',
      eventTag: 'Birthday Venue',
      orderIndex: 0,
    },
  ],
  guestbook: [
    {
      id: 'kd-gb-1',
      weddingId: 'wedding_kavya_50th',
      guestName: 'Meera & Nikhil Deshmukh',
      relation: 'Sister & Brother-in-Law',
      message: 'Happy 50th Kavya! Wishing you decades more joy, pottery, and music.',
      createdAtIso: '2026-11-27T11:15:00.000Z',
      displayDate: '27 Nov 2026',
      status: 'approved',
    },
  ],
  contributions: [
    {
      id: 'kd-contrib-1',
      transactionRef: 'SHG-DEMO-2026-99104',
      weddingId: 'wedding_kavya_50th',
      goalId: 'kd-goal-1',
      goalTitle: 'Home Ceramic Wheel & Studio Kiln',
      contributorName: 'Meera & Nikhil Deshmukh',
      relation: 'Sister & Brother-in-Law',
      isAnonymous: false,
      appliedCommissionPercent: 0,
      appliedCommissionBps: 0,
      giftAmountInr: 11000,
      serviceFeeInr: 0,
      totalPayableInr: 11000,
      giftAmountPaise: 1100000,
      serviceFeePaise: 0,
      totalPayablePaise: 1100000,
      blessingMessage: 'Happy 50th Kavya! Can’t wait for our first handmade ceramic cups.',
      createdAtIso: '2026-11-27T11:15:00.000Z',
      displayDate: '27 Nov 2026',
      paymentStatus: 'succeeded',
      settlementStatus: 'allocated_demo',
      bahiKhataStatus: 'confirmed',
      contributionMode: 'wishlist_goal_upi',
    },
  ],
  recentBlessings: [
    {
      id: 'kd-blessing-1',
      guestName: 'Meera & Nikhil Deshmukh',
      relation: 'Sister & Brother-in-Law',
      goalTitle: 'Home Ceramic Wheel & Studio Kiln',
      giftAmount: 11000,
      serviceFeeAmount: 0,
      totalPaidByGuest: 11000,
      message: 'Happy 50th Kavya! Can’t wait for our first handmade ceramic cups.',
      timestamp: '27 Nov 2026',
      transactionRef: 'SHG-DEMO-2026-99104',
    },
  ],
};

export const INITIAL_SEEDED_WEDDINGS: DemoWeddingData[] = [
  INITIAL_AARAV_ANANYA_DEMO,
  INITIAL_RAHUL_PRIYA_DEMO,
  INITIAL_AMAN_RIYA_DEMO,
  INITIAL_KAVYA_BIRTHDAY_DEMO,
];

export interface FaqItem {
  id: string;
  category: 'For Celebration Hosts' | 'For Guests' | 'Pricing & 0% Commission';
  question: string;
  answer: string;
}

export const SHAGUNLY_FAQS: FaqItem[] = [
  {
    id: 'faq-1',
    category: 'Pricing & 0% Commission',
    question: 'Does ShagunShri really charge 0% commission on Shagun and wishlist gifts?',
    answer:
      'Yes — 100% Shagun, 0% Commission. Unlike commission-based registries that deduct 3% or charge guest service fees, ShagunShri lets guests send Shagun and wishlist contributions directly to the recipient’s own UPI QR code. Every single rupee goes directly to the family.',
  },
  {
    id: 'faq-2',
    category: 'Pricing & 0% Commission',
    question: 'How does ShagunShri work without monthly subscriptions or gift commissions?',
    answer:
      'Registration is free on our Shubh (₹0) plan, and you can upgrade anytime to one of our 6 one-time joining fee memberships (Samriddhi ₹399 to Shahi ₹4,299) or add flexible guest/event packs based on your celebration size. There are zero compulsory monthly subscriptions.',
  },
  {
    id: 'faq-3',
    category: 'For Celebration Hosts',
    question: 'Which occasions and celebrations does ShagunShri support?',
    answer:
      'ShagunShri is built for Every Occasion, Every Celebration — including Weddings, Engagements, Birthdays, Anniversaries, Housewarming / Griha Pravesh, Naming Ceremonies, Baby Showers, Farewells, Graduations, Retirements, Business Inaugurations, Religious Celebrations, and Custom Celebrations.',
  },
  {
    id: 'faq-4',
    category: 'For Guests',
    question: 'How do Direct UPI Gifting and the Dedicated Gift Wishlist work together?',
    answer:
      'Guests can either send direct Shagun of any auspicious amount (₹501, ₹1,001, ₹2,101, ₹5,001) or contribute towards a specific Gift Wishlist item (full or partial contribution). After paying via the host’s direct UPI QR code, guests report their contribution and blessing on the website.',
  },
  {
    id: 'faq-5',
    category: 'For Celebration Hosts',
    question: 'How does the Digital Bahi-Khata protect wishlist accuracy?',
    answer:
      'When a guest reports a Direct UPI payment, it is recorded as a Pending Reported Contribution in your Digital Bahi-Khata ledger. Once you verify receipt in your bank/UPI app and click Confirm, the contribution is added to your Confirmed Wishlist Progress.',
  },
  {
    id: 'faq-6',
    category: 'Pricing & 0% Commission',
    question: 'Can I customise my membership with extra guests, events, or validity?',
    answer:
      'Yes! Any paid membership (Samriddhi and above) can be paired with configurable Guest Add-Ons (+25 to +1,000 guests), Event Add-Ons (+1 to +10 events), and Validity or Premium Feature Add-Ons. Our smart package builder even recommends when upgrading to the next tier saves you money.',
  },
];
