/**
 * ShagunShri — Centralised Header & Hero Design, Photograph Frame & Decorative Divider Registry
 *
 * Architecture:
 * - Independent from the 23 complete website themes (`src/data/websiteThemes.ts`).
 * - Hosts can combine Website Theme + Header & Hero Design + Website Layout +
 *   Photograph Frame + Decorative Divider + Palette + Typography + Eligible Animations.
 * - Membership allowances (cumulative inheritance):
 *   Tier 0 Shubh (Free Preview): 3 Header Designs · 2 Photo Frames · 3 Dividers
 *   Tier 1 Samriddhi (₹499):     6 Header Designs · 4 Photo Frames · 5 Dividers
 *   Tier 2 Saubhagya (₹899):    12 Header Designs · 6 Photo Frames · 8 Dividers
 *   Tier 3 Utsav (₹1,499):      18 Header Designs · 8 Photo Frames · 12 Dividers
 *   Tier 4 Maharaja (₹2,499):   24 Header Designs · 10 Photo Frames · 15 Dividers
 *   Tier 5 Rajsi (₹3,499):      27 Header Designs · 12 Photo Frames · 20 Dividers
 *   Tier 6 Shahi (₹5,999):      30 Header Designs · 15 Photo Frames · 25 Dividers
 * - Note: The 3 Shahi designs (`shahi-darbar`, `eternal-royalty`, `maharaja-signature`)
 *   remain strictly exclusive to Shahi members and cannot be unlocked individually via ₹99 add-on.
 */

import {
  normalizeCelebrationCategorySlug,
  type CanonicalCelebrationSlug,
} from './celebrationProfiles';

export type HeroCollectionTag =
  | 'Classic'
  | 'Royal'
  | 'Botanical'
  | 'Floral'
  | 'Traditional'
  | 'Modern'
  | 'Cinematic'
  | 'Exclusive';

export type HeroDesignId =
  // Shubh (3)
  | 'classic-elegance'
  | 'modern-minimal'
  | 'botanical-grace'
  // Samriddhi (+3 = 6)
  | 'traditional-festive'
  | 'pastel-bloom'
  | 'golden-arch'
  // Saubhagya (+6 = 12)
  | 'royal-heritage'
  | 'floral-romance'
  | 'cinematic-cover'
  | 'lotus-blessings'
  | 'ivory-luxury'
  | 'rustic-garden'
  // Utsav (+6 = 18)
  | 'palace-courtyard'
  | 'marigold-celebration'
  | 'vintage-romance'
  | 'emerald-elegance'
  | 'moonlight-celebration'
  | 'modern-editorial'
  // Maharaja (+6 = 24)
  | 'mughal-majesty'
  | 'champagne-luxury'
  | 'peacock-grandeur'
  | 'celestial-night'
  | 'regal-burgundy'
  | 'silk-and-gold'
  // Rajsi (+3 = 27)
  | 'imperial-architecture'
  | 'art-deco-signature'
  | 'royal-watercolour'
  // Shahi (+3 = 30, Exclusive)
  | 'shahi-darbar'
  | 'eternal-royalty'
  | 'maharaja-signature';

export type HeroPhotoFrameId =
  | 'minimal-borderless'
  | 'soft-rounded'
  | 'classic-thin'
  | 'elegant-double'
  | 'oval-portrait'
  | 'royal-arch'
  | 'lotus-arch'
  | 'floral-corner'
  | 'botanical-frame'
  | 'full-width-cinematic'
  | 'layered-editorial'
  | 'art-deco-frame'
  | 'palace-jharokha'
  | 'imperial-ornament'
  | 'shahi-signature-frame';

export type HeroDividerId =
  | 'hairline-gold'
  | 'diamond-dot'
  | 'floral-sprig'
  | 'diya-flame'
  | 'marigold-garland'
  | 'lotus-crest'
  | 'double-filigree'
  | 'botanical-vine'
  | 'arch-kalash'
  | 'starlight-constellation'
  | 'vintage-scrollwork'
  | 'ribbon-seal'
  | 'mughal-arabesque'
  | 'peacock-feather'
  | 'imperial-paisley'
  | 'art-deco-chevron'
  | 'palace-dome'
  | 'jade-trellis'
  | 'sunburst-crest'
  | 'watercolour-stroke'
  | 'shahi-kundan'
  | 'sovereign-crown'
  | 'heritage-mandala'
  | 'zari-scallop'
  | 'royal-sash';

export type HeroLayoutArchitecture =
  | 'centered-classic'
  | 'minimal-asymmetric'
  | 'botanical-split-right'
  | 'festive-toran-card'
  | 'pastel-split-left'
  | 'golden-arch-center'
  | 'heritage-palace-banner'
  | 'floral-veil-editorial'
  | 'cinematic-full-bleed'
  | 'lotus-sanctum-scroll'
  | 'ivory-monolith-card'
  | 'rustic-botanical-folio'
  | 'palace-courtyard-twin'
  | 'marigold-archway-frame'
  | 'vintage-keepsake-locket'
  | 'emerald-gallery-grid'
  | 'moonlight-night-crest'
  | 'modern-broadsheet'
  | 'mughal-jharokha-dome'
  | 'champagne-ribbon-editorial'
  | 'peacock-coronet-stage'
  | 'celestial-constellation'
  | 'burgundy-royal-plinth'
  | 'silk-zari-tapestry'
  | 'imperial-colonnade'
  | 'art-deco-marquee'
  | 'watercolour-atelier'
  | 'shahi-darbar-throne'
  | 'eternal-royalty-folio'
  | 'maharaja-signature-seal';

export type HeroBackgroundPatternId =
  | 'none'
  | 'hairline-grid'
  | 'botanical-sprigs'
  | 'toran-scallop'
  | 'petal-wash'
  | 'golden-lattice'
  | 'mandala-halo'
  | 'floral-trail'
  | 'cinematic-vignette'
  | 'lotus-petals'
  | 'linen-weave'
  | 'meadow-grain'
  | 'courtyard-arches'
  | 'marigold-confet'
  | 'vintage-filigree'
  | 'emerald-trellis'
  | 'starlight-speckle'
  | 'editorial-rules'
  | 'mughal-jali'
  | 'champagne-sheen'
  | 'peacock-plumes'
  | 'celestial-orbits'
  | 'velvet-brocade'
  | 'banarasi-zari'
  | 'imperial-columns'
  | 'art-deco-fans'
  | 'watercolour-bloom'
  | 'darbar-crest-mosaic'
  | 'royal-sunburst'
  | 'sovereign-guilloche';

export type HeroCountdownVariant =
  | 'cards'
  | 'inline-ribbon'
  | 'editorial-strip'
  | 'arch-medals'
  | 'dark-luxe';

export interface HeroDesignSpec {
  id: HeroDesignId;
  name: string;
  version: number;
  minTierOrder: number; // 0..6
  tierName: string;
  isShahiExclusive?: boolean;
  collectionTags: HeroCollectionTag[];
  summary: string;
  architecture: HeroLayoutArchitecture;
  textAlignment: 'center' | 'left' | 'right';
  photoPlacement: 'below' | 'above' | 'left' | 'right' | 'full-bleed' | 'inset';
  occasionTreatment: 'tracked-kicker' | 'crest-pill' | 'italic-serif' | 'banner-ribbon' | 'folio-rule';
  monogramPlacement: 'top-center' | 'top-left' | 'bridge-divider' | 'corner-seal' | 'subtle-inline';
  countdownVariant: HeroCountdownVariant;
  backgroundPattern: HeroBackgroundPatternId;
  defaultFrameId: HeroPhotoFrameId;
  defaultDividerId: HeroDividerId;
  preferDarkContrastBackdrop?: boolean;
  recommendedCategories: CanonicalCelebrationSlug[];
}

export interface HeroPhotoFrameSpec {
  id: HeroPhotoFrameId;
  name: string;
  version: number;
  minTierOrder: number;
  tierName: string;
  description: string;
  aspectHint: '16:9' | '4:3' | '3:4' | '1:1' | 'arch';
}

export interface HeroDividerSpec {
  id: HeroDividerId;
  name: string;
  version: number;
  minTierOrder: number;
  tierName: string;
  category: 'Classic' | 'Traditional' | 'Botanical' | 'Royal' | 'Modern';
}

export const TIER_HEADER_ALLOWANCE: Record<number, number> = {
  0: 3,
  1: 6,
  2: 12,
  3: 18,
  4: 24,
  5: 27,
  6: 30,
};

export const TIER_FRAME_ALLOWANCE: Record<number, number> = {
  0: 2,
  1: 4,
  2: 6,
  3: 8,
  4: 10,
  5: 12,
  6: 15,
};

export const TIER_DIVIDER_ALLOWANCE: Record<number, number> = {
  0: 3,
  1: 5,
  2: 8,
  3: 12,
  4: 15,
  5: 20,
  6: 25,
};

export const HERO_COLLECTION_FILTERS: ReadonlyArray<{
  id: 'All Designs' | HeroCollectionTag;
  label: string;
}> = [
  { id: 'All Designs', label: 'All Designs' },
  { id: 'Classic', label: 'Classic' },
  { id: 'Royal', label: 'Royal' },
  { id: 'Botanical', label: 'Botanical' },
  { id: 'Floral', label: 'Floral' },
  { id: 'Traditional', label: 'Traditional' },
  { id: 'Modern', label: 'Modern' },
  { id: 'Cinematic', label: 'Cinematic' },
  { id: 'Exclusive', label: 'Exclusive' },
];

export const HERO_DESIGNS_CATALOG: ReadonlyArray<HeroDesignSpec> = [
  // =========================================================================
  // SHUBH (Tier 0 — 3 Designs)
  // =========================================================================
  {
    id: 'classic-elegance',
    name: 'Classic Elegance',
    version: 1,
    minTierOrder: 0,
    tierName: 'Shubh',
    collectionTags: ['Classic'],
    summary: 'Centered formal typography, balanced gold hairline rules, and framed hero portrait.',
    architecture: 'centered-classic',
    textAlignment: 'center',
    photoPlacement: 'below',
    occasionTreatment: 'tracked-kicker',
    monogramPlacement: 'top-center',
    countdownVariant: 'cards',
    backgroundPattern: 'none',
    defaultFrameId: 'soft-rounded',
    defaultDividerId: 'hairline-gold',
    recommendedCategories: ['farewell', 'wedding', 'anniversary', 'custom_celebration'],
  },
  {
    id: 'modern-minimal',
    name: 'Modern Minimal',
    version: 1,
    minTierOrder: 0,
    tierName: 'Shubh',
    collectionTags: ['Modern'],
    summary: 'Clean left-aligned editorial header on whisper-quiet architectural grid.',
    architecture: 'minimal-asymmetric',
    textAlignment: 'left',
    photoPlacement: 'right',
    occasionTreatment: 'folio-rule',
    monogramPlacement: 'top-left',
    countdownVariant: 'inline-ribbon',
    backgroundPattern: 'hairline-grid',
    defaultFrameId: 'minimal-borderless',
    defaultDividerId: 'diamond-dot',
    recommendedCategories: ['farewell', 'graduation', 'business_inauguration', 'retirement'],
  },
  {
    id: 'botanical-grace',
    name: 'Botanical Grace',
    version: 1,
    minTierOrder: 0,
    tierName: 'Shubh',
    collectionTags: ['Botanical'],
    summary: 'Delicate hand-drawn foliage sprigs framing warm celebration names beside portrait.',
    architecture: 'botanical-split-right',
    textAlignment: 'left',
    photoPlacement: 'right',
    occasionTreatment: 'italic-serif',
    monogramPlacement: 'corner-seal',
    countdownVariant: 'cards',
    backgroundPattern: 'botanical-sprigs',
    defaultFrameId: 'soft-rounded',
    defaultDividerId: 'floral-sprig',
    recommendedCategories: ['housewarming', 'naming_ceremony', 'baby_shower'],
  },

  // =========================================================================
  // SAMRIDDHI (Tier 1 — +3 = 6 Designs)
  // =========================================================================
  {
    id: 'traditional-festive',
    name: 'Traditional Festive',
    version: 1,
    minTierOrder: 1,
    tierName: 'Samriddhi',
    collectionTags: ['Traditional'],
    summary: 'Auspicious top toran scallop border with warm ceremonial greeting & diya divider.',
    architecture: 'festive-toran-card',
    textAlignment: 'center',
    photoPlacement: 'below',
    occasionTreatment: 'banner-ribbon',
    monogramPlacement: 'top-center',
    countdownVariant: 'arch-medals',
    backgroundPattern: 'toran-scallop',
    defaultFrameId: 'classic-thin',
    defaultDividerId: 'diya-flame',
    recommendedCategories: ['housewarming', 'religious_celebration', 'naming_ceremony'],
  },
  {
    id: 'pastel-bloom',
    name: 'Pastel Bloom',
    version: 1,
    minTierOrder: 1,
    tierName: 'Samriddhi',
    collectionTags: ['Floral'],
    summary: 'Left-placed airy portrait paired with soft watercolour petal aura and joyful headline.',
    architecture: 'pastel-split-left',
    textAlignment: 'left',
    photoPlacement: 'left',
    occasionTreatment: 'italic-serif',
    monogramPlacement: 'subtle-inline',
    countdownVariant: 'inline-ribbon',
    backgroundPattern: 'petal-wash',
    defaultFrameId: 'soft-rounded',
    defaultDividerId: 'marigold-garland',
    recommendedCategories: ['birthday', 'baby_shower', 'naming_ceremony'],
  },
  {
    id: 'golden-arch',
    name: 'Golden Arch',
    version: 1,
    minTierOrder: 1,
    tierName: 'Samriddhi',
    collectionTags: ['Royal', 'Traditional'],
    summary: 'Symmetrical golden arch showcase placing the honoree names above a classic bordered frame.',
    architecture: 'golden-arch-center',
    textAlignment: 'center',
    photoPlacement: 'below',
    occasionTreatment: 'crest-pill',
    monogramPlacement: 'bridge-divider',
    countdownVariant: 'cards',
    backgroundPattern: 'golden-lattice',
    defaultFrameId: 'elegant-double',
    defaultDividerId: 'hairline-gold',
    recommendedCategories: ['engagement', 'wedding', 'anniversary'],
  },

  // =========================================================================
  // SAUBHAGYA (Tier 2 — +6 = 12 Designs)
  // =========================================================================
  {
    id: 'royal-heritage',
    name: 'Royal Heritage',
    version: 1,
    minTierOrder: 2,
    tierName: 'Saubhagya',
    collectionTags: ['Royal', 'Traditional'],
    summary: 'Heritage palace crest, mandala halo backdrop, and regal arch portrait framing.',
    architecture: 'heritage-palace-banner',
    textAlignment: 'center',
    photoPlacement: 'below',
    occasionTreatment: 'crest-pill',
    monogramPlacement: 'top-center',
    countdownVariant: 'arch-medals',
    backgroundPattern: 'mandala-halo',
    defaultFrameId: 'royal-arch',
    defaultDividerId: 'double-filigree',
    recommendedCategories: ['wedding', 'engagement', 'religious_celebration'],
  },
  {
    id: 'floral-romance',
    name: 'Floral Romance',
    version: 1,
    minTierOrder: 2,
    tierName: 'Saubhagya',
    collectionTags: ['Floral'],
    summary: 'Sweeping botanical floral trail framing an oval cameo portrait and poetic typography.',
    architecture: 'floral-veil-editorial',
    textAlignment: 'center',
    photoPlacement: 'inset',
    occasionTreatment: 'italic-serif',
    monogramPlacement: 'bridge-divider',
    countdownVariant: 'inline-ribbon',
    backgroundPattern: 'floral-trail',
    defaultFrameId: 'oval-portrait',
    defaultDividerId: 'botanical-vine',
    recommendedCategories: ['wedding', 'engagement', 'anniversary'],
  },
  {
    id: 'cinematic-cover',
    name: 'Cinematic Cover',
    version: 1,
    minTierOrder: 2,
    tierName: 'Saubhagya',
    collectionTags: ['Cinematic'],
    summary: 'Widescreen full-bleed hero photograph with calibrated twilight gradient & editorial title.',
    architecture: 'cinematic-full-bleed',
    textAlignment: 'left',
    photoPlacement: 'full-bleed',
    occasionTreatment: 'tracked-kicker',
    monogramPlacement: 'corner-seal',
    countdownVariant: 'dark-luxe',
    backgroundPattern: 'cinematic-vignette',
    defaultFrameId: 'minimal-borderless',
    defaultDividerId: 'hairline-gold',
    preferDarkContrastBackdrop: true,
    recommendedCategories: ['wedding', 'graduation', 'business_inauguration'],
  },
  {
    id: 'lotus-blessings',
    name: 'Lotus Blessings',
    version: 1,
    minTierOrder: 2,
    tierName: 'Saubhagya',
    collectionTags: ['Traditional', 'Floral'],
    summary: 'Sacred lotus sanctum motif with serene parchment framing for spiritual & home milestones.',
    architecture: 'lotus-sanctum-scroll',
    textAlignment: 'center',
    photoPlacement: 'below',
    occasionTreatment: 'banner-ribbon',
    monogramPlacement: 'top-center',
    countdownVariant: 'cards',
    backgroundPattern: 'lotus-petals',
    defaultFrameId: 'royal-arch',
    defaultDividerId: 'lotus-crest',
    recommendedCategories: ['housewarming', 'religious_celebration', 'naming_ceremony'],
  },
  {
    id: 'ivory-luxury',
    name: 'Ivory Luxury',
    version: 1,
    minTierOrder: 2,
    tierName: 'Saubhagya',
    collectionTags: ['Classic'],
    summary: 'Museum-grade archival monolith with crisp hairline framing and refined serif proportions.',
    architecture: 'ivory-monolith-card',
    textAlignment: 'center',
    photoPlacement: 'above',
    occasionTreatment: 'folio-rule',
    monogramPlacement: 'bridge-divider',
    countdownVariant: 'editorial-strip',
    backgroundPattern: 'linen-weave',
    defaultFrameId: 'elegant-double',
    defaultDividerId: 'double-filigree',
    recommendedCategories: ['retirement', 'anniversary', 'farewell'],
  },
  {
    id: 'rustic-garden',
    name: 'Rustic Garden',
    version: 1,
    minTierOrder: 2,
    tierName: 'Saubhagya',
    collectionTags: ['Botanical'],
    summary: 'Sun-warmed garden folio with organic meadow texture and twin-balanced editorial columns.',
    architecture: 'rustic-botanical-folio',
    textAlignment: 'left',
    photoPlacement: 'left',
    occasionTreatment: 'italic-serif',
    monogramPlacement: 'top-left',
    countdownVariant: 'inline-ribbon',
    backgroundPattern: 'meadow-grain',
    defaultFrameId: 'classic-thin',
    defaultDividerId: 'botanical-vine',
    recommendedCategories: ['baby_shower', 'birthday', 'housewarming'],
  },

  // =========================================================================
  // UTSAV (Tier 3 — +6 = 18 Designs)
  // =========================================================================
  {
    id: 'palace-courtyard',
    name: 'Palace Courtyard',
    version: 1,
    minTierOrder: 3,
    tierName: 'Utsav',
    collectionTags: ['Royal', 'Cinematic'],
    summary: 'Twin stone-arch courtyard columns with sweeping panoramic photograph and palace seal.',
    architecture: 'palace-courtyard-twin',
    textAlignment: 'center',
    photoPlacement: 'below',
    occasionTreatment: 'crest-pill',
    monogramPlacement: 'top-center',
    countdownVariant: 'arch-medals',
    backgroundPattern: 'courtyard-arches',
    defaultFrameId: 'lotus-arch',
    defaultDividerId: 'arch-kalash',
    recommendedCategories: ['wedding', 'engagement', 'anniversary'],
  },
  {
    id: 'marigold-celebration',
    name: 'Marigold Celebration',
    version: 1,
    minTierOrder: 3,
    tierName: 'Utsav',
    collectionTags: ['Traditional', 'Floral'],
    summary: 'Joyous genda phool archway framing celebratory headlines with warm festive countdown.',
    architecture: 'marigold-archway-frame',
    textAlignment: 'center',
    photoPlacement: 'inset',
    occasionTreatment: 'banner-ribbon',
    monogramPlacement: 'top-center',
    countdownVariant: 'cards',
    backgroundPattern: 'marigold-confet',
    defaultFrameId: 'floral-corner',
    defaultDividerId: 'marigold-garland',
    recommendedCategories: ['wedding', 'religious_celebration', 'business_inauguration'],
  },
  {
    id: 'vintage-romance',
    name: 'Vintage Romance',
    version: 1,
    minTierOrder: 3,
    tierName: 'Utsav',
    collectionTags: ['Classic', 'Floral'],
    summary: 'Heirloom cameo locket framing, calligraphic italic flourishes, and archival scrollwork.',
    architecture: 'vintage-keepsake-locket',
    textAlignment: 'center',
    photoPlacement: 'above',
    occasionTreatment: 'italic-serif',
    monogramPlacement: 'bridge-divider',
    countdownVariant: 'editorial-strip',
    backgroundPattern: 'vintage-filigree',
    defaultFrameId: 'oval-portrait',
    defaultDividerId: 'vintage-scrollwork',
    recommendedCategories: ['anniversary', 'engagement', 'retirement'],
  },
  {
    id: 'emerald-elegance',
    name: 'Emerald Elegance',
    version: 1,
    minTierOrder: 3,
    tierName: 'Utsav',
    collectionTags: ['Botanical', 'Modern'],
    summary: 'Structured jewel-toned trellis grid contrasting bold display names against portrait card.',
    architecture: 'emerald-gallery-grid',
    textAlignment: 'left',
    photoPlacement: 'right',
    occasionTreatment: 'folio-rule',
    monogramPlacement: 'corner-seal',
    countdownVariant: 'inline-ribbon',
    backgroundPattern: 'emerald-trellis',
    defaultFrameId: 'floral-corner',
    defaultDividerId: 'ribbon-seal',
    recommendedCategories: ['engagement', 'graduation', 'business_inauguration'],
  },
  {
    id: 'moonlight-celebration',
    name: 'Moonlight Celebration',
    version: 1,
    minTierOrder: 3,
    tierName: 'Utsav',
    collectionTags: ['Cinematic'],
    summary: 'Nocturnal sangeet shimmer with starry constellation canopy and luminous contrast scrim.',
    architecture: 'moonlight-night-crest',
    textAlignment: 'center',
    photoPlacement: 'below',
    occasionTreatment: 'tracked-kicker',
    monogramPlacement: 'top-center',
    countdownVariant: 'dark-luxe',
    backgroundPattern: 'starlight-speckle',
    defaultFrameId: 'lotus-arch',
    defaultDividerId: 'starlight-constellation',
    preferDarkContrastBackdrop: true,
    recommendedCategories: ['wedding', 'birthday', 'farewell'],
  },
  {
    id: 'modern-editorial',
    name: 'Modern Editorial',
    version: 1,
    minTierOrder: 3,
    tierName: 'Utsav',
    collectionTags: ['Modern'],
    summary: 'Magazine masthead with asymmetrical split portrait, tabular date grid, and bold serif anchor.',
    architecture: 'modern-broadsheet',
    textAlignment: 'left',
    photoPlacement: 'right',
    occasionTreatment: 'folio-rule',
    monogramPlacement: 'top-left',
    countdownVariant: 'editorial-strip',
    backgroundPattern: 'editorial-rules',
    defaultFrameId: 'classic-thin',
    defaultDividerId: 'ribbon-seal',
    recommendedCategories: ['birthday', 'graduation', 'business_inauguration', 'custom_celebration'],
  },

  // =========================================================================
  // MAHARAJA (Tier 4 — +6 = 24 Designs)
  // =========================================================================
  {
    id: 'mughal-majesty',
    name: 'Mughal Majesty',
    version: 1,
    minTierOrder: 4,
    tierName: 'Maharaja',
    collectionTags: ['Royal'],
    summary: 'Carved Mughal cusp dome silhouette, pietra dura floral inlays, and commanding crest lockup.',
    architecture: 'mughal-jharokha-dome',
    textAlignment: 'center',
    photoPlacement: 'below',
    occasionTreatment: 'crest-pill',
    monogramPlacement: 'top-center',
    countdownVariant: 'arch-medals',
    backgroundPattern: 'mughal-jali',
    defaultFrameId: 'lotus-arch',
    defaultDividerId: 'mughal-arabesque',
    recommendedCategories: ['wedding', 'anniversary', 'engagement'],
  },
  {
    id: 'champagne-luxury',
    name: 'Champagne Luxury',
    version: 1,
    minTierOrder: 4,
    tierName: 'Maharaja',
    collectionTags: ['Classic', 'Modern'],
    summary: 'Widescreen luminous champagne sheen with staggered horizontal typography and full-width cinema band.',
    architecture: 'champagne-ribbon-editorial',
    textAlignment: 'left',
    photoPlacement: 'full-bleed',
    occasionTreatment: 'italic-serif',
    monogramPlacement: 'corner-seal',
    countdownVariant: 'inline-ribbon',
    backgroundPattern: 'champagne-sheen',
    defaultFrameId: 'full-width-cinematic',
    defaultDividerId: 'ribbon-seal',
    preferDarkContrastBackdrop: true,
    recommendedCategories: ['anniversary', 'retirement', 'birthday'],
  },
  {
    id: 'peacock-grandeur',
    name: 'Peacock Grandeur',
    version: 1,
    minTierOrder: 4,
    tierName: 'Maharaja',
    collectionTags: ['Royal', 'Traditional'],
    summary: 'Mayur-plume symmetrical heraldry crowning an editorial double-framed celebration portrait.',
    architecture: 'peacock-coronet-stage',
    textAlignment: 'center',
    photoPlacement: 'left',
    occasionTreatment: 'banner-ribbon',
    monogramPlacement: 'top-center',
    countdownVariant: 'cards',
    backgroundPattern: 'peacock-plumes',
    defaultFrameId: 'botanical-frame',
    defaultDividerId: 'peacock-feather',
    recommendedCategories: ['wedding', 'religious_celebration', 'housewarming'],
  },
  {
    id: 'celestial-night',
    name: 'Celestial Night',
    version: 1,
    minTierOrder: 4,
    tierName: 'Maharaja',
    collectionTags: ['Cinematic'],
    summary: 'Astronomical nakshatra orbital geometry around floating portrait and high-contrast moonlit gold type.',
    architecture: 'celestial-constellation',
    textAlignment: 'center',
    photoPlacement: 'inset',
    occasionTreatment: 'tracked-kicker',
    monogramPlacement: 'bridge-divider',
    countdownVariant: 'dark-luxe',
    backgroundPattern: 'celestial-orbits',
    defaultFrameId: 'oval-portrait',
    defaultDividerId: 'starlight-constellation',
    preferDarkContrastBackdrop: true,
    recommendedCategories: ['wedding', 'engagement', 'naming_ceremony'],
  },
  {
    id: 'regal-burgundy',
    name: 'Regal Burgundy',
    version: 1,
    minTierOrder: 4,
    tierName: 'Maharaja',
    collectionTags: ['Royal'],
    summary: 'Architectural plinth layout layered over brocade velvet texture with crisp gold hairline boxing.',
    architecture: 'burgundy-royal-plinth',
    textAlignment: 'left',
    photoPlacement: 'right',
    occasionTreatment: 'crest-pill',
    monogramPlacement: 'top-left',
    countdownVariant: 'arch-medals',
    backgroundPattern: 'velvet-brocade',
    defaultFrameId: 'elegant-double',
    defaultDividerId: 'imperial-paisley',
    recommendedCategories: ['wedding', 'anniversary', 'business_inauguration'],
  },
  {
    id: 'silk-and-gold',
    name: 'Silk & Gold',
    version: 1,
    minTierOrder: 4,
    tierName: 'Maharaja',
    collectionTags: ['Traditional', 'Classic'],
    summary: 'Kanjeevaram zari border tapestry wrapping a centered crest and widescreen ceremony showcase.',
    architecture: 'silk-zari-tapestry',
    textAlignment: 'center',
    photoPlacement: 'below',
    occasionTreatment: 'banner-ribbon',
    monogramPlacement: 'top-center',
    countdownVariant: 'cards',
    backgroundPattern: 'banarasi-zari',
    defaultFrameId: 'full-width-cinematic',
    defaultDividerId: 'imperial-paisley',
    recommendedCategories: ['wedding', 'religious_celebration', 'naming_ceremony'],
  },

  // =========================================================================
  // RAJSI (Tier 5 — +3 = 27 Designs)
  // =========================================================================
  {
    id: 'imperial-architecture',
    name: 'Imperial Architecture',
    version: 1,
    minTierOrder: 5,
    tierName: 'Rajsi',
    collectionTags: ['Royal', 'Modern'],
    summary: 'Monumental colonnade framing with layered architectural depth and bold tabular countdown.',
    architecture: 'imperial-colonnade',
    textAlignment: 'left',
    photoPlacement: 'right',
    occasionTreatment: 'folio-rule',
    monogramPlacement: 'top-left',
    countdownVariant: 'editorial-strip',
    backgroundPattern: 'imperial-columns',
    defaultFrameId: 'layered-editorial',
    defaultDividerId: 'palace-dome',
    recommendedCategories: ['wedding', 'business_inauguration', 'graduation'],
  },
  {
    id: 'art-deco-signature',
    name: 'Art Deco Signature',
    version: 1,
    minTierOrder: 5,
    tierName: 'Rajsi',
    collectionTags: ['Modern', 'Classic'],
    summary: '1920s Bombay Deco stepped brass geometry, sunburst corner fans, and theatrical marquee symmetry.',
    architecture: 'art-deco-marquee',
    textAlignment: 'center',
    photoPlacement: 'below',
    occasionTreatment: 'tracked-kicker',
    monogramPlacement: 'top-center',
    countdownVariant: 'arch-medals',
    backgroundPattern: 'art-deco-fans',
    defaultFrameId: 'art-deco-frame',
    defaultDividerId: 'art-deco-chevron',
    recommendedCategories: ['anniversary', 'birthday', 'engagement'],
  },
  {
    id: 'royal-watercolour',
    name: 'Royal Watercolour',
    version: 1,
    minTierOrder: 5,
    tierName: 'Rajsi',
    collectionTags: ['Floral', 'Botanical'],
    summary: 'Hand-painted translucent watercolour wash layered behind floating editorial calligraphy & frame.',
    architecture: 'watercolour-atelier',
    textAlignment: 'left',
    photoPlacement: 'left',
    occasionTreatment: 'italic-serif',
    monogramPlacement: 'corner-seal',
    countdownVariant: 'inline-ribbon',
    backgroundPattern: 'watercolour-bloom',
    defaultFrameId: 'layered-editorial',
    defaultDividerId: 'watercolour-stroke',
    recommendedCategories: ['baby_shower', 'birthday', 'wedding'],
  },

  // =========================================================================
  // SHAHI EXCLUSIVE (Tier 6 — +3 = 30 Designs, Cannot be bought via ₹99 add-on)
  // =========================================================================
  {
    id: 'shahi-darbar',
    name: 'Shahi Darbar',
    version: 1,
    minTierOrder: 6,
    tierName: 'Shahi',
    isShahiExclusive: true,
    collectionTags: ['Exclusive', 'Royal'],
    summary: 'Shahi Exclusive · Multi-arched Darbar pavilion crown, hand-chiselled jharokha, and sovereign seal.',
    architecture: 'shahi-darbar-throne',
    textAlignment: 'center',
    photoPlacement: 'below',
    occasionTreatment: 'crest-pill',
    monogramPlacement: 'top-center',
    countdownVariant: 'arch-medals',
    backgroundPattern: 'darbar-crest-mosaic',
    defaultFrameId: 'palace-jharokha',
    defaultDividerId: 'shahi-kundan',
    recommendedCategories: ['wedding', 'anniversary', 'engagement'],
  },
  {
    id: 'eternal-royalty',
    name: 'Eternal Royalty',
    version: 1,
    minTierOrder: 6,
    tierName: 'Shahi',
    isShahiExclusive: true,
    collectionTags: ['Exclusive', 'Cinematic'],
    summary: 'Shahi Exclusive · Luminous sovereign sunburst, full-bleed couture canvas, and imperial crest.',
    architecture: 'eternal-royalty-folio',
    textAlignment: 'center',
    photoPlacement: 'full-bleed',
    occasionTreatment: 'banner-ribbon',
    monogramPlacement: 'top-center',
    countdownVariant: 'dark-luxe',
    backgroundPattern: 'royal-sunburst',
    defaultFrameId: 'imperial-ornament',
    defaultDividerId: 'sovereign-crown',
    preferDarkContrastBackdrop: true,
    recommendedCategories: ['wedding', 'anniversary', 'custom_celebration'],
  },
  {
    id: 'maharaja-signature',
    name: 'Maharaja Signature',
    version: 1,
    minTierOrder: 6,
    tierName: 'Shahi',
    isShahiExclusive: true,
    collectionTags: ['Exclusive', 'Royal', 'Classic'],
    summary: 'Shahi Exclusive · Museum guilloche folio pairing elevated nameplate masonry with bespoke signature frame.',
    architecture: 'maharaja-signature-seal',
    textAlignment: 'left',
    photoPlacement: 'right',
    occasionTreatment: 'folio-rule',
    monogramPlacement: 'bridge-divider',
    countdownVariant: 'editorial-strip',
    backgroundPattern: 'sovereign-guilloche',
    defaultFrameId: 'shahi-signature-frame',
    defaultDividerId: 'heritage-mandala',
    recommendedCategories: ['wedding', 'retirement', 'business_inauguration'],
  },
];

// ============================================================================
// 15 Original Photograph Frame Styles
// ============================================================================
export const HERO_PHOTO_FRAMES: ReadonlyArray<HeroPhotoFrameSpec> = [
  { id: 'minimal-borderless', name: 'Minimal Borderless', version: 1, minTierOrder: 0, tierName: 'Shubh', description: 'Edge-to-edge crisp photography with subtle hairline drop.', aspectHint: '16:9' },
  { id: 'soft-rounded', name: 'Soft Rounded Rectangle', version: 1, minTierOrder: 0, tierName: 'Shubh', description: 'Gentle 24px corners with calm border tone.', aspectHint: '16:9' },
  { id: 'classic-thin', name: 'Classic Thin Border', version: 1, minTierOrder: 1, tierName: 'Samriddhi', description: 'Crisp single matted border framing the celebration photo.', aspectHint: '4:3' },
  { id: 'elegant-double', name: 'Elegant Double Border', version: 1, minTierOrder: 1, tierName: 'Samriddhi', description: 'Dual concentric matte and accent hairline frames.', aspectHint: '16:9' },
  { id: 'oval-portrait', name: 'Oval Portrait', version: 1, minTierOrder: 2, tierName: 'Saubhagya', description: 'Classic oval cameo medallion preserving portrait center.', aspectHint: '3:4' },
  { id: 'royal-arch', name: 'Royal Arch', version: 1, minTierOrder: 2, tierName: 'Saubhagya', description: 'Rajasthani rounded dome arch with subtle inner trim.', aspectHint: 'arch' },
  { id: 'lotus-arch', name: 'Lotus Arch', version: 1, minTierOrder: 3, tierName: 'Utsav', description: 'Pointed cusped lotus crown arch framing portrait.', aspectHint: 'arch' },
  { id: 'floral-corner', name: 'Floral Corner Frame', version: 1, minTierOrder: 3, tierName: 'Utsav', description: 'Delicate botanical corner flourishes framing all four corners.', aspectHint: '4:3' },
  { id: 'botanical-frame', name: 'Botanical Frame', version: 1, minTierOrder: 4, tierName: 'Maharaja', description: 'Layered olive & vine corner crest encircling photography.', aspectHint: '4:3' },
  { id: 'full-width-cinematic', name: 'Full-Width Cinematic', version: 1, minTierOrder: 4, tierName: 'Maharaja', description: '21:9 widescreen theatrical letterboxing with subtle gold edge.', aspectHint: '16:9' },
  { id: 'layered-editorial', name: 'Layered Editorial', version: 1, minTierOrder: 5, tierName: 'Rajsi', description: 'Offset secondary tonal backdrop sheet for museum depth.', aspectHint: '4:3' },
  { id: 'art-deco-frame', name: 'Art Deco Frame', version: 1, minTierOrder: 5, tierName: 'Rajsi', description: 'Stepped geometric chamfered brass corner lines.', aspectHint: '16:9' },
  { id: 'palace-jharokha', name: 'Palace Jharokha', version: 1, minTierOrder: 6, tierName: 'Shahi', description: 'Exclusive multi-lobed Udaipur balcony jharokha silhouette.', aspectHint: 'arch' },
  { id: 'imperial-ornament', name: 'Imperial Ornament', version: 1, minTierOrder: 6, tierName: 'Shahi', description: 'Exclusive sovereign carved gold corner scroll mount.', aspectHint: '16:9' },
  { id: 'shahi-signature-frame', name: 'Shahi Signature Frame', version: 1, minTierOrder: 6, tierName: 'Shahi', description: 'Exclusive triple-matted zari bezel with top crown finial.', aspectHint: '4:3' },
];

// ============================================================================
// 25 Original Decorative Dividers
// ============================================================================
export const HERO_DECORATIVE_DIVIDERS: ReadonlyArray<HeroDividerSpec> = [
  // Shubh (3)
  { id: 'hairline-gold', name: 'Hairline Gold', version: 1, minTierOrder: 0, tierName: 'Shubh', category: 'Classic' },
  { id: 'diamond-dot', name: 'Diamond Dot', version: 1, minTierOrder: 0, tierName: 'Shubh', category: 'Modern' },
  { id: 'floral-sprig', name: 'Floral Sprig', version: 1, minTierOrder: 0, tierName: 'Shubh', category: 'Botanical' },
  // Samriddhi (+2 = 5)
  { id: 'diya-flame', name: 'Auspicious Diya', version: 1, minTierOrder: 1, tierName: 'Samriddhi', category: 'Traditional' },
  { id: 'marigold-garland', name: 'Marigold Garland', version: 1, minTierOrder: 1, tierName: 'Samriddhi', category: 'Traditional' },
  // Saubhagya (+3 = 8)
  { id: 'lotus-crest', name: 'Sacred Lotus Crest', version: 1, minTierOrder: 2, tierName: 'Saubhagya', category: 'Traditional' },
  { id: 'double-filigree', name: 'Double Filigree', version: 1, minTierOrder: 2, tierName: 'Saubhagya', category: 'Classic' },
  { id: 'botanical-vine', name: 'Botanical Vine', version: 1, minTierOrder: 2, tierName: 'Saubhagya', category: 'Botanical' },
  // Utsav (+4 = 12)
  { id: 'arch-kalash', name: 'Kalash & Arch', version: 1, minTierOrder: 3, tierName: 'Utsav', category: 'Traditional' },
  { id: 'starlight-constellation', name: 'Starlight Trio', version: 1, minTierOrder: 3, tierName: 'Utsav', category: 'Modern' },
  { id: 'vintage-scrollwork', name: 'Vintage Scrollwork', version: 1, minTierOrder: 3, tierName: 'Utsav', category: 'Classic' },
  { id: 'ribbon-seal', name: 'Editorial Ribbon Seal', version: 1, minTierOrder: 3, tierName: 'Utsav', category: 'Modern' },
  // Maharaja (+3 = 15)
  { id: 'mughal-arabesque', name: 'Mughal Arabesque', version: 1, minTierOrder: 4, tierName: 'Maharaja', category: 'Royal' },
  { id: 'peacock-feather', name: 'Mayur Feather Crest', version: 1, minTierOrder: 4, tierName: 'Maharaja', category: 'Royal' },
  { id: 'imperial-paisley', name: 'Imperial Paisley', version: 1, minTierOrder: 4, tierName: 'Maharaja', category: 'Traditional' },
  // Rajsi (+5 = 20)
  { id: 'art-deco-chevron', name: 'Art Deco Chevron', version: 1, minTierOrder: 5, tierName: 'Rajsi', category: 'Modern' },
  { id: 'palace-dome', name: 'Palace Dome Trio', version: 1, minTierOrder: 5, tierName: 'Rajsi', category: 'Royal' },
  { id: 'jade-trellis', name: 'Jade Trellis', version: 1, minTierOrder: 5, tierName: 'Rajsi', category: 'Botanical' },
  { id: 'sunburst-crest', name: 'Sunburst Crest', version: 1, minTierOrder: 5, tierName: 'Rajsi', category: 'Royal' },
  { id: 'watercolour-stroke', name: 'Atelier Brush Stroke', version: 1, minTierOrder: 5, tierName: 'Rajsi', category: 'Botanical' },
  // Shahi (+5 = 25)
  { id: 'shahi-kundan', name: 'Shahi Kundan Inlay', version: 1, minTierOrder: 6, tierName: 'Shahi', category: 'Royal' },
  { id: 'sovereign-crown', name: 'Sovereign Crown', version: 1, minTierOrder: 6, tierName: 'Shahi', category: 'Royal' },
  { id: 'heritage-mandala', name: 'Heritage Mandala', version: 1, minTierOrder: 6, tierName: 'Shahi', category: 'Traditional' },
  { id: 'zari-scallop', name: 'Banarasi Zari Scallop', version: 1, minTierOrder: 6, tierName: 'Shahi', category: 'Traditional' },
  { id: 'royal-sash', name: 'Darbar Royal Sash', version: 1, minTierOrder: 6, tierName: 'Shahi', category: 'Classic' },
];

export const CATEGORY_RECOMMENDED_HERO_MAP: Record<CanonicalCelebrationSlug, HeroDesignId[]> = {
  wedding: ['royal-heritage', 'floral-romance', 'cinematic-cover', 'palace-courtyard', 'shahi-darbar'],
  engagement: ['golden-arch', 'floral-romance', 'royal-heritage', 'emerald-elegance'],
  birthday: ['pastel-bloom', 'modern-editorial', 'rustic-garden', 'art-deco-signature'],
  anniversary: ['champagne-luxury', 'vintage-romance', 'classic-elegance', 'eternal-royalty'],
  housewarming: ['botanical-grace', 'traditional-festive', 'lotus-blessings', 'rustic-garden'],
  naming_ceremony: ['botanical-grace', 'lotus-blessings', 'traditional-festive', 'celestial-night'],
  baby_shower: ['pastel-bloom', 'rustic-garden', 'botanical-grace', 'royal-watercolour'],
  farewell: ['classic-elegance', 'modern-minimal', 'ivory-luxury', 'moonlight-celebration'],
  graduation: ['modern-editorial', 'modern-minimal', 'cinematic-cover', 'imperial-architecture'],
  retirement: ['ivory-luxury', 'classic-elegance', 'champagne-luxury', 'maharaja-signature'],
  business_inauguration: ['traditional-festive', 'modern-editorial', 'imperial-architecture', 'regal-burgundy'],
  religious_celebration: ['traditional-festive', 'lotus-blessings', 'marigold-celebration', 'silk-and-gold'],
  custom_celebration: ['classic-elegance', 'modern-editorial', 'royal-heritage', 'eternal-royalty'],
};

export function resolveHeroDesignSpec(
  heroDesignId?: string | null,
  fallbackCategory?: string | null
): HeroDesignSpec {
  if (heroDesignId) {
    const matched = HERO_DESIGNS_CATALOG.find((d) => d.id === heroDesignId);
    if (matched) return matched;
  }
  const catSlug = normalizeCelebrationCategorySlug(fallbackCategory);
  const recIds = CATEGORY_RECOMMENDED_HERO_MAP[catSlug] || ['classic-elegance'];
  const firstShubhOrMatch =
    HERO_DESIGNS_CATALOG.find((d) => d.id === recIds[0] && d.minTierOrder === 0) ||
    HERO_DESIGNS_CATALOG[0];
  return firstShubhOrMatch;
}

export function resolveHeroPhotoFrameSpec(frameId?: string | null, fallback?: HeroPhotoFrameId): HeroPhotoFrameSpec {
  if (frameId) {
    const found = HERO_PHOTO_FRAMES.find((f) => f.id === frameId);
    if (found) return found;
  }
  if (fallback) {
    const fb = HERO_PHOTO_FRAMES.find((f) => f.id === fallback);
    if (fb) return fb;
  }
  return HERO_PHOTO_FRAMES[1]; // soft-rounded
}

export function resolveHeroDividerSpec(dividerId?: string | null, fallback?: HeroDividerId): HeroDividerSpec {
  if (dividerId) {
    const found = HERO_DECORATIVE_DIVIDERS.find((d) => d.id === dividerId);
    if (found) return found;
  }
  if (fallback) {
    const fb = HERO_DECORATIVE_DIVIDERS.find((d) => d.id === fallback);
    if (fb) return fb;
  }
  return HERO_DECORATIVE_DIVIDERS[0]; // hairline-gold
}

export function getRecommendedHeroDesignsForCategory(category?: string | null): HeroDesignSpec[] {
  const slug = normalizeCelebrationCategorySlug(category);
  const ids = CATEGORY_RECOMMENDED_HERO_MAP[slug] || CATEGORY_RECOMMENDED_HERO_MAP.wedding;
  return ids
    .map((id) => HERO_DESIGNS_CATALOG.find((d) => d.id === id))
    .filter((d): d is HeroDesignSpec => Boolean(d));
}
