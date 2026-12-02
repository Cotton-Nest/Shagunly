import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Sparkles,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Plus,
  Trash2,
  Globe,
  Lock,
  EyeOff,
  Save,
  Clock,
  AlertCircle,
  ExternalLink,
  LayoutDashboard,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Upload,
  Eye,
  Undo2,
  Redo2,
  SlidersHorizontal,
  Palette,
  Users,
  Check,
  Maximize2,
  ArrowUp,
  ArrowDown,
  Calendar,
  MapPin,
  Gift,
  BookOpen,
  Images,
  Edit3,
  Music2,
  X,
  Crown,
  Wand2,
  LayoutTemplate,
  FilePlus2,
} from 'lucide-react';
import {
  DemoWeddingData,
  SHAGUNLY_IMAGES,
  WishlistGoal,
  WISHLIST_CATEGORIES,
  WebsiteVisibilityType,
  CoverLayoutStyle,
  FontPairingStyle,
  WebsiteLayoutStyleId,
  WebsiteSectionId,
  WebsiteBackgroundStyleType,
  WeddingEventItem,
  WebsiteMusicTrackId,
  HeaderIdentityMode,
  MonogramStyleId,
  WebsiteIdentityConfig,
  formatInr,
} from '../data/shagunlyData';
import {
  CELEBRATION_CATEGORIES,
  CelebrationCategorySlug,
  MembershipTierSlug,
  evaluateWebsiteStudioEntitlements,
} from '../data/membershipArchitecture';
import {
  getCelebrationProfile,
  formatHonoreeDisplayNames,
  buildStarterWishlistFromProfile,
} from '../data/celebrationProfiles';
import {
  ALL_WEBSITE_THEMES,
  WEBSITE_COVER_LAYOUTS,
  WEBSITE_FONT_PAIRINGS,
  WEBSITE_ANIMATIONS,
  WEBSITE_BACKGROUND_PRESETS,
  type WebsiteAnimationId,
  type WebsiteBackgroundPresetId,
  type WebsiteThemeExtendedSpec,
} from '../data/websiteThemes';
import {
  ALL_WEBSITE_DESIGN_PRESETS,
  COMPOSITION_DESCRIPTIONS,
  WebsiteDesignThumbnail,
  type WebsiteDesignPresetSpec,
} from '../data/websiteDesignPresets';
import { WEBSITE_LAYOUT_OPTIONS, WEBSITE_SECTION_CATALOG } from '../utils/websiteStudioEngine';
import { WEBSITE_MUSIC_TRACKS } from '../utils/websiteMusicEngine';
import {
  CURATED_STUDIO_GALLERY_ASSETS,
  uploadStudioImage,
  isSafeStudioMediaUrl,
} from '../services/cloudinary';
import { useAuth } from '../context/AuthContext';
import { useTenant } from '../context/TenantContext';
import {
  generateSlugFromPartnerNames,
  getDynamicWeddingUrl,
  getDynamicCelebrationUrl,
  normalizeCoupleSlug,
} from '../utils/slugEngine';
import { OptimizedPicture } from './OptimizedPicture';
import { UpgradeToPublishModal } from './UpgradeToPublishModal';
import { ShagunShriSimplifiedIcon } from './ShagunShriLogo';
import { CelebrationMonogramBadge } from './CelebrationMonogramBadge';
import type { DemoWeddingStudioCommand } from './DemoWeddingView';
import {
  StudioLivePreviewPane,
  type StudioPreviewDevice,
} from './studio/StudioLivePreviewPane';
import { FullScreenWebsitePreviewModal } from './studio/FullScreenWebsitePreviewModal';
import { WishlistAppearanceControls } from './studio/WishlistAppearanceControls';
import { HeroDesignPicker } from './HeroDesignPicker';
import { resolveHeroDesignSpec } from '../data/heroDesigns';
import {
  HEADER_IDENTITY_MODES,
  MONOGRAM_STYLES,
  computeCelebrationInitials,
  normalizeWebsiteIdentityConfig,
  resolveCelebrationBrowserMetadata,
} from '../utils/celebrationBrandingEngine';
import {
  WizardStudioDraft,
  SUGGESTED_COLOUR_PALETTES,
  DEFAULT_HERO_TRANSFORM,
  WIZARD_DRAFT_STORAGE_KEY,
  buildEventsFromProfile,
  buildInitialWizardDraft,
  convertWizardDraftToPreviewWeddingData,
  evaluateStudioReadiness,
} from '../utils/studioWizardModel';
import {
  DEFAULT_CREATIVE_STUDIO_CONFIG,
  getSavedPreferredStudioMode,
  hasManualCustomisations,
  normalizeCreativeStudioConfig,
  savePreferredStudioMode,
  type WebsiteEditorMode,
} from '../utils/creativeStudioEngine';
import { CreativeStudioWorkspace } from './studio/CreativeStudioWorkspace';

interface CreateWeddingViewProps {
  demoData: DemoWeddingData;
  initialCategory?: CelebrationCategorySlug;
  initialEditorMode?: WebsiteEditorMode;
  onUpdateDemoWedding?: (updated: Partial<DemoWeddingData>) => void;
  onAddCustomGoal?: (goal: WishlistGoal) => void;
  onViewLiveDemo: (slug?: string) => void;
  onOpenDashboard?: () => void;
  onBackHome?: () => void;
}

type DraftSaveStatus = 'saved' | 'unsaved' | 'saving' | 'error';

const WIZARD_STEPS = [
  { step: 1, title: 'Celebration Details', short: 'Details' },
  { step: 2, title: 'Choose Your Theme', short: 'Theme' },
  { step: 3, title: 'Personalise Website', short: 'Personalise' },
  { step: 4, title: 'Itinerary & Venue', short: 'Itinerary' },
  { step: 5, title: 'Gift Wishlist', short: 'Wishlist' },
  { step: 6, title: 'Preview & Publish', short: 'Publish' },
] as const;

const MAX_UNDO_HISTORY = 35;

export const CreateWeddingView: React.FC<CreateWeddingViewProps> = ({
  initialCategory,
  initialEditorMode,
  onViewLiveDemo,
  onOpenDashboard,
  onBackHome,
}) => {
  const { user, loginDemoCouple } = useAuth();
  const {
    weddings,
    membershipPlans,
    activeAccountUsageSummary,
    getUserMembershipForWedding,
    checkSlugAvailability,
    createOrRegisterCoupleTenant,
    publishWeddingChanges,
    purchaseHeroDesignAddOnTestMode,
    setActiveWeddingById,
  } = useTenant();

  const [currentStep, setCurrentStep] = useState<number>(1);
  const [editorMode, setEditorMode] = useState<WebsiteEditorMode>(() => {
    if (initialEditorMode === 'manual' || initialEditorMode === 'creative_studio') {
      return 'creative_studio';
    }
    if (initialEditorMode === 'template' || initialEditorMode === 'quick_builder') {
      return 'quick_builder';
    }
    if (initialCategory) {
      return 'quick_builder';
    }
    return getSavedPreferredStudioMode('template') === 'manual'
      ? 'creative_studio'
      : 'quick_builder';
  });
  const [draft, setDraft] = useState<WizardStudioDraft>(() =>
    buildInitialWizardDraft(initialCategory)
  );
  const [historyPast, setHistoryPast] = useState<WizardStudioDraft[]>([]);
  const [historyFuture, setHistoryFuture] = useState<WizardStudioDraft[]>([]);

  const [draftSaveStatus, setDraftSaveStatus] = useState<DraftSaveStatus>('saved');
  const [isDirty, setIsDirty] = useState<boolean>(false);
  const [lastSavedTimeLabel, setLastSavedTimeLabel] = useState<string | null>(null);
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  // Preview Toolbar & Responsive Overlay State
  const [previewDevice, setPreviewDevice] = useState<StudioPreviewDevice>('desktop');
  const [isDesktopPreviewExpanded, setIsDesktopPreviewExpanded] = useState<boolean>(false);
  const [isMobilePreviewOpen, setIsMobilePreviewOpen] = useState<boolean>(false);
  const [studioCommand, setStudioCommand] = useState<DemoWeddingStudioCommand | null>(null);

  // Step 1 UI helper state
  const [showWorkspaceSwitcher, setShowWorkspaceSwitcher] = useState<boolean>(false);
  const [coverUrlInput, setCoverUrlInput] = useState<string>('');
  const [uploadingImage, setUploadingImage] = useState<boolean>(false);
  const [mediaNotice, setMediaNotice] = useState<string | null>(null);

  // Step 2 UI filter
  const [step2DesignTab, setStep2DesignTab] = useState<'presets' | 'themes'>('presets');
  const [designPresetFilter, setDesignPresetFilter] = useState<'all' | MembershipTierSlug>('all');
  const [themeFilter, setThemeFilter] = useState<'all' | 'standard' | 'premium' | 'exclusive'>('all');

  // Step 3 UI state
  const [showIdentitySettings, setShowIdentitySettings] = useState<boolean>(false);
  const [showAdvancedStyling, setShowAdvancedStyling] = useState<boolean>(false);
  const [newGalleryCaption, setNewGalleryCaption] = useState<string>('');
  const [newGalleryTag, setNewGalleryTag] = useState<string>('Celebration');
  const [newGalleryUrl, setNewGalleryUrl] = useState<string>('');
  const [newMilestoneYear, setNewMilestoneYear] = useState<string>('');
  const [newMilestoneTitle, setNewMilestoneTitle] = useState<string>('');
  const [newMilestoneDesc, setNewMilestoneDesc] = useState<string>('');
  const [highlightedStep3Section, setHighlightedStep3Section] = useState<string | null>(null);

  // Step 4 UI state
  const [expandedEventId, setExpandedEventId] = useState<string | null>(null);
  const [showAddEventForm, setShowAddEventForm] = useState<boolean>(false);
  const [newEvtTitle, setNewEvtTitle] = useState<string>('');
  const [newEvtDate, setNewEvtDate] = useState<string>('18 December 2027');
  const [newEvtTime, setNewEvtTime] = useState<string>('7:00 PM Onwards');
  const [newEvtVenue, setNewEvtVenue] = useState<string>('');
  const [newEvtDressCode, setNewEvtDressCode] = useState<string>('Festive Indian Elegance');
  const [newEvtDescription, setNewEvtDescription] = useState<string>('');

  // Step 5 UI state
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
  const [newGoalTitle, setNewGoalTitle] = useState<string>('');
  const [newGoalCategory, setNewGoalCategory] = useState<string>(WISHLIST_CATEGORIES[0]);
  const [newGoalTarget, setNewGoalTarget] = useState<number>(75000);
  const [newGoalDescription, setNewGoalDescription] = useState<string>('');
  const [newGoalExternalUrl, setNewGoalExternalUrl] = useState<string>('');
  const [newGoalImageUrl, setNewGoalImageUrl] = useState<string>('');

  // Step 6 & Confirmation modals
  const [upgradePublishTarget, setUpgradePublishTarget] = useState<DemoWeddingData | null>(null);
  const [upgradeReason, setUpgradeReason] = useState<string | undefined>(undefined);
  const [publishedTenant, setPublishedTenant] = useState<DemoWeddingData | null>(null);
  const [leaveConfirmTarget, setLeaveConfirmTarget] = useState<'home' | 'dashboard' | null>(null);
  const [pendingTemplateSwitch, setPendingTemplateSwitch] =
    useState<WebsiteThemeExtendedSpec | null>(null);
  const [pendingDesignPreset, setPendingDesignPreset] =
    useState<WebsiteDesignPresetSpec | null>(null);
  const [blankCanvasConfirmOpen, setBlankCanvasConfirmOpen] = useState<boolean>(false);

  // Scroll Refs
  const editorScrollRef = useRef<HTMLDivElement | null>(null);
  const savedEditorScrollTopRef = useRef<number>(0);
  const cmdSeqRef = useRef<number>(1);
  const hydratedRef = useRef<boolean>(false);

  const step3HeroSectionRef = useRef<HTMLDivElement | null>(null);
  const step3CopySectionRef = useRef<HTMLDivElement | null>(null);
  const step3StorySectionRef = useRef<HTMLDivElement | null>(null);
  const step3GallerySectionRef = useRef<HTMLDivElement | null>(null);
  const step3VisibilitySectionRef = useRef<HTMLDivElement | null>(null);

  const dispatchPreviewCommand = useCallback(
    (
      type: DemoWeddingStudioCommand['type'],
      sectionId?: WebsiteSectionId
    ) => {
      cmdSeqRef.current += 1;
      setStudioCommand({ seq: cmdSeqRef.current, type, sectionId });
    },
    []
  );

  // Centralized state updater maintaining Undo/Redo history cleanly
  const updateDraft = useCallback(
    (
      updater:
        | Partial<WizardStudioDraft>
        | ((prev: WizardStudioDraft) => WizardStudioDraft),
      recordHistory = true
    ) => {
      setDraft((prev) => {
        const next =
          typeof updater === 'function' ? updater(prev) : { ...prev, ...updater };
        if (next === prev) return prev;
        if (recordHistory) {
          setHistoryPast((past) => [...past.slice(-(MAX_UNDO_HISTORY - 1)), prev]);
          setHistoryFuture([]);
        }
        return next;
      });
      setIsDirty(true);
      setDraftSaveStatus('unsaved');
    },
    []
  );

  const handleUndo = useCallback(() => {
    setHistoryPast((past) => {
      if (past.length === 0) return past;
      const previous = past[past.length - 1];
      setDraft((curr) => {
        setHistoryFuture((fut) => [curr, ...fut.slice(0, MAX_UNDO_HISTORY - 1)]);
        return previous;
      });
      setIsDirty(true);
      setDraftSaveStatus('unsaved');
      return past.slice(0, -1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setHistoryFuture((fut) => {
      if (fut.length === 0) return fut;
      const next = fut[0];
      setDraft((curr) => {
        setHistoryPast((past) => [...past.slice(-(MAX_UNDO_HISTORY - 1)), curr]);
        return next;
      });
      setIsDirty(true);
      setDraftSaveStatus('unsaved');
      return fut.slice(1);
    });
  }, []);

  // Keyboard shortcuts for Undo / Redo inside Studio
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey)) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      // Let browser native input undo operate inside text fields unless user isn't focused in an input
      if (tag === 'input' || tag === 'textarea') return;
      if (e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if (
        e.key.toLowerCase() === 'y' ||
        (e.key.toLowerCase() === 'z' && e.shiftKey)
      ) {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo]);

  // Load saved local draft once on mount (unless explicit initialCategory passed)
  useEffect(() => {
    if (hydratedRef.current) return;
    hydratedRef.current = true;
    if (initialCategory) {
      setDraft(buildInitialWizardDraft(initialCategory));
      setCurrentStep(1);
      setIsDirty(false);
      setDraftSaveStatus('saved');
      return;
    }
    try {
      const saved = localStorage.getItem(WIZARD_DRAFT_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        const base = buildInitialWizardDraft(parsed.celebrationCategory);
        const merged: WizardStudioDraft = {
          ...base,
          celebrationCategory: parsed.celebrationCategory || base.celebrationCategory,
          celebrationTitle: parsed.celebrationTitle ?? base.celebrationTitle,
          email: parsed.email ?? base.email,
          partnerOne: parsed.partnerOne ?? base.partnerOne,
          partnerTwo: typeof parsed.partnerTwo === 'string' ? parsed.partnerTwo : base.partnerTwo,
          weddingDate: parsed.weddingDate ?? base.weddingDate,
          weddingDateIso: parsed.weddingDateIso ?? base.weddingDateIso,
          celebrationTime: parsed.celebrationTime ?? base.celebrationTime,
          city: parsed.city ?? base.city,
          venue: parsed.venue ?? base.venue,
          venueDirectionsNote: parsed.venueDirectionsNote ?? base.venueDirectionsNote,
          venueMapQuery: parsed.venueMapQuery ?? base.venueMapQuery,
          customSlug: parsed.customSlug ?? base.customSlug,
          slugTouchedManually: Boolean(parsed.customSlug),
          selectedThemeId: parsed.selectedThemeId ?? base.selectedThemeId,
          designPresetId: parsed.designPresetId ?? base.designPresetId,
          compositionType: parsed.compositionType ?? base.compositionType,
          primaryColor: parsed.primaryColor ?? base.primaryColor,
          accentColor: parsed.accentColor ?? base.accentColor,
          secondaryAccentColor: parsed.secondaryAccentColor ?? base.secondaryAccentColor,
          canvasBg: parsed.canvasBg ?? base.canvasBg,
          websiteLayout: parsed.websiteLayout ?? base.websiteLayout,
          fontPairing: parsed.fontPairing ?? base.fontPairing,
          fontScale: parsed.fontScale ?? base.fontScale,
          coverLayout: parsed.coverLayout ?? base.coverLayout,
          buttonStyle: parsed.buttonStyle ?? base.buttonStyle,
          cardStyle: parsed.cardStyle ?? base.cardStyle,
          sectionSpacing: parsed.sectionSpacing ?? base.sectionSpacing,
          navStyle: parsed.navStyle ?? base.navStyle,
          countdownStyle: parsed.countdownStyle ?? base.countdownStyle,
          footerVariant: parsed.footerVariant ?? base.footerVariant,
          heroImageWidthMode: parsed.heroImageWidthMode ?? base.heroImageWidthMode,
          animationsEnabled: parsed.animationsEnabled ?? base.animationsEnabled,
          animationId: parsed.animationId ?? base.animationId,
          backgroundPresetId: parsed.backgroundPresetId ?? base.backgroundPresetId,
          backgroundStyleType: parsed.backgroundStyleType ?? base.backgroundStyleType,
          backgroundGradientCss: parsed.backgroundGradientCss ?? base.backgroundGradientCss,
          backgroundPatternScalePct:
            parsed.backgroundPatternScalePct ?? base.backgroundPatternScalePct,
          backgroundPosition: parsed.backgroundPosition ?? base.backgroundPosition,
          backgroundOpacityPct: parsed.backgroundOpacityPct ?? base.backgroundOpacityPct,
          customBackgroundImageUrl: parsed.customBackgroundImageUrl ?? base.customBackgroundImageUrl,
          musicEnabled: parsed.musicEnabled ?? base.musicEnabled,
          musicTrackId: parsed.musicTrackId ?? base.musicTrackId,
          heroDesignId: parsed.heroDesignId ?? base.heroDesignId,
          heroPhotoFrameId: parsed.heroPhotoFrameId ?? base.heroPhotoFrameId,
          heroDividerId: parsed.heroDividerId ?? base.heroDividerId,
          heroTagline: parsed.heroTagline ?? base.heroTagline,
          heroAnimatedDivider: Boolean(parsed.heroAnimatedDivider),
          heroPhotoPlacement: parsed.heroPhotoPlacement ?? base.heroPhotoPlacement,
          heroDecorIntensity: parsed.heroDecorIntensity ?? base.heroDecorIntensity,
          heroImage: parsed.heroImage ?? base.heroImage,
          coupleImage: parsed.coupleImage ?? base.coupleImage,
          heroImageTransform: parsed.heroImageTransform ?? base.heroImageTransform,
          coupleImageTransform: parsed.coupleImageTransform ?? base.coupleImageTransform,
          welcomeNote: parsed.welcomeNote ?? base.welcomeNote,
          storyExcerpt: parsed.storyExcerpt ?? base.storyExcerpt,
          fullStory: parsed.fullStory ?? base.fullStory,
          thankYouNote: parsed.thankYouNote ?? base.thankYouNote,
          milestones: Array.isArray(parsed.milestones) ? parsed.milestones : base.milestones,
          gallery: Array.isArray(parsed.gallery) ? parsed.gallery : base.gallery,
          sections: Array.isArray(parsed.sections) ? parsed.sections : base.sections,
          events:
            Array.isArray(parsed.events) && parsed.events.length > 0
              ? parsed.events
              : base.events,
          wishlistEnabled: parsed.wishlistEnabled ?? true,
          wishlistGoals: Array.isArray(parsed.wishlistGoals)
            ? parsed.wishlistGoals
            : base.wishlistGoals,
          visibility: parsed.visibility ?? base.visibility,
          hideVenue: Boolean(parsed.hideVenue),
          hideTargetAmounts: Boolean(parsed.hideTargetAmounts),
          hideContributionProgress: Boolean(parsed.hideContributionProgress),
          hideContributorNamesPublicly: Boolean(parsed.hideContributorNamesPublicly),
          disableGuestbook: Boolean(parsed.disableGuestbook),
          guestbookModerationEnabled: Boolean(parsed.guestbookModerationEnabled),
          hideShagunShriBranding: Boolean(parsed.hideShagunShriBranding),
          websiteIdentity: normalizeWebsiteIdentityConfig(parsed.websiteIdentity),
          creativeStudio: normalizeCreativeStudioConfig(parsed.creativeStudio),
        };
        setDraft(merged);
        if (
          !initialEditorMode &&
          parsed.creativeStudio?.lastEditedMode === 'creative_studio'
        ) {
          setEditorMode('creative_studio');
        }
        if (
          typeof parsed.currentStep === 'number' &&
          parsed.currentStep >= 1 &&
          parsed.currentStep <= 6
        ) {
          setCurrentStep(parsed.currentStep);
        }
        if (parsed.savedAt) {
          setLastSavedTimeLabel(parsed.savedAt);
        }
      }
    } catch {
      // Ignore malformed stored draft
    }
  }, [initialCategory, initialEditorMode]);

  // Debounced automatic local draft persistence (zero Firestore writes)
  const persistLocalDraft = useCallback(
    (stepToSave: number, draftToSave: WizardStudioDraft): boolean => {
      try {
        setDraftSaveStatus('saving');
        const nowStr = new Date().toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
        });
        const payload = {
          ...draftToSave,
          currentStep: stepToSave,
          savedAt: nowStr,
        };
        localStorage.setItem(WIZARD_DRAFT_STORAGE_KEY, JSON.stringify(payload));
        setLastSavedTimeLabel(nowStr);
        setDraftSaveStatus('saved');
        return true;
      } catch {
        setDraftSaveStatus('error');
        return false;
      }
    },
    []
  );

  useEffect(() => {
    if (!isDirty) return;
    const timer = window.setTimeout(() => {
      persistLocalDraft(currentStep, draft);
    }, 900);
    return () => window.clearTimeout(timer);
  }, [draft, currentStep, isDirty, persistLocalDraft]);

  // Warn before closing tab if there are unpersisted changes
  useEffect(() => {
    if (!isDirty || draftSaveStatus === 'saved') return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty, draftSaveStatus]);

  // Re-evaluate initialCategory changes cleanly
  useEffect(() => {
    if (!initialCategory) return;
    const next = buildInitialWizardDraft(initialCategory);
    setDraft(next);
    setHistoryPast([]);
    setHistoryFuture([]);
    setCurrentStep(1);
    setPublishedTenant(null);
    setIsDirty(false);
    setDraftSaveStatus('saved');
  }, [initialCategory]);

  const activeProfile = getCelebrationProfile(draft.celebrationCategory);
  const urlPrefix = activeProfile.slug === 'wedding' ? 'w' : 'c';

  const activeThemeSpec: WebsiteThemeExtendedSpec = useMemo(() => {
    return (
      ALL_WEBSITE_THEMES.find((t) => t.id === draft.selectedThemeId) ||
      ALL_WEBSITE_THEMES[0]
    );
  }, [draft.selectedThemeId]);

  const previewWeddingData = useMemo(
    () => convertWizardDraftToPreviewWeddingData(draft, activeThemeSpec),
    [draft, activeThemeSpec]
  );

  const slugValidation = checkSlugAvailability(
    draft.customSlug,
    undefined,
    draft.partnerOne,
    draft.partnerTwo,
    draft.weddingDate
  );

  const activeHostMembership = useMemo(() => {
    const primaryWeddingId = weddings[0]?.id || 'wedding_aarav_ananya';
    return getUserMembershipForWedding(primaryWeddingId);
  }, [weddings, getUserMembershipForWedding]);

  const hostEntitlements = useMemo(
    () => evaluateWebsiteStudioEntitlements(activeHostMembership, membershipPlans),
    [activeHostMembership, membershipPlans]
  );

  const activePlanSpec = useMemo(
    () => membershipPlans.find((p) => p.id === activeHostMembership.planId),
    [membershipPlans, activeHostMembership.planId]
  );

  const wishlistCapLimit = activePlanSpec?.wishlistItemsLimit ?? 2;

  const readiness = useMemo(
    () =>
      evaluateStudioReadiness({
        draft,
        activeTheme: activeThemeSpec,
        entitlements: hostEntitlements,
        usageSummary: activeAccountUsageSummary,
        slugAvailable: slugValidation.isAvailable,
        wishlistCapLimit,
      }),
    [
      draft,
      activeThemeSpec,
      hostEntitlements,
      activeAccountUsageSummary,
      slugValidation.isAvailable,
      wishlistCapLimit,
    ]
  );

  const filteredThemes = useMemo(() => {
    if (themeFilter === 'all') return ALL_WEBSITE_THEMES;
    return ALL_WEBSITE_THEMES.filter((t) => t.tierCategory === themeFilter);
  }, [themeFilter]);

  const filteredDesignPresets = useMemo(() => {
    if (designPresetFilter === 'all') return ALL_WEBSITE_DESIGN_PRESETS;
    const tierOrderMap: Record<MembershipTierSlug, number> = {
      shubh: 1,
      samriddhi: 2,
      saubhagya: 3,
      utsav: 4,
      maharaja: 5,
      rajsi: 6,
      shahi: 7,
    };
    const targetOrder = tierOrderMap[designPresetFilter] || 7;
    return ALL_WEBSITE_DESIGN_PRESETS.filter((p) => p.minTierOrder <= targetOrder);
  }, [designPresetFilter]);

  const displayHonorees = formatHonoreeDisplayNames(
    draft.partnerOne.trim() || 'Your Celebration',
    draft.partnerTwo.trim(),
    draft.celebrationCategory
  );

  const normalizedWizardIdentity: WebsiteIdentityConfig = useMemo(
    () => normalizeWebsiteIdentityConfig(draft.websiteIdentity),
    [draft.websiteIdentity]
  );

  const wizardInitials = useMemo(
    () =>
      computeCelebrationInitials(
        draft.partnerOne,
        draft.partnerTwo,
        normalizedWizardIdentity.customInitials,
        displayHonorees
      ),
    [
      draft.partnerOne,
      draft.partnerTwo,
      normalizedWizardIdentity.customInitials,
      displayHonorees,
    ]
  );

  const wizardBrowserMeta = useMemo(
    () =>
      resolveCelebrationBrowserMetadata({
        coupleNames: displayHonorees,
        partnerOne: draft.partnerOne,
        partnerTwo: draft.partnerTwo,
        celebrationCategory: draft.celebrationCategory,
        celebrationTitle: draft.celebrationTitle,
        weddingDate: draft.weddingDate,
        city: draft.city,
        venue: draft.venue,
        welcomeNote: draft.welcomeNote,
        heroImage: draft.heroImage,
        slug: slugValidation.normalizedSlug || draft.customSlug,
        routePrefix: urlPrefix,
        visibility: draft.visibility,
        publicationStatus: 'draft',
        hideVenue: draft.hideVenue,
        themePrimaryColor: draft.primaryColor || activeThemeSpec.primaryColor,
        themeAccentColor: draft.accentColor || activeThemeSpec.accentColor,
        themeSurfaceBg: activeThemeSpec.surfaceBg,
        isDarkTheme: activeThemeSpec.isDarkTheme,
        websiteIdentity: normalizedWizardIdentity,
        canUseCustomHeaderLogo: hostEntitlements.canUseCustomHeaderLogo,
        canUseCoutureMonogramStyles: hostEntitlements.canUseCoutureMonogramStyles,
      }),
    [
      displayHonorees,
      draft,
      slugValidation.normalizedSlug,
      urlPrefix,
      activeThemeSpec,
      normalizedWizardIdentity,
      hostEntitlements.canUseCustomHeaderLogo,
      hostEntitlements.canUseCoutureMonogramStyles,
    ]
  );

  const updateWizardIdentity = useCallback(
    (updater: (prev: WebsiteIdentityConfig) => WebsiteIdentityConfig) => {
      updateDraft((prev) => ({
        ...prev,
        websiteIdentity: updater(normalizeWebsiteIdentityConfig(prev.websiteIdentity)),
      }));
    },
    [updateDraft]
  );

  // Contextual Step Preview Orchestration (on step changes only, never on typing)
  useEffect(() => {
    if (currentStep === 4) {
      dispatchPreviewCommand('open_section', 'schedule');
    } else if (currentStep === 5) {
      dispatchPreviewCommand('scroll_to_wishlist');
    } else {
      dispatchPreviewCommand('close_section');
    }
    if (editorScrollRef.current) {
      editorScrollRef.current.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [currentStep, dispatchPreviewCommand]);

  const handleSaveDraftClick = () => {
    const ok = persistLocalDraft(currentStep, draft);
    if (ok) {
      setIsDirty(false);
      setStatusFeedback('Draft saved in browser storage.');
      window.setTimeout(() => setStatusFeedback(null), 3500);
    } else {
      setStatusFeedback('Unable to write draft to browser storage.');
    }
  };

  const handleRequestNavigation = (target: 'home' | 'dashboard') => {
    if (isDirty) {
      setLeaveConfirmTarget(target);
      return;
    }
    if (target === 'dashboard' && onOpenDashboard) onOpenDashboard();
    else if (target === 'home' && onBackHome) onBackHome();
  };

  const handleContinueLaterClick = () => {
    if (isDirty) {
      setLeaveConfirmTarget('home');
      return;
    }
    const ok = persistLocalDraft(currentStep, draft);
    if (ok) {
      setStatusFeedback(
        `Saved cleanly at Step ${currentStep} of 6. Returning home when ready...`
      );
      if (onBackHome) {
        onBackHome();
      }
    }
  };

  const handleApplyCategoryDefaults = (catSlug: CelebrationCategorySlug) => {
    const prof = getCelebrationProfile(catSlug);
    const recTheme =
      ALL_WEBSITE_THEMES.find((t) => t.id === prof.recommendedThemeId) ||
      ALL_WEBSITE_THEMES[0];

    updateDraft((prev) => {
      const nextP2 =
        !prof.requireSecondHonoree && prev.partnerTwo === 'Meera Rathore'
          ? ''
          : prof.requireSecondHonoree && !prev.partnerTwo.trim()
          ? prof.honoreeTwoPlaceholder.replace(/^e\.g\.\s*/i, '')
          : prev.partnerTwo;
      const nextP1 =
        prev.partnerOne === 'Kabir Oberoi' && prof.slug !== 'wedding'
          ? prof.honoreeOnePlaceholder.replace(/^e\.g\.\s*/i, '')
          : prev.partnerOne;
      const autoSlug = prev.slugTouchedManually
        ? prev.customSlug
        : generateSlugFromPartnerNames(nextP1, nextP2);

      return {
        ...prev,
        celebrationCategory: catSlug,
        celebrationTitle: prof.shortTag,
        partnerOne: nextP1,
        partnerTwo: nextP2,
        customSlug: autoSlug,
        selectedThemeId: recTheme.id,
        primaryColor: recTheme.primaryColor,
        accentColor: recTheme.accentColor,
        secondaryAccentColor: recTheme.secondaryAccentColor,
        canvasBg: recTheme.canvasBg,
        coverLayout: (recTheme.defaultCoverLayout as CoverLayoutStyle) || 'arch-frame',
        fontPairing: (recTheme.defaultFontPairing as FontPairingStyle) || 'cormorant-jakarta',
        animationId: recTheme.defaultAnimationId || 'liquid-silk',
        backgroundPresetId: recTheme.defaultBackgroundPreset || 'clean-ivory',
        welcomeNote: prof.defaultWelcomeNote,
        storyExcerpt: prof.defaultStoryExcerpt,
        fullStory: prof.defaultFullStory,
        thankYouNote: prof.defaultThankYouNote,
        wishlistGoals: buildStarterWishlistFromProfile(prof, 1),
        events: buildEventsFromProfile(catSlug, prev.weddingDate, prev.venue),
      };
    });
  };

  const applyThemeSpecWithPolicy = (
    theme: WebsiteThemeExtendedSpec,
    keepCustomisations: boolean
  ) => {
    updateDraft((prev) => ({
      ...prev,
      selectedThemeId: theme.id,
      primaryColor: theme.primaryColor,
      accentColor: theme.accentColor,
      secondaryAccentColor: theme.secondaryAccentColor,
      canvasBg: theme.canvasBg,
      coverLayout: (theme.defaultCoverLayout as CoverLayoutStyle) || prev.coverLayout,
      fontPairing: (theme.defaultFontPairing as FontPairingStyle) || prev.fontPairing,
      animationId: theme.defaultAnimationId || prev.animationId,
      backgroundPresetId: theme.defaultBackgroundPreset || prev.backgroundPresetId,
      creativeStudio: keepCustomisations
        ? normalizeCreativeStudioConfig(prev.creativeStudio)
        : {
            ...DEFAULT_CREATIVE_STUDIO_CONFIG,
            lastEditedMode:
              editorMode === 'creative_studio' ? 'creative_studio' : 'quick_builder',
          },
    }));
    setStatusFeedback(
      keepCustomisations
        ? `Applied "${theme.name}" template while preserving your custom edits.`
        : `Reset design cleanly to "${theme.name}" template defaults.`
    );
    window.setTimeout(() => setStatusFeedback(null), 3500);
  };

  const applyDesignPresetWithPolicy = (
    preset: WebsiteDesignPresetSpec,
    keepCustomisations: boolean
  ) => {
    const mappedButtonStyle: WizardStudioDraft['buttonStyle'] =
      preset.buttonStyle === 'pill' ? 'soft-pill' : preset.buttonStyle;
    const mappedCardStyle: WizardStudioDraft['cardStyle'] =
      preset.cardStyle === 'heritage-border'
        ? 'bordered'
        : preset.cardStyle === 'minimal-flat'
        ? 'soft-tinted'
        : 'elevated';
    const mappedSpacing: WizardStudioDraft['sectionSpacing'] =
      preset.sectionSpacing === 'compact' ? 'cozy' : preset.sectionSpacing;

    updateDraft((prev) => {
      const sectionOrderMap = new Map<WebsiteSectionId, number>();
      preset.sectionOrder.forEach((secId, idx) => sectionOrderMap.set(secId, idx));
      const nextSections = [...prev.sections]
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
        designPresetId: preset.id,
        compositionType: preset.compositionType,
        websiteLayout: preset.websiteLayout as WebsiteLayoutStyleId,
        heroDesignId: preset.heroDesignId,
        heroPhotoFrameId: preset.heroPhotoFrameId,
        heroDividerId: preset.heroDividerId,
        heroPhotoPlacement: preset.heroPhotoPlacement,
        heroImageWidthMode: preset.heroImageWidthMode,
        heroDecorIntensity: preset.heroDecorIntensity,
        coverLayout: (preset.coverLayout as CoverLayoutStyle) || prev.coverLayout,
        selectedThemeId: preset.recommendedThemeId,
        primaryColor: preset.palette.primaryColor,
        accentColor: preset.palette.accentColor,
        secondaryAccentColor: preset.palette.secondaryAccentColor,
        canvasBg: preset.palette.canvasBg,
        fontPairing: (preset.fontPairing as FontPairingStyle) || prev.fontPairing,
        fontScale: preset.fontScale,
        buttonStyle: mappedButtonStyle,
        cardStyle: mappedCardStyle,
        sectionSpacing: mappedSpacing,
        navStyle: preset.navStyle,
        countdownStyle: preset.countdownStyle,
        footerVariant: preset.footerVariant,
        backgroundPresetId: (preset.backgroundConfig.presetId ||
          'clean-ivory') as WebsiteBackgroundPresetId,
        backgroundStyleType: preset.backgroundConfig.styleType || 'solid',
        backgroundGradientCss: preset.backgroundConfig.gradientCss,
        backgroundPatternScalePct: preset.backgroundConfig.patternScalePct ?? 100,
        backgroundPosition: preset.backgroundConfig.backgroundPosition || 'center',
        backgroundOpacityPct: preset.backgroundConfig.opacityPct ?? 100,
        animationId: preset.animationId,
        animationsEnabled: preset.animationId !== 'none',
        sections: nextSections,
        creativeStudio: keepCustomisations
          ? {
              ...normalizeCreativeStudioConfig(prev.creativeStudio),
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
              lastEditedMode:
                editorMode === 'creative_studio' ? 'creative_studio' : 'quick_builder',
            },
      };
    });
    setStatusFeedback(
      keepCustomisations
        ? `Applied "${preset.name}" complete website design (${preset.compositionLabel}) while keeping your custom edits.`
        : `Applied "${preset.name}" complete Auto Design (${preset.compositionLabel}).`
    );
    window.setTimeout(() => setStatusFeedback(null), 3500);
  };

  const handleSelectDesignPreset = (preset: WebsiteDesignPresetSpec) => {
    if (
      preset.id !== draft.designPresetId &&
      hasManualCustomisations(draft.creativeStudio)
    ) {
      setPendingDesignPreset(preset);
      return;
    }
    applyDesignPresetWithPolicy(preset, false);
  };

  const handleConfirmBlankCanvasStart = () => {
    savePreferredStudioMode('manual');
    updateDraft((prev) => ({
      ...prev,
      designPresetId: undefined,
      compositionType: 'minimal-typography',
      backgroundPresetId: 'clean-ivory',
      backgroundStyleType: 'solid',
      backgroundGradientCss: undefined,
      backgroundPatternScalePct: 100,
      backgroundPosition: 'center',
      backgroundOpacityPct: 100,
      customBackgroundImageUrl: '',
      canvasBg: '#FAF7F2',
      animationsEnabled: false,
      creativeStudio: {
        ...DEFAULT_CREATIVE_STUDIO_CONFIG,
        lastEditedMode: 'creative_studio',
        canvasState: 'blank_empty',
        isBlankCanvas: true,
        manualStartOption: 'blank_canvas',
        gridSnapEnabled: prev.creativeStudio?.gridSnapEnabled ?? true,
        elementLayouts: {},
        textStyles: {},
        photoStyles: {},
        sectionStyles: {},
        buttonStyles: {},
        customBlocks: [],
        layerMeta: {},
        deviceOverrides: {},
      },
    }));
    setBlankCanvasConfirmOpen(false);
    setEditorMode('creative_studio');
    setStatusFeedback(
      'Blank Canvas active. Add headings, photographs, dividers, itinerary, or gift wishlist elements freely.'
    );
    window.setTimeout(() => setStatusFeedback(null), 3500);
  };

  const handleSelectThemeSpec = (theme: WebsiteThemeExtendedSpec) => {
    if (
      theme.id !== draft.selectedThemeId &&
      hasManualCustomisations(draft.creativeStudio)
    ) {
      setPendingTemplateSwitch(theme);
      return;
    }
    applyThemeSpecWithPolicy(theme, true);
  };

  const handleResetToThemeDefaults = () => {
    updateDraft((prev) => ({
      ...prev,
      primaryColor: activeThemeSpec.primaryColor,
      accentColor: activeThemeSpec.accentColor,
      secondaryAccentColor: activeThemeSpec.secondaryAccentColor,
      canvasBg: activeThemeSpec.canvasBg,
      websiteLayout: 'premium-tab-grid',
      coverLayout: (activeThemeSpec.defaultCoverLayout as CoverLayoutStyle) || 'arch-frame',
      fontPairing:
        (activeThemeSpec.defaultFontPairing as FontPairingStyle) || 'cormorant-jakarta',
      buttonStyle: 'rounded',
      cardStyle: 'elevated',
      sectionSpacing: 'balanced',
      animationsEnabled: true,
      animationId: activeThemeSpec.defaultAnimationId || 'liquid-silk',
      backgroundPresetId: activeThemeSpec.defaultBackgroundPreset || 'clean-ivory',
      customBackgroundImageUrl: '',
      heroImageTransform: { ...DEFAULT_HERO_TRANSFORM },
      creativeStudio: {
        ...DEFAULT_CREATIVE_STUDIO_CONFIG,
        lastEditedMode:
          editorMode === 'creative_studio' ? 'creative_studio' : 'quick_builder',
      },
    }));
    setStatusFeedback(`Restored "${activeThemeSpec.name}" default styling.`);
    window.setTimeout(() => setStatusFeedback(null), 3500);
  };

  const handleImageFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'hero' | 'couple' | 'gallery' | 'wishlist-new' | 'logo' | string
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    setMediaNotice(null);
    try {
      const res = await uploadStudioImage({
        fileOrUrl: file,
        weddingId: slugValidation.normalizedSlug || 'wizard-draft',
        category:
          target === 'hero'
            ? 'hero'
            : target === 'couple' || target === 'logo'
            ? 'portrait'
            : 'gallery',
      });
      if (target === 'hero') {
        updateDraft({ heroImage: res.url });
      } else if (target === 'couple') {
        updateDraft({ coupleImage: res.url });
      } else if (target === 'logo') {
        updateWizardIdentity((prev) => ({
          ...prev,
          headerMode: 'custom_logo',
          customLogoUrl: res.url,
        }));
      } else if (target === 'gallery') {
        setNewGalleryUrl(res.url);
      } else if (target === 'wishlist-new') {
        setNewGoalImageUrl(res.url);
      } else if (target.startsWith('wishlist-edit:')) {
        const goalId = target.replace('wishlist-edit:', '');
        updateDraft((prev) => ({
          ...prev,
          wishlistGoals: prev.wishlistGoals.map((g) =>
            g.id === goalId ? { ...g, image: res.url } : g
          ),
        }));
      }
      setMediaNotice(
        res.provider === 'cloudinary-signed'
          ? 'Uploaded cleanly to ShagunShri Cloudinary CDN.'
          : res.message || 'Curated asset applied safely.'
      );
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleApplyCoverUrl = () => {
    const trimmed = coverUrlInput.trim();
    if (!isSafeStudioMediaUrl(trimmed)) {
      setValidationError(
        'Please enter a valid HTTPS image URL (Base64 data URLs are blocked for security).'
      );
      return;
    }
    setValidationError(null);
    updateDraft({ heroImage: trimmed });
    setCoverUrlInput('');
    setMediaNotice('Custom HTTPS cover photo applied.');
  };

  const validateStep = (stepNumber: number): boolean => {
    setValidationError(null);
    if (stepNumber === 1) {
      if (!draft.email.trim() || !draft.email.includes('@')) {
        setValidationError('Enter a valid host email address to continue.');
        return false;
      }
      if (!draft.partnerOne.trim()) {
        setValidationError(`Enter ${activeProfile.honoreeOneLabel} to continue.`);
        return false;
      }
      if (activeProfile.requireSecondHonoree && !draft.partnerTwo.trim()) {
        setValidationError(`Enter ${activeProfile.honoreeTwoLabel} to continue.`);
        return false;
      }
      if (!draft.weddingDate.trim()) {
        setValidationError(`Specify ${activeProfile.dateLabel.toLowerCase()}.`);
        return false;
      }
      if (!slugValidation.isAvailable) {
        setValidationError(slugValidation.statusMessage);
        return false;
      }
    }
    return true;
  };

  const goToStep = (targetStep: number) => {
    if (targetStep > currentStep && !validateStep(currentStep)) return;
    setValidationError(null);
    setCurrentStep(Math.max(1, Math.min(6, targetStep)));
  };

  // Step 3 Preview -> Editor click synchronization
  const handlePreviewSectionClicked = useCallback(
    (sectionId: WebsiteSectionId | 'hero') => {
      if (currentStep !== 3) return;
      const refMap: Partial<
        Record<WebsiteSectionId | 'hero', React.RefObject<HTMLDivElement | null>>
      > = {
        hero: step3HeroSectionRef,
        welcome: step3CopySectionRef,
        story: step3StorySectionRef,
        gallery: step3GallerySectionRef,
        thank_you: step3CopySectionRef,
      };
      const targetRef = refMap[sectionId] || step3VisibilitySectionRef;
      setHighlightedStep3Section(sectionId);
      targetRef?.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      window.setTimeout(() => setHighlightedStep3Section(null), 2200);
    },
    [currentStep]
  );

  // Step 3 Gallery helpers
  const handleAddGalleryPhoto = (urlOverride?: string) => {
    const urlToAdd = (urlOverride || newGalleryUrl).trim();
    if (!isSafeStudioMediaUrl(urlToAdd)) {
      setValidationError('Choose a curated image or enter a valid HTTPS image URL.');
      return;
    }
    setValidationError(null);
    updateDraft((prev) => ({
      ...prev,
      gallery: [
        ...prev.gallery,
        {
          id: `wiz_gal_${Date.now()}`,
          url: urlToAdd,
          caption: newGalleryCaption.trim() || `${displayHonorees} · Moment`,
          eventTag: newGalleryTag.trim() || activeProfile.title,
          orderIndex: prev.gallery.length,
        },
      ],
    }));
    setNewGalleryCaption('');
    setNewGalleryUrl('');
  };

  const handleMoveGalleryPhoto = (index: number, direction: -1 | 1) => {
    updateDraft((prev) => {
      const targetIdx = index + direction;
      if (targetIdx < 0 || targetIdx >= prev.gallery.length) return prev;
      const copy = [...prev.gallery];
      const [item] = copy.splice(index, 1);
      copy.splice(targetIdx, 0, item);
      return {
        ...prev,
        gallery: copy.map((g, i) => ({ ...g, orderIndex: i })),
      };
    });
  };

  const handleMoveSectionOrder = (index: number, direction: -1 | 1) => {
    updateDraft((prev) => {
      const targetIdx = index + direction;
      if (targetIdx < 0 || targetIdx >= prev.sections.length) return prev;
      const copy = [...prev.sections];
      const [item] = copy.splice(index, 1);
      copy.splice(targetIdx, 0, item);
      return {
        ...prev,
        sections: copy.map((s, i) => ({ ...s, orderIndex: i })),
      };
    });
  };

  // Step 4 Itinerary helpers (preserve existing IDs & RSVP links!)
  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEvtTitle.trim()) return;
    const item: WeddingEventItem = {
      id: `wiz_evt_${Date.now()}`,
      title: newEvtTitle.trim(),
      date: newEvtDate.trim() || draft.weddingDate,
      time: newEvtTime.trim() || '7:00 PM Onwards',
      venue: newEvtVenue.trim() || draft.venue,
      dressCode: newEvtDressCode.trim() || 'Festive Indian Attire',
      description:
        newEvtDescription.trim() ||
        'Join our family and loved ones for this auspicious celebration gathering.',
    };
    updateDraft((prev) => ({
      ...prev,
      events: [...prev.events, item],
    }));
    setExpandedEventId(item.id);
    setShowAddEventForm(false);
    setNewEvtTitle('');
    setNewEvtDescription('');
    dispatchPreviewCommand('open_section', 'schedule');
  };

  const handleUpdateEventField = (
    eventId: string,
    field: keyof WeddingEventItem,
    value: string
  ) => {
    updateDraft((prev) => ({
      ...prev,
      events: prev.events.map((ev) =>
        ev.id === eventId ? { ...ev, [field]: value } : ev
      ),
    }));
  };

  const handleMoveEvent = (index: number, direction: -1 | 1) => {
    updateDraft((prev) => {
      const targetIdx = index + direction;
      if (targetIdx < 0 || targetIdx >= prev.events.length) return prev;
      const copy = [...prev.events];
      const [item] = copy.splice(index, 1);
      copy.splice(targetIdx, 0, item);
      return { ...prev, events: copy };
    });
    dispatchPreviewCommand('open_section', 'schedule');
  };

  // Step 5 Wishlist helpers
  const handleAddGoalInWizard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGoalTitle.trim()) return;
    const cleanedExternal = newGoalExternalUrl.trim();
    const safeExternal =
      cleanedExternal && cleanedExternal.startsWith('https://')
        ? cleanedExternal
        : undefined;
    const safeImage = isSafeStudioMediaUrl(newGoalImageUrl.trim())
      ? newGoalImageUrl.trim()
      : newGoalCategory === 'Dream honeymoon' || newGoalCategory === 'International travel'
      ? SHAGUNLY_IMAGES.goalHoneymoon
      : newGoalCategory === 'Home appliances' || newGoalCategory === 'Experiences'
      ? SHAGUNLY_IMAGES.goalCulinary
      : SHAGUNLY_IMAGES.goalHome;

    const goal: WishlistGoal = {
      id: `wiz_goal_${Date.now()}`,
      title: newGoalTitle.trim(),
      category: newGoalCategory,
      description:
        newGoalDescription.trim() ||
        'A meaningful milestone added to our personalised ShagunShri gift wishlist.',
      coupleNote: 'Thank you for blessing this dream with us!',
      targetAmount: Math.max(1000, Number(newGoalTarget) || 50000),
      raisedAmount: 0,
      contributorsCount: 0,
      image: safeImage,
      externalProductUrl: safeExternal,
      suggestedAmounts: [501, 1001, 2101, 5001],
      isActive: true,
      orderIndex: draft.wishlistGoals.length,
    };
    updateDraft((prev) => ({
      ...prev,
      wishlistEnabled: true,
      wishlistGoals: [...prev.wishlistGoals, goal],
    }));
    setNewGoalTitle('');
    setNewGoalDescription('');
    setNewGoalExternalUrl('');
    setNewGoalImageUrl('');
    dispatchPreviewCommand('scroll_to_wishlist');
  };

  const handleMoveGoal = (index: number, direction: -1 | 1) => {
    updateDraft((prev) => {
      const targetIdx = index + direction;
      if (targetIdx < 0 || targetIdx >= prev.wishlistGoals.length) return prev;
      const copy = [...prev.wishlistGoals];
      const [item] = copy.splice(index, 1);
      copy.splice(targetIdx, 0, item);
      return {
        ...prev,
        wishlistGoals: copy.map((g, i) => ({ ...g, orderIndex: i })),
      };
    });
  };

  // Explicit Save Draft or Publish execution
  const handlePublishNewWedding = (asDraftOnly = false) => {
    if (!validateStep(1)) {
      setCurrentStep(1);
      return;
    }

    const p1 = draft.partnerOne.trim() || 'Kabir Oberoi';
    const p2 = draft.partnerTwo.trim();
    const coupleNames = formatHonoreeDisplayNames(p1, p2, draft.celebrationCategory);
    const s1 = p1.split(/\s+/)[0] || 'ShagunShri';
    const s2 = p2 ? p2.split(/\s+/)[0] : '';
    const computedHashtag = s2
      ? `#${s1}${activeProfile.defaultHashtagPrefix}${s2}`
      : `#${s1}${activeProfile.defaultHashtagPrefix}`;

    const wantsImmediatePublish = !asDraftOnly;
    const hasCreditAvailable = activeAccountUsageSummary.celebrationsRemaining > 0;
    const shouldSaveDraftFirst = !wantsImmediatePublish || !hasCreditAvailable;

    const syncedSections = draft.sections.map((s) => {
      if (s.id === 'wishlist') return { ...s, enabled: draft.wishlistEnabled && s.enabled };
      if (s.id === 'guestbook') return { ...s, enabled: s.enabled && !draft.disableGuestbook };
      return s;
    });
    const isWishlistEnabledResolved =
      syncedSections.find((s) => s.id === 'wishlist')?.enabled ?? draft.wishlistEnabled;

    const created = createOrRegisterCoupleTenant({
      email: draft.email,
      partnerOne: p1,
      partnerTwo: p2,
      coupleNames,
      honoreeRoleLabel: activeProfile.honoreeHeading,
      hashtag: computedHashtag,
      slug: slugValidation.normalizedSlug,
      weddingDate: draft.weddingDate,
      weddingDateIso: draft.weddingDateIso,
      city: draft.city,
      venue: draft.venue,
      heroImage: draft.heroImage || SHAGUNLY_IMAGES.heroWedding,
      coupleImage: draft.coupleImage || SHAGUNLY_IMAGES.demoCouple,
      storyExcerpt: draft.storyExcerpt,
      fullStory: draft.fullStory,
      welcomeNote: draft.welcomeNote,
      thankYouNote: draft.thankYouNote,
      themeId: activeThemeSpec.id,
      celebrationCategory: draft.celebrationCategory,
      recipientUpiId: '',
      recipientAccountHolder: '',
      publicationStatus: 'draft',
      onboardingCompleted: !shouldSaveDraftFirst,
      onboardingStep: 6,
      milestones: draft.milestones,
      gallery: draft.gallery,
      events: draft.events,
      wishlist: draft.wishlistGoals,
      themeConfig: {
        themeId: activeThemeSpec.id,
        designPresetId: draft.designPresetId,
        compositionType: draft.compositionType,
        websiteLayout: draft.websiteLayout,
        primaryColor: draft.primaryColor,
        accentColor: draft.accentColor,
        secondaryAccentColor: draft.secondaryAccentColor || activeThemeSpec.secondaryAccentColor,
        canvasBg: draft.canvasBg,
        textColor: activeThemeSpec.textColor,
        borderColor: activeThemeSpec.borderColor,
        fontPairing: draft.fontPairing,
        fontScale: draft.fontScale,
        coverLayout: draft.coverLayout,
        buttonStyle: draft.buttonStyle,
        cardStyle: draft.cardStyle,
        sectionSpacing: draft.sectionSpacing,
        navStyle: draft.navStyle,
        countdownStyle: draft.countdownStyle,
        footerVariant: draft.footerVariant,
        animationsEnabled: draft.animationsEnabled,
        animationId: draft.animationId,
        heroImageTransform: draft.heroImageTransform,
        coupleImageTransform: draft.coupleImageTransform,
        backgroundConfig: {
          styleType:
            draft.customBackgroundImageUrl && draft.backgroundStyleType === 'custom_image'
              ? 'custom_image'
              : draft.backgroundStyleType ||
                (draft.customBackgroundImageUrl ? 'custom_image' : 'pattern'),
          presetId: draft.backgroundPresetId,
          gradientCss: draft.backgroundGradientCss,
          patternScalePct: draft.backgroundPatternScalePct ?? 100,
          backgroundPosition: draft.backgroundPosition || 'center',
          opacityPct: draft.backgroundOpacityPct ?? 100,
          customImageUrl: draft.customBackgroundImageUrl || undefined,
          customImageBrightnessPct: 18,
        },
        musicConfig: {
          enabled: draft.musicEnabled,
          trackId: draft.musicTrackId,
          defaultPlaying: false,
          volumePct: 35,
        },
        sections: syncedSections,
        celebrationTitle: draft.celebrationTitle,
        celebrationTime: draft.celebrationTime,
        heroDesignId: draft.heroDesignId,
        heroDesignVersion: resolveHeroDesignSpec(
          draft.heroDesignId,
          draft.celebrationCategory
        ).version,
        heroPhotoFrameId: draft.heroPhotoFrameId,
        heroDividerId: draft.heroDividerId,
        heroTagline: draft.heroTagline,
        heroAnimatedDivider: draft.heroAnimatedDivider,
        heroPhotoPlacement: draft.heroPhotoPlacement,
        heroImageWidthMode: draft.heroImageWidthMode,
        heroDecorIntensity: draft.heroDecorIntensity,
        wishlistAppearance: draft.wishlistAppearance,
        venueDirectionsNote: draft.venueDirectionsNote,
        venueMapQuery: draft.venueMapQuery,
        hideShagunShriBranding: draft.hideShagunShriBranding,
        websiteIdentity: normalizeWebsiteIdentityConfig(draft.websiteIdentity),
        creativeStudio: normalizeCreativeStudioConfig(draft.creativeStudio),
        sectionVisibility: {
          story: syncedSections.find((s) => s.id === 'story')?.enabled ?? true,
          milestones: true,
          wishlist: isWishlistEnabledResolved,
          events: syncedSections.find((s) => s.id === 'schedule')?.enabled ?? true,
          gallery: syncedSections.find((s) => s.id === 'gallery')?.enabled ?? true,
          venue: syncedSections.find((s) => s.id === 'venue')?.enabled ?? true,
          rsvp: syncedSections.find((s) => s.id === 'rsvp')?.enabled ?? true,
          countdown: syncedSections.find((s) => s.id === 'countdown')?.enabled ?? true,
          guestbook:
            !draft.disableGuestbook &&
            (syncedSections.find((s) => s.id === 'guestbook')?.enabled ?? true),
          memories: syncedSections.find((s) => s.id === 'memories')?.enabled ?? true,
          thankYou: syncedSections.find((s) => s.id === 'thank_you')?.enabled ?? true,
          digital_invitation:
            syncedSections.find((s) => s.id === 'digital_invitation')?.enabled ?? true,
        },
      },
      privacy: {
        visibility: draft.visibility,
        hideVenue: draft.hideVenue,
        hideTargetAmounts: draft.hideTargetAmounts,
        hideContributionProgress: draft.hideContributionProgress,
        hideContributorNamesPublicly: draft.hideContributorNamesPublicly,
        disableGuestbook: draft.disableGuestbook,
        guestbookModerationEnabled: draft.guestbookModerationEnabled,
        deletionRequested: false,
      },
    });

    loginDemoCouple(
      created.ownerEmail,
      created.coupleNames,
      created.id,
      created.slug,
      created.weddingDate,
      created.city,
      created.themeId
    );

    if (wantsImmediatePublish) {
      const pubRes = created.id
        ? publishWeddingChanges(created.id)
        : { success: false, requiresUpgrade: true };
      if (!pubRes.success && pubRes.requiresUpgrade) {
        // Keep local draft safely preserved while user chooses plan in UpgradeToPublishModal
        persistLocalDraft(currentStep, draft);
        setUpgradeReason(pubRes.error);
        setUpgradePublishTarget(created);
        return;
      }
      localStorage.removeItem(WIZARD_DRAFT_STORAGE_KEY);
      setIsDirty(false);
      setPublishedTenant(pubRes.wedding || created);
      return;
    }

    localStorage.removeItem(WIZARD_DRAFT_STORAGE_KEY);
    setIsDirty(false);
    setPublishedTenant(created);
  };

  const handleOpenMobilePreview = () => {
    if (editorScrollRef.current) {
      savedEditorScrollTopRef.current = editorScrollRef.current.scrollTop;
    }
    setIsMobilePreviewOpen(true);
  };

  const handleCloseMobilePreview = () => {
    setIsMobilePreviewOpen(false);
    requestAnimationFrame(() => {
      if (editorScrollRef.current) {
        editorScrollRef.current.scrollTop = savedEditorScrollTopRef.current;
      }
    });
  };

  const handleOpenFullScreenPreview = () => {
    if (editorScrollRef.current) {
      savedEditorScrollTopRef.current = editorScrollRef.current.scrollTop;
    }
    setIsDesktopPreviewExpanded(true);
  };

  const handleCloseFullScreenPreview = () => {
    setIsDesktopPreviewExpanded(false);
    setIsMobilePreviewOpen(false);
    requestAnimationFrame(() => {
      if (editorScrollRef.current) {
        editorScrollRef.current.scrollTop = savedEditorScrollTopRef.current;
      }
    });
  };

  const focalPointObjectPosition =
    draft.heroImageTransform.focalPoint === 'top'
      ? 'center top'
      : draft.heroImageTransform.focalPoint === 'bottom'
      ? 'center bottom'
      : draft.heroImageTransform.focalPoint === 'left'
      ? 'left center'
      : draft.heroImageTransform.focalPoint === 'right'
      ? 'right center'
      : 'center center';

  // Post-Publish / Post-Save Completion Screen
  if (publishedTenant) {
    const pubProfile = getCelebrationProfile(publishedTenant.celebrationCategory);
    const pubPrefix = pubProfile.slug === 'wedding' ? 'w' : 'c';
    const fullUrl =
      pubPrefix === 'c'
        ? getDynamicCelebrationUrl(publishedTenant.slug, 'c')
        : getDynamicWeddingUrl(publishedTenant.slug);

    return (
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-white rounded-2xl border border-[#E4D5C3] p-8 sm:p-10 text-center space-y-6">
          <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <div className="text-xs font-semibold text-[#782F40] uppercase tracking-wider">
              {publishedTenant.publicationStatus === 'published'
                ? `${pubProfile.title} Website Published · Sandbox Mode`
                : 'Saved as Private Draft · Shubh Free Preview'}
            </div>
            <h1 className="font-serif-luxury text-4xl sm:text-5xl font-bold text-[#262626]">
              Congratulations, {publishedTenant.coupleNames}!
            </h1>
            <p className="text-sm text-[#262626]/75 max-w-xl mx-auto leading-relaxed">
              Your self-service ShagunShri {pubProfile.celebrationNoun} website and gift wishlist are ready. Configure your Direct UPI destination anytime inside <strong>Secure QR Lock</strong> in your Host Dashboard.
            </p>
          </div>

          <div className="p-5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] max-w-xl mx-auto space-y-2">
            <div className="text-xs font-semibold text-[#262626]/65">
              Your Personalised Celebration Website URL
            </div>
            <div className="font-mono text-sm sm:text-base font-bold text-[#782F40] break-all">
              {fullUrl}
            </div>
            <div className="text-[11px] text-[#262626]/60">
              Slug reserved in registry:{' '}
              <strong>
                /{pubPrefix}/{publishedTenant.slug}
              </strong>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <button
              type="button"
              onClick={() => onViewLiveDemo(publishedTenant.slug)}
              className="px-6 py-3.5 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer inline-flex items-center gap-2"
            >
              <span>
                Visit /{pubPrefix}/{publishedTenant.slug}
              </span>
              <ExternalLink className="w-4 h-4 text-[#E4D5C3]" />
            </button>

            {onOpenDashboard && (
              <button
                type="button"
                onClick={onOpenDashboard}
                className="px-6 py-3.5 rounded-lg bg-[#262626] hover:bg-black text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer inline-flex items-center gap-2"
              >
                <LayoutDashboard className="w-4 h-4 text-[#B89A5E]" />
                <span>Open Host Dashboard</span>
              </button>
            )}
          </div>
        </div>
      </section>
    );
  }

  const handleSwitchToCreativeStudio = () => {
    savePreferredStudioMode('manual');
    updateDraft((prev) => ({
      ...prev,
      creativeStudio: {
        ...normalizeCreativeStudioConfig(prev.creativeStudio),
        lastEditedMode: 'creative_studio',
      },
    }));
    setEditorMode('creative_studio');
  };

  const handleSwitchToQuickBuilder = () => {
    savePreferredStudioMode('template');
    updateDraft((prev) => ({
      ...prev,
      creativeStudio: {
        ...normalizeCreativeStudioConfig(prev.creativeStudio),
        lastEditedMode: 'quick_builder',
      },
    }));
    setEditorMode('quick_builder');
  };

  const renderTemplateSwitchModal = () => (
    <>
      {pendingTemplateSwitch && (
        <div
          role="dialog"
          aria-modal="true"
          data-testid="template-switch-confirmation-modal"
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white border border-[#E4D5C3] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="font-serif-luxury text-2xl font-bold text-[#262626]">
              Switch to &ldquo;{pendingTemplateSwitch.name}&rdquo; Theme?
            </h3>
            <p className="text-xs text-[#262626]/75 leading-relaxed">
              You have manual visual customisations in this design. Choose whether to apply the new colour theme while keeping your custom edits, or reset cleanly to the theme defaults.
            </p>
            <div className="space-y-2 pt-1">
              <button
                type="button"
                data-testid="template-keep-customisations-btn"
                onClick={() => {
                  const chosen = pendingTemplateSwitch;
                  setPendingTemplateSwitch(null);
                  applyThemeSpecWithPolicy(chosen, true);
                }}
                className="w-full px-4 py-2.5 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold cursor-pointer text-center"
              >
                Keep Customisations
              </button>
              <button
                type="button"
                data-testid="template-reset-defaults-btn"
                onClick={() => {
                  const chosen = pendingTemplateSwitch;
                  setPendingTemplateSwitch(null);
                  applyThemeSpecWithPolicy(chosen, false);
                }}
                className="w-full px-4 py-2.5 rounded-lg bg-[#FAF7F2] hover:bg-[#E4D5C3]/40 border border-[#E4D5C3] text-xs font-semibold text-[#262626] cursor-pointer text-center"
              >
                Reset to Auto Design Defaults
              </button>
              <button
                type="button"
                onClick={() => setPendingTemplateSwitch(null)}
                className="w-full px-4 py-2 rounded-lg text-xs font-medium text-[#262626]/70 hover:text-[#262626] cursor-pointer text-center"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {pendingDesignPreset && (
        <div
          role="dialog"
          aria-modal="true"
          data-testid="design-preset-switch-confirmation-modal"
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white border border-[#E4D5C3] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="font-serif-luxury text-2xl font-bold text-[#262626]">
              Apply &ldquo;{pendingDesignPreset.name}&rdquo; Auto Design?
            </h3>
            <p className="text-xs text-[#262626]/75 leading-relaxed">
              This complete design updates composition ({pendingDesignPreset.compositionLabel}), typography, frames, backdrop, navigation, and spacing. Choose whether to keep your manual layout overrides or start fresh with this design&rsquo;s defaults.
            </p>
            <div className="space-y-2 pt-1">
              <button
                type="button"
                data-testid="design-preset-keep-customisations-btn"
                onClick={() => {
                  const chosen = pendingDesignPreset;
                  setPendingDesignPreset(null);
                  applyDesignPresetWithPolicy(chosen, true);
                }}
                className="w-full px-4 py-2.5 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold cursor-pointer text-center"
              >
                Keep Customisations
              </button>
              <button
                type="button"
                data-testid="design-preset-reset-defaults-btn"
                onClick={() => {
                  const chosen = pendingDesignPreset;
                  setPendingDesignPreset(null);
                  applyDesignPresetWithPolicy(chosen, false);
                }}
                className="w-full px-4 py-2.5 rounded-lg bg-[#FAF7F2] hover:bg-[#E4D5C3]/40 border border-[#E4D5C3] text-xs font-semibold text-[#262626] cursor-pointer text-center"
              >
                Reset to Auto Design Defaults
              </button>
              <button
                type="button"
                onClick={() => setPendingDesignPreset(null)}
                className="w-full px-4 py-2 rounded-lg text-xs font-medium text-[#262626]/70 hover:text-[#262626] cursor-pointer text-center"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {blankCanvasConfirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          data-testid="wizard-blank-canvas-confirm-modal"
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white border border-[#E4D5C3] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="font-serif-luxury text-2xl font-bold text-[#262626]">
              Start from a Genuine Blank Canvas?
            </h3>
            <p className="text-xs text-[#262626]/75 leading-relaxed">
              This clears predefined hero templates, countdown strips, banners, and navigation so you can compose freely. Your celebration details, itinerary, guest list, digital invitation, and gift wishlist items stay preserved. Undo anytime.
            </p>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setBlankCanvasConfirmOpen(false)}
                className="px-4 py-2 rounded-lg border border-[#E4D5C3] text-xs font-semibold text-[#262626] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                data-testid="wizard-confirm-blank-canvas-btn"
                onClick={handleConfirmBlankCanvasStart}
                className="px-4 py-2 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold cursor-pointer"
              >
                Open Blank Canvas
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );

  if (editorMode === 'creative_studio' || editorMode === 'manual') {
    return (
      <div className="flex flex-col flex-1 min-h-0 overflow-hidden bg-[#FAF7F2]">
        {/* Persistent Top Mode Switch above Manual Mode Controls */}
        <div className="px-3 sm:px-5 py-1.5 bg-white border-b border-[#E4D5C3] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div
            role="tablist"
            aria-label="Website Studio Editing Mode"
            data-testid="studio-mode-switch"
            className="inline-flex items-center p-0.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={false}
              data-testid="studio-mode-template-btn"
              onClick={handleSwitchToQuickBuilder}
              className="px-3 py-1 rounded-md text-xs font-semibold text-[#262626]/75 hover:text-[#782F40] cursor-pointer inline-flex items-center gap-1.5"
            >
              <Palette className="w-3.5 h-3.5" />
              <span>Auto Mode</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={true}
              data-testid="studio-mode-manual-btn"
              onClick={handleSwitchToCreativeStudio}
              className="px-3 py-1 rounded-md text-xs font-semibold bg-[#782F40] text-white cursor-pointer inline-flex items-center gap-1.5"
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>Manual Mode</span>
            </button>
          </div>
          <span className="text-[11px] text-[#262626]/70">
            Manual Mode active · Free move, resize, typography &amp; Blank Canvas · Switch back to Auto Mode anytime without losing edits
          </span>
        </div>

        <CreativeStudioWorkspace
          draft={draft}
          previewWeddingData={previewWeddingData}
          activePlanId={activeHostMembership.planId}
          displayHonorees={displayHonorees}
          urlPrefix={urlPrefix}
          normalizedSlug={slugValidation.normalizedSlug}
          draftSaveStatus={draftSaveStatus}
          isDirty={isDirty}
          lastSavedTimeLabel={lastSavedTimeLabel}
          canUndo={historyPast.length > 0}
          canRedo={historyFuture.length > 0}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onUpdateDraft={updateDraft}
          onApplyThemePreset={(themeId) => {
            const spec = ALL_WEBSITE_THEMES.find((t) => t.id === themeId);
            if (spec) handleSelectThemeSpec(spec);
          }}
          onSaveDraft={handleSaveDraftClick}
          onSwitchToQuickBuilder={handleSwitchToQuickBuilder}
          onOpenFullScreenPreview={handleOpenFullScreenPreview}
          onPublishWebsite={() => {
            goToStep(6);
            handlePublishNewWedding();
          }}
          onBackToDashboard={() =>
            handleRequestNavigation(onOpenDashboard ? 'dashboard' : 'home')
          }
          onBackHome={() => handleRequestNavigation('home')}
        />
        {renderTemplateSwitchModal()}

        <FullScreenWebsitePreviewModal
          isOpen={isDesktopPreviewExpanded || isMobilePreviewOpen}
          onClose={handleCloseFullScreenPreview}
          previewData={previewWeddingData}
          device={previewDevice}
          onChangeDevice={setPreviewDevice}
          studioCommand={studioCommand}
          previewModeLabel="Private Draft Preview"
        />

        {leaveConfirmTarget && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Save draft before leaving"
            className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
          >
            <div className="bg-white border border-[#E4D5C3] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
              <h3 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                Save Your Website Draft Before Leaving?
              </h3>
              <p className="text-xs text-[#262626]/75 leading-relaxed">
                You have unsaved edits in your website studio. Save your progress locally to resume seamlessly anytime, or discard unsaved changes.
              </p>
              <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setLeaveConfirmTarget(null)}
                  className="px-3.5 py-2 rounded-lg border border-[#E4D5C3] text-xs font-semibold text-[#262626] cursor-pointer"
                >
                  Keep Editing
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const dest = leaveConfirmTarget;
                    setLeaveConfirmTarget(null);
                    setIsDirty(false);
                    if (dest === 'dashboard' && onOpenDashboard) onOpenDashboard();
                    else if (dest === 'home' && onBackHome) onBackHome();
                  }}
                  className="px-3.5 py-2 rounded-lg border border-red-200 bg-red-50 text-xs font-semibold text-red-800 cursor-pointer"
                >
                  Discard &amp; Leave
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const dest = leaveConfirmTarget;
                    persistLocalDraft(currentStep, draft);
                    setIsDirty(false);
                    setLeaveConfirmTarget(null);
                    if (dest === 'dashboard' && onOpenDashboard) onOpenDashboard();
                    else if (dest === 'home' && onBackHome) onBackHome();
                  }}
                  className="px-4 py-2 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold cursor-pointer"
                >
                  Save Draft &amp; Continue
                </button>
              </div>
            </div>
          </div>
        )}

        {upgradePublishTarget && (
          <UpgradeToPublishModal
            isOpen={true}
            wedding={upgradePublishTarget}
            reasonMessage={upgradeReason}
            onClose={() => {
              setUpgradePublishTarget(null);
              setStatusFeedback(
                'Your design draft has been preserved cleanly. Publish anytime once you activate a plan.'
              );
            }}
            onPublished={(published) => {
              const target = published || upgradePublishTarget;
              localStorage.removeItem(WIZARD_DRAFT_STORAGE_KEY);
              setIsDirty(false);
              setUpgradePublishTarget(null);
              setPublishedTenant(target);
            }}
          />
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col flex-1 min-h-0 lg:overflow-hidden bg-[#FAF7F2]">
      {/* ================================================================= */}
      {/* COMPACT TOP STUDIO TOOLBAR                                        */}
      {/* ================================================================= */}
      <header className="px-3 sm:px-5 py-2 bg-white border-b border-[#E4D5C3] flex items-center justify-between gap-3 shrink-0 z-20">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => handleRequestNavigation('home')}
            className="inline-flex items-center gap-2 text-left cursor-pointer group shrink-0"
            title="Return to ShagunShri Home"
          >
            <ShagunShriSimplifiedIcon variant="light" className="w-8 h-8" />
            <span className="font-serif-luxury text-lg font-bold text-[#782F40] group-hover:opacity-80 hidden sm:inline">
              ShagunShri
            </span>
          </button>

          <span className="text-[#E4D5C3] hidden sm:inline">|</span>

          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-bold text-[#262626] truncate max-w-[180px] sm:max-w-[260px]">
              {displayHonorees}
            </div>
            <div className="text-[11px] flex items-center gap-1.5 text-[#262626]/65 whitespace-nowrap">
              {draftSaveStatus === 'saving' ? (
                <span className="text-[#9C6A2C] font-semibold">Saving…</span>
              ) : draftSaveStatus === 'error' ? (
                <span className="text-red-700 font-semibold">Save failed</span>
              ) : isDirty && draftSaveStatus === 'unsaved' ? (
                <span className="text-amber-800 font-semibold">Unsaved changes</span>
              ) : (
                <span className="text-emerald-800 font-semibold">
                  Draft saved{lastSavedTimeLabel ? ` · ${lastSavedTimeLabel}` : ''}
                </span>
              )}
              <span className="hidden md:inline text-[#262626]/45">·</span>
              <span className="hidden md:inline font-mono text-[#782F40]">
                /{urlPrefix}/{slugValidation.normalizedSlug}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Undo / Redo */}
          <div className="hidden sm:inline-flex items-center border border-[#E4D5C3] rounded-lg bg-[#FAF7F2] p-0.5">
            <button
              type="button"
              onClick={handleUndo}
              disabled={historyPast.length === 0}
              title="Undo"
              aria-label="Undo"
              className="p-1.5 rounded text-[#262626] hover:bg-white disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={historyFuture.length === 0}
              title="Redo"
              aria-label="Redo"
              className="p-1.5 rounded text-[#262626] hover:bg-white disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <div
            role="tablist"
            aria-label="Website Studio Editing Mode"
            data-testid="studio-mode-switch"
            className="inline-flex items-center p-0.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={true}
              data-testid="studio-mode-template-btn"
              onClick={handleSwitchToQuickBuilder}
              className="px-2.5 sm:px-3 py-1 rounded-md bg-[#782F40] text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Palette className="w-3.5 h-3.5" />
              <span>Auto Mode</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={false}
              data-testid="studio-mode-manual-btn"
              onClick={handleSwitchToCreativeStudio}
              className="px-2.5 sm:px-3 py-1 rounded-md text-[#262626]/75 hover:text-[#782F40] text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
              title="Switch to Manual Mode visual editor without losing any edits"
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>Manual Mode</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleOpenFullScreenPreview}
            data-testid="wizard-top-preview-website-btn"
            className="px-2.5 sm:px-3 py-1.5 rounded-lg bg-[#FAF7F2] hover:bg-[#782F40] hover:text-white text-[#782F40] border border-[#782F40]/35 text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Preview Website</span>
          </button>

          <button
            type="button"
            onClick={handleSaveDraftClick}
            className="px-2.5 sm:px-3 py-1.5 rounded-lg bg-white hover:bg-[#FAF7F2] text-[#262626] border border-[#E4D5C3] text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5 text-[#782F40]" />
            <span className="hidden sm:inline">Save Draft</span>
          </button>

          <button
            type="button"
            onClick={handleContinueLaterClick}
            className="px-2.5 sm:px-3 py-1.5 rounded-lg bg-white hover:bg-[#FAF7F2] text-[#262626] border border-[#E4D5C3] text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Clock className="w-3.5 h-3.5 text-[#B89A5E]" />
            <span className="hidden md:inline">Continue Later</span>
          </button>

          {onOpenDashboard && (
            <button
              type="button"
              onClick={() => handleRequestNavigation('dashboard')}
              className="px-2.5 sm:px-3 py-1.5 rounded-lg bg-[#262626] hover:bg-black text-white text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <LayoutDashboard className="w-3.5 h-3.5 text-[#B89A5E]" />
              <span className="hidden sm:inline">Host Dashboard</span>
            </button>
          )}
        </div>
      </header>

      {/* ================================================================= */}
      {/* ULTRA-COMPACT 6-STEP NAVIGATION BAR                               */}
      {/* ================================================================= */}
      <nav
        aria-label="Website Builder Steps"
        className="px-3 sm:px-5 py-1.5 bg-[#FAF7F2] border-b border-[#E4D5C3] flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0"
      >
        {WIZARD_STEPS.map((s) => {
          const active = s.step === currentStep;
          const completed = s.step < currentStep;
          return (
            <button
              key={s.step}
              type="button"
              onClick={() => goToStep(s.step)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer border ${
                active
                  ? 'bg-[#782F40] text-white border-[#782F40]'
                  : completed
                  ? 'bg-white text-emerald-900 border-emerald-200 hover:border-emerald-400'
                  : 'bg-white text-[#262626]/75 border-[#E4D5C3] hover:border-[#B89A5E]'
              }`}
            >
              <span
                className={`w-4 h-4 rounded-full text-[10px] font-bold inline-flex items-center justify-center ${
                  active
                    ? 'bg-white/20 text-white'
                    : completed
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-[#FAF7F2] text-[#262626]/70'
                }`}
              >
                {completed ? <Check className="w-2.5 h-2.5" /> : s.step}
              </span>
              <span className="hidden sm:inline">{s.title}</span>
              <span className="sm:hidden">{s.short}</span>
            </button>
          );
        })}
      </nav>

      {/* ================================================================= */}
      {/* MANDATORY SPLIT-SCREEN WORKSPACE: LEFT 55% EDITOR / RIGHT 45% LIVE */}
      {/* ================================================================= */}
      <div className="flex-1 flex flex-col lg:flex-row lg:overflow-hidden min-h-0">
        {/* LEFT PANEL: 55% EDITING CONTROLS (Full width on mobile/tablet) */}
        <div
          data-studio-panel="editor"
          className="w-full lg:w-[55%] flex flex-col bg-white lg:border-r border-[#E4D5C3] lg:h-full min-h-0"
        >
          {/* Independently Scrollable Controls Body */}
          <div
            ref={editorScrollRef}
            className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5"
          >
            {statusFeedback && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-center gap-2 text-xs font-semibold">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>{statusFeedback}</span>
              </div>
            )}

            {validationError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-900 flex items-center gap-2 text-xs font-semibold">
                <AlertCircle className="w-4 h-4 text-red-700 shrink-0" />
                <span>{validationError}</span>
              </div>
            )}

            {mediaNotice && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center justify-between gap-2">
                <span>{mediaNotice}</span>
                <button
                  type="button"
                  onClick={() => setMediaNotice(null)}
                  className="text-emerald-700 hover:opacity-75 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* ============================================================ */}
            {/* STEP 1: CELEBRATION DETAILS                                  */}
            {/* ============================================================ */}
            {currentStep === 1 && (
              <div className="space-y-5">
                {/* THREE STARTING CHOICES: AUTO DESIGN, MANUAL DESIGN, BLANK CANVAS */}
                <div
                  data-testid="website-creation-mode-chooser"
                  className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#782F40]">
                      Choose Your Starting Point · Switch Modes Anytime Without Losing Data
                    </span>
                    <span className="text-[10px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                      Free to Design · Pay to Publish
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div
                      data-testid="mode-card-quick-builder"
                      className="p-3 rounded-xl bg-white border-2 border-[#782F40] flex flex-col justify-between gap-2"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-xs font-bold text-[#782F40] inline-flex items-center gap-1">
                            <LayoutTemplate className="w-3.5 h-3.5" />
                            <span>Auto Design (30 Complete Websites)</span>
                          </span>
                        </div>
                        <p className="text-[11px] text-[#262626]/70 mt-1">
                          Guided 6-step builder applying complete multi-section compositions, typography &amp; motifs instantly.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => goToStep(2)}
                        data-testid="wizard-start-auto-design-btn"
                        className="w-full py-1.5 px-2.5 rounded-lg bg-[#FAF7F2] hover:bg-[#E4D5C3]/40 text-[#782F40] border border-[#782F40]/30 text-[11px] font-semibold cursor-pointer"
                      >
                        Browse 30 Complete Designs →
                      </button>
                    </div>

                    <div
                      data-testid="mode-card-creative-studio"
                      className="p-3 rounded-xl bg-white border border-[#E4D5C3] hover:border-[#782F40] transition-colors flex flex-col justify-between gap-2"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-xs font-bold text-[#262626] inline-flex items-center gap-1">
                            <Wand2 className="w-3.5 h-3.5 text-[#782F40]" />
                            <span>Manual Design (Visual Editor)</span>
                          </span>
                        </div>
                        <p className="text-[11px] text-[#262626]/70 mt-1">
                          Customise your active website freely: move, resize, restyle typography, reorder layers &amp; edit inline.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleSwitchToCreativeStudio}
                        data-testid="launch-creative-studio-card-btn"
                        className="w-full py-1.5 px-2.5 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-[11px] font-semibold cursor-pointer inline-flex items-center justify-center gap-1.5"
                      >
                        <Wand2 className="w-3 h-3 text-[#F3E5AB]" />
                        <span>Launch Manual Mode</span>
                      </button>
                    </div>

                    <div
                      data-testid="mode-card-blank-canvas"
                      className="p-3 rounded-xl bg-white border border-[#E4D5C3] hover:border-[#782F40] transition-colors flex flex-col justify-between gap-2"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-xs font-bold text-[#262626] inline-flex items-center gap-1">
                            <FilePlus2 className="w-3.5 h-3.5 text-[#782F40]" />
                            <span>Blank Canvas (Empty Format)</span>
                          </span>
                        </div>
                        <p className="text-[11px] text-[#262626]/70 mt-1">
                          Start from an authentic empty neutral canvas and add only the elements &amp; modules you choose.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setBlankCanvasConfirmOpen(true)}
                        data-testid="wizard-start-blank-canvas-btn"
                        className="w-full py-1.5 px-2.5 rounded-lg bg-[#FAF7F2] hover:bg-[#782F40] hover:text-white text-[#262626] border border-[#E4D5C3] text-[11px] font-semibold cursor-pointer transition-colors"
                      >
                        Start Blank Canvas
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4D5C3] pb-3">
                  <div>
                    <h1 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                      1. Celebration Details
                    </h1>
                    <p className="text-xs text-[#262626]/70">
                      Every detail updates your live celebration preview instantaneously.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowWorkspaceSwitcher((prev) => !prev)}
                    className="px-3 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs font-semibold text-[#262626] hover:border-[#782F40] cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <Users className="w-3.5 h-3.5 text-[#782F40]" />
                    <span>{showWorkspaceSwitcher ? 'Hide Tenants' : `Demo Tenants (${weddings.length})`}</span>
                  </button>
                </div>

                {showWorkspaceSwitcher && (
                  <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-2.5">
                    <div className="text-xs font-semibold text-[#782F40]">
                      Open Existing Demo Celebration Workspace:
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {weddings.map((w) => {
                        const p = getCelebrationProfile(w.celebrationCategory);
                        const pref = p.slug === 'wedding' ? 'w' : 'c';
                        return (
                          <div
                            key={w.id}
                            className="p-2.5 rounded-lg bg-white border border-[#E4D5C3] flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-[#262626] truncate">
                                {w.coupleNames}
                              </div>
                              <div className="text-[10px] text-[#262626]/65 truncate">
                                /{pref}/{w.slug}
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  if (w.id) setActiveWeddingById(w.id);
                                  loginDemoCouple(
                                    w.ownerEmail,
                                    w.coupleNames,
                                    w.id,
                                    w.slug,
                                    w.weddingDate,
                                    w.city,
                                    w.themeId
                                  );
                                  if (onOpenDashboard) onOpenDashboard();
                                }}
                                className="px-2 py-1 rounded bg-[#782F40] text-white text-[10px] font-semibold cursor-pointer"
                              >
                                Dashboard
                              </button>
                              <button
                                type="button"
                                onClick={() => onViewLiveDemo(w.slug)}
                                className="px-2 py-1 rounded bg-[#FAF7F2] border border-[#E4D5C3] text-[10px] font-semibold cursor-pointer"
                              >
                                Visit
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 13 Celebration Categories */}
                <div>
                  <label className="block text-xs font-semibold text-[#262626] mb-1.5">
                    Celebration Category (13 Indian Occasions) *
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2">
                    {CELEBRATION_CATEGORIES.map((cat) => {
                      const selected = draft.celebrationCategory === cat.slug;
                      return (
                        <button
                          key={cat.slug}
                          type="button"
                          onClick={() => handleApplyCategoryDefaults(cat.slug)}
                          className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                            selected
                              ? 'bg-[#782F40] text-white border-[#782F40]'
                              : 'bg-[#FAF7F2] text-[#262626] border-[#E4D5C3] hover:border-[#B89A5E]'
                          }`}
                        >
                          <div className="text-xs font-bold leading-snug truncate">{cat.title}</div>
                          <div
                            className={`text-[10px] truncate ${
                              selected ? 'text-white/80' : 'text-[#262626]/65'
                            }`}
                          >
                            {cat.hindiSubtitle}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Celebration Name & Honorees */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#262626] mb-1">
                      Celebration Name / Heading Tag
                    </label>
                    <input
                      type="text"
                      value={draft.celebrationTitle}
                      onChange={(e) => updateDraft({ celebrationTitle: e.target.value })}
                      placeholder={activeProfile.shortTag}
                      className="w-full px-3.5 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-sm text-[#262626]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#262626] mb-1">
                      {activeProfile.honoreeOneLabel} *
                    </label>
                    <input
                      type="text"
                      value={draft.partnerOne}
                      onChange={(e) => {
                        const val = e.target.value;
                        updateDraft((prev) => ({
                          ...prev,
                          partnerOne: val,
                          customSlug: prev.slugTouchedManually
                            ? prev.customSlug
                            : generateSlugFromPartnerNames(val, prev.partnerTwo),
                        }));
                      }}
                      placeholder={activeProfile.honoreeOnePlaceholder}
                      className="w-full px-3.5 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-sm text-[#262626]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#262626] mb-1">
                      {activeProfile.honoreeTwoLabel}{' '}
                      {activeProfile.requireSecondHonoree ? '*' : '(Optional)'}
                    </label>
                    <input
                      type="text"
                      value={draft.partnerTwo}
                      onChange={(e) => {
                        const val = e.target.value;
                        updateDraft((prev) => ({
                          ...prev,
                          partnerTwo: val,
                          customSlug: prev.slugTouchedManually
                            ? prev.customSlug
                            : generateSlugFromPartnerNames(prev.partnerOne, val),
                        }));
                      }}
                      placeholder={activeProfile.honoreeTwoPlaceholder}
                      className="w-full px-3.5 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-sm text-[#262626]"
                    />
                  </div>
                </div>

                {/* Date, Time & City */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#262626] mb-1">
                      Calendar Date
                    </label>
                    <input
                      type="date"
                      value={draft.weddingDateIso}
                      onChange={(e) => {
                        const val = e.target.value;
                        let formatted = draft.weddingDate;
                        if (val) {
                          const d = new Date(val + 'T00:00:00');
                          if (!isNaN(d.getTime())) {
                            formatted = d.toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'long',
                              year: 'numeric',
                            });
                            setNewEvtDate(formatted);
                          }
                        }
                        updateDraft({ weddingDateIso: val, weddingDate: formatted });
                      }}
                      className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs text-[#262626]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#262626] mb-1">
                      Display Date *
                    </label>
                    <input
                      type="text"
                      value={draft.weddingDate}
                      onChange={(e) => updateDraft({ weddingDate: e.target.value })}
                      placeholder="18 December 2027"
                      className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs text-[#262626]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#262626] mb-1">
                      Celebration Time
                    </label>
                    <input
                      type="text"
                      value={draft.celebrationTime}
                      onChange={(e) => updateDraft({ celebrationTime: e.target.value })}
                      placeholder="7:00 PM Onwards"
                      className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs text-[#262626]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#262626] mb-1">
                      City / Location
                    </label>
                    <input
                      type="text"
                      value={draft.city}
                      onChange={(e) => updateDraft({ city: e.target.value })}
                      placeholder="Jodhpur, Rajasthan"
                      className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs text-[#262626]"
                    />
                  </div>
                </div>

                {/* Cover Photo Upload & Curated Strip */}
                <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#262626]">
                      Cover Photograph
                    </span>
                    <div className="flex items-center gap-2">
                      <label className="px-3 py-1.5 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5">
                        <Upload className="w-3.5 h-3.5 text-[#E4D5C3]" />
                        <span>{uploadingImage ? 'Uploading…' : 'Upload Cover Photo'}</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="hidden"
                          disabled={uploadingImage}
                          onChange={(e) => handleImageFileUpload(e, 'hero')}
                        />
                      </label>
                      {draft.heroImage && (
                        <button
                          type="button"
                          onClick={() => updateDraft({ heroImage: '' })}
                          className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-[11px] font-semibold text-[#262626]/80 hover:text-red-700 cursor-pointer"
                        >
                          Clear Photo
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {CURATED_STUDIO_GALLERY_ASSETS.slice(0, 6).map((asset) => {
                      const active = draft.heroImage === asset.url;
                      return (
                        <button
                          key={asset.id}
                          type="button"
                          onClick={() => updateDraft({ heroImage: asset.url })}
                          className={`rounded-lg overflow-hidden border aspect-4/3 cursor-pointer ${
                            active
                              ? 'border-[#782F40] ring-2 ring-[#782F40]/30'
                              : 'border-[#E4D5C3]'
                          }`}
                          title={asset.label}
                        >
                          <OptimizedPicture
                            src={asset.url}
                            alt={asset.label}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Welcome Message */}
                <div>
                  <label className="block text-xs font-semibold text-[#262626] mb-1">
                    Welcome Message for Guests
                  </label>
                  <textarea
                    rows={2}
                    value={draft.welcomeNote}
                    onChange={(e) => updateDraft({ welcomeNote: e.target.value })}
                    placeholder="Share a warm welcome note with your family & loved ones..."
                    className="w-full px-3.5 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs text-[#262626]"
                  />
                </div>

                {/* Host Email & Website URL Slug */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-[#262626] mb-1">
                      Host Account Email *
                    </label>
                    <input
                      type="email"
                      value={draft.email}
                      onChange={(e) => updateDraft({ email: e.target.value })}
                      placeholder="host@example.com"
                      className="w-full px-3.5 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs text-[#262626]"
                    />
                    {user && (
                      <p className="text-[10px] text-[#262626]/65 mt-1">
                        Signed in as <strong>{user.coupleNames}</strong>.
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#262626] mb-1">
                      Website URL Slug *
                    </label>
                    <div className="flex items-center rounded-lg border border-[#E4D5C3] bg-[#FAF7F2] overflow-hidden">
                      <span className="px-2.5 py-2 bg-[#E4D5C3]/40 text-xs font-mono text-[#262626]/75 border-r border-[#E4D5C3]">
                        /{urlPrefix}/
                      </span>
                      <input
                        type="text"
                        value={draft.customSlug}
                        onChange={(e) =>
                          updateDraft({
                            slugTouchedManually: true,
                            customSlug: normalizeCoupleSlug(e.target.value),
                          })
                        }
                        placeholder="your-celebration"
                        className="flex-1 px-2.5 py-2 bg-transparent text-xs font-mono font-semibold text-[#782F40] focus:outline-none"
                      />
                    </div>
                    <div
                      className={`mt-1.5 text-[11px] font-semibold ${
                        slugValidation.isAvailable ? 'text-emerald-800' : 'text-amber-800'
                      }`}
                    >
                      {slugValidation.statusMessage}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ============================================================ */}
            {/* STEP 2: AUTO DESIGNS (30) & COLOUR THEMES (23)               */}
            {/* ============================================================ */}
            {currentStep === 2 && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4D5C3] pb-3">
                  <div>
                    <h1 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                      2. Choose Complete Website Design ({ALL_WEBSITE_DESIGN_PRESETS.length} Auto Designs)
                    </h1>
                    <p className="text-xs text-[#262626]/70">
                      Each Auto Design configures a distinct structural layout, hero composition, typography scale, photo frames, backdrop, navigation, and section flow.
                    </p>
                  </div>
                  <div className="inline-flex items-center p-0.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3]">
                    <button
                      type="button"
                      onClick={() => setStep2DesignTab('presets')}
                      data-testid="wizard-step2-tab-presets"
                      className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                        step2DesignTab === 'presets'
                          ? 'bg-[#782F40] text-white'
                          : 'text-[#262626]/75 hover:text-[#782F40]'
                      }`}
                    >
                      Auto Designs ({ALL_WEBSITE_DESIGN_PRESETS.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setStep2DesignTab('themes')}
                      data-testid="wizard-step2-tab-themes"
                      className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                        step2DesignTab === 'themes'
                          ? 'bg-[#782F40] text-white'
                          : 'text-[#262626]/75 hover:text-[#782F40]'
                      }`}
                    >
                      Colour Themes ({ALL_WEBSITE_THEMES.length})
                    </button>
                  </div>
                </div>

                {step2DesignTab === 'presets' ? (
                  <>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          { id: 'all', label: `All (${ALL_WEBSITE_DESIGN_PRESETS.length})` },
                          { id: 'shubh', label: 'Shubh (3)' },
                          { id: 'samriddhi', label: 'Samriddhi (6)' },
                          { id: 'saubhagya', label: 'Saubhagya (12)' },
                          { id: 'utsav', label: 'Utsav (18)' },
                          { id: 'maharaja', label: 'Maharaja (24)' },
                          { id: 'rajsi', label: 'Rajsi (27)' },
                          { id: 'shahi', label: 'Shahi (30)' },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setDesignPresetFilter(tab.id)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                            designPresetFilter === tab.id
                              ? 'bg-[#782F40] text-white border-[#782F40]'
                              : 'bg-[#FAF7F2] text-[#262626]/80 border-[#E4D5C3] hover:border-[#782F40]'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      {filteredDesignPresets.map((preset) => {
                        const isSelected =
                          (draft.designPresetId || draft.creativeStudio?.designPresetId) ===
                          preset.id;
                        const requiresHigherPlan =
                          preset.minTierOrder > hostEntitlements.tierOrder;
                        const compDesc = COMPOSITION_DESCRIPTIONS[preset.compositionType];

                        return (
                          <button
                            key={preset.id}
                            type="button"
                            data-testid={`wizard-design-preset-card-${preset.id}`}
                            onClick={() => handleSelectDesignPreset(preset)}
                            className={`rounded-2xl border-2 overflow-hidden flex flex-col justify-between text-left transition-all cursor-pointer bg-white ${
                              isSelected
                                ? 'border-[#782F40] ring-2 ring-[#782F40]/30 shadow-md'
                                : 'border-[#E4D5C3] hover:border-[#782F40]/60'
                            }`}
                          >
                            <div className="p-2.5 pb-0">
                              <WebsiteDesignThumbnail preset={preset} selected={isSelected} />
                            </div>
                            <div className="p-3 space-y-1.5">
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <div className="text-sm font-bold text-[#262626] leading-snug">
                                    {preset.orderIndex}. {preset.name}
                                  </div>
                                  <div className="text-[10px] font-semibold text-[#782F40]">
                                    {compDesc?.label || preset.compositionLabel}
                                  </div>
                                </div>
                                <span className="px-2 py-0.5 rounded bg-[#FAF7F2] border border-[#E4D5C3] text-[10px] font-semibold text-[#782F40] shrink-0">
                                  {preset.tierLabel}
                                </span>
                              </div>
                              <p className="text-[11px] text-[#262626]/70 line-clamp-2">
                                {preset.description}
                              </p>
                              <div className="pt-1 flex items-center justify-between text-[10px] font-semibold">
                                <span className="text-[#262626]/60">
                                  {preset.navStyle.replace('-', ' ')} · {preset.fontScale}
                                </span>
                                <span className="text-[#782F40]">
                                  {isSelected
                                    ? 'Active ✓'
                                    : requiresHigherPlan
                                    ? `Free Draft Preview · Tier ${preset.minTierOrder}+`
                                    : 'Included'}
                                </span>
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {[
                        { id: 'all' as const, label: `All (${ALL_WEBSITE_THEMES.length})` },
                        { id: 'standard' as const, label: 'Standard' },
                        { id: 'premium' as const, label: 'Premium' },
                        { id: 'exclusive' as const, label: 'Shahi Exclusive' },
                      ].map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setThemeFilter(tab.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                            themeFilter === tab.id
                              ? 'bg-[#782F40] text-white border-[#782F40]'
                              : 'bg-[#FAF7F2] text-[#262626]/80 border-[#E4D5C3] hover:border-[#782F40]'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      {filteredThemes.map((theme) => {
                        const isSelected = draft.selectedThemeId === theme.id;
                        const requiresHigherPlan =
                          theme.minTierOrder > hostEntitlements.tierOrder;

                        return (
                          <button
                            key={theme.id}
                            type="button"
                            onClick={() => handleSelectThemeSpec(theme)}
                            className={`rounded-2xl border-2 overflow-hidden flex flex-col justify-between text-left transition-all cursor-pointer ${
                              isSelected
                                ? 'ring-2 ring-[#782F40]/40 shadow-md'
                                : 'hover:shadow-sm'
                            }`}
                            style={{
                              backgroundColor: theme.canvasBg,
                              borderColor: isSelected ? theme.primaryColor : theme.borderColor,
                              color: theme.textColor,
                            }}
                          >
                            <div>
                              <div className="relative h-24 overflow-hidden">
                                <OptimizedPicture
                                  src={theme.previewImage}
                                  alt={theme.name}
                                  className="w-full h-full object-cover"
                                />
                                <div
                                  className="absolute inset-0"
                                  style={{
                                    background: `linear-gradient(to top, ${theme.canvasBg} 5%, transparent 65%)`,
                                  }}
                                />
                                <span
                                  className="absolute top-2 right-2 px-2 py-0.5 rounded text-[10px] font-bold"
                                  style={{
                                    backgroundColor: theme.badgeBg,
                                    color: theme.primaryColor,
                                  }}
                                >
                                  {theme.tierCategory === 'exclusive'
                                    ? 'Shahi Exclusive'
                                    : theme.tierCategory === 'premium'
                                    ? 'Premium'
                                    : 'Standard'}
                                </span>
                              </div>

                              <div className="p-3.5 pt-1.5 space-y-1">
                                <div className="flex items-center justify-between gap-2">
                                  <h3 className="font-serif-luxury text-lg font-bold leading-snug truncate">
                                    {theme.name}
                                  </h3>
                                  {isSelected && (
                                    <CheckCircle2
                                      className="w-4 h-4 shrink-0"
                                      style={{ color: theme.primaryColor }}
                                    />
                                  )}
                                </div>
                                <p className="text-[11px] opacity-80 line-clamp-2">
                                  {theme.tagline}
                                </p>
                              </div>
                            </div>

                            <div
                              className="px-3.5 py-2 border-t flex items-center justify-between text-[11px]"
                              style={{
                                borderColor: theme.borderColor,
                                backgroundColor: theme.surfaceBg,
                              }}
                            >
                              <div className="flex items-center gap-1">
                                {[
                                  theme.primaryColor,
                                  theme.accentColor,
                                  theme.secondaryAccentColor,
                                  theme.canvasBg,
                                ].map((hex, i) => (
                                  <span
                                    key={i}
                                    className="w-3 h-3 rounded-full border border-black/20"
                                    style={{ backgroundColor: hex }}
                                  />
                                ))}
                              </div>
                              <span className="font-semibold" style={{ color: theme.primaryColor }}>
                                {requiresHigherPlan
                                  ? `Preview · Unlocks Tier ${theme.minTierOrder}+`
                                  : isSelected
                                  ? 'Active ✓'
                                  : 'Included'}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* ============================================================ */}
            {/* STEP 3: PERSONALISE YOUR WEBSITE                             */}
            {/* ============================================================ */}
            {currentStep === 3 && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4D5C3] pb-3">
                  <div>
                    <h1 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                      3. Personalise Your Website
                    </h1>
                    <p className="text-xs text-[#262626]/70">
                      Choose layout, colours, font pairing, photos, story &amp; section visibility.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleResetToThemeDefaults}
                    className="px-3 py-1.5 rounded-lg bg-[#FAF7F2] hover:bg-[#E4D5C3]/40 border border-[#E4D5C3] text-xs font-semibold text-[#782F40] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset to Theme Defaults</span>
                  </button>
                </div>

                {/* Layout Selector */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-[#782F40]">
                    Website Layout Structure
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {WEBSITE_LAYOUT_OPTIONS.map((opt) => {
                      const active = draft.websiteLayout === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => updateDraft({ websiteLayout: opt.id })}
                          className={`p-3 rounded-xl border text-left cursor-pointer transition-colors ${
                            active
                              ? 'border-[#782F40] bg-[#782F40]/5 ring-1 ring-[#782F40]'
                              : 'border-[#E4D5C3] bg-[#FAF7F2] hover:border-[#B89A5E]'
                          }`}
                        >
                          <div className="text-[10px] font-bold text-[#782F40]">{opt.badge}</div>
                          <div className="text-xs font-bold text-[#262626] mt-0.5">{opt.label}</div>
                          <p className="text-[11px] text-[#262626]/70 line-clamp-2 mt-0.5">
                            {opt.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Header & Hero Design Collection (30 Designs · 15 Frames · 25 Dividers) */}
                <div className="pt-2 border-t border-[#E4D5C3]">
                  <HeroDesignPicker
                    celebrationCategory={draft.celebrationCategory}
                    honoreeSample={displayHonorees}
                    occasionSample={draft.celebrationTitle || activeProfile.shortTag}
                    primaryColor={draft.primaryColor}
                    accentColor={draft.accentColor}
                    canvasBg={draft.canvasBg}
                    secondaryAccentColor={draft.secondaryAccentColor}
                    selectedHeroDesignId={draft.heroDesignId}
                    selectedFrameId={draft.heroPhotoFrameId}
                    selectedDividerId={draft.heroDividerId}
                    heroTagline={draft.heroTagline}
                    heroAnimatedDivider={draft.heroAnimatedDivider}
                    heroPhotoPlacement={draft.heroPhotoPlacement}
                    heroDecorIntensity={draft.heroDecorIntensity}
                    entitlements={hostEntitlements}
                    compact={true}
                    onSelectHeroDesign={(designId, recFrameId, recDividerId) =>
                      updateDraft((prev) => ({
                        ...prev,
                        heroDesignId: designId,
                        heroPhotoFrameId: recFrameId || prev.heroPhotoFrameId,
                        heroDividerId: recDividerId || prev.heroDividerId,
                      }))
                    }
                    onSelectPhotoFrame={(frameId) =>
                      updateDraft({ heroPhotoFrameId: frameId })
                    }
                    onSelectDivider={(dividerId) =>
                      updateDraft({ heroDividerId: dividerId })
                    }
                    onChangeHeroTagline={(tagline) =>
                      updateDraft({ heroTagline: tagline })
                    }
                    onToggleAnimatedDivider={(enabled) =>
                      updateDraft({ heroAnimatedDivider: enabled })
                    }
                    onChangePhotoPlacement={(placement) =>
                      updateDraft({ heroPhotoPlacement: placement })
                    }
                    onChangeDecorIntensity={(intensity) =>
                      updateDraft({ heroDecorIntensity: intensity })
                    }
                    onPurchaseHeroDesignAddOn={(designId) =>
                      purchaseHeroDesignAddOnTestMode({
                        weddingId: weddings[0]?.id,
                        heroDesignId: designId,
                      })
                    }
                    onRequestUpgrade={(tierName, reason) => {
                      setUpgradeReason(
                        `${reason} unlocks on ${tierName} (or via the ₹99 single-design add-on for paid members).`
                      );
                      setUpgradePublishTarget(previewWeddingData);
                    }}
                  />
                </div>

                {/* Colour Palette & Font Pairing */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#E4D5C3]">
                  <div className="space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#782F40]">
                      <Palette className="w-3.5 h-3.5 text-[#B89A5E]" />
                      <span>Colour Palette</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {SUGGESTED_COLOUR_PALETTES.map((pal) => {
                        const active =
                          draft.primaryColor === pal.primaryColor &&
                          draft.accentColor === pal.accentColor &&
                          draft.canvasBg === pal.canvasBg;
                        return (
                          <button
                            key={pal.id}
                            type="button"
                            onClick={() =>
                              updateDraft({
                                primaryColor: pal.primaryColor,
                                accentColor: pal.accentColor,
                                canvasBg: pal.canvasBg,
                              })
                            }
                            className={`p-2 rounded-lg border text-left cursor-pointer flex items-center gap-2 ${
                              active
                                ? 'border-[#782F40] bg-[#782F40]/5'
                                : 'border-[#E4D5C3] bg-[#FAF7F2]'
                            }`}
                          >
                            <div className="flex items-center -space-x-1 shrink-0">
                              <span
                                className="w-3.5 h-3.5 rounded-full border border-white"
                                style={{ backgroundColor: pal.primaryColor }}
                              />
                              <span
                                className="w-3.5 h-3.5 rounded-full border border-white"
                                style={{ backgroundColor: pal.accentColor }}
                              />
                            </div>
                            <span className="text-[11px] font-semibold truncate">{pal.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-[#782F40]">
                      Typography Font Pairing
                    </label>
                    <select
                      value={draft.fontPairing}
                      onChange={(e) =>
                        updateDraft({ fontPairing: e.target.value as FontPairingStyle })
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs font-medium text-[#262626]"
                    >
                      {WEBSITE_FONT_PAIRINGS.map((fp) => (
                        <option key={fp.id} value={fp.id}>
                          {fp.label}
                        </option>
                      ))}
                    </select>
                    <label className="block text-[11px] font-semibold text-[#262626] pt-1">
                      Welcome Message
                    </label>
                    <textarea
                      rows={2}
                      value={draft.welcomeNote}
                      onFocus={() => dispatchPreviewCommand('scroll_to_top')}
                      onChange={(e) => updateDraft({ welcomeNote: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] text-xs text-[#262626]"
                    />
                  </div>
                </div>

                {/* Cover Photo Framing & Positioning */}
                <div
                  ref={step3HeroSectionRef}
                  className={`p-4 rounded-xl border space-y-3 transition-colors ${
                    highlightedStep3Section === 'hero'
                      ? 'bg-[#782F40]/5 border-[#782F40]'
                      : 'bg-[#FAF7F2] border-[#E4D5C3]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => dispatchPreviewCommand('scroll_to_top')}
                      className="text-xs font-bold text-[#782F40] hover:underline cursor-pointer"
                    >
                      Cover &amp; Honoree Photo Positioning
                    </button>
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="px-2.5 py-1 rounded-lg bg-[#782F40] text-white text-[11px] font-semibold cursor-pointer inline-flex items-center gap-1">
                        <Upload className="w-3 h-3" />
                        <span>Cover</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="hidden"
                          disabled={uploadingImage}
                          onChange={(e) => handleImageFileUpload(e, 'hero')}
                        />
                      </label>
                      <label className="px-2.5 py-1 rounded-lg bg-white border border-[#E4D5C3] text-[11px] font-semibold cursor-pointer inline-flex items-center gap-1">
                        <Upload className="w-3 h-3 text-[#782F40]" />
                        <span>Portrait</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="hidden"
                          disabled={uploadingImage}
                          onChange={(e) => handleImageFileUpload(e, 'couple')}
                        />
                      </label>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                    <div className="relative h-28 rounded-xl overflow-hidden border border-[#E4D5C3]">
                      {draft.heroImage ? (
                        <img
                          src={draft.heroImage}
                          alt="Cover preview"
                          className="w-full h-full object-cover"
                          style={{
                            objectPosition: focalPointObjectPosition,
                            transform: `scale(${draft.heroImageTransform.zoomPct / 100})`,
                          }}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-white text-xs text-[#262626]/55">
                          No cover image
                        </div>
                      )}
                      <div
                        className="absolute inset-0 pointer-events-none"
                        style={{
                          backgroundColor: `rgba(20, 12, 14, ${
                            draft.heroImageTransform.overlayOpacityPct / 100
                          })`,
                        }}
                      />
                    </div>

                    <div className="space-y-2">
                      <div className="grid grid-cols-5 gap-1">
                        {(['center', 'top', 'bottom', 'left', 'right'] as const).map((fp) => (
                          <button
                            key={fp}
                            type="button"
                            onClick={() =>
                              updateDraft((prev) => ({
                                ...prev,
                                heroImageTransform: {
                                  ...prev.heroImageTransform,
                                  focalPoint: fp,
                                },
                              }))
                            }
                            className={`py-1 rounded text-[10px] font-semibold capitalize border cursor-pointer ${
                              draft.heroImageTransform.focalPoint === fp
                                ? 'bg-[#782F40] text-white border-[#782F40]'
                                : 'bg-white border-[#E4D5C3]'
                            }`}
                          >
                            {fp}
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center gap-2 text-[11px]">
                        <span className="w-12 shrink-0">Zoom</span>
                        <input
                          type="range"
                          min={100}
                          max={135}
                          value={draft.heroImageTransform.zoomPct}
                          onChange={(e) =>
                            updateDraft((prev) => ({
                              ...prev,
                              heroImageTransform: {
                                ...prev.heroImageTransform,
                                zoomPct: Number(e.target.value),
                              },
                            }))
                          }
                          className="flex-1 accent-[#782F40]"
                        />
                        <span className="tabular-nums w-9 text-right">
                          {draft.heroImageTransform.zoomPct}%
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-[11px]">
                        <span className="w-12 shrink-0">Shade</span>
                        <input
                          type="range"
                          min={0}
                          max={75}
                          value={draft.heroImageTransform.overlayOpacityPct}
                          onChange={(e) =>
                            updateDraft((prev) => ({
                              ...prev,
                              heroImageTransform: {
                                ...prev.heroImageTransform,
                                overlayOpacityPct: Number(e.target.value),
                              },
                            }))
                          }
                          className="flex-1 accent-[#782F40]"
                        />
                        <span className="tabular-nums w-9 text-right">
                          {draft.heroImageTransform.overlayOpacityPct}%
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <select
                          aria-label="Cover Aspect Ratio"
                          value={draft.heroImageTransform.aspectRatio}
                          onChange={(e) =>
                            updateDraft((prev) => ({
                              ...prev,
                              heroImageTransform: {
                                ...prev.heroImageTransform,
                                aspectRatio: e.target.value as '16:9' | '4:3' | '1:1' | '3:4',
                              },
                            }))
                          }
                          className="px-2 py-1 rounded bg-white border border-[#E4D5C3] text-[11px]"
                        >
                          <option value="16:9">16:9 Wide</option>
                          <option value="4:3">4:3 Classic</option>
                          <option value="1:1">1:1 Square</option>
                          <option value="3:4">3:4 Portrait</option>
                        </select>
                        <select
                          aria-label="Cover Layout Style"
                          value={draft.coverLayout}
                          onChange={(e) =>
                            updateDraft({
                              coverLayout: e.target.value as CoverLayoutStyle,
                              heroPhotoPlacement: 'auto',
                            })
                          }
                          className="px-2 py-1 rounded bg-white border border-[#E4D5C3] text-[11px]"
                        >
                          {WEBSITE_COVER_LAYOUTS.map((cl) => (
                            <option key={cl.id} value={cl.id}>
                              {cl.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="flex gap-1.5">
                        <input
                          type="url"
                          value={coverUrlInput}
                          onChange={(e) => setCoverUrlInput(e.target.value)}
                          placeholder="Paste HTTPS cover URL..."
                          className="flex-1 px-2.5 py-1 rounded bg-white border border-[#E4D5C3] text-[11px]"
                        />
                        <button
                          type="button"
                          onClick={handleApplyCoverUrl}
                          className="px-2.5 py-1 rounded bg-[#262626] text-white text-[11px] font-semibold cursor-pointer"
                        >
                          Use
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Quick Curated Cover Photography Presets & Backdrop + Motion Bar */}
                  <div className="pt-2 border-t border-[#E4D5C3] space-y-2">
                    <div className="text-[11px] font-semibold text-[#262626]/75">
                      Quick Cover Presets &amp; Immediate Backdrop / Motion
                    </div>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                      {CURATED_STUDIO_GALLERY_ASSETS.slice(0, 6).map((asset) => (
                        <button
                          key={asset.id}
                          type="button"
                          onClick={() => updateDraft({ heroImage: asset.url })}
                          className={`px-2 py-1 rounded border text-[10px] font-semibold truncate cursor-pointer ${
                            draft.heroImage === asset.url
                              ? 'border-[#782F40] bg-[#782F40] text-white'
                              : 'border-[#E4D5C3] bg-white text-[#262626]'
                          }`}
                          title={asset.label}
                        >
                          {asset.label}
                        </button>
                      ))}
                    </div>
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-1">
                        {(
                          [
                            { id: 'solid', label: 'Solid' },
                            { id: 'gradient', label: 'Gradient' },
                            { id: 'pattern', label: 'Pattern' },
                            { id: 'texture', label: 'Texture' },
                            { id: 'custom_image', label: 'Custom Image' },
                          ] as const
                        ).map((mode) => {
                          const currentStyle = draft.backgroundStyleType || 'pattern';
                          const active = currentStyle === mode.id;
                          return (
                            <button
                              key={mode.id}
                              type="button"
                              onClick={() =>
                                updateDraft({
                                  backgroundStyleType: mode.id as WebsiteBackgroundStyleType,
                                  backgroundGradientCss:
                                    mode.id === 'gradient' && !draft.backgroundGradientCss
                                      ? `linear-gradient(135deg, ${draft.canvasBg} 0%, ${draft.accentColor}22 55%, ${draft.canvasBg} 100%)`
                                      : draft.backgroundGradientCss,
                                })
                              }
                              className={`px-2 py-1 rounded text-[10px] font-semibold border cursor-pointer ${
                                active
                                  ? 'bg-[#782F40] text-white border-[#782F40]'
                                  : 'bg-white text-[#262626] border-[#E4D5C3]'
                              }`}
                            >
                              {mode.label}
                            </button>
                          );
                        })}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] font-semibold text-[#262626]/75 mb-0.5">
                            Canvas Texture / Backdrop
                          </label>
                          <select
                            aria-label="Quick Canvas Backdrop"
                            value={draft.backgroundPresetId}
                            onChange={(e) =>
                              updateDraft({
                                backgroundPresetId: e.target.value as WebsiteBackgroundPresetId,
                                backgroundStyleType:
                                  e.target.value === 'clean-ivory'
                                    ? draft.backgroundStyleType || 'solid'
                                    : draft.backgroundStyleType === 'solid' ||
                                      !draft.backgroundStyleType
                                    ? 'pattern'
                                    : draft.backgroundStyleType,
                              })
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-[11px] font-medium"
                          >
                            {WEBSITE_BACKGROUND_PRESETS.map((bp) => (
                              <option key={bp.id} value={bp.id}>
                                {bp.label}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold text-[#262626]/75 mb-0.5">
                            Ceremonial Entrance Motion
                          </label>
                          <select
                            aria-label="Quick Motion Preset"
                            value={draft.animationsEnabled ? draft.animationId : 'none'}
                            onChange={(e) => {
                              const val = e.target.value as WebsiteAnimationId;
                              updateDraft({
                                animationsEnabled: val !== 'none',
                                animationId: val,
                              });
                            }}
                            className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-[11px] font-medium"
                          >
                            {WEBSITE_ANIMATIONS.map((an) => (
                              <option key={an.id} value={an.id}>
                                {an.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <label className="text-[10px] font-semibold text-[#262626]/75 space-y-0.5">
                          <span className="flex justify-between">
                            <span>Pattern Scale</span>
                            <span>{draft.backgroundPatternScalePct ?? 100}%</span>
                          </span>
                          <input
                            type="range"
                            min={60}
                            max={180}
                            step={5}
                            value={draft.backgroundPatternScalePct ?? 100}
                            onChange={(e) =>
                              updateDraft({
                                backgroundPatternScalePct: Number(e.target.value),
                              })
                            }
                            className="w-full accent-[#782F40]"
                          />
                        </label>
                        <label className="text-[10px] font-semibold text-[#262626]/75 space-y-0.5">
                          <span className="flex justify-between">
                            <span>Backdrop Opacity</span>
                            <span>{draft.backgroundOpacityPct ?? 100}%</span>
                          </span>
                          <input
                            type="range"
                            min={25}
                            max={100}
                            step={5}
                            value={draft.backgroundOpacityPct ?? 100}
                            onChange={(e) =>
                              updateDraft({
                                backgroundOpacityPct: Number(e.target.value),
                              })
                            }
                            className="w-full accent-[#782F40]"
                          />
                        </label>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Our Moments & Story + Thank-You Copy */}
                <div
                  ref={step3StorySectionRef}
                  className={`p-4 rounded-xl border space-y-3 transition-colors ${
                    highlightedStep3Section === 'story' ||
                    highlightedStep3Section === 'welcome' ||
                    highlightedStep3Section === 'thank_you'
                      ? 'bg-[#782F40]/5 border-[#782F40]'
                      : 'bg-[#FAF7F2] border-[#E4D5C3]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#782F40]">
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Our Moments, Story &amp; Thank-You Note</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => dispatchPreviewCommand('open_section', 'story')}
                      className="text-[11px] font-semibold text-[#782F40] hover:underline cursor-pointer"
                    >
                      Preview Story →
                    </button>
                  </div>

                  <div ref={step3CopySectionRef} className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#262626] mb-1">
                        Story Quote / Excerpt
                      </label>
                      <textarea
                        rows={2}
                        value={draft.storyExcerpt}
                        onFocus={() => dispatchPreviewCommand('open_section', 'story')}
                        onChange={(e) => updateDraft({ storyExcerpt: e.target.value })}
                        className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#262626] mb-1">
                        Personalised Thank-You Message
                      </label>
                      <textarea
                        rows={2}
                        value={draft.thankYouNote}
                        onFocus={() => dispatchPreviewCommand('open_section', 'thank_you')}
                        onChange={(e) => updateDraft({ thankYouNote: e.target.value })}
                        className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-[11px] font-semibold text-[#262626] mb-1">
                        {activeProfile.storyHeading} (Full Narrative)
                      </label>
                      <textarea
                        rows={2}
                        value={draft.fullStory}
                        onFocus={() => dispatchPreviewCommand('open_section', 'story')}
                        onChange={(e) => updateDraft({ fullStory: e.target.value })}
                        className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                      />
                    </div>
                  </div>

                  {/* Milestones Manager */}
                  <div className="pt-2 border-t border-[#E4D5C3]/80 space-y-2">
                    <div className="text-[11px] font-bold text-[#262626]">
                      Timeline Milestones ({draft.milestones.length})
                    </div>
                    {draft.milestones.map((ms) => (
                      <div
                        key={ms.id}
                        className="p-2 rounded-lg bg-white border border-[#E4D5C3] flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-bold text-[#782F40]">{ms.year}</span> ·{' '}
                          <span className="font-semibold">{ms.title}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            updateDraft((prev) => ({
                              ...prev,
                              milestones: prev.milestones.filter((m) => m.id !== ms.id),
                            }))
                          }
                          className="p-1 text-[#262626]/50 hover:text-red-700 cursor-pointer"
                          title="Remove milestone"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={newMilestoneYear}
                        onChange={(e) => setNewMilestoneYear(e.target.value)}
                        placeholder="Year / Chapter"
                        className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                      />
                      <input
                        type="text"
                        value={newMilestoneTitle}
                        onChange={(e) => setNewMilestoneTitle(e.target.value)}
                        placeholder="Milestone Title"
                        className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                      />
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={newMilestoneDesc}
                          onChange={(e) => setNewMilestoneDesc(e.target.value)}
                          placeholder="Short description"
                          className="flex-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!newMilestoneTitle.trim()) return;
                            updateDraft((prev) => ({
                              ...prev,
                              milestones: [
                                ...prev.milestones,
                                {
                                  id: `wiz_ms_${Date.now()}`,
                                  year: newMilestoneYear.trim() || 'Chapter',
                                  title: newMilestoneTitle.trim(),
                                  description: newMilestoneDesc.trim() || 'A cherished family chapter.',
                                },
                              ],
                            }));
                            setNewMilestoneYear('');
                            setNewMilestoneTitle('');
                            setNewMilestoneDesc('');
                            dispatchPreviewCommand('open_section', 'story');
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-[#782F40] text-white text-xs font-semibold cursor-pointer shrink-0"
                        >
                          Add
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Photo Gallery Manager */}
                <div
                  ref={step3GallerySectionRef}
                  className={`p-4 rounded-xl border space-y-3 transition-colors ${
                    highlightedStep3Section === 'gallery'
                      ? 'bg-[#782F40]/5 border-[#782F40]'
                      : 'bg-[#FAF7F2] border-[#E4D5C3]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#782F40]">
                      <Images className="w-3.5 h-3.5" />
                      <span>Photo Gallery ({draft.gallery.length})</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => dispatchPreviewCommand('open_section', 'gallery')}
                      className="text-[11px] font-semibold text-[#782F40] hover:underline cursor-pointer"
                    >
                      Preview Gallery →
                    </button>
                  </div>

                  {draft.gallery.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {draft.gallery.map((photo, idx) => (
                        <div
                          key={photo.id}
                          className="p-2 rounded-lg bg-white border border-[#E4D5C3] flex items-center gap-2"
                        >
                          <img
                            src={photo.url}
                            alt={photo.caption}
                            className="w-12 h-10 rounded object-cover shrink-0"
                          />
                          <div className="flex-1 min-w-0 space-y-1">
                            <input
                              type="text"
                              value={photo.caption}
                              onChange={(e) =>
                                updateDraft((prev) => ({
                                  ...prev,
                                  gallery: prev.gallery.map((g) =>
                                    g.id === photo.id ? { ...g, caption: e.target.value } : g
                                  ),
                                }))
                              }
                              className="w-full px-1.5 py-0.5 rounded border border-[#E4D5C3] text-[11px]"
                            />
                            <div className="text-[10px] text-[#262626]/60 truncate">
                              {photo.eventTag}
                            </div>
                          </div>
                          <div className="flex flex-col gap-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleMoveGalleryPhoto(idx, -1)}
                              disabled={idx === 0}
                              className="p-0.5 text-[#262626]/60 hover:text-[#782F40] disabled:opacity-30 cursor-pointer"
                              title="Move up"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveGalleryPhoto(idx, 1)}
                              disabled={idx === draft.gallery.length - 1}
                              className="p-0.5 text-[#262626]/60 hover:text-[#782F40] disabled:opacity-30 cursor-pointer"
                              title="Move down"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              updateDraft((prev) => ({
                                ...prev,
                                gallery: prev.gallery.filter((g) => g.id !== photo.id),
                              }))
                            }
                            className="p-1 text-[#262626]/50 hover:text-red-700 cursor-pointer"
                            title="Delete photo"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <input
                      type="text"
                      value={newGalleryCaption}
                      onChange={(e) => setNewGalleryCaption(e.target.value)}
                      placeholder="Photo caption"
                      className="flex-1 min-w-[120px] px-2.5 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                    />
                    <input
                      type="text"
                      value={newGalleryTag}
                      onChange={(e) => setNewGalleryTag(e.target.value)}
                      placeholder="Tag"
                      className="w-24 px-2.5 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                    />
                    <label className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs font-semibold cursor-pointer inline-flex items-center gap-1">
                      <Upload className="w-3.5 h-3.5 text-[#782F40]" />
                      <span>Upload</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        disabled={uploadingImage}
                        onChange={(e) => handleImageFileUpload(e, 'gallery')}
                      />
                    </label>
                    <input
                      type="url"
                      value={newGalleryUrl}
                      onChange={(e) => setNewGalleryUrl(e.target.value)}
                      placeholder="Or HTTPS URL..."
                      className="flex-1 min-w-[140px] px-2.5 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddGalleryPhoto()}
                      className="px-3 py-1.5 rounded-lg bg-[#782F40] text-white text-xs font-semibold cursor-pointer"
                    >
                      Add Photo
                    </button>
                  </div>
                </div>

                {/* Section Visibility Toggles */}
                <div
                  ref={step3VisibilitySectionRef}
                  className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-2.5"
                >
                  <div className="text-xs font-bold text-[#782F40]">
                    Show or Hide Celebration Sections
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {draft.sections
                      .filter(
                        (s) => s.id !== 'welcome' && s.id !== 'honoree' && s.id !== 'footer'
                      )
                      .map((sec) => {
                        const meta = WEBSITE_SECTION_CATALOG.find((m) => m.id === sec.id);
                        const checked =
                          sec.id === 'wishlist' ? draft.wishlistEnabled : sec.enabled;
                        return (
                          <label
                            key={sec.id}
                            className="flex items-center justify-between gap-2 p-2 rounded-lg bg-white border border-[#E4D5C3] text-[11px] font-semibold text-[#262626] cursor-pointer"
                          >
                            <span className="truncate">{meta?.label || sec.id}</span>
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) => {
                                const val = e.target.checked;
                                if (sec.id === 'wishlist') {
                                  updateDraft({ wishlistEnabled: val });
                                } else {
                                  updateDraft((prev) => ({
                                    ...prev,
                                    sections: prev.sections.map((item) =>
                                      item.id === sec.id ? { ...item, enabled: val } : item
                                    ),
                                  }));
                                }
                              }}
                              className="rounded border-[#E4D5C3] text-[#782F40]"
                            />
                          </label>
                        );
                      })}
                  </div>
                </div>

                {/* COLLAPSED BY DEFAULT: Website Identity, Monogram & Browser Preview */}
                <div className="rounded-xl border border-[#E4D5C3] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setShowIdentitySettings((prev) => !prev)}
                    className="w-full px-4 py-3 bg-[#FAF7F2] flex items-center justify-between text-left cursor-pointer hover:bg-[#E4D5C3]/25 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <Crown className="w-4 h-4 text-[#782F40]" />
                      <div>
                        <div className="text-xs font-bold text-[#262626]">
                          Website Identity, Monogram &amp; Browser Preview
                        </div>
                        <div className="text-[11px] text-[#262626]/65">
                          Header identity ({normalizedWizardIdentity.headerMode} · {wizardInitials}), monogram crest, dynamic favicon &amp; WhatsApp card preview.
                        </div>
                      </div>
                    </div>
                    {showIdentitySettings ? (
                      <ChevronUp className="w-4 h-4 text-[#782F40]" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[#782F40]" />
                    )}
                  </button>

                  {showIdentitySettings && (
                    <div className="p-4 bg-white border-t border-[#E4D5C3] space-y-4 text-xs">
                      <p className="text-[11px] text-[#262626]/75">
                        Published websites never show ShagunShri branding in the header on any plan. Choose how your own celebration identity appears:
                      </p>

                      {/* Header Identity Mode */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {HEADER_IDENTITY_MODES.map((opt) => {
                          const active = normalizedWizardIdentity.headerMode === opt.id;
                          const locked = Boolean(
                            opt.requiresLogoEntitlement && !hostEntitlements.canUseCustomHeaderLogo
                          );
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() =>
                                updateWizardIdentity((prev) => ({
                                  ...prev,
                                  headerMode: opt.id as HeaderIdentityMode,
                                }))
                              }
                              className={`p-2.5 rounded-lg border text-left cursor-pointer transition-colors ${
                                active
                                  ? 'border-[#782F40] bg-[#782F40]/5 ring-1 ring-[#782F40]'
                                  : 'border-[#E4D5C3] bg-[#FAF7F2]'
                              }`}
                            >
                              <div className="font-bold text-[#262626] flex items-center justify-between gap-1">
                                <span>{opt.label}</span>
                                {locked && <Lock className="w-3 h-3 text-[#782F40]" />}
                              </div>
                              <div className="text-[10px] text-[#262626]/70 mt-0.5">
                                {opt.description}
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      {/* Initials + Monogram Style */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold mb-1">
                            Custom Initials (Auto: {wizardInitials})
                          </label>
                          <input
                            type="text"
                            maxLength={14}
                            value={normalizedWizardIdentity.customInitials || ''}
                            onChange={(e) =>
                              updateWizardIdentity((prev) => ({
                                ...prev,
                                customInitials: e.target.value,
                              }))
                            }
                            placeholder={wizardInitials}
                            className="w-full px-2.5 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3]"
                          />
                        </div>
                        <div className="flex items-end">
                          <label className="w-full flex items-center justify-between p-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] cursor-pointer">
                            <span>Show Share button in header</span>
                            <input
                              type="checkbox"
                              checked={normalizedWizardIdentity.showShareButton !== false}
                              onChange={(e) =>
                                updateWizardIdentity((prev) => ({
                                  ...prev,
                                  showShareButton: e.target.checked,
                                }))
                              }
                            />
                          </label>
                        </div>
                      </div>

                      {/* 5 Monogram Styles */}
                      <div className="space-y-1.5">
                        <div className="text-[11px] font-bold text-[#782F40]">
                          Monogram Crest Style
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          {MONOGRAM_STYLES.map((styleMeta) => {
                            const active = normalizedWizardIdentity.monogramStyle === styleMeta.id;
                            const locked =
                              styleMeta.isCouture && !hostEntitlements.canUseCoutureMonogramStyles;
                            return (
                              <button
                                key={styleMeta.id}
                                type="button"
                                onClick={() =>
                                  updateWizardIdentity((prev) => ({
                                    ...prev,
                                    headerMode: 'monogram',
                                    monogramStyle: styleMeta.id as MonogramStyleId,
                                  }))
                                }
                                className={`p-2 rounded-lg border flex items-center gap-2 text-left cursor-pointer ${
                                  active
                                    ? 'border-[#782F40] bg-[#782F40]/5 ring-1 ring-[#782F40]'
                                    : 'border-[#E4D5C3] bg-white'
                                }`}
                              >
                                <CelebrationMonogramBadge
                                  mode="monogram"
                                  initials={wizardInitials}
                                  celebrationDisplayName={displayHonorees}
                                  monogramStyle={styleMeta.id}
                                  primaryColor={draft.primaryColor || activeThemeSpec.primaryColor}
                                  accentColor={draft.accentColor || activeThemeSpec.accentColor}
                                  surfaceBg={activeThemeSpec.surfaceBg}
                                  isDarkTheme={Boolean(activeThemeSpec.isDarkTheme)}
                                  size="sm"
                                  showSecondaryTitleWithMonogram={false}
                                />
                                <div className="min-w-0 flex-1">
                                  <div className="text-[11px] font-bold truncate flex items-center gap-1">
                                    <span>{styleMeta.label}</span>
                                    {locked && <Lock className="w-2.5 h-2.5 text-[#782F40]" />}
                                  </div>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Custom Logo Upload */}
                      <div className="p-2.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] flex flex-wrap items-center gap-2">
                        <label className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-[11px] font-semibold cursor-pointer inline-flex items-center gap-1">
                          <Upload className="w-3 h-3 text-[#782F40]" />
                          <span>Upload Custom Logo</span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            className="hidden"
                            disabled={uploadingImage}
                            onChange={(e) => handleImageFileUpload(e, 'logo')}
                          />
                        </label>
                        <input
                          type="url"
                          value={normalizedWizardIdentity.customLogoUrl || ''}
                          onChange={(e) =>
                            updateWizardIdentity((prev) => ({
                              ...prev,
                              headerMode: 'custom_logo',
                              customLogoUrl: e.target.value,
                            }))
                          }
                          placeholder="Or HTTPS URL for custom logo (Maharaja+ / ₹299 Add-On)"
                          className="flex-1 min-w-[160px] px-2.5 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-[11px]"
                        />
                      </div>

                      {/* Live Browser Tab & WhatsApp Card Preview */}
                      <div className="p-3 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] space-y-2.5">
                        <div className="text-[11px] font-bold text-[#782F40]">
                          Live Browser Tab &amp; WhatsApp Share Preview
                        </div>
                        <div className="rounded-lg border border-[#E4D5C3] bg-white px-2.5 py-1.5 flex items-center gap-2">
                          <img
                            src={wizardBrowserMeta.faviconHref}
                            alt="Favicon preview"
                            className="w-4 h-4 rounded-xs shrink-0"
                          />
                          <span className="font-semibold text-[11px] truncate flex-1">
                            {wizardBrowserMeta.title}
                          </span>
                        </div>
                        <input
                          type="text"
                          maxLength={110}
                          value={normalizedWizardIdentity.browserTitle || ''}
                          onChange={(e) =>
                            updateWizardIdentity((prev) => ({
                              ...prev,
                              browserTitle: e.target.value,
                            }))
                          }
                          placeholder={`Browser title: ${wizardBrowserMeta.title}`}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#E4D5C3] text-[11px]"
                        />
                        <div className="p-2.5 rounded-lg bg-white border border-emerald-200 space-y-0.5 text-[11px]">
                          <div className="text-[10px] font-bold text-emerald-800 uppercase">
                            WhatsApp Preview {wizardBrowserMeta.privacyRedacted ? '(Private Redacted)' : ''}
                          </div>
                          <div className="font-bold text-[#262626] truncate">
                            {wizardBrowserMeta.whatsappPreview.title}
                          </div>
                          <div className="text-[#262626]/70 line-clamp-2">
                            {wizardBrowserMeta.whatsappPreview.description}
                          </div>
                        </div>
                      </div>

                      {/* Footer Branding Toggle */}
                      <label className="flex items-center justify-between p-2.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] cursor-pointer">
                        <div>
                          <div className="font-semibold text-[#262626] flex items-center gap-1.5">
                            <span>Remove Optional Footer Branding (Powered by ShagunShri)</span>
                            {!hostEntitlements.canRemoveBranding && (
                              <Lock className="w-3 h-3 text-[#782F40]" />
                            )}
                          </div>
                          <div className="text-[10px] text-[#262626]/65">
                            Header branding removal is already free on every plan. Footer removal unlocks on Rajsi+ or ₹299 Add-On.
                          </div>
                        </div>
                        <input
                          type="checkbox"
                          checked={draft.hideShagunShriBranding}
                          onChange={(e) =>
                            updateDraft({ hideShagunShriBranding: e.target.checked })
                          }
                          className="rounded border-[#E4D5C3] text-[#782F40] shrink-0"
                        />
                      </label>
                    </div>
                  )}
                </div>

                {/* COLLAPSED BY DEFAULT: Advanced Customisation Settings */}
                <div className="rounded-xl border border-[#E4D5C3] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setShowAdvancedStyling((prev) => !prev)}
                    className="w-full px-4 py-3 bg-[#FAF7F2] flex items-center justify-between text-left cursor-pointer hover:bg-[#E4D5C3]/25 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <SlidersHorizontal className="w-4 h-4 text-[#782F40]" />
                      <div>
                        <div className="text-xs font-bold text-[#262626]">
                          Advanced Customisation Settings
                        </div>
                        <div className="text-[11px] text-[#262626]/65">
                          Custom hex colours, cover frame, button/card styles, background textures, animations, music &amp; privacy.
                        </div>
                      </div>
                    </div>
                    {showAdvancedStyling ? (
                      <ChevronUp className="w-4 h-4 text-[#782F40]" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[#782F40]" />
                    )}
                  </button>

                  {showAdvancedStyling && (
                    <div className="p-4 bg-white border-t border-[#E4D5C3] space-y-5 text-xs">
                      {/* Custom Hex Colours */}
                      <div className="grid grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold mb-1">
                            Primary Hex
                          </label>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="color"
                              value={draft.primaryColor}
                              onChange={(e) => updateDraft({ primaryColor: e.target.value })}
                              className="w-7 h-7 rounded border border-[#E4D5C3] cursor-pointer"
                            />
                            <span className="font-mono text-[11px]">{draft.primaryColor}</span>
                          </div>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold mb-1">
                            Accent Hex
                          </label>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="color"
                              value={draft.accentColor}
                              onChange={(e) => updateDraft({ accentColor: e.target.value })}
                              className="w-7 h-7 rounded border border-[#E4D5C3] cursor-pointer"
                            />
                            <span className="font-mono text-[11px]">{draft.accentColor}</span>
                          </div>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold mb-1">
                            Canvas Bg
                          </label>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="color"
                              value={draft.canvasBg}
                              onChange={(e) => updateDraft({ canvasBg: e.target.value })}
                              className="w-7 h-7 rounded border border-[#E4D5C3] cursor-pointer"
                            />
                            <span className="font-mono text-[11px]">{draft.canvasBg}</span>
                          </div>
                        </div>
                      </div>

                      {/* Cover Architecture, Animations & Background Texture */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold mb-1">
                            Cover Frame
                          </label>
                          <select
                            value={draft.coverLayout}
                            onChange={(e) =>
                              updateDraft({ coverLayout: e.target.value as CoverLayoutStyle })
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3]"
                          >
                            {WEBSITE_COVER_LAYOUTS.map((cl) => (
                              <option key={cl.id} value={cl.id}>
                                {cl.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold mb-1">
                            Liquid &amp; Motion Preset
                          </label>
                          <select
                            value={draft.animationsEnabled ? draft.animationId : 'none'}
                            onChange={(e) => {
                              const val = e.target.value as WebsiteAnimationId;
                              updateDraft({
                                animationsEnabled: val !== 'none',
                                animationId: val,
                              });
                            }}
                            className="w-full px-2.5 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3]"
                          >
                            {WEBSITE_ANIMATIONS.map((an) => (
                              <option key={an.id} value={an.id}>
                                {an.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold mb-1">
                            Background Texture
                          </label>
                          <select
                            value={draft.backgroundPresetId}
                            onChange={(e) =>
                              updateDraft({
                                backgroundPresetId: e.target.value as WebsiteBackgroundPresetId,
                                backgroundStyleType:
                                  e.target.value === 'clean-ivory'
                                    ? draft.backgroundStyleType || 'solid'
                                    : draft.backgroundStyleType === 'solid' ||
                                      !draft.backgroundStyleType
                                    ? 'pattern'
                                    : draft.backgroundStyleType,
                              })
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3]"
                          >
                            {WEBSITE_BACKGROUND_PRESETS.map((bp) => (
                              <option key={bp.id} value={bp.id}>
                                {bp.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* Button Style, Card Style & Section Spacing */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold mb-1">
                            Button Corners
                          </label>
                          <select
                            value={draft.buttonStyle}
                            onChange={(e) =>
                              updateDraft({
                                buttonStyle: e.target.value as 'rounded' | 'sharp' | 'soft-pill',
                              })
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3]"
                          >
                            <option value="rounded">Soft Rounded</option>
                            <option value="sharp">Editorial Sharp</option>
                            <option value="soft-pill">Pill Corners</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold mb-1">
                            Card Finish
                          </label>
                          <select
                            value={draft.cardStyle}
                            onChange={(e) =>
                              updateDraft({
                                cardStyle: e.target.value as 'elevated' | 'bordered' | 'soft-tinted',
                              })
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3]"
                          >
                            <option value="elevated">Soft Shadow Elevated</option>
                            <option value="bordered">Heritage Bordered</option>
                            <option value="soft-tinted">Soft Tinted Wash</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold mb-1">
                            Section Spacing
                          </label>
                          <select
                            value={draft.sectionSpacing}
                            onChange={(e) =>
                              updateDraft({
                                sectionSpacing: e.target.value as 'cozy' | 'balanced' | 'airy',
                              })
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3]"
                          >
                            <option value="cozy">Compact Cozy</option>
                            <option value="balanced">Balanced</option>
                            <option value="airy">Airy Editorial</option>
                          </select>
                        </div>
                      </div>

                      {/* Background Music Toggle */}
                      <div className="p-3 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] flex flex-wrap items-center justify-between gap-3">
                        <label className="flex items-center gap-2 font-semibold cursor-pointer">
                          <input
                            type="checkbox"
                            checked={draft.musicEnabled}
                            onChange={(e) => updateDraft({ musicEnabled: e.target.checked })}
                            className="rounded border-[#E4D5C3] text-[#782F40]"
                          />
                          <Music2 className="w-3.5 h-3.5 text-[#782F40]" />
                          <span>Consent-Based Ambient Music</span>
                        </label>
                        {draft.musicEnabled && (
                          <select
                            value={draft.musicTrackId}
                            onChange={(e) =>
                              updateDraft({ musicTrackId: e.target.value as WebsiteMusicTrackId })
                            }
                            className="px-2.5 py-1 rounded bg-white border border-[#E4D5C3]"
                          >
                            {WEBSITE_MUSIC_TRACKS.map((trk) => (
                              <option key={trk.id} value={trk.id}>
                                {trk.title}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>

                      {/* Section Reordering */}
                      <div className="space-y-2">
                        <div className="text-[11px] font-bold text-[#782F40]">
                          Reorder Sections (Applies to Classic Scroll &amp; Tile Sequence)
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-44 overflow-y-auto pr-1">
                          {draft.sections.map((sec, idx) => {
                            const meta = WEBSITE_SECTION_CATALOG.find((m) => m.id === sec.id);
                            return (
                              <div
                                key={sec.id}
                                className="px-2.5 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] flex items-center justify-between gap-2"
                              >
                                <span className="truncate font-medium">
                                  {idx + 1}. {meta?.label || sec.id}
                                </span>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => handleMoveSectionOrder(idx, -1)}
                                    disabled={idx === 0}
                                    className="p-0.5 disabled:opacity-30 cursor-pointer"
                                  >
                                    <ArrowUp className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleMoveSectionOrder(idx, 1)}
                                    disabled={idx === draft.sections.length - 1}
                                    className="p-0.5 disabled:opacity-30 cursor-pointer"
                                  >
                                    <ArrowDown className="w-3 h-3" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Privacy & Visibility Settings */}
                      <div className="space-y-2.5 pt-2 border-t border-[#E4D5C3]">
                        <div className="font-bold text-[#782F40]">
                          Website Visibility &amp; Privacy Controls
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          {[
                            { id: 'public' as WebsiteVisibilityType, title: 'Public', icon: Globe },
                            { id: 'unlisted' as WebsiteVisibilityType, title: 'Unlisted', icon: EyeOff },
                            { id: 'private' as WebsiteVisibilityType, title: 'Private', icon: Lock },
                          ].map(({ id, title, icon: Icon }) => (
                            <button
                              key={id}
                              type="button"
                              onClick={() => updateDraft({ visibility: id })}
                              className={`p-2 rounded-lg border flex items-center justify-center gap-1.5 font-semibold cursor-pointer ${
                                draft.visibility === id
                                  ? 'border-[#782F40] bg-[#782F40]/5 text-[#782F40]'
                                  : 'border-[#E4D5C3] bg-[#FAF7F2]'
                              }`}
                            >
                              <Icon className="w-3.5 h-3.5" />
                              <span>{title}</span>
                            </button>
                          ))}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {[
                            {
                              label: 'Hide venue publicly',
                              val: draft.hideVenue,
                              set: (v: boolean) => updateDraft({ hideVenue: v }),
                            },
                            {
                              label: 'Hide wishlist target amounts',
                              val: draft.hideTargetAmounts,
                              set: (v: boolean) => updateDraft({ hideTargetAmounts: v }),
                            },
                            {
                              label: 'Hide contribution progress bars',
                              val: draft.hideContributionProgress,
                              set: (v: boolean) => updateDraft({ hideContributionProgress: v }),
                            },
                            {
                              label: 'Hide contributor names publicly',
                              val: draft.hideContributorNamesPublicly,
                              set: (v: boolean) => updateDraft({ hideContributorNamesPublicly: v }),
                            },
                            {
                              label: 'Moderate guestbook before publish',
                              val: draft.guestbookModerationEnabled,
                              set: (v: boolean) => updateDraft({ guestbookModerationEnabled: v }),
                            },
                            {
                              label: 'Disable public digital guestbook',
                              val: draft.disableGuestbook,
                              set: (v: boolean) => updateDraft({ disableGuestbook: v }),
                            },
                          ].map((chk) => (
                            <label
                              key={chk.label}
                              className="flex items-center justify-between p-2 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] cursor-pointer"
                            >
                              <span>{chk.label}</span>
                              <input
                                type="checkbox"
                                checked={chk.val}
                                onChange={(e) => chk.set(e.target.checked)}
                                className="rounded border-[#E4D5C3] text-[#782F40]"
                              />
                            </label>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ============================================================ */}
            {/* STEP 4: ITINERARY & VENUE                                    */}
            {/* ============================================================ */}
            {currentStep === 4 && (
              <div className="space-y-5">
                <div className="border-b border-[#E4D5C3] pb-3">
                  <h1 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                    4. Itinerary &amp; Venue
                  </h1>
                  <p className="text-xs text-[#262626]/70">
                    Editing ceremonies opens Itinerary in the live preview; editing venue opens Location &amp; Directions.
                  </p>
                </div>

                {/* Ceremonies / Itinerary Expandable Cards */}
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => dispatchPreviewCommand('open_section', 'schedule')}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#782F40] hover:underline cursor-pointer"
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      <span>Ceremonies &amp; Schedule ({draft.events.length})</span>
                    </button>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          updateDraft({
                            events: buildEventsFromProfile(
                              draft.celebrationCategory,
                              draft.weddingDate,
                              draft.venue
                            ),
                          });
                          dispatchPreviewCommand('open_section', 'schedule');
                        }}
                        className="text-[11px] font-semibold text-[#262626]/70 hover:text-[#782F40] cursor-pointer"
                      >
                        Restore Defaults
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowAddEventForm((v) => !v);
                          dispatchPreviewCommand('open_section', 'schedule');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#782F40] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Ceremony</span>
                      </button>
                    </div>
                  </div>

                  {showAddEventForm && (
                    <form
                      onSubmit={handleAddEvent}
                      className="p-4 rounded-xl bg-[#FAF7F2] border border-[#B89A5E] space-y-3"
                    >
                      <div className="flex flex-wrap gap-1.5">
                        {activeProfile.eventPresets.map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() =>
                              setNewEvtTitle(preset === 'Custom event' ? '' : preset)
                            }
                            className="px-2 py-0.5 rounded bg-white border border-[#E4D5C3] text-[11px] font-semibold text-[#782F40] cursor-pointer"
                          >
                            + {preset}
                          </button>
                        ))}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <input
                          type="text"
                          required
                          value={newEvtTitle}
                          onChange={(e) => setNewEvtTitle(e.target.value)}
                          placeholder="Ceremony Title *"
                          className="px-3 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                        />
                        <input
                          type="text"
                          value={newEvtDate}
                          onChange={(e) => setNewEvtDate(e.target.value)}
                          placeholder="Date"
                          className="px-3 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                        />
                        <input
                          type="text"
                          value={newEvtTime}
                          onChange={(e) => setNewEvtTime(e.target.value)}
                          placeholder="Time / Muhurat"
                          className="px-3 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                        />
                        <input
                          type="text"
                          value={newEvtDressCode}
                          onChange={(e) => setNewEvtDressCode(e.target.value)}
                          placeholder="Dress Code"
                          className="px-3 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                        />
                      </div>
                      <textarea
                        rows={2}
                        value={newEvtDescription}
                        onChange={(e) => setNewEvtDescription(e.target.value)}
                        placeholder="Notes for guests..."
                        className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setShowAddEventForm(false)}
                          className="px-3 py-1.5 rounded-lg border border-[#E4D5C3] bg-white text-xs font-semibold cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="px-4 py-1.5 rounded-lg bg-[#782F40] text-white text-xs font-semibold cursor-pointer"
                        >
                          Save Ceremony
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="space-y-2.5">
                    {draft.events.map((ev, idx) => {
                      const isExpanded = expandedEventId === ev.id;
                      return (
                        <div
                          key={ev.id}
                          className="rounded-xl border border-[#E4D5C3] bg-[#FAF7F2] overflow-hidden"
                        >
                          <div className="px-3.5 py-2.5 flex items-center justify-between gap-2 bg-white">
                            <button
                              type="button"
                              onClick={() => {
                                setExpandedEventId(isExpanded ? null : ev.id);
                                dispatchPreviewCommand('open_section', 'schedule');
                              }}
                              className="flex-1 text-left min-w-0 cursor-pointer"
                            >
                              <div className="text-xs font-bold text-[#262626] truncate">
                                0{idx + 1}. {ev.title}
                              </div>
                              <div className="text-[11px] text-[#262626]/65 truncate">
                                {ev.date} · {ev.time}
                              </div>
                            </button>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleMoveEvent(idx, -1)}
                                disabled={idx === 0}
                                className="p-1 text-[#262626]/60 hover:text-[#782F40] disabled:opacity-30 cursor-pointer"
                                title="Move ceremony up"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMoveEvent(idx, 1)}
                                disabled={idx === draft.events.length - 1}
                                className="p-1 text-[#262626]/60 hover:text-[#782F40] disabled:opacity-30 cursor-pointer"
                                title="Move ceremony down"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setExpandedEventId(isExpanded ? null : ev.id);
                                  dispatchPreviewCommand('open_section', 'schedule');
                                }}
                                className="p-1 text-[#782F40] cursor-pointer"
                                title="Edit ceremony"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  updateDraft((prev) => ({
                                    ...prev,
                                    events: prev.events.filter((item) => item.id !== ev.id),
                                  }))
                                }
                                className="p-1 text-[#262626]/50 hover:text-red-700 cursor-pointer"
                                title="Delete ceremony"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {isExpanded && (
                            <div className="p-3.5 border-t border-[#E4D5C3] space-y-2.5">
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                <div>
                                  <label className="block text-[10px] font-semibold mb-0.5">
                                    Title
                                  </label>
                                  <input
                                    type="text"
                                    value={ev.title}
                                    onFocus={() => dispatchPreviewCommand('open_section', 'schedule')}
                                    onChange={(e) =>
                                      handleUpdateEventField(ev.id, 'title', e.target.value)
                                    }
                                    className="w-full px-2.5 py-1.5 rounded bg-white border border-[#E4D5C3] text-xs"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[10px] font-semibold mb-0.5">
                                    Date
                                  </label>
                                  <input
                                    type="text"
                                    value={ev.date}
                                    onFocus={() => dispatchPreviewCommand('open_section', 'schedule')}
                                    onChange={(e) =>
                                      handleUpdateEventField(ev.id, 'date', e.target.value)
                                    }
                                    className="w-full px-2.5 py-1.5 rounded bg-white border border-[#E4D5C3] text-xs"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[10px] font-semibold mb-0.5">
                                    Time
                                  </label>
                                  <input
                                    type="text"
                                    value={ev.time}
                                    onFocus={() => dispatchPreviewCommand('open_section', 'schedule')}
                                    onChange={(e) =>
                                      handleUpdateEventField(ev.id, 'time', e.target.value)
                                    }
                                    className="w-full px-2.5 py-1.5 rounded bg-white border border-[#E4D5C3] text-xs"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[10px] font-semibold mb-0.5">
                                    Event Venue / Hall
                                  </label>
                                  <input
                                    type="text"
                                    value={ev.venue}
                                    onFocus={() => dispatchPreviewCommand('open_section', 'schedule')}
                                    onChange={(e) =>
                                      handleUpdateEventField(ev.id, 'venue', e.target.value)
                                    }
                                    className="w-full px-2.5 py-1.5 rounded bg-white border border-[#E4D5C3] text-xs"
                                  />
                                </div>
                              </div>
                              <div>
                                <label className="block text-[10px] font-semibold mb-0.5">
                                  Description
                                </label>
                                <textarea
                                  rows={2}
                                  value={ev.description}
                                  onFocus={() => dispatchPreviewCommand('open_section', 'schedule')}
                                  onChange={(e) =>
                                    handleUpdateEventField(ev.id, 'description', e.target.value)
                                  }
                                  className="w-full px-2.5 py-1.5 rounded bg-white border border-[#E4D5C3] text-xs"
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Primary Venue, Location & Map Link */}
                <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-3">
                  <button
                    type="button"
                    onClick={() => dispatchPreviewCommand('open_section', 'venue')}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#782F40] hover:underline cursor-pointer"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    <span>Primary Venue &amp; Directions</span>
                  </button>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#262626] mb-1">
                        {activeProfile.venueLabel}
                      </label>
                      <input
                        type="text"
                        value={draft.venue}
                        onFocus={() => dispatchPreviewCommand('open_section', 'venue')}
                        onChange={(e) => updateDraft({ venue: e.target.value })}
                        placeholder="e.g. Umaid Bhawan Gardens, Jodhpur"
                        className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#262626] mb-1">
                        Map Search / Landmark Query
                      </label>
                      <input
                        type="text"
                        value={draft.venueMapQuery}
                        onFocus={() => dispatchPreviewCommand('open_section', 'venue')}
                        onChange={(e) => updateDraft({ venueMapQuery: e.target.value })}
                        placeholder="Search query for Open Venue in Maps button"
                        className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold text-[#262626] mb-1">
                        Directions, Parking &amp; Hospitality Note
                      </label>
                      <input
                        type="text"
                        value={draft.venueDirectionsNote}
                        onFocus={() => dispatchPreviewCommand('open_section', 'venue')}
                        onChange={(e) => updateDraft({ venueDirectionsNote: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ============================================================ */}
            {/* STEP 5: GIFT WISHLIST                                        */}
            {/* ============================================================ */}
            {currentStep === 5 && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4D5C3] pb-3">
                  <div>
                    <h1 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                      5. Gift Wishlist (0% Commission)
                    </h1>
                    <p className="text-xs text-[#262626]/70">
                      Wishlist items appear prominently on your main celebration website below Block A.
                    </p>
                  </div>
                  <label className="px-3 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] flex items-center gap-2 text-xs font-bold text-[#782F40] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.wishlistEnabled}
                      onChange={(e) => {
                        updateDraft({ wishlistEnabled: e.target.checked });
                        dispatchPreviewCommand('scroll_to_wishlist');
                      }}
                      className="rounded border-[#E4D5C3] text-[#782F40]"
                    />
                    <span>Show Wishlist on Website</span>
                  </label>
                </div>

                {/* Wishlist Appearance & Minimal Collection Settings */}
                <WishlistAppearanceControls
                  value={draft.wishlistAppearance}
                  onChange={(nextAppearance) => {
                    updateDraft({ wishlistAppearance: nextAppearance });
                    dispatchPreviewCommand('scroll_to_wishlist');
                  }}
                  hideTargetAmountsPrivacy={draft.hideTargetAmounts}
                  onToggleHideTargetAmountsPrivacy={(hide) =>
                    updateDraft({ hideTargetAmounts: hide })
                  }
                />

                {/* Add Gift Item Form */}
                <form
                  onSubmit={handleAddGoalInWizard}
                  className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#782F40] inline-flex items-center gap-1.5">
                      <Gift className="w-3.5 h-3.5" />
                      <span>Add Wishlist Gift Item</span>
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft({
                          wishlistGoals: buildStarterWishlistFromProfile(activeProfile, 1),
                        })
                      }
                      className="text-[11px] font-semibold text-[#782F40] hover:underline cursor-pointer"
                    >
                      Restore Starter Goals
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div className="sm:col-span-2">
                      <input
                        type="text"
                        required
                        value={newGoalTitle}
                        onChange={(e) => setNewGoalTitle(e.target.value)}
                        placeholder="Gift Title (e.g. Honeymoon in Udaipur) *"
                        className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                      />
                    </div>
                    <div>
                      <input
                        type="number"
                        min={1000}
                        max={10000000}
                        value={newGoalTarget}
                        onChange={(e) => setNewGoalTarget(Number(e.target.value) || 25000)}
                        placeholder="Target INR"
                        className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs tabular-nums"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <select
                      value={newGoalCategory}
                      onChange={(e) => setNewGoalCategory(e.target.value)}
                      className="px-3 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                    >
                      {WISHLIST_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                    <input
                      type="url"
                      value={newGoalExternalUrl}
                      onChange={(e) => setNewGoalExternalUrl(e.target.value)}
                      placeholder="Optional Product Reference URL (https://...)"
                      className="px-3 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={newGoalDescription}
                      onChange={(e) => setNewGoalDescription(e.target.value)}
                      placeholder="Short note telling guests why this dream matters..."
                      className="flex-1 min-w-[180px] px-3 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                    />
                    <label className="px-3 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5">
                      <Upload className="w-3.5 h-3.5 text-[#782F40]" />
                      <span>{newGoalImageUrl ? 'Photo Ready ✓' : 'Item Photo'}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        disabled={uploadingImage}
                        onChange={(e) => handleImageFileUpload(e, 'wishlist-new')}
                      />
                    </label>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Item</span>
                    </button>
                  </div>
                </form>

                {/* Active Wishlist Cards */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-bold text-[#262626]">
                    <span>Active Wishlist Items ({draft.wishlistGoals.length})</span>
                    {wishlistCapLimit > 0 && wishlistCapLimit < 999 && (
                      <span className="text-[11px] font-medium text-[#262626]/65">
                        {hostEntitlements.planName} publish allowance: {wishlistCapLimit} items
                      </span>
                    )}
                  </div>

                  {draft.wishlistGoals.length === 0 ? (
                    <div className="p-5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] text-xs text-[#262626]/70">
                      No wishlist items added yet. Direct Shagun remains available once your Secure QR Lock is verified.
                    </div>
                  ) : (
                    draft.wishlistGoals.map((goal, idx) => {
                      const isEditing = editingGoalId === goal.id;
                      const hasConfirmedFunds = (goal.raisedAmount || 0) > 0;
                      return (
                        <div
                          key={goal.id}
                          className="rounded-xl border border-[#E4D5C3] bg-white overflow-hidden"
                        >
                          <div className="p-3 flex items-center gap-3">
                            <img
                              src={goal.image}
                              alt={goal.title}
                              className="w-16 h-14 rounded-lg object-cover border border-[#E4D5C3] shrink-0"
                            />
                            <div className="flex-1 min-w-0">
                              <div className="text-[10px] font-bold text-[#782F40]">
                                {goal.category}
                              </div>
                              <div className="text-xs sm:text-sm font-bold text-[#262626] truncate">
                                {goal.title}
                              </div>
                              <div className="text-[11px] font-semibold text-[#782F40] tabular-nums">
                                Target: ₹{formatInr(goal.targetAmount)}
                                {hasConfirmedFunds &&
                                  ` · ₹${formatInr(goal.raisedAmount)} raised`}
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleMoveGoal(idx, -1)}
                                disabled={idx === 0}
                                className="p-1 text-[#262626]/60 hover:text-[#782F40] disabled:opacity-30 cursor-pointer"
                                title="Move up"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMoveGoal(idx, 1)}
                                disabled={idx === draft.wishlistGoals.length - 1}
                                className="p-1 text-[#262626]/60 hover:text-[#782F40] disabled:opacity-30 cursor-pointer"
                                title="Move down"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setEditingGoalId(isEditing ? null : goal.id)
                                }
                                className="p-1 text-[#782F40] cursor-pointer"
                                title="Edit wishlist item"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={hasConfirmedFunds}
                                title={
                                  hasConfirmedFunds
                                    ? 'Items with confirmed contributions cannot be deleted'
                                    : 'Remove goal'
                                }
                                onClick={() =>
                                  updateDraft((prev) => ({
                                    ...prev,
                                    wishlistGoals: prev.wishlistGoals.filter(
                                      (g) => g.id !== goal.id
                                    ),
                                  }))
                                }
                                className="p-1 text-[#262626]/50 hover:text-red-700 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {isEditing && (
                            <div className="p-3 bg-[#FAF7F2] border-t border-[#E4D5C3] space-y-2.5 text-xs">
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                <input
                                  type="text"
                                  value={goal.title}
                                  onChange={(e) =>
                                    updateDraft((prev) => ({
                                      ...prev,
                                      wishlistGoals: prev.wishlistGoals.map((g) =>
                                        g.id === goal.id ? { ...g, title: e.target.value } : g
                                      ),
                                    }))
                                  }
                                  className="px-2.5 py-1.5 rounded bg-white border border-[#E4D5C3]"
                                />
                                <input
                                  type="number"
                                  min={1000}
                                  value={goal.targetAmount}
                                  onChange={(e) =>
                                    updateDraft((prev) => ({
                                      ...prev,
                                      wishlistGoals: prev.wishlistGoals.map((g) =>
                                        g.id === goal.id
                                          ? {
                                              ...g,
                                              targetAmount: Math.max(
                                                1000,
                                                Number(e.target.value) || 1000
                                              ),
                                            }
                                          : g
                                      ),
                                    }))
                                  }
                                  className="px-2.5 py-1.5 rounded bg-white border border-[#E4D5C3] tabular-nums"
                                />
                              </div>
                              <textarea
                                rows={2}
                                value={goal.description}
                                onChange={(e) =>
                                  updateDraft((prev) => ({
                                    ...prev,
                                    wishlistGoals: prev.wishlistGoals.map((g) =>
                                      g.id === goal.id ? { ...g, description: e.target.value } : g
                                    ),
                                  }))
                                }
                                className="w-full px-2.5 py-1.5 rounded bg-white border border-[#E4D5C3]"
                              />
                              <div className="flex items-center justify-between gap-2">
                                <label className="px-2.5 py-1 rounded bg-white border border-[#E4D5C3] text-[11px] font-semibold cursor-pointer inline-flex items-center gap-1">
                                  <Upload className="w-3 h-3 text-[#782F40]" />
                                  <span>Change Product Photo</span>
                                  <input
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    className="hidden"
                                    onChange={(e) =>
                                      handleImageFileUpload(e, `wishlist-edit:${goal.id}`)
                                    }
                                  />
                                </label>
                                <button
                                  type="button"
                                  onClick={() => setEditingGoalId(null)}
                                  className="px-3 py-1 rounded bg-[#782F40] text-white text-[11px] font-semibold cursor-pointer"
                                >
                                  Done
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* ============================================================ */}
            {/* STEP 6: PREVIEW & PUBLISH (READINESS CHECKLIST & CREDITS)    */}
            {/* ============================================================ */}
            {currentStep === 6 && (
              <div className="space-y-5">
                <div className="border-b border-[#E4D5C3] pb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h1 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                      6. Preview &amp; Publish
                    </h1>
                    <p className="text-xs text-[#262626]/70">
                      Review your Website Readiness Checklist before saving privately or publishing live.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleOpenFullScreenPreview}
                    className="px-3 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#E4D5C3] hover:border-[#782F40] text-xs font-semibold text-[#782F40] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Preview Website</span>
                  </button>
                </div>

                {/* Website Readiness Checklist */}
                <div className="rounded-xl border border-[#E4D5C3] bg-[#FAF7F2] p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-bold text-[#782F40]">
                    <span>Website Readiness Checklist</span>
                    <span className="tabular-nums">
                      {readiness.readyCount} / {readiness.items.length} Ready
                    </span>
                  </div>

                  <div className="divide-y divide-[#E4D5C3]/70 bg-white rounded-xl border border-[#E4D5C3]">
                    {readiness.items.map((item) => (
                      <div
                        key={item.id}
                        className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          {item.status === 'ready' ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                          ) : item.status === 'upgrade_required' ? (
                            <Sparkles className="w-4 h-4 text-[#9C6A2C] shrink-0 mt-0.5" />
                          ) : (
                            <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                          )}
                          <div className="min-w-0">
                            <div className="font-bold text-[#262626]">{item.label}</div>
                            <div className="text-[11px] text-[#262626]/70">{item.detail}</div>
                          </div>
                        </div>
                        {item.jumpStep < 6 && (
                          <button
                            type="button"
                            onClick={() => goToStep(item.jumpStep)}
                            className="px-2.5 py-1 rounded border border-[#E4D5C3] bg-[#FAF7F2] hover:border-[#782F40] text-[11px] font-semibold text-[#782F40] cursor-pointer shrink-0"
                          >
                            Edit
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Publication Action Card */}
                <div className="p-5 rounded-2xl bg-[#262626] text-[#FAF7F2] space-y-4">
                  <div className="space-y-1">
                    <div className="text-[11px] font-semibold text-[#B89A5E]">
                      Free to Design · Pay to Publish · 0% ShagunShri Gift Commission
                    </div>
                    <h2 className="font-serif-luxury text-2xl font-bold text-white">
                      {activeAccountUsageSummary.celebrationsRemaining > 0
                        ? `${activeAccountUsageSummary.celebrationsRemaining} Website Publication Credit Ready`
                        : 'Shubh Free Preview (0 Credits)'}
                    </h2>
                    <p className="text-xs text-[#FAF7F2]/75 leading-relaxed">
                      {activeAccountUsageSummary.celebrationsRemaining > 0
                        ? 'Publishing uses 1 Website Publication Credit. All future edits, theme switches, and updates stay 100% free.'
                        : 'Save a private draft anytime for free, or upgrade cleanly from ₹499 one-time to publish live with your current design preserved.'}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={() => handlePublishNewWedding(false)}
                      className="flex-1 min-w-[200px] py-3 px-4 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs sm:text-sm font-semibold cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap"
                    >
                      <Sparkles className="w-4 h-4 text-[#E4D5C3]" />
                      <span>
                        {activeAccountUsageSummary.celebrationsRemaining > 0
                          ? `Publish Website (/${urlPrefix}/${slugValidation.normalizedSlug})`
                          : `Upgrade & Publish (/${urlPrefix}/${slugValidation.normalizedSlug})`}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={handleOpenFullScreenPreview}
                      className="py-3 px-4 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Eye className="w-4 h-4 text-[#B89A5E]" />
                      <span>Preview Website</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handlePublishNewWedding(true)}
                      className="py-3 px-4 rounded-lg bg-white/10 hover:bg-white/15 text-[#FAF7F2] text-xs font-semibold cursor-pointer whitespace-nowrap"
                    >
                      Save Draft Privately
                    </button>

                    <button
                      type="button"
                      onClick={() => goToStep(1)}
                      className="py-3 px-4 rounded-lg border border-white/20 hover:bg-white/10 text-[#FAF7F2] text-xs font-semibold cursor-pointer whitespace-nowrap"
                    >
                      Edit Details
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Sticky Bottom Navigation Toolbar */}
          <div className="px-4 sm:px-6 py-3 bg-[#FAF7F2] border-t border-[#E4D5C3] flex items-center justify-between gap-2 shrink-0">
            <button
              type="button"
              onClick={() => goToStep(currentStep - 1)}
              disabled={currentStep === 1}
              className={`px-3.5 py-2 rounded-lg border border-[#E4D5C3] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap ${
                currentStep === 1
                  ? 'opacity-40 cursor-not-allowed text-[#262626]/50 bg-white'
                  : 'bg-white hover:bg-[#E4D5C3]/35 text-[#262626] cursor-pointer'
              }`}
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleOpenFullScreenPreview}
                data-testid="wizard-bottom-preview-website-btn"
                className="px-3.5 py-2 rounded-lg bg-white hover:bg-[#FAF7F2] text-[#782F40] border border-[#782F40]/35 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Eye className="w-3.5 h-3.5 text-[#782F40]" />
                <span>Preview Website</span>
              </button>

              {currentStep < 6 ? (
                <button
                  type="button"
                  onClick={() => goToStep(currentStep + 1)}
                  className="px-4 sm:px-5 py-2 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <span>Continue</span>
                  <ArrowRight className="w-4 h-4 text-[#E4D5C3]" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handlePublishNewWedding(false)}
                  className="px-4 sm:px-5 py-2 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Sparkles className="w-4 h-4 text-[#E4D5C3]" />
                  <span>
                    {activeAccountUsageSummary.celebrationsRemaining > 0
                      ? 'Publish Website'
                      : 'Upgrade & Publish'}
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT PANEL: 45% PERMANENT LIVE WEBSITE PREVIEW (Desktop lg+) */}
        <aside
          data-studio-panel="live-preview"
          className="hidden lg:flex lg:w-[45%] flex-col h-full min-h-0"
        >
          <StudioLivePreviewPane
            previewData={previewWeddingData}
            device={previewDevice}
            onChangeDevice={setPreviewDevice}
            isExpandedModal={false}
            onToggleExpand={handleOpenFullScreenPreview}
            studioCommand={studioCommand}
            onStudioSectionSelect={handlePreviewSectionClicked}
            themeName={activeThemeSpec.name}
            urlSlugDisplay={`shagunshri.in/${urlPrefix}/${slugValidation.normalizedSlug}`}
          />
        </aside>
      </div>

      {/* FULL-SCREEN WEBSITE PREVIEW OVERLAY */}
      <FullScreenWebsitePreviewModal
        isOpen={isDesktopPreviewExpanded || isMobilePreviewOpen}
        onClose={handleCloseFullScreenPreview}
        previewData={previewWeddingData}
        device={previewDevice}
        onChangeDevice={setPreviewDevice}
        studioCommand={studioCommand}
        previewModeLabel="Private Draft Preview"
      />

      {/* UNSAVED CHANGES CONFIRMATION PROMPT */}
      {leaveConfirmTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Save draft before leaving"
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
        >
          <div className="bg-white border border-[#E4D5C3] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="font-serif-luxury text-2xl font-bold text-[#262626]">
              Save Your Website Draft Before Leaving?
            </h3>
            <p className="text-xs text-[#262626]/75 leading-relaxed">
              You have unsaved edits in your website studio. Save your progress locally to resume seamlessly anytime, or discard unsaved changes.
            </p>
            <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setLeaveConfirmTarget(null)}
                className="px-3.5 py-2 rounded-lg border border-[#E4D5C3] text-xs font-semibold text-[#262626] cursor-pointer"
              >
                Keep Editing
              </button>
              <button
                type="button"
                onClick={() => {
                  const dest = leaveConfirmTarget;
                  setLeaveConfirmTarget(null);
                  setIsDirty(false);
                  if (dest === 'dashboard' && onOpenDashboard) onOpenDashboard();
                  else if (dest === 'home' && onBackHome) onBackHome();
                }}
                className="px-3.5 py-2 rounded-lg border border-red-200 bg-red-50 text-xs font-semibold text-red-800 cursor-pointer"
              >
                Discard &amp; Leave
              </button>
              <button
                type="button"
                onClick={() => {
                  const dest = leaveConfirmTarget;
                  persistLocalDraft(currentStep, draft);
                  setIsDirty(false);
                  setLeaveConfirmTarget(null);
                  if (dest === 'dashboard' && onOpenDashboard) onOpenDashboard();
                  else if (dest === 'home' && onBackHome) onBackHome();
                }}
                className="px-4 py-2 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold cursor-pointer"
              >
                Save Draft &amp; Continue
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SHUBH FREE PREVIEW UPGRADE MODAL (Preserves Draft Until Published) */}
      {upgradePublishTarget && (
        <UpgradeToPublishModal
          isOpen={true}
          wedding={upgradePublishTarget}
          reasonMessage={upgradeReason}
          onClose={() => {
            setUpgradePublishTarget(null);
            setStatusFeedback(
              'Your design draft has been preserved cleanly. Publish anytime once you activate a plan.'
            );
          }}
          onPublished={(published) => {
            const target = published || upgradePublishTarget;
            localStorage.removeItem(WIZARD_DRAFT_STORAGE_KEY);
            setIsDirty(false);
            setUpgradePublishTarget(null);
            setPublishedTenant(target);
          }}
        />
      )}
      {/* TEMPLATE SWITCHING CONFIRMATION PROMPT */}
      {renderTemplateSwitchModal()}
    </div>
  );
};
