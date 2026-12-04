/**
 * ShagunShri V2.0 — Phase 1: Business Model Migration & Membership Architecture
 *
 * Brand Name: ShagunShri
 * Official Tagline: Shagun se sapno tak...
 * Primary Positioning: Celebration Management & Digital Gifting Platform
 * Marketing Headline: Every Occasion. Every Celebration.
 * Core Marketing Message: 100% Shagun. 0% Commission.
 *
 * CRITICAL FINANCIAL & SECURITY RULES:
 * - All monetary values are stored and calculated in integer paise (1 INR = 100 paise)
 *   to prevent floating-point calculation errors.
 * - Direct UPI Gifting has 0% platform commission and ₹0 guest service fee across all plans.
 * - Higher membership plans inherit all lower-plan feature entitlements, with higher
 *   numerical limits replacing lower limits.
 * - Unimplemented roadmap features are explicitly marked with `implementationStatus: 'coming_soon'`
 *   so the UI never displays misleading working-looking buttons for planned features.
 */

import {
  HERO_DESIGNS_CATALOG,
  HERO_PHOTO_FRAMES,
  HERO_DECORATIVE_DIVIDERS,
  TIER_HEADER_ALLOWANCE,
  TIER_FRAME_ALLOWANCE,
  TIER_DIVIDER_ALLOWANCE,
  type HeroDesignId,
  type HeroPhotoFrameId,
  type HeroDividerId,
} from './heroDesigns';

export type CelebrationCategorySlug =
  | 'wedding'
  | 'engagement'
  | 'birthday'
  | 'anniversary'
  | 'housewarming'
  | 'naming_ceremony'
  | 'baby_shower'
  | 'farewell'
  | 'graduation'
  | 'retirement'
  | 'business_inauguration'
  | 'religious_celebration'
  | 'custom_celebration'
  | 'Wedding'
  | 'Engagement'
  | 'Birthday'
  | 'Anniversary'
  | 'Housewarming / Griha Pravesh'
  | 'Naming ceremony'
  | 'Baby shower'
  | 'Farewell'
  | 'Graduation'
  | 'Retirement'
  | 'Business inauguration'
  | 'Religious celebrations'
  | 'Custom celebration'
  | string;

export type CelebrationCategoryType = CelebrationCategorySlug;

export interface CelebrationCategoryMeta {
  id: string;
  slug: CelebrationCategorySlug;
  label: string;
  title: string;
  hindiSubtitle: string;
  description: string;
  defaultIcon: string;
}

export const CELEBRATION_CATEGORIES: CelebrationCategoryMeta[] = [
  {
    id: 'cat_wedding',
    slug: 'wedding',
    label: 'Wedding',
    title: 'Wedding',
    hindiSubtitle: 'शुभ विवाह समारोह',
    description: 'Complete multi-event Indian wedding website, invitation card studio, wishlist & Digital Bahi-Khata.',
    defaultIcon: 'sparkles',
  },
  {
    id: 'cat_engagement',
    slug: 'engagement',
    label: 'Engagement',
    title: 'Engagement',
    hindiSubtitle: 'सगाई / रोका समारोह',
    description: 'Ring ceremony & Roka celebration page with RSVP, Digital Invitation Card & Direct UPI Shagun.',
    defaultIcon: 'heart',
  },
  {
    id: 'cat_birthday',
    slug: 'birthday',
    label: 'Birthday',
    title: 'Birthday',
    hindiSubtitle: 'जन्मदिन उत्सव',
    description: 'First birthday, milestone 50th/60th birthday celebrations, curated gift wishlist & guest blessings.',
    defaultIcon: 'cake',
  },
  {
    id: 'cat_anniversary',
    slug: 'anniversary',
    label: 'Anniversary',
    title: 'Anniversary',
    hindiSubtitle: 'विवाह वर्षगांठ',
    description: 'Silver & Golden Jubilee anniversary celebrations, family story timeline & Direct UPI gifting.',
    defaultIcon: 'crown',
  },
  {
    id: 'cat_housewarming',
    slug: 'housewarming',
    label: 'Housewarming / Griha Pravesh',
    title: 'Housewarming / Griha Pravesh',
    hindiSubtitle: 'गृह प्रवेश समारोह',
    description: 'Auspicious new home Griha Pravesh invitation, home appliance/furniture wishlist & Bahi-Khata.',
    defaultIcon: 'home',
  },
  {
    id: 'cat_naming_ceremony',
    slug: 'naming_ceremony',
    label: 'Naming ceremony',
    title: 'Naming ceremony',
    hindiSubtitle: 'नामकरण संस्कार',
    description: 'Naamkaran Sanskar & cradle ceremony invitation with baby milestone wishlist & blessings ledger.',
    defaultIcon: 'star',
  },
  {
    id: 'cat_baby_shower',
    slug: 'baby_shower',
    label: 'Baby shower',
    title: 'Baby shower',
    hindiSubtitle: 'गोद भराई समारोह',
    description: 'Godh Bharai & baby shower celebration page with nursery gift registry and 0% commission UPI shagun.',
    defaultIcon: 'gift',
  },
  {
    id: 'cat_farewell',
    slug: 'farewell',
    label: 'Farewell',
    title: 'Farewell',
    hindiSubtitle: 'विदाई एवं शुभकामना समारोह',
    description: 'Bon voyage, relocation, or team farewell celebration with group gift wishlist & guestbook.',
    defaultIcon: 'compass',
  },
  {
    id: 'cat_graduation',
    slug: 'graduation',
    label: 'Graduation',
    title: 'Graduation',
    hindiSubtitle: 'दीक्षांत समारोह',
    description: 'Convocation & academic milestone celebration with future dreams fund and family blessings.',
    defaultIcon: 'award',
  },
  {
    id: 'cat_retirement',
    slug: 'retirement',
    label: 'Retirement',
    title: 'Retirement',
    hindiSubtitle: 'सेवानिवृत्ति सम्मान समारोह',
    description: 'Honour a distinguished career with a tribute timeline, memories book, and retirement travel wishlist.',
    defaultIcon: 'sun',
  },
  {
    id: 'cat_business_inauguration',
    slug: 'business_inauguration',
    label: 'Business inauguration',
    title: 'Business inauguration',
    hindiSubtitle: 'शुभारंभ / उद्घाटन समारोह',
    description: 'New office, showroom, or clinic Shubharambh invitation with RSVP and auspicious digital blessings.',
    defaultIcon: 'briefcase',
  },
  {
    id: 'cat_religious_celebration',
    slug: 'religious_celebration',
    label: 'Religious celebrations',
    title: 'Religious celebrations',
    hindiSubtitle: 'धार्मिक अनुष्ठान एवं पूजा',
    description: 'Mata Ki Chowki, Satyanarayan Katha, Upanayan Sanskar, or community festive gathering.',
    defaultIcon: 'flame',
  },
  {
    id: 'cat_custom_celebration',
    slug: 'custom_celebration',
    label: 'Custom celebration',
    title: 'Custom celebration',
    hindiSubtitle: 'विशेष पारिवारिक उत्सव',
    description: 'Design a bespoke celebration page and Direct UPI gift wishlist for any special family occasion.',
    defaultIcon: 'sparkles',
  },
];

export type MembershipPlanId =
  | 'shubh'
  | 'samriddhi'
  | 'saubhagya'
  | 'utsav'
  | 'maharaja'
  | 'rajsi'
  | 'shahi'
  | string;

export type MembershipTierSlug = MembershipPlanId;

export type FeatureEntitlementKey =
  // Shubh (Free)
  | 'celebration_countdown'
  | 'direct_upi_gifting'
  | 'dedicated_gift_wishlist'
  | 'basic_website_customisation'
  | 'basic_invitation_card'
  | 'basic_digital_bahi_khata'
  | 'shagunshri_branding'
  // Samriddhi (₹499)
  | 'custom_website_colours'
  | 'photo_gallery'
  | 'venue_and_location_details'
  | 'rsvp_management'
  | 'invitation_studio'
  // Saubhagya (₹899)
  | 'custom_fonts'
  | 'story_timeline'
  | 'personalised_guest_invitations'
  | 'smart_bahi_khata_reconciliation'
  | 'bulk_gift_confirmation'
  | 'bahi_khata_bulk_confirm'
  | 'thank_you_card_studio'
  // Utsav (₹1,499)
  | 'animated_website_entrance'
  | 'optional_background_music'
  | 'custom_section_arrangements'
  | 'authorised_family_dashboard_access'
  | 'event_wise_invitations'
  // Maharaja (₹2,499)
  | 'premium_animations'
  | 'video_invitations'
  | 'custom_website_backgrounds'
  | 'celebration_memories_book'
  | 'advanced_reports'
  // Rajsi (₹3,499)
  | 'remove_shagunshri_branding'
  | 'custom_website_layouts'
  | 'password_protected_celebration_websites'
  | 'advanced_guest_management'
  | 'custom_domain_support'
  | 'custom_domain_integration'
  // Shahi (₹5,999)
  | 'exclusive_luxury_website_themes'
  | 'seating_arrangement_management'
  | 'guest_accommodation_management'
  | 'multiple_authorised_family_administrators'
  | 'priority_support'
  // Independent Add-On Grant
  | 'premium_hero_design';

export interface FeatureEntitlementDefinition {
  key: FeatureEntitlementKey;
  label: string;
  description: string;
  introducedInPlanId: MembershipPlanId;
  tierOrder: number;
  implementationStatus: 'active' | 'coming_soon';
  canBePurchasedAsAddOn?: boolean;
  linkedAddOnId?: string;
}

export const FEATURE_ENTITLEMENTS_CATALOG: FeatureEntitlementDefinition[] = [
  // Tier 0: Shubh (Free)
  {
    key: 'celebration_countdown',
    label: 'Celebration countdown',
    description: 'Live countdown timer to your celebration date and muhurat.',
    introducedInPlanId: 'shubh',
    tierOrder: 0,
    implementationStatus: 'active',
  },
  {
    key: 'direct_upi_gifting',
    label: 'Direct UPI gifting (0% commission)',
    description: 'Event-specific recipient UPI QR code so 100% of shagun goes directly to the host.',
    introducedInPlanId: 'shubh',
    tierOrder: 0,
    implementationStatus: 'active',
  },
  {
    key: 'dedicated_gift_wishlist',
    label: 'Dedicated Gift Wishlist',
    description: 'Curate dream milestones with full or partial UPI contribution tracking.',
    introducedInPlanId: 'shubh',
    tierOrder: 0,
    implementationStatus: 'active',
  },
  {
    key: 'basic_website_customisation',
    label: 'Basic website customisation',
    description: 'Personalised celebration URL, welcome note, and cover story.',
    introducedInPlanId: 'shubh',
    tierOrder: 0,
    implementationStatus: 'active',
  },
  {
    key: 'basic_invitation_card',
    label: 'Basic invitation card',
    description: 'Standard digital invitation card with QR code and celebration link.',
    introducedInPlanId: 'shubh',
    tierOrder: 0,
    implementationStatus: 'active',
  },
  {
    key: 'basic_digital_bahi_khata',
    label: 'Basic Digital Bahi-Khata',
    description: 'Digital ledger of reported guest contributions and blessings.',
    introducedInPlanId: 'shubh',
    tierOrder: 0,
    implementationStatus: 'active',
  },
  {
    key: 'shagunshri_branding',
    label: 'ShagunShri branding',
    description: 'Standard ShagunShri footer signature on websites and invitations.',
    introducedInPlanId: 'shubh',
    tierOrder: 0,
    implementationStatus: 'active',
  },

  // Tier 1: Samriddhi (₹499)
  {
    key: 'custom_website_colours',
    label: 'Custom website colours',
    description: 'Personalise primary, accent, and canvas colours on your celebration website.',
    introducedInPlanId: 'samriddhi',
    tierOrder: 1,
    implementationStatus: 'active',
  },
  {
    key: 'photo_gallery',
    label: 'Photo gallery',
    description: 'Curated celebration photo gallery with lightbox view and event tags.',
    introducedInPlanId: 'samriddhi',
    tierOrder: 1,
    implementationStatus: 'active',
  },
  {
    key: 'venue_and_location_details',
    label: 'Venue and location details',
    description: 'Detailed multi-event venue schedules, dress codes, and privacy controls.',
    introducedInPlanId: 'samriddhi',
    tierOrder: 1,
    implementationStatus: 'active',
  },
  {
    key: 'rsvp_management',
    label: 'RSVP & guest list management',
    description: 'Manage invited celebration guests and track attendance confirmations.',
    introducedInPlanId: 'samriddhi',
    tierOrder: 1,
    implementationStatus: 'active',
  },
  {
    key: 'invitation_studio',
    label: 'Invitation Studio (9:16 WhatsApp & PDF)',
    description: 'Full Digital Invitation Card Studio with 10 templates, clickable PDF, and 1080×1920 WhatsApp export.',
    introducedInPlanId: 'samriddhi',
    tierOrder: 1,
    implementationStatus: 'active',
  },

  // Tier 2: Saubhagya (₹899)
  {
    key: 'custom_fonts',
    label: 'Custom fonts & bilingual typography',
    description: 'Choose from luxury serif, editorial sans, and Devanagari Hindi font pairings.',
    introducedInPlanId: 'saubhagya',
    tierOrder: 2,
    implementationStatus: 'active',
  },
  {
    key: 'story_timeline',
    label: 'Story & milestone timeline',
    description: 'Interactive chronological timeline of your journey and celebration chapters.',
    introducedInPlanId: 'saubhagya',
    tierOrder: 2,
    implementationStatus: 'active',
  },
  {
    key: 'personalised_guest_invitations',
    label: 'Personalised guest invitations',
    description: 'Create multiple occasion-specific digital cards with custom wording and QR codes.',
    introducedInPlanId: 'saubhagya',
    tierOrder: 2,
    implementationStatus: 'active',
  },
  {
    key: 'smart_bahi_khata_reconciliation',
    label: 'Smart Bahi-Khata reconciliation',
    description: 'Verify pending guest UPI reports and reconcile confirmed wishlist progress.',
    introducedInPlanId: 'saubhagya',
    tierOrder: 2,
    implementationStatus: 'active',
  },
  {
    key: 'bulk_gift_confirmation',
    label: 'Bulk gift confirmation',
    description: 'One-click batch reconciliation of pending reported UPI contributions.',
    introducedInPlanId: 'saubhagya',
    tierOrder: 2,
    implementationStatus: 'active',
  },
  {
    key: 'thank_you_card_studio',
    label: 'Thank-you Card Studio',
    description: 'Generate personalised digital thank-you notes and website gratitude blocks for guests.',
    introducedInPlanId: 'saubhagya',
    tierOrder: 2,
    implementationStatus: 'active',
  },

  // Tier 3: Utsav (₹1,499)
  {
    key: 'animated_website_entrance',
    label: 'Animated website entrance',
    description: 'Ceremonial curtain-reveal and soft entrance animations when guests open your celebration link.',
    introducedInPlanId: 'utsav',
    tierOrder: 3,
    implementationStatus: 'active',
    canBePurchasedAsAddOn: true,
    linkedAddOnId: 'addon_premium_animated_invite',
  },
  {
    key: 'optional_background_music',
    label: 'Optional background music',
    description: 'Consent-based serene instrumental shehnai, sitar, or santoor audio toggle on celebration pages.',
    introducedInPlanId: 'utsav',
    tierOrder: 3,
    implementationStatus: 'active',
  },
  {
    key: 'custom_section_arrangements',
    label: 'Custom section arrangements',
    description: 'Toggle and control visibility of individual website sections.',
    introducedInPlanId: 'utsav',
    tierOrder: 3,
    implementationStatus: 'active',
  },
  {
    key: 'authorised_family_dashboard_access',
    label: 'Authorised family dashboard access',
    description: 'Co-owner family access to help manage RSVPs and Bahi-Khata reconciliation.',
    introducedInPlanId: 'utsav',
    tierOrder: 3,
    implementationStatus: 'active',
  },
  {
    key: 'event_wise_invitations',
    label: 'Event-wise invitations',
    description: 'Separate digital invitation cards for Haldi, Sangeet, Reception, or sub-events.',
    introducedInPlanId: 'utsav',
    tierOrder: 3,
    implementationStatus: 'active',
  },

  // Tier 4: Maharaja (₹2,499)
  {
    key: 'premium_animations',
    label: 'Premium micro-animations',
    description: 'Refined editorial transitions and interactive card flourishes.',
    introducedInPlanId: 'maharaja',
    tierOrder: 4,
    implementationStatus: 'active',
  },
  {
    key: 'video_invitations',
    label: 'Video invitations',
    description: 'MP4 motion invitation export for WhatsApp Status and Instagram Stories.',
    introducedInPlanId: 'maharaja',
    tierOrder: 4,
    implementationStatus: 'coming_soon',
  },
  {
    key: 'custom_website_backgrounds',
    label: 'Custom website backgrounds',
    description: 'Bespoke textured palace and botanical canvas backgrounds.',
    introducedInPlanId: 'maharaja',
    tierOrder: 4,
    implementationStatus: 'active',
  },
  {
    key: 'celebration_memories_book',
    label: 'Celebration memories book',
    description: 'Compile guest blessings, photo keepsakes, and stories into an interactive Celebration Memories Book.',
    introducedInPlanId: 'maharaja',
    tierOrder: 4,
    implementationStatus: 'active',
    canBePurchasedAsAddOn: true,
    linkedAddOnId: 'addon_memories_book',
  },
  {
    key: 'advanced_reports',
    label: 'Advanced Bahi-Khata & CSV reports',
    description: 'Detailed contribution exports filtered by milestone, event, and reconciliation status.',
    introducedInPlanId: 'maharaja',
    tierOrder: 4,
    implementationStatus: 'active',
  },

  // Tier 5: Rajsi (₹3,499)
  {
    key: 'remove_shagunshri_branding',
    label: 'Remove ShagunShri branding',
    description: 'White-label celebration website and digital invitation cards without platform footer branding.',
    introducedInPlanId: 'rajsi',
    tierOrder: 5,
    implementationStatus: 'active',
    canBePurchasedAsAddOn: true,
    linkedAddOnId: 'addon_remove_branding',
  },
  {
    key: 'custom_website_layouts',
    label: 'Custom website layouts',
    description: 'Switch between Arch Frame, Editorial Split, and Cinematic Monogram cover architectures.',
    introducedInPlanId: 'rajsi',
    tierOrder: 5,
    implementationStatus: 'active',
  },
  {
    key: 'password_protected_celebration_websites',
    label: 'Password / private celebration websites',
    description: 'Restrict celebration page access to invited family and private link holders.',
    introducedInPlanId: 'rajsi',
    tierOrder: 5,
    implementationStatus: 'active',
  },
  {
    key: 'advanced_guest_management',
    label: 'Advanced guest management',
    description: 'Group guests by family side, event invitation tags, and RSVP dietary notes.',
    introducedInPlanId: 'rajsi',
    tierOrder: 5,
    implementationStatus: 'active',
  },
  {
    key: 'custom_domain_support',
    label: 'Custom domain support',
    description: 'Map your own custom celebration domain (excluding third-party domain registration).',
    introducedInPlanId: 'rajsi',
    tierOrder: 5,
    implementationStatus: 'coming_soon',
    canBePurchasedAsAddOn: true,
    linkedAddOnId: 'addon_custom_domain',
  },

  // Tier 6: Shahi (₹5,999)
  {
    key: 'exclusive_luxury_website_themes',
    label: 'Exclusive luxury website themes',
    description: 'Access to couture gold-leaf and royal heritage invitation & website collections.',
    introducedInPlanId: 'shahi',
    tierOrder: 6,
    implementationStatus: 'active',
    canBePurchasedAsAddOn: true,
    linkedAddOnId: 'addon_exclusive_invite_template',
  },
  {
    key: 'seating_arrangement_management',
    label: 'Seating arrangement management',
    description: 'Visual banquet table assignment and seating chart planner.',
    introducedInPlanId: 'shahi',
    tierOrder: 6,
    implementationStatus: 'coming_soon',
  },
  {
    key: 'guest_accommodation_management',
    label: 'Guest accommodation management',
    description: 'Track hotel room allocations and check-in logistics for outstation guests.',
    introducedInPlanId: 'shahi',
    tierOrder: 6,
    implementationStatus: 'coming_soon',
  },
  {
    key: 'multiple_authorised_family_administrators',
    label: 'Multiple authorised family administrators',
    description: 'Delegate event management across up to 5 family co-administrators.',
    introducedInPlanId: 'shahi',
    tierOrder: 6,
    implementationStatus: 'coming_soon',
  },
  {
    key: 'priority_support',
    label: 'Priority concierge support',
    description: 'Dedicated celebration onboarding and Bahi-Khata setup assistance.',
    introducedInPlanId: 'shahi',
    tierOrder: 6,
    implementationStatus: 'active',
  },
];

export interface MembershipPlanSpec {
  id: MembershipPlanId;
  name: string;
  tierOrder: number;
  tagline: string;
  badgeText?: string;
  /** One-time joining fee stored in integer paise (e.g. ₹649 = 64900 paise) */
  joiningFeePaise: number;
  joiningFeeInr: number;
  guestLimit: number;
  guestAllowance: number;
  eventLimit: number;
  eventAllowance: number;
  validityDays: number;
  validityLabel: string;
  themesAllowance: number;
  themesLabel: string;
  themesAllowanceLabel: string;
  headerDesignsAllowance: number;
  photoFramesAllowance: number;
  dividersAllowance: number;
  customisationLabel: string;
  customisationLevel: string;
  /** Maximum wishlist items per celebration (-1 or 9999 for unlimited subject to fair-use limit) */
  wishlistItemsLimit: number;
  wishlistFairUseCap: number;
  fairUseWishlistCap: number;
  wishlistLabel: string;
  removeBrandingIncluded: boolean;
  isRecommended: boolean;
  isEnabled: boolean;
  version: number;
  highlights: string[];
  includedFeatureKeys: FeatureEntitlementKey[];
  updatedAtIso: string;
}

/**
 * Helper to return all inherited feature keys up to `tierOrder`.
 */
export function getInheritedFeatureKeysForTier(tierOrder: number): FeatureEntitlementKey[] {
  const keys = FEATURE_ENTITLEMENTS_CATALOG.filter((f) => f.tierOrder <= tierOrder).map(
    (f) => f.key
  );
  if (tierOrder >= 2 && !keys.includes('bahi_khata_bulk_confirm')) {
    keys.push('bahi_khata_bulk_confirm');
  }
  return keys;
}

export function isPlanEntitledToFeature(
  planTierOrder: number,
  featureKey: FeatureEntitlementKey
): boolean {
  const found = FEATURE_ENTITLEMENTS_CATALOG.find((f) => f.key === featureKey);
  if (!found) {
    if (featureKey === 'bahi_khata_bulk_confirm') return planTierOrder >= 2;
    return false;
  }
  return planTierOrder >= found.tierOrder;
}

/**
 * 7 Default Membership Plans (Section 5 & Section 6)
 * All paid plans are one-time purchases for their respective validity periods.
 */
export const DEFAULT_MEMBERSHIP_PLANS: MembershipPlanSpec[] = [
  {
    id: 'shubh',
    name: 'Shubh',
    tierOrder: 0,
    tagline:
      'Free preview studio to design your private celebration website, wishlist & 5 demo guests.',
    badgeText: 'Free Preview',
    joiningFeePaise: 0,
    joiningFeeInr: 0,
    guestLimit: 5,
    guestAllowance: 5,
    eventLimit: 0,
    eventAllowance: 0,
    validityDays: 15,
    validityLabel: '15 Days',
    themesAllowance: 6,
    themesLabel: '6 curated website colour themes',
    themesAllowanceLabel: '6 Designs · 6 Themes',
    headerDesignsAllowance: 6,
    photoFramesAllowance: 2,
    dividersAllowance: 3,
    customisationLabel: '6 website designs · 6 themes (Private Preview)',
    customisationLevel: 'Private Preview Studio',
    wishlistItemsLimit: 3,
    wishlistFairUseCap: 3,
    fairUseWishlistCap: 3,
    wishlistLabel: '3 wishlist items (preview)',
    removeBrandingIncluded: false,
    isRecommended: false,
    isEnabled: true,
    version: 2,
    highlights: [
      '0 Website Publication Credits (Upgrade to Publish)',
      '6 Website Designs · 6 Colour Themes (Private Preview)',
      'Up to 5 synthetic demo guests · 15-day preview',
      'Preview Gift Wishlist & Basic Digital Card',
    ],
    includedFeatureKeys: getInheritedFeatureKeysForTier(0),
    updatedAtIso: '2026-11-29T00:00:00.000Z',
  },
  {
    id: 'samriddhi',
    name: 'Samriddhi',
    tierOrder: 1,
    tagline: 'Ideal for intimate family birthdays, naming ceremonies, and griha pravesh.',
    joiningFeePaise: 49900,
    joiningFeeInr: 499,
    guestLimit: 75,
    guestAllowance: 75,
    eventLimit: 1,
    eventAllowance: 1,
    validityDays: 60,
    validityLabel: '60 Days',
    themesAllowance: 10,
    themesLabel: '10 curated colour themes & 12 website designs',
    themesAllowanceLabel: '12 Designs · 10 Themes',
    headerDesignsAllowance: 12,
    photoFramesAllowance: 4,
    dividersAllowance: 5,
    customisationLabel: '12 website designs · 10 themes & photo gallery',
    customisationLevel: 'Custom Colours & Gallery',
    wishlistItemsLimit: 10,
    wishlistFairUseCap: 10,
    fairUseWishlistCap: 10,
    wishlistLabel: '10 wishlist items per website',
    removeBrandingIncluded: false,
    isRecommended: false,
    isEnabled: true,
    version: 2,
    highlights: [
      '1 Website Publication Credit (Publish 1 website)',
      '12 Website Designs · 10 Colour Themes',
      '75 managed guests & 60 days validity',
      'Invitation Studio (9:16 WhatsApp & PDF) & photo gallery',
    ],
    includedFeatureKeys: getInheritedFeatureKeysForTier(1),
    updatedAtIso: '2026-11-29T00:00:00.000Z',
  },
  {
    id: 'saubhagya',
    name: 'Saubhagya',
    tierOrder: 2,
    tagline: 'Most popular for engagements, weddings, milestone anniversaries, and baby showers.',
    badgeText: 'Most Popular · Recommended',
    joiningFeePaise: 89900,
    joiningFeeInr: 899,
    guestLimit: 150,
    guestAllowance: 150,
    eventLimit: 2,
    eventAllowance: 2,
    validityDays: 365,
    validityLabel: '1 Year',
    themesAllowance: 16,
    themesLabel: '16 colour themes & 24 website designs',
    themesAllowanceLabel: '24 Designs · 16 Themes',
    headerDesignsAllowance: 24,
    photoFramesAllowance: 6,
    dividersAllowance: 8,
    customisationLabel: '24 website designs · 16 themes, timeline & Smart Bahi-Khata',
    customisationLevel: 'Fonts, Timeline & Smart Bahi-Khata',
    wishlistItemsLimit: 20,
    wishlistFairUseCap: 20,
    fairUseWishlistCap: 20,
    wishlistLabel: '20 wishlist items per website',
    removeBrandingIncluded: false,
    isRecommended: true,
    isEnabled: true,
    version: 2,
    highlights: [
      '2 Website Publication Credits · 150 guests · 1 year',
      '24 Website Designs · 16 Colour Themes',
      'Smart Bahi-Khata reconciliation & Bulk Confirmation',
      'Custom fonts, story timeline & personalised cards',
    ],
    includedFeatureKeys: getInheritedFeatureKeysForTier(2),
    updatedAtIso: '2026-11-29T00:00:00.000Z',
  },
  {
    id: 'utsav',
    name: 'Utsav',
    tierOrder: 3,
    tagline: 'Designed for multi-day celebrations with family dashboard access & event-wise cards.',
    joiningFeePaise: 149900,
    joiningFeeInr: 1499,
    guestLimit: 400,
    guestAllowance: 400,
    eventLimit: 3,
    eventAllowance: 3,
    validityDays: 545,
    validityLabel: '18 Months',
    themesAllowance: 24,
    themesLabel: '24 colour themes & 36 website designs',
    themesAllowanceLabel: '36 Designs · 24 Themes',
    headerDesignsAllowance: 36,
    photoFramesAllowance: 8,
    dividersAllowance: 12,
    customisationLabel: '36 website designs · 24 themes & family co-access',
    customisationLevel: 'Section Controls & Family Access',
    wishlistItemsLimit: 40,
    wishlistFairUseCap: 40,
    fairUseWishlistCap: 40,
    wishlistLabel: '40 wishlist items per website',
    removeBrandingIncluded: false,
    isRecommended: false,
    isEnabled: true,
    version: 2,
    highlights: [
      '3 Website Publication Credits · 400 managed guests',
      '36 Website Designs · 24 Colour Themes',
      'Authorised family dashboard co-access',
      'Event-wise digital invitations (545 days validity)',
    ],
    includedFeatureKeys: getInheritedFeatureKeysForTier(3),
    updatedAtIso: '2026-11-29T00:00:00.000Z',
  },
  {
    id: 'maharaja',
    name: 'Maharaja',
    tierOrder: 4,
    tagline: 'Grand celebration suite with 2-year validity, advanced reports, and 800 guests.',
    joiningFeePaise: 249900,
    joiningFeeInr: 2499,
    guestLimit: 800,
    guestAllowance: 800,
    eventLimit: 5,
    eventAllowance: 5,
    validityDays: 730,
    validityLabel: '2 Years',
    themesAllowance: 32,
    themesLabel: '32 colour themes & 48 website designs',
    themesAllowanceLabel: '48 Designs · 32 Themes',
    headerDesignsAllowance: 48,
    photoFramesAllowance: 10,
    dividersAllowance: 15,
    customisationLabel: '48 website designs · 32 themes & custom backgrounds',
    customisationLevel: 'Premium Animations & Backgrounds',
    wishlistItemsLimit: 75,
    wishlistFairUseCap: 75,
    fairUseWishlistCap: 75,
    wishlistLabel: '75 wishlist items per website',
    removeBrandingIncluded: false,
    isRecommended: false,
    isEnabled: true,
    version: 2,
    highlights: [
      '5 Website Publication Credits · 800 managed guests',
      '48 Website Designs · 32 Colour Themes',
      'Celebration Memories Book & CSV reports',
      '2-year (730 days) extended validity',
    ],
    includedFeatureKeys: getInheritedFeatureKeysForTier(4),
    updatedAtIso: '2026-11-29T00:00:00.000Z',
  },
  {
    id: 'rajsi',
    name: 'Rajsi',
    tierOrder: 5,
    tagline: 'White-label royal edition with ShagunShri branding removal & 2,500 managed guests.',
    badgeText: 'White-Label Edition',
    joiningFeePaise: 349900,
    joiningFeeInr: 3499,
    guestLimit: 2500,
    guestAllowance: 2500,
    eventLimit: 7,
    eventAllowance: 7,
    validityDays: 730,
    validityLabel: '2 Years',
    themesAllowance: 36,
    themesLabel: '36 colour themes & 54 website designs',
    themesAllowanceLabel: '54 Designs · 36 Themes',
    headerDesignsAllowance: 54,
    photoFramesAllowance: 12,
    dividersAllowance: 20,
    customisationLabel: '54 website designs · 36 themes & white-label removal',
    customisationLevel: 'White-Label & Custom Layouts',
    wishlistItemsLimit: 150,
    wishlistFairUseCap: 150,
    fairUseWishlistCap: 150,
    wishlistLabel: '150 wishlist items per website',
    removeBrandingIncluded: true,
    isRecommended: false,
    isEnabled: true,
    version: 2,
    highlights: [
      '7 Website Publication Credits · 2,500 managed guests',
      '54 Website Designs · 36 Colour Themes',
      'Remove ShagunShri branding included free',
      'Custom website layouts & private websites',
    ],
    includedFeatureKeys: getInheritedFeatureKeysForTier(5),
    updatedAtIso: '2026-11-29T00:00:00.000Z',
  },
  {
    id: 'shahi',
    name: 'Shahi',
    tierOrder: 6,
    tagline: 'Ultimate 3-year heritage suite for 6,000 guests, 15 website credits, and unlimited wishlists.',
    badgeText: 'Ultimate 3-Year Suite',
    joiningFeePaise: 599900,
    joiningFeeInr: 5999,
    guestLimit: 6000,
    guestAllowance: 6000,
    eventLimit: 15,
    eventAllowance: 15,
    validityDays: 1095,
    validityLabel: '3 Years',
    themesAllowance: 40,
    themesLabel: 'All 40 colour themes & all 60 website designs',
    themesAllowanceLabel: 'All 60 Designs · 40 Themes',
    headerDesignsAllowance: 60,
    photoFramesAllowance: 15,
    dividersAllowance: 25,
    customisationLabel: 'All 60 website designs · 40 themes & priority concierge',
    customisationLevel: 'Couture & Priority Concierge',
    wishlistItemsLimit: -1,
    wishlistFairUseCap: 500,
    fairUseWishlistCap: 500,
    wishlistLabel: 'Unlimited wishlist items (fair-use cap 500)',
    removeBrandingIncluded: true,
    isRecommended: false,
    isEnabled: true,
    version: 2,
    highlights: [
      '15 Website Publication Credits · 6,000 managed guests',
      'All 60 Website Designs · All 40 Colour Themes',
      'Unlimited wishlist items & white-label branding',
      '3-year (1,095 days) validity & priority concierge',
    ],
    includedFeatureKeys: getInheritedFeatureKeysForTier(6),
    updatedAtIso: '2026-11-29T00:00:00.000Z',
  },
];

export const MEMBERSHIP_PLANS: MembershipPlanSpec[] = DEFAULT_MEMBERSHIP_PLANS;

export type AddOnCategoryType = 'guest_pack' | 'event_pack' | 'validity_pack' | 'premium_feature';

export interface AddOnPackageSpec {
  id: string;
  name: string;
  category: AddOnCategoryType;
  description: string;
  /** Fee stored in integer paise */
  feePaise: number;
  feeInr?: number;
  additionalGuests?: number;
  guestsAdded?: number;
  additionalEvents?: number;
  eventsAdded?: number;
  additionalValidityDays?: number;
  validityDaysAdded?: number;
  grantedFeatureKey?: FeatureEntitlementKey;
  entitlementGranted?: FeatureEntitlementKey;
  includedFromTierOrder?: number;
  implementationStatus?: 'active' | 'coming_soon';
  isEnabled: boolean;
  orderIndex?: number;
  updatedAtIso: string;
}

/**
 * Configurable Add-On Packages (Sections 7, 8, 9)
 */
export const DEFAULT_ADDON_PACKAGES: AddOnPackageSpec[] = [
  // Section 7: Additional Guest Packages
  {
    id: 'addon_guests_25',
    name: '+25 Managed Guests',
    category: 'guest_pack',
    description: 'Add 25 managed guests shared across all celebrations under your membership.',
    feePaise: 9900,
    feeInr: 99,
    additionalGuests: 25,
    guestsAdded: 25,
    additionalEvents: 0,
    eventsAdded: 0,
    additionalValidityDays: 0,
    validityDaysAdded: 0,
    implementationStatus: 'active',
    isEnabled: true,
    orderIndex: 1,
    updatedAtIso: '2026-11-28T00:00:00.000Z',
  },
  {
    id: 'addon_guests_50',
    name: '+50 Managed Guests',
    category: 'guest_pack',
    description: 'Add 50 managed guests shared across all celebrations under your membership.',
    feePaise: 14900,
    feeInr: 149,
    additionalGuests: 50,
    guestsAdded: 50,
    additionalEvents: 0,
    eventsAdded: 0,
    additionalValidityDays: 0,
    validityDaysAdded: 0,
    implementationStatus: 'active',
    isEnabled: true,
    orderIndex: 2,
    updatedAtIso: '2026-11-28T00:00:00.000Z',
  },
  {
    id: 'addon_guests_100',
    name: '+100 Managed Guests',
    category: 'guest_pack',
    description: 'Add 100 managed guests shared across all celebrations under your membership.',
    feePaise: 24900,
    feeInr: 249,
    additionalGuests: 100,
    guestsAdded: 100,
    additionalEvents: 0,
    eventsAdded: 0,
    additionalValidityDays: 0,
    validityDaysAdded: 0,
    implementationStatus: 'active',
    isEnabled: true,
    orderIndex: 3,
    updatedAtIso: '2026-11-28T00:00:00.000Z',
  },
  {
    id: 'addon_guests_250',
    name: '+250 Managed Guests',
    category: 'guest_pack',
    description: 'Add 250 managed guests shared across all celebrations under your membership.',
    feePaise: 49900,
    feeInr: 499,
    additionalGuests: 250,
    guestsAdded: 250,
    additionalEvents: 0,
    eventsAdded: 0,
    additionalValidityDays: 0,
    validityDaysAdded: 0,
    implementationStatus: 'active',
    isEnabled: true,
    orderIndex: 4,
    updatedAtIso: '2026-11-28T00:00:00.000Z',
  },
  {
    id: 'addon_guests_500',
    name: '+500 Managed Guests',
    category: 'guest_pack',
    description: 'Add 500 managed guests shared across all celebrations under your membership.',
    feePaise: 79900,
    feeInr: 799,
    additionalGuests: 500,
    guestsAdded: 500,
    additionalEvents: 0,
    eventsAdded: 0,
    additionalValidityDays: 0,
    validityDaysAdded: 0,
    implementationStatus: 'active',
    isEnabled: true,
    orderIndex: 5,
    updatedAtIso: '2026-11-28T00:00:00.000Z',
  },
  {
    id: 'addon_guests_1000',
    name: '+1000 Managed Guests',
    category: 'guest_pack',
    description: 'Add 1,000 managed guests shared across all celebrations under your membership.',
    feePaise: 129900,
    feeInr: 1299,
    additionalGuests: 1000,
    guestsAdded: 1000,
    additionalEvents: 0,
    eventsAdded: 0,
    additionalValidityDays: 0,
    validityDaysAdded: 0,
    implementationStatus: 'active',
    isEnabled: true,
    orderIndex: 6,
    updatedAtIso: '2026-11-28T00:00:00.000Z',
  },

  // Section 8: Additional Website Publication Credits (usable for any supported celebration type)
  {
    id: 'addon_events_1',
    name: '+1 Website Publication Credit',
    category: 'event_pack',
    description:
      'Add 1 Website Publication Credit shared across your account (does not automatically increase guest or validity limits).',
    feePaise: 39900,
    feeInr: 399,
    additionalGuests: 0,
    guestsAdded: 0,
    additionalEvents: 1,
    eventsAdded: 1,
    additionalValidityDays: 0,
    validityDaysAdded: 0,
    implementationStatus: 'active',
    isEnabled: true,
    orderIndex: 7,
    updatedAtIso: '2026-11-29T00:00:00.000Z',
  },
  {
    id: 'addon_events_2',
    name: '+2 Website Publication Credits',
    category: 'event_pack',
    description:
      'Add 2 Website Publication Credits shared across your account (guest & validity allowances remain separate).',
    feePaise: 69900,
    feeInr: 699,
    additionalGuests: 0,
    guestsAdded: 0,
    additionalEvents: 2,
    eventsAdded: 2,
    additionalValidityDays: 0,
    validityDaysAdded: 0,
    implementationStatus: 'active',
    isEnabled: true,
    orderIndex: 8,
    updatedAtIso: '2026-11-29T00:00:00.000Z',
  },
  {
    id: 'addon_events_3',
    name: '+3 Website Publication Credits',
    category: 'event_pack',
    description:
      'Add 3 Website Publication Credits shared across your account (guest & validity allowances remain separate).',
    feePaise: 99900,
    feeInr: 999,
    additionalGuests: 0,
    guestsAdded: 0,
    additionalEvents: 3,
    eventsAdded: 3,
    additionalValidityDays: 0,
    validityDaysAdded: 0,
    implementationStatus: 'active',
    isEnabled: true,
    orderIndex: 9,
    updatedAtIso: '2026-11-29T00:00:00.000Z',
  },
  {
    id: 'addon_events_5',
    name: '+5 Website Publication Credits',
    category: 'event_pack',
    description:
      'Add 5 Website Publication Credits shared across your account (guest & validity allowances remain separate).',
    feePaise: 149900,
    feeInr: 1499,
    additionalGuests: 0,
    guestsAdded: 0,
    additionalEvents: 5,
    eventsAdded: 5,
    additionalValidityDays: 0,
    validityDaysAdded: 0,
    implementationStatus: 'active',
    isEnabled: true,
    orderIndex: 10,
    updatedAtIso: '2026-11-29T00:00:00.000Z',
  },
  {
    id: 'addon_events_10',
    name: '+10 Website Publication Credits',
    category: 'event_pack',
    description:
      'Add 10 Website Publication Credits shared across your account (guest & validity allowances remain separate).',
    feePaise: 249900,
    feeInr: 2499,
    additionalGuests: 0,
    guestsAdded: 0,
    additionalEvents: 10,
    eventsAdded: 10,
    additionalValidityDays: 0,
    validityDaysAdded: 0,
    implementationStatus: 'active',
    isEnabled: true,
    orderIndex: 11,
    updatedAtIso: '2026-11-29T00:00:00.000Z',
  },

  // Section 9: Validity Extensions & Premium Feature Add-Ons
  {
    id: 'addon_validity_30d',
    name: 'Additional 30 Days Validity',
    category: 'validity_pack',
    description: 'Extend your active membership and published celebration websites by 30 days.',
    feePaise: 9900,
    feeInr: 99,
    additionalGuests: 0,
    guestsAdded: 0,
    additionalEvents: 0,
    eventsAdded: 0,
    additionalValidityDays: 30,
    validityDaysAdded: 30,
    implementationStatus: 'active',
    isEnabled: true,
    orderIndex: 12,
    updatedAtIso: '2026-11-28T00:00:00.000Z',
  },
  {
    id: 'addon_validity_6m',
    name: 'Additional 6 Months Validity',
    category: 'validity_pack',
    description: 'Extend your active membership and published celebration websites by 180 days.',
    feePaise: 24900,
    feeInr: 249,
    additionalGuests: 0,
    guestsAdded: 0,
    additionalEvents: 0,
    eventsAdded: 0,
    additionalValidityDays: 180,
    validityDaysAdded: 180,
    implementationStatus: 'active',
    isEnabled: true,
    orderIndex: 13,
    updatedAtIso: '2026-11-28T00:00:00.000Z',
  },
  {
    id: 'addon_validity_1y',
    name: 'Additional 1 Year Validity',
    category: 'validity_pack',
    description: 'Extend your active membership and published celebration websites by 365 days.',
    feePaise: 39900,
    feeInr: 399,
    additionalGuests: 0,
    guestsAdded: 0,
    additionalEvents: 0,
    eventsAdded: 0,
    additionalValidityDays: 365,
    validityDaysAdded: 365,
    implementationStatus: 'active',
    isEnabled: true,
    orderIndex: 14,
    updatedAtIso: '2026-11-28T00:00:00.000Z',
  },
  {
    id: 'addon_exclusive_invite_template',
    name: 'Premium Website Themes & Luxury Templates',
    category: 'premium_feature',
    description: 'Unlock all exclusive luxury website themes and couture templates in Website & Card Studios (Complete Website Theme Pack).',
    feePaise: 14900,
    feeInr: 149,
    additionalGuests: 0,
    guestsAdded: 0,
    additionalEvents: 0,
    eventsAdded: 0,
    additionalValidityDays: 0,
    validityDaysAdded: 0,
    grantedFeatureKey: 'exclusive_luxury_website_themes',
    entitlementGranted: 'exclusive_luxury_website_themes',
    includedFromTierOrder: 6,
    implementationStatus: 'active',
    isEnabled: true,
    orderIndex: 15,
    updatedAtIso: '2026-11-29T00:00:00.000Z',
  },
  {
    id: 'addon_premium_hero_design',
    name: 'Premium Hero Design (Per Celebration)',
    category: 'premium_feature',
    description:
      'Unlock 1 selected non-exclusive higher-tier Header & Hero Design for one celebration website (excludes 3 Shahi Exclusive designs; does not add credits, guests, or full tier upgrade).',
    feePaise: 9900,
    feeInr: 99,
    additionalGuests: 0,
    guestsAdded: 0,
    additionalEvents: 0,
    eventsAdded: 0,
    additionalValidityDays: 0,
    validityDaysAdded: 0,
    grantedFeatureKey: 'premium_hero_design',
    entitlementGranted: 'premium_hero_design',
    includedFromTierOrder: 5,
    implementationStatus: 'active',
    isEnabled: true,
    orderIndex: 16,
    updatedAtIso: '2026-12-01T00:00:00.000Z',
  },
  {
    id: 'addon_premium_animated_invite',
    name: 'Premium Animated Invitation',
    category: 'premium_feature',
    description: 'Ceremonial curtain-reveal entrance & animated celebration presentation across website and cards.',
    feePaise: 19900,
    feeInr: 199,
    additionalGuests: 0,
    guestsAdded: 0,
    additionalEvents: 0,
    eventsAdded: 0,
    additionalValidityDays: 0,
    validityDaysAdded: 0,
    grantedFeatureKey: 'animated_website_entrance',
    entitlementGranted: 'animated_website_entrance',
    includedFromTierOrder: 3,
    implementationStatus: 'active',
    isEnabled: true,
    orderIndex: 16,
    updatedAtIso: '2026-11-28T00:00:00.000Z',
  },
  {
    id: 'addon_remove_branding',
    name: 'Remove ShagunShri Branding',
    category: 'premium_feature',
    description: 'Remove ShagunShri footer branding from your celebration website and exported cards.',
    feePaise: 29900,
    feeInr: 299,
    additionalGuests: 0,
    guestsAdded: 0,
    additionalEvents: 0,
    eventsAdded: 0,
    additionalValidityDays: 0,
    validityDaysAdded: 0,
    grantedFeatureKey: 'remove_shagunshri_branding',
    entitlementGranted: 'remove_shagunshri_branding',
    includedFromTierOrder: 5,
    implementationStatus: 'active',
    isEnabled: true,
    orderIndex: 17,
    updatedAtIso: '2026-11-28T00:00:00.000Z',
  },
  {
    id: 'addon_memories_book',
    name: 'Celebration Memories Book',
    category: 'premium_feature',
    description: 'Interactive Celebration Memories Book showcasing family keepsakes, photo notes, and guest blessings.',
    feePaise: 29900,
    feeInr: 299,
    additionalGuests: 0,
    guestsAdded: 0,
    additionalEvents: 0,
    eventsAdded: 0,
    additionalValidityDays: 0,
    validityDaysAdded: 0,
    grantedFeatureKey: 'celebration_memories_book',
    entitlementGranted: 'celebration_memories_book',
    includedFromTierOrder: 4,
    implementationStatus: 'active',
    isEnabled: true,
    orderIndex: 18,
    updatedAtIso: '2026-11-28T00:00:00.000Z',
  },
  {
    id: 'addon_custom_domain',
    name: 'Custom Domain Integration',
    category: 'premium_feature',
    description: 'Custom domain mapping support, excluding domain registration fee (Planned Phase 2 capability).',
    feePaise: 99900,
    feeInr: 999,
    additionalGuests: 0,
    guestsAdded: 0,
    additionalEvents: 0,
    eventsAdded: 0,
    additionalValidityDays: 0,
    validityDaysAdded: 0,
    grantedFeatureKey: 'custom_domain_support',
    entitlementGranted: 'custom_domain_integration',
    includedFromTierOrder: 5,
    implementationStatus: 'coming_soon',
    isEnabled: true,
    orderIndex: 19,
    updatedAtIso: '2026-11-28T00:00:00.000Z',
  },
];

export interface MembershipPlanVersionSnapshot {
  id: string;
  planId: MembershipPlanId;
  version: number;
  snapshot: MembershipPlanSpec;
  changedByEmail: string;
  changeReason: string;
  createdAtIso: string;
}

export interface PromotionalDiscountSpec {
  id: string;
  code: string;
  title: string;
  discountType: 'percentage' | 'flat_paise' | 'percentage_bps';
  discountPercent?: number;
  discountFlatPaise?: number;
  discountValue?: number;
  maxDiscountPaise?: number;
  minOrderPaise: number;
  applicablePlanIds?: string;
  validFromIso?: string;
  validUntilIso?: string;
  isEnabled: boolean;
  usageLimit?: number;
  redemptionsCount: number;
  redeemedByWeddingIds?: string[];
  updatedAtIso: string;
}

/**
 * Demonstration coupons SHAGUN10 and UTSAV100 remain inactive (isEnabled: false)
 * for production customers by default until explicitly approved/enabled by Super Admin.
 */
export const DEFAULT_PROMOTIONS: PromotionalDiscountSpec[] = [
  {
    id: 'promo_shagun10',
    code: 'SHAGUN10',
    title: '10% Auspicious Welcome Discount on Plans ₹499+ (Super Admin Approval Required)',
    discountType: 'percentage',
    discountPercent: 10,
    discountFlatPaise: 0,
    discountValue: 1000,
    maxDiscountPaise: 50000, // Max ₹500 discount cap
    minOrderPaise: 49900,
    applicablePlanIds: 'all_paid',
    validFromIso: '2026-01-01T00:00:00.000Z',
    validUntilIso: '2028-12-31T23:59:59.000Z',
    isEnabled: false,
    usageLimit: 1000,
    redemptionsCount: 0,
    redeemedByWeddingIds: [],
    updatedAtIso: '2026-11-29T00:00:00.000Z',
  },
  {
    id: 'promo_utsav100',
    code: 'UTSAV100',
    title: '₹100 Festive Celebration Discount on Plans ₹899+ (Super Admin Approval Required)',
    discountType: 'flat_paise',
    discountPercent: 0,
    discountFlatPaise: 10000,
    discountValue: 10000,
    maxDiscountPaise: 10000,
    minOrderPaise: 89900,
    applicablePlanIds: 'all_paid',
    validFromIso: '2026-01-01T00:00:00.000Z',
    validUntilIso: '2028-12-31T23:59:59.000Z',
    isEnabled: false,
    usageLimit: 1000,
    redemptionsCount: 0,
    redeemedByWeddingIds: [],
    updatedAtIso: '2026-11-29T00:00:00.000Z',
  },
];

export interface MembershipUpgradePolicyConfig {
  id: string;
  allowPayPriceDifference: boolean;
  creditExistingBaseFeeOnUpgrade: boolean;
  autoRecommendHigherPlanWhenCheaper: boolean;
  preserveExistingAddOnsOnUpgrade: boolean;
  extendValidityToHigherPlan: boolean;
  applicableTaxBps: number;
  taxLabel: string;
  expiryGraceDays: number;
  /** Phase 3: Super Admin configurable quota & feature governance */
  draftCelebrationsLimit: number;
  scheduleEntriesPerCelebrationLimit: number;
  usageNotificationThresholds: number[];
  guestCrudMinTier: number;
  customGuestGroupsMinTier: number;
  csvImportMinTier: number;
  rsvpPortalMinTier: number;
  personalisedCardInviteMinTier: number;
  updatedByEmail?: string;
  updatedAtIso: string;
}

export const DEFAULT_UPGRADE_POLICY: MembershipUpgradePolicyConfig = {
  id: 'global_upgrade_policy',
  allowPayPriceDifference: true,
  creditExistingBaseFeeOnUpgrade: true,
  autoRecommendHigherPlanWhenCheaper: true,
  preserveExistingAddOnsOnUpgrade: true,
  extendValidityToHigherPlan: true,
  applicableTaxBps: 0,
  taxLabel: 'GST (0% Configured)',
  expiryGraceDays: 7,
  draftCelebrationsLimit: 3,
  scheduleEntriesPerCelebrationLimit: 20,
  usageNotificationThresholds: [80, 90, 100],
  guestCrudMinTier: 0,
  customGuestGroupsMinTier: 0,
  csvImportMinTier: 1,
  rsvpPortalMinTier: 0,
  personalisedCardInviteMinTier: 1,
  updatedByEmail: 'founder@shagunly.in',
  updatedAtIso: '2026-11-28T00:00:00.000Z',
};

/** @deprecated Historical read-only archival package type retained for existing records only. */
export type DesignAssistancePackageId =
  | 'basic_design'
  | 'premium_design'
  | 'exclusive_design'
  | string;

/** @deprecated Historical read-only archival package spec retained for existing records only. */
export interface DesignAssistancePackageSpec {
  id: DesignAssistancePackageId;
  name: string;
  feePaise: number;
  feeInr: number;
  revisionLimit: number;
  summary: string;
  includes: string[];
  excludesSoftwareEntitlementsNotice: string;
  isEnabled: boolean;
  version: number;
  orderIndex: number;
  updatedAtIso: string;
}

/** @deprecated Retired from self-service platform; retained empty for legacy hydration compatibility. */
export const DEFAULT_DESIGN_ASSISTANCE_PACKAGES: DesignAssistancePackageSpec[] = [];

export type DesignAssistanceRequestStatus =
  | 'request_submitted'
  | 'awaiting_details'
  | 'design_in_progress'
  | 'preview_ready'
  | 'revision_requested'
  | 'host_approved'
  | 'completed'
  | 'cancelled';

export const DESIGN_ASSISTANCE_STATUS_LABELS: Record<DesignAssistanceRequestStatus, string> = {
  request_submitted: 'Request submitted',
  awaiting_details: 'Awaiting details',
  design_in_progress: 'Design in progress',
  preview_ready: 'Preview ready',
  revision_requested: 'Revision requested',
  host_approved: 'Host approved',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export interface DesignServiceRequestRecord {
  id: string;
  requestRef: string;
  weddingId: string;
  celebrationSlug: string;
  ownerUserId: string;
  ownerEmail: string;
  coupleNames: string;
  packageId: DesignAssistancePackageId;
  packageName: string;
  packageVersion: number;
  unitFeePaise: number;
  revisionLimit: number;
  revisionsUsed: number;
  preferredThemeId: string;
  preferredThemeName: string;
  preferredColours: string;
  celebrationDate: string;
  designInstructions: string;
  additionalRequirements: string;
  approvedPhotoUrls: string[];
  status: DesignAssistanceRequestStatus;
  assignedDesignStaffEmail?: string;
  assignedDesignStaffName?: string;
  previewNotes?: string;
  revisionNotesHistory: Array<{
    round: number;
    note: string;
    requestedAtIso: string;
  }>;
  statusHistory: Array<{
    status: DesignAssistanceRequestStatus;
    actorRole: 'host' | 'super_admin' | 'design_staff';
    note?: string;
    changedAtIso: string;
  }>;
  hostApprovedAtIso?: string;
  completedAtIso?: string;
  createdAtIso: string;
  updatedAtIso: string;
}

export interface PurchasedAddOnRecord {
  addOnId: string;
  name: string;
  category: AddOnCategoryType;
  quantity: number;
  unitFeePaise: number;
  totalFeePaise: number;
  guestsAdded: number;
  eventsAdded: number;
  validityDaysAdded: number;
  entitlementGranted?: FeatureEntitlementKey;
  targetHeroDesignId?: string;
  targetWeddingId?: string;
  purchasedAtIso: string;
}

/**
 * Versioned snapshot of a host's active membership so future Super Admin plan price/limit
 * edits never overwrite or downgrade already-purchased customer benefits (Section 12 & 16).
 */
export interface UserMembershipSnapshot {
  id: string;
  weddingId: string;
  ownerUserId: string;
  ownerEmail: string;
  coupleNames: string;
  planId: MembershipPlanId;
  planSlug?: MembershipPlanId;
  planName: string;
  planVersion: number;
  tierOrder: number;
  baseJoiningFeePaise: number;
  baseGuestLimit: number;
  baseEventLimit: number;
  baseValidityDays: number;
  baseAllowedGuests?: number;
  addOnGuests?: number;
  totalAllowedGuests?: number;
  baseAllowedEvents?: number;
  addOnEvents?: number;
  totalAllowedEvents?: number;
  addOnGuestsAllowance: number;
  addOnEventsAllowance: number;
  addOnValidityDays: number;
  totalGuestAllowance: number;
  totalEventAllowance: number;
  totalValidityDays: number;
  guestsUsedCount: number;
  lifetimeCelebrationsCreatedCount: number;
  activeCelebrationsCount: number;
  wishlistItemsLimit: number;
  wishlistFairUseCap: number;
  removeBrandingEntitled: boolean;
  memoriesBookEntitled: boolean;
  customDomainEntitled: boolean;
  purchasedAddOns: PurchasedAddOnRecord[];
  /** Non-exclusive higher-tier hero designs unlocked individually via ₹99 add-on (scoped by celebration or account) */
  unlockedHeroDesignIds?: string[];
  unlockedHeroDesignsByWedding?: Record<string, string[]>;
  featureEntitlements?: FeatureEntitlementKey[];
  totalPaidPaise: number;
  isComplimentary: boolean;
  complimentaryReason?: string;
  complimentaryGrantedBy?: string;
  isTestMode: boolean;
  status: 'active' | 'expired' | 'complimentary' | 'suspended';
  purchasedAtIso: string;
  expiresAtIso: string;
  updatedAtIso: string;
}

export interface MembershipOrderRecord {
  id: string;
  orderRef: string;
  weddingId: string;
  ownerUserId: string;
  ownerEmail: string;
  coupleNames: string;
  orderType:
    | 'membership_joining'
    | 'plan_upgrade'
    | 'addon_bundle'
    | 'complimentary_grant'
    | 'new_membership'
    | 'membership_upgrade'
    | 'addon_purchase'
    | 'renewal_extension'
    | 'design_assistance';
  planId: MembershipPlanId;
  planName: string;
  planVersion: number;
  previousPlanId?: MembershipPlanId;
  baseMembershipFeePaise: number;
  guestAddOnsTotalPaise: number;
  eventAddOnsTotalPaise: number;
  validityAddOnsTotalPaise: number;
  premiumAddOnsTotalPaise: number;
  designAssistanceTotalPaise?: number;
  designPackageId?: DesignAssistancePackageId;
  designPackageName?: string;
  designWebsitesCount?: number;
  unlockedHeroDesignId?: string;
  subtotalBeforeDiscountsPaise: number;
  promoCode?: string;
  promoDiscountPaise: number;
  upgradeCreditPaise: number;
  applicableTaxesPaise: number;
  refundAmountPaise: number;
  totalPayablePaise: number;
  addOnItemsSummary: string[];
  isTestMode: boolean;
  isComplimentary: boolean;
  grantedByAdminEmail?: string;
  status: 'activated_test' | 'complimentary_active' | 'refunded_test';
  createdAtIso: string;
  displayDate: string;
}

export const DEFAULT_GUEST_GROUPS = [
  'Family',
  'Friends',
  'Relatives',
  'Colleagues',
  'Neighbours',
  'Business associates',
  'Other',
] as const;

export type GuestInvitationStatusType =
  | 'draft_uninvited'
  | 'link_generated'
  | 'shared_manual';

export type GuestRsvpStatusType =
  | 'awaiting_response'
  | 'attending'
  | 'not_attending'
  | 'maybe'
  | 'invited'
  | 'declined';

export interface GuestGroupSpec {
  id: string;
  ownerUserId: string;
  weddingId?: string;
  name: string;
  isDefault: boolean;
  createdAtIso: string;
}

export interface ManagedCelebrationGuest {
  id: string;
  weddingId: string;
  ownerUserId?: string;
  name?: string;
  fullName?: string;
  mobileNumber?: string;
  email?: string;
  phoneOrEmail: string;
  groupName?: string;
  sideOrGroup: string;
  invitationStatus?: GuestInvitationStatusType;
  rsvpStatus: GuestRsvpStatusType;
  guestCount?: number;
  invitedAttendees?: number;
  confirmedAttendees?: number;
  assignedEvents?: string[];
  invitedEvents?: string[];
  privateNotes?: string;
  rsvpToken?: string;
  lastSharedAtIso?: string;
  rsvpRespondedAtIso?: string;
  /** Once invited/shared, deleting this guest does NOT restore consumed guest allowance */
  consumedQuotaLocked?: boolean;
  isSeededDemo?: boolean;
  addedAtIso: string;
  updatedAtIso?: string;
}

export interface PublicGuestRsvpViewPayload {
  token: string;
  weddingId: string;
  celebrationSlug: string;
  celebrationTitle: string;
  celebrationCategoryLabel: string;
  celebrationDate: string;
  celebrationCity: string;
  celebrationVenue: string;
  guestDisplayName: string;
  assignedCeremonies: string[];
  assignedCeremonyDetails?: Array<{
    title: string;
    date: string;
    time: string;
    venue: string;
    dressCode: string;
  }>;
  personalizedInvitationMessage?: string;
  defaultLanguage?: 'en' | 'hi';
  allowGuestLanguageSwitch?: boolean;
  countdownTimezone?: string;
  isPostCelebrationRsvpClosed?: boolean;
  maxAllowedAttendees: number;
  currentRsvpStatus: 'awaiting_response' | 'attending' | 'not_attending' | 'maybe';
  currentConfirmedAttendees: number;
  respondedAtIso?: string;
  isArchivedOrUnavailable?: boolean;
}

export interface AccountUsageSummary {
  ownerUserId: string;
  activeMembershipName: string;
  planId: MembershipPlanId;
  tierOrder: number;
  planVersion: number;
  status: UserMembershipSnapshot['status'];
  totalGuestAllowance: number;
  guestsUsed: number;
  guestsRemaining: number;
  guestUtilizationPct: number;
  guestAlertThreshold: 80 | 90 | 100 | null;
  totalCelebrationAllowance: number;
  celebrationsUsed: number;
  celebrationsRemaining: number;
  celebrationUtilizationPct: number;
  celebrationAlertThreshold: 80 | 90 | 100 | null;
  activePublishedCelebrationsCount: number;
  archivedCelebrationsCount: number;
  draftCelebrationsCount: number;
  draftCelebrationsLimit: number;
  scheduleEntriesLimit: number;
  purchasedAddOnsCount: number;
  purchasedAddOnGuests: number;
  purchasedAddOnCelebrations: number;
  purchasedAddOnValidityDays: number;
  activationDateIso: string;
  expiryDateIso: string;
  remainingValidityDays: number;
  isExpired: boolean;
  isApproachingExpiry: boolean;
  consumedDeletedInvitedAttendees: number;
  updatedAtIso: string;
}

export function generateUnguessableRsvpToken(prefix = 'rsvp'): string {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789ABCDEFGHJKMNPQRSTUVWXYZ';
  let randomPart = '';
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.getRandomValues) {
    const bytes = new Uint8Array(20);
    globalThis.crypto.getRandomValues(bytes);
    for (let i = 0; i < bytes.length; i += 1) {
      randomPart += alphabet[bytes[i] % alphabet.length];
    }
  } else {
    for (let i = 0; i < 20; i += 1) {
      randomPart += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
  }
  return `${prefix}_${randomPart}`;
}

export function getGuestInvitedAttendees(guest: Pick<ManagedCelebrationGuest, 'invitedAttendees' | 'guestCount'>): number {
  const raw = guest.invitedAttendees ?? guest.guestCount ?? 1;
  return Math.max(1, Math.floor(Number(raw) || 1));
}

export function normalizeGuestRsvpForDisplay(
  status?: GuestRsvpStatusType
): 'awaiting_response' | 'attending' | 'not_attending' | 'maybe' {
  if (status === 'attending') return 'attending';
  if (status === 'not_attending' || status === 'declined') return 'not_attending';
  if (status === 'maybe') return 'maybe';
  return 'awaiting_response';
}

export function normalizeGuestRecord(guest: ManagedCelebrationGuest, ownerUserId?: string): ManagedCelebrationGuest {
  const count = getGuestInvitedAttendees(guest);
  const rawContact = (guest.phoneOrEmail || '').trim();
  const mobileNumber =
    guest.mobileNumber ??
    (rawContact && !rawContact.includes('@') ? rawContact : '');
  const email =
    guest.email ?? (rawContact && rawContact.includes('@') ? rawContact : '');
  const group = guest.groupName || guest.sideOrGroup || 'Family';
  const normalizedRsvp = normalizeGuestRsvpForDisplay(guest.rsvpStatus);
  const invitationStatus: GuestInvitationStatusType =
    guest.invitationStatus ||
    (normalizedRsvp === 'attending' || normalizedRsvp === 'not_attending' || normalizedRsvp === 'maybe' || guest.rsvpStatus === 'invited'
      ? 'link_generated'
      : 'draft_uninvited');
  const confirmed =
    guest.confirmedAttendees !== undefined
      ? Math.min(count, Math.max(0, Math.floor(guest.confirmedAttendees)))
      : normalizedRsvp === 'attending'
      ? count
      : 0;

  return {
    ...guest,
    ownerUserId: guest.ownerUserId || ownerUserId,
    name: guest.name || guest.fullName || 'Guest',
    fullName: guest.fullName || guest.name || 'Guest',
    mobileNumber,
    email,
    phoneOrEmail: rawContact || mobileNumber || email || '',
    groupName: group,
    sideOrGroup: guest.sideOrGroup || group,
    invitationStatus,
    rsvpStatus: normalizedRsvp,
    guestCount: count,
    invitedAttendees: count,
    confirmedAttendees: confirmed,
    assignedEvents:
      guest.assignedEvents && guest.assignedEvents.length > 0
        ? guest.assignedEvents
        : guest.invitedEvents && guest.invitedEvents.length > 0
        ? guest.invitedEvents
        : ['Main Celebration'],
    invitedEvents:
      guest.invitedEvents && guest.invitedEvents.length > 0
        ? guest.invitedEvents
        : guest.assignedEvents && guest.assignedEvents.length > 0
        ? guest.assignedEvents
        : ['Main Celebration'],
    rsvpToken: guest.rsvpToken || generateUnguessableRsvpToken(),
    consumedQuotaLocked:
      guest.consumedQuotaLocked !== undefined
        ? guest.consumedQuotaLocked
        : invitationStatus !== 'draft_uninvited' || normalizedRsvp !== 'awaiting_response',
  };
}

export function resolveThresholdAlert(
  used: number,
  total: number,
  thresholds: number[] = [80, 90, 100]
): 80 | 90 | 100 | null {
  if (total <= 0) return null;
  const pct = (used / total) * 100;
  const sorted = [...thresholds].sort((a, b) => b - a);
  for (const t of sorted) {
    if (pct >= t) {
      if (t >= 100) return 100;
      if (t >= 90) return 90;
      if (t >= 80) return 80;
    }
  }
  return null;
}

export interface UpgradeVsAddOnAdvisorResult {
  canStayOnCurrentPlan: boolean;
  requiresPaidUpgradeFirst: boolean;
  recommendedAction: 'upgrade' | 'addons' | 'covered' | 'switch_paid_first';
  currentPlanTotalCostPaise: number;
  recommendedAddOnSummary: string[];
  upgradeCandidate?: {
    plan: MembershipPlanSpec;
    netUpgradeCostPaise: number;
    resultingGuestAllowance: number;
    resultingCelebrationAllowance: number;
    resultingValidityDays: number;
    savingsPaise: number;
  };
  headline: string;
  explanation: string;
}

export function evaluateSmartCapacityUpgradeAdvisor(params: {
  currentMembership: UserMembershipSnapshot;
  currentGuestsUsed: number;
  currentCelebrationsUsed: number;
  neededExtraGuests?: number;
  neededExtraCelebrations?: number;
  requiredFeatures?: FeatureEntitlementKey[];
  plans?: MembershipPlanSpec[];
  addOns?: AddOnPackageSpec[];
  upgradePolicy?: MembershipUpgradePolicyConfig;
}): UpgradeVsAddOnAdvisorResult {
  const plans = (params.plans || DEFAULT_MEMBERSHIP_PLANS).filter((p) => p.isEnabled);
  const addOns = (params.addOns || DEFAULT_ADDON_PACKAGES).filter((a) => a.isEnabled);
  const policy = params.upgradePolicy || DEFAULT_UPGRADE_POLICY;
  const mem = params.currentMembership;

  const targetGuestsNeeded = Math.max(
    mem.totalGuestAllowance,
    params.currentGuestsUsed + Math.max(0, params.neededExtraGuests || 0)
  );
  const targetCelebrationsNeeded = Math.max(
    mem.totalEventAllowance,
    params.currentCelebrationsUsed + Math.max(0, params.neededExtraCelebrations || 0)
  );

  const guestDeficit = Math.max(0, targetGuestsNeeded - mem.totalGuestAllowance);
  const celebrationDeficit = Math.max(0, targetCelebrationsNeeded - mem.totalEventAllowance);

  const preservedAddOnGuests = policy.preserveExistingAddOnsOnUpgrade ? mem.addOnGuestsAllowance || 0 : 0;
  const preservedAddOnEvents = policy.preserveExistingAddOnsOnUpgrade ? mem.addOnEventsAllowance || 0 : 0;
  const preservedAddOnValidity = policy.preserveExistingAddOnsOnUpgrade ? mem.addOnValidityDays || 0 : 0;

  // Estimate cheapest add-on combination on current paid plan
  let addOnCostPaise = 0;
  const addOnLabels: string[] = [];
  if (guestDeficit > 0) {
    const guestPacks = addOns
      .filter((a) => a.category === 'guest_pack' && (a.guestsAdded ?? a.additionalGuests ?? 0) > 0)
      .sort((a, b) => a.feePaise - b.feePaise);
    const matchingSingle = guestPacks.find(
      (a) => (a.guestsAdded ?? a.additionalGuests ?? 0) >= guestDeficit
    );
    if (matchingSingle) {
      addOnCostPaise += matchingSingle.feePaise;
      addOnLabels.push(matchingSingle.name);
    } else if (guestPacks.length > 0) {
      const largest = guestPacks[guestPacks.length - 1];
      const qty = Math.ceil(guestDeficit / Math.max(1, largest.guestsAdded ?? largest.additionalGuests ?? 25));
      addOnCostPaise += largest.feePaise * qty;
      addOnLabels.push(`${largest.name} × ${qty}`);
    }
  }
  if (celebrationDeficit > 0) {
    const eventPacks = addOns
      .filter((a) => a.category === 'event_pack' && (a.eventsAdded ?? a.additionalEvents ?? 0) > 0)
      .sort((a, b) => a.feePaise - b.feePaise);
    const matchingSingle = eventPacks.find(
      (a) => (a.eventsAdded ?? a.additionalEvents ?? 0) >= celebrationDeficit
    );
    if (matchingSingle) {
      addOnCostPaise += matchingSingle.feePaise;
      addOnLabels.push(matchingSingle.name);
    } else if (eventPacks.length > 0) {
      const largest = eventPacks[eventPacks.length - 1];
      const qty = Math.ceil(celebrationDeficit / Math.max(1, largest.eventsAdded ?? largest.additionalEvents ?? 1));
      addOnCostPaise += largest.feePaise * qty;
      addOnLabels.push(`${largest.name} × ${qty}`);
    }
  }

  const candidateHigherPlans = plans
    .filter((p) => p.tierOrder > mem.tierOrder)
    .sort((a, b) => a.tierOrder - b.tierOrder);

  let bestUpgrade: UpgradeVsAddOnAdvisorResult['upgradeCandidate'];
  for (const candidate of candidateHigherPlans) {
    const resultingGuests = candidate.guestLimit + preservedAddOnGuests;
    const resultingCelebrations = candidate.eventLimit + preservedAddOnEvents;
    const resultingValidity = candidate.validityDays + preservedAddOnValidity;
    const meetsGuests = resultingGuests >= targetGuestsNeeded;
    const meetsCelebrations = resultingCelebrations >= targetCelebrationsNeeded;
    const meetsValidity = resultingValidity >= mem.totalValidityDays;
    const meetsFeatures =
      !params.requiredFeatures ||
      params.requiredFeatures.every((fk) => candidate.includedFeatureKeys.includes(fk));

    if (meetsGuests && meetsCelebrations && meetsValidity && meetsFeatures) {
      const credit =
        !mem.isComplimentary &&
        mem.baseJoiningFeePaise > 0 &&
        (policy.creditExistingBaseFeeOnUpgrade || policy.allowPayPriceDifference)
          ? Math.min(candidate.joiningFeePaise, mem.baseJoiningFeePaise)
          : 0;
      const netUpgradeCostPaise = Math.max(0, candidate.joiningFeePaise - credit);
      const savingsPaise =
        mem.baseJoiningFeePaise > 0 && addOnCostPaise > 0
          ? Math.max(0, addOnCostPaise - netUpgradeCostPaise)
          : 0;
      bestUpgrade = {
        plan: candidate,
        netUpgradeCostPaise,
        resultingGuestAllowance: resultingGuests,
        resultingCelebrationAllowance: resultingCelebrations,
        resultingValidityDays: resultingValidity,
        savingsPaise,
      };
      break;
    }
  }

  if (guestDeficit === 0 && celebrationDeficit === 0 && (!params.requiredFeatures || params.requiredFeatures.length === 0)) {
    return {
      canStayOnCurrentPlan: true,
      requiresPaidUpgradeFirst: false,
      recommendedAction: 'covered',
      currentPlanTotalCostPaise: 0,
      recommendedAddOnSummary: [],
      upgradeCandidate: bestUpgrade,
      headline: `Your ${mem.planName} membership covers your current usage.`,
      explanation: `${Math.max(0, mem.totalGuestAllowance - params.currentGuestsUsed)} guest spots and ${Math.max(0, mem.totalEventAllowance - params.currentCelebrationsUsed)} Website Publication Credits remain.`,
    };
  }

  if (mem.planId === 'shubh' || mem.baseJoiningFeePaise === 0) {
    return {
      canStayOnCurrentPlan: false,
      requiresPaidUpgradeFirst: true,
      recommendedAction: 'switch_paid_first',
      currentPlanTotalCostPaise: 0,
      recommendedAddOnSummary: [],
      upgradeCandidate: bestUpgrade,
      headline: bestUpgrade
        ? `Upgrade to ${bestUpgrade.plan.name} (${formatPaiseToInrDisplay(bestUpgrade.netUpgradeCostPaise)})`
        : 'Upgrade to a Paid Membership (Samriddhi ₹499+)',
      explanation:
        'Free Shubh previews include 0 Website Publication Credits and cannot publish publicly or stack add-ons directly. Upgrading unlocks Website Publication Credits, shared guest capacity, longer validity, and add-on eligibility.',
    };
  }

  const upgradeCheaperOrEqual = Boolean(
    bestUpgrade && addOnCostPaise > 0 && bestUpgrade.netUpgradeCostPaise <= addOnCostPaise
  );

  if (upgradeCheaperOrEqual && bestUpgrade) {
    return {
      canStayOnCurrentPlan: true,
      requiresPaidUpgradeFirst: false,
      recommendedAction: 'upgrade',
      currentPlanTotalCostPaise: addOnCostPaise,
      recommendedAddOnSummary: addOnLabels,
      upgradeCandidate: bestUpgrade,
      headline: `Recommended: Upgrade to ${bestUpgrade.plan.name} for ${formatPaiseToInrDisplay(
        bestUpgrade.netUpgradeCostPaise
      )}`,
      explanation: `Instead of spending ${formatPaiseToInrDisplay(
        addOnCostPaise
      )} on add-ons (${addOnLabels.join(' + ')}), upgrading to ${
        bestUpgrade.plan.name
      } gives ${bestUpgrade.resultingGuestAllowance} guests, ${
        bestUpgrade.resultingCelebrationAllowance
      } Website Publication Credits, ${bestUpgrade.resultingValidityDays} days validity, and preserves existing add-ons while saving ${formatPaiseToInrDisplay(
        bestUpgrade.savingsPaise
      )}.`,
    };
  }

  return {
    canStayOnCurrentPlan: true,
    requiresPaidUpgradeFirst: false,
    recommendedAction: 'addons',
    currentPlanTotalCostPaise: addOnCostPaise,
    recommendedAddOnSummary: addOnLabels,
    upgradeCandidate: bestUpgrade,
    headline: `Recommended: Add ${addOnLabels.join(' + ')} (${formatPaiseToInrDisplay(
      addOnCostPaise
    )})`,
    explanation: bestUpgrade
      ? `Adding ${addOnLabels.join(' + ')} costs ${formatPaiseToInrDisplay(
          addOnCostPaise
        )} on your current ${mem.planName} plan, compared to ${formatPaiseToInrDisplay(
          bestUpgrade.netUpgradeCostPaise
        )} to upgrade to ${bestUpgrade.plan.name}.`
      : `Add ${addOnLabels.join(' + ')} to expand your ${mem.planName} capacity immediately.`,
  };
}

export interface PackageBuilderLineItem {
  addOn: AddOnPackageSpec;
  quantity: number;
  subtotalPaise: number;
  guestsAdded: number;
  eventsAdded: number;
  validityDaysAdded: number;
  entitlementGranted?: FeatureEntitlementKey;
}

export interface PackageBuilderCalculationResult {
  selectedPlan: MembershipPlanSpec;
  basePlan: MembershipPlanSpec;
  lineItems: PackageBuilderLineItem[];
  skippedIncludedAddOnIds: string[];
  baseGuests: number;
  addedGuests: number;
  totalGuests: number;
  baseEvents: number;
  addedEvents: number;
  totalEvents: number;
  totalWebsiteCredits: number;
  baseValidityDays: number;
  addedValidityDays: number;
  totalValidityDays: number;
  basePlanFeePaise: number;
  guestAddOnsPaise: number;
  eventAddOnsPaise: number;
  validityAddOnsPaise: number;
  premiumAddOnsPaise: number;
  subtotalBeforeDiscountPaise: number;
  upgradeCreditPaise: number;
  promoDiscountPaise: number;
  appliedPromo?: PromotionalDiscountSpec;
  promoError?: string;
  applicableTaxesPaise: number;
  taxLabel: string;
  totalPayablePaise: number;
  recommendedHigherPlan?: {
    plan: MembershipPlanSpec;
    higherPlanCostPaise: number;
    savingsPaise: number;
    reason: string;
  };
}

export function calculatePackageBuilderSummary(params: {
  selectedPlanId: MembershipPlanId;
  selectedAddOnQuantities?: Record<string, number>;
  promoCodeInput?: string;
  currentMembership?: UserMembershipSnapshot | null;
  plans?: MembershipPlanSpec[];
  addOns?: AddOnPackageSpec[];
  promotions?: PromotionalDiscountSpec[];
  upgradePolicy?: MembershipUpgradePolicyConfig;
  nowMs?: number;
}): PackageBuilderCalculationResult {
  const plans = params.plans || DEFAULT_MEMBERSHIP_PLANS;
  const addOns = params.addOns || DEFAULT_ADDON_PACKAGES;
  const promotions = params.promotions || DEFAULT_PROMOTIONS;
  const upgradePolicy = params.upgradePolicy || DEFAULT_UPGRADE_POLICY;
  const selectedAddOnQuantities = params.selectedAddOnQuantities || {};
  const currentMembership = params.currentMembership;
  const nowMs = params.nowMs ?? Date.now();

  const enabledPlans = plans.filter((p) => p.isEnabled);
  const selectedPlan =
    enabledPlans.find((p) => p.id === params.selectedPlanId) ||
    plans.find((p) => p.id === params.selectedPlanId) ||
    DEFAULT_MEMBERSHIP_PLANS[0];

  const lineItems: PackageBuilderLineItem[] = [];
  const skippedIncludedAddOnIds: string[] = [];

  let guestAddOnsPaise = 0;
  let eventAddOnsPaise = 0;
  let validityAddOnsPaise = 0;
  let premiumAddOnsPaise = 0;

  let addedGuests = 0;
  let addedEvents = 0;
  let addedValidityDays = 0;

  const isPaidSelectionOrExistingPaid =
    selectedPlan.joiningFeePaise > 0 ||
    Boolean(currentMembership && currentMembership.baseJoiningFeePaise > 0);

  // Free Shubh accounts cannot purchase standalone add-ons without upgrading to a paid plan
  if (isPaidSelectionOrExistingPaid && selectedPlan.joiningFeePaise > 0) {
    for (const [addOnId, rawQty] of Object.entries(selectedAddOnQuantities)) {
      const qty = Math.max(0, Math.floor(Number(rawQty) || 0));
      if (qty <= 0) continue;
      const addOn = addOns.find((a) => a.id === addOnId && a.isEnabled);
      if (!addOn) continue;

      const isIncluded =
        (addOn.includedFromTierOrder !== undefined &&
          selectedPlan.tierOrder >= addOn.includedFromTierOrder) ||
        (addOn.entitlementGranted === 'remove_shagunshri_branding' &&
          selectedPlan.removeBrandingIncluded) ||
        (addOn.id !== 'addon_premium_hero_design' &&
          Boolean(
            addOn.entitlementGranted &&
              currentMembership?.featureEntitlements?.includes(addOn.entitlementGranted)
          ));

      if (isIncluded) {
        skippedIncludedAddOnIds.push(addOn.id);
        continue;
      }

      const subtotalPaise = addOn.feePaise * qty;
      const gAdd = (addOn.guestsAdded ?? addOn.additionalGuests ?? 0) * qty;
      const eAdd = (addOn.eventsAdded ?? addOn.additionalEvents ?? 0) * qty;
      const vAdd = (addOn.validityDaysAdded ?? addOn.additionalValidityDays ?? 0) * qty;

      if (addOn.category === 'guest_pack') {
        guestAddOnsPaise += subtotalPaise;
        addedGuests += gAdd;
      } else if (addOn.category === 'event_pack') {
        eventAddOnsPaise += subtotalPaise;
        addedEvents += eAdd;
      } else if (addOn.category === 'validity_pack') {
        validityAddOnsPaise += subtotalPaise;
        addedValidityDays += vAdd;
      } else if (addOn.category === 'premium_feature') {
        premiumAddOnsPaise += subtotalPaise;
      }

      lineItems.push({
        addOn,
        quantity: qty,
        subtotalPaise,
        guestsAdded: gAdd,
        eventsAdded: eAdd,
        validityDaysAdded: vAdd,
        entitlementGranted: addOn.entitlementGranted ?? addOn.grantedFeatureKey,
      });
    }
  }

  const isSamePlanAsCurrent = Boolean(
    currentMembership && currentMembership.planId === selectedPlan.id
  );
  const isUpgradingFromPaidPlan = Boolean(
    currentMembership &&
      !currentMembership.isComplimentary &&
      currentMembership.baseJoiningFeePaise > 0 &&
      selectedPlan.tierOrder > currentMembership.tierOrder
  );

  const basePlanFeePaise = isSamePlanAsCurrent ? 0 : Math.max(0, selectedPlan.joiningFeePaise);
  const rawUpgradeCreditPaise =
    isUpgradingFromPaidPlan &&
    (upgradePolicy.creditExistingBaseFeeOnUpgrade || upgradePolicy.allowPayPriceDifference)
      ? Math.max(0, Math.min(basePlanFeePaise, currentMembership?.baseJoiningFeePaise || 0))
      : 0;
  const upgradeCreditPaise = Math.max(0, rawUpgradeCreditPaise);

  const subtotalBeforeDiscountPaise =
    basePlanFeePaise +
    guestAddOnsPaise +
    eventAddOnsPaise +
    validityAddOnsPaise +
    premiumAddOnsPaise;

  const netAfterUpgradeCreditPaise = Math.max(0, subtotalBeforeDiscountPaise - upgradeCreditPaise);

  let promoDiscountPaise = 0;
  let appliedPromo: PromotionalDiscountSpec | undefined;
  let promoError: string | undefined;

  const cleanPromo = (params.promoCodeInput || '').trim().toUpperCase();
  if (cleanPromo) {
    const matched = promotions.find((p) => p.code.toUpperCase() === cleanPromo);
    if (!matched) {
      promoError = `Promo code "${cleanPromo}" was not found.`;
    } else if (!matched.isEnabled) {
      promoError = `Promo code "${cleanPromo}" is currently inactive and requires Super Admin approval before redemption.`;
    } else if (
      matched.validFromIso &&
      !isNaN(new Date(matched.validFromIso).getTime()) &&
      nowMs < new Date(matched.validFromIso).getTime()
    ) {
      promoError = `Promo code "${cleanPromo}" is not yet active (starts ${new Date(
        matched.validFromIso
      ).toLocaleDateString('en-IN')}).`;
    } else if (
      matched.validUntilIso &&
      !isNaN(new Date(matched.validUntilIso).getTime()) &&
      nowMs > new Date(matched.validUntilIso).getTime()
    ) {
      promoError = `Promo code "${cleanPromo}" has expired.`;
    } else if (
      matched.usageLimit !== undefined &&
      matched.redemptionsCount >= matched.usageLimit
    ) {
      promoError = `Promo code "${cleanPromo}" has reached its maximum usage limit (${matched.usageLimit} redemptions).`;
    } else if (
      currentMembership?.weddingId &&
      matched.redeemedByWeddingIds?.includes(currentMembership.weddingId)
    ) {
      promoError = `Promo code "${cleanPromo}" has already been redeemed for this celebration account.`;
    } else if (
      matched.applicablePlanIds &&
      matched.applicablePlanIds !== 'all' &&
      ((matched.applicablePlanIds === 'all_paid' && selectedPlan.joiningFeePaise <= 0) ||
        (matched.applicablePlanIds !== 'all_paid' &&
          !matched.applicablePlanIds
            .split(',')
            .map((s) => s.trim().toLowerCase())
            .includes(selectedPlan.id.toLowerCase())))
    ) {
      promoError = `Promo code "${cleanPromo}" is not eligible for the ${selectedPlan.name} membership package.`;
    } else if (netAfterUpgradeCreditPaise < matched.minOrderPaise) {
      promoError = `Promo code "${cleanPromo}" requires a minimum net order of ${formatPaiseToInrDisplay(
        matched.minOrderPaise
      )}.`;
    } else {
      appliedPromo = matched;
      let calculatedDiscount = 0;
      if (matched.discountType === 'flat_paise') {
        const flat = Math.max(0, matched.discountFlatPaise ?? matched.discountValue ?? 0);
        calculatedDiscount = Math.min(netAfterUpgradeCreditPaise, flat);
      } else if (matched.discountType === 'percentage') {
        const pct = Math.min(100, Math.max(0, matched.discountPercent ?? 10));
        calculatedDiscount = Math.round((netAfterUpgradeCreditPaise * pct) / 100);
      } else {
        const bps = Math.min(10000, Math.max(0, matched.discountValue ?? 1000));
        calculatedDiscount = Math.round((netAfterUpgradeCreditPaise * bps) / 10000);
      }
      if (matched.maxDiscountPaise !== undefined && matched.maxDiscountPaise > 0) {
        calculatedDiscount = Math.min(calculatedDiscount, matched.maxDiscountPaise);
      }
      promoDiscountPaise = Math.max(0, Math.min(netAfterUpgradeCreditPaise, calculatedDiscount));
    }
  }

  const netBeforeTaxPaise = Math.max(0, netAfterUpgradeCreditPaise - promoDiscountPaise);
  const taxBps = Math.max(0, Math.floor(Number(upgradePolicy.applicableTaxBps) || 0));
  const applicableTaxesPaise = taxBps > 0 ? Math.round((netBeforeTaxPaise * taxBps) / 10000) : 0;
  const totalPayablePaise = netBeforeTaxPaise + applicableTaxesPaise;

  const existingAddOnGuests =
    currentMembership && upgradePolicy.preserveExistingAddOnsOnUpgrade
      ? currentMembership.addOnGuestsAllowance || 0
      : 0;
  const existingAddOnEvents =
    currentMembership && upgradePolicy.preserveExistingAddOnsOnUpgrade
      ? currentMembership.addOnEventsAllowance || 0
      : 0;
  const existingAddOnValidity =
    currentMembership && upgradePolicy.preserveExistingAddOnsOnUpgrade
      ? currentMembership.addOnValidityDays || 0
      : 0;

  const baseGuests = selectedPlan.guestLimit;
  const baseEvents = selectedPlan.eventLimit;
  const baseValidityDays = selectedPlan.validityDays;

  const totalGuests = baseGuests + existingAddOnGuests + addedGuests;
  const totalEvents = baseEvents + existingAddOnEvents + addedEvents;
  const totalValidityDays = baseValidityDays + existingAddOnValidity + addedValidityDays;

  // Smart Higher-Plan Value Recommendation
  const softwareNetAfterUpgradeCreditPaise = Math.max(0, netAfterUpgradeCreditPaise);
  let recommendedHigherPlan: PackageBuilderCalculationResult['recommendedHigherPlan'];
  if (lineItems.length > 0 && upgradePolicy.autoRecommendHigherPlanWhenCheaper) {
    const requiredFeatureKeys = lineItems
      .map((li) => li.entitlementGranted)
      .filter((k): k is FeatureEntitlementKey => Boolean(k));

    const candidateHigherPlans = enabledPlans
      .filter((p) => p.tierOrder > selectedPlan.tierOrder)
      .sort((a, b) => a.joiningFeePaise - b.joiningFeePaise);

    for (const candidate of candidateHigherPlans) {
      const candidateCredit =
        currentMembership &&
        !currentMembership.isComplimentary &&
        currentMembership.baseJoiningFeePaise > 0 &&
        candidate.tierOrder > currentMembership.tierOrder &&
        (upgradePolicy.creditExistingBaseFeeOnUpgrade || upgradePolicy.allowPayPriceDifference)
          ? Math.min(candidate.joiningFeePaise, currentMembership.baseJoiningFeePaise)
          : 0;
      const candidateNetCostPaise = Math.max(0, candidate.joiningFeePaise - candidateCredit);

      const meetsGuests = candidate.guestLimit + existingAddOnGuests >= totalGuests;
      const meetsEvents = candidate.eventLimit + existingAddOnEvents >= totalEvents;
      const meetsValidity = candidate.validityDays + existingAddOnValidity >= totalValidityDays;
      const meetsFeatures = requiredFeatureKeys.every(
        (fk) =>
          candidate.includedFeatureKeys.includes(fk) ||
          Boolean(currentMembership?.featureEntitlements?.includes(fk))
      );

      if (
        meetsGuests &&
        meetsEvents &&
        meetsValidity &&
        meetsFeatures &&
        candidateNetCostPaise <= softwareNetAfterUpgradeCreditPaise
      ) {
        const savingsPaise = Math.max(
          0,
          softwareNetAfterUpgradeCreditPaise - candidateNetCostPaise
        );
        recommendedHigherPlan = {
          plan: candidate,
          higherPlanCostPaise: candidateNetCostPaise,
          savingsPaise,
          reason:
            savingsPaise > 0
              ? `Upgrading directly to ${candidate.name} gives you ${candidate.guestLimit.toLocaleString(
                  'en-IN'
                )} guests, ${candidate.eventLimit} Website Publication Credits, ${
                  candidate.validityDays
                } days validity, and matching features while saving ${formatPaiseToInrDisplay(
                  savingsPaise
                )}!`
              : `Upgrading directly to ${candidate.name} includes ${candidate.guestLimit.toLocaleString(
                  'en-IN'
                )} guests, ${candidate.eventLimit} Website Publication Credits, ${
                  candidate.validityDays
                } days validity, and all higher-tier features at the same price!`,
        };
        break;
      }
    }
  }

  return {
    selectedPlan,
    basePlan: selectedPlan,
    lineItems,
    skippedIncludedAddOnIds,
    baseGuests,
    addedGuests,
    totalGuests,
    baseEvents,
    addedEvents,
    totalEvents,
    totalWebsiteCredits: totalEvents,
    baseValidityDays,
    addedValidityDays,
    totalValidityDays,
    basePlanFeePaise,
    guestAddOnsPaise,
    eventAddOnsPaise,
    validityAddOnsPaise,
    premiumAddOnsPaise,
    subtotalBeforeDiscountPaise,
    upgradeCreditPaise,
    promoDiscountPaise,
    appliedPromo,
    promoError,
    applicableTaxesPaise,
    taxLabel: upgradePolicy.taxLabel || 'GST',
    totalPayablePaise,
    recommendedHigherPlan,
  };
}

export function evaluateMembershipExpiry(membership: UserMembershipSnapshot): {
  daysRemaining: number;
  isExpired: boolean;
  isApproachingExpiry: boolean;
  isWarning: boolean;
  isReadOnly: boolean;
} {
  const expiresMs = new Date(membership.expiresAtIso).getTime();
  const nowMs = Date.now();
  const diffDays = Math.ceil((expiresMs - nowMs) / (1000 * 60 * 60 * 24));
  const daysRemaining = Math.max(0, isNaN(diffDays) ? membership.totalValidityDays : diffDays);
  const isExpired = daysRemaining <= 0 || membership.status === 'expired';
  const isApproachingExpiry = !isExpired && daysRemaining <= 10;
  return {
    daysRemaining,
    isExpired,
    isApproachingExpiry,
    isWarning: isApproachingExpiry,
    isReadOnly: isExpired,
  };
}

export function formatPaiseToInr(paise: number): string {
  const inr = Math.round((Number(paise) || 0) / 100);
  return inr.toLocaleString('en-IN');
}

export function formatPaiseToInrDisplay(paise: number): string {
  const inr = Math.round((Number(paise) || 0) / 100);
  return `₹${inr.toLocaleString('en-IN')}`;
}

export function createInitialFreeShubhMembership(
  weddingId: string,
  ownerUserId: string,
  ownerEmail: string,
  coupleNames = 'Celebration Host'
): UserMembershipSnapshot {
  const shubh = DEFAULT_MEMBERSHIP_PLANS[0];
  const now = new Date();
  const expiresAt = new Date(now.getTime() + shubh.validityDays * 86400 * 1000);
  return {
    id: `um_${weddingId}`,
    weddingId,
    ownerUserId,
    ownerEmail,
    coupleNames,
    planId: shubh.id,
    planSlug: shubh.id,
    planName: shubh.name,
    planVersion: shubh.version,
    tierOrder: shubh.tierOrder,
    baseJoiningFeePaise: 0,
    baseGuestLimit: shubh.guestLimit,
    baseEventLimit: 0, // Shubh includes 0 Website Publication Credits
    baseValidityDays: shubh.validityDays,
    baseAllowedGuests: shubh.guestLimit,
    addOnGuests: 0,
    totalAllowedGuests: shubh.guestLimit,
    baseAllowedEvents: 0,
    addOnEvents: 0,
    totalAllowedEvents: 0,
    addOnGuestsAllowance: 0,
    addOnEventsAllowance: 0,
    addOnValidityDays: 0,
    totalGuestAllowance: shubh.guestLimit,
    totalEventAllowance: 0,
    totalValidityDays: shubh.validityDays,
    guestsUsedCount: 0,
    lifetimeCelebrationsCreatedCount: 0,
    activeCelebrationsCount: 0,
    wishlistItemsLimit: shubh.wishlistItemsLimit,
    wishlistFairUseCap: shubh.wishlistFairUseCap,
    removeBrandingEntitled: false,
    memoriesBookEntitled: false,
    customDomainEntitled: false,
    purchasedAddOns: [],
    featureEntitlements: shubh.includedFeatureKeys,
    totalPaidPaise: 0,
    isComplimentary: false,
    isTestMode: true,
    status: 'active',
    purchasedAtIso: now.toISOString(),
    expiresAtIso: expiresAt.toISOString(),
    updatedAtIso: now.toISOString(),
  };
}

export const INITIAL_SEEDED_GUESTS: Record<string, ManagedCelebrationGuest[]> = {
  wedding_aarav_ananya: [
    {
      id: 'gst_aa_1',
      weddingId: 'wedding_aarav_ananya',
      ownerUserId: 'user_aarav_ananya',
      name: 'Rajesh & Sunita Singhania',
      fullName: 'Rajesh & Sunita Singhania',
      mobileNumber: '+91 98201 44110',
      email: '',
      phoneOrEmail: '+91 98201 44110',
      groupName: 'Family',
      sideOrGroup: 'Family',
      invitationStatus: 'shared_manual',
      rsvpStatus: 'attending',
      guestCount: 4,
      invitedAttendees: 4,
      confirmedAttendees: 4,
      assignedEvents: ['Royal Welcome Dinner', 'Pheras & Grand Reception'],
      invitedEvents: ['Royal Welcome Dinner', 'Pheras & Grand Reception'],
      rsvpToken: 'rsvp_aa_singhania_demo_01',
      consumedQuotaLocked: true,
      isSeededDemo: true,
      addedAtIso: '2026-11-10T10:00:00.000Z',
    },
    {
      id: 'gst_aa_2',
      weddingId: 'wedding_aarav_ananya',
      ownerUserId: 'user_aarav_ananya',
      name: 'Vikramaditya & Nandini Sharma',
      fullName: 'Vikramaditya & Nandini Sharma',
      mobileNumber: '+91 98112 77890',
      email: '',
      phoneOrEmail: '+91 98112 77890',
      groupName: 'Relatives',
      sideOrGroup: 'Relatives',
      invitationStatus: 'shared_manual',
      rsvpStatus: 'attending',
      guestCount: 3,
      invitedAttendees: 3,
      confirmedAttendees: 3,
      assignedEvents: ['Haldi & Mehendi Carnival', 'Pheras & Grand Reception'],
      invitedEvents: ['Haldi & Mehendi Carnival', 'Pheras & Grand Reception'],
      rsvpToken: 'rsvp_aa_sharma_demo_02',
      consumedQuotaLocked: true,
      isSeededDemo: true,
      addedAtIso: '2026-11-12T10:00:00.000Z',
    },
    {
      id: 'gst_aa_3',
      weddingId: 'wedding_aarav_ananya',
      ownerUserId: 'user_aarav_ananya',
      name: 'Rohan Malhotra & Family',
      fullName: 'Rohan Malhotra & Family',
      mobileNumber: '',
      email: 'rohan.malhotra@example.com',
      phoneOrEmail: 'rohan.malhotra@example.com',
      groupName: 'Friends',
      sideOrGroup: 'Friends',
      invitationStatus: 'link_generated',
      rsvpStatus: 'awaiting_response',
      guestCount: 2,
      invitedAttendees: 2,
      confirmedAttendees: 0,
      assignedEvents: ['Pheras & Grand Reception'],
      invitedEvents: ['Pheras & Grand Reception'],
      rsvpToken: 'rsvp_aa_malhotra_demo_03',
      consumedQuotaLocked: true,
      isSeededDemo: true,
      addedAtIso: '2026-11-15T10:00:00.000Z',
    },
  ],
  wedding_rahul_priya: [
    {
      id: 'gst_rp_1',
      weddingId: 'wedding_rahul_priya',
      ownerUserId: 'user_rahul_priya',
      name: 'Anil & Kavita Verma',
      fullName: 'Anil & Kavita Verma',
      mobileNumber: '+91 98450 12345',
      email: '',
      phoneOrEmail: '+91 98450 12345',
      groupName: 'Family',
      sideOrGroup: 'Family',
      invitationStatus: 'shared_manual',
      rsvpStatus: 'attending',
      guestCount: 3,
      invitedAttendees: 3,
      confirmedAttendees: 3,
      assignedEvents: ['Mehendi & Family High Tea', 'Roka & Ring Ceremony Soirée'],
      invitedEvents: ['Mehendi & Family High Tea', 'Roka & Ring Ceremony Soirée'],
      rsvpToken: 'rsvp_rp_verma_demo_01',
      consumedQuotaLocked: true,
      isSeededDemo: true,
      addedAtIso: '2026-11-14T10:00:00.000Z',
    },
  ],
  wedding_aman_riya: [
    {
      id: 'gst_ar_1',
      weddingId: 'wedding_aman_riya',
      ownerUserId: 'user_aman_riya',
      name: 'Siddharth & Neha Khanna',
      fullName: 'Siddharth & Neha Khanna',
      mobileNumber: '+91 98209 55112',
      email: '',
      phoneOrEmail: '+91 98209 55112',
      groupName: 'Neighbours',
      sideOrGroup: 'Neighbours',
      invitationStatus: 'shared_manual',
      rsvpStatus: 'attending',
      guestCount: 2,
      invitedAttendees: 2,
      confirmedAttendees: 2,
      assignedEvents: ['Vastu Shanti & Ganesh Puja', 'Griha Pravesh Open-House Feast'],
      invitedEvents: ['Vastu Shanti & Ganesh Puja', 'Griha Pravesh Open-House Feast'],
      rsvpToken: 'rsvp_ar_khanna_demo_01',
      consumedQuotaLocked: true,
      isSeededDemo: true,
      addedAtIso: '2026-11-18T10:00:00.000Z',
    },
  ],
  wedding_kavya_50th: [
    {
      id: 'gst_kd_1',
      weddingId: 'wedding_kavya_50th',
      ownerUserId: 'user_kavya_50th',
      name: 'Rohan & Aditi Kulkarni',
      fullName: 'Rohan & Aditi Kulkarni',
      mobileNumber: '+91 98220 33445',
      email: '',
      phoneOrEmail: '+91 98220 33445',
      groupName: 'Friends',
      sideOrGroup: 'Friends',
      invitationStatus: 'shared_manual',
      rsvpStatus: 'attending',
      guestCount: 2,
      invitedAttendees: 2,
      confirmedAttendees: 2,
      assignedEvents: ['Sunset Jazz, Toast & Birthday Dinner'],
      invitedEvents: ['Sunset Jazz, Toast & Birthday Dinner'],
      rsvpToken: 'rsvp_kd_kulkarni_demo_01',
      consumedQuotaLocked: true,
      isSeededDemo: true,
      addedAtIso: '2026-11-22T10:00:00.000Z',
    },
  ],
};

export const INITIAL_USER_MEMBERSHIPS: Record<string, UserMembershipSnapshot> = (() => {
  const saubhagya = DEFAULT_MEMBERSHIP_PLANS.find((p) => p.id === 'saubhagya')!;
  const utsav = DEFAULT_MEMBERSHIP_PLANS.find((p) => p.id === 'utsav')!;
  const shubh = DEFAULT_MEMBERSHIP_PLANS.find((p) => p.id === 'shubh')!;

  const now = new Date();
  const in310Days = new Date(now.getTime() + 310 * 86400 * 1000).toISOString();
  const in515Days = new Date(now.getTime() + 515 * 86400 * 1000).toISOString();
  const in14Days = new Date(now.getTime() + 14 * 86400 * 1000).toISOString();

  // Existing Customer Protection: Preserve v1 prices, credits & validity snapshots for pre-8.5 accounts
  const v1SaubhagyaFeePaise = 64900;
  const v1SaubhagyaCredits = 3;
  const v1UtsavFeePaise = 109900;
  const v1UtsavCredits = 5;
  const v1ShubhLegacyShowcaseCredits = 1;

  return {
    wedding_aarav_ananya: {
      id: 'um_wedding_aarav_ananya',
      weddingId: 'wedding_aarav_ananya',
      ownerUserId: 'user_aarav_ananya',
      ownerEmail: 'aarav.ananya@shagunshri.in',
      coupleNames: 'Aarav & Ananya',
      planId: 'saubhagya',
      planSlug: 'saubhagya',
      planName: saubhagya.name,
      planVersion: 1,
      tierOrder: saubhagya.tierOrder,
      baseJoiningFeePaise: v1SaubhagyaFeePaise,
      baseGuestLimit: saubhagya.guestLimit,
      baseEventLimit: v1SaubhagyaCredits,
      baseValidityDays: saubhagya.validityDays,
      baseAllowedGuests: saubhagya.guestLimit,
      addOnGuests: 0,
      totalAllowedGuests: saubhagya.guestLimit,
      baseAllowedEvents: v1SaubhagyaCredits,
      addOnEvents: 0,
      totalAllowedEvents: v1SaubhagyaCredits,
      addOnGuestsAllowance: 0,
      addOnEventsAllowance: 0,
      addOnValidityDays: 0,
      totalGuestAllowance: saubhagya.guestLimit,
      totalEventAllowance: v1SaubhagyaCredits,
      totalValidityDays: saubhagya.validityDays,
      guestsUsedCount: 9,
      lifetimeCelebrationsCreatedCount: 3,
      activeCelebrationsCount: 3,
      wishlistItemsLimit: saubhagya.wishlistItemsLimit,
      wishlistFairUseCap: saubhagya.wishlistFairUseCap,
      removeBrandingEntitled: false,
      memoriesBookEntitled: false,
      customDomainEntitled: false,
      purchasedAddOns: [],
      featureEntitlements: saubhagya.includedFeatureKeys,
      totalPaidPaise: v1SaubhagyaFeePaise,
      isComplimentary: false,
      isTestMode: true,
      status: 'active',
      purchasedAtIso: '2026-10-03T10:00:00.000Z',
      expiresAtIso: in310Days,
      updatedAtIso: '2026-11-28T00:00:00.000Z',
    },
    wedding_rahul_priya: {
      id: 'um_wedding_rahul_priya',
      weddingId: 'wedding_rahul_priya',
      ownerUserId: 'user_rahul_priya',
      ownerEmail: 'rahul.priya@shagunshri.in',
      coupleNames: 'Rahul & Priya',
      planId: 'utsav',
      planSlug: 'utsav',
      planName: utsav.name,
      planVersion: 1,
      tierOrder: utsav.tierOrder,
      baseJoiningFeePaise: v1UtsavFeePaise,
      baseGuestLimit: utsav.guestLimit,
      baseEventLimit: v1UtsavCredits,
      baseValidityDays: utsav.validityDays,
      baseAllowedGuests: utsav.guestLimit,
      addOnGuests: 50,
      totalAllowedGuests: utsav.guestLimit + 50,
      baseAllowedEvents: v1UtsavCredits,
      addOnEvents: 0,
      totalAllowedEvents: v1UtsavCredits,
      addOnGuestsAllowance: 50,
      addOnEventsAllowance: 0,
      addOnValidityDays: 0,
      totalGuestAllowance: utsav.guestLimit + 50,
      totalEventAllowance: v1UtsavCredits,
      totalValidityDays: utsav.validityDays,
      guestsUsedCount: 3,
      lifetimeCelebrationsCreatedCount: 2,
      activeCelebrationsCount: 2,
      wishlistItemsLimit: utsav.wishlistItemsLimit,
      wishlistFairUseCap: utsav.wishlistFairUseCap,
      removeBrandingEntitled: false,
      memoriesBookEntitled: false,
      customDomainEntitled: false,
      purchasedAddOns: [
        {
          addOnId: 'addon_guests_50',
          name: '+50 Managed Guests',
          category: 'guest_pack',
          quantity: 1,
          unitFeePaise: 14900,
          totalFeePaise: 14900,
          guestsAdded: 50,
          eventsAdded: 0,
          validityDaysAdded: 0,
          purchasedAtIso: '2026-10-28T10:00:00.000Z',
        },
      ],
      featureEntitlements: utsav.includedFeatureKeys,
      totalPaidPaise: 114800,
      isComplimentary: false,
      isTestMode: true,
      status: 'active',
      purchasedAtIso: '2026-10-28T10:00:00.000Z',
      expiresAtIso: in515Days,
      updatedAtIso: '2026-11-28T00:00:00.000Z',
    },
    wedding_aman_riya: {
      id: 'um_wedding_aman_riya',
      weddingId: 'wedding_aman_riya',
      ownerUserId: 'user_aman_riya',
      ownerEmail: 'aman.riya@shagunshri.in',
      coupleNames: 'Aman & Riya',
      planId: 'shubh',
      planSlug: 'shubh',
      planName: shubh.name,
      planVersion: 1,
      tierOrder: shubh.tierOrder,
      baseJoiningFeePaise: 0,
      baseGuestLimit: shubh.guestLimit,
      baseEventLimit: v1ShubhLegacyShowcaseCredits,
      baseValidityDays: shubh.validityDays,
      baseAllowedGuests: shubh.guestLimit,
      addOnGuests: 0,
      totalAllowedGuests: shubh.guestLimit,
      baseAllowedEvents: v1ShubhLegacyShowcaseCredits,
      addOnEvents: 0,
      totalAllowedEvents: v1ShubhLegacyShowcaseCredits,
      addOnGuestsAllowance: 0,
      addOnEventsAllowance: 0,
      addOnValidityDays: 0,
      totalGuestAllowance: shubh.guestLimit,
      totalEventAllowance: v1ShubhLegacyShowcaseCredits,
      totalValidityDays: shubh.validityDays,
      guestsUsedCount: 2,
      lifetimeCelebrationsCreatedCount: 1,
      activeCelebrationsCount: 1,
      wishlistItemsLimit: shubh.wishlistItemsLimit,
      wishlistFairUseCap: shubh.wishlistFairUseCap,
      removeBrandingEntitled: false,
      memoriesBookEntitled: false,
      customDomainEntitled: false,
      purchasedAddOns: [],
      featureEntitlements: shubh.includedFeatureKeys,
      totalPaidPaise: 0,
      isComplimentary: false,
      isTestMode: true,
      status: 'active',
      purchasedAtIso: '2026-11-27T10:00:00.000Z',
      expiresAtIso: in14Days,
      updatedAtIso: '2026-11-28T00:00:00.000Z',
    },
    wedding_kavya_50th: {
      id: 'um_wedding_kavya_50th',
      weddingId: 'wedding_kavya_50th',
      ownerUserId: 'user_kavya_50th',
      ownerEmail: 'kavya.deshmukh@demo.shagunly.in',
      coupleNames: 'Kavya Deshmukh',
      planId: 'saubhagya',
      planSlug: 'saubhagya',
      planName: saubhagya.name,
      planVersion: 1,
      tierOrder: saubhagya.tierOrder,
      baseJoiningFeePaise: v1SaubhagyaFeePaise,
      baseGuestLimit: saubhagya.guestLimit,
      baseEventLimit: v1SaubhagyaCredits,
      baseValidityDays: saubhagya.validityDays,
      baseAllowedGuests: saubhagya.guestLimit,
      addOnGuests: 0,
      totalAllowedGuests: saubhagya.guestLimit,
      baseAllowedEvents: v1SaubhagyaCredits,
      addOnEvents: 0,
      totalAllowedEvents: v1SaubhagyaCredits,
      addOnGuestsAllowance: 0,
      addOnEventsAllowance: 0,
      addOnValidityDays: 0,
      totalGuestAllowance: saubhagya.guestLimit,
      totalEventAllowance: v1SaubhagyaCredits,
      totalValidityDays: saubhagya.validityDays,
      guestsUsedCount: 2,
      lifetimeCelebrationsCreatedCount: 1,
      activeCelebrationsCount: 1,
      wishlistItemsLimit: saubhagya.wishlistItemsLimit,
      wishlistFairUseCap: saubhagya.wishlistFairUseCap,
      removeBrandingEntitled: false,
      memoriesBookEntitled: false,
      customDomainEntitled: false,
      purchasedAddOns: [],
      featureEntitlements: saubhagya.includedFeatureKeys,
      totalPaidPaise: v1SaubhagyaFeePaise,
      isComplimentary: false,
      isTestMode: true,
      status: 'active',
      purchasedAtIso: '2026-11-24T10:00:00.000Z',
      expiresAtIso: in310Days,
      updatedAtIso: '2026-11-28T00:00:00.000Z',
    },
  };
})();

export const INITIAL_MEMBERSHIP_ORDERS: MembershipOrderRecord[] = [
  {
    id: 'mord_2026_1001',
    orderRef: 'SHG-MEM-2026-1001',
    weddingId: 'wedding_aarav_ananya',
    ownerUserId: 'user_aarav_ananya',
    ownerEmail: 'aarav.ananya@shagunshri.in',
    coupleNames: 'Aarav & Ananya',
    orderType: 'membership_joining',
    planId: 'saubhagya',
    planName: 'Saubhagya',
    planVersion: 1,
    baseMembershipFeePaise: 64900,
    guestAddOnsTotalPaise: 0,
    eventAddOnsTotalPaise: 0,
    validityAddOnsTotalPaise: 0,
    premiumAddOnsTotalPaise: 0,
    subtotalBeforeDiscountsPaise: 64900,
    promoDiscountPaise: 0,
    upgradeCreditPaise: 0,
    applicableTaxesPaise: 0,
    refundAmountPaise: 0,
    totalPayablePaise: 64900,
    addOnItemsSummary: ['Base Membership Activation (Saubhagya · 150 Guests, 3 Events)'],
    isTestMode: true,
    isComplimentary: false,
    status: 'activated_test',
    createdAtIso: '2026-10-03T10:00:00.000Z',
    displayDate: '03 Oct 2026',
  },
  {
    id: 'mord_2026_1002',
    orderRef: 'SHG-MEM-2026-1002',
    weddingId: 'wedding_rahul_priya',
    ownerUserId: 'user_rahul_priya',
    ownerEmail: 'rahul.priya@shagunshri.in',
    coupleNames: 'Rahul & Priya',
    orderType: 'membership_joining',
    planId: 'utsav',
    planName: 'Utsav',
    planVersion: 1,
    baseMembershipFeePaise: 109900,
    guestAddOnsTotalPaise: 14900,
    eventAddOnsTotalPaise: 0,
    validityAddOnsTotalPaise: 0,
    premiumAddOnsTotalPaise: 0,
    subtotalBeforeDiscountsPaise: 124800,
    promoCode: 'UTSAV100',
    promoDiscountPaise: 10000,
    upgradeCreditPaise: 0,
    applicableTaxesPaise: 0,
    refundAmountPaise: 0,
    totalPayablePaise: 114800,
    addOnItemsSummary: ['+50 Managed Guests × 1'],
    isTestMode: true,
    isComplimentary: false,
    status: 'activated_test',
    createdAtIso: '2026-10-28T10:00:00.000Z',
    displayDate: '28 Oct 2026',
  },
];

// ============================================================================
// Phase 4: Central Website Customisation Studio Entitlement & Upgrade Resolver
// ============================================================================

export interface WebsiteStudioEntitlementSnapshot {
  tierOrder: number;
  planId: MembershipPlanId;
  planName: string;
  isReadOnlyExpired: boolean;
  unlockedThemesLimit: number;
  unlockedDesignPresetsLimit: number;
  headerDesignsLimit: number;
  photoFramesLimit: number;
  dividersLimit: number;
  unlockedHeroDesignIds: string[];
  canCustomiseColours: boolean;
  canEditPhotoGallery: boolean;
  canCustomiseFonts: boolean;
  canEditStoryTimeline: boolean;
  canReorderSections: boolean;
  canEditSectionCopy: boolean;
  canUseAdvancedHeroStyling: boolean; // Saubhagya+ (Tier 2)
  canUseAnimatedDividers: boolean;    // Utsav+ (Tier 3)
  canUseLayeredHeroEffects: boolean;  // Maharaja+ (Tier 4)
  canUseAdvancedDecorPositioning: boolean; // Rajsi+ (Tier 5)
  canUseShahiExclusiveHeroDesigns: boolean; // Shahi (Tier 6)
  canUseStandardAnimations: boolean;
  canUsePremiumAnimations: boolean;
  canUseExclusiveAnimations: boolean;
  canUseBackgroundMusic: boolean;
  canUseCustomBackgrounds: boolean;
  canUseCustomBackgroundUpload: boolean;
  canUseCustomLayouts: boolean;
  canUseMemoriesBook: boolean;
  canRemoveBranding: boolean;
  canUseCustomHeaderLogo: boolean;
  canUseCoutureMonogramStyles: boolean;
  canUsePasswordDemo: boolean;
  canUseExclusiveShahiThemes: boolean;
  canPreviewCustomDomainSetup: boolean;
  purchasedAddOnIds: string[];
  grantedFeatures: Set<FeatureEntitlementKey>;
}

const TIER_THEME_ALLOWANCE_MAP: Record<number, number> = {
  0: 6,
  1: 10,
  2: 16,
  3: 24,
  4: 32,
  5: 36,
  6: 40,
};

const TIER_DESIGN_PRESET_ALLOWANCE_MAP: Record<number, number> = {
  0: 6,
  1: 12,
  2: 24,
  3: 36,
  4: 48,
  5: 54,
  6: 60,
};

export function isWebsiteDesignPresetEntitled(
  minTierOrder: number,
  membership: UserMembershipSnapshot,
  plans: MembershipPlanSpec[] = DEFAULT_MEMBERSHIP_PLANS
): boolean {
  const plan = plans.find((p) => p.id === membership.planId);
  const tierOrder = plan?.tierOrder ?? membership.tierOrder ?? 0;
  return tierOrder >= minTierOrder;
}

export function getUnlockedHeroDesignsForWedding(
  membership: UserMembershipSnapshot,
  weddingId?: string
): string[] {
  const fromPurchased = (membership.purchasedAddOns || [])
    .filter(
      (a) =>
        a.addOnId === 'addon_premium_hero_design' &&
        a.targetHeroDesignId &&
        (!weddingId || !a.targetWeddingId || a.targetWeddingId === weddingId)
    )
    .map((a) => a.targetHeroDesignId!);
  const scopedMap =
    weddingId && membership.unlockedHeroDesignsByWedding?.[weddingId]
      ? membership.unlockedHeroDesignsByWedding[weddingId]
      : [];
  const legacyGlobal =
    !weddingId && membership.unlockedHeroDesignIds ? membership.unlockedHeroDesignIds : [];
  return Array.from(new Set([...fromPurchased, ...scopedMap, ...legacyGlobal]));
}

export function isHeroDesignEntitled(
  heroDesignId: HeroDesignId | string | undefined,
  membership: UserMembershipSnapshot,
  weddingId?: string,
  plans: MembershipPlanSpec[] = DEFAULT_MEMBERSHIP_PLANS
): boolean {
  if (!heroDesignId) return true;
  const spec = HERO_DESIGNS_CATALOG.find((d) => d.id === heroDesignId);
  if (!spec) return false;
  const plan = plans.find((p) => p.id === membership.planId);
  const tierOrder = plan?.tierOrder ?? membership.tierOrder ?? 0;
  if (tierOrder >= spec.minTierOrder) return true;
  // Shahi Exclusive designs NEVER unlock via ₹99 add-on
  if (spec.isShahiExclusive || spec.minTierOrder >= 6) return false;
  // ₹99 Premium Hero Design individual celebration unlock (requires paid plan tierOrder >= 1)
  if (tierOrder < 1 && membership.baseJoiningFeePaise <= 0) return false;
  const unlockedIds = getUnlockedHeroDesignsForWedding(membership, weddingId);
  return unlockedIds.includes(spec.id);
}

export function isHeroPhotoFrameEntitled(
  frameId: HeroPhotoFrameId | string | undefined,
  tierOrder: number
): boolean {
  if (!frameId) return true;
  const spec = HERO_PHOTO_FRAMES.find((f) => f.id === frameId);
  if (!spec) return false;
  return tierOrder >= spec.minTierOrder;
}

export function isHeroDividerEntitled(
  dividerId: HeroDividerId | string | undefined,
  tierOrder: number
): boolean {
  if (!dividerId) return true;
  const spec = HERO_DECORATIVE_DIVIDERS.find((d) => d.id === dividerId);
  if (!spec) return false;
  return tierOrder >= spec.minTierOrder;
}

export function canPurchaseHeroDesignAddOn(params: {
  heroDesignId: HeroDesignId | string;
  membership: UserMembershipSnapshot;
  weddingId?: string;
}): { allowed: boolean; reason?: string } {
  const { heroDesignId, membership, weddingId } = params;
  const spec = HERO_DESIGNS_CATALOG.find((d) => d.id === heroDesignId);
  if (!spec) {
    return { allowed: false, reason: 'Selected header design was not found.' };
  }
  if (spec.isShahiExclusive || spec.minTierOrder >= 6) {
    return {
      allowed: false,
      reason:
        'Shahi Exclusive designs (Shahi Darbar, Eternal Royalty, Maharaja Signature) are exclusive to the Shahi membership and cannot be purchased via the ₹99 add-on.',
    };
  }
  const isPaidMember =
    membership.tierOrder >= 1 || membership.baseJoiningFeePaise > 0;
  if (!isPaidMember) {
    return {
      allowed: false,
      reason:
        'The ₹99 Premium Hero Design add-on is available to Samriddhi (₹499) and higher paid memberships.',
    };
  }
  if (isHeroDesignEntitled(spec.id, membership, weddingId)) {
    return {
      allowed: false,
      reason: `"${spec.name}" is already unlocked on this celebration website (duplicate purchase prevented).`,
    };
  }
  return { allowed: true };
}

export function validateHeroCustomisationForPublish(params: {
  heroDesignId?: string;
  heroPhotoFrameId?: string;
  heroDividerId?: string;
  heroAnimatedDivider?: boolean;
  heroPhotoPlacement?: string;
  heroDecorIntensity?: string;
  previousPublishedConfig?: {
    heroDesignId?: string;
    heroPhotoFrameId?: string;
    heroDividerId?: string;
  };
  membership: UserMembershipSnapshot;
  weddingId?: string;
  plans?: MembershipPlanSpec[];
}): { valid: boolean; error?: string } {
  const { membership, weddingId, plans = DEFAULT_MEMBERSHIP_PLANS } = params;
  const plan = plans.find((p) => p.id === membership.planId);
  const tierOrder = plan?.tierOrder ?? membership.tierOrder ?? 0;

  if (
    params.heroDesignId &&
    params.heroDesignId !== params.previousPublishedConfig?.heroDesignId &&
    !isHeroDesignEntitled(params.heroDesignId, membership, weddingId, plans)
  ) {
    const spec = HERO_DESIGNS_CATALOG.find((d) => d.id === params.heroDesignId);
    return {
      valid: false,
      error: spec?.isShahiExclusive
        ? `"${spec.name}" is a Shahi Exclusive design. Upgrade to the Shahi suite to publish with this design.`
        : `"${spec?.name || params.heroDesignId}" requires ${spec?.tierName || 'a higher membership'} or the ₹99 Premium Hero Design add-on before publishing.`,
    };
  }

  if (
    params.heroPhotoFrameId &&
    params.heroPhotoFrameId !== params.previousPublishedConfig?.heroPhotoFrameId &&
    !isHeroPhotoFrameEntitled(params.heroPhotoFrameId, tierOrder)
  ) {
    const fSpec = HERO_PHOTO_FRAMES.find((f) => f.id === params.heroPhotoFrameId);
    return {
      valid: false,
      error: `Photograph frame "${fSpec?.name || params.heroPhotoFrameId}" requires ${fSpec?.tierName || 'a higher membership'} before publishing.`,
    };
  }

  if (
    params.heroDividerId &&
    params.heroDividerId !== params.previousPublishedConfig?.heroDividerId &&
    !isHeroDividerEntitled(params.heroDividerId, tierOrder)
  ) {
    const dSpec = HERO_DECORATIVE_DIVIDERS.find((d) => d.id === params.heroDividerId);
    return {
      valid: false,
      error: `Decorative divider "${dSpec?.name || params.heroDividerId}" requires ${dSpec?.tierName || 'a higher membership'} before publishing.`,
    };
  }

  return { valid: true };
}

export function evaluateWebsiteStudioEntitlements(
  membership: UserMembershipSnapshot,
  plans: MembershipPlanSpec[] = DEFAULT_MEMBERSHIP_PLANS,
  weddingId?: string
): WebsiteStudioEntitlementSnapshot {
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
  if (membership.memoriesBookEntitled) {
    granted.add('celebration_memories_book');
  }
  if (membership.customDomainEntitled) {
    granted.add('custom_domain_support');
    granted.add('custom_domain_integration');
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
  if (purchasedAddOnIds.includes('addon_memories_book')) {
    granted.add('celebration_memories_book');
  }
  if (purchasedAddOnIds.includes('addon_custom_domain')) {
    granted.add('custom_domain_support');
    granted.add('custom_domain_integration');
  }

  const baseLimit = TIER_THEME_ALLOWANCE_MAP[tierOrder] ?? plan?.themesAllowance ?? 6;
  const hasExclusiveUnlock =
    tierOrder >= 6 || granted.has('exclusive_luxury_website_themes');
  const unlockedHeroDesignIds = getUnlockedHeroDesignsForWedding(
    membership,
    weddingId || membership.weddingId
  );

  return {
    tierOrder,
    planId: membership.planId,
    planName: plan?.name || membership.planName || 'Shubh',
    isReadOnlyExpired: expiry.isExpired,
    unlockedThemesLimit: hasExclusiveUnlock ? 40 : baseLimit,
    unlockedDesignPresetsLimit: TIER_DESIGN_PRESET_ALLOWANCE_MAP[tierOrder] ?? 6,
    headerDesignsLimit: TIER_HEADER_ALLOWANCE[tierOrder] ?? plan?.headerDesignsAllowance ?? 3,
    photoFramesLimit: TIER_FRAME_ALLOWANCE[tierOrder] ?? plan?.photoFramesAllowance ?? 2,
    dividersLimit: TIER_DIVIDER_ALLOWANCE[tierOrder] ?? plan?.dividersAllowance ?? 3,
    unlockedHeroDesignIds,
    canCustomiseColours: tierOrder >= 1 || granted.has('custom_website_colours'),
    canEditPhotoGallery: tierOrder >= 1 || granted.has('photo_gallery'),
    canCustomiseFonts: tierOrder >= 2 || granted.has('custom_fonts'),
    canEditStoryTimeline: tierOrder >= 2 || granted.has('story_timeline'),
    canReorderSections: tierOrder >= 3 || granted.has('custom_section_arrangements'),
    canEditSectionCopy: tierOrder >= 2,
    canUseAdvancedHeroStyling: tierOrder >= 2 || granted.has('custom_fonts'),
    canUseAnimatedDividers: tierOrder >= 3 || granted.has('animated_website_entrance'),
    canUseLayeredHeroEffects: tierOrder >= 4 || granted.has('premium_animations'),
    canUseAdvancedDecorPositioning: tierOrder >= 5 || granted.has('custom_website_layouts'),
    canUseShahiExclusiveHeroDesigns: tierOrder >= 6,
    canUseStandardAnimations:
      tierOrder >= 3 || granted.has('animated_website_entrance'),
    canUsePremiumAnimations:
      tierOrder >= 4 || granted.has('premium_animations'),
    canUseExclusiveAnimations:
      tierOrder >= 6 || granted.has('exclusive_luxury_website_themes'),
    canUseBackgroundMusic: tierOrder >= 3 || granted.has('optional_background_music'),
    canUseCustomBackgrounds: tierOrder >= 4 || granted.has('custom_website_backgrounds'),
    canUseCustomBackgroundUpload: tierOrder >= 4 || granted.has('custom_website_backgrounds'),
    canUseCustomLayouts: tierOrder >= 5 || granted.has('custom_website_layouts'),
    canUseMemoriesBook: tierOrder >= 4 || granted.has('celebration_memories_book'),
    canRemoveBranding: tierOrder >= 5 || granted.has('remove_shagunshri_branding'),
    canUseCustomHeaderLogo:
      tierOrder >= 4 ||
      tierOrder >= 5 ||
      granted.has('custom_website_backgrounds') ||
      granted.has('remove_shagunshri_branding'),
    canUseCoutureMonogramStyles: tierOrder >= 2 || granted.has('custom_fonts'),
    canUsePasswordDemo:
      tierOrder >= 5 || granted.has('password_protected_celebration_websites'),
    canUseExclusiveShahiThemes: hasExclusiveUnlock,
    canPreviewCustomDomainSetup:
      tierOrder >= 5 ||
      granted.has('custom_domain_support') ||
      granted.has('custom_domain_integration'),
    purchasedAddOnIds,
    grantedFeatures: granted,
  };
}

export interface WebsiteUpgradeRecommendation {
  featureLabel: string;
  requiredTierName: string;
  requiredTierOrder: number;
  upgradePlan: MembershipPlanSpec;
  upgradeNetCostPaise: number;
  linkedAddOn?: AddOnPackageSpec;
  addOnCostPaise?: number;
  recommendedAction: 'buy_addon' | 'upgrade_plan';
  savingsWithUpgradePaise: number;
  explanation: string;
}

export function evaluateWebsiteFeatureUpgradeRecommendation(params: {
  featureLabel: string;
  requiredTierOrder: number;
  linkedAddOnId?: string;
  currentMembership: UserMembershipSnapshot;
  plans?: MembershipPlanSpec[];
  addOns?: AddOnPackageSpec[];
  upgradePolicy?: MembershipUpgradePolicyConfig;
}): WebsiteUpgradeRecommendation | null {
  const plans = (params.plans || DEFAULT_MEMBERSHIP_PLANS)
    .filter((p) => p.isEnabled)
    .sort((a, b) => a.tierOrder - b.tierOrder);
  const addOns = params.addOns || DEFAULT_ADDON_PACKAGES;
  const policy = params.upgradePolicy || DEFAULT_UPGRADE_POLICY;

  const targetPlan =
    plans.find((p) => p.tierOrder >= params.requiredTierOrder) || plans[plans.length - 1];
  if (!targetPlan) return null;

  const creditPaise =
    !params.currentMembership.isComplimentary &&
    params.currentMembership.baseJoiningFeePaise > 0 &&
    targetPlan.tierOrder > params.currentMembership.tierOrder &&
    (policy.creditExistingBaseFeeOnUpgrade || policy.allowPayPriceDifference)
      ? Math.min(targetPlan.joiningFeePaise, params.currentMembership.baseJoiningFeePaise)
      : 0;

  const upgradeNetCostPaise = Math.max(0, targetPlan.joiningFeePaise - creditPaise);
  const linkedAddOn = params.linkedAddOnId
    ? addOns.find((a) => a.id === params.linkedAddOnId && a.isEnabled)
    : undefined;
  const addOnCostPaise = linkedAddOn ? linkedAddOn.feePaise : undefined;

  const canBuyStandaloneAddOn =
    Boolean(linkedAddOn) && params.currentMembership.baseJoiningFeePaise > 0;

  if (
    canBuyStandaloneAddOn &&
    linkedAddOn &&
    addOnCostPaise !== undefined &&
    addOnCostPaise < upgradeNetCostPaise
  ) {
    return {
      featureLabel: params.featureLabel,
      requiredTierName: targetPlan.name,
      requiredTierOrder: targetPlan.tierOrder,
      upgradePlan: targetPlan,
      upgradeNetCostPaise,
      linkedAddOn,
      addOnCostPaise,
      recommendedAction: 'buy_addon',
      savingsWithUpgradePaise: 0,
      explanation: `Unlock ${params.featureLabel} directly for ${formatPaiseToInrDisplay(
        addOnCostPaise
      )} with the "${linkedAddOn.name}" add-on, or upgrade to ${
        targetPlan.name
      } (${formatPaiseToInrDisplay(upgradeNetCostPaise)} net difference) to unlock all ${
        targetPlan.name
      } features, themes, and higher guest allowance.`,
    };
  }

  const savingsWithUpgradePaise =
    addOnCostPaise !== undefined && addOnCostPaise >= upgradeNetCostPaise
      ? addOnCostPaise - upgradeNetCostPaise
      : 0;

  return {
    featureLabel: params.featureLabel,
    requiredTierName: targetPlan.name,
    requiredTierOrder: targetPlan.tierOrder,
    upgradePlan: targetPlan,
    upgradeNetCostPaise,
    linkedAddOn,
    addOnCostPaise,
    recommendedAction: 'upgrade_plan',
    savingsWithUpgradePaise,
    explanation:
      params.currentMembership.baseJoiningFeePaise === 0
        ? `${params.featureLabel} is included in the ${
            targetPlan.name
          } membership (${formatPaiseToInrDisplay(
            upgradeNetCostPaise
          )} one-time), which also expands your guest limit to ${targetPlan.guestLimit.toLocaleString(
            'en-IN'
          )} and theme library.`
        : `Upgrading directly to ${targetPlan.name} costs only ${formatPaiseToInrDisplay(
            upgradeNetCostPaise
          )} after crediting your current plan fee, unlocking ${
            params.featureLabel
          } along with ${targetPlan.guestLimit.toLocaleString(
            'en-IN'
          )} guests and ${targetPlan.validityDays} days validity.`,
  };
}

// ============================================================================
// Phase 8.5+: Separated Self-Service Platform Revenue Reporting
// ============================================================================

export interface SeparatedPlatformRevenueReport {
  /** 1–6: ShagunShri Revenue Categories (Strictly Separated from Recipient Gifts) */
  membershipPackageSalesPaise: number;
  additionalWebsiteCreditSalesPaise: number;
  additionalGuestPackageSalesPaise: number;
  validityExtensionSalesPaise: number;
  premiumFeatureAddOnSalesPaise: number;
  designAssistanceServiceSalesPaise: number;
  /** Net deductions (discounts, upgrade credits, test refunds) & configured taxes */
  discountsAndUpgradeCreditsPaise: number;
  refundsPaise: number;
  applicableTaxesPaise: number;
  totalShagunShriPlatformRevenuePaise: number;
  /** Non-revenue separated recipient & external gateway values */
  recipientGiftAmountsPaise: number;
  futureThirdPartyPaymentProviderChargesPaise: number;
  shagunShriGiftCommissionRatePercent: 0;
  shagunShriGiftCommissionPaise: 0;
  ordersCount: number;
}

export function calculateSeparatedRevenueReport(params: {
  orders: MembershipOrderRecord[];
  contributions?: Array<{
    giftAmountPaise?: number;
    giftAmountInr?: number;
    paymentStatus?: string;
    bahiKhataStatus?: string;
    paymentProcessingChargePaise?: number;
  }>;
}): SeparatedPlatformRevenueReport {
  let membershipPackageSalesPaise = 0;
  let additionalWebsiteCreditSalesPaise = 0;
  let additionalGuestPackageSalesPaise = 0;
  let validityExtensionSalesPaise = 0;
  let premiumFeatureAddOnSalesPaise = 0;
  let designAssistanceServiceSalesPaise = 0;
  let discountsAndUpgradeCreditsPaise = 0;
  let refundsPaise = 0;
  let applicableTaxesPaise = 0;

  for (const ord of params.orders) {
    if (ord.isComplimentary) continue;
    const netFactor = ord.status === 'refunded_test' ? 0 : 1;
    membershipPackageSalesPaise += Math.max(0, ord.baseMembershipFeePaise || 0) * netFactor;
    additionalWebsiteCreditSalesPaise += Math.max(0, ord.eventAddOnsTotalPaise || 0) * netFactor;
    additionalGuestPackageSalesPaise += Math.max(0, ord.guestAddOnsTotalPaise || 0) * netFactor;
    validityExtensionSalesPaise += Math.max(0, ord.validityAddOnsTotalPaise || 0) * netFactor;
    premiumFeatureAddOnSalesPaise += Math.max(0, ord.premiumAddOnsTotalPaise || 0) * netFactor;
    designAssistanceServiceSalesPaise +=
      Math.max(0, ord.designAssistanceTotalPaise || 0) * netFactor;
    discountsAndUpgradeCreditsPaise +=
      (Math.max(0, ord.promoDiscountPaise || 0) + Math.max(0, ord.upgradeCreditPaise || 0)) *
      netFactor;
    applicableTaxesPaise += Math.max(0, ord.applicableTaxesPaise || 0) * netFactor;
    if (ord.status === 'refunded_test') {
      refundsPaise += Math.max(0, ord.refundAmountPaise || ord.totalPayablePaise || 0);
    }
  }

  const grossShagunShriRevenuePaise =
    membershipPackageSalesPaise +
    additionalWebsiteCreditSalesPaise +
    additionalGuestPackageSalesPaise +
    validityExtensionSalesPaise +
    premiumFeatureAddOnSalesPaise +
    designAssistanceServiceSalesPaise;

  const totalShagunShriPlatformRevenuePaise = Math.max(
    0,
    grossShagunShriRevenuePaise - discountsAndUpgradeCreditsPaise + applicableTaxesPaise
  );

  let recipientGiftAmountsPaise = 0;
  let futureThirdPartyPaymentProviderChargesPaise = 0;
  for (const c of params.contributions || []) {
    if (c.bahiKhataStatus === 'rejected' || c.paymentStatus === 'failed') continue;
    const giftPaise =
      c.giftAmountPaise !== undefined
        ? c.giftAmountPaise
        : Math.round(Number(c.giftAmountInr || 0) * 100);
    recipientGiftAmountsPaise += Math.max(0, giftPaise);
    futureThirdPartyPaymentProviderChargesPaise += Math.max(
      0,
      c.paymentProcessingChargePaise || 0
    );
  }

  return {
    membershipPackageSalesPaise,
    additionalWebsiteCreditSalesPaise,
    additionalGuestPackageSalesPaise,
    validityExtensionSalesPaise,
    premiumFeatureAddOnSalesPaise,
    designAssistanceServiceSalesPaise,
    discountsAndUpgradeCreditsPaise,
    refundsPaise,
    applicableTaxesPaise,
    totalShagunShriPlatformRevenuePaise,
    recipientGiftAmountsPaise,
    futureThirdPartyPaymentProviderChargesPaise,
    shagunShriGiftCommissionRatePercent: 0,
    shagunShriGiftCommissionPaise: 0,
    ordersCount: params.orders.length,
  };
}


