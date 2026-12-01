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
} from '../data/shagunlyData';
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
  CELEBRATION_CATEGORIES,
  type CelebrationCategorySlug,
  evaluateWebsiteStudioEntitlements,
  evaluateWebsiteFeatureUpgradeRecommendation,
  formatPaiseToInr,
  type WebsiteUpgradeRecommendation,
} from '../data/membershipArchitecture';
import { getCelebrationProfile } from '../data/celebrationProfiles';
import { useTenant } from '../context/TenantContext';
import { DemoWeddingView } from './DemoWeddingView';
import { UpgradeToPublishModal } from './UpgradeToPublishModal';
import { CelebrationMonogramBadge } from './CelebrationMonogramBadge';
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
  getRelativeContrastRatio,
  isChildOrientedCategory,
} from '../utils/websiteStudioEngine';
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

export type StudioToolTabId =
  | 'themes'
  | 'general'
  | 'identity'
  | 'colours'
  | 'fonts'
  | 'cover'
  | 'backgrounds'
  | 'sections'
  | 'animations'
  | 'music'
  | 'card_sync'
  | 'privacy'
  | 'publish';

const STUDIO_TOOL_ITEMS: Array<{
  id: StudioToolTabId;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'themes', label: 'Themes (23)', shortLabel: 'Themes', icon: Palette },
  { id: 'general', label: 'General & Occasion', shortLabel: 'General', icon: Sliders },
  { id: 'identity', label: 'Website Identity', shortLabel: 'Identity', icon: Crown },
  { id: 'colours', label: 'Colours & Contrast', shortLabel: 'Colours', icon: Palette },
  { id: 'fonts', label: 'Fonts & Typography', shortLabel: 'Fonts', icon: TypeIcon },
  { id: 'cover', label: 'Cover & Media', shortLabel: 'Cover', icon: ImageIcon },
  { id: 'backgrounds', label: 'Backgrounds', shortLabel: 'Backdrop', icon: Layers },
  { id: 'sections', label: 'Sections & Memories', shortLabel: 'Sections', icon: BookOpen },
  { id: 'animations', label: 'Animations', shortLabel: 'Motion', icon: Sparkles },
  { id: 'music', label: 'Background Music', shortLabel: 'Music', icon: Music2 },
  { id: 'card_sync', label: 'Invitation Card Sync', shortLabel: 'Card Sync', icon: CreditCard },
  { id: 'privacy', label: 'Privacy & Branding', shortLabel: 'Privacy', icon: Shield },
  { id: 'publish', label: 'Publish Checklist', shortLabel: 'Publish', icon: CheckCircle2 },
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
  initialTool = 'themes',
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
  } = useTenant();

  const entitlements = useMemo(
    () => evaluateWebsiteStudioEntitlements(activeMembership, membershipPlans),
    [activeMembership, membershipPlans]
  );

  const enabledThemes = useMemo(
    () =>
      (managedThemes.length > 0 ? managedThemes : ALL_WEBSITE_THEMES)
        .filter((t) => t.isEnabled !== false)
        .sort((a, b) => (a.orderIndex ?? 99) - (b.orderIndex ?? 99)),
    [managedThemes]
  );

  const [activeTool, setActiveTool] = useState<StudioToolTabId>(initialTool);
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [previewMode, setPreviewMode] = useState<'draft' | 'published'>('draft');
  const [themeFilter, setThemeFilter] = useState<
    'all' | 'standard' | 'premium' | 'exclusive' | 'recommended'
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
  const [uploadingSlot, setUploadingSlot] = useState<'hero' | 'couple' | 'background' | 'memory' | 'logo' | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const heroInputRef = useRef<HTMLInputElement>(null);
  const coupleInputRef = useRef<HTMLInputElement>(null);
  const bgInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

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

  // Sync initialTool prop if Dashboard switches between 'website' and 'themes'
  useEffect(() => {
    setActiveTool(initialTool);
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

  const handleSelectTheme = (theme: WeddingThemeSpec, indexInOrderedCatalog: number) => {
    if (isThemeLockedForMembership(theme, indexInOrderedCatalog)) {
      const reqOrder = theme.minTierOrder ?? 2;
      openSmartUpgradeModal(
        `"${theme.name}" Website Theme`,
        reqOrder,
        theme.requiredAddOnId || (reqOrder >= 6 ? 'addon_exclusive_invite_template' : undefined)
      );
      return;
    }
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
        animationId:
          entitlements.canUseStandardAnimations
            ? theme.defaultAnimationId || 'soft-reveal'
            : 'none',
        backgroundConfig: {
          ...prev.themeConfig.backgroundConfig,
          styleType: 'pattern',
          presetId: theme.defaultBackgroundPreset || 'clean-ivory',
          overlayColor: theme.canvasBg,
        },
      },
    }));
    onNotify(`Applied "${theme.name}" theme in draft preview.`);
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
        animationId: targetTheme.defaultAnimationId || 'soft-reveal',
        backgroundConfig: {
          styleType: 'pattern',
          presetId: targetTheme.defaultBackgroundPreset || 'clean-ivory',
          customImageUrl: '',
          customImageBrightnessPct: 18,
          overlayColor: targetTheme.canvasBg,
        },
      },
    }));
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
    slot: 'hero' | 'couple' | 'background' | 'memory' | 'logo'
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
      events: activeWedding.events,
      wishlist: activeWedding.wishlist,
      gallery: activeWedding.gallery,
      guestbook: activeWedding.guestbook,
      memories: activeWedding.memories,
      milestones: activeWedding.milestones,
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

  return (
    <div className="space-y-4">
      {/* Studio Top Bar */}
      <div className="bg-white rounded-2xl border border-[#E4D5C3] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold text-[#782F40]">
                Website Customisation Studio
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
              onClick={handleSaveDraft}
              disabled={entitlements.isReadOnlyExpired}
              className="px-3.5 py-2 rounded-lg bg-[#FAF7F2] hover:bg-[#E4D5C3]/40 border border-[#E4D5C3] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5 text-[#782F40]" />
              <span>Save Draft</span>
            </button>

            <button
              type="button"
              onClick={handlePublishChanges}
              disabled={entitlements.isReadOnlyExpired}
              className="px-4 py-2 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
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
          </div>
        </div>
      </div>

      {/* Studio Main Split Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN (4 cols): 12 Customisation Tools Navigation + Active Tool Controls */}
        <div className="xl:col-span-5 2xl:col-span-4 bg-white rounded-2xl border border-[#E4D5C3] overflow-hidden">
          {/* Tool Selector Pills (Mobile scrollable / Desktop wrapped 3x4 compact tabs) */}
          <div className="p-3 bg-[#FAF7F2] border-b border-[#E4D5C3] flex xl:grid xl:grid-cols-3 gap-1.5 overflow-x-auto">
            {STUDIO_TOOL_ITEMS.map((item) => {
              const Icon = item.icon;
              const isSelected = activeTool === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTool(item.id)}
                  className={`px-2.5 py-2 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors ${
                    isSelected
                      ? 'bg-[#782F40] text-white'
                      : 'bg-white text-[#262626]/80 border border-[#E4D5C3]/70 hover:border-[#782F40]/40'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{item.shortLabel}</span>
                </button>
              );
            })}
          </div>

          {/* Active Tool Control Body */}
          <div className="p-5 max-h-[760px] overflow-y-auto space-y-5">
            {/* 1. THEMES (23 CURATED THEMES) */}
            {activeTool === 'themes' && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                    23 Curated Celebration Themes
                  </h3>
                  <p className="text-xs text-[#262626]/70 mt-0.5">
                    {entitlements.unlockedThemesLimit} of {enabledThemes.length} themes unlocked on your{' '}
                    <strong>{entitlements.planName}</strong> membership.
                  </p>
                </div>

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

            {/* 2. GENERAL & OCCASION */}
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
                      className="w-full px-2 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs"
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
                      className="w-full px-2 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs"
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
                      className="w-full px-2 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs"
                    >
                      <option value="cozy">Cozy</option>
                      <option value="balanced">Balanced</option>
                      <option value="airy">Editorial Airy</option>
                    </select>
                  </div>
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
                    className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Full Celebration Story
                  </label>
                  <textarea
                    rows={3}
                    value={snapshot.fullStory}
                    onChange={(e) =>
                      commitSnapshotUpdate((prev) => ({
                        ...prev,
                        fullStory: e.target.value,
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

                {/* Phase 5: Multilingual & Countdown Lifecycle Controls */}
                <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-3">
                  <div className="text-xs font-bold text-[#782F40]">
                    Phase 5: Multilingual Support &amp; Countdown Timezone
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
                  <label className="flex items-center justify-between text-xs font-medium cursor-pointer pt-1">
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
                      Celebration-Day Banner Greeting (Shown on Event Day)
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
                </div>

                {/* Phase 5: Post-Celebration Experience Mode */}
                <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-[#782F40]">
                        Post-Celebration Experience Mode
                      </div>
                      <p className="text-[11px] text-[#262626]/70">
                        Showcase thank-you notes, approved memories &amp; guestbook highlights without consuming extra celebration quota.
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
                                prev.themeConfig.postCelebrationMode?.showcaseMemoriesBook ?? true,
                              showcaseGuestbookHighlights:
                                prev.themeConfig.postCelebrationMode?.showcaseGuestbookHighlights ??
                                true,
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
                    <div className="space-y-2.5 pt-2 border-t border-[#E4D5C3]">
                      <div>
                        <label className="block text-[11px] font-semibold mb-1">
                          Post-Celebration Headline
                        </label>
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
                                  ...(prev.themeConfig.postCelebrationMode || {
                                    enabled: true,
                                    thankYouHeadline: '',
                                    thankYouMessage: '',
                                    showcaseMemoriesBook: true,
                                    showcaseGuestbookHighlights: true,
                                    closeRsvp: true,
                                    closeGifting: false,
                                  }),
                                  thankYouHeadline: e.target.value,
                                },
                              },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold mb-1">
                          Post-Celebration Thank-You Message
                        </label>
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
                                  ...(prev.themeConfig.postCelebrationMode || {
                                    enabled: true,
                                    thankYouHeadline: '',
                                    thankYouMessage: '',
                                    showcaseMemoriesBook: true,
                                    showcaseGuestbookHighlights: true,
                                    closeRsvp: true,
                                    closeGifting: false,
                                  }),
                                  thankYouMessage: e.target.value,
                                },
                              },
                            }))
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                        />
                      </div>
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

            {/* 3. COLOURS & WCAG CONTRAST */}
            {activeTool === 'colours' && (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                      Custom Palette &amp; Readability
                    </h3>
                    <p className="text-xs text-[#262626]/70 mt-0.5">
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
                      <span>Unlock</span>
                    </button>
                  )}
                </div>

                <div className={!entitlements.canCustomiseColours ? 'opacity-55 pointer-events-none space-y-4' : 'space-y-4'}>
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
                        className="flex items-center justify-between p-3 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3]"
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
                            className="w-8 h-8 rounded cursor-pointer border border-[#E4D5C3]"
                          />
                        </div>
                      </div>
                    );
                  })}

                  {/* Quick Swatches */}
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
                          className="w-7 h-7 rounded-full border-2 border-white shadow cursor-pointer"
                          style={{ backgroundColor: hex }}
                          title={hex}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Live WCAG Contrast Readout */}
                <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-1.5 text-xs">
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

            {/* 4. FONTS & TYPOGRAPHY */}
            {activeTool === 'fonts' && (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                      Editorial Typography Pairings
                    </h3>
                    <p className="text-xs text-[#262626]/70 mt-0.5">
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

                <div className="space-y-2.5">
                  {WEBSITE_FONT_PAIRINGS.map((fp) => {
                    const active = snapshot.themeConfig.fontPairing === fp.id;
                    return (
                      <button
                        key={fp.id}
                        type="button"
                        onClick={() => {
                          if (!entitlements.canCustomiseFonts) {
                            openSmartUpgradeModal('Custom Font Pairings', 2);
                            return;
                          }
                          commitSnapshotUpdate((prev) => ({
                            ...prev,
                            themeConfig: {
                              ...prev.themeConfig,
                              fontPairing: fp.id as WebsiteFontPairingId,
                            },
                          }));
                        }}
                        className={`w-full p-3.5 rounded-xl border text-left space-y-1 cursor-pointer transition-colors ${
                          active
                            ? 'border-[#782F40] bg-[#782F40]/5'
                            : 'border-[#E4D5C3] bg-[#FAF7F2] hover:border-[#782F40]/40'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs font-bold text-[#782F40]">
                          <span>{fp.label}</span>
                          {!entitlements.canCustomiseFonts ? (
                            <Lock className="w-3.5 h-3.5" />
                          ) : active ? (
                            <span>Selected ✓</span>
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
                          if (!entitlements.canCustomiseFonts) {
                            openSmartUpgradeModal('Typography Scale', 2);
                            return;
                          }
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

            {/* 5. COVER & MEDIA */}
            {activeTool === 'cover' && (
              <div className="space-y-5">
                <div>
                  <h3 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                    Cover Architecture &amp; Media
                  </h3>
                  <p className="text-xs text-[#262626]/70 mt-0.5">
                    Upload JPG/PNG/WebP up to 5 MB or choose curated festive imagery.
                  </p>
                </div>

                {/* 6 Cover Layouts */}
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
                            if (locked) {
                              openSmartUpgradeModal(
                                `"${cl.label}" Custom Layout`,
                                cl.minTierOrder
                              );
                              return;
                            }
                            commitSnapshotUpdate((prev) => ({
                              ...prev,
                              themeConfig: {
                                ...prev.themeConfig,
                                coverLayout: cl.id as WebsiteCoverLayoutId,
                              },
                            }));
                          }}
                          className={`p-3 rounded-xl border text-left space-y-1 cursor-pointer ${
                            active
                              ? 'border-[#782F40] bg-[#782F40]/5'
                              : 'border-[#E4D5C3] bg-[#FAF7F2]'
                          }`}
                        >
                          <div className="flex items-center justify-between text-xs font-bold text-[#782F40]">
                            <span>{cl.label}</span>
                            {locked && <Lock className="w-3 h-3" />}
                          </div>
                          <p className="text-[10px] text-[#262626]/70 leading-snug">
                            {cl.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Hero & Couple Photo Uploads */}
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

                  {/* Safe HTTPS / Asset URL fields */}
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

                  {/* Curated Gallery Picker */}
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
                          className="p-2 rounded-lg bg-[#FAF7F2] hover:border-[#782F40] border border-[#E4D5C3] text-[10px] font-semibold text-left cursor-pointer truncate"
                          title={asset.label}
                        >
                          {asset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Focal Point, Crop Aspect & Overlay */}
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
                        Zoom ({snapshot.themeConfig.heroImageTransform?.zoomPct ?? 100}%)
                      </label>
                      <input
                        type="range"
                        min={100}
                        max={125}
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
                  </div>
                </div>
              </div>
            )}

            {/* 6. BACKGROUNDS */}
            {activeTool === 'backgrounds' && (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                      Canvas Textures &amp; Backdrops
                    </h3>
                    <p className="text-xs text-[#262626]/70 mt-0.5">
                      Custom backgrounds &amp; textures unlock from Maharaja (₹2,499) onwards.
                    </p>
                  </div>
                  {!entitlements.canUseCustomBackgrounds && (
                    <button
                      type="button"
                      onClick={() => openSmartUpgradeModal('Custom Website Backgrounds', 4)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#782F40] text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <Lock className="w-3 h-3" />
                      <span>Unlock</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {WEBSITE_BACKGROUND_PRESETS.map((preset) => {
                    const active =
                      snapshot.themeConfig.backgroundConfig?.styleType !== 'custom_image' &&
                      snapshot.themeConfig.backgroundConfig?.presetId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          if (!entitlements.canUseCustomBackgrounds && preset.minTierOrder > 0) {
                            openSmartUpgradeModal('Custom Website Backgrounds', 4);
                            return;
                          }
                          commitSnapshotUpdate((prev) => ({
                            ...prev,
                            themeConfig: {
                              ...prev.themeConfig,
                              backgroundConfig: {
                                ...prev.themeConfig.backgroundConfig,
                                styleType: 'pattern',
                                presetId: preset.id as WebsiteBackgroundPresetId,
                              },
                            },
                          }));
                        }}
                        className={`p-3 rounded-xl border text-left space-y-1 cursor-pointer ${
                          active
                            ? 'border-[#782F40] bg-[#782F40]/5'
                            : 'border-[#E4D5C3] bg-[#FAF7F2]'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs font-bold text-[#782F40]">
                          <span>{preset.label}</span>
                          {!entitlements.canUseCustomBackgrounds && preset.minTierOrder > 0 && (
                            <Lock className="w-3 h-3" />
                          )}
                        </div>
                        <p className="text-[10px] text-[#262626]/70">{preset.description}</p>
                      </button>
                    );
                  })}
                </div>

                {/* Custom Background Image */}
                <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span>Custom Background Photo Overlay</span>
                    {!entitlements.canUseCustomBackgroundUpload && (
                      <Lock className="w-3.5 h-3.5 text-[#782F40]" />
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
                    onClick={() => {
                      if (!entitlements.canUseCustomBackgroundUpload) {
                        openSmartUpgradeModal('Custom Background Image Upload', 4);
                        return;
                      }
                      bgInputRef.current?.click();
                    }}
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
              </div>
            )}

            {/* 7. SECTIONS, WEBSITE LAYOUT MODE, SCHEDULE LINK & MEMORIES BOOK */}
            {activeTool === 'sections' && (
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
              </div>
            )}

            {/* 8. ANIMATIONS */}
            {activeTool === 'animations' && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                    Smooth Ceremonial Motion
                  </h3>
                  <p className="text-xs text-[#262626]/70 mt-0.5">
                    GPU-friendly entrance transitions respecting visitor Reduced Motion settings.
                  </p>
                </div>

                <div className="space-y-2">
                  <label className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] flex items-center justify-between text-xs font-semibold cursor-pointer">
                    <span>Enable Website Entrance Animations</span>
                    <input
                      type="checkbox"
                      checked={snapshot.themeConfig.animationsEnabled ?? true}
                      onChange={(e) =>
                        commitSnapshotUpdate((prev) => ({
                          ...prev,
                          themeConfig: {
                            ...prev.themeConfig,
                            animationsEnabled: e.target.checked,
                          },
                        }))
                      }
                    />
                  </label>
                  <label className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] flex items-center justify-between text-xs font-medium cursor-pointer">
                    <span>Host Reduce-Motion Override</span>
                    <input
                      type="checkbox"
                      checked={Boolean(snapshot.themeConfig.reduceMotionOverride)}
                      onChange={(e) =>
                        commitSnapshotUpdate((prev) => ({
                          ...prev,
                          themeConfig: {
                            ...prev.themeConfig,
                            reduceMotionOverride: e.target.checked,
                          },
                        }))
                      }
                    />
                  </label>
                </div>

                <div className="space-y-2">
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
                          if (locked) {
                            openSmartUpgradeModal(
                              `${anim.label} Animation`,
                              anim.minTierOrder,
                              anim.tier === 'standard'
                                ? 'addon_premium_animated_invite'
                                : undefined
                            );
                            return;
                          }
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
                        className={`w-full p-3 rounded-xl border text-left space-y-0.5 cursor-pointer ${
                          active
                            ? 'border-[#782F40] bg-[#782F40]/5'
                            : 'border-[#E4D5C3] bg-[#FAF7F2]'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs font-bold text-[#782F40]">
                          <span>
                            {anim.label}{' '}
                            <span className="font-normal opacity-75">({anim.tier})</span>
                          </span>
                          {locked ? (
                            <Lock className="w-3.5 h-3.5" />
                          ) : active ? (
                            <span>Selected ✓</span>
                          ) : null}
                        </div>
                        <p className="text-[11px] text-[#262626]/70">{anim.description}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 9. BACKGROUND MUSIC */}
            {activeTool === 'music' && (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                      Consent-Based Festive Music
                    </h3>
                    <p className="text-xs text-[#262626]/70 mt-0.5">
                      Never auto-plays. Visitors click Play in a calm floating audio control. Unlocks from Utsav (₹1,499).
                    </p>
                  </div>
                  {!entitlements.canUseBackgroundMusic && (
                    <button
                      type="button"
                      onClick={() => openSmartUpgradeModal('Optional Background Music', 3)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#782F40] text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <Lock className="w-3 h-3" />
                      <span>Unlock</span>
                    </button>
                  )}
                </div>

                <label className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] flex items-center justify-between text-xs font-semibold cursor-pointer">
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
                        className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                          active
                            ? 'border-[#782F40] bg-[#782F40]/5'
                            : 'border-[#E4D5C3] bg-[#FAF7F2]'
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
                          className="p-2 rounded-lg bg-white border border-[#E4D5C3] text-[#782F40] cursor-pointer"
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
            )}

            {/* 10. INVITATION CARD SYNC */}
            {activeTool === 'card_sync' && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                    Website → Invitation Card Sync
                  </h3>
                  <p className="text-xs text-[#262626]/70 mt-0.5">
                    Propagate your website’s colours, font pairing, cover photo, and white-label preference onto your digital invitation cards without modifying guest lists or Secure QR Lock.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-3">
                  <div className="text-xs font-semibold text-[#782F40]">
                    Active Digital Cards for {activeWedding.coupleNames}: {activeCoupleCards.length}
                  </div>
                  <div className="space-y-1.5">
                    {activeCoupleCards.map((c) => (
                      <div
                        key={c.id}
                        className="p-2.5 rounded-lg bg-white border border-[#E4D5C3] flex items-center justify-between text-xs"
                      >
                        <span className="font-semibold">{c.cardTitle}</span>
                        <span className="text-[11px] text-[#262626]/65 uppercase">
                          {c.status}
                        </span>
                      </div>
                    ))}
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
                    className="w-full py-2.5 px-4 rounded-xl bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold cursor-pointer"
                  >
                    Sync Website Theme to Invitation Cards
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigateDashboardSection('card-studio')}
                    className="w-full py-2 px-4 rounded-xl bg-white border border-[#E4D5C3] text-xs font-semibold text-[#782F40] cursor-pointer"
                  >
                    Open Digital Invitation Card Studio →
                  </button>
                </div>
              </div>
            )}

            {/* 11. PRIVACY, BRANDING & PASSCODE */}
            {activeTool === 'privacy' && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                    Privacy, White-Label &amp; Child Safety
                  </h3>
                  <p className="text-xs text-[#262626]/70 mt-0.5">
                    Protect family venue, wishlist totals, and guestbook moderation.
                  </p>
                </div>

                {/* Visibility */}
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
                          : 'bg-[#FAF7F2] border border-[#E4D5C3]'
                      }`}
                    >
                      {v.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    commitSnapshotUpdate((prev) => ({
                      ...prev,
                      privacy: applyChildCelebrationPrivacyDefaults(
                        'naming_ceremony',
                        { ...prev.privacy, visibility: 'unlisted', hideVenue: true, hideContributorNamesPublicly: true, guestbookModerationEnabled: true }
                      ),
                    }));
                    onNotify('Applied child-safe privacy defaults (Unlisted, Hidden Venue & Moderated Guestbook).');
                  }}
                  className="w-full py-2 px-3 rounded-lg bg-[#FAF7F2] border border-[#782F40]/30 text-xs font-semibold text-[#782F40] cursor-pointer"
                >
                  Apply Child-Safe Privacy Defaults
                </button>

                {/* Privacy Checkboxes */}
                <div className="space-y-2">
                  {(
                    [
                      { key: 'hideVenue', label: 'Hide celebration venue address publicly' },
                      { key: 'hideTargetAmounts', label: 'Hide wishlist target amounts publicly' },
                      { key: 'hideContributionProgress', label: 'Hide gift progress bars publicly' },
                      { key: 'hideContributorNamesPublicly', label: 'Anonymise contributor names publicly' },
                      { key: 'guestbookModerationEnabled', label: 'Hold new guestbook wishes for approval' },
                      { key: 'disableGuestbook', label: 'Disable public digital guestbook' },
                    ] as const
                  ).map((row) => (
                    <label
                      key={row.key}
                      className="p-2.5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] flex items-center justify-between text-xs cursor-pointer"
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

                {/* Remove Footer Branding (Rajsi+ / ₹299 Add-on) */}
                <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-[#782F40]">
                    <span>Remove ShagunShri Footer Branding</span>
                    {!entitlements.canRemoveBranding && <Lock className="w-3.5 h-3.5" />}
                  </div>
                  <p className="text-[11px] text-[#262626]/70">
                    Header branding is already 100% free across all 7 plans. This toggle removes optional “Powered by ShagunShri” footer attribution.
                  </p>
                  <label className="flex items-center justify-between text-xs cursor-pointer">
                    <span>Enable White-Label Footer</span>
                    <input
                      type="checkbox"
                      checked={Boolean(snapshot.themeConfig.hideShagunShriBranding)}
                      onChange={(e) => {
                        if (!entitlements.canRemoveBranding) {
                          openSmartUpgradeModal(
                            'Remove ShagunShri Branding',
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

                {/* Demo UI Passcode Gate (Rajsi+) */}
                <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-[#782F40]">
                    <span>Demo UI Passcode Gate (Preview Only)</span>
                    {!entitlements.canUsePasswordDemo && <Lock className="w-3.5 h-3.5" />}
                  </div>
                  <p className="text-[11px] text-[#262626]/70">
                    Demonstration UI passcode screen. Server-enforced password protection deploys after Option C launch.
                  </p>
                  <label className="flex items-center justify-between text-xs cursor-pointer">
                    <span>Enable Passcode Gate</span>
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
                        className="px-2.5 py-1.5 rounded bg-white border border-[#E4D5C3] text-xs"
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
                        placeholder="Passcode hint"
                        className="px-2.5 py-1.5 rounded bg-white border border-[#E4D5C3] text-xs"
                      />
                    </div>
                  )}
                </div>

                {/* Custom Domain Pre-Launch Configuration Preview */}
                <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-[#782F40]">
                    <span>Custom Domain Setup (Pre-Launch Preview)</span>
                    {!entitlements.canPreviewCustomDomainSetup && (
                      <Lock className="w-3.5 h-3.5" />
                    )}
                  </div>
                  <p className="text-[11px] text-[#262626]/70">
                    DNS &amp; SSL verification activate after Option C deployment. Add-on price: ₹999 (domain fee excluded).
                  </p>
                  <input
                    type="text"
                    value={snapshot.themeConfig.customDomainDisplay || ''}
                    onChange={(e) => {
                      if (!entitlements.canPreviewCustomDomainSetup) {
                        openSmartUpgradeModal('Custom Domain Setup', 5, 'addon_custom_domain');
                        return;
                      }
                      commitSnapshotUpdate((prev) => ({
                        ...prev,
                        themeConfig: {
                          ...prev.themeConfig,
                          customDomainDisplay: e.target.value,
                        },
                      }));
                    }}
                    placeholder="e.g. aaravananya.in"
                    className="w-full px-2.5 py-1.5 rounded bg-white border border-[#E4D5C3] text-xs font-mono"
                  />
                </div>
              </div>
            )}

            {/* 12. PUBLISH CHECKLIST */}
            {activeTool === 'publish' && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                    Pre-Publish Readiness Checklist
                  </h3>
                  <p className="text-xs text-[#262626]/70 mt-0.5">
                    Re-publishing updates to an already-published celebration never deducts extra celebration quota.
                  </p>
                </div>

                <div className="space-y-2">
                  {[
                    {
                      label: `Unique Celebration URL (/w/${slugCheck.normalizedSlug})`,
                      ok: slugCheck.isAvailable,
                    },
                    {
                      label: 'Honoree Names & Welcome Greeting Set',
                      ok: Boolean(snapshot.partnerOne.trim() && snapshot.welcomeNote.trim()),
                    },
                    {
                      label: 'Hero Photography Verified Safe (HTTPS / CDN)',
                      ok: isSafeStudioMediaUrl(snapshot.heroImage),
                    },
                    {
                      label: `Ceremony Schedule Linked (${(activeWedding.events || []).length} events)`,
                      ok: (activeWedding.events || []).length > 0,
                    },
                    {
                      label:
                        Boolean(activeSecureQrState?.activeConfig) &&
                        !activeSecureQrState?.giftingFrozen
                          ? 'Secure QR Lock Verified & Unfrozen'
                          : 'Secure QR Lock Status (Direct Shagun Locked / Pending Verification)',
                      ok:
                        Boolean(activeSecureQrState?.activeConfig) &&
                        !activeSecureQrState?.giftingFrozen,
                    },
                  ].map((chk) => (
                    <div
                      key={chk.label}
                      className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] flex items-center justify-between gap-2 text-xs"
                    >
                      <span>{chk.label}</span>
                      {chk.ok ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
                      )}
                    </div>
                  ))}
                </div>

                <div className="space-y-2 pt-2">
                  <button
                    type="button"
                    onClick={handlePublishChanges}
                    disabled={entitlements.isReadOnlyExpired}
                    className="w-full py-2.5 px-4 rounded-xl bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    Publish All Studio Customisations Now
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateDashboardSection('verification')}
                    className="w-full py-2 px-4 rounded-xl bg-white border border-[#E4D5C3] text-xs font-semibold text-[#782F40] cursor-pointer"
                  >
                    Review Secure QR Lock Settings →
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
