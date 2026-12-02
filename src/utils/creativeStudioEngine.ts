/**
 * ShagunShri V2.0 — Phase 8.6: Canva-Inspired Creative Studio Block & Visual Styling Engine
 *
 * Central versioned visual website configuration (`version: 1`) shared seamlessly by:
 * - Quick Builder (6-Step Guided Website Creation Wizard)
 * - Creative Studio (Canva-inspired full-viewport visual website builder)
 * - Full-Screen Website Preview
 * - Website Customisation Studio
 * - Public Celebration Website Renderer (`DemoWeddingView`)
 *
 * SECURITY & ARCHITECTURE GUARANTEES:
 * - Responsive block-based architecture (no brittle fixed-pixel absolute layout).
 * - Strict XSS sanitization: strips `<script>`, `javascript:`, `on*=`, and `data:` payloads.
 * - Protected functional modules (RSVP tokens, UPI QR payloads, Secure QR Lock, Bahi-Khata,
 *   publication credits, and legal/security notices) are NEVER editable or removable via canvas/layer operations.
 */

import React from 'react';
import type { HeroDividerId, HeroPhotoFrameId } from '../data/heroDesigns';
import {
  HERO_DECORATIVE_DIVIDERS,
  HERO_PHOTO_FRAMES,
} from '../data/heroDesigns';
import type {
  MonogramStyleId,
  WebsiteSectionSetting as WebsiteSectionConfig,
  WebsiteSectionId,
} from '../data/shagunlyData';
import { SHAGUNLY_IMAGES } from '../data/shagunlyData';
import {
  MEMBERSHIP_PLANS,
  type MembershipTierSlug,
  type WebsiteStudioEntitlementSnapshot,
} from '../data/membershipArchitecture';

export type WebsiteEditorMode = 'quick_builder' | 'creative_studio' | 'template' | 'manual';
export type StudioEditingMode = 'template' | 'manual';

export const PREFERRED_STUDIO_MODE_STORAGE_KEY = 'shagunshri_preferred_studio_mode_v1';

export function getSavedPreferredStudioMode(defaultMode: StudioEditingMode = 'template'): StudioEditingMode {
  if (typeof window === 'undefined') return defaultMode;
  try {
    const raw = window.localStorage.getItem(PREFERRED_STUDIO_MODE_STORAGE_KEY);
    if (raw === 'manual' || raw === 'creative_studio') return 'manual';
    if (raw === 'template' || raw === 'quick_builder') return 'template';
  } catch {
    // ignore storage errors
  }
  return defaultMode;
}

export function savePreferredStudioMode(mode: StudioEditingMode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PREFERRED_STUDIO_MODE_STORAGE_KEY, mode);
  } catch {
    // ignore storage errors
  }
}

export type CreativeStudioLeftToolId =
  | 'design'
  | 'elements'
  | 'text'
  | 'photos'
  | 'sections'
  | 'styles'
  | 'layers'
  | 'animations'
  | 'settings';

export type CreativeBlockType =
  | 'heading'
  | 'paragraph'
  | 'celebration_name'
  | 'honoree_names'
  | 'celebration_date'
  | 'photograph'
  | 'gallery'
  | 'photo_text'
  | 'decorative_divider'
  | 'decorative_graphic'
  | 'spacer'
  | 'container'
  | 'button'
  | 'two_column'
  | 'three_column'
  | 'quote'
  | 'monogram'
  | 'decorative_shape'
  | 'countdown'
  | 'itinerary'
  | 'location'
  | 'rsvp'
  | 'our_moments'
  | 'digital_invitation'
  | 'gift_wishlist'
  | 'direct_shagun'
  | 'guestbook'
  | 'memories_book'
  | 'footer';

export type CreativeBlockPlacementSlot =
  | 'after_hero'
  | 'before_wishlist'
  | 'after_wishlist'
  | 'before_footer';

export type CreativeTextFontFamilyId =
  | 'theme-default'
  | 'cormorant'
  | 'playfair'
  | 'fraunces'
  | 'bodoni'
  | 'lora'
  | 'jakarta'
  | 'dm-sans'
  | 'manrope'
  | 'poppins'
  | 'royal-serif'
  | 'modern-serif'
  | 'editorial-display'
  | 'minimal-sans'
  | 'heritage-script'
  | 'classic-garamond'
  | 'contemporary-geo'
  | 'luxury-didone';

export type CreativeTextScaleId =
  | 'xs'
  | 'sm'
  | 'base'
  | 'lg'
  | 'xl'
  | '2xl'
  | '3xl'
  | '4xl'
  | '5xl';

export type CreativeElementTargetType =
  | 'text'
  | 'photo'
  | 'button'
  | 'section'
  | 'block'
  | 'background';

export interface CreativeTextElementStyle {
  fontFamily?: CreativeTextFontFamilyId;
  fontPairing?: string;
  fontSize?: CreativeTextScaleId;
  fontSizeScale?: CreativeTextScaleId;
  fontSizePx?: number;
  fontWeight?: 'normal' | 'medium' | 'semibold' | 'bold' | '400' | '500' | '600' | '700';
  italic?: boolean;
  textColor?: string;
  color?: string;
  textAlign?: 'left' | 'center' | 'right';
  lineHeight?: 'tight' | 'snug' | 'normal' | 'relaxed' | 'loose';
  lineHeightNum?: number;
  letterSpacing?: 'tight' | 'normal' | 'wide' | 'widest';
  letterSpacingEm?: number;
  letterSpacingPx?: number;
  textDecoration?: 'none' | 'underline';
  backgroundColor?: string;
  paddingScale?: 'none' | 'sm' | 'md' | 'lg';
  paddingPx?: number;
  marginPx?: number;
  borderRadius?: 'none' | 'sm' | 'md' | 'lg' | 'full';
  borderRadiusPx?: number;
  widthPct?: number;
  heightPx?: number;
  rotationDeg?: number;
  opacityPct?: number;
  animationDurationMs?: number;
  animationDelayMs?: number;
}

export interface CreativePhotoElementStyle {
  aspectRatio?: '16:9' | '4:3' | '1:1' | '3:4' | 'auto';
  focalPoint?: 'center' | 'top' | 'bottom' | 'left' | 'right';
  zoomPct?: number; // 90 - 150
  alignment?: 'left' | 'center' | 'right';
  borderRadius?: 'none' | 'sm' | 'md' | 'lg' | '2xl' | 'full';
  borderRadiusPx?: number;
  frameId?: HeroPhotoFrameId;
  opacityPct?: number; // 10 - 100
  brightnessPct?: number;
  contrastPct?: number;
  shadowStyle?: 'none' | 'soft' | 'elevated';
  widthConstraint?: 'compact' | 'standard' | 'wide' | 'full';
  widthPct?: number;
  heightPx?: number;
  rotationDeg?: number;
  paddingPx?: number;
  marginPx?: number;
  animationDurationMs?: number;
  animationDelayMs?: number;
  borderColor?: string;
}

export interface CreativeButtonElementStyle {
  label?: string;
  backgroundColor?: string;
  textColor?: string;
  borderColor?: string;
  borderRadius?: 'sharp' | 'rounded' | 'pill';
  borderRadiusPx?: number;
  paddingScale?: 'sm' | 'md' | 'lg';
  paddingPx?: number;
  marginPx?: number;
  fontWeight?: 'medium' | 'semibold' | 'bold';
}

export interface CreativeSectionStyleOverride {
  backgroundColor?: string;
  textColor?: string;
  borderColor?: string;
  borderStyle?: 'none' | 'subtle' | 'gold_line';
  cardElevation?: 'flat' | 'soft' | 'elevated';
  borderRadius?: 'none' | 'md' | 'xl' | '2xl';
  borderRadiusPx?: number;
  paddingY?: 'cozy' | 'balanced' | 'airy' | 'grand';
  paddingPreset?: 'compact' | 'normal' | 'spacious' | 'grand';
  verticalPaddingScale?: 'compact' | 'normal' | 'spacious' | 'grand';
  paddingPx?: number;
  marginY?: 'none' | 'sm' | 'md' | 'lg';
  marginPx?: number;
  maxWidth?: 'narrow' | 'standard' | 'wide' | 'full';
  widthPct?: number;
  heightPx?: number;
  rotationDeg?: number;
  textAlign?: 'left' | 'center' | 'right';
  opacityPct?: number;
  animationDurationMs?: number;
  animationDelayMs?: number;
  decorativeDividerTop?: HeroDividerId;
  decorativeDividerBottom?: HeroDividerId;
}

export interface CreativeCustomColumnItem {
  id: string;
  heading: string;
  body: string;
  imageUrl?: string;
}

export type CreativeShapeVariantId =
  | 'arch-card'
  | 'lotus-medallion'
  | 'royal-diamond'
  | 'golden-pill-banner'
  | 'mandala-badge';

export type CreativeGraphicVariantId =
  | 'kalash-crest'
  | 'diya-trio'
  | 'lotus-garland'
  | 'mandala-corner'
  | 'paisley-arch';

export interface CreativeElementLayoutConfig {
  positionMode?: 'flow' | 'free';
  /** Horizontal offset as percentage (-45% to +45% from flow anchor) */
  xPct?: number;
  /** Vertical offset in px (-320 to +320) */
  offsetY?: number;
  anchor?: 'left' | 'center' | 'right';
  widthPct?: number;
  heightPx?: number;
  aspectLock?: boolean;
  zIndex?: number;
}

export interface CreativeCustomBlock {
  id: string;
  type: CreativeBlockType;
  label: string;
  placement: CreativeBlockPlacementSlot;
  slot?: CreativeBlockPlacementSlot;
  orderIndex: number;
  order?: number;
  zIndex?: number;
  enabled: boolean;
  locked?: boolean;
  /** Content payload (strictly sanitized text & HTTPS/local media URLs) */
  headingText?: string;
  bodyText?: string;
  quoteAttribution?: string;
  imageUrl?: string;
  imageAlt?: string;
  imageFrameId?: HeroPhotoFrameId;
  photoLayout?: 'image-left' | 'image-right' | 'stacked';
  buttonLabel?: string;
  buttonTargetSection?: WebsiteSectionId | 'wishlist' | 'top';
  dividerId?: HeroDividerId;
  graphicVariant?: CreativeGraphicVariantId;
  spacerHeightPx?: number; // 16 - 240
  monogramInitials?: string;
  monogramStyle?: MonogramStyleId | string;
  shapeVariant?: CreativeShapeVariantId;
  columns?: CreativeCustomColumnItem[];
  /** Direct block-level styling convenience properties */
  backgroundColor?: string;
  textColor?: string;
  borderColor?: string;
  borderRadiusPx?: number;
  paddingScale?: 'sm' | 'md' | 'lg';
  paddingPx?: number;
  marginPx?: number;
  widthPct?: number;
  heightPx?: number;
  rotationDeg?: number;
  animationDurationMs?: number;
  animationDelayMs?: number;
  maxWidth?: 'narrow' | 'standard' | 'wide' | 'full';
  alignment?: 'left' | 'center' | 'right';
  opacityPct?: number;
  /** Contextual style overrides */
  textStyle?: CreativeTextElementStyle;
  photoStyle?: CreativePhotoElementStyle;
  buttonStyle?: CreativeButtonElementStyle;
  containerStyle?: CreativeSectionStyleOverride;
}

export type EditableTextFieldKey =
  | 'celebrationTitle'
  | 'coupleNames'
  | 'weddingDate'
  | 'heroTagline'
  | 'welcomeNote'
  | 'storyHeading'
  | 'storyExcerpt'
  | 'fullStory'
  | 'scheduleHeading'
  | 'venueHeading'
  | 'galleryHeading'
  | 'wishlistHeading'
  | 'wishlistSupporting'
  | 'rsvpHeading'
  | 'rsvpButtonLabel'
  | 'guestbookHeading'
  | 'memoriesHeading'
  | 'thankYouHeading'
  | 'thankYouNote'
  | 'footerMessage';

export type EditablePhotoFieldKey = 'heroImage' | 'coupleImage';

export const EDITABLE_TEXT_FIELDS_CATALOG: ReadonlyArray<{
  key: EditableTextFieldKey;
  label: string;
  sectionId: WebsiteSectionId;
}> = [
  { key: 'celebrationTitle', label: 'Occasion Heading', sectionId: 'welcome' },
  { key: 'coupleNames', label: 'Honoree Names', sectionId: 'welcome' },
  { key: 'weddingDate', label: 'Celebration Date', sectionId: 'welcome' },
  { key: 'heroTagline', label: 'Hero Tagline', sectionId: 'welcome' },
  { key: 'welcomeNote', label: 'Welcome Message', sectionId: 'welcome' },
  { key: 'storyHeading', label: 'Our Story Heading', sectionId: 'story' },
  { key: 'storyExcerpt', label: 'Story Highlight Quote', sectionId: 'story' },
  { key: 'fullStory', label: 'Full Story Paragraph', sectionId: 'story' },
  { key: 'wishlistHeading', label: 'Gift Wishlist Heading', sectionId: 'wishlist' },
  { key: 'wishlistSupporting', label: 'Wishlist Supporting Note', sectionId: 'wishlist' },
  { key: 'rsvpHeading', label: 'RSVP Section Heading', sectionId: 'rsvp' },
  { key: 'rsvpButtonLabel', label: 'RSVP Button Text', sectionId: 'rsvp' },
  { key: 'thankYouHeading', label: 'Thank You Heading', sectionId: 'thank_you' },
  { key: 'thankYouNote', label: 'Thank You Message', sectionId: 'thank_you' },
  { key: 'footerMessage', label: 'Footer Signature Greeting', sectionId: 'footer' },
];

export interface CreativeLayerMetaEntry {
  customLabel?: string;
  visible?: boolean;
  locked?: boolean;
  orderIndex?: number;
  zIndex?: number;
}

export interface CreativeDeviceOverrideMap {
  textStyles?: Partial<Record<EditableTextFieldKey, CreativeTextElementStyle>>;
  photoStyles?: Partial<Record<EditablePhotoFieldKey, CreativePhotoElementStyle>>;
  sectionStyles?: Partial<Record<WebsiteSectionId | 'hero', CreativeSectionStyleOverride>>;
  elementLayouts?: Record<string, CreativeElementLayoutConfig>;
}

export interface CreativeStudioDesignConfig {
  version: 1;
  lastEditedMode?: WebsiteEditorMode;
  canvasState?: 'default' | 'designed' | 'blank_empty';
  designPresetId?: string;
  compositionType?: string;
  isBlankCanvas?: boolean;
  manualStartOption?:
    | 'auto_design'
    | 'manual_design'
    | 'customise_current'
    | 'blank_canvas';
  canvasZoomPct?: number;
  gridSnapEnabled?: boolean;
  /** Per-element responsive position, dimensions & stacking z-index overrides */
  elementLayouts?: Record<string, CreativeElementLayoutConfig>;
  /** Per-field text typography & colour overrides */
  textStyles: Partial<Record<EditableTextFieldKey, CreativeTextElementStyle>>;
  /** Per-field photograph crop, frame, radius, focal point & opacity overrides */
  photoStyles: Partial<Record<EditablePhotoFieldKey, CreativePhotoElementStyle>>;
  /** Per-button appearance overrides */
  buttonStyles: Partial<
    Record<'rsvpPrimary' | 'viewWish' | 'directShagun' | 'shareWebsite', CreativeButtonElementStyle>
  >;
  /** Per-section layout, background, spacing & border overrides */
  sectionStyles: Partial<Record<WebsiteSectionId | 'hero', CreativeSectionStyleOverride>>;
  /** Optional custom footer message */
  footerMessage?: string;
  /** Responsive custom blocks added via Creative Studio Block Library */
  customBlocks: CreativeCustomBlock[];
  /** Per-layer rename, visibility, lock, and stack ordering metadata */
  layerMeta?: Record<string, CreativeLayerMetaEntry>;
  /** Responsive device-specific overrides (desktop | tablet | mobile) */
  deviceOverrides?: Partial<Record<'desktop' | 'tablet' | 'mobile', CreativeDeviceOverrideMap>>;
}

export interface CreativeSelectionDescriptor {
  kind: CreativeElementTargetType;
  id?: string;
  elementId: string;
  label: string;
  textFieldKey?: EditableTextFieldKey;
  photoFieldKey?: EditablePhotoFieldKey;
  buttonKey?: 'rsvpPrimary' | 'viewWish' | 'directShagun' | 'shareWebsite';
  sectionId?: WebsiteSectionId;
  blockId?: string;
  isProtectedFunctionalModule?: boolean;
}

export interface CreativeLayerNode {
  id: string;
  label: string;
  defaultLabel?: string;
  kind:
    | 'section'
    | 'functional_module'
    | 'custom_block'
    | 'text'
    | 'photo'
    | 'background'
    | 'decorative'
    | 'monogram';
  parentGroup?: 'hero' | 'sections' | 'footer';
  sectionId?: WebsiteSectionId;
  blockId?: string;
  textFieldKey?: EditableTextFieldKey;
  photoFieldKey?: EditablePhotoFieldKey;
  visible: boolean;
  enabled: boolean;
  locked: boolean;
  isProtected: boolean;
  isProtectedModule: boolean;
  canDuplicate?: boolean;
  canDelete?: boolean;
  orderIndex?: number;
  zIndex?: number;
  badge?: string;
}

export interface CreativeBlockCatalogMeta {
  type: CreativeBlockType;
  label: string;
  description: string;
  shortDescription: string;
  minTierOrder: number;
  tierBadge: string;
  category: 'typography' | 'media' | 'layout' | 'decorative' | 'modules';
}

export const CREATIVE_BLOCK_LIBRARY_CATALOG: ReadonlyArray<CreativeBlockCatalogMeta> = [
  // 1. Typography Elements
  {
    type: 'heading',
    label: 'Heading',
    description: 'Editorial display heading with custom font, colour & alignment.',
    shortDescription: 'Display heading with full typography & alignment control.',
    minTierOrder: 0,
    tierBadge: 'Shubh+',
    category: 'typography',
  },
  {
    type: 'paragraph',
    label: 'Paragraph',
    description: 'Storytelling note, family blessing, or hospitality paragraph.',
    shortDescription: 'Storytelling note, blessing or welcome copy block.',
    minTierOrder: 0,
    tierBadge: 'Shubh+',
    category: 'typography',
  },
  {
    type: 'celebration_name',
    label: 'Celebration Name',
    description: 'Auspicious occasion title connected dynamically to celebration details.',
    shortDescription: 'Dynamic occasion title connected to celebration details.',
    minTierOrder: 0,
    tierBadge: 'Shubh+',
    category: 'typography',
  },
  {
    type: 'honoree_names',
    label: 'Honoree Names',
    description: 'Featured couple or honoree display lockup rendered at full prominence.',
    shortDescription: 'Featured couple or honoree names display lockup.',
    minTierOrder: 0,
    tierBadge: 'Shubh+',
    category: 'typography',
  },
  {
    type: 'celebration_date',
    label: 'Celebration Date',
    description: 'Formatted auspicious date & city badge synced with celebration schedule.',
    shortDescription: 'Formatted auspicious date & city badge.',
    minTierOrder: 0,
    tierBadge: 'Shubh+',
    category: 'typography',
  },
  {
    type: 'quote',
    label: 'Quote / Blessing',
    description: 'Highlighted poetic verse, shloka, or couple quote with attribution.',
    shortDescription: 'Highlighted poetic verse or family blessing.',
    minTierOrder: 0,
    tierBadge: 'Shubh+',
    category: 'typography',
  },
  // 2. Visual & Decorative Elements
  {
    type: 'photograph',
    label: 'Photograph',
    description: 'Framed responsive photograph with focal point, zoom & radius controls.',
    shortDescription: 'Framed responsive photo with crop & frame controls.',
    minTierOrder: 0,
    tierBadge: 'Shubh+',
    category: 'media',
  },
  {
    type: 'gallery',
    label: 'Photo Gallery',
    description: 'Multi-photo grid rendering your curated celebration gallery images.',
    shortDescription: 'Multi-photo gallery grid synced with Gallery photos.',
    minTierOrder: 0,
    tierBadge: 'Shubh+',
    category: 'media',
  },
  {
    type: 'monogram',
    label: 'Monogram',
    description: 'Royal crest or floral seal showcasing honoree initials.',
    shortDescription: 'Royal crest or floral seal showing honoree initials.',
    minTierOrder: 0,
    tierBadge: 'Shubh+',
    category: 'decorative',
  },
  {
    type: 'decorative_shape',
    label: 'Shape',
    description: 'Subtle architectural arch, lotus medallion, or golden banner accent.',
    shortDescription: 'Architectural arch, diamond or golden banner shape.',
    minTierOrder: 0,
    tierBadge: 'Shubh+',
    category: 'decorative',
  },
  {
    type: 'decorative_graphic',
    label: 'Decorative Graphic',
    description: 'Sacred Kalash, Diya, Lotus or Mandala heirloom SVG illustration.',
    shortDescription: 'Sacred Indian Kalash, Diya or Mandala graphic.',
    minTierOrder: 0,
    tierBadge: 'Shubh+',
    category: 'decorative',
  },
  {
    type: 'decorative_divider',
    label: 'Divider',
    description: 'Heritage ornamental motif separating celebration chapters.',
    shortDescription: 'Ornamental motif separating celebration chapters.',
    minTierOrder: 0,
    tierBadge: 'Shubh+',
    category: 'decorative',
  },
  {
    type: 'button',
    label: 'Button',
    description: 'Navigational button jumping smoothly to RSVP, Schedule, or Wishlist.',
    shortDescription: 'Interactive CTA button linking to any section.',
    minTierOrder: 0,
    tierBadge: 'Shubh+',
    category: 'typography',
  },
  // 3. Layout Elements
  {
    type: 'spacer',
    label: 'Spacer',
    description: 'Adjustable responsive breathing room between sections.',
    shortDescription: 'Adjustable responsive vertical breathing room.',
    minTierOrder: 0,
    tierBadge: 'Shubh+',
    category: 'layout',
  },
  {
    type: 'container',
    label: 'Container Card',
    description: 'Styled framing container with custom background, border, radius & padding.',
    shortDescription: 'Framed content card with custom surface & border.',
    minTierOrder: 0,
    tierBadge: 'Shubh+',
    category: 'layout',
  },
  {
    type: 'two_column',
    label: 'Two Columns',
    description: 'Balanced two-column layout for family highlights or ceremony notes.',
    shortDescription: 'Balanced two-column content grid.',
    minTierOrder: 0,
    tierBadge: 'Shubh+',
    category: 'layout',
  },
  {
    type: 'three_column',
    label: 'Three Columns',
    description: 'Three-card responsive grid for travel tips, dress codes, or moments.',
    shortDescription: 'Balanced three-column content grid.',
    minTierOrder: 0,
    tierBadge: 'Shubh+',
    category: 'layout',
  },
  {
    type: 'photo_text',
    label: 'Photo & Text',
    description: 'Split editorial spotlight pairing a portrait with a personal story.',
    shortDescription: 'Split portrait and story spotlight.',
    minTierOrder: 0,
    tierBadge: 'Shubh+',
    category: 'layout',
  },
  // 4. Integrated Celebration Modules (Reusable Validated Renderers)
  {
    type: 'countdown',
    label: 'Countdown',
    description: 'Live auspicious countdown timer to your celebration date.',
    shortDescription: 'Live celebration countdown timer.',
    minTierOrder: 0,
    tierBadge: 'Shubh+',
    category: 'modules',
  },
  {
    type: 'itinerary',
    label: 'Itinerary',
    description: 'Displays all configured ceremonies, timings, attire & venue notes.',
    shortDescription: 'Complete celebration itinerary & ceremony schedule.',
    minTierOrder: 0,
    tierBadge: 'Shubh+',
    category: 'modules',
  },
  {
    type: 'location',
    label: 'Location & Venue',
    description: 'Venue details & Google Maps directions (honouring privacy flags).',
    shortDescription: 'Venue card & map link (privacy-aware).',
    minTierOrder: 0,
    tierBadge: 'Shubh+',
    category: 'modules',
  },
  {
    type: 'rsvp',
    label: 'RSVP Module',
    description: 'Private /rsvp/:token guest invitation module.',
    shortDescription: 'Protected token-based guest RSVP section.',
    minTierOrder: 0,
    tierBadge: 'Shubh+',
    category: 'modules',
  },
  {
    type: 'our_moments',
    label: 'Our Moments / Story',
    description: 'Honoree narrative excerpt, full story & family milestones timeline.',
    shortDescription: 'Our story & timeline milestones showcase.',
    minTierOrder: 0,
    tierBadge: 'Shubh+',
    category: 'modules',
  },
  {
    type: 'digital_invitation',
    label: 'Digital Invitation',
    description: 'Showcases your synchronised ShagunShri Digital Invitation Card.',
    shortDescription: 'Linked Web Invitation Card viewer.',
    minTierOrder: 0,
    tierBadge: 'Shubh+',
    category: 'modules',
  },
  {
    type: 'gift_wishlist',
    label: 'Gift Wishlist',
    description: 'Validated minimal gift wishlist cards with View Wish detail modal.',
    shortDescription: 'Protected gift wishlist cards & View Wish flow.',
    minTierOrder: 0,
    tierBadge: 'Shubh+',
    category: 'modules',
  },
  {
    type: 'direct_shagun',
    label: 'Direct Shagun',
    description: '0% commission Direct UPI gifting section protected by Secure QR Lock.',
    shortDescription: 'Protected 0% commission Direct UPI gifting module.',
    minTierOrder: 0,
    tierBadge: 'Shubh+',
    category: 'modules',
  },
  {
    type: 'guestbook',
    label: 'Guestbook',
    description: 'Moderated celebration guest blessings & congratulatory messages.',
    shortDescription: 'Guestbook blessings wall & message form.',
    minTierOrder: 0,
    tierBadge: 'Shubh+',
    category: 'modules',
  },
  {
    type: 'memories_book',
    label: 'Memories Book',
    description: 'Moderated keepsake photography wall & timeline contributed by guests.',
    shortDescription: 'Keepsake Memories Book photo & blessing timeline.',
    minTierOrder: 0,
    tierBadge: 'Shubh+',
    category: 'modules',
  },
  {
    type: 'footer',
    label: 'Website Footer',
    description: 'Closing signature, ShagunShri attribution & safety reporting footer.',
    shortDescription: 'Celebration website closing footer & legal notice.',
    minTierOrder: 0,
    tierBadge: 'Shubh+',
    category: 'modules',
  },
];

export const CREATIVE_FONT_FAMILY_OPTIONS: ReadonlyArray<{
  id: CreativeTextFontFamilyId;
  label: string;
  cssClass: string;
}> = [
  { id: 'theme-default', label: 'Theme Default', cssClass: '' },
  { id: 'cormorant', label: 'Cormorant Garamond', cssClass: 'font-heading-cormorant' },
  { id: 'playfair', label: 'Playfair Display', cssClass: 'font-heading-playfair' },
  { id: 'fraunces', label: 'Fraunces Editorial', cssClass: 'font-heading-fraunces' },
  { id: 'bodoni', label: 'Bodoni Moda', cssClass: 'font-heading-bodoni' },
  { id: 'lora', label: 'Lora Classic Serif', cssClass: 'font-heading-lora' },
  { id: 'jakarta', label: 'Plus Jakarta Sans', cssClass: 'font-body-jakarta' },
  { id: 'dm-sans', label: 'DM Sans', cssClass: 'font-body-dm' },
  { id: 'manrope', label: 'Manrope', cssClass: 'font-body-manrope' },
  { id: 'poppins', label: 'Poppins', cssClass: 'font-body-poppins' },
  { id: 'royal-serif', label: 'Royal Serif', cssClass: 'font-serif-luxury' },
];

export const CREATIVE_PLACEMENT_SLOT_OPTIONS: ReadonlyArray<{
  id: CreativeBlockPlacementSlot;
  label: string;
}> = [
  { id: 'after_hero', label: 'After Hero Banner' },
  { id: 'before_wishlist', label: 'Before Gift Wishlist' },
  { id: 'after_wishlist', label: 'After Gift Wishlist' },
  { id: 'before_footer', label: 'Before Website Footer' },
];

const SAFE_HEX_REGEX = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/;

export function sanitizeCreativeText(input: unknown, maxLength = 800): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<\/?[a-z][^>]*>/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/on[a-z]+\s*=/gi, '')
    .slice(0, maxLength);
}

export function sanitizeCreativeColor(input: unknown, fallback = ''): string {
  if (typeof input !== 'string') return fallback;
  const trimmed = input.trim();
  if (SAFE_HEX_REGEX.test(trimmed)) return trimmed;
  return fallback;
}

export function sanitizeCreativeMediaUrl(
  input: unknown,
  fallback = SHAGUNLY_IMAGES.demoCouple
): string {
  if (typeof input !== 'string') return fallback;
  const trimmed = input.trim();
  if (!trimmed) return fallback;
  if (
    trimmed.startsWith('data:') ||
    trimmed.toLowerCase().startsWith('javascript:') ||
    trimmed.includes('<')
  ) {
    return fallback;
  }
  if (
    trimmed.startsWith('/src/assets/') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('https://')
  ) {
    return trimmed.slice(0, 500);
  }
  return fallback;
}

export const DEFAULT_CREATIVE_STUDIO_CONFIG: CreativeStudioDesignConfig = {
  version: 1,
  lastEditedMode: 'quick_builder',
  canvasState: 'default',
  canvasZoomPct: 100,
  gridSnapEnabled: true,
  elementLayouts: {},
  textStyles: {},
  photoStyles: {},
  buttonStyles: {},
  sectionStyles: {},
  footerMessage: '',
  customBlocks: [],
};

export function createDefaultCustomBlock(
  type: CreativeBlockType,
  orderOrSlot: number | CreativeBlockPlacementSlot = 0,
  slotOrOrder: CreativeBlockPlacementSlot | number = 'after_hero',
  honoreeInitials = 'A & A'
): CreativeCustomBlock {
  const placement: CreativeBlockPlacementSlot =
    typeof orderOrSlot === 'string'
      ? orderOrSlot
      : typeof slotOrOrder === 'string'
      ? slotOrOrder
      : 'after_hero';
  const orderIndex: number =
    typeof orderOrSlot === 'number'
      ? orderOrSlot
      : typeof slotOrOrder === 'number'
      ? slotOrOrder
      : 0;

  const id = `cblk_${type}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const base: CreativeCustomBlock = {
    id,
    type,
    label:
      CREATIVE_BLOCK_LIBRARY_CATALOG.find((b) => b.type === type)?.label || 'Custom Block',
    placement,
    slot: placement,
    orderIndex,
    order: orderIndex,
    zIndex: 10 + orderIndex,
    enabled: true,
    locked: false,
  };

  switch (type) {
    case 'heading':
      return {
        ...base,
        headingText: 'A Celebration of Love, Family & New Beginnings',
        textStyle: {
          fontFamily: 'cormorant',
          fontSize: '2xl',
          fontWeight: 'semibold',
          textAlign: 'center',
        },
      };
    case 'paragraph':
      return {
        ...base,
        bodyText:
          'We are overjoyed to welcome our dearest family and friends as we gather to celebrate this cherished milestone together.',
        textStyle: {
          fontFamily: 'jakarta',
          fontSize: 'base',
          textAlign: 'center',
          lineHeight: 'relaxed',
        },
      };
    case 'celebration_name':
      return {
        ...base,
        headingText: '',
        textStyle: {
          fontFamily: 'jakarta',
          fontSize: 'sm',
          fontWeight: 'semibold',
          letterSpacing: 'widest',
          textAlign: 'center',
        },
      };
    case 'honoree_names':
      return {
        ...base,
        headingText: '',
        textStyle: {
          fontFamily: 'cormorant',
          fontSize: '5xl',
          fontWeight: 'bold',
          textAlign: 'center',
        },
      };
    case 'celebration_date':
      return {
        ...base,
        headingText: '',
        textStyle: {
          fontFamily: 'jakarta',
          fontSize: 'base',
          fontWeight: 'medium',
          textAlign: 'center',
        },
      };
    case 'photograph':
      return {
        ...base,
        headingText: 'Cherished Portrait',
        imageUrl: SHAGUNLY_IMAGES.demoCouple,
        imageAlt: 'Celebration portrait',
        photoStyle: {
          aspectRatio: '4:3',
          focalPoint: 'center',
          zoomPct: 100,
          borderRadius: '2xl',
          opacityPct: 100,
          widthConstraint: 'standard',
        },
      };
    case 'gallery':
      return {
        ...base,
        headingText: 'Celebration Photo Gallery',
        bodyText: 'Highlights & cherished moments captured with family.',
      };
    case 'photo_text':
      return {
        ...base,
        headingText: 'Our Cherished Chapter',
        bodyText:
          'From our very first conversation over filter coffee to planning this celebration surrounded by everyone we love, every moment has been a blessing.',
        imageUrl: SHAGUNLY_IMAGES.demoCouple,
        imageAlt: 'Celebration story spotlight',
        photoLayout: 'image-left',
        photoStyle: {
          aspectRatio: '4:3',
          focalPoint: 'center',
          zoomPct: 100,
          borderRadius: 'lg',
          opacityPct: 100,
        },
      };
    case 'decorative_divider':
      return {
        ...base,
        dividerId: HERO_DECORATIVE_DIVIDERS[0]?.id || 'hairline-gold',
      };
    case 'decorative_graphic':
      return {
        ...base,
        graphicVariant: 'kalash-crest',
        headingText: 'Shubh Aagman',
      };
    case 'spacer':
      return {
        ...base,
        spacerHeightPx: 48,
      };
    case 'container':
      return {
        ...base,
        headingText: 'Invitation Highlight',
        bodyText:
          'Customise this framed container card with your own background colour, spacing, border radius, and text alignment.',
        paddingScale: 'lg',
        borderRadiusPx: 16,
      };
    case 'button':
      return {
        ...base,
        headingText: 'Join Our Celebration Gatherings',
        buttonLabel: 'Explore Ceremony Schedule',
        buttonTargetSection: 'schedule',
        buttonStyle: {
          borderRadius: 'rounded',
          paddingScale: 'md',
          fontWeight: 'semibold',
        },
      };
    case 'two_column':
      return {
        ...base,
        headingText: 'Hospitality & Celebration Notes',
        columns: [
          {
            id: `${id}_col1`,
            heading: 'Warm Welcome & Arrival',
            body: 'Complimentary valet parking and welcome refreshments await all guests at the main courtyard entrance.',
          },
          {
            id: `${id}_col2`,
            heading: 'Festive Attire & Tradition',
            body: 'We invite you to celebrate in traditional Indian festive elegance or pastel heritage ensembles.',
          },
        ],
      };
    case 'three_column':
      return {
        ...base,
        headingText: 'Highlights of Our Gathering',
        columns: [
          {
            id: `${id}_col1`,
            heading: '01. Auspicious Rituals',
            body: 'Sacred family traditions celebrated with timeless warmth and music.',
          },
          {
            id: `${id}_col2`,
            heading: '02. Feast & Music',
            body: 'Regional culinary delicacies paired with live classical melodies.',
          },
          {
            id: `${id}_col3`,
            heading: '03. Lifetime Memories',
            body: 'Share your blessings and candid moments in our digital keepsake book.',
          },
        ],
      };
    case 'quote':
      return {
        ...base,
        bodyText:
          '“Where there is love and family, every moment becomes an auspicious celebration.”',
        quoteAttribution: 'With Warmest Compliments from Our Family',
        textStyle: {
          fontFamily: 'cormorant',
          fontSize: 'xl',
          italic: true,
          textAlign: 'center',
        },
      };
    case 'monogram':
      return {
        ...base,
        monogramInitials: honoreeInitials,
        monogramStyle: 'royal-crest',
        headingText: 'Together With Our Families',
      };
    case 'decorative_shape':
      return {
        ...base,
        shapeVariant: 'lotus-medallion',
        headingText: 'Shubh Muhurat & Blessings',
        bodyText: 'Your presence and warm wishes are the greatest blessing to our family.',
      };
    case 'countdown':
    case 'itinerary':
    case 'location':
    case 'rsvp':
    case 'our_moments':
    case 'digital_invitation':
    case 'gift_wishlist':
    case 'direct_shagun':
    case 'guestbook':
    case 'memories_book':
    case 'footer':
      return {
        ...base,
        headingText: '',
      };
    default:
      return base;
  }
}

export function normalizeCreativeStudioConfig(
  raw?: Partial<CreativeStudioDesignConfig> | null
): CreativeStudioDesignConfig {
  if (!raw || typeof raw !== 'object') {
    return {
      ...DEFAULT_CREATIVE_STUDIO_CONFIG,
      elementLayouts: {},
      textStyles: {},
      photoStyles: {},
      buttonStyles: {},
      sectionStyles: {},
      customBlocks: [],
    };
  }

  const isBlank =
    raw.canvasState === 'blank_empty' || Boolean(raw.isBlankCanvas);

  const customBlocks: CreativeCustomBlock[] = Array.isArray(raw.customBlocks)
    ? raw.customBlocks
        .slice(0, 60)
        .map((blk, idx): CreativeCustomBlock => {
          const resolvedSlot: CreativeBlockPlacementSlot =
            CREATIVE_PLACEMENT_SLOT_OPTIONS.some((p) => p.id === (blk.slot || blk.placement))
              ? ((blk.slot || blk.placement) as CreativeBlockPlacementSlot)
              : 'after_hero';
          const resolvedOrder =
            typeof blk.order === 'number'
              ? blk.order
              : typeof blk.orderIndex === 'number'
              ? blk.orderIndex
              : idx;
          return {
            id: sanitizeCreativeText(blk.id, 64) || `cblk_${idx}`,
            type: CREATIVE_BLOCK_LIBRARY_CATALOG.some((c) => c.type === blk.type)
              ? blk.type
              : 'paragraph',
            label: sanitizeCreativeText(blk.label, 60) || 'Custom Block',
            placement: resolvedSlot,
            slot: resolvedSlot,
            orderIndex: resolvedOrder,
            order: resolvedOrder,
            zIndex: typeof blk.zIndex === 'number' ? blk.zIndex : 10 + idx,
            enabled: blk.enabled !== false,
            locked: Boolean(blk.locked),
            headingText:
              blk.headingText !== undefined
                ? sanitizeCreativeText(blk.headingText, 180)
                : undefined,
            bodyText:
              blk.bodyText !== undefined
                ? sanitizeCreativeText(blk.bodyText, 900)
                : undefined,
            quoteAttribution:
              blk.quoteAttribution !== undefined
                ? sanitizeCreativeText(blk.quoteAttribution, 120)
                : undefined,
            imageUrl:
              blk.imageUrl !== undefined
                ? sanitizeCreativeMediaUrl(blk.imageUrl)
                : undefined,
            imageAlt:
              blk.imageAlt !== undefined
                ? sanitizeCreativeText(blk.imageAlt, 120)
                : undefined,
            imageFrameId: blk.imageFrameId,
            photoLayout:
              blk.photoLayout === 'image-left' ||
              blk.photoLayout === 'image-right' ||
              blk.photoLayout === 'stacked'
                ? blk.photoLayout
                : 'image-left',
            buttonLabel:
              blk.buttonLabel !== undefined
                ? sanitizeCreativeText(blk.buttonLabel, 48)
                : undefined,
            buttonTargetSection: blk.buttonTargetSection || 'schedule',
            dividerId:
              blk.dividerId && HERO_DECORATIVE_DIVIDERS.some((d) => d.id === blk.dividerId)
                ? blk.dividerId
                : HERO_DECORATIVE_DIVIDERS[0]?.id || 'hairline-gold',
            graphicVariant: blk.graphicVariant || 'kalash-crest',
            spacerHeightPx:
              typeof blk.spacerHeightPx === 'number'
                ? Math.max(16, Math.min(240, Math.round(blk.spacerHeightPx)))
                : 48,
            monogramInitials:
              blk.monogramInitials !== undefined
                ? sanitizeCreativeText(blk.monogramInitials, 12)
                : undefined,
            monogramStyle: blk.monogramStyle || 'royal-crest',
            shapeVariant: blk.shapeVariant || 'lotus-medallion',
            columns: Array.isArray(blk.columns)
              ? blk.columns.slice(0, 3).map((col, cIdx) => ({
                  id: sanitizeCreativeText(col.id, 48) || `col_${cIdx}`,
                  heading: sanitizeCreativeText(col.heading, 90),
                  body: sanitizeCreativeText(col.body, 360),
                  imageUrl: col.imageUrl
                    ? sanitizeCreativeMediaUrl(col.imageUrl)
                    : undefined,
                }))
              : undefined,
            backgroundColor: blk.backgroundColor
              ? sanitizeCreativeColor(blk.backgroundColor)
              : undefined,
            textColor: blk.textColor ? sanitizeCreativeColor(blk.textColor) : undefined,
            borderColor: blk.borderColor ? sanitizeCreativeColor(blk.borderColor) : undefined,
            borderRadiusPx: blk.borderRadiusPx,
            paddingScale: blk.paddingScale,
            paddingPx: blk.paddingPx,
            marginPx: blk.marginPx,
            widthPct: blk.widthPct,
            heightPx: blk.heightPx,
            rotationDeg: blk.rotationDeg,
            animationDurationMs: blk.animationDurationMs,
            animationDelayMs: blk.animationDelayMs,
            maxWidth: blk.maxWidth,
            alignment: blk.alignment,
            opacityPct: blk.opacityPct,
            textStyle: blk.textStyle ? { ...blk.textStyle } : undefined,
            photoStyle: blk.photoStyle ? { ...blk.photoStyle } : undefined,
            buttonStyle: blk.buttonStyle ? { ...blk.buttonStyle } : undefined,
            containerStyle: blk.containerStyle ? { ...blk.containerStyle } : undefined,
          };
        })
    : [];

  return {
    version: 1,
    lastEditedMode:
      raw.lastEditedMode === 'creative_studio' || raw.lastEditedMode === 'manual'
        ? raw.lastEditedMode
        : 'quick_builder',
    canvasState: isBlank
      ? 'blank_empty'
      : raw.canvasState === 'designed'
      ? 'designed'
      : 'default',
    designPresetId: raw.designPresetId,
    compositionType: raw.compositionType,
    isBlankCanvas: isBlank,
    manualStartOption:
      raw.manualStartOption === 'blank_canvas' || isBlank
        ? 'blank_canvas'
        : raw.manualStartOption === 'auto_design'
        ? 'auto_design'
        : raw.manualStartOption === 'manual_design'
        ? 'manual_design'
        : 'customise_current',
    canvasZoomPct: typeof raw.canvasZoomPct === 'number' ? raw.canvasZoomPct : 100,
    gridSnapEnabled: raw.gridSnapEnabled ?? true,
    elementLayouts: raw.elementLayouts ? { ...raw.elementLayouts } : {},
    textStyles: raw.textStyles ? { ...raw.textStyles } : {},
    photoStyles: raw.photoStyles ? { ...raw.photoStyles } : {},
    buttonStyles: raw.buttonStyles ? { ...raw.buttonStyles } : {},
    sectionStyles: raw.sectionStyles ? { ...raw.sectionStyles } : {},
    footerMessage:
      raw.footerMessage !== undefined
        ? sanitizeCreativeText(raw.footerMessage, 240)
        : '',
    customBlocks,
    layerMeta: raw.layerMeta ? { ...raw.layerMeta } : {},
    deviceOverrides: raw.deviceOverrides ? { ...raw.deviceOverrides } : {},
  };
}

/**
 * Checks whether the current website draft has manual visual customisations
 * (used when prompting before replacing customisations with a new design preset or blank canvas).
 */
export function hasManualCustomisations(
  config?: CreativeStudioDesignConfig | null
): boolean {
  if (!config) return false;
  if (config.isBlankCanvas || config.canvasState === 'blank_empty') return true;
  if ((config.customBlocks || []).length > 0) return true;
  if (Object.keys(config.elementLayouts || {}).length > 0) return true;
  if (Object.keys(config.textStyles || {}).length > 0) return true;
  if (Object.keys(config.photoStyles || {}).length > 0) return true;
  if (Object.keys(config.sectionStyles || {}).length > 0) return true;
  if (Object.keys(config.layerMeta || {}).length > 0) return true;
  if (config.deviceOverrides) {
    for (const dev of ['desktop', 'tablet', 'mobile'] as const) {
      const ov = config.deviceOverrides[dev];
      if (
        ov &&
        (Object.keys(ov.textStyles || {}).length > 0 ||
          Object.keys(ov.photoStyles || {}).length > 0 ||
          Object.keys(ov.sectionStyles || {}).length > 0 ||
          Object.keys(ov.elementLayouts || {}).length > 0)
      ) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Resolves merged layout positioning, sizing, and z-order properties for any element.
 * Applies responsive mobile horizontal clamping so elements never overflow on phones.
 */
export function resolveCreativeElementLayoutProps(
  creativeConfig: CreativeStudioDesignConfig | null | undefined,
  elementId: string,
  viewport?: 'desktop' | 'tablet' | 'mobile'
): {
  layout: CreativeElementLayoutConfig;
  wrapperStyle: React.CSSProperties;
  hasCustomPositionOrSize: boolean;
} {
  const baseLayout = creativeConfig?.elementLayouts?.[elementId] || {};
  const deviceLayout =
    viewport && creativeConfig?.deviceOverrides?.[viewport]?.elementLayouts?.[elementId]
      ? creativeConfig.deviceOverrides[viewport]!.elementLayouts![elementId]
      : undefined;
  const layerMetaZ = creativeConfig?.layerMeta?.[elementId]?.zIndex;

  const merged: CreativeElementLayoutConfig = {
    ...baseLayout,
    ...(deviceLayout || {}),
  };
  if (typeof layerMetaZ === 'number' && typeof merged.zIndex !== 'number') {
    merged.zIndex = layerMetaZ;
  }

  const rawXPct = typeof merged.xPct === 'number' ? merged.xPct : 0;
  // Responsive mobile safety guard: clamp horizontal displacement tightly on narrow viewports
  const safeXPct =
    viewport === 'mobile'
      ? Math.max(-18, Math.min(18, rawXPct))
      : Math.max(-45, Math.min(45, rawXPct));
  const safeOffsetY =
    typeof merged.offsetY === 'number'
      ? Math.max(-320, Math.min(320, merged.offsetY))
      : 0;

  const wrapperStyle: React.CSSProperties = {};
  if (safeXPct !== 0 || safeOffsetY !== 0) {
    wrapperStyle.transform = `translate3d(${safeXPct}%, ${safeOffsetY}px, 0)`;
    wrapperStyle.position = 'relative';
  }
  if (typeof merged.widthPct === 'number' && merged.widthPct > 0) {
    const safeWidth =
      viewport === 'mobile'
        ? Math.max(45, Math.min(100, merged.widthPct))
        : Math.max(20, Math.min(100, merged.widthPct));
    wrapperStyle.width = `${safeWidth}%`;
    wrapperStyle.marginLeft = merged.anchor === 'left' ? '0px' : 'auto';
    wrapperStyle.marginRight = merged.anchor === 'right' ? '0px' : 'auto';
  }
  if (typeof merged.heightPx === 'number' && merged.heightPx > 0) {
    wrapperStyle.minHeight = `${Math.max(28, Math.min(900, Math.round(merged.heightPx)))}px`;
  }
  if (typeof merged.zIndex === 'number') {
    wrapperStyle.zIndex = Math.max(1, Math.min(80, Math.round(merged.zIndex)));
    if (!wrapperStyle.position) {
      wrapperStyle.position = 'relative';
    }
  }

  const hasCustomPositionOrSize =
    safeXPct !== 0 ||
    safeOffsetY !== 0 ||
    typeof merged.widthPct === 'number' ||
    typeof merged.heightPx === 'number' ||
    typeof merged.zIndex === 'number';

  return { layout: merged, wrapperStyle, hasCustomPositionOrSize };
}

export function applyCreativeElementLayoutPatch(
  creativeConfig: CreativeStudioDesignConfig | null | undefined,
  elementId: string,
  patch: Partial<CreativeElementLayoutConfig> | null,
  scope: 'all' | 'desktop' | 'tablet' | 'mobile' = 'all'
): CreativeStudioDesignConfig {
  const norm = normalizeCreativeStudioConfig(creativeConfig);
  if (scope === 'all') {
    const nextLayouts = { ...(norm.elementLayouts || {}) };
    if (patch === null) {
      delete nextLayouts[elementId];
    } else {
      nextLayouts[elementId] = {
        ...(nextLayouts[elementId] || {}),
        ...patch,
      };
    }
    return {
      ...norm,
      lastEditedMode: 'creative_studio',
      elementLayouts: nextLayouts,
    };
  }
  const prevOv = norm.deviceOverrides || {};
  const prevDev = prevOv[scope] || {};
  const nextDevLayouts = { ...(prevDev.elementLayouts || {}) };
  if (patch === null) {
    delete nextDevLayouts[elementId];
  } else {
    nextDevLayouts[elementId] = {
      ...(nextDevLayouts[elementId] || {}),
      ...patch,
    };
  }
  return {
    ...norm,
    lastEditedMode: 'creative_studio',
    deviceOverrides: {
      ...prevOv,
      [scope]: {
        ...prevDev,
        elementLayouts: nextDevLayouts,
      },
    },
  };
}

export function applyCreativeLayerZOrderStep(
  creativeConfig: CreativeStudioDesignConfig | null | undefined,
  elementId: string,
  action: 'forward' | 'backward' | 'front' | 'back'
): CreativeStudioDesignConfig {
  const norm = normalizeCreativeStudioConfig(creativeConfig);
  const currentZ =
    norm.elementLayouts?.[elementId]?.zIndex ??
    norm.layerMeta?.[elementId]?.zIndex ??
    10;
  let nextZ = currentZ;
  if (action === 'forward') nextZ = Math.min(60, currentZ + 2);
  else if (action === 'backward') nextZ = Math.max(1, currentZ - 2);
  else if (action === 'front') nextZ = 50;
  else if (action === 'back') nextZ = 1;

  const withLayout = applyCreativeElementLayoutPatch(
    norm,
    elementId,
    { zIndex: nextZ },
    'all'
  );
  return {
    ...withLayout,
    layerMeta: {
      ...(withLayout.layerMeta || {}),
      [elementId]: {
        ...(withLayout.layerMeta?.[elementId] || {}),
        zIndex: nextZ,
      },
    },
  };
}

/**
 * Resolves Tailwind & inline style attributes for a CreativeTextElementStyle override.
 * Accepts either (style) or (creativeConfig, fieldKey, viewport).
 */
export function resolveCreativeTextStyleProps(
  styleOrConfig?: CreativeTextElementStyle | CreativeStudioDesignConfig | null,
  fieldKey?: EditableTextFieldKey,
  viewport?: 'desktop' | 'tablet' | 'mobile'
): {
  className: string;
  style: React.CSSProperties;
  inlineStyle: React.CSSProperties;
  fontSize?: string;
  textAlign?: React.CSSProperties['textAlign'];
  hiddenByLayer?: boolean;
} {
  let style: CreativeTextElementStyle | undefined;
  let hiddenByLayer = false;

  if (styleOrConfig && 'version' in styleOrConfig && fieldKey) {
    const baseStyle = styleOrConfig.textStyles?.[fieldKey];
    const devStyle = viewport
      ? styleOrConfig.deviceOverrides?.[viewport]?.textStyles?.[fieldKey]
      : undefined;
    style = baseStyle || devStyle ? { ...(baseStyle || {}), ...(devStyle || {}) } : undefined;
    const layerEntry = styleOrConfig.layerMeta?.[`text:${fieldKey}`];
    if (layerEntry?.visible === false) {
      hiddenByLayer = true;
    }
  } else {
    style = styleOrConfig as CreativeTextElementStyle | undefined;
  }

  if (!style && !hiddenByLayer) return { className: '', style: {}, inlineStyle: {} };
  const classes: string[] = [];
  const inlineStyle: React.CSSProperties = {};

  if (hiddenByLayer) {
    inlineStyle.display = 'none';
  }

  if (style) {
    if (style.fontFamily && style.fontFamily !== 'theme-default') {
      const found = CREATIVE_FONT_FAMILY_OPTIONS.find((f) => f.id === style.fontFamily);
      if (found?.cssClass) classes.push(found.cssClass);
    }

    const sizeScale = style.fontSizeScale || style.fontSize;
    switch (sizeScale) {
      case 'xs':
        classes.push('!text-xs');
        break;
      case 'sm':
        classes.push('!text-sm');
        break;
      case 'base':
        classes.push('!text-base');
        break;
      case 'lg':
        classes.push('!text-lg');
        break;
      case 'xl':
        classes.push('!text-xl sm:!text-2xl');
        break;
      case '2xl':
        classes.push('!text-2xl sm:!text-3xl');
        break;
      case '3xl':
        classes.push('!text-3xl sm:!text-4xl');
        break;
      case '4xl':
        classes.push('!text-4xl sm:!text-5xl');
        break;
      case '5xl':
        classes.push('!text-5xl sm:!text-6xl');
        break;
    }

    if (typeof style.fontSizePx === 'number' && style.fontSizePx > 0) {
      inlineStyle.fontSize = `${style.fontSizePx}px`;
    }

    switch (style.fontWeight) {
      case 'normal':
      case '400':
        classes.push('!font-normal');
        break;
      case 'medium':
      case '500':
        classes.push('!font-medium');
        break;
      case 'semibold':
      case '600':
        classes.push('!font-semibold');
        break;
      case 'bold':
      case '700':
        classes.push('!font-bold');
        break;
    }

    if (style.italic !== undefined) {
      classes.push(style.italic ? '!italic' : '!not-italic');
    }

    if (style.textAlign) {
      inlineStyle.textAlign = style.textAlign;
    }

    if (typeof style.lineHeightNum === 'number' && style.lineHeightNum >= 0.8) {
      inlineStyle.lineHeight = style.lineHeightNum;
    } else {
      switch (style.lineHeight) {
        case 'tight':
          inlineStyle.lineHeight = 1.18;
          break;
        case 'snug':
          inlineStyle.lineHeight = 1.35;
          break;
        case 'normal':
          inlineStyle.lineHeight = 1.5;
          break;
        case 'relaxed':
          inlineStyle.lineHeight = 1.72;
          break;
        case 'loose':
          inlineStyle.lineHeight = 1.95;
          break;
      }
    }

    if (typeof style.letterSpacingPx === 'number') {
      inlineStyle.letterSpacing = `${style.letterSpacingPx}px`;
    } else if (typeof style.letterSpacingEm === 'number') {
      inlineStyle.letterSpacing = `${style.letterSpacingEm}em`;
    } else {
      switch (style.letterSpacing) {
        case 'tight':
          inlineStyle.letterSpacing = '-0.02em';
          break;
        case 'normal':
          inlineStyle.letterSpacing = '0em';
          break;
        case 'wide':
          inlineStyle.letterSpacing = '0.04em';
          break;
        case 'widest':
          inlineStyle.letterSpacing = '0.1em';
          break;
      }
    }

    if (style.textDecoration === 'underline') {
      inlineStyle.textDecoration = 'underline';
    } else if (style.textDecoration === 'none') {
      inlineStyle.textDecoration = 'none';
    }

    const safeColor = sanitizeCreativeColor(style.color || style.textColor);
    if (safeColor) {
      inlineStyle.color = safeColor;
    }

    const safeBg = sanitizeCreativeColor(style.backgroundColor);
    if (safeBg) {
      inlineStyle.backgroundColor = safeBg;
    }

    if (typeof style.paddingPx === 'number') {
      inlineStyle.padding = `${style.paddingPx}px`;
    } else {
      switch (style.paddingScale) {
        case 'sm':
          classes.push('px-2.5 py-1');
          break;
        case 'md':
          classes.push('px-4 py-2');
          break;
        case 'lg':
          classes.push('px-6 py-3');
          break;
      }
    }

    if (typeof style.marginPx === 'number' && style.marginPx > 0) {
      inlineStyle.marginTop = `${style.marginPx}px`;
      inlineStyle.marginBottom = `${style.marginPx}px`;
    }

    if (typeof style.borderRadiusPx === 'number') {
      inlineStyle.borderRadius = `${style.borderRadiusPx}px`;
    } else {
      switch (style.borderRadius) {
        case 'sm':
          classes.push('rounded-md');
          break;
        case 'md':
          classes.push('rounded-xl');
          break;
        case 'lg':
          classes.push('rounded-2xl');
          break;
        case 'full':
          classes.push('rounded-full');
          break;
      }
    }

    if (typeof style.widthPct === 'number' && style.widthPct >= 20 && style.widthPct <= 100) {
      inlineStyle.width = `${style.widthPct}%`;
      if (style.textAlign === 'center' || !style.textAlign) {
        inlineStyle.marginLeft = 'auto';
        inlineStyle.marginRight = 'auto';
      }
    }

    if (typeof style.heightPx === 'number' && style.heightPx > 0) {
      inlineStyle.minHeight = `${style.heightPx}px`;
    }

    if (typeof style.rotationDeg === 'number' && style.rotationDeg !== 0) {
      inlineStyle.transform = `rotate(${style.rotationDeg}deg)`;
    }

    if (typeof style.opacityPct === 'number' && style.opacityPct >= 10 && style.opacityPct <= 100) {
      inlineStyle.opacity = style.opacityPct / 100;
    }

    if (typeof style.animationDurationMs === 'number' && style.animationDurationMs > 0) {
      inlineStyle.animationDuration = `${style.animationDurationMs}ms`;
      inlineStyle.transitionDuration = `${style.animationDurationMs}ms`;
    }

    if (typeof style.animationDelayMs === 'number' && style.animationDelayMs >= 0) {
      inlineStyle.animationDelay = `${style.animationDelayMs}ms`;
    }
  }

  return {
    className: classes.join(' '),
    style: inlineStyle,
    inlineStyle,
    fontSize: typeof inlineStyle.fontSize === 'string' ? inlineStyle.fontSize : undefined,
    textAlign: inlineStyle.textAlign,
    hiddenByLayer,
  };
}

/**
 * Resolves Tailwind & inline style attributes for a CreativeSectionStyleOverride.
 * Accepts either (style) or (creativeConfig, sectionId, viewport).
 */
export function resolveCreativeSectionStyleProps(
  styleOrConfig?: CreativeSectionStyleOverride | CreativeStudioDesignConfig | null,
  sectionId?: WebsiteSectionId | 'hero',
  viewport?: 'desktop' | 'tablet' | 'mobile'
): {
  className: string;
  style: React.CSSProperties;
  inlineStyle: React.CSSProperties;
  paddingTop?: string;
} {
  let style: CreativeSectionStyleOverride | undefined;
  if (styleOrConfig && 'version' in styleOrConfig && sectionId) {
    const baseStyle = styleOrConfig.sectionStyles?.[sectionId];
    const devStyle = viewport
      ? styleOrConfig.deviceOverrides?.[viewport]?.sectionStyles?.[sectionId]
      : undefined;
    style = baseStyle || devStyle ? { ...(baseStyle || {}), ...(devStyle || {}) } : undefined;
  } else {
    style = styleOrConfig as CreativeSectionStyleOverride | undefined;
  }

  if (!style) return { className: '', style: {}, inlineStyle: {} };
  const classes: string[] = [];
  const inlineStyle: React.CSSProperties = {};

  const safeBg = sanitizeCreativeColor(style.backgroundColor);
  if (safeBg) inlineStyle.backgroundColor = safeBg;

  const safeText = sanitizeCreativeColor(style.textColor);
  if (safeText) inlineStyle.color = safeText;

  const safeBorder = sanitizeCreativeColor(style.borderColor);
  if (safeBorder) {
    inlineStyle.borderColor = safeBorder;
    inlineStyle.borderWidth = '1px';
    inlineStyle.borderStyle = 'solid';
  }

  if (typeof style.borderRadiusPx === 'number') {
    inlineStyle.borderRadius = `${style.borderRadiusPx}px`;
  } else {
    switch (style.borderRadius) {
      case 'md':
        classes.push('rounded-xl');
        break;
      case 'xl':
        classes.push('rounded-2xl');
        break;
      case '2xl':
        classes.push('rounded-3xl');
        break;
    }
  }

  if (typeof style.paddingPx === 'number') {
    inlineStyle.paddingTop = `${style.paddingPx}px`;
    inlineStyle.paddingBottom = `${style.paddingPx}px`;
  } else {
    const padScale = style.verticalPaddingScale || style.paddingPreset || style.paddingY;
    switch (padScale) {
      case 'cozy':
      case 'compact':
        classes.push('!py-6 sm:!py-8');
        inlineStyle.paddingTop = '24px';
        break;
      case 'balanced':
      case 'normal':
        classes.push('!py-10 sm:!py-14');
        inlineStyle.paddingTop = '40px';
        break;
      case 'airy':
      case 'spacious':
        classes.push('!py-14 sm:!py-20');
        inlineStyle.paddingTop = '56px';
        break;
      case 'grand':
        classes.push('!py-20 sm:!py-28');
        inlineStyle.paddingTop = '80px';
        break;
    }
  }

  if (typeof style.marginPx === 'number') {
    inlineStyle.marginTop = `${style.marginPx}px`;
    inlineStyle.marginBottom = `${style.marginPx}px`;
  } else {
    switch (style.marginY) {
      case 'sm':
        classes.push('my-3');
        break;
      case 'md':
        classes.push('my-6');
        break;
      case 'lg':
        classes.push('my-10');
        break;
    }
  }

  if (typeof style.widthPct === 'number' && style.widthPct >= 25 && style.widthPct <= 100) {
    inlineStyle.width = `${style.widthPct}%`;
    inlineStyle.marginLeft = 'auto';
    inlineStyle.marginRight = 'auto';
  }

  if (typeof style.heightPx === 'number' && style.heightPx > 0) {
    inlineStyle.minHeight = `${style.heightPx}px`;
  }

  if (typeof style.rotationDeg === 'number' && style.rotationDeg !== 0) {
    inlineStyle.transform = `rotate(${style.rotationDeg}deg)`;
  }

  if (style.textAlign) {
    inlineStyle.textAlign = style.textAlign;
  }

  if (typeof style.opacityPct === 'number' && style.opacityPct >= 10 && style.opacityPct <= 100) {
    inlineStyle.opacity = style.opacityPct / 100;
  }

  if (typeof style.animationDurationMs === 'number' && style.animationDurationMs > 0) {
    inlineStyle.animationDuration = `${style.animationDurationMs}ms`;
  }

  if (typeof style.animationDelayMs === 'number' && style.animationDelayMs >= 0) {
    inlineStyle.animationDelay = `${style.animationDelayMs}ms`;
  }

  return {
    className: classes.join(' '),
    style: inlineStyle,
    inlineStyle,
    paddingTop: typeof inlineStyle.paddingTop === 'string' ? inlineStyle.paddingTop : undefined,
  };
}

const PROTECTED_FUNCTIONAL_SECTION_IDS: ReadonlySet<WebsiteSectionId> = new Set([
  'rsvp',
  'wishlist',
  'direct_shagun',
  'guestbook',
  'memories',
  'digital_invitation',
]);

/**
 * Builds the comprehensive 12-item hierarchical Layer Tree for Manual Mode (Section 6).
 * Includes:
 * 1. Hero Section
 * 2. Background
 * 3. Decorative Elements
 * 4. Monogram
 * 5. Occasion Heading
 * 6. Honoree Names
 * 7. Celebration Date
 * 8. Cover Photograph
 * 9. Welcome Message
 * 10. Countdown
 * 11. Website Sections (+ Custom Blocks)
 * 12. Footer
 */
export function buildCreativeStudioLayerTree(
  firstArg:
    | ReadonlyArray<WebsiteSectionConfig>
    | ReadonlyArray<CreativeCustomBlock>
    | CreativeStudioDesignConfig,
  secondArg?:
    | CreativeStudioDesignConfig
    | ReadonlyArray<WebsiteSectionConfig>
    | ReadonlyArray<CreativeCustomBlock>,
  thirdArg?: CreativeStudioDesignConfig
): CreativeLayerNode[] {
  let sections: ReadonlyArray<WebsiteSectionConfig> = [];
  let customBlocks: ReadonlyArray<CreativeCustomBlock> = [];
  let creativeConfig: CreativeStudioDesignConfig | undefined = thirdArg;

  if (Array.isArray(firstArg)) {
    const firstIsBlock = firstArg.length > 0 && 'type' in firstArg[0];
    const secondIsSectionList =
      Array.isArray(secondArg) && secondArg.length > 0 && !('type' in secondArg[0]);
    if (firstIsBlock || secondIsSectionList) {
      customBlocks = firstArg as ReadonlyArray<CreativeCustomBlock>;
      if (Array.isArray(secondArg)) {
        sections = secondArg as ReadonlyArray<WebsiteSectionConfig>;
      }
      if (creativeConfig && customBlocks.length === 0 && Array.isArray(creativeConfig.customBlocks)) {
        customBlocks = creativeConfig.customBlocks;
      }
    } else {
      sections = firstArg as ReadonlyArray<WebsiteSectionConfig>;
      if (secondArg && !Array.isArray(secondArg) && 'customBlocks' in secondArg) {
        creativeConfig = secondArg as CreativeStudioDesignConfig;
        customBlocks = creativeConfig.customBlocks || [];
      } else if (Array.isArray(secondArg)) {
        customBlocks = secondArg as ReadonlyArray<CreativeCustomBlock>;
      } else if (creativeConfig && 'customBlocks' in creativeConfig) {
        customBlocks = creativeConfig.customBlocks || [];
      }
    }
  } else if (firstArg && 'customBlocks' in firstArg) {
    creativeConfig = firstArg as CreativeStudioDesignConfig;
    customBlocks = creativeConfig.customBlocks || [];
    if (Array.isArray(secondArg)) {
      sections = secondArg as ReadonlyArray<WebsiteSectionConfig>;
    }
  }

  const layerMeta = creativeConfig?.layerMeta || {};
  const applyMeta = (node: CreativeLayerNode, defaultIdx: number): CreativeLayerNode => {
    const meta = layerMeta[node.id];
    return {
      ...node,
      defaultLabel: node.label,
      label: meta?.customLabel?.trim() || node.label,
      visible: node.isProtected ? node.visible : meta?.visible ?? node.visible,
      enabled: node.isProtected ? node.enabled : meta?.visible ?? node.enabled,
      locked: meta?.locked ?? node.locked,
      orderIndex: meta?.orderIndex ?? defaultIdx,
      zIndex: meta?.zIndex ?? defaultIdx,
    };
  };

  const isBlankCanvas =
    creativeConfig?.canvasState === 'blank_empty' ||
    Boolean(creativeConfig?.isBlankCanvas);

  if (isBlankCanvas) {
    const blankNodes: CreativeLayerNode[] = [
      applyMeta(
        {
          id: 'layer:background',
          label: 'Canvas Background',
          kind: 'background',
          parentGroup: 'hero',
          visible: true,
          enabled: true,
          locked: false,
          isProtected: false,
          isProtectedModule: false,
          canDuplicate: false,
          canDelete: false,
        },
        1
      ),
    ];

    const sortedBlocks = [...customBlocks].sort(
      (a, b) => (a.orderIndex ?? a.order ?? 0) - (b.orderIndex ?? b.order ?? 0)
    );
    sortedBlocks.forEach((blk, bIdx) => {
      const isProt =
        blk.type === 'gift_wishlist' ||
        blk.type === 'direct_shagun' ||
        blk.type === 'rsvp' ||
        blk.type === 'footer';
      blankNodes.push(
        applyMeta(
          {
            id: `block:${blk.id}`,
            label: `${blk.label || blk.type.replace(/_/g, ' ')}`,
            kind: isProt ? 'functional_module' : 'custom_block',
            parentGroup: blk.type === 'footer' ? 'footer' : 'sections',
            blockId: blk.id,
            visible: blk.enabled !== false,
            enabled: blk.enabled !== false,
            locked: Boolean(blk.locked),
            isProtected: isProt,
            isProtectedModule: isProt,
            canDuplicate: !isProt,
            canDelete: true,
            badge: isProt ? 'Protected' : undefined,
          },
          10 + bIdx
        )
      );
    });

    return blankNodes;
  }

  const heroChildren: CreativeLayerNode[] = [
    applyMeta(
      {
        id: 'section:welcome',
        label: 'Hero Section',
        kind: 'section',
        parentGroup: 'hero',
        sectionId: 'welcome',
        visible: true,
        enabled: true,
        locked: false,
        isProtected: false,
        isProtectedModule: false,
        canDuplicate: false,
        canDelete: false,
      },
      1
    ),
    applyMeta(
      {
        id: 'layer:background',
        label: 'Background',
        kind: 'background',
        parentGroup: 'hero',
        sectionId: 'welcome',
        visible: true,
        enabled: true,
        locked: false,
        isProtected: false,
        isProtectedModule: false,
        canDuplicate: false,
        canDelete: false,
      },
      2
    ),
    applyMeta(
      {
        id: 'layer:decorative_elements',
        label: 'Decorative Elements',
        kind: 'decorative',
        parentGroup: 'hero',
        sectionId: 'welcome',
        visible: true,
        enabled: true,
        locked: false,
        isProtected: false,
        isProtectedModule: false,
        canDuplicate: true,
        canDelete: false,
      },
      3
    ),
    applyMeta(
      {
        id: 'layer:monogram',
        label: 'Monogram',
        kind: 'monogram',
        parentGroup: 'hero',
        sectionId: 'welcome',
        visible: true,
        enabled: true,
        locked: false,
        isProtected: false,
        isProtectedModule: false,
        canDuplicate: true,
        canDelete: false,
      },
      4
    ),
    applyMeta(
      {
        id: 'text:celebrationTitle',
        label: 'Occasion Heading',
        kind: 'text',
        parentGroup: 'hero',
        textFieldKey: 'celebrationTitle',
        sectionId: 'welcome',
        visible: true,
        enabled: true,
        locked: false,
        isProtected: false,
        isProtectedModule: false,
        canDuplicate: true,
        canDelete: false,
      },
      5
    ),
    applyMeta(
      {
        id: 'text:coupleNames',
        label: 'Honoree Names',
        kind: 'text',
        parentGroup: 'hero',
        textFieldKey: 'coupleNames',
        sectionId: 'welcome',
        visible: true,
        enabled: true,
        locked: false,
        isProtected: true,
        isProtectedModule: false,
        canDuplicate: true,
        canDelete: false,
        badge: 'Primary Identity',
      },
      6
    ),
    applyMeta(
      {
        id: 'text:weddingDate',
        label: 'Celebration Date',
        kind: 'text',
        parentGroup: 'hero',
        textFieldKey: 'weddingDate',
        sectionId: 'welcome',
        visible: true,
        enabled: true,
        locked: false,
        isProtected: false,
        isProtectedModule: false,
        canDuplicate: true,
        canDelete: false,
      },
      7
    ),
    applyMeta(
      {
        id: 'photo:heroImage',
        label: 'Cover Photograph',
        kind: 'photo',
        parentGroup: 'hero',
        photoFieldKey: 'heroImage',
        sectionId: 'welcome',
        visible: true,
        enabled: true,
        locked: false,
        isProtected: false,
        isProtectedModule: false,
        canDuplicate: true,
        canDelete: false,
      },
      8
    ),
    applyMeta(
      {
        id: 'text:welcomeNote',
        label: 'Welcome Message',
        kind: 'text',
        parentGroup: 'hero',
        textFieldKey: 'welcomeNote',
        sectionId: 'welcome',
        visible: true,
        enabled: true,
        locked: false,
        isProtected: false,
        isProtectedModule: false,
        canDuplicate: true,
        canDelete: false,
      },
      9
    ),
  ];

  heroChildren.sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0));

  const nodes: CreativeLayerNode[] = [...heroChildren];

  // Custom Blocks sorted by orderIndex
  const sortedCustomBlocks = [...customBlocks].sort(
    (a, b) => (a.orderIndex ?? a.order ?? 0) - (b.orderIndex ?? b.order ?? 0)
  );
  sortedCustomBlocks.forEach((blk, bIdx) => {
    nodes.push(
      applyMeta(
        {
          id: `block:${blk.id}`,
          label: `${blk.label || (blk.type ? blk.type.replace(/_/g, ' ') : 'Custom Block')}`,
          kind: 'custom_block',
          parentGroup: 'sections',
          blockId: blk.id,
          visible: blk.enabled !== false,
          enabled: blk.enabled !== false,
          locked: Boolean(blk.locked),
          isProtected: false,
          isProtectedModule: false,
          canDuplicate: true,
          canDelete: true,
          zIndex: blk.zIndex ?? 10 + bIdx,
        },
        100 + bIdx
      )
    );
  });

  // Website Sections (Countdown, Website Sections, Footer)
  const sortedSections = [...sections].sort(
    (a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0)
  );
  sortedSections.forEach((sec, sIdx) => {
    if (sec.id === 'welcome') return; // Already represented at top as Hero Section
    const isProt = PROTECTED_FUNCTIONAL_SECTION_IDS.has(sec.id);
    const isFooter = sec.id === 'footer';
    const isCountdown = sec.id === 'countdown';
    const displayLabel = isCountdown
      ? 'Countdown'
      : isFooter
      ? 'Footer'
      : sec.customHeading || sec.id.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

    nodes.push(
      applyMeta(
        {
          id: `section:${sec.id}`,
          label: displayLabel,
          kind: isProt ? 'functional_module' : 'section',
          parentGroup: isFooter ? 'footer' : 'sections',
          sectionId: sec.id,
          visible: Boolean(sec.enabled),
          enabled: Boolean(sec.enabled),
          locked: isFooter,
          isProtected: isProt || isFooter,
          isProtectedModule: isProt,
          canDuplicate: false,
          canDelete: false,
          badge: isProt ? 'Protected' : isFooter ? 'Security & Credits' : undefined,
        },
        200 + sIdx
      )
    );
  });

  return nodes;
}

export function updateCreativeLayerMeta(
  config: CreativeStudioDesignConfig,
  layerId: string,
  patch: Partial<CreativeLayerMetaEntry>
): CreativeStudioDesignConfig {
  const prevMeta = config.layerMeta || {};
  const existing = prevMeta[layerId] || {};
  return {
    ...config,
    lastEditedMode: 'creative_studio',
    layerMeta: {
      ...prevMeta,
      [layerId]: {
        ...existing,
        ...patch,
      },
    },
  };
}

/**
 * Evaluates cumulative Phase 8.6 Creative Studio membership capabilities.
 * Accepts either a MembershipTierSlug string or WebsiteStudioEntitlementSnapshot.
 */
export interface CreativeStudioTierCapabilities {
  tierOrder: number;
  planName: string;
  canDesignFreelyInStudio: boolean;
  canPublishLiveWebsite: boolean;
  unlockedHeroDesignCount: number;
  maxCustomBlocks: number | 'unlimited';
  canAddMoreCustomBlocks: boolean;
  canUseQuickBuilder: boolean;
  canUseDirectTextEditing: boolean;
  canReplacePhotos: boolean;
  canUseBasicStyling: boolean;
  canReorderSectionsDragDrop: boolean;
  canCustomiseSectionLayouts: boolean;
  canUseDecorativeElements: boolean;
  canUseEnhancedVisualStyling: boolean;
  canUseAdvancedHeroCustomisation: boolean;
  canAddCustomContentSections: boolean;
  canManageLayers: boolean;
  canUseEligiblePremiumAnimations: boolean;
  canUseAdvancedResponsiveEditing: boolean;
  canUseEnhancedDesignControls: boolean;
  canUseExpandedPremiumCombinations: boolean;
  canUseAllShahiExclusiveStudioAssets: boolean;
}

const TIER_HERO_LIMITS: Record<MembershipTierSlug, number> = {
  shubh: 3,
  samriddhi: 6,
  saubhagya: 12,
  utsav: 18,
  maharaja: 24,
  rajsi: 27,
  shahi: 30,
};

const TIER_CUSTOM_BLOCK_LIMITS: Record<MembershipTierSlug, number | 'unlimited'> = {
  shubh: 3,
  samriddhi: 4,
  saubhagya: 8,
  utsav: 16,
  maharaja: 24,
  rajsi: 'unlimited',
  shahi: 'unlimited',
};

export function evaluateCreativeStudioCapabilities(
  tierOrEntitlements: MembershipTierSlug | WebsiteStudioEntitlementSnapshot,
  currentCustomBlockCount = 0
): CreativeStudioTierCapabilities {
  let slug: MembershipTierSlug = 'shubh';
  let t = 0;
  let planName = 'Shubh';

  if (typeof tierOrEntitlements === 'string') {
    slug = tierOrEntitlements;
    const plan = MEMBERSHIP_PLANS.find((p) => p.id === slug);
    t = plan?.tierOrder ?? 0;
    planName = plan?.name ?? 'Shubh';
  } else {
    slug = tierOrEntitlements.planId;
    t = tierOrEntitlements.tierOrder;
    planName = tierOrEntitlements.planName;
  }

  const maxCustomBlocks = TIER_CUSTOM_BLOCK_LIMITS[slug] ?? 3;
  const canAddMoreCustomBlocks =
    maxCustomBlocks === 'unlimited' || currentCustomBlockCount < maxCustomBlocks;

  return {
    tierOrder: t,
    planName,
    canDesignFreelyInStudio: true,
    canPublishLiveWebsite: t >= 1,
    unlockedHeroDesignCount: TIER_HERO_LIMITS[slug] ?? 3,
    maxCustomBlocks,
    canAddMoreCustomBlocks,
    canUseQuickBuilder: true,
    canUseDirectTextEditing: true,
    canReplacePhotos: true,
    canUseBasicStyling: true,
    canReorderSectionsDragDrop: t >= 1,
    canCustomiseSectionLayouts: t >= 1,
    canUseDecorativeElements: t >= 2,
    canUseEnhancedVisualStyling: t >= 2,
    canUseAdvancedHeroCustomisation: t >= 2,
    canAddCustomContentSections: t >= 3,
    canManageLayers: t >= 3,
    canUseEligiblePremiumAnimations: t >= 3,
    canUseAdvancedResponsiveEditing: t >= 4,
    canUseEnhancedDesignControls: t >= 4,
    canUseExpandedPremiumCombinations: t >= 5,
    canUseAllShahiExclusiveStudioAssets: t >= 6,
  };
}

export { HERO_PHOTO_FRAMES, HERO_DECORATIVE_DIVIDERS };
