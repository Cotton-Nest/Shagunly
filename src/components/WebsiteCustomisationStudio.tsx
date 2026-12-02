import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Palette,
  Type as TypeIcon,
  Image as ImageIcon,
  Layers,
  Sparkles,
  Music2,
  CreditCard,
  Shield,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Undo2,
  Redo2,
  RotateCcw,
  Save,
  Globe,
  Monitor,
  Tablet,
  Smartphone,
  Upload,
  Eye,
  ArrowUp,
  ArrowDown,
  GripVertical,
  Play,
  Square,
  Plus,
  Trash2,
  Crown,
  Sliders,
  Info,
  X,
  ExternalLink,
  Calendar,
  BookOpen,
  LayoutGrid,
  Wand2,
} from 'lucide-react';
import {
  MapPin,
  Heart,
  Gift,
  ArrowRight,
  ChevronDown,
} from 'lucide-react';
import type {
  DemoWeddingData,
  TenantThemeConfig,
  TenantPrivacySettings,
  WebsiteLayoutStyleId,
  WebsiteSectionId,
  WebsiteTileIconId,
  WeddingThemeSpec,
  WebsiteVisibilityType,
  HeaderIdentityMode,
  MonogramStyleId,
  WebsiteIdentityConfig,
  WeddingEventItem,
  RelationshipMilestone,
  GalleryPhoto,
} from '../data/shagunlyData';
import { SHAGUNLY_IMAGES, WISHLIST_CATEGORIES } from '../data/shagunlyData';
import {
  ALL_WEBSITE_THEMES,
  WEBSITE_COVER_LAYOUTS,
  WEBSITE_FONT_PAIRINGS,
  WEBSITE_ANIMATIONS,
  WEBSITE_BACKGROUND_PRESETS,
  type WebsiteCoverLayoutId,
  type WebsiteFontPairingId,
  type WebsiteAnimationId,
  type WebsiteBackgroundPresetId,
} from '../data/websiteThemes';
import {
  ALL_WEBSITE_DESIGN_PRESETS,
  COMPOSITION_DESCRIPTIONS,
  WebsiteDesignThumbnail,
  type WebsiteDesignPresetSpec,
} from '../data/websiteDesignPresets';
import {
  CELEBRATION_CATEGORIES,
  type CelebrationCategorySlug,
  evaluateWebsiteStudioEntitlements,
  evaluateWebsiteFeatureUpgradeRecommendation,
  formatPaiseToInr,
  isHeroDesignEntitled,
  isHeroPhotoFrameEntitled,
  isHeroDividerEntitled,
  type WebsiteUpgradeRecommendation,
} from '../data/membershipArchitecture';
import { getCelebrationProfile } from '../data/celebrationProfiles';
import { useTenant } from '../context/TenantContext';
import { DemoWeddingView } from './DemoWeddingView';
import { UpgradeToPublishModal } from './UpgradeToPublishModal';
import { CelebrationMonogramBadge } from './CelebrationMonogramBadge';
import { HeroDesignPicker } from './HeroDesignPicker';
import { FullScreenWebsitePreviewModal } from './studio/FullScreenWebsitePreviewModal';
import { CreativeStudioWorkspace } from './studio/CreativeStudioWorkspace';
import { WishlistAppearanceControls } from './studio/WishlistAppearanceControls';
import {
  HERO_PHOTO_FRAMES,
  resolveHeroDesignSpec,
  resolveHeroPhotoFrameSpec,
  resolveHeroDividerSpec,
  type HeroPhotoFrameId,
} from '../data/heroDesigns';
import {
  WEBSITE_SECTION_CATALOG,
  WEBSITE_LAYOUT_OPTIONS,
  SAFE_WEBSITE_TILE_ICONS,
  MODULAR_INTERACTIVE_SECTION_IDS,
  resolveEffectiveWebsiteLayout,
  sanitizeTileIconId,
  sanitizeStudioCopy,
  sanitizeStudioUrl,
  applyChildCelebrationPrivacyDefaults,
  buildResolvedWebsiteStudioConfig,
  evaluateSectionTileState,
  getRelativeContrastRatio,
  isChildOrientedCategory,
  normalizeWishlistAppearanceConfig,
} from '../utils/websiteStudioEngine';
import {
  DEFAULT_HERO_TRANSFORM,
  DEFAULT_COUPLE_TRANSFORM,
  type WizardStudioDraft,
} from '../utils/studioWizardModel';
import {
  DEFAULT_CREATIVE_STUDIO_CONFIG,
  getSavedPreferredStudioMode,
  savePreferredStudioMode,
  hasManualCustomisations,
  normalizeCreativeStudioConfig,
  type StudioEditingMode,
} from '../utils/creativeStudioEngine';
import {
  HEADER_IDENTITY_MODES,
  MONOGRAM_STYLES,
  computeCelebrationInitials,
  normalizeWebsiteIdentityConfig,
  resolveCelebrationBrowserMetadata,
  resolveEffectiveMonogramStyle,
} from '../utils/celebrationBrandingEngine';
import {
  CURATED_STUDIO_GALLERY_ASSETS,
  uploadStudioImage,
  isSafeStudioMediaUrl,
} from '../services/cloudinary';
import {
  WEBSITE_MUSIC_TRACKS,
  websiteMusicController,
} from '../utils/websiteMusicEngine';
import { normalizeCoupleSlug } from '../utils/slugEngine';
import {
  SUPPORTED_CELEBRATION_TIMEZONES,
  isChildRelatedCelebration,
  type SupportedLanguageCode,
} from '../utils/phase5EngagementEngine';
import type { DashboardSectionId } from './CoupleDashboard';

export type CanonicalStudioSectionId =
  | 'general'
  | 'themes'
  | 'identity'
  | 'itinerary'
  | 'location'
  | 'our_moments'
  | 'photo_gallery'
  | 'gift_wishlist'
  | 'website_sections'
  | 'publish';

export type StudioToolTabId =
  | CanonicalStudioSectionId
  | 'colours'
  | 'fonts'
  | 'cover'
  | 'backgrounds'
  | 'sections'
  | 'animations'
  | 'music'
  | 'card_sync'
  | 'privacy';

type AppearanceSubTabId =
  | 'auto_designs'
  | 'themes'
  | 'hero'
  | 'palette'
  | 'typography'
  | 'cover'
  | 'backdrop';

function normalizeStudioToolId(tool?: StudioToolTabId): CanonicalStudioSectionId {
  switch (tool) {
    case 'themes':
    case 'colours':
    case 'fonts':
    case 'cover':
    case 'backgrounds':
    case 'animations':
      return 'themes';
    case 'sections':
    case 'music':
    case 'website_sections':
      return 'website_sections';
    case 'card_sync':
    case 'privacy':
    case 'publish':
      return 'publish';
    case 'identity':
    case 'itinerary':
    case 'location':
    case 'our_moments':
    case 'photo_gallery':
    case 'gift_wishlist':
    case 'general':
      return tool;
    default:
      return 'general';
  }
}

function resolveInitialAppearanceSubTab(tool?: StudioToolTabId): AppearanceSubTabId {
  if (tool === 'colours') return 'palette';
  if (tool === 'fonts') return 'typography';
  if (tool === 'cover') return 'cover';
  if (tool === 'backgrounds' || tool === 'animations') return 'backdrop';
  return 'auto_designs';
}

const STUDIO_TOOL_ITEMS: Array<{
  id: CanonicalStudioSectionId;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'general', label: '1. General Details', shortLabel: 'General Details', icon: Sliders },
  { id: 'themes', label: '2. Theme & Appearance', shortLabel: 'Theme & Design', icon: Palette },
  { id: 'identity', label: '3. Website Identity', shortLabel: 'Website Identity', icon: Crown },
  { id: 'itinerary', label: '4. Itinerary', shortLabel: 'Itinerary', icon: Calendar },
  { id: 'location', label: '5. Location', shortLabel: 'Location', icon: MapPin },
  { id: 'our_moments', label: '6. Our Moments', shortLabel: 'Our Moments', icon: Heart },
  { id: 'photo_gallery', label: '7. Photo Gallery', shortLabel: 'Photo Gallery', icon: ImageIcon },
  { id: 'gift_wishlist', label: '8. Gift Wishlist', shortLabel: 'Gift Wishlist', icon: Gift },
  { id: 'website_sections', label: '9. Website Sections', shortLabel: 'Sections', icon: LayoutGrid },
  { id: 'publish', label: '10. Preview & Publish', shortLabel: 'Preview & Publish', icon: CheckCircle2 },
];

interface StudioDraftSnapshot {
  partnerOne: string;
  partnerTwo: string;
  weddingDate: string;
  city: string;
  venue: string;
  slug: string;
  celebrationCategory: CelebrationCategorySlug;
  welcomeNote: string;
  thankYouNote: string;
  storyExcerpt: string;
  fullStory: string;
  heroImage: string;
  coupleImage: string;
  themeId: string;
  themeConfig: TenantThemeConfig;
  privacy: TenantPrivacySettings;
  events: WeddingEventItem[];
  milestones: RelationshipMilestone[];
  gallery: GalleryPhoto[];
}

function buildInitialSnapshot(
  source: DemoWeddingData,
  themesCatalog: WeddingThemeSpec[]
): StudioDraftSnapshot {
  const { theme, config } = buildResolvedWebsiteStudioConfig(source, themesCatalog);
  return {
    partnerOne: source.partnerOne || '',
    partnerTwo: source.partnerTwo || '',
    weddingDate: source.weddingDate || '',
    city: source.city || '',
    venue: source.venue || '',
    slug: source.slug || '',
    celebrationCategory: (source.celebrationCategory || 'wedding') as CelebrationCategorySlug,
    welcomeNote: source.welcomeNote || '',
    thankYouNote: source.thankYouNote || '',
    storyExcerpt: source.storyExcerpt || '',
    fullStory: source.fullStory || '',
    heroImage: source.heroImage || theme.previewImage,
    coupleImage: source.coupleImage || source.heroImage || theme.previewImage,
    themeId: theme.id,
    themeConfig: config,
    privacy: {
      visibility: source.privacy?.visibility || 'public',
      hideVenue: Boolean(source.privacy?.hideVenue),
      hideTargetAmounts: Boolean(source.privacy?.hideTargetAmounts),
      hideContributionProgress: Boolean(source.privacy?.hideContributionProgress),
      hideContributorNamesPublicly: Boolean(source.privacy?.hideContributorNamesPublicly),
      disableGuestbook: Boolean(source.privacy?.disableGuestbook),
      guestbookModerationEnabled: Boolean(source.privacy?.guestbookModerationEnabled),
      deletionRequested: Boolean(source.privacy?.deletionRequested),
      deletionRequestedAt: source.privacy?.deletionRequestedAt,
    },
    events: Array.isArray(source.events) ? source.events.map((ev) => ({ ...ev })) : [],
    milestones: Array.isArray(source.milestones)
      ? source.milestones.map((ms) => ({ ...ms }))
      : [],
    gallery: Array.isArray(source.gallery)
      ? [...source.gallery].sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0))
      : [],
  };
}

interface WebsiteCustomisationStudioProps {
  initialTool?: StudioToolTabId;
  onOpenPublicWeddingPage: (slug: string) => void;
  onNavigateDashboardSection: (section: DashboardSectionId) => void;
  onNavigatePricing?: () => void;
  onNotify: (message: string) => void;
}

export const WebsiteCustomisationStudio: React.FC<WebsiteCustomisationStudioProps> = ({
  initialTool = 'general',
  onOpenPublicWeddingPage,
  onNavigateDashboardSection,
  onNavigatePricing,
  onNotify,
}) => {
  const {
    activeWedding,
    activeDraft,
    activeMembership,
    membershipPlans,
    addOnPackages,
    upgradePolicy,
    managedThemes,
    activeCoupleCards,
    activeSecureQrState,
    checkSlugAvailability,
    saveDraftChanges,
    discardDraftChanges,
    publishWeddingChanges,
    setPublicationStatus,
    updatePrivacySettings,
    addCelebrationMemory,
    moderateCelebrationMemory,
    deleteCelebrationMemory,
    syncWebsiteThemeToCoupleCards,
    addWishlistGoal,
    updateWishlistGoal,
    deleteWishlistGoal,
    purchaseHeroDesignAddOnTestMode,
  } = useTenant();

  const entitlements = useMemo(
    () =>
      evaluateWebsiteStudioEntitlements(
        activeMembership,
        membershipPlans,
        activeWedding.id
      ),
    [activeMembership, membershipPlans, activeWedding.id]
  );

  const enabledThemes = useMemo(
    () =>
      (managedThemes.length > 0 ? managedThemes : ALL_WEBSITE_THEMES)
        .filter((t) => t.isEnabled !== false)
        .sort((a, b) => (a.orderIndex ?? 99) - (b.orderIndex ?? 99)),
    [managedThemes]
  );

  const [activeTool, setActiveTool] = useState<CanonicalStudioSectionId>(() =>
    normalizeStudioToolId(initialTool)
  );
  const [appearanceSubTab, setAppearanceSubTab] = useState<AppearanceSubTabId>(() =>
    resolveInitialAppearanceSubTab(initialTool)
  );
  const [studioMode, setStudioMode] = useState<StudioEditingMode>(() =>
    activeDraft.themeConfig?.creativeStudio?.lastEditedMode === 'creative_studio'
      ? 'manual'
      : getSavedPreferredStudioMode('template')
  );
  const [pendingTemplateSwitch, setPendingTemplateSwitch] = useState<WeddingThemeSpec | null>(null);
  const [pendingDesignPreset, setPendingDesignPreset] = useState<WebsiteDesignPresetSpec | null>(null);
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [previewMode, setPreviewMode] = useState<'draft' | 'published'>('draft');
  const [themeFilter, setThemeFilter] = useState<
    'all' | 'standard' | 'premium' | 'exclusive' | 'recommended'
  >('all');
  const [presetTierFilter, setPresetTierFilter] = useState<
    'all' | 'shubh' | 'samriddhi' | 'saubhagya' | 'utsav' | 'maharaja' | 'rajsi' | 'shahi'
  >('all');

  // Snapshot state + session undo/redo stacks
  const [snapshot, setSnapshot] = useState<StudioDraftSnapshot>(() =>
    buildInitialSnapshot(activeDraft, managedThemes)
  );
  const [undoStack, setUndoStack] = useState<StudioDraftSnapshot[]>([]);
  const [redoStack, setRedoStack] = useState<StudioDraftSnapshot[]>([]);
  const [hasUnsavedStudioChanges, setHasUnsavedStudioChanges] = useState(false);
  const [slugChangeConfirmed, setSlugChangeConfirmed] = useState(false);

  // Drag & drop state for sections
  const [draggedSectionId, setDraggedSectionId] = useState<WebsiteSectionId | null>(null);

  // Upgrade Advisor modal
  const [upgradeModal, setUpgradeModal] = useState<WebsiteUpgradeRecommendation | null>(null);
  const [publishUpgradeOpen, setPublishUpgradeOpen] = useState(false);
  const [publishUpgradeReason, setPublishUpgradeReason] = useState<string | undefined>(undefined);

  // Upload feedback state
  const [uploadingSlot, setUploadingSlot] = useState<
    'hero' | 'couple' | 'background' | 'memory' | 'logo' | 'gallery' | null
  >(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const heroInputRef = useRef<HTMLInputElement>(null);
  const coupleInputRef = useRef<HTMLInputElement>(null);
  const bgInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  // Inline editors for Itinerary, Our Moments, Photo Gallery, and Gift Wishlist
  const [newEventTitle, setNewEventTitle] = useState('');
  const [newEventDate, setNewEventDate] = useState('');
  const [newEventTime, setNewEventTime] = useState('');
  const [newEventVenue, setNewEventVenue] = useState('');
  const [newEventDressCode, setNewEventDressCode] = useState('');

  const [newMilestoneYear, setNewMilestoneYear] = useState('');
  const [newMilestoneTitle, setNewMilestoneTitle] = useState('');
  const [newMilestoneDescription, setNewMilestoneDescription] = useState('');

  const [newGalleryUrl, setNewGalleryUrl] = useState<string>(
    CURATED_STUDIO_GALLERY_ASSETS[0]?.url || SHAGUNLY_IMAGES.demoCouple
  );
  const [newGalleryTag, setNewGalleryTag] = useState('Ceremony');
  const [newGalleryCaption, setNewGalleryCaption] = useState('');

  const [newWishTitle, setNewWishTitle] = useState('');
  const [newWishCategory, setNewWishCategory] = useState<string>(
    WISHLIST_CATEGORIES[0] || 'Honeymoon & Travel'
  );
  const [newWishTarget, setNewWishTarget] = useState<number>(25000);
  const [newWishDescription, setNewWishDescription] = useState('');

  // Music test-playback inside studio
  const [isTestingMusic, setIsTestingMusic] = useState(false);

  // Memories form inside Sections panel
  const [memoryTitle, setMemoryTitle] = useState('');
  const [memoryDateLabel, setMemoryDateLabel] = useState('');
  const [memoryStory, setMemoryStory] = useState('');
  const [memoryAuthor, setMemoryAuthor] = useState('');
  const [memoryImageUrl, setMemoryImageUrl] = useState<string>(
    CURATED_STUDIO_GALLERY_ASSETS[0]?.url || ''
  );

  // Animation preview key
  const [animationTriggerKey, setAnimationTriggerKey] = useState(0);
  const [isFullScreenPreviewOpen, setIsFullScreenPreviewOpen] = useState(false);
  const studioControlScrollRef = useRef<HTMLDivElement | null>(null);
  const savedStudioScrollTopRef = useRef<number>(0);
  const savedWindowScrollYRef = useRef<number>(0);

  const handleOpenStudioFullScreenPreview = () => {
    if (studioControlScrollRef.current) {
      savedStudioScrollTopRef.current = studioControlScrollRef.current.scrollTop;
    }
    if (typeof window !== 'undefined') {
      savedWindowScrollYRef.current = window.scrollY;
    }
    setIsFullScreenPreviewOpen(true);
  };

  const handleCloseStudioFullScreenPreview = () => {
    setIsFullScreenPreviewOpen(false);
    requestAnimationFrame(() => {
      if (studioControlScrollRef.current) {
        studioControlScrollRef.current.scrollTop = savedStudioScrollTopRef.current;
      }
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: savedWindowScrollYRef.current, behavior: 'auto' });
      }
    });
  };

  // Reset studio state when switching active celebration
  useEffect(() => {
    setSnapshot(buildInitialSnapshot(activeDraft, managedThemes));
    setUndoStack([]);
    setRedoStack([]);
    setHasUnsavedStudioChanges(false);
    setSlugChangeConfirmed(false);
    setPreviewMode('draft');
  }, [activeWedding.id, activeDraft.id]);

  // Stop test music on unmount
  useEffect(() => {
    return () => {
      websiteMusicController.stop();
    };
  }, []);

  // Sync initialTool prop if Dashboard navigates directly into a studio section
  useEffect(() => {
    setActiveTool(normalizeStudioToolId(initialTool));
    if (
      initialTool === 'themes' ||
      initialTool === 'colours' ||
      initialTool === 'fonts' ||
      initialTool === 'cover' ||
      initialTool === 'backgrounds' ||
      initialTool === 'animations'
    ) {
      setAppearanceSubTab(resolveInitialAppearanceSubTab(initialTool));
    }
  }, [initialTool]);

  const activeCategoryProfile = useMemo(
    () => getCelebrationProfile(snapshot.celebrationCategory),
    [snapshot.celebrationCategory]
  );

  const isDualHonoree = activeCategoryProfile.hasSecondHonoree;

  const commitSnapshotUpdate = (
    updater: (prev: StudioDraftSnapshot) => StudioDraftSnapshot
  ) => {
    if (entitlements.isReadOnlyExpired) {
      onNotify(
        'Your membership validity has expired. Renew or extend validity to edit and publish.'
      );
      return;
    }
    setSnapshot((prev) => {
      const next = updater(prev);
      setUndoStack((u) => [...u.slice(-29), prev]);
      setRedoStack([]);
      setHasUnsavedStudioChanges(true);
      setPreviewMode('draft');
      return next;
    });
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setUndoStack((u) => u.slice(0, -1));
    setRedoStack((r) => [snapshot, ...r]);
    setSnapshot(prev);
    setHasUnsavedStudioChanges(true);
    onNotify('Undid last Studio change.');
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[0];
    setRedoStack((r) => r.slice(1));
    setUndoStack((u) => [...u, snapshot]);
    setSnapshot(next);
    setHasUnsavedStudioChanges(true);
    onNotify('Redid Studio change.');
  };

  const openSmartUpgradeModal = (
    featureLabel: string,
    requiredTierOrder: number,
    linkedAddOnId?: string
  ) => {
    const rec = evaluateWebsiteFeatureUpgradeRecommendation({
      featureLabel,
      requiredTierOrder,
      linkedAddOnId,
      currentMembership: activeMembership,
      plans: membershipPlans,
      addOns: addOnPackages,
      upgradePolicy,
    });
    if (rec) {
      setUpgradeModal(rec);
    }
  };

  // Theme lock helper based on tier index & Shahi exclusive flag
  const isThemeLockedForMembership = (theme: WeddingThemeSpec, indexInOrderedCatalog: number): boolean => {
    const minTier = theme.minTierOrder ?? 0;
    const isExclusive = theme.tierCategory === 'exclusive' || minTier >= 6;
    if (isExclusive) {
      return !entitlements.canUseExclusiveShahiThemes;
    }
    if (entitlements.tierOrder >= minTier && indexInOrderedCatalog < entitlements.unlockedThemesLimit) {
      return false;
    }
    if (indexInOrderedCatalog < entitlements.unlockedThemesLimit && entitlements.tierOrder >= minTier) {
      return false;
    }
    return entitlements.tierOrder < minTier || indexInOrderedCatalog >= entitlements.unlockedThemesLimit;
  };

  const applyThemeWithCustomisationPolicy = (
    theme: WeddingThemeSpec,
    keepCustomisations: boolean
  ) => {
    const isLocked = isThemeLockedForMembership(
      theme,
      Math.max(0, enabledThemes.findIndex((t) => t.id === theme.id))
    );
    commitSnapshotUpdate((prev) => ({
      ...prev,
      themeId: theme.id,
      themeConfig: {
        ...prev.themeConfig,
        themeId: theme.id,
        themeVersionLocked: theme.version ?? 1,
        primaryColor: theme.primaryColor,
        accentColor: theme.accentColor,
        secondaryAccentColor: theme.secondaryAccentColor || theme.accentColor,
        canvasBg: theme.canvasBg,
        textColor: theme.textColor || '#1C1412',
        borderColor: theme.borderColor || '#E5D3B3',
        coverLayout: theme.defaultCoverLayout,
        fontPairing: theme.defaultFontPairing,
        animationId: theme.defaultAnimationId || 'soft-reveal',
        animationsEnabled: true,
        backgroundConfig: {
          ...prev.themeConfig.backgroundConfig,
          styleType: 'pattern',
          presetId: theme.defaultBackgroundPreset || 'clean-ivory',
          overlayColor: theme.canvasBg,
        },
        creativeStudio: keepCustomisations
          ? normalizeCreativeStudioConfig(prev.themeConfig.creativeStudio)
          : {
              ...DEFAULT_CREATIVE_STUDIO_CONFIG,
              lastEditedMode: studioMode === 'manual' ? 'creative_studio' : 'quick_builder',
            },
      },
    }));
    setAnimationTriggerKey((k) => k + 1);
    onNotify(
      isLocked
        ? `Previewing "${theme.name}" in private draft (${theme.tierCategory === 'exclusive' ? 'Shahi Exclusive' : 'Premium'} · upgrade before publishing).`
        : keepCustomisations
        ? `Applied "${theme.name}" template while preserving your manual customisations.`
        : `Reset design cleanly to "${theme.name}" template defaults.`
    );
  };

  const applyDesignPresetWithCustomisationPolicy = (
    preset: WebsiteDesignPresetSpec,
    keepCustomisations: boolean
  ) => {
    const mappedButtonStyle: TenantThemeConfig['buttonStyle'] =
      preset.buttonStyle === 'pill' ? 'soft-pill' : preset.buttonStyle;
    const mappedCardStyle: TenantThemeConfig['cardStyle'] =
      preset.cardStyle === 'heritage-border'
        ? 'bordered'
        : preset.cardStyle === 'minimal-flat'
        ? 'soft-tinted'
        : 'elevated';
    const mappedSpacing: TenantThemeConfig['sectionSpacing'] =
      preset.sectionSpacing === 'compact' ? 'cozy' : preset.sectionSpacing;

    commitSnapshotUpdate((prev) => {
      const sectionOrderMap = new Map<WebsiteSectionId, number>();
      preset.sectionOrder.forEach((secId, idx) => sectionOrderMap.set(secId, idx));
      const nextSections = [...(prev.themeConfig.sections || [])]
        .map((sec) => ({
          ...sec,
          orderIndex: sectionOrderMap.has(sec.id)
            ? sectionOrderMap.get(sec.id)!
            : sec.orderIndex + 20,
        }))
        .sort((a, b) => a.orderIndex - b.orderIndex)
        .map((sec, idx) => ({ ...sec, orderIndex: idx }));

      return {
        ...prev,
        themeId: preset.recommendedThemeId,
        themeConfig: {
          ...prev.themeConfig,
          themeId: preset.recommendedThemeId,
          designPresetId: preset.id,
          compositionType: preset.compositionType,
          websiteLayout: preset.websiteLayout as WebsiteLayoutStyleId,
          heroDesignId: preset.heroDesignId,
          heroPhotoFrameId: preset.heroPhotoFrameId,
          heroDividerId: preset.heroDividerId,
          heroPhotoPlacement: preset.heroPhotoPlacement,
          heroImageWidthMode: preset.heroImageWidthMode,
          heroDecorIntensity: preset.heroDecorIntensity,
          coverLayout: preset.coverLayout,
          primaryColor: preset.palette.primaryColor,
          accentColor: preset.palette.accentColor,
          secondaryAccentColor: preset.palette.secondaryAccentColor,
          canvasBg: preset.palette.canvasBg,
          textColor: preset.palette.textColor,
          borderColor: preset.palette.borderColor,
          fontPairing: preset.fontPairing,
          fontScale: preset.fontScale,
          buttonStyle: mappedButtonStyle,
          cardStyle: mappedCardStyle,
          sectionSpacing: mappedSpacing,
          navStyle: preset.navStyle,
          countdownStyle: preset.countdownStyle,
          footerVariant: preset.footerVariant,
          animationId: preset.animationId,
          animationsEnabled: preset.animationId !== 'none',
          backgroundConfig: {
            ...prev.themeConfig.backgroundConfig,
            styleType: preset.backgroundConfig.styleType || 'solid',
            presetId: preset.backgroundConfig.presetId || 'clean-ivory',
            gradientCss: preset.backgroundConfig.gradientCss,
            patternScalePct: preset.backgroundConfig.patternScalePct ?? 100,
            backgroundPosition: preset.backgroundConfig.backgroundPosition || 'center',
            opacityPct: preset.backgroundConfig.opacityPct ?? 100,
            overlayColor: preset.palette.canvasBg,
          },
          sections: nextSections,
          creativeStudio: keepCustomisations
            ? {
                ...normalizeCreativeStudioConfig(prev.themeConfig.creativeStudio),
                canvasState: 'designed',
                designPresetId: preset.id,
                compositionType: preset.compositionType,
                isBlankCanvas: false,
              }
            : {
                ...DEFAULT_CREATIVE_STUDIO_CONFIG,
                canvasState: 'designed',
                designPresetId: preset.id,
                compositionType: preset.compositionType,
                isBlankCanvas: false,
                manualStartOption: 'auto_design',
                lastEditedMode: studioMode === 'manual' ? 'creative_studio' : 'quick_builder',
              },
        },
      };
    });
    setAnimationTriggerKey((k) => k + 1);
    onNotify(
      keepCustomisations
        ? `Applied "${preset.name}" complete website design (${preset.compositionLabel}) while keeping manual edits.`
        : `Applied "${preset.name}" complete Auto Design (${preset.compositionLabel}).`
    );
  };

  const handleSelectDesignPreset = (preset: WebsiteDesignPresetSpec) => {
    if (
      preset.id !== snapshot.themeConfig.designPresetId &&
      hasManualCustomisations(snapshot.themeConfig.creativeStudio)
    ) {
      setPendingDesignPreset(preset);
      return;
    }
    applyDesignPresetWithCustomisationPolicy(preset, false);
  };

  const handleSelectTheme = (theme: WeddingThemeSpec, _indexInOrderedCatalog: number) => {
    if (
      theme.id !== snapshot.themeId &&
      hasManualCustomisations(snapshot.themeConfig.creativeStudio)
    ) {
      setPendingTemplateSwitch(theme);
      return;
    }
    applyThemeWithCustomisationPolicy(theme, true);
  };

  const handleResetThemeToDefault = () => {
    const targetTheme =
      enabledThemes.find((t) => t.id === snapshot.themeId) || enabledThemes[0];
    if (!targetTheme) return;
    commitSnapshotUpdate((prev) => ({
      ...prev,
      themeId: targetTheme.id,
      themeConfig: {
        ...prev.themeConfig,
        primaryColor: targetTheme.primaryColor,
        accentColor: targetTheme.accentColor,
        secondaryAccentColor: targetTheme.secondaryAccentColor || targetTheme.accentColor,
        canvasBg: targetTheme.canvasBg,
        textColor: targetTheme.textColor || '#1C1412',
        borderColor: targetTheme.borderColor || '#E5D3B3',
        coverLayout: targetTheme.defaultCoverLayout,
        fontPairing: targetTheme.defaultFontPairing,
        buttonStyle: 'rounded',
        cardStyle: 'elevated',
        sectionSpacing: 'balanced',
        animationsEnabled: true,
        animationId: targetTheme.defaultAnimationId || 'soft-reveal',
        backgroundConfig: {
          styleType: 'pattern',
          presetId: targetTheme.defaultBackgroundPreset || 'clean-ivory',
          customImageUrl: '',
          customImageBrightnessPct: 18,
          overlayColor: targetTheme.canvasBg,
        },
        creativeStudio: {
          ...DEFAULT_CREATIVE_STUDIO_CONFIG,
          lastEditedMode: studioMode === 'manual' ? 'creative_studio' : 'quick_builder',
        },
      },
    }));
    setAnimationTriggerKey((k) => k + 1);
    onNotify(`Reset visual styles to "${targetTheme.name}" defaults.`);
  };

  const slugCheck = checkSlugAvailability(
    snapshot.slug,
    activeWedding.id,
    snapshot.partnerOne,
    snapshot.partnerTwo,
    snapshot.weddingDate
  );

  const isSlugModifiedFromPublished =
    normalizeCoupleSlug(snapshot.slug) !== normalizeCoupleSlug(activeWedding.slug);

  const buildSanitizedWeddingChanges = (): Partial<DemoWeddingData> => {
    const cleanOne = sanitizeStudioCopy(snapshot.partnerOne, 80) || 'Host';
    const cleanTwo = isDualHonoree
      ? sanitizeStudioCopy(snapshot.partnerTwo, 80)
      : '';
    const firstWordOne = cleanOne.split(/\s+/)[0] || cleanOne;
    const firstWordTwo = cleanTwo ? cleanTwo.split(/\s+/)[0] || cleanTwo : '';
    const coupleNames =
      isDualHonoree && firstWordTwo ? `${firstWordOne} & ${firstWordTwo}` : cleanOne;

    return {
      partnerOne: cleanOne,
      partnerTwo: cleanTwo,
      coupleNames,
      weddingDate: sanitizeStudioCopy(snapshot.weddingDate, 80),
      city: sanitizeStudioCopy(snapshot.city, 80),
      venue: sanitizeStudioCopy(snapshot.venue, 140),
      slug: slugCheck.normalizedSlug || activeWedding.slug,
      celebrationCategory: snapshot.celebrationCategory,
      welcomeNote: sanitizeStudioCopy(snapshot.welcomeNote, 600),
      thankYouNote: sanitizeStudioCopy(snapshot.thankYouNote, 500),
      storyExcerpt: sanitizeStudioCopy(snapshot.storyExcerpt, 280),
      fullStory: sanitizeStudioCopy(snapshot.fullStory, 1600),
      heroImage: sanitizeStudioUrl(snapshot.heroImage, activeWedding.heroImage),
      coupleImage: sanitizeStudioUrl(snapshot.coupleImage, activeWedding.coupleImage),
      themeId: snapshot.themeId,
      themeConfig: {
        ...snapshot.themeConfig,
        websiteLayout: resolveEffectiveWebsiteLayout(snapshot.themeConfig),
        websiteIdentity: normalizeWebsiteIdentityConfig(snapshot.themeConfig.websiteIdentity),
        wishlistAppearance: normalizeWishlistAppearanceConfig(snapshot.themeConfig.wishlistAppearance),
        creativeStudio: normalizeCreativeStudioConfig(snapshot.themeConfig.creativeStudio),
        sections: (snapshot.themeConfig.sections || []).map((s) => ({
          ...s,
          safeIconId: sanitizeTileIconId(s.safeIconId, s.safeIconId || 'sparkles'),
          customHeading: sanitizeStudioCopy(s.customHeading, 90),
          customSubtitle: sanitizeStudioCopy(s.customSubtitle, 160),
        })),
        rsvpSectionTitle: sanitizeStudioCopy(snapshot.themeConfig.rsvpSectionTitle, 90),
        rsvpButtonLabel: sanitizeStudioCopy(snapshot.themeConfig.rsvpButtonLabel, 50),
        venueDirectionsNote: sanitizeStudioCopy(
          snapshot.themeConfig.venueDirectionsNote,
          240
        ),
        venueMapQuery: sanitizeStudioCopy(snapshot.themeConfig.venueMapQuery, 160),
      },
      events: snapshot.events.map((ev) => ({
        id: ev.id,
        title: sanitizeStudioCopy(ev.title, 80) || 'Ceremony',
        date: sanitizeStudioCopy(ev.date, 60),
        time: sanitizeStudioCopy(ev.time, 40),
        venue: sanitizeStudioCopy(ev.venue, 140),
        dressCode: sanitizeStudioCopy(ev.dressCode || '', 80) || 'Festive Attire',
        description: sanitizeStudioCopy(ev.description || '', 240),
      })),
      milestones: snapshot.milestones.map((ms) => ({
        id: ms.id,
        year: sanitizeStudioCopy(ms.year, 40) || 'Moment',
        title: sanitizeStudioCopy(ms.title, 90) || 'Cherished Milestone',
        description: sanitizeStudioCopy(ms.description, 320),
      })),
      gallery: snapshot.gallery.map((ph, idx) => ({
        id: ph.id,
        url: sanitizeStudioUrl(ph.url, SHAGUNLY_IMAGES.demoCouple),
        caption: sanitizeStudioCopy(ph.caption, 140),
        eventTag: sanitizeStudioCopy(ph.eventTag, 60) || 'Celebration',
        orderIndex: idx,
      })),
      privacy: snapshot.privacy,
    };
  };

  const handleSaveDraft = () => {
    if (!activeWedding.id) return;
    if (entitlements.isReadOnlyExpired) {
      onNotify(
        'Membership expired: Draft edits cannot be saved until validity is renewed.'
      );
      return;
    }
    const payload = buildSanitizedWeddingChanges();
    saveDraftChanges(activeWedding.id, payload);
    setHasUnsavedStudioChanges(false);
    onNotify(
      `Saved private draft for /w/${activeWedding.slug}. Your live public page was NOT modified.`
    );
  };

  const handlePublishChanges = () => {
    if (!activeWedding.id) return;
    if (entitlements.isReadOnlyExpired) {
      onNotify('Membership expired: Publishing is disabled until validity is renewed.');
      return;
    }
    if (
      isSlugModifiedFromPublished &&
      activeWedding.publicationStatus === 'published' &&
      !slugChangeConfirmed
    ) {
      onNotify(
        'Please confirm the published URL change warning checkbox in General & Occasion before changing a live link.'
      );
      setActiveTool('general');
      return;
    }
    const payload = buildSanitizedWeddingChanges();
    const res = publishWeddingChanges(activeWedding.id, payload);
    if (!res.success) {
      if (res.requiresUpgrade) {
        saveDraftChanges(activeWedding.id, payload);
        setPublishUpgradeReason(res.error);
        setPublishUpgradeOpen(true);
      }
      onNotify(res.error || 'Could not publish changes.');
      return;
    }
    if (activeWedding.id) {
      updatePrivacySettings(activeWedding.id, snapshot.privacy);
    }
    setHasUnsavedStudioChanges(false);
    setSlugChangeConfirmed(false);
    onNotify(
      `Published Studio customisations live to /w/${res.wedding?.slug || activeWedding.slug}! (Re-publishing consumes 0 extra publication credits.)`
    );
  };

  const handleDiscardDraft = () => {
    if (!activeWedding.id) return;
    discardDraftChanges(activeWedding.id);
    setSnapshot(buildInitialSnapshot(activeWedding, managedThemes));
    setUndoStack([]);
    setRedoStack([]);
    setHasUnsavedStudioChanges(false);
    onNotify('Discarded draft changes and reverted Studio to published website.');
  };

  // Studio image upload handler (Cloudinary signed with fallback)
  const handleFileUpload = async (
    file: File | undefined,
    slot: 'hero' | 'couple' | 'background' | 'memory' | 'logo' | 'gallery'
  ) => {
    if (!file) return;
    setUploadingSlot(slot);
    setUploadNotice(null);
    const categoryMap = {
      hero: 'hero',
      couple: 'portrait',
      background: 'background',
      memory: 'memories',
      logo: 'portrait',
      gallery: 'gallery',
    } as const;
    try {
      const result = await uploadStudioImage({
        fileOrUrl: file,
        weddingId: activeWedding.id || 'tenant',
        category: categoryMap[slot],
      });
      setUploadingSlot(null);
      const notice =
        result.message ||
        (result.provider === 'cloudinary-signed'
          ? 'Uploaded via signed ShagunShri Cloudinary CDN.'
          : 'Validated photograph and applied curated ShagunShri CDN asset.');
      setUploadNotice(notice);
      if (slot === 'hero') {
        commitSnapshotUpdate((prev) => ({ ...prev, heroImage: result.url }));
      } else if (slot === 'couple') {
        commitSnapshotUpdate((prev) => ({ ...prev, coupleImage: result.url }));
      } else if (slot === 'logo') {
        commitSnapshotUpdate((prev) => ({
          ...prev,
          themeConfig: {
            ...prev.themeConfig,
            websiteIdentity: {
              ...normalizeWebsiteIdentityConfig(prev.themeConfig.websiteIdentity),
              headerMode: 'custom_logo',
              customLogoUrl: result.url,
            },
          },
        }));
      } else if (slot === 'background') {
        commitSnapshotUpdate((prev) => ({
          ...prev,
          themeConfig: {
            ...prev.themeConfig,
            backgroundConfig: {
              ...(prev.themeConfig.backgroundConfig || {
                styleType: 'custom_image',
                presetId: 'clean-ivory',
              }),
              styleType: 'custom_image',
              customImageUrl: result.url,
            },
          },
        }));
      } else if (slot === 'memory') {
        setMemoryImageUrl(result.url);
      } else if (slot === 'gallery') {
        commitSnapshotUpdate((prev) => ({
          ...prev,
          gallery: [
            ...prev.gallery,
            {
              id: `gal-${Date.now().toString(36)}`,
              url: result.url,
              caption:
                sanitizeStudioCopy(newGalleryCaption, 140) ||
                `${prev.partnerOne || 'Celebration'} Moment`,
              eventTag: sanitizeStudioCopy(newGalleryTag, 60) || 'Ceremony',
              orderIndex: prev.gallery.length,
            },
          ],
        }));
        setNewGalleryCaption('');
      }
      onNotify(notice);
    } catch (err) {
      setUploadingSlot(null);
      const errMsg = err instanceof Error ? err.message : 'Upload rejected.';
      setUploadNotice(errMsg);
      onNotify(errMsg);
    }
  };

  // Section reordering & toggling helpers
  const sortedSections = useMemo(
    () =>
      [...(snapshot.themeConfig.sections || [])].sort(
        (a, b) => a.orderIndex - b.orderIndex
      ),
    [snapshot.themeConfig.sections]
  );

  const handleMoveSection = (sectionId: WebsiteSectionId, direction: 'up' | 'down') => {
    if (!entitlements.canReorderSections) {
      openSmartUpgradeModal('Drag & Reorder Website Sections', 3);
      return;
    }
    const idx = sortedSections.findIndex((s) => s.id === sectionId);
    if (idx < 0) return;
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= sortedSections.length) return;
    const next = [...sortedSections];
    const [removed] = next.splice(idx, 1);
    next.splice(swapIdx, 0, removed);
    const normalized = next.map((s, i) => ({ ...s, orderIndex: i }));
    commitSnapshotUpdate((prev) => ({
      ...prev,
      themeConfig: { ...prev.themeConfig, sections: normalized },
    }));
  };

  const handleDropSection = (targetId: WebsiteSectionId) => {
    if (!draggedSectionId || draggedSectionId === targetId) return;
    if (!entitlements.canReorderSections) {
      openSmartUpgradeModal('Drag & Reorder Website Sections', 3);
      setDraggedSectionId(null);
      return;
    }
    const fromIdx = sortedSections.findIndex((s) => s.id === draggedSectionId);
    const toIdx = sortedSections.findIndex((s) => s.id === targetId);
    if (fromIdx < 0 || toIdx < 0) return;
    const next = [...sortedSections];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    const normalized = next.map((s, i) => ({ ...s, orderIndex: i }));
    setDraggedSectionId(null);
    commitSnapshotUpdate((prev) => ({
      ...prev,
      themeConfig: { ...prev.themeConfig, sections: normalized },
    }));
  };

  // Build synthetic DemoWeddingData passed into live preview
  const studioPreviewWedding: DemoWeddingData = useMemo(() => {
    if (previewMode === 'published') {
      return activeWedding;
    }
    const baseChanges = buildSanitizedWeddingChanges();
    return {
      ...activeWedding,
      ...baseChanges,
      events: baseChanges.events ?? activeWedding.events,
      wishlist: activeWedding.wishlist,
      gallery: baseChanges.gallery ?? activeWedding.gallery,
      guestbook: activeWedding.guestbook,
      memories: activeWedding.memories,
      milestones: baseChanges.milestones ?? activeWedding.milestones,
    };
  }, [previewMode, activeWedding, snapshot, slugCheck.normalizedSlug, isDualHonoree]);

  // Filtered themes for panel
  const filteredThemesWithIndex = useMemo(() => {
    return enabledThemes
      .map((theme, idx) => ({ theme, idx }))
      .filter(({ theme }) => {
        if (themeFilter === 'standard') return theme.tierCategory === 'standard';
        if (themeFilter === 'premium') return theme.tierCategory === 'premium';
        if (themeFilter === 'exclusive') return theme.tierCategory === 'exclusive';
        if (themeFilter === 'recommended') {
          return (
            !theme.allowedCategories ||
            theme.allowedCategories.includes(snapshot.celebrationCategory)
          );
        }
        return true;
      });
  }, [enabledThemes, themeFilter, snapshot.celebrationCategory]);

  // Contrast checks for Colours tool
  const primaryContrast = getRelativeContrastRatio(
    snapshot.themeConfig.primaryColor || '#782F40',
    snapshot.themeConfig.canvasBg || '#FAF7F2'
  );
  const bodyContrast = getRelativeContrastRatio(
    snapshot.themeConfig.textColor || '#1C1412',
    snapshot.themeConfig.canvasBg || '#FAF7F2'
  );

  // Personalised Website Identity & Live Browser/WhatsApp Preview metadata
  const currentIdentity: WebsiteIdentityConfig = useMemo(
    () => normalizeWebsiteIdentityConfig(snapshot.themeConfig.websiteIdentity),
    [snapshot.themeConfig.websiteIdentity]
  );

  const activeThemeSpecForIdentity = useMemo(
    () =>
      enabledThemes.find((t) => t.id === snapshot.themeId) ||
      enabledThemes[0] ||
      ALL_WEBSITE_THEMES[0],
    [enabledThemes, snapshot.themeId]
  );

  const computedInitials = useMemo(
    () =>
      computeCelebrationInitials(
        snapshot.partnerOne,
        isDualHonoree ? snapshot.partnerTwo : '',
        currentIdentity.customInitials,
        studioPreviewWedding.coupleNames
      ),
    [
      snapshot.partnerOne,
      snapshot.partnerTwo,
      isDualHonoree,
      currentIdentity.customInitials,
      studioPreviewWedding.coupleNames,
    ]
  );

  const liveBrowserPreviewMeta = useMemo(
    () =>
      resolveCelebrationBrowserMetadata({
        coupleNames: studioPreviewWedding.coupleNames,
        partnerOne: snapshot.partnerOne,
        partnerTwo: isDualHonoree ? snapshot.partnerTwo : '',
        celebrationCategory: snapshot.celebrationCategory,
        celebrationTitle: snapshot.themeConfig.celebrationTitle,
        weddingDate: snapshot.weddingDate,
        city: snapshot.city,
        venue: snapshot.venue,
        welcomeNote: snapshot.welcomeNote,
        heroImage: snapshot.heroImage,
        slug: slugCheck.normalizedSlug || activeWedding.slug,
        routePrefix: activeCategoryProfile.slug === 'wedding' ? 'w' : 'c',
        visibility: snapshot.privacy.visibility,
        publicationStatus: activeWedding.publicationStatus,
        hideVenue: snapshot.privacy.hideVenue,
        themePrimaryColor:
          snapshot.themeConfig.primaryColor || activeThemeSpecForIdentity.primaryColor,
        themeAccentColor:
          snapshot.themeConfig.accentColor || activeThemeSpecForIdentity.accentColor,
        themeSurfaceBg: activeThemeSpecForIdentity.surfaceBg,
        isDarkTheme: activeThemeSpecForIdentity.isDarkTheme,
        websiteIdentity: currentIdentity,
        canUseCustomHeaderLogo: entitlements.canUseCustomHeaderLogo,
        canUseCoutureMonogramStyles: entitlements.canUseCoutureMonogramStyles,
      }),
    [
      studioPreviewWedding.coupleNames,
      snapshot,
      isDualHonoree,
      slugCheck.normalizedSlug,
      activeWedding.slug,
      activeWedding.publicationStatus,
      activeCategoryProfile.slug,
      activeThemeSpecForIdentity,
      currentIdentity,
      entitlements.canUseCustomHeaderLogo,
      entitlements.canUseCoutureMonogramStyles,
    ]
  );

  const updateIdentityConfig = (
    updater: (prev: WebsiteIdentityConfig) => WebsiteIdentityConfig
  ) => {
    commitSnapshotUpdate((prev) => ({
      ...prev,
      themeConfig: {
        ...prev.themeConfig,
        websiteIdentity: updater(normalizeWebsiteIdentityConfig(prev.themeConfig.websiteIdentity)),
      },
    }));
  };

  const handleSwitchStudioMode = (nextMode: StudioEditingMode) => {
    savePreferredStudioMode(nextMode);
    setStudioMode(nextMode);
    commitSnapshotUpdate((prev) => ({
      ...prev,
      themeConfig: {
        ...prev.themeConfig,
        creativeStudio: {
          ...normalizeCreativeStudioConfig(prev.themeConfig.creativeStudio),
          lastEditedMode: nextMode === 'manual' ? 'creative_studio' : 'quick_builder',
        },
      },
    }));
  };

  const manualWorkspaceDraft: WizardStudioDraft = useMemo(() => {
    const tSpec = activeThemeSpecForIdentity;
    const wishSec = (snapshot.themeConfig.sections || []).find((s) => s.id === 'wishlist');
    return {
      celebrationCategory: snapshot.celebrationCategory,
      celebrationTitle:
        snapshot.themeConfig.celebrationTitle || activeCategoryProfile.shortTag,
      email: '',
      partnerOne: snapshot.partnerOne,
      partnerTwo: isDualHonoree ? snapshot.partnerTwo : '',
      weddingDate: snapshot.weddingDate,
      weddingDateIso: '',
      celebrationTime: '7:00 PM Onwards',
      city: snapshot.city,
      customSlug: snapshot.slug,
      slugTouchedManually: true,
      selectedThemeId: snapshot.themeId,
      designPresetId: snapshot.themeConfig.designPresetId,
      compositionType: snapshot.themeConfig.compositionType,
      navStyle: snapshot.themeConfig.navStyle,
      countdownStyle: snapshot.themeConfig.countdownStyle,
      footerVariant: snapshot.themeConfig.footerVariant,
      heroImageWidthMode: snapshot.themeConfig.heroImageWidthMode,
      primaryColor: snapshot.themeConfig.primaryColor || tSpec.primaryColor,
      accentColor: snapshot.themeConfig.accentColor || tSpec.accentColor,
      secondaryAccentColor:
        snapshot.themeConfig.secondaryAccentColor ||
        tSpec.secondaryAccentColor ||
        tSpec.accentColor,
      canvasBg: snapshot.themeConfig.canvasBg || tSpec.canvasBg,
      websiteLayout: resolveEffectiveWebsiteLayout(snapshot.themeConfig),
      fontPairing: snapshot.themeConfig.fontPairing || tSpec.defaultFontPairing,
      fontScale: snapshot.themeConfig.fontScale || 'balanced',
      coverLayout: snapshot.themeConfig.coverLayout || tSpec.defaultCoverLayout,
      buttonStyle: snapshot.themeConfig.buttonStyle || 'rounded',
      cardStyle: snapshot.themeConfig.cardStyle || 'elevated',
      sectionSpacing: snapshot.themeConfig.sectionSpacing || 'balanced',
      animationsEnabled: snapshot.themeConfig.animationsEnabled ?? true,
      animationId: (snapshot.themeConfig.animationId ||
        tSpec.defaultAnimationId ||
        'soft-reveal') as WebsiteAnimationId,
      backgroundStyleType:
        snapshot.themeConfig.backgroundConfig?.styleType ||
        (snapshot.themeConfig.backgroundConfig?.customImageUrl ? 'custom_image' : 'solid'),
      backgroundPresetId: (snapshot.themeConfig.backgroundConfig?.presetId ||
        tSpec.defaultBackgroundPreset ||
        'clean-ivory') as WebsiteBackgroundPresetId,
      backgroundGradientCss: snapshot.themeConfig.backgroundConfig?.gradientCss,
      backgroundPatternScalePct:
        snapshot.themeConfig.backgroundConfig?.patternScalePct ?? 100,
      backgroundPosition:
        snapshot.themeConfig.backgroundConfig?.backgroundPosition || 'center',
      backgroundOpacityPct: snapshot.themeConfig.backgroundConfig?.opacityPct ?? 100,
      customBackgroundImageUrl:
        snapshot.themeConfig.backgroundConfig?.customImageUrl || '',
      musicEnabled: Boolean(snapshot.themeConfig.musicConfig?.enabled),
      musicTrackId: snapshot.themeConfig.musicConfig?.trackId || 'shehnai-morning',
      heroDesignId: snapshot.themeConfig.heroDesignId || 'classic-elegance',
      heroPhotoFrameId: snapshot.themeConfig.heroPhotoFrameId || 'royal-arch',
      heroDividerId: snapshot.themeConfig.heroDividerId || 'lotus-crest',
      heroTagline: snapshot.themeConfig.heroTagline || '',
      heroAnimatedDivider: Boolean(snapshot.themeConfig.heroAnimatedDivider),
      heroPhotoPlacement: snapshot.themeConfig.heroPhotoPlacement || 'auto',
      heroDecorIntensity: snapshot.themeConfig.heroDecorIntensity || 'balanced',
      heroImage: snapshot.heroImage,
      coupleImage: snapshot.coupleImage,
      heroImageTransform:
        snapshot.themeConfig.heroImageTransform || { ...DEFAULT_HERO_TRANSFORM },
      coupleImageTransform:
        snapshot.themeConfig.coupleImageTransform || { ...DEFAULT_COUPLE_TRANSFORM },
      welcomeNote: snapshot.welcomeNote,
      storyExcerpt: snapshot.storyExcerpt,
      fullStory: snapshot.fullStory,
      thankYouNote: snapshot.thankYouNote,
      milestones: snapshot.milestones,
      gallery: snapshot.gallery,
      sections: snapshot.themeConfig.sections || [],
      visibility: snapshot.privacy.visibility,
      hideVenue: snapshot.privacy.hideVenue,
      hideTargetAmounts: snapshot.privacy.hideTargetAmounts,
      hideContributionProgress: snapshot.privacy.hideContributionProgress,
      hideContributorNamesPublicly: snapshot.privacy.hideContributorNamesPublicly,
      disableGuestbook: snapshot.privacy.disableGuestbook,
      guestbookModerationEnabled: snapshot.privacy.guestbookModerationEnabled,
      hideShagunShriBranding: Boolean(snapshot.themeConfig.hideShagunShriBranding),
      websiteIdentity: currentIdentity,
      venue: snapshot.venue,
      venueDirectionsNote: snapshot.themeConfig.venueDirectionsNote || '',
      venueMapQuery: snapshot.themeConfig.venueMapQuery || '',
      events: snapshot.events,
      wishlistEnabled: wishSec ? wishSec.enabled : true,
      wishlistGoals: activeWedding.wishlist || [],
      wishlistAppearance: normalizeWishlistAppearanceConfig(
        snapshot.themeConfig.wishlistAppearance
      ),
      creativeStudio: normalizeCreativeStudioConfig(snapshot.themeConfig.creativeStudio),
    };
  }, [
    snapshot,
    activeWedding,
    activeCategoryProfile,
    activeThemeSpecForIdentity,
    isDualHonoree,
    currentIdentity,
  ]);

  const handleUpdateManualDraft = (
    updater: (prev: WizardStudioDraft) => WizardStudioDraft
  ) => {
    const next = updater(manualWorkspaceDraft);
    commitSnapshotUpdate((prev) => ({
      ...prev,
      partnerOne: next.partnerOne,
      partnerTwo: next.partnerTwo,
      weddingDate: next.weddingDate,
      city: next.city,
      venue: next.venue,
      slug: next.customSlug,
      celebrationCategory: next.celebrationCategory,
      welcomeNote: next.welcomeNote,
      thankYouNote: next.thankYouNote,
      storyExcerpt: next.storyExcerpt,
      fullStory: next.fullStory,
      heroImage: next.heroImage,
      coupleImage: next.coupleImage,
      events: next.events,
      milestones: next.milestones,
      gallery: next.gallery,
      themeId: next.selectedThemeId,
      privacy: {
        ...prev.privacy,
        visibility: next.visibility,
        hideVenue: next.hideVenue,
        hideTargetAmounts: next.hideTargetAmounts,
        hideContributionProgress: next.hideContributionProgress,
        hideContributorNamesPublicly: next.hideContributorNamesPublicly,
        disableGuestbook: next.disableGuestbook,
        guestbookModerationEnabled: next.guestbookModerationEnabled,
      },
      themeConfig: {
        ...prev.themeConfig,
        themeId: next.selectedThemeId,
        designPresetId: next.designPresetId,
        compositionType: next.compositionType as TenantThemeConfig['compositionType'],
        navStyle: next.navStyle as TenantThemeConfig['navStyle'],
        countdownStyle: next.countdownStyle as TenantThemeConfig['countdownStyle'],
        footerVariant: next.footerVariant as TenantThemeConfig['footerVariant'],
        heroImageWidthMode: next.heroImageWidthMode,
        celebrationTitle: next.celebrationTitle,
        primaryColor: next.primaryColor,
        accentColor: next.accentColor,
        secondaryAccentColor: next.secondaryAccentColor,
        canvasBg: next.canvasBg,
        websiteLayout: next.websiteLayout,
        fontPairing: next.fontPairing,
        fontScale: next.fontScale,
        coverLayout: next.coverLayout,
        buttonStyle: next.buttonStyle,
        cardStyle: next.cardStyle,
        sectionSpacing: next.sectionSpacing,
        animationsEnabled: next.animationsEnabled,
        animationId: next.animationId,
        musicConfig: {
          enabled: next.musicEnabled,
          trackId: next.musicTrackId,
          defaultPlaying: Boolean(prev.themeConfig.musicConfig?.defaultPlaying),
          volumePct: prev.themeConfig.musicConfig?.volumePct ?? 45,
        },
        heroDesignId: next.heroDesignId,
        heroPhotoFrameId: next.heroPhotoFrameId,
        heroDividerId: next.heroDividerId,
        heroTagline: next.heroTagline,
        heroAnimatedDivider: next.heroAnimatedDivider,
        heroPhotoPlacement: next.heroPhotoPlacement,
        heroDecorIntensity: next.heroDecorIntensity,
        heroImageTransform: next.heroImageTransform,
        coupleImageTransform: next.coupleImageTransform,
        hideShagunShriBranding: next.hideShagunShriBranding,
        websiteIdentity: next.websiteIdentity,
        wishlistAppearance: next.wishlistAppearance,
        venueDirectionsNote: next.venueDirectionsNote,
        venueMapQuery: next.venueMapQuery,
        backgroundConfig: {
          ...prev.themeConfig.backgroundConfig,
          styleType:
            next.backgroundStyleType ||
            (next.customBackgroundImageUrl
              ? 'custom_image'
              : next.backgroundPresetId === 'clean-ivory'
              ? 'solid'
              : 'pattern'),
          presetId: next.backgroundPresetId,
          gradientCss: next.backgroundGradientCss,
          patternScalePct: next.backgroundPatternScalePct ?? 100,
          backgroundPosition: next.backgroundPosition || 'center',
          opacityPct: next.backgroundOpacityPct ?? 100,
          customImageUrl: next.customBackgroundImageUrl,
          overlayColor: next.canvasBg,
        },
        sections: next.sections.map((sec) =>
          sec.id === 'wishlist' ? { ...sec, enabled: next.wishlistEnabled } : sec
        ),
        creativeStudio: normalizeCreativeStudioConfig(next.creativeStudio),
      },
    }));
  };

  return (
    <div className="space-y-4">
      {/* Persistent Top Segmented Editing Mode Switch: Template Mode | Manual Mode */}
      <div className="bg-white rounded-2xl border border-[#E4D5C3] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div
            role="tablist"
            aria-label="Website Studio Editing Mode"
            data-testid="studio-mode-switch"
            className="inline-flex items-center p-1 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={studioMode === 'template'}
              data-testid="studio-mode-template-btn"
              onClick={() => handleSwitchStudioMode('template')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                studioMode === 'template'
                  ? 'bg-[#782F40] text-white shadow-xs'
                  : 'text-[#262626]/75 hover:text-[#782F40]'
              }`}
            >
              <Palette className="w-3.5 h-3.5" />
              <span>Auto Mode</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={studioMode === 'manual'}
              data-testid="studio-mode-manual-btn"
              onClick={() => handleSwitchStudioMode('manual')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                studioMode === 'manual'
                  ? 'bg-[#782F40] text-white shadow-xs'
                  : 'text-[#262626]/75 hover:text-[#782F40]'
              }`}
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>Manual Mode</span>
            </button>
          </div>

          <span className="text-xs text-[#262626]/75">
            {studioMode === 'template'
              ? '30 complete ready-made website designs, header architectures, cover framing & backdrop controls.'
              : 'Visual canvas editor — drag, resize, layer, style elements, or start from a Blank Canvas.'}
          </span>
        </div>

        <div className="text-[11px] font-medium text-[#782F40]">
          Single shared draft · Switching modes preserves all edits
        </div>
      </div>

      {studioMode === 'manual' ? (
        <CreativeStudioWorkspace
          draft={manualWorkspaceDraft}
          previewWeddingData={studioPreviewWedding}
          activePlanId={activeMembership.planId}
          currentTierSlug={activeMembership.planId}
          currentTierDisplayName={entitlements.planName}
          displayHonorees={studioPreviewWedding.coupleNames}
          urlPrefix={activeCategoryProfile.slug === 'wedding' ? 'w' : 'c'}
          normalizedSlug={slugCheck.normalizedSlug || activeWedding.slug}
          draftSaveStatus={hasUnsavedStudioChanges ? 'unsaved' : 'saved'}
          isDirty={hasUnsavedStudioChanges || activeWedding.hasUnpublishedDraft}
          canUndo={undoStack.length > 0}
          canRedo={redoStack.length > 0}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onUpdateDraft={handleUpdateManualDraft}
          onApplyThemePreset={(themeId) => {
            const foundIdx = enabledThemes.findIndex((t) => t.id === themeId);
            if (foundIdx >= 0) {
              handleSelectTheme(enabledThemes[foundIdx], foundIdx);
            }
          }}
          onSaveDraft={handleSaveDraft}
          onSwitchToQuickBuilder={() => handleSwitchStudioMode('template')}
          onOpenFullScreenPreview={handleOpenStudioFullScreenPreview}
          onPublishWebsite={handlePublishChanges}
          onBackToDashboard={() => onNavigateDashboardSection('overview')}
        />
      ) : (
        <>
      {/* Studio Top Bar */}
      <div className="bg-white rounded-2xl border border-[#E4D5C3] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold text-[#782F40]">
                Website Customisation Studio · Auto Mode
              </span>
              <span className="text-[#262626]/40">·</span>
              <span className="font-semibold text-[#262626]">
                {activeWedding.coupleNames}
              </span>
              <span className="font-mono text-[#782F40] bg-[#FAF7F2] px-2 py-0.5 rounded border border-[#E4D5C3]">
                /w/{activeWedding.slug}
              </span>
              <span className="text-[#262626]/70">
                ({entitlements.planName} Plan · {entitlements.unlockedThemesLimit} Themes)
              </span>
            </div>
            <h2 className="font-serif-luxury text-2xl sm:text-3xl font-bold text-[#262626] mt-0.5">
              Design, Customise &amp; Preview Your Celebration Website
            </h2>
          </div>

          {/* Primary Studio Action Controls */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Viewport Switcher */}
            <div className="inline-flex items-center bg-[#FAF7F2] p-1 rounded-xl border border-[#E4D5C3]">
              {(
                [
                  { id: 'desktop', label: 'Desktop', icon: Monitor },
                  { id: 'tablet', label: 'Tablet', icon: Tablet },
                  { id: 'mobile', label: 'Mobile', icon: Smartphone },
                ] as const
              ).map((vp) => {
                const Icon = vp.icon;
                const active = viewport === vp.id;
                return (
                  <button
                    key={vp.id}
                    type="button"
                    onClick={() => setViewport(vp.id)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
                      active ? 'bg-[#782F40] text-white' : 'text-[#262626]/70 hover:text-[#782F40]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{vp.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Undo / Redo / Reset */}
            <div className="inline-flex items-center gap-1 bg-[#FAF7F2] p-1 rounded-xl border border-[#E4D5C3]">
              <button
                type="button"
                onClick={handleUndo}
                disabled={undoStack.length === 0}
                title="Undo"
                className="p-1.5 rounded-lg hover:bg-white disabled:opacity-35 cursor-pointer"
              >
                <Undo2 className="w-3.5 h-3.5 text-[#262626]" />
              </button>
              <button
                type="button"
                onClick={handleRedo}
                disabled={redoStack.length === 0}
                title="Redo"
                className="p-1.5 rounded-lg hover:bg-white disabled:opacity-35 cursor-pointer"
              >
                <Redo2 className="w-3.5 h-3.5 text-[#262626]" />
              </button>
              <button
                type="button"
                onClick={handleResetThemeToDefault}
                title="Reset Visuals to Theme Default"
                className="p-1.5 rounded-lg hover:bg-white cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#262626]" />
              </button>
            </div>

            {(hasUnsavedStudioChanges || activeWedding.hasUnpublishedDraft) && (
              <button
                type="button"
                onClick={handleDiscardDraft}
                className="px-3 py-2 rounded-lg bg-[#FAF7F2] hover:bg-red-50 border border-[#E4D5C3] text-xs font-semibold text-[#262626] cursor-pointer"
              >
                Discard Draft
              </button>
            )}

            <button
              type="button"
              onClick={handleOpenStudioFullScreenPreview}
              data-testid="studio-top-preview-website-btn"
              className="px-3.5 py-2 rounded-lg bg-[#FAF7F2] hover:bg-[#782F40] hover:text-white border border-[#782F40]/35 text-[#782F40] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Preview Website</span>
            </button>

            <button
              type="button"
              onClick={handleSaveDraft}
              disabled={entitlements.isReadOnlyExpired}
              className="px-3.5 py-2 rounded-lg bg-[#FAF7F2] hover:bg-[#E4D5C3]/40 border border-[#E4D5C3] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5 text-[#782F40]" />
              <span>Save Draft</span>
            </button>

            <button
              type="button"
              onClick={handlePublishChanges}
              disabled={entitlements.isReadOnlyExpired}
              className="px-4 py-2 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <Globe className="w-3.5 h-3.5 text-[#E4D5C3]" />
              <span>
                {activeWedding.publicationStatus === 'published'
                  ? 'Publish Changes'
                  : 'Publish Website'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onOpenPublicWeddingPage(activeWedding.slug)}
              className="px-3 py-2 rounded-lg border border-[#E4D5C3] bg-white hover:bg-[#FAF7F2] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#782F40]" />
              <span className="hidden md:inline">Open Public URL</span>
            </button>
          </div>
        </div>

        {/* Status / Draft Isolation / Read-Only Expiry Notice Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E4D5C3]/70 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            {entitlements.isReadOnlyExpired ? (
              <span className="text-red-800 font-semibold flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5" />
                Membership expired — Studio is in read-only mode. Renew validity to publish changes.
              </span>
            ) : hasUnsavedStudioChanges || activeWedding.hasUnpublishedDraft ? (
              <span className="text-amber-900 font-medium flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-700" />
                Draft mode active — Guests on /w/{activeWedding.slug} continue seeing your last published version until you click Publish Changes.
              </span>
            ) : (
              <span className="text-emerald-800 font-medium flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Draft &amp; Published Website are in sync ({activeWedding.publicationStatus}).
              </span>
            )}
          </div>

          <div className="inline-flex items-center gap-1.5 bg-[#FAF7F2] p-1 rounded-lg border border-[#E4D5C3]">
            <button
              type="button"
              onClick={() => setPreviewMode('draft')}
              className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                previewMode === 'draft'
                  ? 'bg-[#782F40] text-white'
                  : 'text-[#262626]/70'
              }`}
            >
              Private Draft Preview
            </button>
            <button
              type="button"
              onClick={() => setPreviewMode('published')}
              className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                previewMode === 'published'
                  ? 'bg-[#262626] text-white'
                  : 'text-[#262626]/70'
              }`}
            >
              Compare Live Published
            </button>
            <button
              type="button"
              onClick={handleOpenStudioFullScreenPreview}
              title="Open selected preview mode in full screen"
              className="px-2.5 py-1 rounded text-[11px] font-semibold bg-white border border-[#E4D5C3] hover:border-[#782F40] text-[#782F40] inline-flex items-center gap-1 cursor-pointer"
            >
              <Eye className="w-3 h-3" />
              <span>Full Screen</span>
            </button>
          </div>
        </div>
      </div>

      {/* Studio Main Split Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN (4 cols): 12 Customisation Tools Navigation + Active Tool Controls */}
        <div className="xl:col-span-5 2xl:col-span-4 bg-white rounded-2xl border border-[#E4D5C3] overflow-hidden">
          {/* 10 Dedicated Section Tabs (2-column grid on xl desktop, horizontal strip on mobile) */}
          <div className="p-3 bg-[#FAF7F2] border-b border-[#E4D5C3] flex xl:grid xl:grid-cols-2 gap-1.5 overflow-x-auto">
            {STUDIO_TOOL_ITEMS.map((item) => {
              const Icon = item.icon;
              const isSelected = activeTool === item.id;
              const needsSetup =
                (item.id === 'itinerary' && snapshot.events.length === 0) ||
                (item.id === 'location' && !snapshot.venue.trim() && !snapshot.city.trim()) ||
                (item.id === 'our_moments' &&
                  !snapshot.fullStory.trim() &&
                  snapshot.milestones.length === 0) ||
                (item.id === 'photo_gallery' && snapshot.gallery.length === 0);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTool(item.id)}
                  className={`px-2.5 py-2 rounded-lg text-[11px] font-semibold inline-flex items-center justify-between gap-1.5 cursor-pointer shrink-0 transition-colors ${
                    isSelected
                      ? 'bg-[#782F40] text-white'
                      : 'bg-white text-[#262626]/85 border border-[#E4D5C3]/80 hover:border-[#782F40]/50'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5 min-w-0">
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{item.shortLabel}</span>
                  </span>
                  {needsSetup && (
                    <span
                      title="Setup Required"
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                        isSelected ? 'bg-[#E4D5C3]' : 'bg-amber-600'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Active Tool Control Body */}
          <div
            ref={studioControlScrollRef}
            className="p-5 max-h-[760px] overflow-y-auto space-y-5"
          >
            {/* 2. THEME & APPEARANCE (UNIFIED: THEMES, PALETTE, TYPOGRAPHY, COVER, BACKDROP & MOTION) */}
            {activeTool === 'themes' && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                    Theme &amp; Appearance
                  </h3>
                  <p className="text-xs text-[#262626]/70 mt-0.5">
                    Pick a curated theme or fine-tune colours, fonts, cover portrait, backdrop, and motion.
                  </p>
                </div>

                {/* Nested Styling Sub-Tabs */}
                <div className="flex flex-wrap gap-1.5 p-1.5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3]">
                  {(
                    [
                      { id: 'auto_designs', label: 'Auto Designs (30)' },
                      { id: 'themes', label: 'Colour Themes (23)' },
                      { id: 'hero', label: 'Header Designs (30)' },
                      { id: 'palette', label: 'Palette' },
                      { id: 'typography', label: 'Fonts & Cards' },
                      { id: 'cover', label: 'Cover Photo' },
                      { id: 'backdrop', label: 'Backdrop & Motion' },
                    ] as const
                  ).map((sub) => (
                    <button
                      key={sub.id}
                      type="button"
                      data-testid={`studio-appearance-subtab-${sub.id}`}
                      onClick={() => setAppearanceSubTab(sub.id)}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${
                        appearanceSubTab === sub.id
                          ? 'bg-[#782F40] text-white'
                          : 'text-[#262626]/75 hover:bg-white'
                      }`}
                    >
                      {sub.label}
                    </button>
                  ))}
                </div>

                {appearanceSubTab === 'auto_designs' && (
                  <div className="space-y-4" data-testid="studio-auto-designs-panel">
                    <p className="text-xs text-[#262626]/70">
                      Complete ready-made website designs with distinct compositions, fonts, framing, navigation &amp; backdrops. Preview all 30 freely in your draft.
                    </p>

                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          { id: 'all', label: 'All (30)' },
                          { id: 'shubh', label: 'Shubh (3)' },
                          { id: 'samriddhi', label: 'Samriddhi (6)' },
                          { id: 'saubhagya', label: 'Saubhagya (12)' },
                          { id: 'utsav', label: 'Utsav (18)' },
                          { id: 'maharaja', label: 'Maharaja (24)' },
                          { id: 'rajsi', label: 'Rajsi (27)' },
                          { id: 'shahi', label: 'Shahi (30)' },
                        ] as const
                      ).map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setPresetTierFilter(t.id)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                            presetTierFilter === t.id
                              ? 'bg-[#782F40] text-white'
                              : 'bg-[#FAF7F2] text-[#262626]/80 border border-[#E4D5C3]'
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 gap-3">
                      {ALL_WEBSITE_DESIGN_PRESETS.filter(
                        (p) => presetTierFilter === 'all' || p.tierId === presetTierFilter
                      ).map((preset) => {
                        const isSelected = snapshot.themeConfig.designPresetId === preset.id;
                        const isUnlocked = entitlements.tierOrder >= preset.minTierOrder;
                        const compMeta = COMPOSITION_DESCRIPTIONS[preset.compositionType];
                        return (
                          <div
                            key={preset.id}
                            data-testid={`studio-auto-design-card-${preset.id}`}
                            className={`rounded-xl border p-3 space-y-2.5 transition-all ${
                              isSelected
                                ? 'border-[#782F40] bg-[#782F40]/5 ring-2 ring-[#782F40]'
                                : 'border-[#E4D5C3] bg-white hover:border-[#B89A5E]'
                            }`}
                          >
                            <WebsiteDesignThumbnail
                              preset={preset}
                              sampleTitle={
                                snapshot.themeConfig.celebrationTitle ||
                                activeCategoryProfile.shortTag
                              }
                              sampleNames={
                                snapshot.partnerTwo
                                  ? `${snapshot.partnerOne} & ${snapshot.partnerTwo}`
                                  : snapshot.partnerOne || activeWedding.coupleNames
                              }
                            />
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="text-[10px] font-bold uppercase tracking-wider text-[#782F40]">
                                  {preset.tierLabel} · {compMeta?.label || preset.compositionLabel}
                                </div>
                                <h4 className="font-serif-luxury text-base font-bold text-[#1C1412]">
                                  {preset.orderIndex}. {preset.name}
                                </h4>
                                <p className="text-[11px] text-[#262626]/70">
                                  {preset.description}
                                </p>
                              </div>
                              <button
                                type="button"
                                data-testid={`studio-apply-design-btn-${preset.id}`}
                                onClick={() => handleSelectDesignPreset(preset)}
                                className="px-3 py-1.5 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold shrink-0 cursor-pointer"
                              >
                                {isSelected
                                  ? 'Applied ✓'
                                  : isUnlocked
                                  ? 'Apply Design'
                                  : 'Preview Design'}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {appearanceSubTab === 'hero' && (
                  <HeroDesignPicker
                    celebrationCategory={snapshot.celebrationCategory}
                    honoreeSample={
                      snapshot.partnerTwo
                        ? `${snapshot.partnerOne} & ${snapshot.partnerTwo}`
                        : snapshot.partnerOne || activeWedding.coupleNames
                    }
                    occasionSample={
                      snapshot.themeConfig.celebrationTitle ||
                      getCelebrationProfile(snapshot.celebrationCategory).shortTag
                    }
                    primaryColor={snapshot.themeConfig.primaryColor || '#782F40'}
                    accentColor={snapshot.themeConfig.accentColor || '#B89A5E'}
                    canvasBg={snapshot.themeConfig.canvasBg || '#FAF7F2'}
                    secondaryAccentColor={snapshot.themeConfig.secondaryAccentColor}
                    selectedHeroDesignId={snapshot.themeConfig.heroDesignId}
                    selectedFrameId={snapshot.themeConfig.heroPhotoFrameId}
                    selectedDividerId={snapshot.themeConfig.heroDividerId}
                    heroTagline={snapshot.themeConfig.heroTagline || ''}
                    heroAnimatedDivider={Boolean(snapshot.themeConfig.heroAnimatedDivider)}
                    heroPhotoPlacement={snapshot.themeConfig.heroPhotoPlacement || 'auto'}
                    heroDecorIntensity={snapshot.themeConfig.heroDecorIntensity || 'balanced'}
                    entitlements={entitlements}
                    weddingId={activeWedding.id}
                    compact={true}
                    onSelectHeroDesign={(designId, recFrameId, recDividerId) =>
                      commitSnapshotUpdate((prev) => ({
                        ...prev,
                        themeConfig: {
                          ...prev.themeConfig,
                          heroDesignId: designId,
                          heroDesignVersion: resolveHeroDesignSpec(
                            designId,
                            prev.celebrationCategory
                          ).version,
                          heroPhotoFrameId:
                            recFrameId || prev.themeConfig.heroPhotoFrameId,
                          heroDividerId:
                            recDividerId || prev.themeConfig.heroDividerId,
                        },
                      }))
                    }
                    onSelectPhotoFrame={(frameId) =>
                      commitSnapshotUpdate((prev) => ({
                        ...prev,
                        themeConfig: {
                          ...prev.themeConfig,
                          heroPhotoFrameId: frameId,
                        },
                      }))
                    }
                    onSelectDivider={(dividerId) =>
                      commitSnapshotUpdate((prev) => ({
                        ...prev,
                        themeConfig: {
                          ...prev.themeConfig,
                          heroDividerId: dividerId,
                        },
                      }))
                    }
                    onChangeHeroTagline={(tagline) =>
                      commitSnapshotUpdate((prev) => ({
                        ...prev,
                        themeConfig: {
                          ...prev.themeConfig,
                          heroTagline: tagline,
                        },
                      }))
                    }
                    onToggleAnimatedDivider={(enabled) =>
                      commitSnapshotUpdate((prev) => ({
                        ...prev,
                        themeConfig: {
                          ...prev.themeConfig,
                          heroAnimatedDivider: enabled,
                        },
                      }))
                    }
                    onChangePhotoPlacement={(placement) =>
                      commitSnapshotUpdate((prev) => ({
                        ...prev,
                        themeConfig: {
                          ...prev.themeConfig,
                          heroPhotoPlacement: placement,
                        },
                      }))
                    }
                    onChangeDecorIntensity={(intensity) =>
                      commitSnapshotUpdate((prev) => ({
                        ...prev,
                        themeConfig: {
                          ...prev.themeConfig,
                          heroDecorIntensity: intensity,
                        },
                      }))
                    }
                    onPurchaseHeroDesignAddOn={(designId) => {
                      const res = purchaseHeroDesignAddOnTestMode({
                        weddingId: activeWedding.id,
                        heroDesignId: designId,
                      });
                      if (res.success) {
                        onNotify(
                          'Unlocked Header Design via ₹99 add-on for this celebration!'
                        );
                      }
                      return res;
                    }}
                    onRequestUpgrade={(tierName, reason) => {
                      const heroSpec = resolveHeroDesignSpec(
                        snapshot.themeConfig.heroDesignId,
                        snapshot.celebrationCategory
                      );
                      openSmartUpgradeModal(
                        reason,
                        heroSpec.minTierOrder,
                        heroSpec.isShahiExclusive
                          ? undefined
                          : 'addon_premium_hero_design'
                      );
                    }}
                  />
                )}

                {appearanceSubTab === 'themes' && (
                  <div className="space-y-4">
                    <p className="text-xs text-[#262626]/70">
                      {entitlements.unlockedThemesLimit} of {enabledThemes.length} themes unlocked on your{' '}
                      <strong>{entitlements.planName}</strong> membership.
                    </p>

                    {/* Theme Filters */}
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          { id: 'all', label: `All (${enabledThemes.length})` },
                          { id: 'recommended', label: 'For This Occasion' },
                          { id: 'standard', label: 'Standard' },
                          { id: 'premium', label: 'Premium' },
                          { id: 'exclusive', label: 'Shahi Exclusive' },
                        ] as const
                      ).map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setThemeFilter(f.id)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                            themeFilter === f.id
                              ? 'bg-[#782F40] text-white'
                              : 'bg-[#FAF7F2] text-[#262626]/80 border border-[#E4D5C3]'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>

                    <div className="space-y-3">
                      {filteredThemesWithIndex.map(({ theme, idx }) => {
                        const isSelected = snapshot.themeId === theme.id;
                        const isLocked = isThemeLockedForMembership(theme, idx);

                        return (
                          <div
                            key={theme.id}
                            className={`rounded-xl border p-3.5 transition-all ${
                              isSelected
                                ? 'ring-2 ring-[#782F40] border-[#782F40]'
                                : 'border-[#E4D5C3]'
                            }`}
                            style={{
                              backgroundColor: theme.canvasBg,
                              color: theme.textColor,
                            }}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="space-y-0.5 min-w-0">
                                <div className="text-[10px] font-bold uppercase tracking-wider opacity-75">
                                  {theme.tierCategory === 'exclusive'
                                    ? 'Shahi Exclusive'
                                    : theme.tierCategory === 'premium'
                                    ? 'Premium Theme'
                                    : 'Standard Theme'}
                                  {' · '}
                                  {theme.defaultCoverLayout}
                                </div>
                                <h4 className="font-serif-luxury text-lg font-bold leading-snug">
                                  {theme.name}
                                </h4>
                                <p className="text-[11px] opacity-80 leading-snug">
                                  {theme.tagline}
                                </p>
                              </div>

                              <div className="flex items-center gap-1 shrink-0 pt-0.5">
                                <span
                                  className="w-4 h-4 rounded-full border border-black/20"
                                  style={{ backgroundColor: theme.primaryColor }}
                                />
                                <span
                                  className="w-4 h-4 rounded-full border border-black/20"
                                  style={{ backgroundColor: theme.accentColor }}
                                />
                              </div>
                            </div>

                            <div className="mt-3 pt-2.5 border-t border-black/10 flex items-center justify-between gap-2">
                              <span className="text-[11px] font-semibold opacity-75">
                                {isLocked
                                  ? theme.tierCategory === 'exclusive'
                                    ? 'Requires Shahi or Add-on'
                                    : 'Upgrade to Unlock'
                                  : isSelected
                                  ? 'Active in Preview'
                                  : 'Ready to Apply'}
                              </span>

                              <button
                                type="button"
                                onClick={() => handleSelectTheme(theme, idx)}
                                className="px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                                style={{
                                  backgroundColor: isLocked ? '#262626' : theme.primaryColor,
                                  color:
                                    !isLocked && theme.isDarkTheme ? '#0F1A36' : '#FFFFFF',
                                }}
                              >
                                {isLocked ? (
                                  <>
                                    <Lock className="w-3 h-3" />
                                    <span>Unlock</span>
                                  </>
                                ) : (
                                  <span>{isSelected ? 'Applied ✓' : 'Apply Theme'}</span>
                                )}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {appearanceSubTab === 'palette' && (
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="text-sm font-bold text-[#262626]">
                          Custom Palette &amp; Readability
                        </h4>
                        <p className="text-[11px] text-[#262626]/70">
                          Custom colour overrides unlock from Samriddhi (₹499) onwards.
                        </p>
                      </div>
                      {!entitlements.canCustomiseColours && (
                        <button
                          type="button"
                          onClick={() => openSmartUpgradeModal('Custom Website Colours', 1)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#782F40] text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          <Lock className="w-3 h-3" />
                          <span>Preview · Unlock Tier 1+</span>
                        </button>
                      )}
                    </div>

                    <div className="space-y-3">
                      {(
                        [
                          { key: 'primaryColor', label: 'Primary Heritage Accent' },
                          { key: 'accentColor', label: 'Secondary Gold / Trim' },
                          { key: 'secondaryAccentColor', label: 'Celebration Highlight' },
                          { key: 'canvasBg', label: 'Canvas Background' },
                          { key: 'textColor', label: 'Body Text Colour' },
                        ] as const
                      ).map((item) => {
                        const currentVal = String(
                          snapshot.themeConfig[item.key] || '#782F40'
                        );
                        return (
                          <div
                            key={item.key}
                            className="flex items-center justify-between p-2.5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3]"
                          >
                            <span className="text-xs font-semibold text-[#262626]">
                              {item.label}
                            </span>
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs text-[#262626]/70">
                                {currentVal}
                              </span>
                              <input
                                type="color"
                                value={currentVal}
                                onChange={(e) =>
                                  commitSnapshotUpdate((prev) => ({
                                    ...prev,
                                    themeConfig: {
                                      ...prev.themeConfig,
                                      [item.key]: e.target.value,
                                    },
                                  }))
                                }
                                className="w-7 h-7 rounded cursor-pointer border border-[#E4D5C3]"
                              />
                            </div>
                          </div>
                        );
                      })}

                      <div className="space-y-1.5">
                        <span className="text-[11px] font-semibold text-[#262626]/75">
                          Quick Primary Colour Presets
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {[
                            '#782F40',
                            '#9B1C31',
                            '#0E5A52',
                            '#1D3E8A',
                            '#C9641E',
                            '#5C2A73',
                            '#3B4E3C',
                            '#8E3B4E',
                          ].map((hex) => (
                            <button
                              key={hex}
                              type="button"
                              onClick={() =>
                                commitSnapshotUpdate((prev) => ({
                                  ...prev,
                                  themeConfig: {
                                    ...prev.themeConfig,
                                    primaryColor: hex,
                                  },
                                }))
                              }
                              className="w-6 h-6 rounded-full border-2 border-white shadow cursor-pointer"
                              style={{ backgroundColor: hex }}
                              title={hex}
                            />
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-1 text-xs">
                      <div className="font-semibold text-[#782F40]">
                        Accessibility Contrast Check
                      </div>
                      <div className="flex items-center justify-between tabular-nums">
                        <span>Primary Accent vs Canvas</span>
                        <span
                          className={
                            primaryContrast >= 4.5
                              ? 'text-emerald-800 font-bold'
                              : 'text-amber-800 font-bold'
                          }
                        >
                          {primaryContrast}:1 {primaryContrast >= 4.5 ? '(AA Pass)' : '(Use bold text)'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between tabular-nums">
                        <span>Body Text vs Canvas</span>
                        <span
                          className={
                            bodyContrast >= 4.5
                              ? 'text-emerald-800 font-bold'
                              : 'text-red-700 font-bold'
                          }
                        >
                          {bodyContrast}:1 {bodyContrast >= 4.5 ? '(Crisp Readability)' : '(Low Contrast)'}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {appearanceSubTab === 'typography' && (
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="text-sm font-bold text-[#262626]">
                          Typography Pairings &amp; Scale
                        </h4>
                        <p className="text-[11px] text-[#262626]/70">
                          Custom font pairings unlock from Saubhagya (₹899) onwards.
                        </p>
                      </div>
                      {!entitlements.canCustomiseFonts && (
                        <button
                          type="button"
                          onClick={() => openSmartUpgradeModal('Custom Font Pairings', 2)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#782F40] text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          <Lock className="w-3 h-3" />
                          <span>Unlock</span>
                        </button>
                      )}
                    </div>

                    <div className="space-y-2">
                      {WEBSITE_FONT_PAIRINGS.map((fp) => {
                        const active = snapshot.themeConfig.fontPairing === fp.id;
                        return (
                          <button
                            key={fp.id}
                            type="button"
                            onClick={() => {
                              commitSnapshotUpdate((prev) => ({
                                ...prev,
                                themeConfig: {
                                  ...prev.themeConfig,
                                  fontPairing: fp.id as WebsiteFontPairingId,
                                },
                              }));
                            }}
                            className={`w-full p-3 rounded-xl border text-left space-y-0.5 cursor-pointer transition-colors ${
                              active
                                ? 'border-[#782F40] bg-[#782F40]/5'
                                : 'border-[#E4D5C3] bg-[#FAF7F2] hover:border-[#782F40]/40'
                            }`}
                          >
                            <div className="flex items-center justify-between text-xs font-bold text-[#782F40]">
                              <span>{fp.label}</span>
                              {active ? (
                                <span>
                                  {!entitlements.canCustomiseFonts ? 'Previewing ✓' : 'Selected ✓'}
                                </span>
                              ) : !entitlements.canCustomiseFonts ? (
                                <span className="inline-flex items-center gap-1 text-[10px]">
                                  <Lock className="w-3 h-3" />
                                  Preview
                                </span>
                              ) : null}
                            </div>
                            <p className="text-[11px] text-[#262626]/75">{fp.sample}</p>
                          </button>
                        );
                      })}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1.5">
                        Typography Scale
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {(
                          [
                            { id: 'compact', label: 'Compact' },
                            { id: 'balanced', label: 'Balanced' },
                            { id: 'editorial', label: 'Grand Editorial' },
                          ] as const
                        ).map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => {
                              commitSnapshotUpdate((prev) => ({
                                ...prev,
                                themeConfig: {
                                  ...prev.themeConfig,
                                  fontScale: s.id,
                                },
                              }));
                            }}
                            className={`py-2 px-2 rounded-lg text-xs font-semibold cursor-pointer ${
                              (snapshot.themeConfig.fontScale || 'balanced') === s.id
                                ? 'bg-[#782F40] text-white'
                                : 'bg-[#FAF7F2] border border-[#E4D5C3]'
                            }`}
                          >
                            {s.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {appearanceSubTab === 'cover' && (
                  <div className="space-y-4">
                    <div>
                      <h4 className="text-sm font-bold text-[#262626]">
                        Cover Architecture &amp; Hero Portrait
                      </h4>
                      <p className="text-[11px] text-[#262626]/70">
                        Upload JPG/PNG/WebP up to 5 MB or choose curated festive imagery.
                      </p>
                    </div>

                    <div className="space-y-2">
                      <div className="text-xs font-semibold text-[#262626]">
                        Hero Cover Layout (6 Architectural Styles)
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {WEBSITE_COVER_LAYOUTS.map((cl) => {
                          const active = snapshot.themeConfig.coverLayout === cl.id;
                          const locked =
                            cl.minTierOrder > 0 &&
                            !entitlements.canUseCustomLayouts &&
                            entitlements.tierOrder < cl.minTierOrder;

                          return (
                            <button
                              key={cl.id}
                              type="button"
                              onClick={() => {
                                commitSnapshotUpdate((prev) => ({
                                  ...prev,
                                  themeConfig: {
                                    ...prev.themeConfig,
                                    coverLayout: cl.id as WebsiteCoverLayoutId,
                                    heroPhotoPlacement: 'auto',
                                  },
                                }));
                              }}
                              className={`p-3 rounded-xl border text-left space-y-1 cursor-pointer ${
                                active
                                  ? 'border-[#782F40] bg-[#782F40]/5 ring-1 ring-[#782F40]'
                                  : 'border-[#E4D5C3] bg-[#FAF7F2]'
                              }`}
                            >
                              <div className="flex items-center justify-between text-xs font-bold text-[#782F40]">
                                <span>{cl.label}</span>
                                {locked && (
                                  <span className="inline-flex items-center gap-0.5 text-[10px]">
                                    <Lock className="w-3 h-3" />
                                    {active ? 'Previewing' : `Tier ${cl.minTierOrder}+`}
                                  </span>
                                )}
                              </div>
                              <p className="text-[10px] text-[#262626]/70 leading-snug">
                                {cl.description}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Quick Photo Frames (15 Frames) directly accessible under Cover Photo */}
                    <div className="space-y-1.5 pt-2 border-t border-[#E4D5C3]">
                      <div className="flex items-center justify-between text-xs font-semibold text-[#262626]">
                        <span>Photograph Frame ({HERO_PHOTO_FRAMES.length} Styles)</span>
                        <span className="text-[10px] text-[#782F40] font-bold">
                          {resolveHeroPhotoFrameSpec(snapshot.themeConfig.heroPhotoFrameId).name}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5 max-h-36 overflow-y-auto pr-0.5">
                        {HERO_PHOTO_FRAMES.map((fr) => {
                          const active =
                            (snapshot.themeConfig.heroPhotoFrameId || 'royal-arch') === fr.id;
                          return (
                            <button
                              key={fr.id}
                              type="button"
                              onClick={() =>
                                commitSnapshotUpdate((prev) => ({
                                  ...prev,
                                  themeConfig: {
                                    ...prev.themeConfig,
                                    heroPhotoFrameId: fr.id as HeroPhotoFrameId,
                                  },
                                }))
                              }
                              className={`px-2 py-1.5 rounded-lg border text-[10px] font-semibold text-left truncate cursor-pointer ${
                                active
                                  ? 'border-[#782F40] bg-[#782F40] text-white'
                                  : 'border-[#E4D5C3] bg-[#FAF7F2] text-[#262626]'
                              }`}
                            >
                              {fr.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-3 pt-2 border-t border-[#E4D5C3]">
                      <input
                        ref={heroInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => {
                          handleFileUpload(e.target.files?.[0], 'hero');
                          e.target.value = '';
                        }}
                      />
                      <input
                        ref={coupleInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => {
                          handleFileUpload(e.target.files?.[0], 'couple');
                          e.target.value = '';
                        }}
                      />

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => heroInputRef.current?.click()}
                          disabled={uploadingSlot === 'hero'}
                          className="flex-1 py-2 px-3 rounded-lg bg-[#782F40] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>{uploadingSlot === 'hero' ? 'Validating…' : 'Upload Cover Photo'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => coupleInputRef.current?.click()}
                          disabled={uploadingSlot === 'couple'}
                          className="flex-1 py-2 px-3 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5 text-[#782F40]" />
                          <span>
                            {uploadingSlot === 'couple' ? 'Validating…' : 'Upload Portrait Photo'}
                          </span>
                        </button>
                      </div>

                      {uploadNotice && (
                        <div className="p-2.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-[11px] text-[#782F40]">
                          {uploadNotice}
                        </div>
                      )}

                      <div>
                        <label className="block text-[11px] font-semibold mb-1">
                          Cover Image URL (HTTPS or ShagunShri asset only)
                        </label>
                        <input
                          type="text"
                          value={snapshot.heroImage}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val.startsWith('data:image')) {
                              onNotify('Inline base64 images are blocked. Upload JPG/PNG/WebP or use HTTPS URL.');
                              return;
                            }
                            commitSnapshotUpdate((prev) => ({ ...prev, heroImage: val }));
                          }}
                          className="w-full px-3 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <div className="text-[11px] font-semibold text-[#262626]/75">
                          Curated ShagunShri Photography Presets
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          {CURATED_STUDIO_GALLERY_ASSETS.slice(0, 6).map((asset) => (
                            <button
                              key={asset.id}
                              type="button"
                              onClick={() =>
                                commitSnapshotUpdate((prev) => ({
                                  ...prev,
                                  heroImage: asset.url,
                                }))
                              }
                              className={`p-2 rounded-lg border text-[10px] font-semibold text-left cursor-pointer truncate ${
                                snapshot.heroImage === asset.url
                                  ? 'bg-[#782F40]/10 border-[#782F40] text-[#782F40]'
                                  : 'bg-[#FAF7F2] hover:border-[#782F40] border-[#E4D5C3]'
                              }`}
                              title={asset.label}
                            >
                              {asset.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-[#E4D5C3]">
                        <div>
                          <label className="block text-[11px] font-semibold mb-1">
                            Focal Point
                          </label>
                          <select
                            value={snapshot.themeConfig.heroImageTransform?.focalPoint || 'center'}
                            onChange={(e) =>
                              commitSnapshotUpdate((prev) => ({
                                ...prev,
                                themeConfig: {
                                  ...prev.themeConfig,
                                  heroImageTransform: {
                                    ...prev.themeConfig.heroImageTransform,
                                    aspectRatio:
                                      prev.themeConfig.heroImageTransform?.aspectRatio || '16:9',
                                    zoomPct: prev.themeConfig.heroImageTransform?.zoomPct ?? 100,
                                    overlayOpacityPct:
                                      prev.themeConfig.heroImageTransform?.overlayOpacityPct ?? 36,
                                    focalPoint: e.target.value as 'center' | 'top' | 'bottom' | 'left' | 'right',
                                  },
                                },
                              }))
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs"
                          >
                            <option value="center">Center</option>
                            <option value="top">Top (Portrait Safe)</option>
                            <option value="bottom">Bottom</option>
                            <option value="left">Left</option>
                            <option value="right">Right</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold mb-1">
                            Frame Aspect Ratio
                          </label>
                          <select
                            value={snapshot.themeConfig.heroImageTransform?.aspectRatio || '16:9'}
                            onChange={(e) =>
                              commitSnapshotUpdate((prev) => ({
                                ...prev,
                                themeConfig: {
                                  ...prev.themeConfig,
                                  heroImageTransform: {
                                    ...prev.themeConfig.heroImageTransform,
                                    aspectRatio: e.target.value as '16:9' | '4:3' | '1:1' | '3:4',
                                    focalPoint:
                                      prev.themeConfig.heroImageTransform?.focalPoint || 'center',
                                    zoomPct: prev.themeConfig.heroImageTransform?.zoomPct ?? 100,
                                    overlayOpacityPct:
                                      prev.themeConfig.heroImageTransform?.overlayOpacityPct ?? 36,
                                  },
                                },
                              }))
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs"
                          >
                            <option value="16:9">16:9 Cinematic</option>
                            <option value="4:3">4:3 Editorial</option>
                            <option value="1:1">1:1 Square</option>
                            <option value="3:4">3:4 Portrait</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold mb-1">
                            Zoom ({snapshot.themeConfig.heroImageTransform?.zoomPct ?? 100}%)
                          </label>
                          <input
                            type="range"
                            min={100}
                            max={135}
                            value={snapshot.themeConfig.heroImageTransform?.zoomPct ?? 100}
                            onChange={(e) =>
                              commitSnapshotUpdate((prev) => ({
                                ...prev,
                                themeConfig: {
                                  ...prev.themeConfig,
                                  heroImageTransform: {
                                    ...prev.themeConfig.heroImageTransform,
                                    aspectRatio:
                                      prev.themeConfig.heroImageTransform?.aspectRatio || '16:9',
                                    focalPoint:
                                      prev.themeConfig.heroImageTransform?.focalPoint || 'center',
                                    overlayOpacityPct:
                                      prev.themeConfig.heroImageTransform?.overlayOpacityPct ?? 36,
                                    zoomPct: Number(e.target.value),
                                  },
                                },
                              }))
                            }
                            className="w-full accent-[#782F40]"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold mb-1">
                            Backdrop Shade ({snapshot.themeConfig.heroImageTransform?.overlayOpacityPct ?? 36}%)
                          </label>
                          <input
                            type="range"
                            min={0}
                            max={75}
                            value={snapshot.themeConfig.heroImageTransform?.overlayOpacityPct ?? 36}
                            onChange={(e) =>
                              commitSnapshotUpdate((prev) => ({
                                ...prev,
                                themeConfig: {
                                  ...prev.themeConfig,
                                  heroImageTransform: {
                                    ...prev.themeConfig.heroImageTransform,
                                    aspectRatio:
                                      prev.themeConfig.heroImageTransform?.aspectRatio || '16:9',
                                    focalPoint:
                                      prev.themeConfig.heroImageTransform?.focalPoint || 'center',
                                    zoomPct: prev.themeConfig.heroImageTransform?.zoomPct ?? 100,
                                    overlayOpacityPct: Number(e.target.value),
                                  },
                                },
                              }))
                            }
                            className="w-full accent-[#782F40]"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {appearanceSubTab === 'backdrop' && (
                  <div className="space-y-4">
                    <div>
                      <h4 className="text-sm font-bold text-[#262626]">
                        Canvas Textures &amp; Ceremonial Motion
                      </h4>
                      <p className="text-[11px] text-[#262626]/70">
                        Select solid ivory, luxury gradients, woven motifs, textures, or custom backdrops to preview live immediately.
                      </p>
                    </div>

                    {/* Background Style Type Selector */}
                    <div className="grid grid-cols-5 gap-1 p-1 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3]">
                      {(
                        [
                          { id: 'solid', label: 'Solid' },
                          { id: 'gradient', label: 'Gradient' },
                          { id: 'pattern', label: 'Pattern' },
                          { id: 'texture', label: 'Texture' },
                          { id: 'custom_image', label: 'Image' },
                        ] as const
                      ).map((mode) => {
                        const activeStyle =
                          snapshot.themeConfig.backgroundConfig?.styleType || 'solid';
                        return (
                          <button
                            key={mode.id}
                            type="button"
                            data-testid={`studio-backdrop-mode-${mode.id}`}
                            onClick={() =>
                              commitSnapshotUpdate((prev) => ({
                                ...prev,
                                themeConfig: {
                                  ...prev.themeConfig,
                                  backgroundConfig: {
                                    ...prev.themeConfig.backgroundConfig,
                                    presetId:
                                      mode.id === 'solid'
                                        ? 'clean-ivory'
                                        : mode.id === 'texture' &&
                                          (!prev.themeConfig.backgroundConfig?.presetId ||
                                            prev.themeConfig.backgroundConfig.presetId === 'clean-ivory')
                                        ? 'silk-grain'
                                        : mode.id === 'pattern' &&
                                          (!prev.themeConfig.backgroundConfig?.presetId ||
                                            prev.themeConfig.backgroundConfig.presetId === 'clean-ivory')
                                        ? 'zari-weave'
                                        : prev.themeConfig.backgroundConfig?.presetId || 'zari-weave',
                                    styleType: mode.id,
                                    gradientCss:
                                      mode.id === 'gradient'
                                        ? prev.themeConfig.backgroundConfig?.gradientCss ||
                                          `linear-gradient(155deg, ${prev.themeConfig.canvasBg || '#FAF7F2'} 0%, ${(prev.themeConfig.accentColor || '#B89A5E')}22 100%)`
                                        : prev.themeConfig.backgroundConfig?.gradientCss,
                                  },
                                },
                              }))
                            }
                            className={`py-1.5 px-1 rounded-lg text-[10px] font-bold cursor-pointer ${
                              activeStyle === mode.id
                                ? 'bg-[#782F40] text-white'
                                : 'text-[#262626]/75 hover:bg-white'
                            }`}
                          >
                            {mode.label}
                          </button>
                        );
                      })}
                    </div>

                    <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3]">
                      <div>
                        <label className="block text-[11px] font-semibold mb-1">
                          Pattern Scale ({snapshot.themeConfig.backgroundConfig?.patternScalePct ?? 100}%)
                        </label>
                        <input
                          type="range"
                          min={40}
                          max={220}
                          step={5}
                          value={snapshot.themeConfig.backgroundConfig?.patternScalePct ?? 100}
                          onChange={(e) =>
                            commitSnapshotUpdate((prev) => ({
                              ...prev,
                              themeConfig: {
                                ...prev.themeConfig,
                                backgroundConfig: {
                                  ...prev.themeConfig.backgroundConfig,
                                  styleType:
                                    prev.themeConfig.backgroundConfig?.styleType || 'pattern',
                                  presetId:
                                    prev.themeConfig.backgroundConfig?.presetId || 'zari-weave',
                                  patternScalePct: Number(e.target.value),
                                },
                              },
                            }))
                          }
                          className="w-full accent-[#782F40]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold mb-1">
                          Backdrop Opacity ({snapshot.themeConfig.backgroundConfig?.opacityPct ?? 100}%)
                        </label>
                        <input
                          type="range"
                          min={15}
                          max={100}
                          step={5}
                          value={snapshot.themeConfig.backgroundConfig?.opacityPct ?? 100}
                          onChange={(e) =>
                            commitSnapshotUpdate((prev) => ({
                              ...prev,
                              themeConfig: {
                                ...prev.themeConfig,
                                backgroundConfig: {
                                  ...prev.themeConfig.backgroundConfig,
                                  styleType:
                                    prev.themeConfig.backgroundConfig?.styleType || 'solid',
                                  presetId:
                                    prev.themeConfig.backgroundConfig?.presetId || 'clean-ivory',
                                  opacityPct: Number(e.target.value),
                                },
                              },
                            }))
                          }
                          className="w-full accent-[#782F40]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {WEBSITE_BACKGROUND_PRESETS.map((preset) => {
                        const active =
                          snapshot.themeConfig.backgroundConfig?.styleType !== 'custom_image' &&
                          snapshot.themeConfig.backgroundConfig?.presetId === preset.id;
                        const locked =
                          !entitlements.canUseCustomBackgrounds && preset.minTierOrder > 0;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => {
                              commitSnapshotUpdate((prev) => ({
                                ...prev,
                                themeConfig: {
                                  ...prev.themeConfig,
                                  backgroundConfig: {
                                    ...prev.themeConfig.backgroundConfig,
                                    styleType:
                                      preset.id === 'clean-ivory'
                                        ? 'solid'
                                        : preset.id === 'silk-grain' ||
                                          preset.id === 'sandstone-arch'
                                        ? 'texture'
                                        : 'pattern',
                                    presetId: preset.id as WebsiteBackgroundPresetId,
                                  },
                                },
                              }));
                            }}
                            className={`p-2.5 rounded-xl border text-left space-y-0.5 cursor-pointer ${
                              active
                                ? 'border-[#782F40] bg-[#782F40]/5 ring-1 ring-[#782F40]'
                                : 'border-[#E4D5C3] bg-[#FAF7F2]'
                            }`}
                          >
                            <div className="flex items-center justify-between text-xs font-bold text-[#782F40]">
                              <span>{preset.label}</span>
                              {locked && (
                                <span className="inline-flex items-center gap-0.5 text-[10px]">
                                  <Lock className="w-3 h-3" />
                                  {active ? 'Previewing' : 'Maharaja+'}
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] text-[#262626]/70">{preset.description}</p>
                          </button>
                        );
                      })}
                    </div>

                    <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-2">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span>Custom Background Photo Overlay</span>
                        {!entitlements.canUseCustomBackgroundUpload && (
                          <span className="inline-flex items-center gap-1 text-[10px] text-[#782F40]">
                            <Lock className="w-3 h-3" /> Preview · Maharaja+
                          </span>
                        )}
                      </div>
                      <input
                        ref={bgInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => {
                          handleFileUpload(e.target.files?.[0], 'background');
                          e.target.value = '';
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => bgInputRef.current?.click()}
                        className="w-full py-2 px-3 rounded-lg bg-white border border-[#E4D5C3] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5 text-[#782F40]" />
                        <span>Upload Soft Backdrop Image</span>
                      </button>
                      {snapshot.themeConfig.backgroundConfig?.customImageUrl && (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span>
                              Wash Intensity (
                              {snapshot.themeConfig.backgroundConfig.customImageBrightnessPct ?? 18}%)
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                commitSnapshotUpdate((prev) => ({
                                  ...prev,
                                  themeConfig: {
                                    ...prev.themeConfig,
                                    backgroundConfig: {
                                      ...prev.themeConfig.backgroundConfig!,
                                      styleType: 'pattern',
                                      customImageUrl: '',
                                    },
                                  },
                                }))
                              }
                              className="text-red-700 underline cursor-pointer"
                            >
                              Clear Backdrop
                            </button>
                          </div>
                          <input
                            type="range"
                            min={5}
                            max={40}
                            value={snapshot.themeConfig.backgroundConfig.customImageBrightnessPct ?? 18}
                            onChange={(e) =>
                              commitSnapshotUpdate((prev) => ({
                                ...prev,
                                themeConfig: {
                                  ...prev.themeConfig,
                                  backgroundConfig: {
                                    ...prev.themeConfig.backgroundConfig!,
                                    customImageBrightnessPct: Number(e.target.value),
                                  },
                                },
                              }))
                            }
                            className="w-full accent-[#782F40]"
                          />
                        </div>
                      )}
                    </div>

                    <details open className="rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] p-3 group">
                      <summary className="text-xs font-bold text-[#782F40] cursor-pointer list-none flex items-center justify-between">
                        <span>Motion &amp; Reduced-Motion Preferences</span>
                        <ChevronDown className="w-4 h-4 transition-transform group-open:rotate-180" />
                      </summary>
                      <div className="pt-3 mt-2.5 border-t border-[#E4D5C3] space-y-2.5">
                        <label className="flex items-center justify-between text-xs font-semibold cursor-pointer">
                          <span>Enable Entrance Animations</span>
                          <input
                            type="checkbox"
                            checked={snapshot.themeConfig.animationsEnabled ?? true}
                            onChange={(e) => {
                              setAnimationTriggerKey((k) => k + 1);
                              commitSnapshotUpdate((prev) => ({
                                ...prev,
                                themeConfig: {
                                  ...prev.themeConfig,
                                  animationsEnabled: e.target.checked,
                                },
                              }));
                            }}
                          />
                        </label>
                        <label className="flex items-center justify-between text-xs font-medium cursor-pointer">
                          <span>Host Reduce-Motion Override</span>
                          <input
                            type="checkbox"
                            checked={Boolean(snapshot.themeConfig.reduceMotionOverride)}
                            onChange={(e) => {
                              setAnimationTriggerKey((k) => k + 1);
                              commitSnapshotUpdate((prev) => ({
                                ...prev,
                                themeConfig: {
                                  ...prev.themeConfig,
                                  reduceMotionOverride: e.target.checked,
                                },
                              }));
                            }}
                          />
                        </label>
                        <div className="space-y-1.5">
                          {WEBSITE_ANIMATIONS.map((anim) => {
                            const active = snapshot.themeConfig.animationId === anim.id;
                            const locked =
                              (anim.tier === 'standard' && !entitlements.canUseStandardAnimations) ||
                              (anim.tier === 'premium' && !entitlements.canUsePremiumAnimations) ||
                              (anim.tier === 'exclusive' && !entitlements.canUseExclusiveAnimations);
                            return (
                              <button
                                key={anim.id}
                                type="button"
                                onClick={() => {
                                  setAnimationTriggerKey((k) => k + 1);
                                  commitSnapshotUpdate((prev) => ({
                                    ...prev,
                                    themeConfig: {
                                      ...prev.themeConfig,
                                      animationsEnabled: anim.id !== 'none',
                                      animationId: anim.id as WebsiteAnimationId,
                                    },
                                  }));
                                }}
                                className={`w-full p-2.5 rounded-lg border text-left space-y-0.5 cursor-pointer ${
                                  active
                                    ? 'border-[#782F40] bg-white ring-1 ring-[#782F40]'
                                    : 'border-[#E4D5C3] bg-white/70'
                                }`}
                              >
                                <div className="flex items-center justify-between text-xs font-bold text-[#782F40]">
                                  <span>
                                    {anim.label}{' '}
                                    <span className="font-normal opacity-75">({anim.tier})</span>
                                  </span>
                                  {active ? (
                                    <span>{locked ? 'Previewing ✓' : 'Selected ✓'}</span>
                                  ) : locked ? (
                                    <span className="inline-flex items-center gap-0.5 text-[10px]">
                                      <Lock className="w-3 h-3" />
                                      Preview
                                    </span>
                                  ) : null}
                                </div>
                                <p className="text-[10px] text-[#262626]/70">{anim.description}</p>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </details>
                  </div>
                )}
              </div>
            )}

            {/* 1. GENERAL DETAILS */}
            {activeTool === 'general' && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                    Occasion, Copy &amp; Surface Styles
                  </h3>
                  <p className="text-xs text-[#262626]/70 mt-0.5">
                    Supports single and dual honoree celebrations across all 13 ShagunShri categories.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Celebration Category
                  </label>
                  <select
                    value={snapshot.celebrationCategory}
                    onChange={(e) => {
                      const nextCat = e.target.value as CelebrationCategorySlug;
                      const childSafe = isChildOrientedCategory(nextCat);
                      commitSnapshotUpdate((prev) => ({
                        ...prev,
                        celebrationCategory: nextCat,
                        privacy: childSafe
                          ? applyChildCelebrationPrivacyDefaults(nextCat, prev.privacy)
                          : prev.privacy,
                      }));
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs font-semibold text-[#782F40]"
                  >
                    {CELEBRATION_CATEGORIES.map((cat) => (
                      <option key={cat.slug} value={cat.slug}>
                        {cat.title} ({cat.hindiSubtitle})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      {activeCategoryProfile.honoreeOneLabel}
                    </label>
                    <input
                      type="text"
                      value={snapshot.partnerOne}
                      onChange={(e) =>
                        commitSnapshotUpdate((prev) => ({
                          ...prev,
                          partnerOne: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs"
                    />
                  </div>
                  {isDualHonoree && (
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        {activeCategoryProfile.honoreeTwoLabel}
                      </label>
                      <input
                        type="text"
                        value={snapshot.partnerTwo}
                        onChange={(e) =>
                          commitSnapshotUpdate((prev) => ({
                            ...prev,
                            partnerTwo: e.target.value,
                          }))
                        }
                        className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs"
                      />
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      {activeCategoryProfile.dateLabel}
                    </label>
                    <input
                      type="text"
                      value={snapshot.weddingDate}
                      onChange={(e) =>
                        commitSnapshotUpdate((prev) => ({
                          ...prev,
                          weddingDate: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">City</label>
                    <input
                      type="text"
                      value={snapshot.city}
                      onChange={(e) =>
                        commitSnapshotUpdate((prev) => ({ ...prev, city: e.target.value }))
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Venue</label>
                    <input
                      type="text"
                      value={snapshot.venue}
                      onChange={(e) =>
                        commitSnapshotUpdate((prev) => ({ ...prev, venue: e.target.value }))
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs"
                    />
                  </div>
                </div>

                {/* URL Slug Management */}
                <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold">Personalised URL Slug</span>
                    <span
                      className={
                        slugCheck.isAvailable
                          ? 'text-emerald-800 font-semibold'
                          : 'text-red-700 font-semibold'
                      }
                    >
                      {slugCheck.statusMessage}
                    </span>
                  </div>
                  <div className="flex items-center rounded-lg border border-[#E4D5C3] bg-white overflow-hidden">
                    <span className="px-2.5 py-1.5 bg-[#E4D5C3]/30 text-xs font-mono text-[#262626]/70 border-r border-[#E4D5C3]">
                      /w/
                    </span>
                    <input
                      type="text"
                      value={snapshot.slug}
                      onChange={(e) =>
                        commitSnapshotUpdate((prev) => ({
                          ...prev,
                          slug: normalizeCoupleSlug(e.target.value),
                        }))
                      }
                      className="flex-1 px-2.5 py-1.5 text-xs font-mono font-bold text-[#782F40] focus:outline-none"
                    />
                  </div>
                  {isSlugModifiedFromPublished &&
                    activeWedding.publicationStatus === 'published' && (
                      <label className="flex items-center gap-2 text-[11px] text-amber-900 font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={slugChangeConfirmed}
                          onChange={(e) => setSlugChangeConfirmed(e.target.checked)}
                        />
                        <span>Confirm updating shared live link (/w/{activeWedding.slug})</span>
                      </label>
                    )}
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Welcome Message
                  </label>
                  <textarea
                    rows={2}
                    value={snapshot.welcomeNote}
                    onChange={(e) =>
                      commitSnapshotUpdate((prev) => ({
                        ...prev,
                        welcomeNote: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Thank-You Gratitude Note
                  </label>
                  <textarea
                    rows={2}
                    value={snapshot.thankYouNote}
                    onChange={(e) =>
                      commitSnapshotUpdate((prev) => ({
                        ...prev,
                        thankYouNote: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs"
                  />
                </div>

                <details className="rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] p-3.5 group">
                  <summary className="text-xs font-bold text-[#782F40] cursor-pointer list-none flex items-center justify-between">
                    <span>Advanced Preferences · Surfaces, Language, Timezone &amp; Post-Celebration Mode</span>
                    <ChevronDown className="w-4 h-4 transition-transform group-open:rotate-180" />
                  </summary>
                  <div className="pt-3 mt-3 border-t border-[#E4D5C3] space-y-3">
                    {/* Shape, Card Surface & Spacing */}
                    <div className="grid grid-cols-3 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-semibold mb-1">
                          Buttons
                        </label>
                        <select
                          value={snapshot.themeConfig.buttonStyle || 'rounded'}
                          onChange={(e) =>
                            commitSnapshotUpdate((prev) => ({
                              ...prev,
                              themeConfig: {
                                ...prev.themeConfig,
                                buttonStyle: e.target.value as TenantThemeConfig['buttonStyle'],
                              },
                            }))
                          }
                          className="w-full px-2 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                        >
                          <option value="rounded">Rounded</option>
                          <option value="sharp">Editorial Sharp</option>
                          <option value="soft-pill">Soft Pill</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold mb-1">
                          Cards
                        </label>
                        <select
                          value={snapshot.themeConfig.cardStyle || 'elevated'}
                          onChange={(e) =>
                            commitSnapshotUpdate((prev) => ({
                              ...prev,
                              themeConfig: {
                                ...prev.themeConfig,
                                cardStyle: e.target.value as TenantThemeConfig['cardStyle'],
                              },
                            }))
                          }
                          className="w-full px-2 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                        >
                          <option value="elevated">Elevated</option>
                          <option value="bordered">Crisp Bordered</option>
                          <option value="soft-tinted">Soft Tinted</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold mb-1">
                          Spacing
                        </label>
                        <select
                          value={snapshot.themeConfig.sectionSpacing || 'balanced'}
                          onChange={(e) =>
                            commitSnapshotUpdate((prev) => ({
                              ...prev,
                              themeConfig: {
                                ...prev.themeConfig,
                                sectionSpacing: e.target.value as TenantThemeConfig['sectionSpacing'],
                              },
                            }))
                          }
                          className="w-full px-2 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                        >
                          <option value="cozy">Cozy</option>
                          <option value="balanced">Balanced</option>
                          <option value="airy">Editorial Airy</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-semibold mb-1">
                          Default Website Language
                        </label>
                        <select
                          value={snapshot.themeConfig.defaultLanguage || 'en'}
                          onChange={(e) =>
                            commitSnapshotUpdate((prev) => ({
                              ...prev,
                              themeConfig: {
                                ...prev.themeConfig,
                                defaultLanguage: e.target.value as SupportedLanguageCode,
                              },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs font-semibold"
                        >
                          <option value="en">English (Default)</option>
                          <option value="hi">हिंदी (Hindi)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold mb-1">
                          Celebration Timezone
                        </label>
                        <select
                          value={snapshot.themeConfig.countdownTimezone || 'Asia/Kolkata'}
                          onChange={(e) =>
                            commitSnapshotUpdate((prev) => ({
                              ...prev,
                              themeConfig: {
                                ...prev.themeConfig,
                                countdownTimezone: e.target.value,
                              },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                        >
                          {SUPPORTED_CELEBRATION_TIMEZONES.map((tz) => (
                            <option key={tz.id} value={tz.id}>
                              {tz.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <label className="flex items-center justify-between text-xs font-medium cursor-pointer">
                      <span>Allow Guests to Switch Language (EN | हिंदी)</span>
                      <input
                        type="checkbox"
                        checked={snapshot.themeConfig.allowGuestLanguageSwitch !== false}
                        onChange={(e) =>
                          commitSnapshotUpdate((prev) => ({
                            ...prev,
                            themeConfig: {
                              ...prev.themeConfig,
                              allowGuestLanguageSwitch: e.target.checked,
                            },
                          }))
                        }
                      />
                    </label>

                    <div>
                      <label className="block text-[11px] font-semibold mb-1">
                        Celebration-Day Banner Greeting
                      </label>
                      <input
                        type="text"
                        value={snapshot.themeConfig.celebrationDayMessage || ''}
                        onChange={(e) =>
                          commitSnapshotUpdate((prev) => ({
                            ...prev,
                            themeConfig: {
                              ...prev.themeConfig,
                              celebrationDayMessage: e.target.value,
                            },
                          }))
                        }
                        placeholder="Today is the Celebration Day! Welcome to our joyous occasion."
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                      />
                    </div>

                    {/* Post-Celebration Experience Mode */}
                    <div className="p-3 rounded-lg bg-white border border-[#E4D5C3] space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="text-xs font-bold text-[#782F40]">
                            Post-Celebration Keepsake Mode
                          </div>
                          <p className="text-[11px] text-[#262626]/70">
                            Showcase thank-you notes, approved memories &amp; guestbook highlights.
                          </p>
                        </div>
                        <input
                          type="checkbox"
                          checked={Boolean(snapshot.themeConfig.postCelebrationMode?.enabled)}
                          onChange={(e) =>
                            commitSnapshotUpdate((prev) => ({
                              ...prev,
                              themeConfig: {
                                ...prev.themeConfig,
                                postCelebrationMode: {
                                  enabled: e.target.checked,
                                  thankYouHeadline:
                                    prev.themeConfig.postCelebrationMode?.thankYouHeadline ||
                                    `Thank You for Celebrating with ${prev.partnerOne || 'Us'}!`,
                                  thankYouMessage:
                                    prev.themeConfig.postCelebrationMode?.thankYouMessage ||
                                    prev.thankYouNote ||
                                    'Your presence, blessings, and warm wishes made our celebration truly unforgettable.',
                                  showcaseMemoriesBook:
                                    prev.themeConfig.postCelebrationMode?.showcaseMemoriesBook ??
                                    true,
                                  showcaseGuestbookHighlights:
                                    prev.themeConfig.postCelebrationMode
                                      ?.showcaseGuestbookHighlights ?? true,
                                  closeRsvp:
                                    prev.themeConfig.postCelebrationMode?.closeRsvp ?? true,
                                  closeGifting:
                                    prev.themeConfig.postCelebrationMode?.closeGifting ?? false,
                                },
                              },
                            }))
                          }
                        />
                      </div>

                      {snapshot.themeConfig.postCelebrationMode?.enabled && (
                        <div className="space-y-2 pt-2 border-t border-[#E4D5C3]">
                          <input
                            type="text"
                            value={
                              snapshot.themeConfig.postCelebrationMode?.thankYouHeadline || ''
                            }
                            onChange={(e) =>
                              commitSnapshotUpdate((prev) => ({
                                ...prev,
                                themeConfig: {
                                  ...prev.themeConfig,
                                  postCelebrationMode: {
                                    ...(prev.themeConfig.postCelebrationMode!),
                                    thankYouHeadline: e.target.value,
                                  },
                                },
                              }))
                            }
                            placeholder="Post-Celebration Headline"
                            className="w-full px-2.5 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs"
                          />
                          <textarea
                            rows={2}
                            value={
                              snapshot.themeConfig.postCelebrationMode?.thankYouMessage || ''
                            }
                            onChange={(e) =>
                              commitSnapshotUpdate((prev) => ({
                                ...prev,
                                themeConfig: {
                                  ...prev.themeConfig,
                                  postCelebrationMode: {
                                    ...(prev.themeConfig.postCelebrationMode!),
                                    thankYouMessage: e.target.value,
                                  },
                                },
                              }))
                            }
                            placeholder="Post-Celebration Thank-You Message"
                            className="w-full px-2.5 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs"
                          />
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                            <label className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={
                                  snapshot.themeConfig.postCelebrationMode?.closeRsvp ?? true
                                }
                                onChange={(e) =>
                                  commitSnapshotUpdate((prev) => ({
                                    ...prev,
                                    themeConfig: {
                                      ...prev.themeConfig,
                                      postCelebrationMode: {
                                        ...(prev.themeConfig.postCelebrationMode!),
                                        closeRsvp: e.target.checked,
                                      },
                                    },
                                  }))
                                }
                              />
                              <span>Close New RSVP Responses</span>
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Boolean(
                                  snapshot.themeConfig.postCelebrationMode?.closeGifting
                                )}
                                onChange={(e) =>
                                  commitSnapshotUpdate((prev) => ({
                                    ...prev,
                                    themeConfig: {
                                      ...prev.themeConfig,
                                      postCelebrationMode: {
                                        ...(prev.themeConfig.postCelebrationMode!),
                                        closeGifting: e.target.checked,
                                      },
                                    },
                                  }))
                                }
                              />
                              <span>Close Shagun &amp; Wishlist Gifting</span>
                            </label>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </details>
              </div>
            )}

            {/* 2B. WEBSITE IDENTITY, MONOGRAM & BROWSER PREVIEW */}
            {activeTool === 'identity' && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                    Website Identity &amp; Monogram
                  </h3>
                  <p className="text-xs text-[#262626]/70 mt-0.5">
                    Your published site uses your own celebration identity in the header, browser tab, and share card — free of ShagunShri header branding on every plan.
                  </p>
                </div>

                {/* Header Identity Mode Picker */}
                <div className="space-y-2">
                  <div className="text-xs font-bold text-[#782F40]">Header Identity Display</div>
                  <div className="grid grid-cols-1 gap-2">
                    {HEADER_IDENTITY_MODES.map((opt) => {
                      const isSelected = currentIdentity.headerMode === opt.id;
                      const isLocked = Boolean(
                        opt.requiresLogoEntitlement && !entitlements.canUseCustomHeaderLogo
                      );
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            if (isLocked) {
                              openSmartUpgradeModal(
                                'Custom Celebration Logo',
                                4,
                                'addon_remove_branding'
                              );
                              return;
                            }
                            updateIdentityConfig((prev) => ({
                              ...prev,
                              headerMode: opt.id as HeaderIdentityMode,
                            }));
                          }}
                          className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-start justify-between gap-2 ${
                            isSelected
                              ? 'border-[#782F40] bg-[#782F40]/5 ring-1 ring-[#782F40]'
                              : 'border-[#E4D5C3] bg-[#FAF7F2] hover:border-[#782F40]/50'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-[#262626] flex items-center gap-1.5">
                              <span>{opt.label}</span>
                              {isLocked && <Lock className="w-3 h-3 text-[#782F40]" />}
                            </div>
                            <p className="text-[11px] text-[#262626]/70 mt-0.5 leading-snug">
                              {opt.description}
                            </p>
                          </div>
                          {isSelected && (
                            <CheckCircle2 className="w-4 h-4 text-[#782F40] shrink-0 mt-0.5" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Editable Honoree Initials */}
                <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <label className="font-bold text-[#262626]" htmlFor="studio-identity-initials">
                      Monogram / Header Initials
                    </label>
                    <span className="text-[11px] text-[#782F40] font-semibold">
                      Preview: {computedInitials}
                    </span>
                  </div>
                  <input
                    id="studio-identity-initials"
                    type="text"
                    maxLength={14}
                    value={currentIdentity.customInitials || ''}
                    onChange={(e) =>
                      updateIdentityConfig((prev) => ({
                        ...prev,
                        customInitials: e.target.value,
                      }))
                    }
                    placeholder={`Auto: ${computeCelebrationInitials(
                      snapshot.partnerOne,
                      isDualHonoree ? snapshot.partnerTwo : '',
                      '',
                      studioPreviewWedding.coupleNames
                    )}`}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs font-semibold"
                  />
                </div>

                {/* 5 Personalised Monogram Styles */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#782F40]">Personalised Monogram Style</span>
                    <span className="text-[11px] text-[#262626]/65">
                      {entitlements.canUseCoutureMonogramStyles
                        ? 'All 5 Styles Unlocked'
                        : '2 Free · 3 Couture (Saubhagya+)'}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {MONOGRAM_STYLES.map((styleMeta) => {
                      const isSelected = currentIdentity.monogramStyle === styleMeta.id;
                      const isLocked =
                        styleMeta.isCouture && !entitlements.canUseCoutureMonogramStyles;
                      return (
                        <button
                          key={styleMeta.id}
                          type="button"
                          onClick={() => {
                            if (isLocked) {
                              openSmartUpgradeModal('Couture Monogram Frames', 2);
                              return;
                            }
                            updateIdentityConfig((prev) => ({
                              ...prev,
                              headerMode: 'monogram',
                              monogramStyle: styleMeta.id as MonogramStyleId,
                            }));
                          }}
                          className={`p-2.5 rounded-xl border text-left flex items-center gap-2.5 cursor-pointer transition-all ${
                            isSelected
                              ? 'border-[#782F40] bg-[#782F40]/5 ring-1 ring-[#782F40]'
                              : 'border-[#E4D5C3] bg-white hover:border-[#782F40]/45'
                          }`}
                        >
                          <div className="shrink-0">
                            <CelebrationMonogramBadge
                              mode="monogram"
                              initials={computedInitials}
                              celebrationDisplayName={studioPreviewWedding.coupleNames}
                              monogramStyle={styleMeta.id}
                              primaryColor={
                                snapshot.themeConfig.primaryColor ||
                                activeThemeSpecForIdentity.primaryColor
                              }
                              accentColor={
                                snapshot.themeConfig.accentColor ||
                                activeThemeSpecForIdentity.accentColor
                              }
                              surfaceBg={activeThemeSpecForIdentity.surfaceBg}
                              isDarkTheme={Boolean(activeThemeSpecForIdentity.isDarkTheme)}
                              size="sm"
                              showSecondaryTitleWithMonogram={false}
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-[#262626] flex items-center gap-1">
                              <span className="truncate">{styleMeta.label}</span>
                              {isLocked && <Lock className="w-3 h-3 text-[#782F40] shrink-0" />}
                            </div>
                            <div className="text-[10px] text-[#262626]/65 line-clamp-2">
                              {styleMeta.description}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Custom Celebration Logo Upload & HTTPS URL */}
                <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#782F40]">Custom Celebration Logo</span>
                    {!entitlements.canUseCustomHeaderLogo && (
                      <button
                        type="button"
                        onClick={() =>
                          openSmartUpgradeModal('Custom Celebration Logo', 4, 'addon_remove_branding')
                        }
                        className="text-[11px] font-semibold text-[#782F40] inline-flex items-center gap-1 underline cursor-pointer"
                      >
                        <Lock className="w-3 h-3" />
                        <span>Maharaja+ / ₹299</span>
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      ref={logoInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => handleFileUpload(e.target.files?.[0], 'logo')}
                    />
                    <button
                      type="button"
                      disabled={uploadingSlot === 'logo'}
                      onClick={() => {
                        if (!entitlements.canUseCustomHeaderLogo) {
                          openSmartUpgradeModal(
                            'Custom Celebration Logo',
                            4,
                            'addon_remove_branding'
                          );
                          return;
                        }
                        logoInputRef.current?.click();
                      }}
                      className="px-3 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:border-[#782F40]"
                    >
                      <Upload className="w-3.5 h-3.5 text-[#782F40]" />
                      <span>{uploadingSlot === 'logo' ? 'Uploading...' : 'Upload Logo'}</span>
                    </button>
                    <input
                      type="url"
                      value={currentIdentity.customLogoUrl || ''}
                      onChange={(e) => {
                        if (!entitlements.canUseCustomHeaderLogo) {
                          openSmartUpgradeModal(
                            'Custom Celebration Logo',
                            4,
                            'addon_remove_branding'
                          );
                          return;
                        }
                        updateIdentityConfig((prev) => ({
                          ...prev,
                          headerMode: 'custom_logo',
                          customLogoUrl: e.target.value,
                        }));
                      }}
                      placeholder="https://... custom crest PNG/WebP"
                      className="flex-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                    />
                  </div>
                </div>

                {/* Header Share Button Toggle */}
                <label className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] flex items-center justify-between text-xs cursor-pointer">
                  <span className="font-semibold">Show Share Button in Celebration Header</span>
                  <input
                    type="checkbox"
                    checked={currentIdentity.showShareButton !== false}
                    onChange={(e) =>
                      updateIdentityConfig((prev) => ({
                        ...prev,
                        showShareButton: e.target.checked,
                      }))
                    }
                  />
                </label>

                {/* Live Browser Tab, SVG Favicon & WhatsApp Share Preview */}
                <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-3">
                  <div className="text-xs font-bold text-[#782F40]">
                    Browser Tab, Favicon &amp; WhatsApp Preview
                  </div>

                  {/* Mock Browser Tab Strip */}
                  <div className="rounded-lg border border-[#E4D5C3] bg-white px-3 py-2 flex items-center gap-2.5 shadow-2xs">
                    <img
                      src={liveBrowserPreviewMeta.faviconHref}
                      alt="Dynamic Favicon Preview"
                      className="w-4 h-4 rounded-xs shrink-0"
                    />
                    <span className="text-xs font-semibold text-[#262626] truncate flex-1">
                      {liveBrowserPreviewMeta.title}
                    </span>
                    <span className="text-[10px] font-mono text-[#262626]/55 shrink-0">
                      /{activeCategoryProfile.slug === 'wedding' ? 'w' : 'c'}/
                      {slugCheck.normalizedSlug || activeWedding.slug}
                    </span>
                  </div>

                  <div className="space-y-2">
                    <div>
                      <label className="block text-[11px] font-semibold mb-1">
                        Custom Browser Tab Title (Optional)
                      </label>
                      <input
                        type="text"
                        maxLength={110}
                        value={currentIdentity.browserTitle || ''}
                        onChange={(e) =>
                          updateIdentityConfig((prev) => ({
                            ...prev,
                            browserTitle: e.target.value,
                          }))
                        }
                        placeholder={liveBrowserPreviewMeta.title}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold mb-1">
                        Custom Share Preview Description (Optional)
                      </label>
                      <textarea
                        rows={2}
                        maxLength={220}
                        value={currentIdentity.browserDescription || ''}
                        onChange={(e) =>
                          updateIdentityConfig((prev) => ({
                            ...prev,
                            browserDescription: e.target.value,
                          }))
                        }
                        placeholder={liveBrowserPreviewMeta.description}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                      />
                    </div>
                  </div>

                  {/* WhatsApp Link Preview Card */}
                  <div className="rounded-xl border border-emerald-200 bg-white overflow-hidden">
                    <div className="px-3 py-1.5 bg-emerald-50 border-b border-emerald-100 flex items-center justify-between text-[10px] font-bold text-emerald-900 uppercase tracking-wider">
                      <span>WhatsApp / Social Share Card</span>
                      {liveBrowserPreviewMeta.privacyRedacted && (
                        <span className="text-amber-800">Private Mode Redacted</span>
                      )}
                    </div>
                    {liveBrowserPreviewMeta.whatsappPreview.imageUrl && (
                      <img
                        src={liveBrowserPreviewMeta.whatsappPreview.imageUrl}
                        alt="WhatsApp Share Preview"
                        className="w-full h-24 object-cover"
                      />
                    )}
                    <div className="p-2.5 space-y-0.5 text-xs">
                      <div className="text-[10px] font-mono text-[#262626]/55">
                        {liveBrowserPreviewMeta.whatsappPreview.domainLine}
                      </div>
                      <div className="font-bold text-[#262626] truncate">
                        {liveBrowserPreviewMeta.whatsappPreview.title}
                      </div>
                      <p className="text-[11px] text-[#262626]/75 line-clamp-2">
                        {liveBrowserPreviewMeta.whatsappPreview.description}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Footer White-Label Branding Toggle */}
                <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold text-[#782F40]">
                    <span>Footer Branding Removal (Powered by ShagunShri)</span>
                    {!entitlements.canRemoveBranding && <Lock className="w-3.5 h-3.5" />}
                  </div>
                  <p className="text-[11px] text-[#262626]/70 leading-snug">
                    Header branding removal is already free on every plan. Optional footer branding removal unlocks with Rajsi / Shahi or the ₹299 Remove Branding Add-On.
                  </p>
                  <label className="flex items-center justify-between text-xs font-semibold pt-1 cursor-pointer">
                    <span>Hide ShagunShri Footer Attribution</span>
                    <input
                      type="checkbox"
                      checked={Boolean(snapshot.themeConfig.hideShagunShriBranding)}
                      onChange={(e) => {
                        if (!entitlements.canRemoveBranding) {
                          openSmartUpgradeModal(
                            'Remove ShagunShri Footer Branding',
                            5,
                            'addon_remove_branding'
                          );
                          return;
                        }
                        commitSnapshotUpdate((prev) => ({
                          ...prev,
                          themeConfig: {
                            ...prev.themeConfig,
                            hideShagunShriBranding: e.target.checked,
                          },
                        }));
                      }}
                    />
                  </label>
                </div>
              </div>
            )}

            {/* 4. ITINERARY */}
            {activeTool === 'itinerary' && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                    Ceremony Itinerary &amp; Schedule
                  </h3>
                  <p className="text-xs text-[#262626]/70 mt-0.5">
                    Events added here immediately power the Itinerary tile on your live website preview and public page.
                  </p>
                </div>

                {snapshot.events.length === 0 && (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                    <strong>Setup Required:</strong> Add at least one ceremony or gathering so guests opening your Itinerary tile see full timing &amp; venue details.
                  </div>
                )}

                <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-2.5">
                  <div className="text-xs font-bold text-[#782F40]">Add Ceremony / Event</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={newEventTitle}
                      onChange={(e) => setNewEventTitle(e.target.value)}
                      placeholder="Ceremony Name (e.g. Sangeet Night)"
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                    />
                    <input
                      type="text"
                      value={newEventDate}
                      onChange={(e) => setNewEventDate(e.target.value)}
                      placeholder="Date (e.g. 20 November 2026)"
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                    />
                    <input
                      type="text"
                      value={newEventTime}
                      onChange={(e) => setNewEventTime(e.target.value)}
                      placeholder="Time (e.g. 7:00 PM Onwards)"
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                    />
                    <input
                      type="text"
                      value={newEventVenue}
                      onChange={(e) => setNewEventVenue(e.target.value)}
                      placeholder="Venue / Courtyard"
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                    />
                  </div>
                  <input
                    type="text"
                    value={newEventDressCode}
                    onChange={(e) => setNewEventDressCode(e.target.value)}
                    placeholder="Optional Dress Code / Note (e.g. Regal Ethnic)"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newEventTitle.trim()) {
                        onNotify('Enter a ceremony title before adding to your itinerary.');
                        return;
                      }
                      const created: WeddingEventItem = {
                        id: `ev-${Date.now().toString(36)}`,
                        title: sanitizeStudioCopy(newEventTitle, 80) || 'Ceremony',
                        date: sanitizeStudioCopy(newEventDate, 60) || snapshot.weddingDate || 'Date TBA',
                        time: sanitizeStudioCopy(newEventTime, 40) || 'Evening',
                        venue: sanitizeStudioCopy(newEventVenue, 140) || snapshot.venue || snapshot.city || 'Main Venue',
                        dressCode: sanitizeStudioCopy(newEventDressCode, 80) || 'Festive Attire',
                        description: '',
                      };
                      commitSnapshotUpdate((prev) => ({
                        ...prev,
                        events: [...prev.events, created],
                      }));
                      setNewEventTitle('');
                      setNewEventDate('');
                      setNewEventTime('');
                      setNewEventVenue('');
                      setNewEventDressCode('');
                      onNotify(`Added "${created.title}" to your draft Itinerary.`);
                    }}
                    className="w-full py-2 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Event to Itinerary</span>
                  </button>
                </div>

                {snapshot.events.length > 0 && (
                  <div className="space-y-2.5">
                    {snapshot.events.map((ev, idx) => (
                      <div
                        key={ev.id}
                        className="p-3 rounded-xl bg-white border border-[#E4D5C3] space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-[#782F40] tabular-nums">
                            Event #{idx + 1}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() =>
                                commitSnapshotUpdate((prev) => {
                                  const next = [...prev.events];
                                  const [moved] = next.splice(idx, 1);
                                  next.splice(idx - 1, 0, moved);
                                  return { ...prev, events: next };
                                })
                              }
                              className="p-1 rounded bg-[#FAF7F2] border border-[#E4D5C3] disabled:opacity-35 cursor-pointer"
                              title="Move Up"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === snapshot.events.length - 1}
                              onClick={() =>
                                commitSnapshotUpdate((prev) => {
                                  const next = [...prev.events];
                                  const [moved] = next.splice(idx, 1);
                                  next.splice(idx + 1, 0, moved);
                                  return { ...prev, events: next };
                                })
                              }
                              className="p-1 rounded bg-[#FAF7F2] border border-[#E4D5C3] disabled:opacity-35 cursor-pointer"
                              title="Move Down"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                commitSnapshotUpdate((prev) => ({
                                  ...prev,
                                  events: prev.events.filter((item) => item.id !== ev.id),
                                }))
                              }
                              className="p-1 rounded text-red-700 hover:bg-red-50 cursor-pointer"
                              title="Remove Event"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={ev.title}
                            onChange={(e) =>
                              commitSnapshotUpdate((prev) => ({
                                ...prev,
                                events: prev.events.map((item) =>
                                  item.id === ev.id ? { ...item, title: e.target.value } : item
                                ),
                              }))
                            }
                            placeholder="Title"
                            className="px-2.5 py-1.5 rounded bg-[#FAF7F2] border border-[#E4D5C3] text-xs font-semibold"
                          />
                          <input
                            type="text"
                            value={ev.date}
                            onChange={(e) =>
                              commitSnapshotUpdate((prev) => ({
                                ...prev,
                                events: prev.events.map((item) =>
                                  item.id === ev.id ? { ...item, date: e.target.value } : item
                                ),
                              }))
                            }
                            placeholder="Date"
                            className="px-2.5 py-1.5 rounded bg-[#FAF7F2] border border-[#E4D5C3] text-xs"
                          />
                          <input
                            type="text"
                            value={ev.time}
                            onChange={(e) =>
                              commitSnapshotUpdate((prev) => ({
                                ...prev,
                                events: prev.events.map((item) =>
                                  item.id === ev.id ? { ...item, time: e.target.value } : item
                                ),
                              }))
                            }
                            placeholder="Time"
                            className="px-2.5 py-1.5 rounded bg-[#FAF7F2] border border-[#E4D5C3] text-xs"
                          />
                          <input
                            type="text"
                            value={ev.venue}
                            onChange={(e) =>
                              commitSnapshotUpdate((prev) => ({
                                ...prev,
                                events: prev.events.map((item) =>
                                  item.id === ev.id ? { ...item, venue: e.target.value } : item
                                ),
                              }))
                            }
                            placeholder="Venue"
                            className="px-2.5 py-1.5 rounded bg-[#FAF7F2] border border-[#E4D5C3] text-xs"
                          />
                        </div>
                        <input
                          type="text"
                          value={ev.dressCode || ''}
                          onChange={(e) =>
                            commitSnapshotUpdate((prev) => ({
                              ...prev,
                              events: prev.events.map((item) =>
                                item.id === ev.id
                                  ? { ...item, dressCode: e.target.value }
                                  : item
                              ),
                            }))
                          }
                          placeholder="Attire / Dress Code"
                          className="w-full px-2.5 py-1.5 rounded bg-[#FAF7F2] border border-[#E4D5C3] text-xs"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 5. LOCATION & VENUE DIRECTIONS */}
            {activeTool === 'location' && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                    Venue &amp; Directions
                  </h3>
                  <p className="text-xs text-[#262626]/70 mt-0.5">
                    Configure the location card, arrival instructions, and Google Maps link opened inside the Location tile.
                  </p>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Venue Name / Address
                    </label>
                    <input
                      type="text"
                      value={snapshot.venue}
                      onChange={(e) =>
                        commitSnapshotUpdate((prev) => ({ ...prev, venue: e.target.value }))
                      }
                      placeholder="e.g. Rambagh Heritage Courtyard"
                      className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">City</label>
                    <input
                      type="text"
                      value={snapshot.city}
                      onChange={(e) =>
                        commitSnapshotUpdate((prev) => ({ ...prev, city: e.target.value }))
                      }
                      placeholder="e.g. Jaipur"
                      className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Directions &amp; Arrival Notes
                    </label>
                    <textarea
                      rows={3}
                      value={snapshot.themeConfig.venueDirectionsNote || ''}
                      onChange={(e) =>
                        commitSnapshotUpdate((prev) => ({
                          ...prev,
                          themeConfig: {
                            ...prev.themeConfig,
                            venueDirectionsNote: e.target.value,
                          },
                        }))
                      }
                      placeholder="Landmark guidance, valet gate, or nearest metro/airport arrival tip..."
                      className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Google Maps Search Query Override (Optional)
                    </label>
                    <input
                      type="text"
                      value={snapshot.themeConfig.venueMapQuery || ''}
                      onChange={(e) =>
                        commitSnapshotUpdate((prev) => ({
                          ...prev,
                          themeConfig: {
                            ...prev.themeConfig,
                            venueMapQuery: e.target.value,
                          },
                        }))
                      }
                      placeholder={`${snapshot.venue || 'Celebration Venue'} ${snapshot.city || ''}`.trim()}
                      className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs"
                    />
                  </div>
                </div>

                <label className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] flex items-center justify-between text-xs font-semibold cursor-pointer">
                  <span>Hide Full Street Address Publicly (Unlisted / Family Safety)</span>
                  <input
                    type="checkbox"
                    checked={Boolean(snapshot.privacy.hideVenue)}
                    onChange={(e) =>
                      commitSnapshotUpdate((prev) => ({
                        ...prev,
                        privacy: { ...prev.privacy, hideVenue: e.target.checked },
                      }))
                    }
                  />
                </label>

                <div className="p-3 rounded-xl bg-white border border-[#E4D5C3] text-[11px] space-y-1">
                  <div className="font-bold text-[#782F40]">Live Location Tile Summary</div>
                  <div className="text-[#262626]/75">
                    {snapshot.privacy.hideVenue
                      ? `Displayed publicly: ${snapshot.city || 'Private Celebration Venue'} (exact address protected)`
                      : [snapshot.venue, snapshot.city].filter(Boolean).join(', ') ||
                        'Setup Required — enter Venue & City above.'}
                  </div>
                </div>
              </div>
            )}

            {/* 6. OUR MOMENTS & STORY */}
            {activeTool === 'our_moments' && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                    Our Moments &amp; Celebration Story
                  </h3>
                  <p className="text-xs text-[#262626]/70 mt-0.5">
                    Author your heartfelt story excerpt, full narrative, and milestone cards for the Our Story / Moments tile.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Story Headline Excerpt
                  </label>
                  <input
                    type="text"
                    value={snapshot.storyExcerpt}
                    onChange={(e) =>
                      commitSnapshotUpdate((prev) => ({
                        ...prev,
                        storyExcerpt: e.target.value,
                      }))
                    }
                    placeholder="Short poetic opening quote or subtitle..."
                    className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Full Celebration Narrative
                  </label>
                  <textarea
                    rows={4}
                    value={snapshot.fullStory}
                    onChange={(e) =>
                      commitSnapshotUpdate((prev) => ({
                        ...prev,
                        fullStory: e.target.value,
                      }))
                    }
                    placeholder="Share how your journey began and what this milestone means to your family..."
                    className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs"
                  />
                </div>

                <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-2.5">
                  <div className="text-xs font-bold text-[#782F40]">Add Timeline Milestone</div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={newMilestoneYear}
                      onChange={(e) => setNewMilestoneYear(e.target.value)}
                      placeholder="Year / Month"
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                    />
                    <input
                      type="text"
                      value={newMilestoneTitle}
                      onChange={(e) => setNewMilestoneTitle(e.target.value)}
                      placeholder="Milestone Title"
                      className="sm:col-span-2 px-2.5 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={newMilestoneDescription}
                    onChange={(e) => setNewMilestoneDescription(e.target.value)}
                    placeholder="Short memory for this milestone..."
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newMilestoneTitle.trim()) {
                        onNotify('Enter a milestone title first.');
                        return;
                      }
                      const created: RelationshipMilestone = {
                        id: `ms-${Date.now().toString(36)}`,
                        year: sanitizeStudioCopy(newMilestoneYear, 40) || 'Moment',
                        title: sanitizeStudioCopy(newMilestoneTitle, 90) || 'Milestone',
                        description: sanitizeStudioCopy(newMilestoneDescription, 320),
                      };
                      commitSnapshotUpdate((prev) => ({
                        ...prev,
                        milestones: [...prev.milestones, created],
                      }));
                      setNewMilestoneYear('');
                      setNewMilestoneTitle('');
                      setNewMilestoneDescription('');
                      onNotify(`Added "${created.title}" to Our Moments.`);
                    }}
                    className="w-full py-2 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Milestone</span>
                  </button>
                </div>

                {snapshot.milestones.length > 0 && (
                  <div className="space-y-2">
                    {snapshot.milestones.map((ms) => (
                      <div
                        key={ms.id}
                        className="p-3 rounded-xl bg-white border border-[#E4D5C3] space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-[#782F40]">
                            {ms.year} · {ms.title}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              commitSnapshotUpdate((prev) => ({
                                ...prev,
                                milestones: prev.milestones.filter((item) => item.id !== ms.id),
                              }))
                            }
                            className="p-1 rounded text-red-700 hover:bg-red-50 cursor-pointer"
                            title="Delete Milestone"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        {ms.description && (
                          <p className="text-[11px] text-[#262626]/75 leading-relaxed">
                            {ms.description}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 7. PHOTO GALLERY */}
            {activeTool === 'photo_gallery' && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                    Celebration Photo Gallery
                  </h3>
                  <p className="text-xs text-[#262626]/70 mt-0.5">
                    Curate photographs shown when guests tap the Photo Gallery tile.
                  </p>
                </div>

                <input
                  ref={galleryInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    handleFileUpload(e.target.files?.[0], 'gallery');
                    e.target.value = '';
                  }}
                />

                <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#782F40]">Add Photograph</span>
                    <button
                      type="button"
                      onClick={() => galleryInputRef.current?.click()}
                      disabled={uploadingSlot === 'gallery'}
                      className="px-3 py-1.5 rounded-lg bg-[#782F40] text-white text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadingSlot === 'gallery' ? 'Uploading…' : 'Upload File'}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <select
                      value={newGalleryUrl}
                      onChange={(e) => setNewGalleryUrl(e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                    >
                      {CURATED_STUDIO_GALLERY_ASSETS.map((asset) => (
                        <option key={asset.id} value={asset.url}>
                          {asset.label}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={newGalleryTag}
                      onChange={(e) => setNewGalleryTag(e.target.value)}
                      placeholder="Tag (e.g. Haldi, Portrait)"
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                    />
                  </div>
                  <input
                    type="text"
                    value={newGalleryCaption}
                    onChange={(e) => setNewGalleryCaption(e.target.value)}
                    placeholder="Photo caption..."
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const created: GalleryPhoto = {
                        id: `gal-${Date.now().toString(36)}`,
                        url: sanitizeStudioUrl(newGalleryUrl, SHAGUNLY_IMAGES.demoCouple),
                        caption:
                          sanitizeStudioCopy(newGalleryCaption, 140) ||
                          `${snapshot.partnerOne || 'Celebration'} Memory`,
                        eventTag: sanitizeStudioCopy(newGalleryTag, 60) || 'Ceremony',
                        orderIndex: snapshot.gallery.length,
                      };
                      commitSnapshotUpdate((prev) => ({
                        ...prev,
                        gallery: [...prev.gallery, created],
                      }));
                      setNewGalleryCaption('');
                      onNotify('Added photo to draft Photo Gallery.');
                    }}
                    className="w-full py-2 rounded-lg bg-white border border-[#782F40] text-[#782F40] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Selected Preset Photo</span>
                  </button>
                </div>

                {snapshot.gallery.length === 0 ? (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                    No gallery photographs yet. Upload a picture or add a curated preset above.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {snapshot.gallery.map((ph, idx) => (
                      <div
                        key={ph.id}
                        className="p-2.5 rounded-xl bg-white border border-[#E4D5C3] flex items-center gap-3"
                      >
                        <img
                          src={ph.url}
                          alt={ph.caption || ph.eventTag}
                          className="w-14 h-12 rounded-lg object-cover border border-[#E4D5C3] shrink-0"
                        />
                        <div className="min-w-0 flex-1 space-y-1">
                          <input
                            type="text"
                            value={ph.caption}
                            onChange={(e) =>
                              commitSnapshotUpdate((prev) => ({
                                ...prev,
                                gallery: prev.gallery.map((item) =>
                                  item.id === ph.id
                                    ? { ...item, caption: e.target.value }
                                    : item
                                ),
                              }))
                            }
                            className="w-full px-2 py-1 rounded bg-[#FAF7F2] border border-[#E4D5C3] text-xs font-medium"
                          />
                          <div className="text-[10px] text-[#782F40] font-semibold">
                            {ph.eventTag} · #{idx + 1}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            commitSnapshotUpdate((prev) => ({
                              ...prev,
                              gallery: prev.gallery.filter((item) => item.id !== ph.id),
                            }))
                          }
                          className="p-1.5 rounded text-red-700 hover:bg-red-50 cursor-pointer shrink-0"
                          title="Remove Photo"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 8. GIFT WISHLIST */}
            {activeTool === 'gift_wishlist' && (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                      Gift Wishlist
                    </h3>
                    <p className="text-xs text-[#262626]/70 mt-0.5">
                      Featured directly on your website landing page with 0% ShagunShri commission.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigateDashboardSection('wishlist')}
                    className="px-2.5 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-[11px] font-semibold text-[#782F40] cursor-pointer shrink-0"
                  >
                    Full Manager →
                  </button>
                </div>

                {/* Premium Minimal Wishlist Appearance Controls */}
                <WishlistAppearanceControls
                  value={snapshot.themeConfig.wishlistAppearance}
                  onChange={(nextAppearance) =>
                    commitSnapshotUpdate((prev) => ({
                      ...prev,
                      themeConfig: {
                        ...prev.themeConfig,
                        wishlistAppearance: nextAppearance,
                      },
                    }))
                  }
                  hideTargetAmountsPrivacy={Boolean(snapshot.privacy.hideTargetAmounts)}
                  onToggleHideTargetAmountsPrivacy={(hide) =>
                    commitSnapshotUpdate((prev) => ({
                      ...prev,
                      privacy: { ...prev.privacy, hideTargetAmounts: hide },
                    }))
                  }
                />

                {/* Public Wishlist Privacy Toggles */}
                <div className="space-y-2">
                  <label className="p-2.5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] flex items-center justify-between text-xs cursor-pointer">
                    <span>Hide Target Amounts Publicly</span>
                    <input
                      type="checkbox"
                      checked={Boolean(snapshot.privacy.hideTargetAmounts)}
                      onChange={(e) =>
                        commitSnapshotUpdate((prev) => ({
                          ...prev,
                          privacy: { ...prev.privacy, hideTargetAmounts: e.target.checked },
                        }))
                      }
                    />
                  </label>
                  <label className="p-2.5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] flex items-center justify-between text-xs cursor-pointer">
                    <span>Hide Contribution Progress Bars Publicly</span>
                    <input
                      type="checkbox"
                      checked={Boolean(snapshot.privacy.hideContributionProgress)}
                      onChange={(e) =>
                        commitSnapshotUpdate((prev) => ({
                          ...prev,
                          privacy: {
                            ...prev.privacy,
                            hideContributionProgress: e.target.checked,
                          },
                        }))
                      }
                    />
                  </label>
                </div>

                {/* Quick Add Wishlist Goal */}
                <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-2.5">
                  <div className="text-xs font-bold text-[#782F40]">Quick Add Wishlist Goal</div>
                  <input
                    type="text"
                    value={newWishTitle}
                    onChange={(e) => setNewWishTitle(e.target.value)}
                    placeholder="Goal Title (e.g. Kyoto Cherry Blossom Honeymoon)"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={newWishCategory}
                      onChange={(e) => setNewWishCategory(e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                    >
                      {WISHLIST_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min={500}
                      max={10000000}
                      value={newWishTarget}
                      onChange={(e) => setNewWishTarget(Number(e.target.value) || 25000)}
                      placeholder="Target INR"
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs tabular-nums"
                    />
                  </div>
                  <input
                    type="text"
                    value={newWishDescription}
                    onChange={(e) => setNewWishDescription(e.target.value)}
                    placeholder="Short heartfelt description..."
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                  />
                  <button
                    type="button"
                    disabled={entitlements.isReadOnlyExpired}
                    onClick={() => {
                      if (!activeWedding.id) return;
                      if (!newWishTitle.trim()) {
                        onNotify('Enter a wishlist goal title first.');
                        return;
                      }
                      const cleanWishDesc = sanitizeStudioCopy(newWishDescription, 240);
                      addWishlistGoal(activeWedding.id, {
                        title: sanitizeStudioCopy(newWishTitle, 100),
                        category: newWishCategory,
                        targetAmount: Math.max(500, Number(newWishTarget) || 25000),
                        description: cleanWishDesc,
                        coupleNote:
                          cleanWishDesc ||
                          'Thank you for showering our celebration with warmth and blessings!',
                        suggestedAmounts: [501, 1001, 2101, 5001],
                        image: SHAGUNLY_IMAGES.goalHoneymoon,
                        isActive: true,
                      });
                      setNewWishTitle('');
                      setNewWishDescription('');
                      onNotify('Added gift goal to your Celebration Wishlist.');
                    }}
                    className="w-full py-2 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Gift Wishlist Goal</span>
                  </button>
                </div>

                {/* Current Wishlist Goals */}
                <div className="space-y-2">
                  {(activeWedding.wishlist || []).map((goal) => {
                    const isActive = goal.isActive !== false;
                    return (
                      <div
                        key={goal.id}
                        className="p-3 rounded-xl bg-white border border-[#E4D5C3] flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-[#262626] truncate">{goal.title}</div>
                          <div className="text-[11px] text-[#262626]/65 tabular-nums">
                            {goal.category} · Target ₹{goal.targetAmount.toLocaleString('en-IN')}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              activeWedding.id &&
                              updateWishlistGoal(activeWedding.id, goal.id, {
                                isActive: !isActive,
                              })
                            }
                            className={`px-2 py-1 rounded text-[10px] font-semibold cursor-pointer ${
                              isActive
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                : 'bg-stone-100 text-stone-700 border border-stone-200'
                            }`}
                          >
                            {isActive ? 'Visible' : 'Hidden'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              activeWedding.id && deleteWishlistGoal(activeWedding.id, goal.id)
                            }
                            className="p-1 rounded text-red-700 hover:bg-red-50 cursor-pointer"
                            title="Delete Goal"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 9. WEBSITE SECTIONS, LAYOUT MODE & MEMORIES BOOK */}
            {activeTool === 'website_sections' && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                    Website Layout, Section Tabs &amp; Memories
                  </h3>
                  <p className="text-xs text-[#262626]/70 mt-0.5">
                    Choose between Modular Interactive Tiles or Classic Scroll, customise tile icons &amp; headings, and sync Phase 3 ceremony schedules.
                  </p>
                </div>

                {/* Public Website Layout Style Selector (All 7 Memberships) */}
                <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-bold text-[#782F40] flex items-center gap-1.5">
                      <LayoutGrid className="w-3.5 h-3.5" />
                      <span>Public Website Layout Style</span>
                    </div>
                    <span className="text-[10px] font-semibold text-[#262626]/65">
                      All Plans Included
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    {WEBSITE_LAYOUT_OPTIONS.map((opt) => {
                      const activeLayout =
                        resolveEffectiveWebsiteLayout(snapshot.themeConfig) === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            commitSnapshotUpdate((prev) => ({
                              ...prev,
                              themeConfig: {
                                ...prev.themeConfig,
                                websiteLayout: opt.id as WebsiteLayoutStyleId,
                              },
                            }))
                          }
                          className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                            activeLayout
                              ? 'bg-white border-[#782F40] shadow-xs'
                              : 'bg-white/70 border-[#E4D5C3] hover:border-[#782F40]/45'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#262626]">
                              {opt.label}
                            </span>
                            <span
                              className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                                activeLayout
                                  ? 'bg-[#782F40] text-white'
                                  : 'bg-[#FAF7F2] text-[#782F40] border border-[#E4D5C3]'
                              }`}
                            >
                              {activeLayout ? 'Selected' : opt.badge}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#262626]/70 mt-1 leading-snug">
                            {opt.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[11px] text-[#262626]/70">
                    In <strong>Premium Tab Grid</strong> and <strong>Elegant Tile List</strong>, your cover hero, countdown, and <strong>Gift Wishlist</strong> remain directly visible on the main landing page while selected sections open as large interactive tabs.
                  </p>
                </div>

                {/* Single Source of Truth Phase 3 Schedule Link */}
                <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] flex items-center justify-between gap-2 text-xs">
                  <div className="space-y-0.5">
                    <div className="font-semibold text-[#782F40] flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>Phase 3 Ceremony Schedule Linked</span>
                    </div>
                    <div className="text-[11px] text-[#262626]/70">
                      {(activeWedding.events || []).length} ceremonies active on your itinerary.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigateDashboardSection('guests')}
                    className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E4D5C3] font-semibold text-[#782F40] cursor-pointer shrink-0"
                  >
                    Manage Events
                  </button>
                </div>

                {/* Drag & Drop / Reorderable 15 Sections */}
                <div className="space-y-2">
                  {sortedSections.map((sec, index) => {
                    const meta = WEBSITE_SECTION_CATALOG.find((m) => m.id === sec.id);
                    const isMemories = sec.id === 'memories';
                    const memoriesLocked = isMemories && !entitlements.canUseMemoriesBook;
                    const isInteractiveTile = MODULAR_INTERACTIVE_SECTION_IDS.includes(sec.id);

                    return (
                      <div
                        key={sec.id}
                        draggable={entitlements.canReorderSections}
                        onDragStart={() => setDraggedSectionId(sec.id)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => handleDropSection(sec.id)}
                        className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <GripVertical className="w-3.5 h-3.5 text-[#262626]/40 shrink-0 cursor-grab" />
                            <div className="min-w-0">
                              <span className="text-xs font-bold text-[#262626] truncate block">
                                {meta?.label || sec.id}
                              </span>
                              {sec.id === 'wishlist' && (
                                <span className="text-[10px] text-[#782F40] font-medium block">
                                  Pinned directly on Landing Page in Modular Tab layouts
                                </span>
                              )}
                            </div>
                            {memoriesLocked && <Lock className="w-3 h-3 text-[#782F40] shrink-0" />}
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleMoveSection(sec.id, 'up')}
                              disabled={index === 0}
                              className="p-1 rounded bg-white border border-[#E4D5C3] disabled:opacity-35 cursor-pointer"
                              title="Move Up"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveSection(sec.id, 'down')}
                              disabled={index === sortedSections.length - 1}
                              className="p-1 rounded bg-white border border-[#E4D5C3] disabled:opacity-35 cursor-pointer"
                              title="Move Down"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                            <input
                              type="checkbox"
                              checked={sec.enabled}
                              onChange={(e) => {
                                if (memoriesLocked) {
                                  openSmartUpgradeModal(
                                    'Celebration Memories Book',
                                    4,
                                    'addon_memories_book'
                                  );
                                  return;
                                }
                                const nextVisKey =
                                  sec.id === 'schedule'
                                    ? 'events'
                                    : sec.id === 'thank_you'
                                    ? 'thankYou'
                                    : sec.id;
                                commitSnapshotUpdate((prev) => ({
                                  ...prev,
                                  themeConfig: {
                                    ...prev.themeConfig,
                                    sectionVisibility: {
                                      ...prev.themeConfig.sectionVisibility,
                                      story: prev.themeConfig.sectionVisibility?.story ?? true,
                                      milestones:
                                        prev.themeConfig.sectionVisibility?.milestones ?? true,
                                      wishlist:
                                        prev.themeConfig.sectionVisibility?.wishlist ?? true,
                                      events: prev.themeConfig.sectionVisibility?.events ?? true,
                                      gallery: prev.themeConfig.sectionVisibility?.gallery ?? true,
                                      guestbook:
                                        prev.themeConfig.sectionVisibility?.guestbook ?? true,
                                      thankYou:
                                        prev.themeConfig.sectionVisibility?.thankYou ?? true,
                                      digital_invitation:
                                        prev.themeConfig.sectionVisibility?.digital_invitation ??
                                        true,
                                      [nextVisKey]: e.target.checked,
                                    },
                                    sections: sortedSections.map((item) =>
                                      item.id === sec.id
                                        ? { ...item, enabled: e.target.checked }
                                        : item
                                    ),
                                  },
                                }));
                              }}
                              className="accent-[#782F40] ml-1 cursor-pointer"
                            />
                          </div>
                        </div>

                        {sec.enabled && isInteractiveTile && (
                          <div className="grid grid-cols-1 gap-1.5">
                            {entitlements.canEditSectionCopy && (
                              <>
                                <input
                                  type="text"
                                  value={sec.customHeading ?? meta?.defaultHeading ?? ''}
                                  onChange={(e) =>
                                    commitSnapshotUpdate((prev) => ({
                                      ...prev,
                                      themeConfig: {
                                        ...prev.themeConfig,
                                        sections: sortedSections.map((item) =>
                                          item.id === sec.id
                                            ? { ...item, customHeading: e.target.value }
                                            : item
                                        ),
                                      },
                                    }))
                                  }
                                  placeholder="Tile / section heading"
                                  className="w-full px-2.5 py-1 rounded bg-white border border-[#E4D5C3] text-[11px]"
                                />
                                <input
                                  type="text"
                                  value={sec.customSubtitle ?? meta?.defaultSubtitle ?? ''}
                                  onChange={(e) =>
                                    commitSnapshotUpdate((prev) => ({
                                      ...prev,
                                      themeConfig: {
                                        ...prev.themeConfig,
                                        sections: sortedSections.map((item) =>
                                          item.id === sec.id
                                            ? { ...item, customSubtitle: e.target.value }
                                            : item
                                        ),
                                      },
                                    }))
                                  }
                                  placeholder="Short tile description (optional)"
                                  className="w-full px-2.5 py-1 rounded bg-white border border-[#E4D5C3] text-[11px]"
                                />
                              </>
                            )}
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10px] font-semibold text-[#262626]/70">
                                Tile Icon:
                              </span>
                              <select
                                aria-label={`Tile icon for ${meta?.label || sec.id}`}
                                value={sanitizeTileIconId(
                                  sec.safeIconId,
                                  meta?.defaultIconId || 'sparkles'
                                )}
                                onChange={(e) =>
                                  commitSnapshotUpdate((prev) => ({
                                    ...prev,
                                    themeConfig: {
                                      ...prev.themeConfig,
                                      sections: sortedSections.map((item) =>
                                        item.id === sec.id
                                          ? {
                                              ...item,
                                              safeIconId: e.target.value as WebsiteTileIconId,
                                            }
                                          : item
                                      ),
                                    },
                                  }))
                                }
                                className="px-2 py-1 rounded bg-white border border-[#E4D5C3] text-[11px] font-medium"
                              >
                                {SAFE_WEBSITE_TILE_ICONS.map((iconOpt) => (
                                  <option key={iconOpt.id} value={iconOpt.id}>
                                    {iconOpt.label}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                        )}

                        {sec.enabled && !isInteractiveTile && entitlements.canEditSectionCopy && (
                          <input
                            type="text"
                            value={sec.customHeading ?? meta?.defaultHeading ?? ''}
                            onChange={(e) =>
                              commitSnapshotUpdate((prev) => ({
                                ...prev,
                                themeConfig: {
                                  ...prev.themeConfig,
                                  sections: sortedSections.map((item) =>
                                    item.id === sec.id
                                      ? { ...item, customHeading: e.target.value }
                                      : item
                                  ),
                                },
                              }))
                            }
                            placeholder="Custom section heading"
                            className="w-full px-2.5 py-1 rounded bg-white border border-[#E4D5C3] text-[11px]"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Celebration Memories Book Manager */}
                <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#782F40]">
                      Celebration Memories Book ({(activeWedding.memories || []).length})
                    </span>
                    {!entitlements.canUseMemoriesBook && (
                      <button
                        type="button"
                        onClick={() =>
                          openSmartUpgradeModal(
                            'Celebration Memories Book',
                            4,
                            'addon_memories_book'
                          )
                        }
                        className="text-[11px] font-semibold text-[#782F40] underline cursor-pointer"
                      >
                        Unlock (Maharaja+ or ₹299)
                      </button>
                    )}
                  </div>

                  {entitlements.canUseMemoriesBook && (
                    <>
                      {/* Phase 5: Guest Photo Contribution & Gallery Layout Controls */}
                      <div className="p-2.5 rounded-lg bg-white border border-[#E4D5C3] space-y-2">
                        <label className="flex items-center justify-between text-xs font-semibold cursor-pointer">
                          <span>Allow Invited Guests to Contribute Photos</span>
                          <input
                            type="checkbox"
                            checked={
                              isChildRelatedCelebration({
                                category: snapshot.celebrationCategory,
                                coupleNames: snapshot.partnerOne,
                              })
                                ? snapshot.themeConfig.allowGuestMemoryUploads === true
                                : snapshot.themeConfig.allowGuestMemoryUploads !== false
                            }
                            onChange={(e) =>
                              commitSnapshotUpdate((prev) => ({
                                ...prev,
                                themeConfig: {
                                  ...prev.themeConfig,
                                  allowGuestMemoryUploads: e.target.checked,
                                },
                              }))
                            }
                          />
                        </label>
                        <p className="text-[11px] text-[#262626]/70">
                          {isChildRelatedCelebration({
                            category: snapshot.celebrationCategory,
                            coupleNames: snapshot.partnerOne,
                          })
                            ? 'Child-oriented celebration safety: Guest photo uploads are disabled by default unless explicitly enabled above.'
                            : 'All guest photo contributions require host approval before appearing publicly.'}
                        </p>
                        <div className="flex items-center justify-between gap-2 pt-1">
                          <span className="text-[11px] font-semibold">Default Layout:</span>
                          <select
                            value={snapshot.themeConfig.memoriesGalleryLayout || 'grid'}
                            onChange={(e) =>
                              commitSnapshotUpdate((prev) => ({
                                ...prev,
                                themeConfig: {
                                  ...prev.themeConfig,
                                  memoriesGalleryLayout: e.target.value as 'grid' | 'chronological',
                                },
                              }))
                            }
                            className="px-2 py-1 rounded bg-[#FAF7F2] border border-[#E4D5C3] text-[11px] font-semibold"
                          >
                            <option value="grid">Editorial Grid</option>
                            <option value="chronological">Chronological Timeline</option>
                          </select>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <input
                          type="text"
                          value={memoryTitle}
                          onChange={(e) => setMemoryTitle(e.target.value)}
                          placeholder="Memory Title (e.g. Ring Exchange Morning)"
                          className="w-full px-2.5 py-1.5 rounded bg-white border border-[#E4D5C3] text-xs"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={memoryDateLabel}
                            onChange={(e) => setMemoryDateLabel(e.target.value)}
                            placeholder="Date / Moment Label"
                            className="px-2.5 py-1.5 rounded bg-white border border-[#E4D5C3] text-xs"
                          />
                          <input
                            type="text"
                            value={memoryAuthor}
                            onChange={(e) => setMemoryAuthor(e.target.value)}
                            placeholder="Author (e.g. Parents)"
                            className="px-2.5 py-1.5 rounded bg-white border border-[#E4D5C3] text-xs"
                          />
                        </div>
                        <textarea
                          rows={2}
                          value={memoryStory}
                          onChange={(e) => setMemoryStory(e.target.value)}
                          placeholder="Write a cherished memory or keepsake reflection..."
                          className="w-full px-2.5 py-1.5 rounded bg-white border border-[#E4D5C3] text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!activeWedding.id || !memoryTitle.trim() || !memoryStory.trim()) {
                              onNotify('Enter a title and keepsake memory note first.');
                              return;
                            }
                            const res = addCelebrationMemory(activeWedding.id, {
                              title: memoryTitle.trim(),
                              authorName: memoryAuthor.trim() || activeWedding.coupleNames,
                              authorRelation: memoryDateLabel.trim() || activeWedding.weddingDate,
                              message: memoryStory.trim(),
                              photoUrl: isSafeStudioMediaUrl(memoryImageUrl)
                                ? memoryImageUrl
                                : undefined,
                            });
                            if (!res.success) {
                              onNotify(res.error || 'Could not add memory.');
                              return;
                            }
                            setMemoryTitle('');
                            setMemoryDateLabel('');
                            setMemoryStory('');
                            setMemoryAuthor('');
                            onNotify('Added keepsake entry to Celebration Memories Book.');
                          }}
                          className="w-full py-2 rounded-lg bg-[#782F40] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Memory Entry</span>
                        </button>
                      </div>

                      {(activeWedding.memories || []).length > 0 && (
                        <div className="space-y-1.5 pt-2 border-t border-[#E4D5C3]">
                          {(activeWedding.memories || []).map((mem) => {
                            const status = mem.status || 'approved';
                            return (
                              <div
                                key={mem.id}
                                className="p-2 rounded bg-white border border-[#E4D5C3] space-y-1.5 text-[11px]"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <div className="truncate">
                                    <strong>{mem.title}</strong> · {mem.authorName}
                                  </div>
                                  <span
                                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                                      status === 'approved'
                                        ? 'bg-emerald-50 text-emerald-800'
                                        : status === 'pending'
                                        ? 'bg-amber-50 text-amber-800'
                                        : 'bg-stone-100 text-stone-700'
                                    }`}
                                  >
                                    {status}
                                  </span>
                                </div>
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[10px] text-[#262626]/65 truncate">
                                    {mem.authorRelation || mem.createdAtDisplay}
                                  </span>
                                  <div className="inline-flex items-center gap-1 shrink-0">
                                    {status !== 'approved' && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          if (activeWedding.id) {
                                            moderateCelebrationMemory(
                                              activeWedding.id,
                                              mem.id,
                                              'approved'
                                            );
                                            onNotify(`Approved memory "${mem.title}".`);
                                          }
                                        }}
                                        className="px-2 py-0.5 rounded bg-emerald-700 text-white text-[10px] font-semibold cursor-pointer"
                                      >
                                        Approve
                                      </button>
                                    )}
                                    {status !== 'hidden' && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          if (activeWedding.id) {
                                            moderateCelebrationMemory(
                                              activeWedding.id,
                                              mem.id,
                                              'hidden'
                                            );
                                            onNotify(`Hid memory "${mem.title}" from public view.`);
                                          }
                                        }}
                                        className="px-2 py-0.5 rounded bg-stone-200 text-stone-800 text-[10px] font-semibold cursor-pointer"
                                      >
                                        Hide
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() =>
                                        activeWedding.id &&
                                        deleteCelebrationMemory(activeWedding.id, mem.id)
                                      }
                                      className="text-red-700 p-1 cursor-pointer"
                                      title="Delete Memory"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </>
                  )}
                </div>

                {/* Collapsible Background Music Controls (Inside Website Sections) */}
                <details className="rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] p-4 group">
                  <summary className="text-xs font-bold text-[#782F40] cursor-pointer list-none flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5">
                      <Music2 className="w-3.5 h-3.5" />
                      <span>Background Music Player (Optional · Consent-Based)</span>
                    </span>
                    <ChevronDown className="w-4 h-4 transition-transform group-open:rotate-180" />
                  </summary>
                  <div className="pt-3 mt-3 border-t border-[#E4D5C3] space-y-3">
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#262626]/70">
                      <span>Never auto-plays. Visitors click Play in a calm floating audio control.</span>
                      {!entitlements.canUseBackgroundMusic && (
                        <button
                          type="button"
                          onClick={() => openSmartUpgradeModal('Optional Background Music', 3)}
                          className="px-2 py-1 rounded bg-[#782F40] text-white text-[10px] font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          <Lock className="w-3 h-3" />
                          <span>Unlock</span>
                        </button>
                      )}
                    </div>

                    <label className="p-2.5 rounded-lg bg-white border border-[#E4D5C3] flex items-center justify-between text-xs font-semibold cursor-pointer">
                      <span>Enable Music Player on Public Page</span>
                      <input
                        type="checkbox"
                        checked={Boolean(snapshot.themeConfig.musicConfig?.enabled)}
                        onChange={(e) => {
                          if (!entitlements.canUseBackgroundMusic) {
                            openSmartUpgradeModal('Optional Background Music', 3);
                            return;
                          }
                          commitSnapshotUpdate((prev) => ({
                            ...prev,
                            themeConfig: {
                              ...prev.themeConfig,
                              musicConfig: {
                                trackId: prev.themeConfig.musicConfig?.trackId || 'shehnai-morning',
                                defaultPlaying: false,
                                volumePct: prev.themeConfig.musicConfig?.volumePct ?? 35,
                                enabled: e.target.checked,
                              },
                            },
                          }));
                        }}
                      />
                    </label>

                    <div className="space-y-2">
                      {WEBSITE_MUSIC_TRACKS.map((track) => {
                        const active = snapshot.themeConfig.musicConfig?.trackId === track.id;
                        return (
                          <div
                            key={track.id}
                            className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${
                              active
                                ? 'border-[#782F40] bg-white'
                                : 'border-[#E4D5C3] bg-white/70'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                if (!entitlements.canUseBackgroundMusic) {
                                  openSmartUpgradeModal('Optional Background Music', 3);
                                  return;
                                }
                                commitSnapshotUpdate((prev) => ({
                                  ...prev,
                                  themeConfig: {
                                    ...prev.themeConfig,
                                    musicConfig: {
                                      ...prev.themeConfig.musicConfig,
                                      enabled: true,
                                      defaultPlaying: false,
                                      volumePct: prev.themeConfig.musicConfig?.volumePct ?? 35,
                                      trackId: track.id,
                                    },
                                  },
                                }));
                              }}
                              className="text-left flex-1 cursor-pointer"
                            >
                              <div className="text-xs font-bold text-[#782F40]">
                                {track.title} · {track.mood}
                              </div>
                              <div className="text-[11px] text-[#262626]/70">
                                {track.subtitle}
                              </div>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                if (isTestingMusic && active) {
                                  websiteMusicController.stop();
                                  setIsTestingMusic(false);
                                } else {
                                  websiteMusicController.start(
                                    track.id,
                                    (snapshot.themeConfig.musicConfig?.volumePct ?? 35) / 100
                                  );
                                  setIsTestingMusic(true);
                                }
                              }}
                              className="p-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-[#782F40] cursor-pointer"
                              title="Test Audio"
                            >
                              {isTestingMusic && active ? (
                                <Square className="w-3.5 h-3.5" />
                              ) : (
                                <Play className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        );
                      })}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Player Volume ({snapshot.themeConfig.musicConfig?.volumePct ?? 35}%)
                      </label>
                      <input
                        type="range"
                        min={10}
                        max={80}
                        value={snapshot.themeConfig.musicConfig?.volumePct ?? 35}
                        onChange={(e) => {
                          const vol = Number(e.target.value);
                          websiteMusicController.setVolume(vol / 100);
                          commitSnapshotUpdate((prev) => ({
                            ...prev,
                            themeConfig: {
                              ...prev.themeConfig,
                              musicConfig: {
                                enabled: Boolean(prev.themeConfig.musicConfig?.enabled),
                                trackId: prev.themeConfig.musicConfig?.trackId || 'shehnai-morning',
                                defaultPlaying: false,
                                volumePct: vol,
                              },
                            },
                          }));
                        }}
                        className="w-full accent-[#782F40]"
                      />
                    </div>
                  </div>
                </details>
              </div>
            )}

            {/* 10. PREVIEW & PUBLISH */}
            {activeTool === 'publish' && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                    Preview &amp; Publish
                  </h3>
                  <p className="text-xs text-[#262626]/70 mt-0.5">
                    Review section readiness, sync invitations, check privacy settings, and publish your website live.
                  </p>
                </div>

                {/* Live Section-by-Section Readiness Evaluation */}
                <div className="space-y-2">
                  {[
                    {
                      label: `Unique Celebration URL (/w/${slugCheck.normalizedSlug})`,
                      ok: slugCheck.isAvailable,
                      statusText: slugCheck.isAvailable ? 'Ready' : 'Action Needed',
                      jumpTo: 'general' as CanonicalStudioSectionId,
                    },
                    {
                      label: 'Honoree Names & Cover Photo',
                      ok: Boolean(
                        snapshot.partnerOne.trim() && isSafeStudioMediaUrl(snapshot.heroImage)
                      ),
                      statusText: Boolean(
                        snapshot.partnerOne.trim() && isSafeStudioMediaUrl(snapshot.heroImage)
                      )
                        ? 'Ready'
                        : 'Setup Required',
                      jumpTo: 'general' as CanonicalStudioSectionId,
                    },
                    ...(
                      [
                        { id: 'schedule', label: 'Itinerary & Ceremonies', jumpTo: 'itinerary' },
                        { id: 'venue', label: 'Location & Directions', jumpTo: 'location' },
                        { id: 'story', label: 'Our Moments & Story', jumpTo: 'our_moments' },
                        { id: 'gallery', label: 'Photo Gallery', jumpTo: 'photo_gallery' },
                        { id: 'wishlist', label: 'Gift Wishlist', jumpTo: 'gift_wishlist' },
                      ] as const
                    ).map((sec) => {
                      const evalState = evaluateSectionTileState(sec.id, studioPreviewWedding, {
                        canUseMemoriesBook: entitlements.canUseMemoriesBook,
                        isGiftingFrozen: Boolean(activeSecureQrState?.giftingFrozen),
                      });
                      return {
                        label: `${sec.label} · ${evalState.summaryLabel}`,
                        ok: !evalState.setupRequired && evalState.state === 'loaded',
                        statusText: evalState.setupRequired ? 'Setup Required' : 'Ready',
                        jumpTo: sec.jumpTo as CanonicalStudioSectionId,
                      };
                    }),
                    {
                      label: (() => {
                        const hSpec = resolveHeroDesignSpec(
                          snapshot.themeConfig.heroDesignId,
                          snapshot.celebrationCategory
                        );
                        const fSpec = resolveHeroPhotoFrameSpec(snapshot.themeConfig.heroPhotoFrameId);
                        const dSpec = resolveHeroDividerSpec(snapshot.themeConfig.heroDividerId);
                        const designOk = isHeroDesignEntitled(
                          snapshot.themeConfig.heroDesignId,
                          activeMembership,
                          activeWedding.id,
                          membershipPlans
                        );
                        const frameOk = isHeroPhotoFrameEntitled(
                          snapshot.themeConfig.heroPhotoFrameId,
                          entitlements.tierOrder
                        );
                        const dividerOk = isHeroDividerEntitled(
                          snapshot.themeConfig.heroDividerId,
                          entitlements.tierOrder
                        );
                        if (designOk && frameOk && dividerOk) {
                          return `Header Design (${hSpec.name} · ${fSpec.name} · ${dSpec.name})`;
                        }
                        return `Header Design Upgrade Needed (${hSpec.name})`;
                      })(),
                      ok:
                        isHeroDesignEntitled(
                          snapshot.themeConfig.heroDesignId,
                          activeMembership,
                          activeWedding.id,
                          membershipPlans
                        ) &&
                        isHeroPhotoFrameEntitled(
                          snapshot.themeConfig.heroPhotoFrameId,
                          entitlements.tierOrder
                        ) &&
                        isHeroDividerEntitled(
                          snapshot.themeConfig.heroDividerId,
                          entitlements.tierOrder
                        ),
                      statusText: 'Review',
                      jumpTo: 'themes' as CanonicalStudioSectionId,
                      openHeroTab: true,
                    },
                    {
                      label:
                        Boolean(activeSecureQrState?.activeConfig) &&
                        !activeSecureQrState?.giftingFrozen
                          ? 'Secure QR Lock Verified & Active'
                          : 'Secure QR Lock Status (Pending Verification)',
                      ok:
                        Boolean(activeSecureQrState?.activeConfig) &&
                        !activeSecureQrState?.giftingFrozen,
                      statusText:
                        Boolean(activeSecureQrState?.activeConfig) &&
                        !activeSecureQrState?.giftingFrozen
                          ? 'Ready'
                          : 'Verify UPI',
                      jumpTo: undefined,
                    },
                  ].map((chk) => (
                    <div
                      key={chk.label}
                      className="p-2.5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {chk.ok ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                        ) : (
                          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
                        )}
                        <span className="truncate">{chk.label}</span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {!chk.ok && chk.jumpTo && (
                          <button
                            type="button"
                            onClick={() => {
                              setActiveTool(chk.jumpTo!);
                              if ('openHeroTab' in chk && chk.openHeroTab) {
                                setAppearanceSubTab('hero');
                              }
                            }}
                            className="px-2 py-0.5 rounded bg-white border border-[#E4D5C3] text-[10px] font-semibold text-[#782F40] cursor-pointer"
                          >
                            Edit
                          </button>
                        )}
                        {!chk.ok && !chk.jumpTo && (
                          <button
                            type="button"
                            onClick={() => onNavigateDashboardSection('verification')}
                            className="px-2 py-0.5 rounded bg-white border border-[#E4D5C3] text-[10px] font-semibold text-[#782F40] cursor-pointer"
                          >
                            Setup
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Invitation Card Sync */}
                <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-[#782F40]">
                    <span className="inline-flex items-center gap-1.5">
                      <CreditCard className="w-3.5 h-3.5" />
                      <span>Digital Invitation Sync ({activeCoupleCards.length} cards)</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigateDashboardSection('card-studio')}
                      className="text-[11px] font-semibold underline cursor-pointer"
                    >
                      Open Card Studio
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (!activeWedding.id) return;
                      if (hasUnsavedStudioChanges) {
                        saveDraftChanges(activeWedding.id, buildSanitizedWeddingChanges());
                      }
                      const res = syncWebsiteThemeToCoupleCards(activeWedding.id);
                      onNotify(
                        `Synced website colours, typography & branding onto ${res.syncedCount} digital invitation card(s)!`
                      );
                    }}
                    className="w-full py-2 px-3 rounded-lg bg-white border border-[#E4D5C3] text-xs font-semibold text-[#782F40] cursor-pointer hover:border-[#782F40]"
                  >
                    Sync Website Theme to Digital Cards
                  </button>
                </div>

                {/* Collapsible Privacy, Passcode & White-Label Settings */}
                <details className="rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] p-3.5 group">
                  <summary className="text-xs font-bold text-[#782F40] cursor-pointer list-none flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5">
                      <Shield className="w-3.5 h-3.5" />
                      <span>Privacy, Visibility &amp; Passcode Settings</span>
                    </span>
                    <ChevronDown className="w-4 h-4 transition-transform group-open:rotate-180" />
                  </summary>
                  <div className="pt-3 mt-3 border-t border-[#E4D5C3] space-y-3">
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'public', label: 'Public' },
                          { id: 'unlisted', label: 'Unlisted' },
                          { id: 'private', label: 'Private' },
                        ] as const
                      ).map((v) => (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() =>
                            commitSnapshotUpdate((prev) => ({
                              ...prev,
                              privacy: {
                                ...prev.privacy,
                                visibility: v.id as WebsiteVisibilityType,
                              },
                            }))
                          }
                          className={`py-2 px-2 rounded-lg text-xs font-semibold cursor-pointer ${
                            snapshot.privacy.visibility === v.id
                              ? 'bg-[#782F40] text-white'
                              : 'bg-white border border-[#E4D5C3]'
                          }`}
                        >
                          {v.label}
                        </button>
                      ))}
                    </div>

                    <div className="space-y-1.5">
                      {(
                        [
                          { key: 'hideVenue', label: 'Hide full venue address publicly' },
                          { key: 'hideContributorNamesPublicly', label: 'Anonymise contributor names publicly' },
                          { key: 'guestbookModerationEnabled', label: 'Moderate new wishes before publishing' },
                          { key: 'disableGuestbook', label: 'Disable public digital guestbook' },
                        ] as const
                      ).map((row) => (
                        <label
                          key={row.key}
                          className="p-2 rounded-lg bg-white border border-[#E4D5C3] flex items-center justify-between text-xs cursor-pointer"
                        >
                          <span>{row.label}</span>
                          <input
                            type="checkbox"
                            checked={Boolean(snapshot.privacy[row.key])}
                            onChange={(e) =>
                              commitSnapshotUpdate((prev) => ({
                                ...prev,
                                privacy: { ...prev.privacy, [row.key]: e.target.checked },
                              }))
                            }
                          />
                        </label>
                      ))}
                    </div>

                    {/* Passcode Gate */}
                    <div className="p-2.5 rounded-lg bg-white border border-[#E4D5C3] space-y-2">
                      <label className="flex items-center justify-between text-xs font-semibold cursor-pointer">
                        <span className="inline-flex items-center gap-1.5">
                          <span>Demo UI Passcode Gate</span>
                          {!entitlements.canUsePasswordDemo && <Lock className="w-3 h-3 text-[#782F40]" />}
                        </span>
                        <input
                          type="checkbox"
                          checked={Boolean(snapshot.themeConfig.passwordDemo?.enabled)}
                          onChange={(e) => {
                            if (!entitlements.canUsePasswordDemo) {
                              openSmartUpgradeModal('Password-Protected Website Gate', 5);
                              return;
                            }
                            commitSnapshotUpdate((prev) => ({
                              ...prev,
                              themeConfig: {
                                ...prev.themeConfig,
                                passwordDemo: {
                                  enabled: e.target.checked,
                                  passcode: prev.themeConfig.passwordDemo?.passcode || '2027',
                                  hint: prev.themeConfig.passwordDemo?.hint || 'Celebration Year',
                                },
                              },
                            }));
                          }}
                        />
                      </label>
                      {snapshot.themeConfig.passwordDemo?.enabled && (
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={snapshot.themeConfig.passwordDemo?.passcode || ''}
                            onChange={(e) =>
                              commitSnapshotUpdate((prev) => ({
                                ...prev,
                                themeConfig: {
                                  ...prev.themeConfig,
                                  passwordDemo: {
                                    enabled: true,
                                    passcode: sanitizeStudioCopy(e.target.value, 24),
                                    hint: prev.themeConfig.passwordDemo?.hint,
                                  },
                                },
                              }))
                            }
                            placeholder="Demo passcode"
                            className="px-2 py-1 rounded bg-[#FAF7F2] border border-[#E4D5C3] text-xs"
                          />
                          <input
                            type="text"
                            value={snapshot.themeConfig.passwordDemo?.hint || ''}
                            onChange={(e) =>
                              commitSnapshotUpdate((prev) => ({
                                ...prev,
                                themeConfig: {
                                  ...prev.themeConfig,
                                  passwordDemo: {
                                    enabled: true,
                                    passcode: prev.themeConfig.passwordDemo?.passcode || '',
                                    hint: sanitizeStudioCopy(e.target.value, 120),
                                  },
                                },
                              }))
                            }
                            placeholder="Hint"
                            className="px-2 py-1 rounded bg-[#FAF7F2] border border-[#E4D5C3] text-xs"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </details>

                <div className="space-y-2 pt-2">
                  <button
                    type="button"
                    onClick={handleOpenStudioFullScreenPreview}
                    className="w-full py-2.5 px-4 rounded-xl bg-[#FAF7F2] hover:bg-[#782F40] hover:text-white border border-[#782F40]/35 text-[#782F40] text-xs font-semibold cursor-pointer inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Preview Website (Full Screen)</span>
                  </button>
                  <button
                    type="button"
                    onClick={handlePublishChanges}
                    disabled={entitlements.isReadOnlyExpired}
                    className="w-full py-2.5 px-4 rounded-xl bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    {activeWedding.publicationStatus === 'published'
                      ? 'Publish All Studio Updates Live'
                      : 'Publish Website Live'}
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveDraft}
                    disabled={entitlements.isReadOnlyExpired}
                    className="w-full py-2 px-4 rounded-xl bg-white border border-[#E4D5C3] text-xs font-semibold text-[#262626] cursor-pointer disabled:opacity-50"
                  >
                    Save Private Draft Only
                  </button>
                  {activeWedding.publicationStatus === 'published' && activeWedding.id && (
                    <button
                      type="button"
                      onClick={() => {
                        setPublicationStatus(activeWedding.id!, 'unpublished');
                        onNotify(`Unpublished /w/${activeWedding.slug}.`);
                      }}
                      className="w-full py-2 px-4 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-800 cursor-pointer"
                    >
                      Unpublish Celebration Website
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN (7/8 cols): LIVE INTERACTIVE RESPONSIVE CANVAS */}
        <div className="xl:col-span-7 2xl:col-span-8 bg-[#FAF7F2] rounded-2xl border border-[#E4D5C3] p-3 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-xs text-[#262626]/75">
            <span className="font-semibold text-[#782F40]">
              Live {viewport.toUpperCase()} Canvas ·{' '}
              {previewMode === 'draft' ? 'Showing Studio Draft' : 'Showing Published Live Page'}
            </span>
            <span className="font-mono text-[11px]">
              /w/{slugCheck.normalizedSlug || activeWedding.slug}
            </span>
          </div>

          <div
            key={animationTriggerKey}
            className={`mx-auto transition-all duration-300 overflow-x-hidden rounded-2xl border-2 border-[#E4D5C3] bg-white shadow-sm ${
              viewport === 'mobile'
                ? 'max-w-[390px] border-8 border-[#262626] rounded-[32px]'
                : viewport === 'tablet'
                ? 'max-w-3xl'
                : 'w-full'
            }`}
          >
            <div className="max-h-[780px] overflow-y-auto">
              <DemoWeddingView
                demoData={studioPreviewWedding}
                isStudioPreview={true}
                studioViewport={viewport}
                onOpenCreateStudio={() => setActiveTool('general')}
                onOpenDashboard={() => onNavigateDashboardSection('overview')}
                onSelectTheme={(id) => {
                  const foundIdx = enabledThemes.findIndex((t) => t.id === id);
                  if (foundIdx >= 0) {
                    handleSelectTheme(enabledThemes[foundIdx], foundIdx);
                  }
                }}
              />
            </div>
          </div>
        </div>
      </div>
      </>
      )}

      {/* Template / Auto Design Switching Confirmation Modal (when Manual Customisations exist) */}
      {(pendingTemplateSwitch || pendingDesignPreset) && (
        <div
          role="dialog"
          aria-modal="true"
          data-testid="template-switch-confirmation-modal"
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl border border-[#E4D5C3] max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="font-serif-luxury text-2xl font-bold text-[#262626]">
              {pendingDesignPreset
                ? `Apply "${pendingDesignPreset.name}" Design?`
                : `Switch to "${pendingTemplateSwitch?.name}" Template?`}
            </h3>
            <p className="text-xs text-[#262626]/75 leading-relaxed">
              You have manual visual customisations in this design. Choose whether to apply the new design while keeping your manual edits, or reset cleanly to the new design defaults.
            </p>
            <div className="space-y-2 pt-1">
              <button
                type="button"
                data-testid="template-keep-customisations-btn"
                onClick={() => {
                  if (pendingDesignPreset) {
                    const chosen = pendingDesignPreset;
                    setPendingDesignPreset(null);
                    applyDesignPresetWithCustomisationPolicy(chosen, true);
                  } else if (pendingTemplateSwitch) {
                    const chosen = pendingTemplateSwitch;
                    setPendingTemplateSwitch(null);
                    applyThemeWithCustomisationPolicy(chosen, true);
                  }
                }}
                className="w-full px-4 py-2.5 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold cursor-pointer text-center"
              >
                Keep Customisations &amp; Apply Design
              </button>
              <button
                type="button"
                data-testid="template-reset-defaults-btn"
                onClick={() => {
                  if (pendingDesignPreset) {
                    const chosen = pendingDesignPreset;
                    setPendingDesignPreset(null);
                    applyDesignPresetWithCustomisationPolicy(chosen, false);
                  } else if (pendingTemplateSwitch) {
                    const chosen = pendingTemplateSwitch;
                    setPendingTemplateSwitch(null);
                    applyThemeWithCustomisationPolicy(chosen, false);
                  }
                }}
                className="w-full px-4 py-2.5 rounded-lg bg-[#FAF7F2] hover:bg-[#E4D5C3]/40 border border-[#E4D5C3] text-xs font-semibold text-[#262626] cursor-pointer text-center"
              >
                Reset Defaults &amp; Apply Complete Design
              </button>
              <button
                type="button"
                onClick={() => {
                  setPendingTemplateSwitch(null);
                  setPendingDesignPreset(null);
                }}
                className="w-full px-4 py-2 rounded-lg text-xs font-medium text-[#262626]/70 hover:text-[#262626] cursor-pointer text-center"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SMART UPGRADE ADVISOR MODAL */}
      {upgradeModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#E4D5C3] max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#782F40]">
                  <Crown className="w-4 h-4 text-[#B89A5E]" />
                  <span>Smart Membership &amp; Add-On Advisor</span>
                </div>
                <h3 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                  Unlock {upgradeModal.featureLabel}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setUpgradeModal(null)}
                className="p-1.5 rounded-lg hover:bg-[#FAF7F2] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#262626]/80 leading-relaxed">
              {upgradeModal.explanation}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {upgradeModal.linkedAddOn && upgradeModal.addOnCostPaise !== undefined && (
                <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-1">
                  <div className="font-bold text-[#262626]">Standalone Add-On</div>
                  <div className="font-serif-luxury text-xl font-bold text-[#782F40]">
                    {formatPaiseToInr(upgradeModal.addOnCostPaise)}
                  </div>
                  <div className="text-[11px] text-[#262626]/70">
                    {upgradeModal.linkedAddOn.name}
                  </div>
                </div>
              )}

              <div className="p-3.5 rounded-xl bg-[#782F40]/5 border border-[#782F40] space-y-1">
                <div className="font-bold text-[#782F40]">
                  Upgrade to {upgradeModal.requiredTierName}
                </div>
                <div className="font-serif-luxury text-xl font-bold text-[#262626]">
                  {formatPaiseToInr(upgradeModal.upgradeNetCostPaise)}
                  <span className="text-[11px] font-normal text-[#262626]/65"> net</span>
                </div>
                <div className="text-[11px] text-[#262626]/75">
                  Includes {upgradeModal.upgradePlan.guestLimit.toLocaleString('en-IN')} guests &amp; all tier themes
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setUpgradeModal(null)}
                className="px-4 py-2 rounded-lg border border-[#E4D5C3] text-xs font-semibold cursor-pointer"
              >
                Continue Exploring Studio
              </button>
              <button
                type="button"
                onClick={() => {
                  setUpgradeModal(null);
                  if (onNavigatePricing) {
                    onNavigatePricing();
                  } else {
                    onNavigateDashboardSection('overview');
                  }
                }}
                className="px-4 py-2 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold cursor-pointer"
              >
                View Membership &amp; Add-Ons →
              </button>
            </div>
          </div>
        </div>
      )}
      <FullScreenWebsitePreviewModal
        isOpen={isFullScreenPreviewOpen}
        onClose={handleCloseStudioFullScreenPreview}
        previewData={studioPreviewWedding}
        device={viewport}
        onChangeDevice={setViewport}
        previewModeLabel={
          previewMode === 'draft'
            ? 'Private Draft Preview'
            : 'Compare Live Published'
        }
      />

      <UpgradeToPublishModal
        isOpen={publishUpgradeOpen}
        wedding={activeWedding}
        reasonMessage={publishUpgradeReason}
        onClose={() => setPublishUpgradeOpen(false)}
        onPublished={(published) => {
          setPublishUpgradeOpen(false);
          setHasUnsavedStudioChanges(false);
          setSlugChangeConfirmed(false);
          onNotify(
            published
              ? `Published /w/${published.slug} live after upgrade activation.`
              : 'Membership upgraded and website published live.'
          );
        }}
      />
    </div>
  );
};
