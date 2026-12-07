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
  X,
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
  WeddingEventItem,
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
  resolveWebsiteThemeSpec,
  type WebsiteBackgroundPresetId,
  type WebsiteThemeExtendedSpec,
} from '../data/websiteThemes';
import {
  ALL_WEBSITE_DESIGN_PRESETS,
  resolveWebsiteDesignPresetSpec,
  type WebsiteCompositionType,
  type WebsiteDesignPresetSpec,
} from '../data/websiteDesignPresets';
import { WebsiteDesignThumbnail } from './studio/WebsiteDesignThumbnail';
import { WEBSITE_SECTION_CATALOG } from '../utils/websiteStudioEngine';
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
import type { DemoWeddingStudioCommand } from './DemoWeddingView';
import {
  StudioLivePreviewPane,
  type StudioPreviewDevice,
} from './studio/StudioLivePreviewPane';
import { useAutomaticPreviewDevice } from '../utils/previewDeviceDetection';
import { CompactColourThemeSelector } from './studio/CompactColourThemeSelector';
import { FullScreenWebsitePreviewModal } from './studio/FullScreenWebsitePreviewModal';
import { WishlistAppearanceControls } from './studio/WishlistAppearanceControls';
import { resolveHeroDesignSpec } from '../data/heroDesigns';
import { normalizeWebsiteIdentityConfig } from '../utils/celebrationBrandingEngine';
import {
  WizardStudioDraft,
  DEFAULT_HERO_TRANSFORM,
  WIZARD_DRAFT_STORAGE_KEY,
  buildEventsFromProfile,
  buildInitialWizardDraft,
  convertWizardDraftToPreviewWeddingData,
  evaluateStudioReadiness,
} from '../utils/studioWizardModel';
import {
  DEFAULT_CREATIVE_STUDIO_CONFIG,
  hasManualCustomisations,
  normalizeCreativeStudioConfig,
} from '../utils/creativeStudioEngine';
import {
  evaluateDesignThemeCompatibility,
  isThemeCompatibleWithPreset,
} from '../utils/designThemeCompatibility';

interface CreateWeddingViewProps {
  demoData: DemoWeddingData;
  initialCategory?: CelebrationCategorySlug;
  onUpdateDemoWedding?: (updated: Partial<DemoWeddingData>) => void;
  onAddCustomGoal?: (goal: WishlistGoal) => void;
  onViewLiveDemo: (slug?: string) => void;
  onOpenDashboard?: () => void;
  onBackHome?: () => void;
}

type DraftSaveStatus = 'saved' | 'unsaved' | 'saving' | 'error';

const WIZARD_STEPS = [
  { step: 1, title: 'Celebration Details', short: 'Details' },
  { step: 2, title: 'Design & Theme', short: 'Design & Theme' },
  { step: 3, title: 'Personalise Website', short: 'Personalise' },
  { step: 4, title: 'Itinerary & Venue', short: 'Itinerary' },
  { step: 5, title: 'Gift Wishlist', short: 'Wishlist' },
  { step: 6, title: 'Preview & Publish', short: 'Publish' },
] as const;

const MAX_UNDO_HISTORY = 35;

export const CreateWeddingView: React.FC<CreateWeddingViewProps> = ({
  initialCategory,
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
    setActiveWeddingById,
  } = useTenant();

  const [currentStep, setCurrentStep] = useState<number>(1);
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

  // Preview Toolbar & Responsive Overlay State (automatic device detection + manual override)
  const {
    previewDevice,
    isAutoDeviceMode,
    detectedDevice,
    setPreviewDevice,
    resetToAutoDeviceView,
  } = useAutomaticPreviewDevice(true);
  const [isDesktopPreviewExpanded, setIsDesktopPreviewExpanded] = useState<boolean>(false);
  const [isMobilePreviewOpen, setIsMobilePreviewOpen] = useState<boolean>(false);
  const [studioCommand, setStudioCommand] = useState<DemoWeddingStudioCommand | null>(null);

  // Step 1 UI helper state
  const [showWorkspaceSwitcher, setShowWorkspaceSwitcher] = useState<boolean>(false);
  const [coverUrlInput, setCoverUrlInput] = useState<string>('');
  const [uploadingImage, setUploadingImage] = useState<boolean>(false);
  const [mediaNotice, setMediaNotice] = useState<string | null>(null);

  // Step 2 UI filters & incremental pagination
  const [designCollectionFilter, setDesignCollectionFilter] = useState<
    'all' | 'royal_traditional' | 'editorial_minimal' | 'visual_story'
  >('all');
  const [designPresetFilter, setDesignPresetFilter] = useState<
    'all' | 'unlocked' | MembershipTierSlug
  >('all');
  const [visibleDesignCount, setVisibleDesignCount] = useState<number>(12);

  // Step 3 UI state
  const [showPrivacySettings, setShowPrivacySettings] = useState<boolean>(false);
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
  const [pendingDesignPreset, setPendingDesignPreset] =
    useState<WebsiteDesignPresetSpec | null>(null);
  const [pendingDesignCompatibility, setPendingDesignCompatibility] = useState<{
    preset: WebsiteDesignPresetSpec;
    reason: string;
    recommendedCompatibleTheme: WebsiteThemeExtendedSpec;
  } | null>(null);
  const [pendingThemeCompatibility, setPendingThemeCompatibility] = useState<{
    theme: WebsiteThemeExtendedSpec;
    reason: string;
    recommendedCompatibleDesign: WebsiteDesignPresetSpec;
  } | null>(null);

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
          heroPhotoAspectRatio: parsed.heroPhotoAspectRatio ?? base.heroPhotoAspectRatio,
          heroCtaEnabled:
            parsed.heroCtaEnabled !== undefined
              ? Boolean(parsed.heroCtaEnabled)
              : base.heroCtaEnabled,
          heroQuickTilesEnabled:
            parsed.heroQuickTilesEnabled !== undefined
              ? Boolean(parsed.heroQuickTilesEnabled)
              : base.heroQuickTilesEnabled,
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
        const presetSpec = resolveWebsiteDesignPresetSpec(merged.designPresetId);
        const normalizedDraft: WizardStudioDraft = {
          ...merged,
          designPresetId: presetSpec.id,
          compositionType: presetSpec.compositionType,
          websiteLayout: presetSpec.websiteLayout,
          heroDesignId: presetSpec.heroDesignId,
          heroPhotoFrameId: presetSpec.heroPhotoFrameId,
          heroDividerId: presetSpec.heroDividerId,
          heroPhotoPlacement: presetSpec.heroPhotoPlacement,
          heroDecorIntensity: presetSpec.heroDecorIntensity,
          heroImageWidthMode: presetSpec.heroImageWidthMode,
          heroPhotoAspectRatio: presetSpec.heroPhotoAspectRatio || '4:3',
          heroCtaEnabled: presetSpec.heroCtaEnabled ?? true,
          heroQuickTilesEnabled: Boolean(presetSpec.heroQuickTilesEnabled),
          fontPairing: presetSpec.fontPairing,
          fontScale: presetSpec.fontScale,
          coverLayout: presetSpec.coverLayout as CoverLayoutStyle,
          buttonStyle:
            presetSpec.buttonStyle === 'pill' ? 'soft-pill' : presetSpec.buttonStyle,
          cardStyle:
            presetSpec.cardStyle === 'heritage-border'
              ? 'bordered'
              : presetSpec.cardStyle === 'minimal-flat'
              ? 'soft-tinted'
              : 'elevated',
          sectionSpacing:
            presetSpec.sectionSpacing === 'compact' ? 'cozy' : presetSpec.sectionSpacing,
          navStyle: presetSpec.navStyle,
          countdownStyle: presetSpec.countdownStyle,
          footerVariant: presetSpec.footerVariant,
          backgroundStyleType: presetSpec.backgroundConfig.styleType || 'solid',
          backgroundPresetId: presetSpec.backgroundConfig.presetId || 'clean-ivory',
          backgroundGradientCss: presetSpec.backgroundConfig.gradientCss,
          backgroundPatternScalePct: presetSpec.backgroundConfig.patternScalePct ?? 100,
          backgroundOpacityPct: presetSpec.backgroundConfig.opacityPct ?? 100,
          heroImage:
            merged.heroImage === SHAGUNLY_IMAGES.heroWedding &&
            merged.coupleImage === SHAGUNLY_IMAGES.demoCouple
              ? SHAGUNLY_IMAGES.demoCouple
              : merged.heroImage || SHAGUNLY_IMAGES.demoCouple,
        };
        setDraft(normalizedDraft);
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
  }, [initialCategory]);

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
    return resolveWebsiteThemeSpec(draft.selectedThemeId, ALL_WEBSITE_THEMES);
  }, [draft.selectedThemeId]);

  const activeDesignPresetSpec: WebsiteDesignPresetSpec = useMemo(() => {
    return resolveWebsiteDesignPresetSpec(
      draft.designPresetId || draft.creativeStudio?.designPresetId
    );
  }, [draft.designPresetId, draft.creativeStudio?.designPresetId]);

  const recommendedThemeForActiveDesign: WebsiteThemeExtendedSpec = useMemo(() => {
    return resolveWebsiteThemeSpec(
      activeDesignPresetSpec.recommendedThemeId,
      ALL_WEBSITE_THEMES
    );
  }, [activeDesignPresetSpec.recommendedThemeId]);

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

  const filteredDesignPresets = useMemo(() => {
    const matchesCollection = (comp: WebsiteCompositionType): boolean => {
      if (designCollectionFilter === 'all') return true;
      if (designCollectionFilter === 'royal_traditional') {
        return (
          comp === 'centered-invitation' ||
          comp === 'royal-architectural' ||
          comp === 'traditional-decorative'
        );
      }
      if (designCollectionFilter === 'editorial_minimal') {
        return (
          comp === 'editorial-magazine' ||
          comp === 'minimal-typography' ||
          comp === 'split-screen' ||
          comp === 'asymmetric-content'
        );
      }
      return (
        comp === 'full-width-cinematic' ||
        comp === 'multi-photo-collage' ||
        comp === 'gallery-first' ||
        comp === 'timeline-celebration' ||
        comp === 'modular-card'
      );
    };

    const tierOrderMap: Record<MembershipTierSlug, number> = {
      shubh: 1,
      samriddhi: 2,
      saubhagya: 3,
      utsav: 4,
      maharaja: 5,
      rajsi: 6,
      shahi: 7,
    };

    return ALL_WEBSITE_DESIGN_PRESETS.filter((preset) => {
      if (!matchesCollection(preset.compositionType)) return false;
      if (designPresetFilter === 'all') return true;
      if (designPresetFilter === 'unlocked') {
        return preset.minTierOrder <= hostEntitlements.tierOrder;
      }
      const targetOrder = tierOrderMap[designPresetFilter] || 7;
      return preset.minTierOrder <= targetOrder;
    });
  }, [designCollectionFilter, designPresetFilter, hostEntitlements.tierOrder]);

  useEffect(() => {
    setVisibleDesignCount(12);
  }, [designCollectionFilter, designPresetFilter]);

  const paginatedDesignPresets = useMemo(
    () => filteredDesignPresets.slice(0, visibleDesignCount),
    [filteredDesignPresets, visibleDesignCount]
  );

  const displayHonorees = formatHonoreeDisplayNames(
    draft.partnerOne.trim() || 'Your Celebration',
    draft.partnerTwo.trim(),
    draft.celebrationCategory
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
    keepCustomisations = true
  ) => {
    updateDraft((prev) => ({
      ...prev,
      selectedThemeId: theme.id,
      primaryColor: theme.primaryColor,
      accentColor: theme.accentColor,
      secondaryAccentColor: theme.secondaryAccentColor,
      canvasBg: theme.canvasBg,
      creativeStudio: keepCustomisations
        ? normalizeCreativeStudioConfig(prev.creativeStudio)
        : {
            ...DEFAULT_CREATIVE_STUDIO_CONFIG,
            lastEditedMode: 'quick_builder',
          },
    }));
    setStatusFeedback(
      `Applied "${theme.name}" colour theme without altering your website design structure.`
    );
    window.setTimeout(() => setStatusFeedback(null), 3500);
  };

  const applyDesignPresetWithPolicy = (
    preset: WebsiteDesignPresetSpec,
    keepCustomisations: boolean,
    options?: {
      preserveActiveTheme?: boolean;
      overrideThemeSpec?: WebsiteThemeExtendedSpec;
    }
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

    const shouldPreserveTheme = Boolean(options?.preserveActiveTheme);
    const chosenOverrideTheme = options?.overrideThemeSpec;

    updateDraft((prev) => {
      const currentTheme = resolveWebsiteThemeSpec(prev.selectedThemeId, ALL_WEBSITE_THEMES);
      const nextThemeSpec = shouldPreserveTheme
        ? currentTheme
        : chosenOverrideTheme ||
          resolveWebsiteThemeSpec(preset.recommendedThemeId, ALL_WEBSITE_THEMES);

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

      const resolvedAspectRatio =
        preset.heroPhotoAspectRatio ||
        (preset.heroPhotoFrameId === 'full-width-cinematic' ? '16:9' : '4:3');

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
        heroPhotoAspectRatio: resolvedAspectRatio,
        heroCtaEnabled: Boolean(preset.heroCtaEnabled),
        heroQuickTilesEnabled: Boolean(preset.heroQuickTilesEnabled),
        heroImageTransform: {
          ...prev.heroImageTransform,
          aspectRatio: resolvedAspectRatio,
        },
        coverLayout: (preset.coverLayout as CoverLayoutStyle) || prev.coverLayout,
        selectedThemeId: nextThemeSpec.id,
        primaryColor: shouldPreserveTheme
          ? prev.primaryColor || nextThemeSpec.primaryColor
          : nextThemeSpec.primaryColor,
        accentColor: shouldPreserveTheme
          ? prev.accentColor || nextThemeSpec.accentColor
          : nextThemeSpec.accentColor,
        secondaryAccentColor: shouldPreserveTheme
          ? prev.secondaryAccentColor || nextThemeSpec.secondaryAccentColor
          : nextThemeSpec.secondaryAccentColor,
        canvasBg: shouldPreserveTheme
          ? prev.canvasBg || nextThemeSpec.canvasBg
          : nextThemeSpec.canvasBg,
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
              lastEditedMode: 'quick_builder',
            },
      };
    });

    const appliedThemeName = shouldPreserveTheme
      ? activeThemeSpec.name
      : chosenOverrideTheme?.name ||
        resolveWebsiteThemeSpec(preset.recommendedThemeId, ALL_WEBSITE_THEMES).name;
    setStatusFeedback(
      shouldPreserveTheme
        ? `Applied "${preset.name}" website design while preserving your "${appliedThemeName}" colour theme.`
        : `Applied "${preset.name}" website design with "${appliedThemeName}" colour theme.`
    );
    window.setTimeout(() => setStatusFeedback(null), 3500);
  };

  const handleSelectDesignPreset = (preset: WebsiteDesignPresetSpec) => {
    const compat = evaluateDesignThemeCompatibility(preset, activeThemeSpec);
    if (!compat.compatible) {
      setPendingDesignCompatibility({
        preset,
        reason:
          compat.reason ||
          `"${preset.name}" requires switching your active colour theme to "${compat.recommendedCompatibleTheme.name}".`,
        recommendedCompatibleTheme: compat.recommendedCompatibleTheme,
      });
      return;
    }

    if (
      preset.id !== draft.designPresetId &&
      hasManualCustomisations(draft.creativeStudio)
    ) {
      setPendingDesignPreset(preset);
      return;
    }
    applyDesignPresetWithPolicy(preset, false, { preserveActiveTheme: true });
  };

  const handleSelectThemeSpec = (theme: WebsiteThemeExtendedSpec) => {
    const compat = evaluateDesignThemeCompatibility(activeDesignPresetSpec, theme);
    if (!compat.compatible) {
      setPendingThemeCompatibility({
        theme,
        reason:
          compat.reason ||
          `"${theme.name}" requires a compatible website design layout ("${compat.recommendedCompatibleDesign.name}").`,
        recommendedCompatibleDesign: compat.recommendedCompatibleDesign,
      });
      return;
    }
    applyThemeSpecWithPolicy(theme, true);
  };

  const handleResetToThemeDefaults = () => {
    applyDesignPresetWithPolicy(activeDesignPresetSpec, false, {
      preserveActiveTheme: true,
    });
    updateDraft((prev) => ({
      ...prev,
      customBackgroundImageUrl: '',
      heroImageTransform: {
        ...DEFAULT_HERO_TRANSFORM,
        aspectRatio:
          activeDesignPresetSpec.heroPhotoAspectRatio ||
          (activeDesignPresetSpec.heroPhotoFrameId === 'full-width-cinematic'
            ? '16:9'
            : '4:3'),
      },
    }));
    setStatusFeedback(
      `Restored "${activeDesignPresetSpec.name}" default structure with "${activeThemeSpec.name}" colours.`
    );
    window.setTimeout(() => setStatusFeedback(null), 3500);
  };

  const handleImageFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'hero' | 'couple' | 'gallery' | 'wishlist-new' | string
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
            : target === 'couple'
            ? 'portrait'
            : 'gallery',
      });
      if (target === 'hero') {
        updateDraft({ heroImage: res.url });
      } else if (target === 'couple') {
        updateDraft({ coupleImage: res.url });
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
      heroImage: draft.heroImage || SHAGUNLY_IMAGES.demoCouple,
      coupleImage: draft.heroImage || draft.coupleImage || SHAGUNLY_IMAGES.demoCouple,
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
        ...previewWeddingData.themeConfig!,
        themeId: activeThemeSpec.id,
        primaryColor: draft.primaryColor || activeThemeSpec.primaryColor,
        accentColor: draft.accentColor || activeThemeSpec.accentColor,
        canvasBg: draft.canvasBg || activeThemeSpec.canvasBg,
        fontPairing: activeDesignPresetSpec.fontPairing,
        coverLayout: activeDesignPresetSpec.coverLayout as CoverLayoutStyle,
        animationsEnabled: draft.animationsEnabled,
        sections: syncedSections,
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

  const renderTemplateSwitchModal = () => (
    <>
      {pendingDesignPreset && (
        <div
          role="dialog"
          aria-modal="true"
          data-testid="design-preset-switch-confirmation-modal"
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white border border-[#E4D5C3] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="font-serif-luxury text-2xl font-bold text-[#262626]">
              Apply &ldquo;{pendingDesignPreset.name}&rdquo; Design?
            </h3>
            <p className="text-xs text-[#262626]/75 leading-relaxed">
              This complete website design updates layout ({pendingDesignPreset.compositionLabel}), typography, frames, navigation, and spacing while keeping your &ldquo;{activeThemeSpec.name}&rdquo; colour theme.
            </p>
            <div className="space-y-2 pt-1">
              <button
                type="button"
                data-testid="design-preset-keep-customisations-btn"
                onClick={() => {
                  const chosen = pendingDesignPreset;
                  setPendingDesignPreset(null);
                  applyDesignPresetWithPolicy(chosen, true, { preserveActiveTheme: true });
                }}
                className="w-full px-4 py-2.5 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold cursor-pointer text-center"
              >
                Keep Saved Customisations
              </button>
              <button
                type="button"
                data-testid="design-preset-reset-defaults-btn"
                onClick={() => {
                  const chosen = pendingDesignPreset;
                  setPendingDesignPreset(null);
                  applyDesignPresetWithPolicy(chosen, false, { preserveActiveTheme: true });
                }}
                className="w-full px-4 py-2.5 rounded-lg bg-[#FAF7F2] hover:bg-[#E4D5C3]/40 border border-[#E4D5C3] text-xs font-semibold text-[#262626] cursor-pointer text-center"
              >
                Reset to Design Defaults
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

      {pendingDesignCompatibility && (
        <div
          role="dialog"
          aria-modal="true"
          data-testid="design-theme-compatibility-modal"
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white border border-[#E4D5C3] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="font-serif-luxury text-2xl font-bold text-[#262626]">
              Compatibility Notice · Switch Colour Theme?
            </h3>
            <p className="text-xs text-[#262626]/80 leading-relaxed">
              {pendingDesignCompatibility.reason}
            </p>
            <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#262626]">Compatible theme:</span>
              <span className="inline-flex items-center gap-1.5 font-bold text-[#782F40]">
                <span
                  className="w-3.5 h-3.5 rounded-full border border-black/15"
                  style={{ backgroundColor: pendingDesignCompatibility.recommendedCompatibleTheme.primaryColor }}
                />
                {pendingDesignCompatibility.recommendedCompatibleTheme.name}
              </span>
            </div>
            <div className="space-y-2 pt-1">
              <button
                type="button"
                data-testid="confirm-design-compatibility-btn"
                onClick={() => {
                  const chosen = pendingDesignCompatibility;
                  setPendingDesignCompatibility(null);
                  applyDesignPresetWithPolicy(chosen.preset, false, {
                    preserveActiveTheme: false,
                    overrideThemeSpec: chosen.recommendedCompatibleTheme,
                  });
                }}
                className="w-full px-4 py-2.5 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold cursor-pointer text-center"
              >
                Apply {pendingDesignCompatibility.preset.name} &amp; Switch Theme
              </button>
              <button
                type="button"
                onClick={() => setPendingDesignCompatibility(null)}
                className="w-full px-4 py-2 rounded-lg text-xs font-medium text-[#262626]/70 hover:text-[#262626] cursor-pointer text-center"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {pendingThemeCompatibility && (
        <div
          role="dialog"
          aria-modal="true"
          data-testid="theme-design-compatibility-modal"
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white border border-[#E4D5C3] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="font-serif-luxury text-2xl font-bold text-[#262626]">
              Compatibility Notice · Switch Website Design?
            </h3>
            <p className="text-xs text-[#262626]/80 leading-relaxed">
              {pendingThemeCompatibility.reason}
            </p>
            <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#262626]">Compatible design:</span>
              <span className="font-bold text-[#782F40]">
                {pendingThemeCompatibility.recommendedCompatibleDesign.name}
              </span>
            </div>
            <div className="space-y-2 pt-1">
              <button
                type="button"
                data-testid="confirm-theme-compatibility-btn"
                onClick={() => {
                  const chosen = pendingThemeCompatibility;
                  setPendingThemeCompatibility(null);
                  applyDesignPresetWithPolicy(chosen.recommendedCompatibleDesign, false, {
                    preserveActiveTheme: false,
                    overrideThemeSpec: chosen.theme,
                  });
                }}
                className="w-full px-4 py-2.5 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold cursor-pointer text-center"
              >
                Apply {pendingThemeCompatibility.theme.name} &amp; Switch Design
              </button>
              <button
                type="button"
                onClick={() => setPendingThemeCompatibility(null)}
                className="w-full px-4 py-2 rounded-lg text-xs font-medium text-[#262626]/70 hover:text-[#262626] cursor-pointer text-center"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-hidden bg-[#FAF7F2]">
      {/* ================================================================= */}
      {/* COMPACT TOP STUDIO TOOLBAR                                        */}
      {/* ================================================================= */}
      <header className="px-3 sm:px-5 py-2 bg-white border-b border-[#E4D5C3] flex items-center justify-between gap-2 sm:gap-3 shrink-0 z-20">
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
            <div className="text-xs sm:text-sm font-bold text-[#262626] truncate max-w-[115px] min-[375px]:max-w-[170px] sm:max-w-[260px]">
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
              <span className="hidden lg:inline text-[#262626]/45">·</span>
              <span className="hidden lg:inline font-mono text-[#782F40]">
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

          <span className="hidden xl:inline-flex items-center px-2.5 py-1 rounded-md bg-[#FAF7F2] border border-[#E4D5C3] text-[11px] font-semibold text-[#782F40]">
            Website Designer
          </span>

          <button
            type="button"
            onClick={handleOpenFullScreenPreview}
            data-testid="wizard-top-preview-website-btn"
            className="px-2.5 sm:px-3 py-1.5 rounded-lg bg-[#FAF7F2] hover:bg-[#782F40] hover:text-white text-[#782F40] border border-[#782F40]/35 text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Eye className="w-3.5 h-3.5" />
            <span className="hidden min-[380px]:inline">Website Preview</span>
            <span className="min-[380px]:hidden">Preview</span>
          </button>

          <button
            type="button"
            onClick={handleSaveDraftClick}
            title="Save Draft"
            className="px-2.5 sm:px-3 py-1.5 rounded-lg bg-white hover:bg-[#FAF7F2] text-[#262626] border border-[#E4D5C3] text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5 text-[#782F40]" />
            <span className="hidden md:inline">Save Draft</span>
          </button>

          <button
            type="button"
            onClick={handleContinueLaterClick}
            title="Continue Later"
            className="hidden lg:inline-flex px-2.5 sm:px-3 py-1.5 rounded-lg bg-white hover:bg-[#FAF7F2] text-[#262626] border border-[#E4D5C3] text-xs font-semibold transition-colors cursor-pointer items-center gap-1.5 whitespace-nowrap"
          >
            <Clock className="w-3.5 h-3.5 text-[#B89A5E]" />
            <span className="hidden xl:inline">Continue Later</span>
          </button>

          {onOpenDashboard && (
            <button
              type="button"
              onClick={() => handleRequestNavigation('dashboard')}
              title="Host Dashboard"
              className="px-2.5 sm:px-3 py-1.5 rounded-lg bg-[#262626] hover:bg-black text-white text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <LayoutDashboard className="w-3.5 h-3.5 text-[#B89A5E]" />
              <span className="hidden md:inline">Host Dashboard</span>
            </button>
          )}
        </div>
      </header>

      {/* ================================================================= */}
      {/* ULTRA-COMPACT 6-STEP NAVIGATION BAR                               */}
      {/* ================================================================= */}
      <nav
        aria-label="Website Designer Steps"
        className="px-3 sm:px-5 py-1.5 bg-[#FAF7F2] border-b border-[#E4D5C3] shrink-0 space-y-1"
      >
        <div className="sm:hidden flex items-center justify-between text-[11px] font-semibold text-[#782F40] px-0.5">
          <span data-testid="wizard-mobile-step-indicator">
            Step {currentStep} of 6 · {WIZARD_STEPS[currentStep - 1]?.title}
          </span>
          <span className="text-[#262626]/60 tabular-nums">{Math.round((currentStep / 6) * 100)}%</span>
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {WIZARD_STEPS.map((s) => {
            const active = s.step === currentStep;
            const completed = s.step < currentStep;
            return (
              <button
                key={s.step}
                type="button"
                data-testid={`wizard-step-tab-${s.step}`}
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
        </div>
      </nav>

      {/* ================================================================= */}
      {/* MANDATORY SPLIT-SCREEN WORKSPACE: LEFT 55% EDITOR / RIGHT 45% LIVE */}
      {/* Desktop (1280px+ / xl:): Side-by-side split. Tablet/Mobile (<1280px): Full-width editor */}
      {/* ================================================================= */}
      <div className="flex-1 flex flex-col xl:flex-row overflow-hidden min-h-0">
        {/* LEFT PANEL: 55% EDITING CONTROLS ON DESKTOP (Full width on mobile & tablet) */}
        <div
          data-studio-panel="editor"
          className="w-full xl:w-[55%] flex flex-col bg-white xl:border-r border-[#E4D5C3] flex-1 h-full min-h-0"
        >
          {/* Independently Scrollable Controls Body */}
          <div
            ref={editorScrollRef}
            data-testid="studio-editor-scroll-pane"
            className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y p-4 sm:p-6 space-y-5"
            style={{ WebkitOverflowScrolling: 'touch' }}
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
                      {activeProfile.requireSecondHonoree
                        ? '*'
                        : activeProfile.honoreeTwoLabel.includes('(Optional)')
                        ? ''
                        : '(Optional)'}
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
            {/* STEP 2: DESIGN & THEME (60 DESIGNS + 40 COLOUR THEMES)        */}
            {/* ============================================================ */}
            {currentStep === 2 && (
              <div className="space-y-4" data-testid="wizard-step2-designs-panel">
                <div className="border-b border-[#E4D5C3] pb-3 flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h1 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                      2. Design &amp; Theme
                    </h1>
                    <p className="text-xs text-[#262626]/70 mt-0.5">
                      Pick a website layout structure and pair it with any compatible colour theme. Both update your live preview immediately.
                    </p>
                  </div>
                  {(activeDesignPresetSpec.minTierOrder > hostEntitlements.tierOrder ||
                    activeThemeSpec.minTierOrder > hostEntitlements.tierOrder) && (
                    <span
                      data-testid="wizard-step2-eligibility-indicator"
                      className="text-[11px] font-semibold text-[#782F40] whitespace-nowrap"
                    >
                      Private preview active · Plan upgrade needed to publish
                    </span>
                  )}
                </div>

                {/* Sticky Colour Theme Toolbar & Compact Filters (Pinned flush on xl+ scroll, natural on mobile/tablet) */}
                <div className="xl:sticky xl:-top-6 xl:z-10 bg-white xl:-mx-6 xl:px-6 xl:pt-4 xl:pb-2.5 pt-0.5 pb-2 space-y-2.5 xl:border-b xl:border-[#E4D5C3]/60">
                  <CompactColourThemeSelector
                    themes={ALL_WEBSITE_THEMES}
                    selectedThemeId={activeThemeSpec.id}
                    activeDesignPreset={activeDesignPresetSpec}
                    hostTierOrder={hostEntitlements.tierOrder}
                    canUseExclusiveShahiThemes={hostEntitlements.canUseExclusiveShahiThemes}
                    onSelectTheme={handleSelectThemeSpec}
                    recommendedThemeName={recommendedThemeForActiveDesign.name}
                    isUsingRecommendedTheme={
                      activeThemeSpec.id === recommendedThemeForActiveDesign.id
                    }
                    onUseRecommendedTheme={() =>
                      applyThemeSpecWithPolicy(recommendedThemeForActiveDesign, true)
                    }
                  />

                  {/* Compact Design Style + Membership Eligibility Filters (horizontally scrollable on small devices) */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1 overflow-x-auto no-scrollbar max-w-full pb-0.5">
                      {(
                        [
                          { id: 'all', label: 'All Styles' },
                          { id: 'royal_traditional', label: 'Royal' },
                          { id: 'editorial_minimal', label: 'Editorial' },
                          { id: 'visual_story', label: 'Visual Story' },
                        ] as const
                      ).map((col) => (
                        <button
                          key={col.id}
                          type="button"
                          data-testid={`wizard-collection-filter-${col.id}`}
                          onClick={() => setDesignCollectionFilter(col.id)}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                            designCollectionFilter === col.id
                              ? 'bg-[#262626] text-white border-[#262626]'
                              : 'bg-white text-[#262626]/80 border-[#E4D5C3] hover:border-[#782F40]'
                          }`}
                        >
                          {col.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <label htmlFor="wizard-tier-filter" className="text-[11px] text-[#262626]/70 font-medium whitespace-nowrap">
                        Plan:
                      </label>
                      <select
                        id="wizard-tier-filter"
                        data-testid="wizard-tier-filter-select"
                        value={designPresetFilter}
                        onChange={(e) =>
                          setDesignPresetFilter(
                            e.target.value as 'all' | 'unlocked' | MembershipTierSlug
                          )
                        }
                        className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-[#FAF7F2] text-[#262626] border border-[#E4D5C3] cursor-pointer focus:outline-none focus:border-[#782F40]"
                      >
                        <option value="all">All ({ALL_WEBSITE_DESIGN_PRESETS.length})</option>
                        <option value="unlocked">Included on Plan</option>
                        <option value="shubh">Shubh (6)</option>
                        <option value="samriddhi">Samriddhi (12)</option>
                        <option value="saubhagya">Saubhagya (24)</option>
                        <option value="utsav">Utsav (36)</option>
                        <option value="maharaja">Maharaja (48)</option>
                        <option value="rajsi">Rajsi (54)</option>
                        <option value="shahi">Shahi (60)</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Rendered Website Design Gallery: 1 col on mobile (<768px), 2 cols on tablet & desktop (md+) */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
                  {paginatedDesignPresets.map((preset) => {
                    const isSelected =
                      (draft.designPresetId || draft.creativeStudio?.designPresetId) ===
                      preset.id;
                    const isUnlocked = preset.minTierOrder <= hostEntitlements.tierOrder;
                    const themeCompatible = isThemeCompatibleWithPreset(preset, activeThemeSpec);

                    return (
                      <div
                        key={preset.id}
                        role="button"
                        tabIndex={0}
                        aria-pressed={isSelected}
                        data-testid={`wizard-design-preset-card-${preset.id}`}
                        onClick={() => handleSelectDesignPreset(preset)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleSelectDesignPreset(preset);
                          }
                        }}
                        className={`rounded-2xl border-2 overflow-hidden flex flex-col justify-between text-left transition-all cursor-pointer bg-white ${
                          isSelected
                            ? 'border-[#782F40] ring-2 ring-[#782F40]/30 shadow-md'
                            : 'border-[#E4D5C3] hover:border-[#782F40]/60'
                        }`}
                      >
                        <div className="p-2.5 pb-0">
                          <WebsiteDesignThumbnail
                            preset={preset}
                            activeTheme={activeThemeSpec}
                            heroImage={draft.heroImage}
                            coupleImage={draft.coupleImage}
                            sampleTitle={draft.celebrationTitle || activeProfile.shortTag}
                            sampleNames={displayHonorees}
                            sampleDate={draft.weddingDate || '18 Dec 2027'}
                            sampleCity={draft.city || 'Udaipur'}
                            selected={isSelected}
                          />
                        </div>
                        <div className="px-3 py-2.5 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-[#262626] truncate">
                              {preset.orderIndex}. {preset.name}
                            </div>
                            <div className="text-[11px] text-[#262626]/65 truncate">
                              {preset.compositionLabel}
                              {!themeCompatible && ' · Switches theme'}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0 text-[11px] font-semibold">
                            {isSelected && (
                              <span className="text-[#782F40] inline-flex items-center gap-0.5">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              </span>
                            )}
                            <span
                              className={
                                isUnlocked ? 'text-emerald-800' : 'text-[#782F40]'
                              }
                            >
                              {isUnlocked ? 'Included' : preset.tierLabel}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {filteredDesignPresets.length > paginatedDesignPresets.length && (
                  <div className="pt-2 flex flex-col items-center gap-1.5">
                    <button
                      type="button"
                      data-testid="load-more-designs-btn"
                      onClick={() => setVisibleDesignCount((c) => c + 12)}
                      className="px-4 py-2 rounded-xl border border-[#E4D5C3] bg-[#FAF7F2] hover:border-[#782F40] text-xs font-semibold text-[#782F40] cursor-pointer transition-colors"
                    >
                      Load More Designs ({filteredDesignPresets.length - paginatedDesignPresets.length} more)
                    </button>
                    <span className="text-[11px] text-[#262626]/60 tabular-nums">
                      Showing {paginatedDesignPresets.length} of {filteredDesignPresets.length} website designs
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* ============================================================ */}
            {/* STEP 3: PERSONALISE YOUR WEBSITE                             */}
            {/* ============================================================ */}
            {currentStep === 3 && (
              <div className="space-y-5" data-testid="wizard-step3-personalise-panel">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4D5C3] pb-3">
                  <div>
                    <h1 className="font-serif-luxury text-2xl font-bold text-[#262626]">
                      3. Personalise Website
                    </h1>
                    <p className="text-xs text-[#262626]/70">
                      Add your cover photographs, write your welcome message and moments, curate your gallery, and choose which sections to display.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleResetToThemeDefaults}
                    className="px-3 py-1.5 rounded-lg bg-[#FAF7F2] hover:bg-[#E4D5C3]/40 border border-[#E4D5C3] text-xs font-semibold text-[#782F40] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Restore Default Design</span>
                  </button>
                </div>

                {/* Cover & Honoree Photographs */}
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
                      Cover &amp; Honoree Photographs
                    </button>
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="px-2.5 py-1 rounded-lg bg-[#782F40] text-white text-[11px] font-semibold cursor-pointer inline-flex items-center gap-1">
                        <Upload className="w-3 h-3" />
                        <span>Upload Cover</span>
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
                        <span>Upload Portrait</span>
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
                    <div className="grid grid-cols-2 gap-2">
                      <div className="relative h-24 rounded-xl overflow-hidden border border-[#E4D5C3] bg-white">
                        {draft.heroImage ? (
                          <img
                            src={draft.heroImage}
                            alt="Cover preview"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[11px] text-[#262626]/55">
                            No cover image
                          </div>
                        )}
                      </div>
                      <div className="relative h-24 rounded-xl overflow-hidden border border-[#E4D5C3] bg-white">
                        {draft.coupleImage ? (
                          <img
                            src={draft.coupleImage}
                            alt="Portrait preview"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[11px] text-[#262626]/55">
                            No portrait image
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex gap-1.5">
                        <input
                          type="url"
                          value={coverUrlInput}
                          onChange={(e) => setCoverUrlInput(e.target.value)}
                          placeholder="Paste HTTPS cover URL..."
                          className="flex-1 px-2.5 py-1.5 rounded bg-white border border-[#E4D5C3] text-[11px]"
                        />
                        <button
                          type="button"
                          onClick={handleApplyCoverUrl}
                          className="px-3 py-1.5 rounded bg-[#262626] text-white text-[11px] font-semibold cursor-pointer"
                        >
                          Use
                        </button>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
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
                    </div>
                  </div>
                </div>

                {/* Welcome Message */}
                <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-2">
                  <label className="block text-xs font-bold text-[#782F40]">
                    Welcome Message
                  </label>
                  <textarea
                    rows={2}
                    value={draft.welcomeNote}
                    onFocus={() => dispatchPreviewCommand('scroll_to_top')}
                    onChange={(e) => updateDraft({ welcomeNote: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs text-[#262626]"
                  />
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

                {/* Website Visibility & Privacy (Non-Visual Operational Settings) */}
                <div className="rounded-xl border border-[#E4D5C3] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setShowPrivacySettings((prev) => !prev)}
                    className="w-full px-4 py-3 bg-[#FAF7F2] flex items-center justify-between text-left cursor-pointer hover:bg-[#E4D5C3]/25 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <Lock className="w-4 h-4 text-[#782F40]" />
                      <div>
                        <div className="text-xs font-bold text-[#262626]">
                          Website Visibility &amp; Guest Privacy Controls
                        </div>
                        <div className="text-[11px] text-[#262626]/65">
                          Currently {draft.visibility} · Control venue, gift amounts, and guestbook privacy.
                        </div>
                      </div>
                    </div>
                    {showPrivacySettings ? (
                      <ChevronUp className="w-4 h-4 text-[#782F40]" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[#782F40]" />
                    )}
                  </button>

                  {showPrivacySettings && (
                    <div className="p-4 bg-white border-t border-[#E4D5C3] space-y-3 text-xs">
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
                      5. Gift Wishlist (Optional · 0% Commission)
                    </h1>
                    <p className="text-xs text-[#262626]/70">
                      Add optional dream gifts or skip cleanly — Direct Shagun remains ready once verified.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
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
                    <button
                      type="button"
                      data-testid="wizard-skip-wishlist-btn"
                      onClick={() => {
                        updateDraft({ wishlistEnabled: false });
                        setStatusFeedback(
                          'Skipped Gift Wishlist — you can enable or add items anytime later.'
                        );
                        goToStep(6);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-white hover:bg-[#FAF7F2] border border-[#E4D5C3] text-xs font-semibold text-[#262626] cursor-pointer whitespace-nowrap"
                    >
                      Skip Gift Wishlist →
                    </button>
                  </div>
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
          <div className="px-3 sm:px-6 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-[#FAF7F2] border-t border-[#E4D5C3] flex items-center justify-between gap-2 shrink-0">
            <button
              type="button"
              onClick={() => goToStep(currentStep - 1)}
              disabled={currentStep === 1}
              className={`min-h-[40px] px-3 sm:px-3.5 py-2 rounded-lg border border-[#E4D5C3] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap ${
                currentStep === 1
                  ? 'opacity-40 cursor-not-allowed text-[#262626]/50 bg-white'
                  : 'bg-white hover:bg-[#E4D5C3]/35 text-[#262626] cursor-pointer'
              }`}
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={handleOpenFullScreenPreview}
                data-testid="wizard-bottom-preview-website-btn"
                className="min-h-[40px] px-3 sm:px-3.5 py-2 rounded-lg bg-white hover:bg-[#FAF7F2] text-[#782F40] border border-[#782F40]/35 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Eye className="w-3.5 h-3.5 text-[#782F40]" />
                <span className="hidden min-[380px]:inline">Preview Website</span>
                <span className="min-[380px]:hidden">Preview</span>
              </button>

              {currentStep < 6 ? (
                <button
                  type="button"
                  onClick={() => goToStep(currentStep + 1)}
                  className="min-h-[40px] px-3.5 sm:px-5 py-2 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <span>Continue</span>
                  <ArrowRight className="w-4 h-4 text-[#E4D5C3]" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handlePublishNewWedding(false)}
                  className="min-h-[40px] px-3.5 sm:px-5 py-2 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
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

        {/* RIGHT PANEL: 45% PERMANENT LIVE WEBSITE PREVIEW (Desktop xl+ / 1280px+) */}
        <aside
          data-studio-panel="live-preview"
          className="hidden xl:flex xl:w-[45%] flex-col h-full min-h-0"
        >
          <StudioLivePreviewPane
            previewData={previewWeddingData}
            device={previewDevice}
            onChangeDevice={setPreviewDevice}
            isAutoDeviceMode={isAutoDeviceMode}
            detectedDevice={detectedDevice}
            onResetDeviceView={resetToAutoDeviceView}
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
        isAutoDeviceMode={isAutoDeviceMode}
        detectedDevice={detectedDevice}
        onResetDeviceView={resetToAutoDeviceView}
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
