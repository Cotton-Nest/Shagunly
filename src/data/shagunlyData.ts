/**
 * Shagunly Multi-Tenant SaaS Data Architecture & Seeded Couples (Step 1 + Step 2)
 *
 * Preserves all Step 1 homepage exports while adding the complete Multi-Tenant SaaS
 * data schema, 5 distinct wedding website themes, integer-paise 3% commission engine,
 * 8 predefined wishlist categories, and 3 independent fictional couple tenants:
 * 1. Aarav & Ananya (/w/aarav-ananya) — Royal Heritage
 * 2. Rahul & Priya (/w/rahul-priya) — Floral Romance
 * 3. Aman & Riya (/w/aman-riya) — Elegant Sage
 */

export const SHAGUNLY_BRAND = {
  name: 'Shagunly',
  primaryTagline: 'Turn Wedding Gifts Into Dreams.',
  secondaryTagline: 'A little shagun. A lifetime of happiness.',
  defaultServiceFeePercent: 3,
  defaultServiceFeeBps: 300, // 3.00% in integer basis points
  heroHeadline: 'Turn Wedding Gifts Into Dreams.',
  heroDescription:
    'Celebrate your new beginning with meaningful gifts. Create your personalised wedding wishlist and let your loved ones contribute towards the dreams that matter most.',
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
  | 'champagne-luxury';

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
  raisedAmount: number; // in INR (simulated verified total)
  contributorsCount: number;
  image: string;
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
  /** Applicable commission rate locked at creation time (e.g. 3% / 300 bps) */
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
  textColor: string;
  borderColor: string;
  previewImage: string;
  typographyNote: string;
  defaultCoverLayout: CoverLayoutStyle;
  defaultFontPairing: FontPairingStyle;
  ornamentStyle: 'heritage-jharokha' | 'minimal-hairline' | 'floral-lotus' | 'botanical-sage' | 'champagne-monogram';
}

/**
 * Five genuinely distinct wedding website themes required by Step 2 Section 8:
 * 1. Royal Heritage
 * 2. Modern Minimal
 * 3. Floral Romance
 * 4. Elegant Sage
 * 5. Champagne Luxury
 */
export const WEDDING_THEMES: WeddingThemeSpec[] = [
  {
    id: 'royal-heritage',
    name: 'Royal Heritage',
    tier: 'Included Free',
    tagline: 'Deep maroon, royal gold, traditional Indian wedding motifs & luxury ornamental borders.',
    description:
      'Inspired by lakeside sandstone palaces and traditional zari invitations. Features regal arch-framed hero portraits, ornamental corner borders, and deep maroon & gold accents.',
    canvasBg: '#FAF7F2',
    surfaceBg: '#FFFFFF',
    primaryColor: '#782F40',
    accentColor: '#B89A5E',
    textColor: '#262626',
    borderColor: '#E4D5C3',
    previewImage: SHAGUNLY_IMAGES.themePalace,
    typographyNote: 'Cormorant Garamond Display · Plus Jakarta Sans Body',
    defaultCoverLayout: 'arch-frame',
    defaultFontPairing: 'cormorant-jakarta',
    ornamentStyle: 'heritage-jharokha',
  },
  {
    id: 'modern-minimal',
    name: 'Modern Minimal',
    tier: 'Included Free',
    tagline: 'Ivory and charcoal, clean editorial typography, minimal decorative elements & spacious layouts.',
    description:
      'An architectural, gallery-inspired layout crafted for contemporary couples who appreciate crisp editorial grids, generous whitespace, and understated quiet luxury.',
    canvasBg: '#FCFBF9',
    surfaceBg: '#FFFFFF',
    primaryColor: '#262626',
    accentColor: '#B89A5E',
    textColor: '#1E1E1E',
    borderColor: '#E5E0D8',
    previewImage: SHAGUNLY_IMAGES.demoCouple,
    typographyNote: 'Editorial Sans & High-Contrast Serif · Asymmetric Split',
    defaultCoverLayout: 'editorial-split',
    defaultFontPairing: 'editorial-clean',
    ornamentStyle: 'minimal-hairline',
  },
  {
    id: 'floral-romance',
    name: 'Floral Romance',
    tier: 'Included Free',
    tagline: 'Blush pink and cream, delicate floral illustrations & soft transitions.',
    description:
      'A poetic celebration of daytime garden pheras and pastel ceremonies, adorned with delicate lotus and mogra line art, soft rosewood tones, and romantic editorial cards.',
    canvasBg: '#FDF8F8',
    surfaceBg: '#FFFFFF',
    primaryColor: '#8E3B4E',
    accentColor: '#C88A94',
    textColor: '#2C2225',
    borderColor: '#F0D9DC',
    previewImage: SHAGUNLY_IMAGES.heroWedding,
    typographyNote: 'Cormorant Garamond Italic · Soft Floral Accents',
    defaultCoverLayout: 'arch-frame',
    defaultFontPairing: 'classic-serif',
    ornamentStyle: 'floral-lotus',
  },
  {
    id: 'elegant-sage',
    name: 'Elegant Sage',
    tier: 'Included Free',
    tagline: 'Sage green and ivory, botanical illustrations & contemporary natural aesthetic.',
    description:
      'Designed for coastal, forest, and courtyard destination weddings. Combines organic sage green, warm alabaster ivory, and fine botanical foliage vignettes.',
    canvasBg: '#F6F8F5',
    surfaceBg: '#FFFFFF',
    primaryColor: '#365341',
    accentColor: '#A38F65',
    textColor: '#232B25',
    borderColor: '#D8E0D7',
    previewImage: SHAGUNLY_IMAGES.goalHome,
    typographyNote: 'Botanical Serif Display · Natural Editorial Layout',
    defaultCoverLayout: 'editorial-split',
    defaultFontPairing: 'botanical-modern',
    ornamentStyle: 'botanical-sage',
  },
  {
    id: 'champagne-luxury',
    name: 'Champagne Luxury',
    tier: 'Future Premium Preview',
    tagline: 'Champagne and muted gold, premium editorial layouts & refined typography.',
    description:
      'Gilded champagne cards, double-hairline couture frames, and centered monogram crests tailored for black-tie receptions and multi-day palace celebrations.',
    canvasBg: '#FBF8F2',
    surfaceBg: '#FFFDF9',
    primaryColor: '#6B4F2A',
    accentColor: '#B89A5E',
    textColor: '#26221E',
    borderColor: '#DFC9A6',
    previewImage: SHAGUNLY_IMAGES.goalCulinary,
    typographyNote: 'Couture Monogram Crest · Gilded Editorial Frames',
    defaultCoverLayout: 'cinematic-monogram',
    defaultFontPairing: 'cormorant-jakarta',
    ornamentStyle: 'champagne-monogram',
  },
];

export function resolveWeddingTheme(themeId?: string): WeddingThemeSpec {
  if (!themeId) return WEDDING_THEMES[0];
  // Map legacy Step 1 theme IDs cleanly to the 5 canonical Step 2 themes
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
    primaryColor: '#782F40',
    accentColor: '#B89A5E',
    canvasBg: '#FAF7F2',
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
      contributorsCount: 18,
      image: SHAGUNLY_IMAGES.goalHoneymoon,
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
      contributorsCount: 24,
      image: SHAGUNLY_IMAGES.goalHome,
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
      raisedAmount: 52000,
      contributorsCount: 11,
      image: SHAGUNLY_IMAGES.goalCulinary,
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
      contributorsCount: 9,
      image: SHAGUNLY_IMAGES.themePalace,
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
      id: 'contrib-1',
      transactionRef: 'SHG-DEMO-2026-90142',
      weddingId: 'wedding_aarav_ananya',
      goalId: 'goal-home',
      goalTitle: 'Our First Home Sanctuary & Teak Living Room',
      contributorName: 'Rohan & Meera Kapoor',
      relation: 'Groom’s Uncle & Aunt',
      isAnonymous: false,
      giftAmountInr: 21000,
      serviceFeeInr: 630,
      totalPayableInr: 21630,
      giftAmountPaise: 2100000,
      serviceFeePaise: 63000,
      totalPayablePaise: 2163000,
      blessingMessage: 'May your new home always echo with laughter, warmth, and togetherness. Lots of love and blessings!',
      createdAtIso: '2026-11-26T14:20:00.000Z',
      displayDate: '26 Nov 2026',
      paymentStatus: 'succeeded',
      settlementStatus: 'allocated_demo',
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
      giftAmountInr: 10000,
      serviceFeeInr: 300,
      totalPayableInr: 10300,
      giftAmountPaise: 1000000,
      serviceFeePaise: 30000,
      totalPayablePaise: 1030000,
      blessingMessage: 'Enjoy a sunset dinner by the sea on us! Cannot wait to dance at the Sangeet in Udaipur.',
      createdAtIso: '2026-11-25T18:10:00.000Z',
      displayDate: '25 Nov 2026',
      paymentStatus: 'succeeded',
      settlementStatus: 'allocated_demo',
    },
    {
      id: 'contrib-3',
      transactionRef: 'SHG-DEMO-2026-87405',
      weddingId: 'wedding_aarav_ananya',
      goalId: 'goal-culinary',
      goalTitle: 'Artisanal Espresso Bar & Hosting Tableware',
      contributorName: 'Nandini & Vikramjit Deshmukh',
      relation: 'Bride’s Sister & Brother-in-Law',
      isAnonymous: false,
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
 * TENANT 2: Rahul & Priya (/w/rahul-priya) — Floral Romance Theme
 */
export const INITIAL_RAHUL_PRIYA_DEMO: DemoWeddingData = {
  id: 'wedding_rahul_priya',
  ownerUserId: 'user_rahul_priya',
  ownerEmail: 'rahul.priya@demo.shagunly.in',
  slug: 'rahul-priya',
  coupleNames: 'Rahul & Priya',
  partnerOne: 'Rahul Malhotra',
  partnerTwo: 'Priya Sharma',
  hashtag: '#RahulKiPriya',
  weddingDate: '22 March 2027',
  weddingDateIso: '2027-03-22',
  city: 'Jaipur, Rajasthan',
  venue: 'Rambagh Garden Pavilion, Jaipur',
  welcomeNote:
    'With joyful hearts, we invite you to celebrate our union in the Pink City. Your blessings and contributions towards our shared dreams mean more to us than any physical gift.',
  thankYouNote:
    'Thank you for showering us with your love, blessings, and thoughtful shagun gifts as we begin our new chapter together in Bengaluru!',
  storyExcerpt:
    'From college debating rivals in Delhi to co-founders of a cozy weekend book club in Bengaluru—seven years of laughter have led us to this spring celebration in Jaipur.',
  fullStory:
    'Seven years ago at St. Stephen’s, we sat on opposite sides of an inter-college debate and ended up talking for four hours over cold coffee afterward. Moving to Bengaluru together taught us how to build a home filled with books, filter kaapi, and rescue pups. We cannot wait to celebrate under the Jaipur bougainvilleas with all of you.',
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
    primaryColor: '#8E3B4E',
    accentColor: '#C88A94',
    canvasBg: '#FDF8F8',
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
    status: 'under_review',
    providerName: 'Cashfree Easy Split (Prepared Workflow)',
    lastUpdatedDisplay: '25 Nov 2026 · Demo Under Review',
    statusMessage:
      'Demonstration onboarding review in progress. Live payout onboarding will be handled directly by the payment provider in Step 3.',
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
      year: 'March 2024',
      title: 'Coorg Coffee Estate Proposal',
      description: 'A surprise sunrise proposal amidst misty coffee blossoms in Coorg.',
    },
  ],
  events: [
    {
      id: 'rp-evt-1',
      title: 'Haldi & Rose Petal Carnival',
      date: '21 March 2027',
      time: '11:00 AM Onwards',
      venue: 'The Lotus Lawn, Jaipur',
      dressCode: 'Sunshine Yellow & Blush Pink',
      description: 'Marigold showers, dhol beats, and traditional Rajasthani thandai.',
    },
    {
      id: 'rp-evt-2',
      title: 'Daytime Garden Pheras',
      date: '22 March 2027',
      time: '4:00 PM Onwards',
      venue: 'Rambagh Garden Pavilion, Jaipur',
      dressCode: 'Pastel Organza & Ivory Sherwanis',
      description: 'An intimate floral mandap ceremony at golden hour.',
    },
  ],
  wishlist: [
    {
      id: 'rp-goal-1',
      title: 'Kyoto & Hokkaido Autumn Honeymoon',
      category: 'International travel',
      description:
        'Riding the Shinkansen, staying in a traditional ryokan in Kyoto, and exploring serene bamboo forests together.',
      coupleNote: 'Japan has been at the very top of our travel bucket list since college!',
      targetAmount: 240000,
      raisedAmount: 148000,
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
      coupleNote: 'Help us build a home for our 600+ books and weekend reading afternoons.',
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
      eventTag: 'Save the Date',
      orderIndex: 0,
    },
    {
      id: 'rp-gal-2',
      url: SHAGUNLY_IMAGES.demoCouple,
      caption: 'Coorg Engagement Weekend',
      eventTag: 'Engagement',
      orderIndex: 1,
    },
  ],
  guestbook: [
    {
      id: 'rp-gb-1',
      weddingId: 'wedding_rahul_priya',
      guestName: 'Anjali & Devendra Malhotra',
      relation: 'Groom’s Parents',
      message: 'Seeing the two of you build your life together fills us with immense pride. God bless you both!',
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
      goalTitle: 'Kyoto & Hokkaido Autumn Honeymoon',
      contributorName: 'Anjali & Devendra Malhotra',
      relation: 'Groom’s Parents',
      isAnonymous: false,
      giftAmountInr: 51000,
      serviceFeeInr: 1530,
      totalPayableInr: 52530,
      giftAmountPaise: 5100000,
      serviceFeePaise: 153000,
      totalPayablePaise: 5253000,
      blessingMessage: 'Seeing the two of you build your life together fills us with immense pride. God bless you both!',
      createdAtIso: '2026-11-26T10:00:00.000Z',
      displayDate: '26 Nov 2026',
      paymentStatus: 'succeeded',
      settlementStatus: 'allocated_demo',
    },
  ],
  recentBlessings: [
    {
      id: 'rp-blessing-1',
      guestName: 'Anjali & Devendra Malhotra',
      relation: 'Groom’s Parents',
      goalTitle: 'Kyoto & Hokkaido Autumn Honeymoon',
      giftAmount: 51000,
      serviceFeeAmount: 1530,
      totalPaidByGuest: 52530,
      message: 'Seeing the two of you build your life together fills us with immense pride. God bless you both!',
      timestamp: '26 Nov 2026',
      transactionRef: 'SHG-DEMO-2026-77120',
    },
  ],
};

/**
 * TENANT 3: Aman & Riya (/w/aman-riya) — Elegant Sage Theme
 */
export const INITIAL_AMAN_RIYA_DEMO: DemoWeddingData = {
  id: 'wedding_aman_riya',
  ownerUserId: 'user_aman_riya',
  ownerEmail: 'aman.riya@demo.shagunly.in',
  slug: 'aman-riya',
  coupleNames: 'Aman & Riya',
  partnerOne: 'Aman Gill',
  partnerTwo: 'Riya Sen',
  hashtag: '#AmanFoundHisRiya',
  weddingDate: '10 April 2027',
  weddingDateIso: '2027-04-10',
  city: 'Alibaug, Maharashtra',
  venue: 'The Banyan Grove Coastal Estate, Alibaug',
  welcomeNote:
    'Welcome to our coastal wedding celebration! We are celebrating an intimate weekend by the sea and would be honoured if you help us launch our culinary and travel dreams.',
  thankYouNote:
    'Thank you for crossing the sea to celebrate with us in Alibaug and for blessing our future adventures with so much love.',
  storyExcerpt:
    'Two food lovers who bonded over sourdough baking and coastal cycling trails—bringing Punjabi exuberance and Bengali warmth together by the Arabian Sea.',
  fullStory:
    'When a Punjabi architect meets a Bengali marine biologist on a cycling trail in South Mumbai, every weekend turns into a culinary adventure. We chose an open-air banyan grove in Alibaug to celebrate our union surrounded by sea breeze, acoustic music, and our closest loved ones.',
  heroImage: SHAGUNLY_IMAGES.goalHome,
  coupleImage: SHAGUNLY_IMAGES.goalCulinary,
  partnerOneImage: SHAGUNLY_IMAGES.goalCulinary,
  partnerTwoImage: SHAGUNLY_IMAGES.goalHoneymoon,
  themeId: 'elegant-sage',
  publicationStatus: 'published',
  visitsCount: 194,
  onboardingCompleted: true,
  onboardingStep: 10,
  themeConfig: {
    themeId: 'elegant-sage',
    primaryColor: '#365341',
    accentColor: '#A38F65',
    canvasBg: '#F6F8F5',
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
    status: 'pending',
    providerName: 'Cashfree Easy Split (Prepared Workflow)',
    lastUpdatedDisplay: '27 Nov 2026 · Demo Pending',
    statusMessage:
      'Demonstration verification is pending submission. Real financial onboarding is inactive during Step 2.',
  },
  milestones: [
    {
      id: 'ar-ms-1',
      year: 'January 2022',
      title: 'Colaba Sunrise Cycling Trail',
      description: 'Met on a Sunday morning coastal ride followed by Irani chai.',
    },
    {
      id: 'ar-ms-2',
      year: 'August 2025',
      title: 'Alibaug Ferry Proposal',
      description: 'Engaged at sunset aboard a private sailboat off Mandwa Jetty.',
    },
  ],
  events: [
    {
      id: 'ar-evt-1',
      title: 'Sundowner Acoustic Welcome',
      date: '09 April 2027',
      time: '5:00 PM Onwards',
      venue: 'The Coconut Grove Deck, Alibaug',
      dressCode: 'Linen Neutrals & Sage Greens',
      description: 'Coastal tapas, live acoustic guitar, and sunset toasts by the beach.',
    },
    {
      id: 'ar-evt-2',
      title: 'Banyan Tree Anand Karaj & Subho Drishti',
      date: '10 April 2027',
      time: '4:30 PM Onwards',
      venue: 'The Banyan Grove Lawn, Alibaug',
      dressCode: 'Ivory, Sage & Heritage Handloom',
      description: 'A heartfelt fusion ceremony celebrating both Punjabi and Bengali traditions.',
    },
  ],
  wishlist: [
    {
      id: 'ar-goal-1',
      title: 'Chef’s Kitchen & Wood-Fired Pizza Oven',
      category: 'Experiences',
      description:
        'A backyard terracotta wood-fired oven and professional bakeware for our weekend supper club with friends.',
      coupleNote: 'Get ready for artisanal sourdough pizzas on our terrace!',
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
      title: 'Great Barrier Reef Diving Expedition',
      category: 'Dream honeymoon',
      description:
        'Scuba diving certifications and a liveaboard coral reef conservation expedition for our honeymoon.',
      coupleNote: 'Fulfilling Riya’s marine biology dream together!',
      targetAmount: 195000,
      raisedAmount: 112000,
      contributorsCount: 10,
      image: SHAGUNLY_IMAGES.goalHoneymoon,
      suggestedAmounts: [501, 1001, 2101, 5001],
      isActive: true,
      orderIndex: 1,
    },
  ],
  gallery: [
    {
      id: 'ar-gal-1',
      url: SHAGUNLY_IMAGES.goalCulinary,
      caption: 'Sunday Morning Sourdough & Espresso Rituals',
      eventTag: 'Our Story',
      orderIndex: 0,
    },
    {
      id: 'ar-gal-2',
      url: SHAGUNLY_IMAGES.goalHoneymoon,
      caption: 'Sailing Across the Arabian Sea to Alibaug',
      eventTag: 'Proposal Day',
      orderIndex: 1,
    },
  ],
  guestbook: [
    {
      id: 'ar-gb-1',
      weddingId: 'wedding_aman_riya',
      guestName: 'Kabir & Tara Sen',
      relation: 'Bride’s Brother & Sister-in-Law',
      message: 'Best fusion wedding of the decade! Can’t wait for the sourdough pizza nights.',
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
      goalTitle: 'Chef’s Kitchen & Wood-Fired Pizza Oven',
      contributorName: 'Kabir & Tara Sen',
      relation: 'Bride’s Brother & Sister-in-Law',
      isAnonymous: false,
      giftAmountInr: 11000,
      serviceFeeInr: 330,
      totalPayableInr: 11330,
      giftAmountPaise: 1100000,
      serviceFeePaise: 33000,
      totalPayablePaise: 1133000,
      blessingMessage: 'Best fusion wedding of the decade! Can’t wait for the sourdough pizza nights.',
      createdAtIso: '2026-11-26T16:30:00.000Z',
      displayDate: '26 Nov 2026',
      paymentStatus: 'succeeded',
      settlementStatus: 'allocated_demo',
    },
  ],
  recentBlessings: [
    {
      id: 'ar-blessing-1',
      guestName: 'Kabir & Tara Sen',
      relation: 'Bride’s Brother & Sister-in-Law',
      goalTitle: 'Chef’s Kitchen & Wood-Fired Pizza Oven',
      giftAmount: 11000,
      serviceFeeAmount: 330,
      totalPaidByGuest: 11330,
      message: 'Best fusion wedding of the decade! Can’t wait for the sourdough pizza nights.',
      timestamp: '26 Nov 2026',
      transactionRef: 'SHG-DEMO-2026-65902',
    },
  ],
};

export const INITIAL_SEEDED_WEDDINGS: DemoWeddingData[] = [
  INITIAL_AARAV_ANANYA_DEMO,
  INITIAL_RAHUL_PRIYA_DEMO,
  INITIAL_AMAN_RIYA_DEMO,
];

export interface FaqItem {
  id: string;
  category: 'For Couples' | 'For Wedding Guests' | 'Pricing & Transparency';
  question: string;
  answer: string;
}

export const SHAGUNLY_FAQS: FaqItem[] = [
  {
    id: 'faq-1',
    category: 'For Couples',
    question: 'Is creating a wedding website and dream wishlist on Shagunly really free?',
    answer:
      'Yes. Creating your personalised Shagunly wedding page (/w/your-names), adding your celebration itinerary, and publishing unlimited dream wishlist goals is completely free for couples.',
  },
  {
    id: 'faq-2',
    category: 'Pricing & Transparency',
    question: 'How does the 3% platform service fee work?',
    answer:
      'Shagunly charges a transparent 3% platform service fee on successful gift contributions. This service fee is displayed separately to the wedding guest at the time of contribution (calculated accurately in integer paise), so 100% of the intended gift amount is allocated to the couple (subject to standard payment processing arrangements).',
  },
  {
    id: 'faq-3',
    category: 'For Wedding Guests',
    question: 'Why do couples prefer Shagunly over traditional boxed wedding gifts?',
    answer:
      'Modern Indian couples often receive dozens of duplicate appliances, dinner sets, or cash envelopes that are difficult to track. With Shagunly, guests contribute directly towards meaningful milestones—such as a honeymoon experience, a first home down payment, or an heirloom commission—accompanied by a personal blessing.',
  },
  {
    id: 'faq-4',
    category: 'For Wedding Guests',
    question: 'Can guests choose auspicious shagun amounts like ₹501, ₹1,001, ₹2,101, or ₹5,001?',
    answer:
      'Absolutely. Every wishlist goal comes with quick auspicious shagun presets (₹501, ₹1,001, ₹2,101, ₹5,001) as well as a custom amount option and anonymous gifting toggle so loved ones can contribute whatever feels most meaningful.',
  },
  {
    id: 'faq-5',
    category: 'For Couples',
    question: 'How do personalised /w/couple-slug URLs and multi-tenant isolation work?',
    answer:
      'Every couple gets an independent wedding dashboard and a unique URL (/w/aarav-ananya, /w/rahul-priya, /w/aman-riya) under the Shagunly platform. In Step 2 Demonstration Mode, all tenants run on isolated browser storage; cross-device live cloud hosting activates in Step 3.',
  },
  {
    id: 'faq-6',
    category: 'Pricing & Transparency',
    question: 'Will there be optional premium wedding themes in the future?',
    answer:
      'Yes. While core wedding website creation and signature themes are free, couples will have the option to unlock bespoke editorial themes and custom invitation suites in future releases.',
  },
];
