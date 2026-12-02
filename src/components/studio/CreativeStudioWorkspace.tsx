import React, { useState, useMemo, useRef } from 'react';
import {
  Palette,
  Shapes,
  Type as TypeIcon,
  Image as ImageIcon,
  LayoutList,
  Sparkles,
  Layers,
  Wand2,
  Settings,
  Undo2,
  Redo2,
  Save,
  Eye,
  Rocket,
  ArrowLeft,
  Smartphone,
  Tablet,
  Monitor,
  ZoomIn,
  ZoomOut,
  Maximize2,
  ChevronLeft,
  ChevronRight,
  ArrowUp,
  ArrowDown,
  Copy,
  Trash2,
  Lock,
  Unlock,
  EyeOff,
  RotateCcw,
  Plus,
  ShieldCheck,
  Sliders,
  Upload,
  X,
  Gift,
  Edit3,
  Check,
  ChevronsUp,
  ChevronsDown,
  Move,
  Play,
} from 'lucide-react';
import {
  type DemoWeddingData,
  type WebsiteSectionId,
  type WebsiteLayoutStyleId,
  type WebsiteCoverLayoutId,
  type WebsiteMusicTrackId,
  type MonogramStyleId,
} from '../../data/shagunlyData';
import {
  ALL_WEBSITE_THEMES,
  WEBSITE_ANIMATIONS,
  WEBSITE_BACKGROUND_PRESETS,
  WEBSITE_COVER_LAYOUTS,
  WEBSITE_FONT_PAIRINGS,
  type WebsiteFontPairingId,
  type WebsiteAnimationId,
  type WebsiteBackgroundPresetId,
} from '../../data/websiteThemes';
import {
  ALL_WEBSITE_DESIGN_PRESETS,
  COMPOSITION_DESCRIPTIONS,
  WebsiteDesignThumbnail,
  resolveWebsiteDesignPresetSpec,
  type WebsiteDesignPresetSpec,
} from '../../data/websiteDesignPresets';
import {
  HERO_DESIGNS_CATALOG,
  HERO_PHOTO_FRAMES,
  HERO_DECORATIVE_DIVIDERS,
  type HeroDesignId,
  type HeroPhotoFrameId,
  type HeroDividerId,
} from '../../data/heroDesigns';
import { HeroDesignThumbnail } from '../HeroDesignRenderer';
import {
  WEBSITE_SECTION_CATALOG,
  WEBSITE_LAYOUT_OPTIONS,
  getRelativeContrastRatio,
} from '../../utils/websiteStudioEngine';
import {
  HEADER_IDENTITY_MODES,
  MONOGRAM_STYLES,
} from '../../utils/celebrationBrandingEngine';
import {
  CREATIVE_BLOCK_LIBRARY_CATALOG,
  EDITABLE_TEXT_FIELDS_CATALOG,
  applyCreativeElementLayoutPatch,
  applyCreativeLayerZOrderStep,
  buildCreativeStudioLayerTree,
  createDefaultCustomBlock,
  evaluateCreativeStudioCapabilities,
  hasManualCustomisations,
  resolveCreativeElementLayoutProps,
  sanitizeCreativeColor,
  sanitizeCreativeMediaUrl,
  sanitizeCreativeText,
  savePreferredStudioMode,
  updateCreativeLayerMeta,
  type CreativeBlockType,
  type CreativeCustomBlock,
  type CreativeElementLayoutConfig,
  type CreativePhotoElementStyle,
  type CreativeSelectionDescriptor,
  type CreativeStudioLeftToolId,
  type CreativeTextElementStyle,
  type CreativeSectionStyleOverride,
  type EditableTextFieldKey,
} from '../../utils/creativeStudioEngine';
import type { WizardStudioDraft } from '../../utils/studioWizardModel';
import {
  MEMBERSHIP_PLANS,
  type MembershipTierSlug,
} from '../../data/membershipArchitecture';
import {
  CURATED_STUDIO_GALLERY_ASSETS,
  uploadStudioImage,
} from '../../services/cloudinary';
import { WEBSITE_MUSIC_TRACKS } from '../../utils/websiteMusicEngine';
import { DemoWeddingView, type DemoWeddingStudioCommand } from '../DemoWeddingView';
import {
  CanvasInteractionProvider,
  type CanvasGuideState,
} from './CanvasInteractiveElement';

export interface CreativeStudioWorkspaceProps {
  draft: WizardStudioDraft;
  previewWeddingData: DemoWeddingData;
  activePlanId?: MembershipTierSlug;
  currentTierSlug?: MembershipTierSlug;
  currentTierDisplayName?: string;
  displayHonorees?: string;
  urlPrefix?: string;
  normalizedSlug?: string;
  draftSaveStatus?: 'saved' | 'saving' | 'unsaved' | 'error';
  isDirty?: boolean;
  lastSavedTimeLabel?: string | null;
  canUndo: boolean;
  canRedo: boolean;
  draftSaveStatusLabel?: string;
  publishingError?: string | null;
  onUpdateDraft: (updater: (prev: WizardStudioDraft) => WizardStudioDraft) => void;
  onApplyThemePreset?: (themeId: string) => void;
  onUndo: () => void;
  onRedo: () => void;
  onSaveDraft: () => void;
  onSwitchToQuickBuilder: () => void;
  onOpenFullScreenPreview: () => void;
  onPublishWebsite: () => void;
  onBackToDashboard: () => void;
  onBackHome?: () => void;
}

const LEFT_TOOLBAR_ITEMS: Array<{
  id: CreativeStudioLeftToolId;
  label: string;
  shortLabel: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'design', label: 'Design & Themes', shortLabel: 'Design', icon: Palette },
  { id: 'elements', label: 'Elements & Blocks', shortLabel: 'Elements', icon: Shapes },
  { id: 'text', label: 'Text & Typography', shortLabel: 'Text', icon: TypeIcon },
  { id: 'photos', label: 'Photos & Media', shortLabel: 'Photos', icon: ImageIcon },
  { id: 'sections', label: 'Website Sections', shortLabel: 'Sections', icon: LayoutList },
  { id: 'styles', label: 'Colours & Styles', shortLabel: 'Styles', icon: Sparkles },
  { id: 'layers', label: 'Layers & Modules', shortLabel: 'Layers', icon: Layers },
  { id: 'animations', label: 'Animations', shortLabel: 'Motion', icon: Wand2 },
  { id: 'settings', label: 'Website Settings', shortLabel: 'Settings', icon: Settings },
];

const CURATED_STUDIO_PHOTOS = CURATED_STUDIO_GALLERY_ASSETS.slice(0, 8).map((item) => ({
  label: item.label,
  url: item.url,
}));

interface PreciseSliderNumberControlProps {
  label: string;
  unit: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  testIdPrefix: string;
  onChange: (nextVal: number) => void;
}

const PreciseSliderNumberControl: React.FC<PreciseSliderNumberControlProps> = ({
  label,
  unit,
  value,
  min,
  max,
  step = 1,
  testIdPrefix,
  onChange,
}) => {
  const safeValue = Number.isFinite(value) ? value : min;
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <label className="text-[11px] font-bold text-[#1C1412]">{label}</label>
        <div className="flex items-center gap-1">
          <input
            type="number"
            min={min}
            max={max}
            step={step}
            data-testid={`${testIdPrefix}-number`}
            aria-label={`${label} numeric value`}
            value={safeValue}
            onChange={(e) => {
              const parsed = Number(e.target.value);
              if (!Number.isNaN(parsed)) {
                onChange(Math.max(min, Math.min(max, parsed)));
              }
            }}
            className="w-16 px-1.5 py-0.5 rounded border border-[#E4D5C3] bg-white text-[11px] font-bold text-right tabular-nums text-[#1C1412]"
          />
          <span className="text-[10px] font-semibold text-[#262626]/65 w-6">{unit}</span>
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        data-testid={`${testIdPrefix}-slider`}
        aria-label={`${label} slider`}
        value={safeValue}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[#782F40] cursor-pointer"
      />
    </div>
  );
};

export const CreativeStudioWorkspace: React.FC<CreativeStudioWorkspaceProps> = ({
  draft,
  previewWeddingData,
  activePlanId,
  currentTierSlug: propTierSlug,
  currentTierDisplayName: propTierName,
  draftSaveStatus,
  isDirty,
  lastSavedTimeLabel,
  canUndo,
  canRedo,
  draftSaveStatusLabel: propStatusLabel,
  publishingError,
  onUpdateDraft,
  onApplyThemePreset,
  onUndo,
  onRedo,
  onSaveDraft,
  onSwitchToQuickBuilder,
  onOpenFullScreenPreview,
  onPublishWebsite,
  onBackToDashboard,
}) => {
  const currentTierSlug: MembershipTierSlug = propTierSlug || activePlanId || 'shubh';
  const currentTierDisplayName: string =
    propTierName ||
    MEMBERSHIP_PLANS.find((p) => p.id === currentTierSlug)?.name ||
    'Shubh';
  const draftSaveStatusLabel: string =
    propStatusLabel ||
    (draftSaveStatus === 'saving'
      ? 'Saving draft…'
      : draftSaveStatus === 'error'
      ? 'Draft save error'
      : isDirty && draftSaveStatus === 'unsaved'
      ? 'Unsaved changes'
      : `Draft saved${lastSavedTimeLabel ? ` · ${lastSavedTimeLabel}` : ''}`);

  const [activeLeftTool, setActiveLeftTool] = useState<CreativeStudioLeftToolId>('design');
  const [isLeftDrawerCollapsed, setIsLeftDrawerCollapsed] = useState<boolean>(false);
  const [mobileSheetMode, setMobileSheetMode] = useState<'none' | 'left_tool' | 'properties'>('none');
  const [designSubTab, setDesignSubTab] = useState<'presets' | 'themes' | 'heroes' | 'layouts'>('presets');
  const [presetTierFilter, setPresetTierFilter] = useState<
    'all' | MembershipTierSlug
  >('all');
  const [elementCategoryFilter, setElementCategoryFilter] = useState<
    'all' | 'typography' | 'media' | 'layout' | 'decorative' | 'modules'
  >('all');
  const [targetInsertSlot, setTargetInsertSlot] = useState<
    'after_hero' | 'before_wishlist' | 'after_wishlist' | 'before_footer'
  >('after_hero');
  const [studioViewport, setStudioViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [deviceOverrideScope, setDeviceOverrideScope] = useState<'all' | 'device_only'>('all');
  const [canvasZoomPct, setCanvasZoomPct] = useState<number>(100);
  const [studioCommand, setStudioCommand] = useState<DemoWeddingStudioCommand | null>(null);
  const [uploadingPhotoTarget, setUploadingPhotoTarget] = useState<string | null>(null);
  const [studioToast, setStudioToast] = useState<string | null>(null);
  const [draggedSectionId, setDraggedSectionId] = useState<WebsiteSectionId | null>(null);
  const [draggedLayerId, setDraggedLayerId] = useState<string | null>(null);
  const [renamingLayerId, setRenamingLayerId] = useState<string | null>(null);
  const [renamingLayerDraft, setRenamingLayerDraft] = useState<string>('');
  const [blankCanvasConfirmOpen, setBlankCanvasConfirmOpen] = useState<boolean>(false);
  const [pendingThemeSwitchId, setPendingThemeSwitchId] = useState<string | null>(null);
  const [pendingDesignPresetId, setPendingDesignPresetId] = useState<string | null>(null);
  const [canvasGuides, setCanvasGuides] = useState<CanvasGuideState>({});
  const [motionReplayKey, setMotionReplayKey] = useState<number>(0);
  const canvasScrollRef = useRef<HTMLDivElement | null>(null);
  const canvasStageRef = useRef<HTMLDivElement | null>(null);

  const [selectedElement, setSelectedElement] = useState<CreativeSelectionDescriptor>({
    kind: 'text',
    elementId: 'text:coupleNames',
    textFieldKey: 'coupleNames',
    sectionId: 'welcome',
    label: 'Honoree / Couple Names',
  });

  const capabilities = useMemo(
    () =>
      evaluateCreativeStudioCapabilities(
        currentTierSlug,
        (draft.creativeStudio?.customBlocks || []).length
      ),
    [currentTierSlug, draft.creativeStudio?.customBlocks]
  );

  const layerTree = useMemo(
    () =>
      buildCreativeStudioLayerTree(
        draft.creativeStudio?.customBlocks || [],
        draft.sections || [],
        draft.creativeStudio
      ),
    [draft.creativeStudio, draft.sections]
  );

  const showTransientNotice = (msg: string) => {
    setStudioToast(msg);
    window.setTimeout(() => {
      setStudioToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  // ==========================================================================
  // Section 4 & Section 5: Auto Design Presets, Blank Canvas & Template Switching
  // ==========================================================================
  const applyWebsiteDesignPreset = (presetId: string, resetManual: boolean) => {
    const preset: WebsiteDesignPresetSpec = resolveWebsiteDesignPresetSpec(presetId);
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

    onUpdateDraft((prev) => {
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
        coverLayout: preset.coverLayout as WizardStudioDraft['coverLayout'],
        selectedThemeId: preset.recommendedThemeId,
        primaryColor: preset.palette.primaryColor,
        accentColor: preset.palette.accentColor,
        secondaryAccentColor: preset.palette.secondaryAccentColor,
        canvasBg: preset.palette.canvasBg,
        fontPairing: preset.fontPairing as WizardStudioDraft['fontPairing'],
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
        creativeStudio: resetManual
          ? {
              version: 1,
              lastEditedMode: 'creative_studio',
              canvasState: 'designed',
              designPresetId: preset.id,
              compositionType: preset.compositionType,
              isBlankCanvas: false,
              manualStartOption: 'auto_design',
              gridSnapEnabled: prev.creativeStudio.gridSnapEnabled ?? true,
              elementLayouts: {},
              textStyles: {},
              photoStyles: {},
              sectionStyles: {},
              buttonStyles: {},
              customBlocks: [],
              layerMeta: {},
              deviceOverrides: {},
            }
          : {
              ...prev.creativeStudio,
              lastEditedMode: 'creative_studio',
              canvasState: 'designed',
              designPresetId: preset.id,
              compositionType: preset.compositionType,
              isBlankCanvas: false,
              manualStartOption: 'customise_current',
            },
      };
    });
    showTransientNotice(
      resetManual
        ? `Applied "${preset.name}" complete website design (${preset.compositionLabel}).`
        : `Applied "${preset.name}" while keeping your manual edits.`
    );
  };

  const handleRequestDesignPresetSwitch = (presetId: string) => {
    if (
      hasManualCustomisations(draft.creativeStudio) &&
      presetId !== (draft.designPresetId || draft.creativeStudio?.designPresetId)
    ) {
      setPendingDesignPresetId(presetId);
      return;
    }
    applyWebsiteDesignPreset(presetId, false);
  };

  const applyNewTemplateKeepingCustomisations = (themeId: string) => {
    const found = ALL_WEBSITE_THEMES.find((t) => t.id === themeId);
    if (!found) return;
    onUpdateDraft((prev) => ({
      ...prev,
      selectedThemeId: found.id,
      primaryColor: found.primaryColor,
      accentColor: found.accentColor,
      secondaryAccentColor: found.secondaryAccentColor,
      canvasBg: found.canvasBg,
      creativeStudio: {
        ...prev.creativeStudio,
        lastEditedMode: 'creative_studio',
        canvasState: 'designed',
        isBlankCanvas: false,
        manualStartOption: 'customise_current',
      },
    }));
    showTransientNotice(
      `Updated palette colours to ${found.name} while preserving typography & manual customisations.`
    );
  };

  const applyNewTemplateResettingDefaults = (themeId: string) => {
    const found = ALL_WEBSITE_THEMES.find((t) => t.id === themeId);
    if (!found) return;
    if (onApplyThemePreset) {
      onApplyThemePreset(themeId);
    }
    onUpdateDraft((prev) => ({
      ...prev,
      selectedThemeId: found.id,
      primaryColor: found.primaryColor,
      accentColor: found.accentColor,
      secondaryAccentColor: found.secondaryAccentColor,
      canvasBg: found.canvasBg,
      fontPairing: found.defaultFontPairing as WizardStudioDraft['fontPairing'],
      coverLayout: found.defaultCoverLayout,
      animationId: found.defaultAnimationId,
      creativeStudio: {
        version: 1,
        lastEditedMode: 'creative_studio',
        canvasState: 'designed',
        isBlankCanvas: false,
        manualStartOption: 'customise_current',
        gridSnapEnabled: prev.creativeStudio.gridSnapEnabled ?? true,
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
    showTransientNotice(`Reset design to ${found.name} theme defaults.`);
  };

  const handleRequestThemeSwitch = (themeId: string) => {
    if (hasManualCustomisations(draft.creativeStudio) && themeId !== draft.selectedThemeId) {
      setPendingThemeSwitchId(themeId);
      return;
    }
    applyNewTemplateKeepingCustomisations(themeId);
  };

  const handleApplyBlankCanvas = () => {
    onUpdateDraft((prev) => ({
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
        version: 1,
        lastEditedMode: 'creative_studio',
        canvasState: 'blank_empty',
        isBlankCanvas: true,
        manualStartOption: 'blank_canvas',
        gridSnapEnabled: prev.creativeStudio.gridSnapEnabled ?? true,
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
    setSelectedElement({
      kind: 'background',
      elementId: 'background:canvas',
      label: 'Blank Canvas Surface',
    });
    setBlankCanvasConfirmOpen(false);
    showTransientNotice(
      'Blank Canvas active. Add any heading, photo, divider, itinerary, or wishlist element from Elements.'
    );
  };

  const handleCommitElementLayout = (
    elementId: string,
    patch: Partial<CreativeElementLayoutConfig> | null
  ) => {
    const scope = deviceOverrideScope === 'device_only' ? studioViewport : 'all';
    onUpdateDraft((prev) => ({
      ...prev,
      creativeStudio: applyCreativeElementLayoutPatch(
        prev.creativeStudio,
        elementId,
        patch,
        scope
      ),
    }));
  };

  const handleResetAllToTemplateDefaults = () => {
    applyNewTemplateResettingDefaults(draft.selectedThemeId);
  };

  // ==========================================================================
  // Direct Text Field Read / Write Adapter (Shared with Template Mode Draft)
  // ==========================================================================
  const getTextFieldValue = (fieldKey: EditableTextFieldKey): string => {
    switch (fieldKey) {
      case 'celebrationTitle':
        return draft.celebrationTitle || '';
      case 'coupleNames':
        return draft.partnerTwo.trim()
          ? `${draft.partnerOne.trim()} & ${draft.partnerTwo.trim()}`
          : draft.partnerOne;
      case 'weddingDate':
        return draft.weddingDate || '';
      case 'heroTagline':
        return draft.heroTagline || '';
      case 'welcomeNote':
        return draft.welcomeNote || '';
      case 'storyHeading':
        return (
          draft.sections.find((s) => s.id === 'story')?.customHeading ||
          'Our Celebration Story'
        );
      case 'storyExcerpt':
        return draft.storyExcerpt || '';
      case 'fullStory':
        return draft.fullStory || '';
      case 'wishlistHeading':
        return draft.wishlistAppearance.customHeading || 'Our Gift Wishlist';
      case 'wishlistSupporting':
        return draft.wishlistAppearance.supportingMessage || '';
      case 'rsvpHeading':
        return (
          draft.sections.find((s) => s.id === 'rsvp')?.customHeading ||
          'Confirm Your Presence'
        );
      case 'rsvpButtonLabel':
        return (
          draft.sections.find((s) => s.id === 'rsvp')?.customSubtitle ||
          'Respond to Invitation'
        );
      case 'thankYouHeading':
        return (
          draft.sections.find((s) => s.id === 'thank_you')?.customHeading ||
          `With Gratitude`
        );
      case 'thankYouNote':
        return draft.thankYouNote || '';
      case 'footerMessage':
        return draft.creativeStudio.footerMessage || 'With love,';
      default:
        return '';
    }
  };

  const handleUpdateTextFieldValue = (fieldKey: EditableTextFieldKey, rawValue: string) => {
    onUpdateDraft((prev) => {
      switch (fieldKey) {
        case 'celebrationTitle':
          return { ...prev, celebrationTitle: rawValue.slice(0, 90) };
        case 'coupleNames': {
          if (rawValue.includes('&')) {
            const parts = rawValue.split('&');
            return {
              ...prev,
              partnerOne: (parts[0] || '').trim().slice(0, 60) || prev.partnerOne,
              partnerTwo: parts.slice(1).join('&').trim().slice(0, 60),
            };
          }
          return {
            ...prev,
            partnerOne: rawValue.slice(0, 70),
            partnerTwo: '',
          };
        }
        case 'weddingDate':
          return { ...prev, weddingDate: rawValue.slice(0, 80) };
        case 'heroTagline':
          return { ...prev, heroTagline: rawValue.slice(0, 140) };
        case 'welcomeNote':
          return { ...prev, welcomeNote: rawValue.slice(0, 600) };
        case 'storyHeading':
          return {
            ...prev,
            sections: prev.sections.map((s) =>
              s.id === 'story' ? { ...s, customHeading: rawValue.slice(0, 90) } : s
            ),
          };
        case 'storyExcerpt':
          return { ...prev, storyExcerpt: rawValue.slice(0, 220) };
        case 'fullStory':
          return { ...prev, fullStory: rawValue.slice(0, 1500) };
        case 'wishlistHeading':
          return {
            ...prev,
            wishlistAppearance: {
              ...prev.wishlistAppearance,
              headingPreset: 'custom',
              customHeading: rawValue.slice(0, 90),
            },
          };
        case 'wishlistSupporting':
          return {
            ...prev,
            wishlistAppearance: {
              ...prev.wishlistAppearance,
              showSupportingMessage: true,
              supportingMessage: rawValue.slice(0, 180),
            },
          };
        case 'rsvpHeading':
          return {
            ...prev,
            sections: prev.sections.map((s) =>
              s.id === 'rsvp' ? { ...s, customHeading: rawValue.slice(0, 90) } : s
            ),
          };
        case 'rsvpButtonLabel':
          return {
            ...prev,
            sections: prev.sections.map((s) =>
              s.id === 'rsvp' ? { ...s, customSubtitle: rawValue.slice(0, 60) } : s
            ),
          };
        case 'thankYouHeading':
          return {
            ...prev,
            sections: prev.sections.map((s) =>
              s.id === 'thank_you' ? { ...s, customHeading: rawValue.slice(0, 90) } : s
            ),
          };
        case 'thankYouNote':
          return { ...prev, thankYouNote: rawValue.slice(0, 500) };
        case 'footerMessage':
          return {
            ...prev,
            creativeStudio: {
              ...prev.creativeStudio,
              lastEditedMode: 'creative_studio',
              footerMessage: rawValue.slice(0, 160),
            },
          };
        default:
          return prev;
      }
    });
  };

  // Device-aware Text Style Read / Write
  const getEffectiveTextStyle = (fieldKey: EditableTextFieldKey): CreativeTextElementStyle => {
    const base = draft.creativeStudio.textStyles[fieldKey] || {};
    if (deviceOverrideScope === 'device_only') {
      const vpOverride = draft.creativeStudio.deviceOverrides?.[studioViewport]?.textStyles?.[fieldKey] || {};
      return { ...base, ...vpOverride };
    }
    return base;
  };

  const handleUpdateTextStyle = (
    fieldKey: EditableTextFieldKey,
    patch: Partial<CreativeTextElementStyle>
  ) => {
    onUpdateDraft((prev) => {
      if (deviceOverrideScope === 'device_only') {
        const prevVp = prev.creativeStudio.deviceOverrides?.[studioViewport] || {};
        return {
          ...prev,
          creativeStudio: {
            ...prev.creativeStudio,
            lastEditedMode: 'creative_studio',
            deviceOverrides: {
              ...(prev.creativeStudio.deviceOverrides || {}),
              [studioViewport]: {
                ...prevVp,
                textStyles: {
                  ...(prevVp.textStyles || {}),
                  [fieldKey]: {
                    ...(prevVp.textStyles?.[fieldKey] || {}),
                    ...patch,
                  },
                },
              },
            },
          },
        };
      }
      return {
        ...prev,
        creativeStudio: {
          ...prev.creativeStudio,
          lastEditedMode: 'creative_studio',
          textStyles: {
            ...prev.creativeStudio.textStyles,
            [fieldKey]: {
              ...(prev.creativeStudio.textStyles[fieldKey] || {}),
              ...patch,
            },
          },
        },
      };
    });
  };

  const handleApplyTextStyleGlobally = (fieldKey: EditableTextFieldKey) => {
    const sourceStyle = getEffectiveTextStyle(fieldKey);
    onUpdateDraft((prev) => {
      const nextTextStyles: Partial<Record<EditableTextFieldKey, CreativeTextElementStyle>> = {
        ...prev.creativeStudio.textStyles,
      };
      for (const item of EDITABLE_TEXT_FIELDS_CATALOG) {
        nextTextStyles[item.key] = {
          ...(nextTextStyles[item.key] || {}),
          ...sourceStyle,
        };
      }
      return {
        ...prev,
        ...(sourceStyle.fontPairing
          ? { fontPairing: sourceStyle.fontPairing as WizardStudioDraft['fontPairing'] }
          : {}),
        creativeStudio: {
          ...prev.creativeStudio,
          lastEditedMode: 'creative_studio',
          textStyles: nextTextStyles,
        },
      };
    });
    showTransientNotice('Applied typography & spacing styles globally to all text elements.');
  };

  const handleResetTextStyle = (fieldKey: EditableTextFieldKey) => {
    onUpdateDraft((prev) => {
      const nextStyles = { ...prev.creativeStudio.textStyles };
      delete nextStyles[fieldKey];
      const nextDeviceOverrides = { ...(prev.creativeStudio.deviceOverrides || {}) };
      for (const vp of ['desktop', 'tablet', 'mobile'] as const) {
        if (nextDeviceOverrides[vp]?.textStyles?.[fieldKey]) {
          const vpText = { ...nextDeviceOverrides[vp]!.textStyles };
          delete vpText[fieldKey];
          nextDeviceOverrides[vp] = { ...nextDeviceOverrides[vp], textStyles: vpText };
        }
      }
      return {
        ...prev,
        creativeStudio: {
          ...prev.creativeStudio,
          lastEditedMode: 'creative_studio',
          textStyles: nextStyles,
          deviceOverrides: nextDeviceOverrides,
        },
      };
    });
    showTransientNotice('Reset selected text element styling to theme default.');
  };

  // Device-aware Photo Style Read / Write
  const getEffectivePhotoStyle = (photoKey: 'heroImage' | 'coupleImage'): CreativePhotoElementStyle => {
    const base = draft.creativeStudio.photoStyles[photoKey] || {};
    if (deviceOverrideScope === 'device_only') {
      const vpOverride = draft.creativeStudio.deviceOverrides?.[studioViewport]?.photoStyles?.[photoKey] || {};
      return { ...base, ...vpOverride };
    }
    return base;
  };

  const handleUpdatePhotoStyle = (
    photoKey: 'heroImage' | 'coupleImage',
    patch: Partial<CreativePhotoElementStyle>
  ) => {
    onUpdateDraft((prev) => {
      if (deviceOverrideScope === 'device_only') {
        const prevVp = prev.creativeStudio.deviceOverrides?.[studioViewport] || {};
        return {
          ...prev,
          creativeStudio: {
            ...prev.creativeStudio,
            lastEditedMode: 'creative_studio',
            deviceOverrides: {
              ...(prev.creativeStudio.deviceOverrides || {}),
              [studioViewport]: {
                ...prevVp,
                photoStyles: {
                  ...(prevVp.photoStyles || {}),
                  [photoKey]: {
                    ...(prevVp.photoStyles?.[photoKey] || {}),
                    ...patch,
                  },
                },
              },
            },
          },
        };
      }
      return {
        ...prev,
        creativeStudio: {
          ...prev.creativeStudio,
          lastEditedMode: 'creative_studio',
          photoStyles: {
            ...prev.creativeStudio.photoStyles,
            [photoKey]: {
              ...(prev.creativeStudio.photoStyles[photoKey] || {}),
              ...patch,
            },
          },
        },
      };
    });
  };

  // ==========================================================================
  // Section Style & Ordering Operations
  // ==========================================================================
  const getEffectiveSectionStyle = (sectionId: WebsiteSectionId): CreativeSectionStyleOverride => {
    const base = draft.creativeStudio.sectionStyles[sectionId] || {};
    if (deviceOverrideScope === 'device_only') {
      const vpOverride = draft.creativeStudio.deviceOverrides?.[studioViewport]?.sectionStyles?.[sectionId] || {};
      return { ...base, ...vpOverride };
    }
    return base;
  };

  const handleUpdateSectionStyle = (
    sectionId: WebsiteSectionId,
    patch: Partial<CreativeSectionStyleOverride>
  ) => {
    onUpdateDraft((prev) => {
      if (deviceOverrideScope === 'device_only') {
        const prevVp = prev.creativeStudio.deviceOverrides?.[studioViewport] || {};
        return {
          ...prev,
          creativeStudio: {
            ...prev.creativeStudio,
            lastEditedMode: 'creative_studio',
            deviceOverrides: {
              ...(prev.creativeStudio.deviceOverrides || {}),
              [studioViewport]: {
                ...prevVp,
                sectionStyles: {
                  ...(prevVp.sectionStyles || {}),
                  [sectionId]: {
                    ...(prevVp.sectionStyles?.[sectionId] || {}),
                    ...patch,
                  },
                },
              },
            },
          },
        };
      }
      return {
        ...prev,
        creativeStudio: {
          ...prev.creativeStudio,
          lastEditedMode: 'creative_studio',
          sectionStyles: {
            ...prev.creativeStudio.sectionStyles,
            [sectionId]: {
              ...(prev.creativeStudio.sectionStyles[sectionId] || {}),
              ...patch,
            },
          },
        },
      };
    });
  };

  const handleApplySectionStyleGlobally = (sectionId: WebsiteSectionId) => {
    const sourceStyle = getEffectiveSectionStyle(sectionId);
    onUpdateDraft((prev) => {
      const nextSectionStyles: Partial<Record<WebsiteSectionId, CreativeSectionStyleOverride>> = {
        ...prev.creativeStudio.sectionStyles,
      };
      for (const sec of prev.sections) {
        nextSectionStyles[sec.id] = {
          ...(nextSectionStyles[sec.id] || {}),
          ...sourceStyle,
        };
      }
      return {
        ...prev,
        creativeStudio: {
          ...prev.creativeStudio,
          lastEditedMode: 'creative_studio',
          sectionStyles: nextSectionStyles,
        },
      };
    });
    showTransientNotice('Applied section container styling globally across all sections.');
  };

  const handleResetSectionStyle = (sectionId: WebsiteSectionId) => {
    onUpdateDraft((prev) => {
      const nextStyles = { ...prev.creativeStudio.sectionStyles };
      delete nextStyles[sectionId];
      const nextDeviceOverrides = { ...(prev.creativeStudio.deviceOverrides || {}) };
      for (const vp of ['desktop', 'tablet', 'mobile'] as const) {
        if (nextDeviceOverrides[vp]?.sectionStyles?.[sectionId]) {
          const vpSec = { ...nextDeviceOverrides[vp]!.sectionStyles };
          delete vpSec[sectionId];
          nextDeviceOverrides[vp] = { ...nextDeviceOverrides[vp], sectionStyles: vpSec };
        }
      }
      return {
        ...prev,
        creativeStudio: {
          ...prev.creativeStudio,
          lastEditedMode: 'creative_studio',
          sectionStyles: nextStyles,
          deviceOverrides: nextDeviceOverrides,
        },
      };
    });
    showTransientNotice('Reset section container style to theme default.');
  };

  const handleToggleSectionEnabled = (sectionId: WebsiteSectionId, nextEnabled?: boolean) => {
    const meta = WEBSITE_SECTION_CATALOG.find((c) => c.id === sectionId);
    if (meta?.locked) {
      showTransientNotice(`${meta.label} is a core structural section and remains visible.`);
      return;
    }
    onUpdateDraft((prev) => {
      const nextSections = prev.sections.map((s) =>
        s.id === sectionId
          ? { ...s, enabled: nextEnabled !== undefined ? nextEnabled : !s.enabled }
          : s
      );
      return {
        ...prev,
        sections: nextSections,
        creativeStudio: {
          ...prev.creativeStudio,
          lastEditedMode: 'creative_studio',
        },
      };
    });
  };

  const handleMoveSectionOrder = (sectionId: WebsiteSectionId, direction: -1 | 1) => {
    onUpdateDraft((prev) => {
      const sorted = [...prev.sections].sort((a, b) => a.orderIndex - b.orderIndex);
      const idx = sorted.findIndex((s) => s.id === sectionId);
      const targetIdx = idx + direction;
      if (idx < 0 || targetIdx < 0 || targetIdx >= sorted.length) return prev;
      if (sorted[idx].id === 'welcome' || sorted[targetIdx].id === 'welcome') return prev;
      if (sorted[idx].id === 'footer' || sorted[targetIdx].id === 'footer') return prev;
      const copy = [...sorted];
      const [moved] = copy.splice(idx, 1);
      copy.splice(targetIdx, 0, moved);
      return {
        ...prev,
        sections: copy.map((sec, i) => ({ ...sec, orderIndex: i })),
        creativeStudio: {
          ...prev.creativeStudio,
          lastEditedMode: 'creative_studio',
        },
      };
    });
  };

  const handleDropSectionOnTarget = (targetSectionId: WebsiteSectionId) => {
    if (!draggedSectionId || draggedSectionId === targetSectionId) {
      setDraggedSectionId(null);
      return;
    }
    if (
      draggedSectionId === 'welcome' ||
      draggedSectionId === 'footer' ||
      targetSectionId === 'welcome' ||
      targetSectionId === 'footer'
    ) {
      setDraggedSectionId(null);
      return;
    }
    onUpdateDraft((prev) => {
      const sorted = [...prev.sections].sort((a, b) => a.orderIndex - b.orderIndex);
      const fromIdx = sorted.findIndex((s) => s.id === draggedSectionId);
      const toIdx = sorted.findIndex((s) => s.id === targetSectionId);
      if (fromIdx < 0 || toIdx < 0) return prev;
      const copy = [...sorted];
      const [moved] = copy.splice(fromIdx, 1);
      copy.splice(toIdx, 0, moved);
      return {
        ...prev,
        sections: copy.map((sec, i) => ({ ...sec, orderIndex: i })),
        creativeStudio: {
          ...prev.creativeStudio,
          lastEditedMode: 'creative_studio',
        },
      };
    });
    setDraggedSectionId(null);
  };

  // ==========================================================================
  // Section 6: Hierarchical Layers Operations (Rename, Hide, Lock, Z-Order, Duplicate)
  // ==========================================================================
  const handleToggleLayerVisibility = (layerId: string) => {
    const node = layerTree.find((n) => n.id === layerId);
    if (!node) return;
    if (node.kind === 'custom_block' && node.blockId) {
      handleToggleCustomBlockVisibility(node.blockId);
      return;
    }
    if ((node.kind === 'section' || node.kind === 'functional_module') && node.sectionId) {
      if (node.sectionId === 'welcome' || node.sectionId === 'footer') {
        showTransientNotice(`${node.label} is a core structural section and remains visible.`);
        return;
      }
      handleToggleSectionEnabled(node.sectionId);
      return;
    }
    onUpdateDraft((prev) => ({
      ...prev,
      creativeStudio: updateCreativeLayerMeta(prev.creativeStudio, layerId, {
        visible: !node.visible,
      }),
    }));
  };

  const handleToggleLayerLock = (layerId: string) => {
    const node = layerTree.find((n) => n.id === layerId);
    if (!node) return;
    if (node.kind === 'custom_block' && node.blockId) {
      handleToggleCustomBlockLock(node.blockId);
      return;
    }
    onUpdateDraft((prev) => ({
      ...prev,
      creativeStudio: updateCreativeLayerMeta(prev.creativeStudio, layerId, {
        locked: !node.locked,
      }),
    }));
  };

  const handleRenameLayerCommit = (layerId: string, newLabel: string) => {
    const clean = newLabel.trim().slice(0, 60);
    setRenamingLayerId(null);
    if (!clean) return;
    onUpdateDraft((prev) => ({
      ...prev,
      creativeStudio: updateCreativeLayerMeta(prev.creativeStudio, layerId, {
        customLabel: clean,
      }),
    }));
    showTransientNotice(`Renamed layer to "${clean}".`);
  };

  const handleLayerOrderStep = (
    layerId: string,
    action: 'forward' | 'backward' | 'front' | 'back'
  ) => {
    const node = layerTree.find((n) => n.id === layerId);
    if (!node) return;
    if (node.kind === 'custom_block' && node.blockId) {
      onUpdateDraft((prev) => {
        const blocks = [...prev.creativeStudio.customBlocks];
        const idx = blocks.findIndex((b) => b.id === node.blockId);
        let nextBlocks = blocks;
        if (idx >= 0) {
          const targetIdx =
            action === 'front'
              ? 0
              : action === 'back'
              ? blocks.length - 1
              : action === 'forward'
              ? Math.max(0, idx - 1)
              : Math.min(blocks.length - 1, idx + 1);
          if (targetIdx !== idx) {
            const copy = [...blocks];
            const [moved] = copy.splice(idx, 1);
            copy.splice(targetIdx, 0, moved);
            nextBlocks = copy.map((b, i) => ({ ...b, order: i + 1, orderIndex: i + 1 }));
          }
        }
        const withZ = applyCreativeLayerZOrderStep(
          { ...prev.creativeStudio, customBlocks: nextBlocks },
          layerId,
          action
        );
        return {
          ...prev,
          creativeStudio: withZ,
        };
      });
      return;
    }
    if ((node.kind === 'section' || node.kind === 'functional_module') && node.sectionId) {
      if (action === 'forward' || action === 'front') {
        handleMoveSectionOrder(node.sectionId, -1);
      } else {
        handleMoveSectionOrder(node.sectionId, 1);
      }
      onUpdateDraft((prev) => ({
        ...prev,
        creativeStudio: applyCreativeLayerZOrderStep(prev.creativeStudio, layerId, action),
      }));
      return;
    }
    const currentIdx = node.orderIndex ?? 0;
    const nextIdx =
      action === 'front'
        ? Math.max(0, currentIdx - 10)
        : action === 'back'
        ? currentIdx + 10
        : action === 'forward'
        ? Math.max(0, currentIdx - 1)
        : currentIdx + 1;
    onUpdateDraft((prev) => ({
      ...prev,
      creativeStudio: applyCreativeLayerZOrderStep(
        updateCreativeLayerMeta(prev.creativeStudio, layerId, {
          orderIndex: nextIdx,
        }),
        layerId,
        action
      ),
    }));
  };

  const handleDuplicateLayerNode = (layerId: string) => {
    const node = layerTree.find((n) => n.id === layerId);
    if (!node) return;
    if (node.kind === 'custom_block' && node.blockId) {
      handleDuplicateCustomBlock(node.blockId);
      return;
    }
    if (node.textFieldKey) {
      const textVal = getTextFieldValue(node.textFieldKey);
      const newBlock = createDefaultCustomBlock(
        node.textFieldKey === 'coupleNames' || node.textFieldKey === 'celebrationTitle'
          ? 'heading'
          : 'paragraph',
        (draft.creativeStudio.customBlocks || []).length + 1,
        'after_hero'
      );
      newBlock.headingText = node.label;
      newBlock.bodyText = textVal;
      onUpdateDraft((prev) => ({
        ...prev,
        creativeStudio: {
          ...prev.creativeStudio,
          lastEditedMode: 'creative_studio',
          customBlocks: [...(prev.creativeStudio.customBlocks || []), newBlock],
        },
      }));
      showTransientNotice(`Duplicated ${node.label} as a custom block.`);
      return;
    }
    if (node.photoFieldKey) {
      const newBlock = createDefaultCustomBlock(
        'photograph',
        (draft.creativeStudio.customBlocks || []).length + 1,
        'after_hero'
      );
      newBlock.imageUrl =
        node.photoFieldKey === 'heroImage' ? draft.heroImage : draft.coupleImage;
      onUpdateDraft((prev) => ({
        ...prev,
        creativeStudio: {
          ...prev.creativeStudio,
          lastEditedMode: 'creative_studio',
          customBlocks: [...(prev.creativeStudio.customBlocks || []), newBlock],
        },
      }));
      showTransientNotice(`Duplicated ${node.label} as a photograph block.`);
    }
  };

  // ==========================================================================
  // Custom Block Operations (12 Structured Block Types)
  // ==========================================================================
  const handleAddCustomBlock = (
    type: CreativeBlockType,
    slotOverride?: 'after_hero' | 'before_wishlist' | 'after_wishlist' | 'before_footer'
  ) => {
    const slot = slotOverride || targetInsertSlot;
    const newBlock = createDefaultCustomBlock(
      type,
      (draft.creativeStudio.customBlocks || []).length + 1,
      slot
    );
    onUpdateDraft((prev) => ({
      ...prev,
      creativeStudio: {
        ...prev.creativeStudio,
        lastEditedMode: 'creative_studio',
        customBlocks: [...(prev.creativeStudio.customBlocks || []), newBlock],
      },
    }));
    setSelectedElement({
      kind: 'block',
      elementId: `block:${newBlock.id}`,
      blockId: newBlock.id,
      label: `Custom Block (${type.replace(/_/g, ' ')})`,
    });
    if (
      !capabilities.canAddMoreCustomBlocks &&
      capabilities.maxCustomBlocks !== 'unlimited'
    ) {
      showTransientNotice(
        `Added ${type.replace(/_/g, ' ')} block in Free Preview. Upgrade to publish more than ${capabilities.maxCustomBlocks} custom blocks.`
      );
    } else {
      showTransientNotice(`Added ${type.replace(/_/g, ' ')} block to canvas.`);
    }
  };

  const handleUpdateCustomBlock = (
    blockId: string,
    patch: Partial<CreativeCustomBlock>
  ) => {
    onUpdateDraft((prev) => ({
      ...prev,
      creativeStudio: {
        ...prev.creativeStudio,
        lastEditedMode: 'creative_studio',
        customBlocks: prev.creativeStudio.customBlocks.map((b) =>
          b.id === blockId && !b.locked ? { ...b, ...patch } : b
        ),
      },
    }));
  };

  const handleUpdateCustomBlockText = (
    blockId: string,
    field: 'headingText' | 'bodyText' | 'quoteAttribution' | 'buttonLabel',
    value: string
  ) => {
    handleUpdateCustomBlock(blockId, {
      [field]: sanitizeCreativeText(value, field === 'bodyText' ? 1200 : 180),
    });
  };

  const handleMoveCustomBlock = (blockId: string, direction: -1 | 1) => {
    onUpdateDraft((prev) => {
      const blocks = [...prev.creativeStudio.customBlocks];
      const idx = blocks.findIndex((b) => b.id === blockId);
      const targetIdx = idx + direction;
      if (idx < 0 || targetIdx < 0 || targetIdx >= blocks.length) return prev;
      const [moved] = blocks.splice(idx, 1);
      blocks.splice(targetIdx, 0, moved);
      return {
        ...prev,
        creativeStudio: {
          ...prev.creativeStudio,
          lastEditedMode: 'creative_studio',
          customBlocks: blocks.map((b, i) => ({ ...b, order: i + 1 })),
        },
      };
    });
  };

  const handleDuplicateCustomBlock = (blockId: string) => {
    onUpdateDraft((prev) => {
      const idx = prev.creativeStudio.customBlocks.findIndex((b) => b.id === blockId);
      if (idx < 0) return prev;
      const source = prev.creativeStudio.customBlocks[idx];
      const clone: CreativeCustomBlock = {
        ...source,
        id: `cblk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        locked: false,
        order: idx + 2,
      };
      const next = [...prev.creativeStudio.customBlocks];
      next.splice(idx + 1, 0, clone);
      return {
        ...prev,
        creativeStudio: {
          ...prev.creativeStudio,
          lastEditedMode: 'creative_studio',
          customBlocks: next.map((b, i) => ({ ...b, order: i + 1 })),
        },
      };
    });
    showTransientNotice('Duplicated custom block.');
  };

  const handleToggleCustomBlockVisibility = (blockId: string) => {
    onUpdateDraft((prev) => ({
      ...prev,
      creativeStudio: {
        ...prev.creativeStudio,
        lastEditedMode: 'creative_studio',
        customBlocks: prev.creativeStudio.customBlocks.map((b) =>
          b.id === blockId ? { ...b, enabled: !b.enabled } : b
        ),
      },
    }));
  };

  const handleToggleCustomBlockLock = (blockId: string) => {
    onUpdateDraft((prev) => ({
      ...prev,
      creativeStudio: {
        ...prev.creativeStudio,
        lastEditedMode: 'creative_studio',
        customBlocks: prev.creativeStudio.customBlocks.map((b) =>
          b.id === blockId ? { ...b, locked: !b.locked } : b
        ),
      },
    }));
  };

  const handleRemoveCustomBlock = (blockId: string) => {
    const target = draft.creativeStudio.customBlocks.find((b) => b.id === blockId);
    if (target?.locked) {
      showTransientNotice('This block is locked. Unlock it in Layers before deleting.');
      return;
    }
    onUpdateDraft((prev) => ({
      ...prev,
      creativeStudio: {
        ...prev.creativeStudio,
        lastEditedMode: 'creative_studio',
        customBlocks: prev.creativeStudio.customBlocks.filter((b) => b.id !== blockId),
      },
    }));
    if (selectedElement.blockId === blockId) {
      setSelectedElement({
        kind: 'text',
        elementId: 'text:coupleNames',
        textFieldKey: 'coupleNames',
        sectionId: 'welcome',
        label: 'Honoree / Couple Names',
      });
    }
    showTransientNotice('Removed custom block.');
  };

  const handleResetCustomBlockStyle = (blockId: string) => {
    onUpdateDraft((prev) => ({
      ...prev,
      creativeStudio: {
        ...prev.creativeStudio,
        lastEditedMode: 'creative_studio',
        customBlocks: prev.creativeStudio.customBlocks.map((b) =>
          b.id === blockId
            ? {
                ...b,
                backgroundColor: undefined,
                textColor: undefined,
                borderColor: undefined,
                borderRadiusPx: 20,
                paddingScale: 'md',
                maxWidth: 'standard',
                alignment: 'center',
                opacityPct: 100,
                fontSizePx: undefined,
                letterSpacingPx: undefined,
                lineHeightNum: undefined,
                widthPct: 100,
                heightPx: undefined,
                rotationDeg: 0,
                paddingPx: undefined,
                marginPx: 0,
                animationDurationMs: 500,
                animationDelayMs: 0,
              }
            : b
        ),
      },
    }));
    showTransientNotice('Reset custom block styling.');
  };

  const handleUploadImageFile = async (
    file: File,
    onResolvedUrl: (url: string) => void,
    targetKey: string
  ) => {
    setUploadingPhotoTarget(targetKey);
    try {
      const res = await uploadStudioImage({
        fileOrUrl: file,
        weddingId: 'studio-photo',
        category: 'hero',
      });
      if (res.url) {
        onResolvedUrl(res.url);
        showTransientNotice('Photograph updated on canvas.');
      }
    } catch {
      showTransientNotice('Could not process image file. Please try another JPG/PNG/WebP image.');
    } finally {
      setUploadingPhotoTarget(null);
    }
  };

  // ==========================================================================
  // Section 8: Device Override Scope Banner in Contextual Properties Panel
  // ==========================================================================
  const renderDeviceOverrideScopeSelector = () => {
    const viewportLabel =
      studioViewport === 'mobile'
        ? 'Mobile Only'
        : studioViewport === 'tablet'
        ? 'Tablet Only'
        : 'Desktop Only';
    return (
      <div
        data-testid="device-override-scope-banner"
        className="p-2.5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-1.5"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#782F40]">
            Responsive Styling Scope
          </span>
          <span className="text-[10px] font-semibold text-[#262626]/70">
            {deviceOverrideScope === 'all' ? 'Applies to All Devices' : `Applies to ${viewportLabel}`}
          </span>
        </div>
        <div
          data-testid="device-override-scope-toggle"
          className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-white border border-[#E4D5C3]"
        >
          <button
            type="button"
            data-testid="device-scope-all-btn"
            onClick={() => setDeviceOverrideScope('all')}
            className={`py-1 px-2 rounded-md text-[10px] font-bold cursor-pointer transition-colors ${
              deviceOverrideScope === 'all'
                ? 'bg-[#782F40] text-white'
                : 'text-[#262626]/75 hover:text-[#782F40]'
            }`}
          >
            All Devices
          </button>
          <button
            type="button"
            data-testid="device-scope-current-btn"
            onClick={() => setDeviceOverrideScope('device_only')}
            className={`py-1 px-2 rounded-md text-[10px] font-bold cursor-pointer transition-colors ${
              deviceOverrideScope === 'device_only'
                ? 'bg-[#782F40] text-white'
                : 'text-[#262626]/75 hover:text-[#782F40]'
            }`}
          >
            {viewportLabel}
          </button>
        </div>
      </div>
    );
  };

  // ==========================================================================
  // Left Panel Content Renderer (9 Canva-Inspired Tool Panels)
  // ==========================================================================
  const renderLeftToolPanelContent = () => {
    switch (activeLeftTool) {
      case 'design': {
        const currentPresetId =
          draft.designPresetId || draft.creativeStudio?.designPresetId || ALL_WEBSITE_DESIGN_PRESETS[0].id;
        const isBlank =
          draft.creativeStudio?.canvasState === 'blank_empty' ||
          Boolean(draft.creativeStudio?.isBlankCanvas);
        const filteredPresets =
          presetTierFilter === 'all'
            ? ALL_WEBSITE_DESIGN_PRESETS
            : ALL_WEBSITE_DESIGN_PRESETS.filter((p) => p.tierId === presetTierFilter);
        const activeTierOrder =
          MEMBERSHIP_PLANS.find((p) => p.id === currentTierSlug)?.tierOrder ?? 0;

        return (
          <div className="space-y-4">
            {/* 3 Starting Choices: Auto Design | Manual Design | Blank Canvas */}
            <div
              data-testid="manual-mode-starting-options"
              className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-2"
            >
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#782F40]">
                Design Starting Choice
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  data-testid="start-choice-auto-btn"
                  onClick={() => {
                    setDesignSubTab('presets');
                    onUpdateDraft((prev) => ({
                      ...prev,
                      creativeStudio: {
                        ...prev.creativeStudio,
                        canvasState: 'designed',
                        isBlankCanvas: false,
                        manualStartOption: 'auto_design',
                      },
                    }));
                  }}
                  className={`p-2 rounded-xl border text-left cursor-pointer transition-all ${
                    !isBlank && designSubTab === 'presets'
                      ? 'border-[#782F40] bg-[#782F40] text-white'
                      : 'border-[#E4D5C3] bg-white text-[#1C1412] hover:border-[#B89A5E]'
                  }`}
                >
                  <div className="text-[10px] font-bold leading-tight">Auto Design</div>
                  <div className="text-[8px] opacity-80 mt-0.5 leading-tight">
                    30 full sites
                  </div>
                </button>
                <button
                  type="button"
                  data-testid="manual-start-customise-current-btn"
                  onClick={() => {
                    onUpdateDraft((prev) => ({
                      ...prev,
                      creativeStudio: {
                        ...prev.creativeStudio,
                        canvasState: 'designed',
                        isBlankCanvas: false,
                        manualStartOption: 'manual_design',
                      },
                    }));
                    showTransientNotice('Editing active celebration design freely in Manual Mode.');
                  }}
                  className={`p-2 rounded-xl border text-left cursor-pointer transition-all ${
                    !isBlank && designSubTab !== 'presets'
                      ? 'border-[#782F40] bg-[#782F40] text-white'
                      : 'border-[#E4D5C3] bg-white text-[#1C1412] hover:border-[#B89A5E]'
                  }`}
                >
                  <div className="text-[10px] font-bold leading-tight">Manual Design</div>
                  <div className="text-[8px] opacity-80 mt-0.5 leading-tight">
                    Move &amp; resize
                  </div>
                </button>
                <button
                  type="button"
                  data-testid="manual-start-blank-canvas-btn"
                  onClick={() => setBlankCanvasConfirmOpen(true)}
                  className={`p-2 rounded-xl border text-left cursor-pointer transition-all ${
                    isBlank
                      ? 'border-[#782F40] bg-[#782F40] text-white'
                      : 'border-[#E4D5C3] bg-white text-[#1C1412] hover:border-[#B89A5E]'
                  }`}
                >
                  <div className="text-[10px] font-bold leading-tight">Blank Canvas</div>
                  <div className="text-[8px] opacity-80 mt-0.5 leading-tight">
                    Start empty
                  </div>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3]">
              {(
                [
                  { id: 'presets', label: 'Designs (30)' },
                  { id: 'themes', label: 'Themes' },
                  { id: 'heroes', label: 'Headers' },
                  { id: 'layouts', label: 'Layouts' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  data-testid={`creative-design-subtab-${tab.id}`}
                  onClick={() => setDesignSubTab(tab.id)}
                  className={`py-1.5 px-1 rounded-lg text-[10px] font-semibold cursor-pointer transition-colors ${
                    designSubTab === tab.id
                      ? 'bg-[#782F40] text-white'
                      : 'text-[#262626]/75 hover:text-[#782F40]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {designSubTab === 'presets' && (
              <div className="space-y-2.5" data-testid="creative-auto-design-presets-list">
                <p className="text-[11px] text-[#262626]/70">
                  Complete celebration website designs with distinct compositions, fonts, framing &amp; backdrops. Preview all 30 freely in drafts.
                </p>
                <div className="flex flex-wrap gap-1">
                  {(
                    [
                      { id: 'all', label: 'All (30)' },
                      { id: 'shubh', label: 'Shubh (3)' },
                      { id: 'samriddhi', label: 'Samriddhi' },
                      { id: 'saubhagya', label: 'Saubhagya' },
                      { id: 'utsav', label: 'Utsav' },
                      { id: 'maharaja', label: 'Maharaja' },
                      { id: 'rajsi', label: 'Rajsi' },
                      { id: 'shahi', label: 'Shahi' },
                    ] as const
                  ).map((tierBtn) => (
                    <button
                      key={tierBtn.id}
                      type="button"
                      onClick={() => setPresetTierFilter(tierBtn.id)}
                      className={`px-2 py-0.5 rounded-md border text-[9px] font-bold cursor-pointer ${
                        presetTierFilter === tierBtn.id
                          ? 'border-[#782F40] bg-[#782F40] text-white'
                          : 'border-[#E4D5C3] bg-white text-[#262626]/80'
                      }`}
                    >
                      {tierBtn.label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-1 gap-2.5">
                  {filteredPresets.map((preset) => {
                    const isSelected = currentPresetId === preset.id && !isBlank;
                    const isUnlocked = activeTierOrder >= preset.minTierOrder;
                    const compMeta = COMPOSITION_DESCRIPTIONS[preset.compositionType];
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        data-testid={`creative-design-preset-${preset.id}`}
                        onClick={() => handleRequestDesignPresetSwitch(preset.id)}
                        className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer space-y-2 ${
                          isSelected
                            ? 'border-[#782F40] bg-[#782F40]/5 ring-1 ring-[#782F40]'
                            : 'border-[#E4D5C3] bg-white hover:border-[#B89A5E]'
                        }`}
                      >
                        <WebsiteDesignThumbnail
                          preset={preset}
                          sampleTitle={draft.celebrationTitle || 'Wedding Celebration'}
                          sampleNames={
                            draft.partnerTwo
                              ? `${draft.partnerOne} & ${draft.partnerTwo}`
                              : draft.partnerOne
                          }
                          compact
                        />
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-[#1C1412] truncate">
                              {preset.orderIndex}. {preset.name}
                            </div>
                            <div className="text-[10px] text-[#262626]/65 truncate">
                              {compMeta?.label || preset.compositionLabel}
                            </div>
                          </div>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase shrink-0 ${
                              isUnlocked
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                : 'bg-amber-50 text-amber-900 border border-amber-200'
                            }`}
                          >
                            {preset.tierLabel}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {designSubTab === 'themes' && (
              <div className="space-y-2.5">
                <p className="text-[11px] text-[#262626]/70">
                  Colour &amp; surface themes (23). Selecting a theme updates palette colours while keeping your content.
                </p>
                <div className="grid grid-cols-1 gap-2.5">
                  {ALL_WEBSITE_THEMES.map((theme) => {
                    const isSelected = draft.selectedThemeId === theme.id;
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        data-testid={`creative-theme-card-${theme.id}`}
                        onClick={() => handleRequestThemeSwitch(theme.id)}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-3 ${
                          isSelected
                            ? 'border-[#782F40] bg-[#782F40]/5 ring-1 ring-[#782F40]'
                            : 'border-[#E4D5C3] bg-white hover:border-[#B89A5E]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-[#1C1412] truncate">
                              {theme.name}
                            </span>
                            {theme.tierCategory === 'exclusive' && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[9px] font-bold uppercase">
                                Luxury
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[#262626]/65 truncate mt-0.5">
                            {theme.tagline}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {[theme.primaryColor, theme.accentColor, theme.canvasBg].map(
                            (col, idx) => (
                              <span
                                key={idx}
                                className="w-4 h-4 rounded-full border border-black/15"
                                style={{ backgroundColor: col }}
                              />
                            )
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {designSubTab === 'heroes' && (
              <div className="space-y-3">
                <p className="text-[11px] text-[#262626]/70">
                  Choose from 30 distinctive Header &amp; Hero architectures and fine-tune tagline, photo placement &amp; ornament intensity.
                </p>

                {/* Hero Fine-Tuning Controls */}
                <div className="p-2.5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-2">
                  <div>
                    <label className="block text-[10px] font-bold text-[#782F40] mb-1">
                      Hero Tagline
                    </label>
                    <input
                      type="text"
                      data-testid="manual-hero-tagline-input"
                      value={draft.heroTagline || ''}
                      onChange={(e) =>
                        onUpdateDraft((prev) => ({
                          ...prev,
                          heroTagline: e.target.value.slice(0, 140),
                        }))
                      }
                      placeholder="Short ceremonial welcome tagline"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#E4D5C3] bg-white text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] font-bold text-[#1C1412] mb-1">
                        Hero Photo Placement
                      </label>
                      <select
                        aria-label="Hero photo placement"
                        data-testid="manual-hero-placement-select"
                        value={draft.heroPhotoPlacement || 'auto'}
                        onChange={(e) =>
                          onUpdateDraft((prev) => ({
                            ...prev,
                            heroPhotoPlacement: e.target.value as WizardStudioDraft['heroPhotoPlacement'],
                          }))
                        }
                        className="w-full px-2 py-1 rounded-lg border border-[#E4D5C3] bg-white text-[11px]"
                      >
                        <option value="auto">Auto (By Design)</option>
                        <option value="top">Top Framed</option>
                        <option value="left">Left Split</option>
                        <option value="right">Right Split</option>
                        <option value="center">Center Medallion</option>
                        <option value="background">Full Backdrop</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-[#1C1412] mb-1">
                        Decor Intensity
                      </label>
                      <select
                        aria-label="Hero decor intensity"
                        data-testid="manual-hero-decor-select"
                        value={draft.heroDecorIntensity || 'balanced'}
                        onChange={(e) =>
                          onUpdateDraft((prev) => ({
                            ...prev,
                            heroDecorIntensity: e.target.value as WizardStudioDraft['heroDecorIntensity'],
                          }))
                        }
                        className="w-full px-2 py-1 rounded-lg border border-[#E4D5C3] bg-white text-[11px]"
                      >
                        <option value="minimal">Minimal</option>
                        <option value="balanced">Balanced</option>
                        <option value="ornate">Ornate</option>
                      </select>
                    </div>
                  </div>
                  <label className="flex items-center justify-between text-[11px] font-semibold pt-0.5 cursor-pointer">
                    <span>Animated Hero Divider</span>
                    <input
                      type="checkbox"
                      checked={Boolean(draft.heroAnimatedDivider)}
                      onChange={(e) =>
                        onUpdateDraft((prev) => ({
                          ...prev,
                          heroAnimatedDivider: e.target.checked,
                        }))
                      }
                      className="accent-[#782F40]"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-1 gap-3">
                  {HERO_DESIGNS_CATALOG.map((hero, heroIdx) => {
                    const isSelected = draft.heroDesignId === hero.id;
                    const currentTierOrder =
                      MEMBERSHIP_PLANS.find((p) => p.id === currentTierSlug)?.tierOrder ?? 0;
                    const isUnlocked = currentTierOrder >= hero.minTierOrder;
                    const orderNumber = heroIdx + 1;
                    return (
                      <button
                        key={hero.id}
                        type="button"
                        data-testid={`creative-hero-card-${hero.id}`}
                        onClick={() => {
                          onUpdateDraft((prev) => ({
                            ...prev,
                            heroDesignId: hero.id as HeroDesignId,
                            heroPhotoFrameId: hero.defaultFrameId,
                            heroDividerId: hero.defaultDividerId,
                            creativeStudio: {
                              ...prev.creativeStudio,
                              lastEditedMode: 'creative_studio',
                            },
                          }));
                          showTransientNotice(
                            isUnlocked
                              ? `Selected ${hero.name} header design.`
                              : `Previewing ${hero.name} (${hero.tierName} plan required to publish).`
                          );
                        }}
                        className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer space-y-2 ${
                          isSelected
                            ? 'border-[#782F40] bg-[#782F40]/5 ring-1 ring-[#782F40]'
                            : 'border-[#E4D5C3] bg-white hover:border-[#B89A5E]'
                        }`}
                      >
                        <HeroDesignThumbnail
                          spec={hero}
                          primaryColor={draft.primaryColor}
                          accentColor={draft.accentColor}
                          canvasBg={draft.canvasBg}
                          honoreeSample={
                            draft.partnerTwo
                              ? `${draft.partnerOne} & ${draft.partnerTwo}`
                              : draft.partnerOne
                          }
                          occasionSample={draft.celebrationTitle || 'Celebration'}
                        />
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#1C1412] truncate">
                            {orderNumber}. {hero.name}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                              isUnlocked
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                : 'bg-amber-50 text-amber-900 border border-amber-200'
                            }`}
                          >
                            {hero.tierName}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {designSubTab === 'layouts' && (
              <div className="space-y-2.5">
                <p className="text-[11px] text-[#262626]/70">
                  Switch between ShagunShri’s 3 responsive website structures without losing any content.
                </p>
                {WEBSITE_LAYOUT_OPTIONS.map((layout) => {
                  const isSelected = draft.websiteLayout === layout.id;
                  return (
                    <button
                      key={layout.id}
                      type="button"
                      onClick={() => {
                        onUpdateDraft((prev) => ({
                          ...prev,
                          websiteLayout: layout.id as WebsiteLayoutStyleId,
                          creativeStudio: {
                            ...prev.creativeStudio,
                            lastEditedMode: 'creative_studio',
                          },
                        }));
                        showTransientNotice(`Switched layout to ${layout.label}.`);
                      }}
                      className={`w-full p-3.5 rounded-xl border text-left cursor-pointer transition-all space-y-1 ${
                        isSelected
                          ? 'border-[#782F40] bg-[#782F40]/5 ring-1 ring-[#782F40]'
                          : 'border-[#E4D5C3] bg-white hover:border-[#B89A5E]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#1C1412]">{layout.label}</span>
                        <span className="text-[10px] font-semibold text-[#782F40]">
                          {layout.badge}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#262626]/70 leading-relaxed">
                        {layout.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      }

      case 'elements': {
        const filteredCatalog =
          elementCategoryFilter === 'all'
            ? CREATIVE_BLOCK_LIBRARY_CATALOG
            : CREATIVE_BLOCK_LIBRARY_CATALOG.filter(
                (item) => item.category === elementCategoryFilter
              );
        return (
          <div className="space-y-4">
            <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold text-[#782F40]">Target Canvas Slot</span>
                <span className="text-[#262626]/70">
                  {(draft.creativeStudio.customBlocks || []).length} /{' '}
                  {capabilities.maxCustomBlocks === 'unlimited'
                    ? '∞'
                    : capabilities.maxCustomBlocks}{' '}
                  blocks
                </span>
              </div>
              <select
                aria-label="Target canvas slot for new custom blocks"
                value={targetInsertSlot}
                onChange={(e) =>
                  setTargetInsertSlot(
                    e.target.value as
                      | 'after_hero'
                      | 'before_wishlist'
                      | 'after_wishlist'
                      | 'before_footer'
                  )
                }
                className="w-full px-2.5 py-1.5 rounded-lg border border-[#E4D5C3] bg-white text-xs font-semibold text-[#1C1412]"
              >
                <option value="after_hero">After Hero Banner</option>
                <option value="before_wishlist">Above Gift Wishlist</option>
                <option value="after_wishlist">Below Gift Wishlist</option>
                <option value="before_footer">Above Website Footer</option>
              </select>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold text-[#1C1412]">
                Elements &amp; Celebration Modules ({CREATIVE_BLOCK_LIBRARY_CATALOG.length})
              </div>
              <div className="flex flex-wrap gap-1">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'typography', label: 'Text' },
                    { id: 'media', label: 'Photos' },
                    { id: 'layout', label: 'Layout' },
                    { id: 'decorative', label: 'Decor' },
                    { id: 'modules', label: 'Modules' },
                  ] as const
                ).map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    data-testid={`element-category-${cat.id}`}
                    onClick={() => setElementCategoryFilter(cat.id)}
                    className={`px-2 py-0.5 rounded-md border text-[10px] font-bold cursor-pointer ${
                      elementCategoryFilter === cat.id
                        ? 'border-[#782F40] bg-[#782F40] text-white'
                        : 'border-[#E4D5C3] bg-white text-[#262626]/80'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {filteredCatalog.map((blk) => (
                  <button
                    key={blk.type}
                    type="button"
                    data-testid={`add-custom-block-${blk.type}`}
                    onClick={() => handleAddCustomBlock(blk.type)}
                    className="p-2.5 rounded-xl border border-[#E4D5C3] bg-white hover:border-[#782F40] hover:bg-[#782F40]/5 text-left transition-all cursor-pointer flex flex-col justify-between gap-1.5"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold text-[#1C1412] leading-snug">
                        {blk.label}
                      </span>
                      <Plus className="w-3.5 h-3.5 text-[#782F40] shrink-0" />
                    </div>
                    <p className="text-[10px] text-[#262626]/65 line-clamp-2">
                      {blk.shortDescription || blk.description}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {/* Hero Decorative Dividers (25) */}
            <div className="space-y-2 pt-2 border-t border-[#E4D5C3]">
              <div className="text-xs font-bold text-[#1C1412]">
                Hero Decorative Dividers (25)
              </div>
              <div className="grid grid-cols-2 gap-1.5 max-h-48 overflow-y-auto pr-1">
                {HERO_DECORATIVE_DIVIDERS.map((div) => (
                  <button
                    key={div.id}
                    type="button"
                    onClick={() => {
                      onUpdateDraft((prev) => ({
                        ...prev,
                        heroDividerId: div.id as HeroDividerId,
                      }));
                      showTransientNotice(`Applied ${div.name} divider.`);
                    }}
                    className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold text-left truncate cursor-pointer ${
                      draft.heroDividerId === div.id
                        ? 'border-[#782F40] bg-[#782F40] text-white'
                        : 'border-[#E4D5C3] bg-white hover:border-[#B89A5E]'
                    }`}
                  >
                    {div.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Hero Photo Frames (15) */}
            <div className="space-y-2 pt-2 border-t border-[#E4D5C3]">
              <div className="text-xs font-bold text-[#1C1412]">
                Hero Photograph Frames (15)
              </div>
              <div className="grid grid-cols-2 gap-1.5 max-h-48 overflow-y-auto pr-1">
                {HERO_PHOTO_FRAMES.map((frame) => (
                  <button
                    key={frame.id}
                    type="button"
                    onClick={() => {
                      onUpdateDraft((prev) => ({
                        ...prev,
                        heroPhotoFrameId: frame.id as HeroPhotoFrameId,
                      }));
                      showTransientNotice(`Applied ${frame.name} frame.`);
                    }}
                    className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold text-left truncate cursor-pointer ${
                      draft.heroPhotoFrameId === frame.id
                        ? 'border-[#782F40] bg-[#782F40] text-white'
                        : 'border-[#E4D5C3] bg-white hover:border-[#B89A5E]'
                    }`}
                  >
                    {frame.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        );
      }

      case 'text': {
        return (
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="text-xs font-bold text-[#1C1412]">
                Add New Text Block to Canvas
              </div>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => handleAddCustomBlock('heading')}
                  className="p-2.5 rounded-xl border border-[#E4D5C3] bg-white hover:border-[#782F40] text-center cursor-pointer"
                >
                  <div className="font-serif-luxury text-sm font-bold text-[#782F40]">Heading</div>
                  <div className="text-[10px] text-[#262626]/65">+ Add H2</div>
                </button>
                <button
                  type="button"
                  onClick={() => handleAddCustomBlock('paragraph')}
                  className="p-2.5 rounded-xl border border-[#E4D5C3] bg-white hover:border-[#782F40] text-center cursor-pointer"
                >
                  <div className="text-xs font-semibold text-[#1C1412]">Paragraph</div>
                  <div className="text-[10px] text-[#262626]/65">+ Add Body</div>
                </button>
                <button
                  type="button"
                  onClick={() => handleAddCustomBlock('quote')}
                  className="p-2.5 rounded-xl border border-[#E4D5C3] bg-white hover:border-[#782F40] text-center cursor-pointer"
                >
                  <div className="font-serif-luxury italic text-xs font-bold text-[#B89A5E]">
                    “Quote”
                  </div>
                  <div className="text-[10px] text-[#262626]/65">+ Callout</div>
                </button>
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-[#E4D5C3]">
              <div className="text-xs font-bold text-[#1C1412]">
                Edit Website Text Elements Directly
              </div>
              <p className="text-[11px] text-[#262626]/70">
                Click any text element below (or directly on the canvas) to edit its wording and typography in the right Properties panel.
              </p>
              <div className="space-y-1.5">
                {EDITABLE_TEXT_FIELDS_CATALOG.map((item) => {
                  const isSelected =
                    selectedElement.kind === 'text' &&
                    selectedElement.textFieldKey === item.key;
                  const currentVal = getTextFieldValue(item.key);
                  return (
                    <button
                      key={item.key}
                      type="button"
                      data-testid={`select-text-field-${item.key}`}
                      onClick={() => {
                        setSelectedElement({
                          kind: 'text',
                          elementId: `text:${item.key}`,
                          textFieldKey: item.key,
                          sectionId: item.sectionId,
                          label: item.label,
                        });
                        setMobileSheetMode('properties');
                      }}
                      className={`w-full p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        isSelected
                          ? 'border-[#782F40] bg-[#782F40]/5 ring-1 ring-[#782F40]'
                          : 'border-[#E4D5C3] bg-white hover:border-[#B89A5E]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#1C1412]">{item.label}</span>
                        <span className="text-[10px] uppercase tracking-wider text-[#782F40] font-semibold">
                          Edit
                        </span>
                      </div>
                      <p className="text-[11px] text-[#262626]/70 truncate mt-0.5">
                        {currentVal || 'Empty — click to add text'}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        );
      }

      case 'photos': {
        return (
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="text-xs font-bold text-[#1C1412]">Primary Celebration Photos</div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedElement({
                      kind: 'photo',
                      elementId: 'photo:heroImage',
                      photoFieldKey: 'heroImage',
                      sectionId: 'welcome',
                      label: 'Hero Cover Photograph',
                    });
                    setMobileSheetMode('properties');
                  }}
                  className={`p-2 rounded-xl border text-left cursor-pointer space-y-1.5 ${
                    selectedElement.photoFieldKey === 'heroImage'
                      ? 'border-[#782F40] bg-[#782F40]/5 ring-1 ring-[#782F40]'
                      : 'border-[#E4D5C3] bg-white'
                  }`}
                >
                  <div className="aspect-16/10 rounded-lg overflow-hidden bg-[#FAF7F2] border border-[#E4D5C3]">
                    {draft.heroImage ? (
                      <img
                        src={draft.heroImage}
                        alt="Cover"
                        className="w-full h-full object-cover"
                      />
                    ) : null}
                  </div>
                  <div className="text-[11px] font-bold text-[#1C1412]">Hero Cover Photo</div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedElement({
                      kind: 'photo',
                      elementId: 'photo:coupleImage',
                      photoFieldKey: 'coupleImage',
                      sectionId: 'honoree',
                      label: 'Honoree Portrait',
                    });
                    setMobileSheetMode('properties');
                  }}
                  className={`p-2 rounded-xl border text-left cursor-pointer space-y-1.5 ${
                    selectedElement.photoFieldKey === 'coupleImage'
                      ? 'border-[#782F40] bg-[#782F40]/5 ring-1 ring-[#782F40]'
                      : 'border-[#E4D5C3] bg-white'
                  }`}
                >
                  <div className="aspect-16/10 rounded-lg overflow-hidden bg-[#FAF7F2] border border-[#E4D5C3]">
                    {draft.coupleImage ? (
                      <img
                        src={draft.coupleImage}
                        alt="Honoree"
                        className="w-full h-full object-cover"
                      />
                    ) : null}
                  </div>
                  <div className="text-[11px] font-bold text-[#1C1412]">Honoree Portrait</div>
                </button>
              </div>
              <button
                type="button"
                data-testid="manual-open-photo-inspector-btn"
                onClick={() => {
                  setSelectedElement({
                    kind: 'photo',
                    elementId: 'photo:heroImage',
                    photoFieldKey: 'heroImage',
                    sectionId: 'welcome',
                    label: 'Hero Cover Photograph',
                  });
                  setMobileSheetMode('properties');
                }}
                className="w-full py-2 px-3 rounded-xl border border-[#E4D5C3] bg-[#FAF7F2] hover:border-[#782F40] text-[11px] font-semibold text-[#782F40] text-left cursor-pointer flex items-center justify-between"
              >
                <span>Open Cover Architecture, Framing &amp; 15 Photo Frames</span>
                <span>→</span>
              </button>
            </div>

            <div className="space-y-2 pt-2 border-t border-[#E4D5C3]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#1C1412]">
                  Curated Celebration Library
                </span>
                <button
                  type="button"
                  onClick={() => handleAddCustomBlock('photograph')}
                  className="text-[11px] font-semibold text-[#782F40] hover:underline cursor-pointer"
                >
                  + Add Photo Block
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {CURATED_STUDIO_PHOTOS.map((asset) => (
                  <button
                    key={asset.label}
                    type="button"
                    onClick={() => {
                      onUpdateDraft((prev) => ({
                        ...prev,
                        heroImage: asset.url,
                      }));
                      showTransientNotice(`Updated hero cover to ${asset.label}.`);
                    }}
                    className="group rounded-xl border border-[#E4D5C3] bg-white overflow-hidden text-left cursor-pointer hover:border-[#782F40]"
                  >
                    <div className="aspect-16/10 overflow-hidden">
                      <img
                        src={asset.url}
                        alt={asset.label}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                    </div>
                    <div className="p-1.5 text-[10px] font-semibold text-[#1C1412] truncate">
                      {asset.label}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        );
      }

      case 'sections': {
        const sortedSections = [...draft.sections].sort((a, b) => a.orderIndex - b.orderIndex);
        return (
          <div className="space-y-3">
            <p className="text-[11px] text-[#262626]/70">
              Drag and drop sections or use Move Up / Move Down buttons to reorder. Click any section to style its background, padding, and dividers.
            </p>
            <div className="space-y-1.5">
              {sortedSections.map((sec, idx) => {
                const catalogMeta = WEBSITE_SECTION_CATALOG.find((c) => c.id === sec.id);
                const isLocked = Boolean(catalogMeta?.locked);
                const isSelected =
                  selectedElement.kind === 'section' && selectedElement.sectionId === sec.id;
                return (
                  <div
                    key={sec.id}
                    draggable={!isLocked}
                    onDragStart={() => setDraggedSectionId(sec.id)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => handleDropSectionOnTarget(sec.id)}
                    data-testid={`creative-section-row-${sec.id}`}
                    className={`p-2.5 rounded-xl border transition-all flex items-center justify-between gap-2 ${
                      isSelected
                        ? 'border-[#782F40] bg-[#782F40]/5 ring-1 ring-[#782F40]'
                        : 'border-[#E4D5C3] bg-white hover:border-[#B89A5E]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedElement({
                          kind: 'section',
                          elementId: `section:${sec.id}`,
                          sectionId: sec.id,
                          label: `${catalogMeta?.label || sec.id} Section`,
                        });
                        if (
                          sec.id !== 'welcome' &&
                          sec.id !== 'wishlist' &&
                          sec.id !== 'footer' &&
                          sec.id !== 'countdown'
                        ) {
                          setStudioCommand({
                            seq: Date.now(),
                            type: 'open_section',
                            sectionId: sec.id,
                          });
                        }
                        setMobileSheetMode('properties');
                      }}
                      className="flex-1 min-w-0 text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-[#1C1412] truncate">
                          {catalogMeta?.label || sec.id}
                        </span>
                        {!sec.enabled && (
                          <span className="px-1.5 py-0.5 rounded bg-stone-100 text-stone-600 text-[9px] font-semibold">
                            Hidden
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-[#262626]/65 truncate">
                        {sec.customHeading || catalogMeta?.defaultHeading}
                      </div>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      {!isLocked && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleMoveSectionOrder(sec.id, -1)}
                            disabled={idx <= 1}
                            title="Move section up"
                            aria-label={`Move ${catalogMeta?.label || sec.id} up`}
                            className="p-1 rounded border border-[#E4D5C3] hover:bg-[#FAF7F2] disabled:opacity-35 cursor-pointer"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveSectionOrder(sec.id, 1)}
                            disabled={idx >= sortedSections.length - 2}
                            title="Move section down"
                            aria-label={`Move ${catalogMeta?.label || sec.id} down`}
                            className="p-1 rounded border border-[#E4D5C3] hover:bg-[#FAF7F2] disabled:opacity-35 cursor-pointer"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        disabled={isLocked}
                        data-testid={`toggle-section-${sec.id}`}
                        onClick={() => handleToggleSectionEnabled(sec.id)}
                        title={
                          isLocked
                            ? 'Core structural section'
                            : sec.enabled
                            ? 'Hide section'
                            : 'Enable section'
                        }
                        className={`px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer ${
                          isLocked
                            ? 'bg-stone-100 text-stone-500 cursor-not-allowed'
                            : sec.enabled
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-stone-100 text-stone-600 border border-stone-200'
                        }`}
                      >
                        {isLocked ? 'Core' : sec.enabled ? 'On' : 'Off'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      }

      case 'styles': {
        const contrastRatio = getRelativeContrastRatio(draft.canvasBg, draft.primaryColor);
        return (
          <div className="space-y-4">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#1C1412]">Brand &amp; Theme Colours</span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#FAF7F2] border border-[#E4D5C3]">
                  Contrast {contrastRatio}:1
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { key: 'primaryColor' as const, label: 'Primary Colour', val: draft.primaryColor },
                  { key: 'accentColor' as const, label: 'Accent Gold', val: draft.accentColor },
                  { key: 'canvasBg' as const, label: 'Canvas Ivory', val: draft.canvasBg },
                  {
                    key: 'secondaryAccentColor' as const,
                    label: 'Secondary Gold',
                    val: draft.secondaryAccentColor || draft.accentColor,
                  },
                ].map((c) => (
                  <label
                    key={c.key}
                    className="p-2 rounded-xl border border-[#E4D5C3] bg-white flex items-center justify-between gap-2 text-xs cursor-pointer"
                  >
                    <span className="text-[11px] font-semibold text-[#1C1412]">{c.label}</span>
                    <input
                      type="color"
                      value={c.val}
                      onChange={(e) =>
                        onUpdateDraft((prev) => ({
                          ...prev,
                          [c.key]: sanitizeCreativeColor(e.target.value, prev[c.key]),
                        }))
                      }
                      className="w-6 h-6 rounded border-0 cursor-pointer"
                    />
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-[#E4D5C3]">
              <div className="text-xs font-bold text-[#1C1412]">Font Pairing (8 Curated)</div>
              <div className="space-y-1.5">
                {WEBSITE_FONT_PAIRINGS.map((fp) => (
                  <button
                    key={fp.id}
                    type="button"
                    onClick={() =>
                      onUpdateDraft((prev) => ({
                        ...prev,
                        fontPairing: fp.id as WizardStudioDraft['fontPairing'],
                      }))
                    }
                    className={`w-full p-2.5 rounded-xl border text-left cursor-pointer ${
                      draft.fontPairing === fp.id
                        ? 'border-[#782F40] bg-[#782F40]/5 ring-1 ring-[#782F40]'
                        : 'border-[#E4D5C3] bg-white hover:border-[#B89A5E]'
                    }`}
                  >
                    <div className="text-xs font-bold text-[#1C1412]">{fp.label}</div>
                    <div className="text-[10px] text-[#262626]/65">
                      {fp.sample}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-[#E4D5C3]">
              <div className="text-xs font-bold text-[#1C1412]">Typography Scale</div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'compact', label: 'Compact' },
                    { id: 'balanced', label: 'Balanced' },
                    { id: 'editorial', label: 'Grand Editorial' },
                  ] as const
                ).map((sc) => (
                  <button
                    key={sc.id}
                    type="button"
                    data-testid={`manual-font-scale-${sc.id}`}
                    onClick={() => onUpdateDraft((prev) => ({ ...prev, fontScale: sc.id }))}
                    className={`py-1.5 px-2 rounded-lg border text-[10px] font-semibold cursor-pointer ${
                      (draft.fontScale || 'balanced') === sc.id
                        ? 'border-[#782F40] bg-[#782F40] text-white'
                        : 'border-[#E4D5C3] bg-white'
                    }`}
                  >
                    {sc.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-[#E4D5C3]">
              <div className="text-xs font-bold text-[#1C1412]">Buttons, Cards &amp; Spacing</div>
              <div className="grid grid-cols-3 gap-1.5">
                {(['rounded', 'soft-pill', 'sharp'] as const).map((bs) => (
                  <button
                    key={bs}
                    type="button"
                    onClick={() => onUpdateDraft((prev) => ({ ...prev, buttonStyle: bs }))}
                    className={`py-1.5 px-2 rounded-lg border text-[11px] font-semibold capitalize cursor-pointer ${
                      draft.buttonStyle === bs
                        ? 'border-[#782F40] bg-[#782F40] text-white'
                        : 'border-[#E4D5C3] bg-white'
                    }`}
                  >
                    {bs}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'elevated', label: 'Elevated' },
                    { id: 'bordered', label: 'Bordered' },
                    { id: 'soft-tinted', label: 'Soft Tint' },
                  ] as const
                ).map((cs) => (
                  <button
                    key={cs.id}
                    type="button"
                    data-testid={`manual-card-finish-${cs.id}`}
                    onClick={() => onUpdateDraft((prev) => ({ ...prev, cardStyle: cs.id }))}
                    className={`py-1.5 px-2 rounded-lg border text-[10px] font-semibold cursor-pointer ${
                      (draft.cardStyle || 'elevated') === cs.id
                        ? 'border-[#782F40] bg-[#782F40] text-white'
                        : 'border-[#E4D5C3] bg-white'
                    }`}
                  >
                    {cs.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(['cozy', 'balanced', 'airy'] as const).map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => onUpdateDraft((prev) => ({ ...prev, sectionSpacing: sp }))}
                    className={`py-1.5 px-2 rounded-lg border text-[11px] font-semibold capitalize cursor-pointer ${
                      draft.sectionSpacing === sp
                        ? 'border-[#782F40] bg-[#782F40] text-white'
                        : 'border-[#E4D5C3] bg-white'
                    }`}
                  >
                    {sp}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-[#E4D5C3]">
              <button
                type="button"
                data-testid="manual-open-canvas-surface-btn"
                onClick={() => {
                  setSelectedElement({
                    kind: 'background',
                    elementId: 'background:canvas',
                    label: 'Canvas Background & Animations',
                  });
                  setMobileSheetMode('properties');
                }}
                className="w-full py-2 px-3 rounded-xl border border-[#E4D5C3] bg-[#FAF7F2] hover:border-[#782F40] text-xs font-bold text-[#782F40] text-left cursor-pointer flex items-center justify-between"
              >
                <span>Canvas Surface, Textures &amp; Wash</span>
                <span>→</span>
              </button>
              <button
                type="button"
                data-testid="manual-open-animations-tool-btn"
                onClick={() => setActiveLeftTool('animations')}
                className="w-full py-2 px-3 rounded-xl border border-[#E4D5C3] bg-white hover:border-[#782F40] text-xs font-semibold text-[#1C1412] text-left cursor-pointer flex items-center justify-between"
              >
                <span>Entrance Animations &amp; Motion</span>
                <span>→</span>
              </button>
            </div>

            <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-2">
              <label className="flex items-center justify-between text-xs font-bold text-[#1C1412] cursor-pointer">
                <span>Optional Ambient Music</span>
                <input
                  type="checkbox"
                  data-testid="manual-ambient-music-toggle"
                  checked={Boolean(draft.musicEnabled)}
                  onChange={(e) =>
                    onUpdateDraft((prev) => ({
                      ...prev,
                      musicEnabled: e.target.checked,
                    }))
                  }
                  className="accent-[#782F40]"
                />
              </label>
              {draft.musicEnabled && (
                <select
                  aria-label="Ambient music track"
                  data-testid="manual-ambient-music-select"
                  value={draft.musicTrackId || 'shehnai-morning'}
                  onChange={(e) =>
                    onUpdateDraft((prev) => ({
                      ...prev,
                      musicTrackId: e.target.value as WebsiteMusicTrackId,
                    }))
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#E4D5C3] bg-white text-xs font-medium"
                >
                  {WEBSITE_MUSIC_TRACKS.map((track) => (
                    <option key={track.id} value={track.id}>
                      {track.title} · {track.mood}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>
        );
      }

      case 'layers': {
        return (
          <div className="space-y-3" data-testid="creative-layers-panel">
            <div className="p-2.5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] text-[11px] text-[#262626]/80 space-y-1">
              <div className="font-bold text-[#782F40] flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Hierarchical Layers &amp; Protected Modules</span>
              </div>
              <p className="text-[10px] leading-relaxed">
                Select, rename, hide/show, lock/unlock, duplicate, or reorder layers. Protected financial &amp; security modules remain safeguarded.
              </p>
            </div>

            <div className="space-y-1.5">
              {layerTree.map((node) => {
                const isSelected = selectedElement.elementId === node.id;
                const isRenaming = renamingLayerId === node.id;
                return (
                  <div
                    key={node.id}
                    draggable={!node.locked}
                    onDragStart={() => setDraggedLayerId(node.id)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (draggedLayerId && draggedLayerId !== node.id) {
                        handleLayerOrderStep(draggedLayerId, 'forward');
                      }
                      setDraggedLayerId(null);
                    }}
                    data-testid={`layer-node-${node.id}`}
                    className={`p-2 rounded-xl border transition-all space-y-1.5 ${
                      isSelected
                        ? 'border-[#782F40] bg-[#782F40]/5 ring-1 ring-[#782F40]'
                        : 'border-[#E4D5C3] bg-white hover:border-[#B89A5E]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      {isRenaming ? (
                        <div className="flex items-center gap-1 flex-1">
                          <input
                            type="text"
                            data-testid={`layer-rename-input-${node.id}`}
                            value={renamingLayerDraft}
                            onChange={(e) => setRenamingLayerDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                handleRenameLayerCommit(node.id, renamingLayerDraft);
                              } else if (e.key === 'Escape') {
                                setRenamingLayerId(null);
                              }
                            }}
                            autoFocus
                            className="flex-1 px-2 py-1 rounded border border-[#782F40] bg-white text-xs font-bold text-[#1C1412]"
                          />
                          <button
                            type="button"
                            data-testid={`layer-rename-save-${node.id}`}
                            onClick={() => handleRenameLayerCommit(node.id, renamingLayerDraft)}
                            className="p-1 rounded bg-[#782F40] text-white cursor-pointer"
                            title="Save layer name"
                          >
                            <Check className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          data-testid={`layer-select-btn-${node.id}`}
                          onClick={() => {
                            if (node.locked) {
                              showTransientNotice(`${node.label} is locked. Unlock it to edit.`);
                              return;
                            }
                            if (node.kind === 'custom_block' && node.blockId) {
                              setSelectedElement({
                                kind: 'block',
                                elementId: node.id,
                                blockId: node.blockId,
                                label: node.label,
                              });
                            } else if (node.textFieldKey) {
                              setSelectedElement({
                                kind: 'text',
                                elementId: node.id,
                                textFieldKey: node.textFieldKey,
                                sectionId: node.sectionId,
                                label: node.label,
                              });
                            } else if (node.photoFieldKey) {
                              setSelectedElement({
                                kind: 'photo',
                                elementId: node.id,
                                photoFieldKey: node.photoFieldKey,
                                sectionId: node.sectionId,
                                label: node.label,
                              });
                            } else if (node.kind === 'background') {
                              setSelectedElement({
                                kind: 'background',
                                elementId: node.id,
                                label: node.label,
                              });
                            } else if (node.sectionId) {
                              setSelectedElement({
                                kind: 'section',
                                elementId: node.id,
                                sectionId: node.sectionId,
                                label: node.label,
                              });
                            }
                            setMobileSheetMode('properties');
                          }}
                          className="flex-1 min-w-0 text-left cursor-pointer"
                        >
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-[#1C1412] truncate">
                              {node.label}
                            </span>
                            {node.isProtectedModule && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-900 text-[9px] font-bold">
                                Protected
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-[#262626]/60 capitalize">
                            {node.parentGroup ? `${node.parentGroup} · ` : ''}
                            {node.kind.replace(/_/g, ' ')}
                          </div>
                        </button>
                      )}

                      <div className="flex items-center gap-1 shrink-0">
                        {/* Rename layer */}
                        <button
                          type="button"
                          data-testid={`layer-rename-btn-${node.id}`}
                          onClick={() => {
                            setRenamingLayerId(node.id);
                            setRenamingLayerDraft(node.label);
                          }}
                          title="Rename layer"
                          className="p-1 rounded border border-[#E4D5C3] hover:bg-[#FAF7F2] cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3 text-[#782F40]" />
                        </button>

                        {/* Lock / Unlock layer */}
                        <button
                          type="button"
                          data-testid={`layer-lock-btn-${node.id}`}
                          onClick={() => handleToggleLayerLock(node.id)}
                          title={node.locked ? 'Unlock layer' : 'Lock layer'}
                          className="p-1 rounded border border-[#E4D5C3] hover:bg-[#FAF7F2] cursor-pointer"
                        >
                          {node.locked ? (
                            <Lock className="w-3 h-3 text-[#782F40]" />
                          ) : (
                            <Unlock className="w-3 h-3 text-stone-500" />
                          )}
                        </button>

                        {/* Hide / Show layer */}
                        <button
                          type="button"
                          data-testid={`layer-visibility-btn-${node.id}`}
                          onClick={() => handleToggleLayerVisibility(node.id)}
                          title={node.visible ? 'Hide layer' : 'Show layer'}
                          className="p-1 rounded border border-[#E4D5C3] hover:bg-[#FAF7F2] cursor-pointer"
                        >
                          {node.visible ? (
                            <Eye className="w-3 h-3 text-emerald-700" />
                          ) : (
                            <EyeOff className="w-3 h-3 text-stone-400" />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Layer Ordering & Duplicate/Delete Toolbar */}
                    <div className="flex items-center justify-between gap-1 pt-1 border-t border-[#E4D5C3]/60">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          data-testid={`layer-bring-front-${node.id}`}
                          onClick={() => handleLayerOrderStep(node.id, 'front')}
                          title="Bring to front"
                          className="p-1 rounded border border-[#E4D5C3] bg-[#FAF7F2] hover:bg-white text-[9px] font-semibold inline-flex items-center gap-0.5 cursor-pointer"
                        >
                          <ChevronsUp className="w-2.5 h-2.5" />
                        </button>
                        <button
                          type="button"
                          data-testid={`layer-bring-forward-${node.id}`}
                          onClick={() => handleLayerOrderStep(node.id, 'forward')}
                          title="Bring forward"
                          className="p-1 rounded border border-[#E4D5C3] bg-[#FAF7F2] hover:bg-white text-[9px] font-semibold inline-flex items-center gap-0.5 cursor-pointer"
                        >
                          <ArrowUp className="w-2.5 h-2.5" />
                        </button>
                        <button
                          type="button"
                          data-testid={`layer-send-backward-${node.id}`}
                          onClick={() => handleLayerOrderStep(node.id, 'backward')}
                          title="Send backward"
                          className="p-1 rounded border border-[#E4D5C3] bg-[#FAF7F2] hover:bg-white text-[9px] font-semibold inline-flex items-center gap-0.5 cursor-pointer"
                        >
                          <ArrowDown className="w-2.5 h-2.5" />
                        </button>
                        <button
                          type="button"
                          data-testid={`layer-send-back-${node.id}`}
                          onClick={() => handleLayerOrderStep(node.id, 'back')}
                          title="Send to back"
                          className="p-1 rounded border border-[#E4D5C3] bg-[#FAF7F2] hover:bg-white text-[9px] font-semibold inline-flex items-center gap-0.5 cursor-pointer"
                        >
                          <ChevronsDown className="w-2.5 h-2.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-1">
                        {node.canDuplicate && (
                          <button
                            type="button"
                            data-testid={`layer-duplicate-btn-${node.id}`}
                            onClick={() => handleDuplicateLayerNode(node.id)}
                            title="Duplicate element"
                            className="px-1.5 py-0.5 rounded border border-[#E4D5C3] bg-white hover:bg-[#FAF7F2] text-[9px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Copy className="w-2.5 h-2.5" />
                            <span>Duplicate</span>
                          </button>
                        )}
                        {node.canDelete && node.blockId && !node.locked && (
                          <button
                            type="button"
                            data-testid={`layer-delete-btn-${node.id}`}
                            onClick={() => handleRemoveCustomBlock(node.blockId!)}
                            title="Delete optional element"
                            className="px-1.5 py-0.5 rounded border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 text-[9px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-2.5 h-2.5" />
                            <span>Delete</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      }

      case 'animations': {
        return (
          <div className="space-y-4">
            <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-2.5">
              <label className="flex items-center justify-between gap-2 text-xs font-bold text-[#1C1412] cursor-pointer">
                <span>Enable Entrance &amp; Liquid Motion</span>
                <input
                  type="checkbox"
                  checked={draft.animationsEnabled}
                  onChange={(e) =>
                    onUpdateDraft((prev) => ({
                      ...prev,
                      animationsEnabled: e.target.checked,
                    }))
                  }
                  className="accent-[#782F40]"
                />
              </label>
              <label className="flex items-center justify-between gap-2 text-xs font-semibold text-[#262626]/80 cursor-pointer">
                <span>Animated Hero Decorative Divider</span>
                <input
                  type="checkbox"
                  checked={draft.heroAnimatedDivider}
                  onChange={(e) =>
                    onUpdateDraft((prev) => ({
                      ...prev,
                      heroAnimatedDivider: e.target.checked,
                    }))
                  }
                  className="accent-[#782F40]"
                />
              </label>
              <button
                type="button"
                data-testid="replay-animation-btn"
                onClick={() => {
                  onUpdateDraft((prev) => ({ ...prev, animationsEnabled: true }));
                  setMotionReplayKey((k) => k + 1);
                  showTransientNotice('Replaying celebration entrance motion on canvas.');
                }}
                className="w-full py-1.5 px-3 rounded-lg border border-[#782F40] bg-white hover:bg-[#782F40]/5 text-[#782F40] text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Play className="w-3 h-3" />
                <span>Replay Entrance Motion</span>
              </button>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold text-[#1C1412]">
                Celebration Motion Presets
              </div>
              <div className="space-y-1.5">
                {WEBSITE_ANIMATIONS.map((anim) => (
                  <button
                    key={anim.id}
                    type="button"
                    onClick={() =>
                      onUpdateDraft((prev) => ({
                        ...prev,
                        animationsEnabled: true,
                        animationId: anim.id as WebsiteAnimationId,
                      }))
                    }
                    className={`w-full p-2.5 rounded-xl border text-left cursor-pointer ${
                      draft.animationId === anim.id && draft.animationsEnabled
                        ? 'border-[#782F40] bg-[#782F40]/5 ring-1 ring-[#782F40]'
                        : 'border-[#E4D5C3] bg-white hover:border-[#B89A5E]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#1C1412]">{anim.label}</span>
                      <span className="text-[10px] uppercase font-semibold text-[#782F40]">
                        {anim.tier}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#262626]/70 mt-0.5">{anim.description}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        );
      }

      case 'settings': {
        const isWishlistOn = Boolean(
          draft.sections.find((s) => s.id === 'wishlist')?.enabled
        );
        const isDirectShagunOn = Boolean(
          draft.sections.find((s) => s.id === 'direct_shagun')?.enabled
        );
        const isGiftingCompletelyOff = !isWishlistOn && !isDirectShagunOn;

        return (
          <div className="space-y-4" data-testid="creative-settings-panel">
            {/* Optional Celebration Modules & Gifting-Free Mode */}
            <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-bold text-[#782F40] flex items-center gap-1.5">
                  <Gift className="w-3.5 h-3.5" />
                  <span>Optional Gifting &amp; Modules</span>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white border border-[#E4D5C3] text-[#1C1412]">
                  {isGiftingCompletelyOff ? 'Gifting Disabled' : 'Gifting Active'}
                </span>
              </div>
              <p className="text-[11px] text-[#262626]/75 leading-relaxed">
                Every celebration website works with or without gifting. Disable both Direct Shagun and Gift Wishlist to publish a pure invitation &amp; story website with zero gifting buttons.
              </p>
              <button
                type="button"
                data-testid="toggle-gifting-free-website-mode"
                onClick={() => {
                  const nextEnableGifting = isGiftingCompletelyOff;
                  onUpdateDraft((prev) => ({
                    ...prev,
                    wishlistEnabled: nextEnableGifting,
                    sections: prev.sections.map((s) =>
                      s.id === 'wishlist' || s.id === 'direct_shagun'
                        ? { ...s, enabled: nextEnableGifting }
                        : s
                    ),
                    creativeStudio: {
                      ...prev.creativeStudio,
                      lastEditedMode: 'creative_studio',
                    },
                  }));
                  showTransientNotice(
                    nextEnableGifting
                      ? 'Enabled Gift Wishlist and Direct Shagun modules.'
                      : 'Disabled all gifting modules. Removed gifting buttons from guest navigation.'
                  );
                }}
                className={`w-full py-2 px-3 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                  isGiftingCompletelyOff
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                    : 'border-[#782F40] bg-white text-[#782F40] hover:bg-[#782F40] hover:text-white'
                }`}
              >
                {isGiftingCompletelyOff
                  ? '✓ Pure Celebration Website (No Gifting Buttons) — Click to Re-Enable Gifting'
                  : 'Disable All Gifting (Invitation & Story Only Mode)'}
              </button>
            </div>

            {/* Individual Optional Celebration Module Toggles */}
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-[#1C1412]">
                Individual Celebration Modules
              </div>
              {(
                [
                  { id: 'direct_shagun', label: 'Direct UPI Shagun (0% Commission)' },
                  { id: 'wishlist', label: 'Collective Gift Wishlist' },
                  { id: 'rsvp', label: 'Family RSVP Module' },
                  { id: 'digital_invitation', label: 'Digital Invitation Card' },
                  { id: 'guestbook', label: 'Digital Guestbook Wishes' },
                  { id: 'memories', label: 'Celebration Memories Book' },
                  { id: 'countdown', label: 'Live Celebration Countdown' },
                  { id: 'schedule', label: 'Ceremony Itinerary' },
                  { id: 'venue', label: 'Venue & Google Maps' },
                ] as Array<{ id: WebsiteSectionId; label: string }>
              ).map((mod) => {
                const secState = draft.sections.find((s) => s.id === mod.id);
                const enabled = Boolean(secState?.enabled);
                return (
                  <label
                    key={mod.id}
                    className="p-2.5 rounded-xl border border-[#E4D5C3] bg-white flex items-center justify-between gap-2 text-xs cursor-pointer"
                  >
                    <span className="font-semibold text-[#1C1412]">{mod.label}</span>
                    <input
                      type="checkbox"
                      data-testid={`module-toggle-${mod.id}`}
                      checked={enabled}
                      onChange={(e) => handleToggleSectionEnabled(mod.id, e.target.checked)}
                      className="accent-[#782F40]"
                    />
                  </label>
                );
              })}
            </div>

            {/* Personalised Celebration Header Identity */}
            <div className="space-y-2 pt-2 border-t border-[#E4D5C3]">
              <div className="text-xs font-bold text-[#1C1412]">
                Personalised Header Identity
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {HEADER_IDENTITY_MODES.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      onUpdateDraft((prev) => ({
                        ...prev,
                        websiteIdentity: {
                          ...prev.websiteIdentity,
                          headerMode: opt.id,
                        },
                      }))
                    }
                    className={`p-2.5 rounded-xl border text-left cursor-pointer ${
                      draft.websiteIdentity.headerMode === opt.id
                        ? 'border-[#782F40] bg-[#782F40]/5 ring-1 ring-[#782F40]'
                        : 'border-[#E4D5C3] bg-white'
                    }`}
                  >
                    <div className="text-xs font-bold text-[#1C1412]">{opt.label}</div>
                    <div className="text-[10px] text-[#262626]/65">{opt.description}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Reset to Template Defaults */}
            <div className="pt-2 border-t border-[#E4D5C3]">
              <button
                type="button"
                data-testid="reset-all-template-defaults-btn"
                onClick={handleResetAllToTemplateDefaults}
                className="w-full py-2 px-3 rounded-xl border border-[#E4D5C3] bg-white hover:bg-[#FAF7F2] text-xs font-semibold text-[#782F40] inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset to Template Defaults</span>
              </button>
            </div>
          </div>
        );
      }
    }
  };

  // ==========================================================================
  // Right Contextual Properties Panel (Sections 7 & 8: Sliders + Numeric Inputs + Position/Dimensions)
  // ==========================================================================
  const renderElementLayoutControls = (elementId: string) => {
    const scope = deviceOverrideScope === 'device_only' ? studioViewport : undefined;
    const { layout, hasCustomPositionOrSize } = resolveCreativeElementLayoutProps(
      draft.creativeStudio,
      elementId,
      scope
    );
    const posMode = layout.positionMode === 'free' ? 'free' : 'flow';

    return (
      <div
        data-testid={`position-dimensions-panel-${elementId}`}
        className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E4D5C3] space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#782F40] inline-flex items-center gap-1">
            <Move className="w-3 h-3" />
            <span>Position &amp; Dimensions</span>
          </div>
          {hasCustomPositionOrSize && (
            <button
              type="button"
              data-testid="reset-element-layout-btn"
              onClick={() => handleCommitElementLayout(elementId, null)}
              className="px-2 py-0.5 rounded border border-[#E4D5C3] bg-white hover:bg-[#FAF7F2] text-[10px] font-bold text-[#782F40] inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-2.5 h-2.5" />
              <span>Reset</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-white border border-[#E4D5C3]">
          <button
            type="button"
            data-testid="layout-mode-flow-btn"
            onClick={() => handleCommitElementLayout(elementId, { positionMode: 'flow', xPct: 0, offsetY: 0 })}
            className={`py-1 rounded text-[10px] font-bold cursor-pointer ${
              posMode === 'flow' ? 'bg-[#782F40] text-white' : 'text-[#262626]/75'
            }`}
          >
            Flow Layout
          </button>
          <button
            type="button"
            data-testid="layout-mode-free-btn"
            onClick={() => handleCommitElementLayout(elementId, { positionMode: 'free' })}
            className={`py-1 rounded text-[10px] font-bold cursor-pointer ${
              posMode === 'free' ? 'bg-[#782F40] text-white' : 'text-[#262626]/75'
            }`}
          >
            Free Position
          </button>
        </div>

        <PreciseSliderNumberControl
          label="Horizontal Offset (X)"
          unit="%"
          min={-45}
          max={45}
          value={typeof layout.xPct === 'number' ? layout.xPct : 0}
          testIdPrefix="prop-pos-x"
          onChange={(val) =>
            handleCommitElementLayout(elementId, { positionMode: 'free', xPct: val })
          }
        />

        <PreciseSliderNumberControl
          label="Vertical Offset (Y)"
          unit="px"
          min={-320}
          max={320}
          step={2}
          value={typeof layout.offsetY === 'number' ? layout.offsetY : 0}
          testIdPrefix="prop-pos-y"
          onChange={(val) =>
            handleCommitElementLayout(elementId, { positionMode: 'free', offsetY: val })
          }
        />

        <PreciseSliderNumberControl
          label="Box Width"
          unit="%"
          min={20}
          max={100}
          value={typeof layout.widthPct === 'number' ? layout.widthPct : 100}
          testIdPrefix="prop-box-width"
          onChange={(val) => handleCommitElementLayout(elementId, { widthPct: val })}
        />

        <PreciseSliderNumberControl
          label="Min Height"
          unit="px"
          min={0}
          max={800}
          step={4}
          value={typeof layout.heightPx === 'number' ? layout.heightPx : 0}
          testIdPrefix="prop-box-height"
          onChange={(val) =>
            handleCommitElementLayout(elementId, { heightPx: val > 0 ? val : undefined })
          }
        />

        <div className="flex items-center justify-between gap-2 pt-1">
          <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#1C1412] cursor-pointer">
            <input
              type="checkbox"
              data-testid="prop-aspect-lock-checkbox"
              checked={Boolean(layout.aspectLock)}
              onChange={(e) =>
                handleCommitElementLayout(elementId, { aspectLock: e.target.checked })
              }
              className="accent-[#782F40]"
            />
            <span>Lock Aspect Ratio</span>
          </label>
          <div className="flex items-center gap-1">
            <span className="text-[10px] font-bold text-[#262626]/70">Z:</span>
            <input
              type="number"
              min={1}
              max={60}
              data-testid="prop-zindex-input"
              aria-label="Stack z-index"
              value={typeof layout.zIndex === 'number' ? layout.zIndex : 10}
              onChange={(e) =>
                handleCommitElementLayout(elementId, {
                  zIndex: Math.max(1, Math.min(60, Number(e.target.value) || 10)),
                })
              }
              className="w-12 px-1.5 py-0.5 rounded border border-[#E4D5C3] bg-white text-[11px] font-bold text-right"
            />
          </div>
        </div>
      </div>
    );
  };

  const renderContextualPropertiesPanel = () => {
    if (selectedElement.kind === 'text' && selectedElement.textFieldKey) {
      const fieldKey = selectedElement.textFieldKey;
      const currentText = getTextFieldValue(fieldKey);
      const currentStyle = getEffectiveTextStyle(fieldKey);
      const isMultiline =
        fieldKey === 'welcomeNote' ||
        fieldKey === 'fullStory' ||
        fieldKey === 'thankYouNote' ||
        fieldKey === 'wishlistSupporting';

      return (
        <div className="space-y-4" data-testid="contextual-properties-text">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E4D5C3]">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#782F40]">
                Selected Text Element
              </div>
              <div className="text-xs font-bold text-[#1C1412]">{selectedElement.label}</div>
            </div>
            <button
              type="button"
              data-testid="reset-text-element-style-btn"
              onClick={() => handleResetTextStyle(fieldKey)}
              className="px-2.5 py-1 rounded-lg border border-[#E4D5C3] hover:bg-[#FAF7F2] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
              title="Reset only this text element's style"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Element</span>
            </button>
          </div>

          {renderDeviceOverrideScopeSelector()}
          {renderElementLayoutControls(selectedElement.elementId)}

          {/* Direct Text Content Input */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold text-[#1C1412]">
              Text Content
            </label>
            {isMultiline ? (
              <textarea
                rows={3}
                data-testid="contextual-text-content-input"
                value={currentText}
                onChange={(e) => handleUpdateTextFieldValue(fieldKey, e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#E4D5C3] bg-white text-xs text-[#1C1412] focus:outline-none focus:border-[#782F40]"
              />
            ) : (
              <input
                type="text"
                data-testid="contextual-text-content-input"
                value={currentText}
                onChange={(e) => handleUpdateTextFieldValue(fieldKey, e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#E4D5C3] bg-white text-xs text-[#1C1412] focus:outline-none focus:border-[#782F40]"
              />
            )}
          </div>

          {/* Font Family & Weight */}
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <label className="block text-[11px] font-bold text-[#1C1412]">Font Family</label>
              <select
                aria-label="Text element font family"
                value={currentStyle.fontPairing || ''}
                onChange={(e) =>
                  handleUpdateTextStyle(fieldKey, {
                    fontPairing: (e.target.value || undefined) as WebsiteFontPairingId | undefined,
                  })
                }
                className="w-full px-2 py-1.5 rounded-lg border border-[#E4D5C3] bg-white text-xs"
              >
                <option value="">Theme Default</option>
                {WEBSITE_FONT_PAIRINGS.map((fp) => (
                  <option key={fp.id} value={fp.id}>
                    {fp.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-bold text-[#1C1412]">Weight</label>
              <select
                aria-label="Text element font weight"
                value={currentStyle.fontWeight || ''}
                onChange={(e) =>
                  handleUpdateTextStyle(fieldKey, {
                    fontWeight: (e.target.value || undefined) as
                      | CreativeTextElementStyle['fontWeight']
                      | undefined,
                  })
                }
                className="w-full px-2 py-1.5 rounded-lg border border-[#E4D5C3] bg-white text-xs"
              >
                <option value="">Default</option>
                <option value="normal">Regular</option>
                <option value="medium">Medium</option>
                <option value="semibold">Semibold</option>
                <option value="bold">Bold</option>
              </select>
            </div>
          </div>

          {/* Alignment, Italic, Underline */}
          <div className="space-y-1">
            <label className="block text-[11px] font-bold text-[#1C1412]">
              Alignment &amp; Style
            </label>
            <div className="grid grid-cols-5 gap-1">
              {(['left', 'center', 'right'] as const).map((align) => (
                <button
                  key={align}
                  type="button"
                  onClick={() => handleUpdateTextStyle(fieldKey, { textAlign: align })}
                  className={`py-1.5 rounded-lg border text-[11px] font-semibold capitalize cursor-pointer ${
                    currentStyle.textAlign === align
                      ? 'border-[#782F40] bg-[#782F40] text-white'
                      : 'border-[#E4D5C3] bg-white'
                  }`}
                >
                  {align}
                </button>
              ))}
              <button
                type="button"
                onClick={() =>
                  handleUpdateTextStyle(fieldKey, { italic: !currentStyle.italic })
                }
                className={`py-1.5 rounded-lg border text-[11px] italic font-serif-luxury font-bold cursor-pointer ${
                  currentStyle.italic
                    ? 'border-[#782F40] bg-[#782F40] text-white'
                    : 'border-[#E4D5C3] bg-white'
                }`}
              >
                I
              </button>
              <button
                type="button"
                onClick={() =>
                  handleUpdateTextStyle(fieldKey, {
                    textDecoration:
                      currentStyle.textDecoration === 'underline' ? 'none' : 'underline',
                  })
                }
                className={`py-1.5 rounded-lg border text-[11px] underline font-bold cursor-pointer ${
                  currentStyle.textDecoration === 'underline'
                    ? 'border-[#782F40] bg-[#782F40] text-white'
                    : 'border-[#E4D5C3] bg-white'
                }`}
              >
                U
              </button>
            </div>
          </div>

          {/* Text Colour & Highlight Background */}
          <div className="grid grid-cols-2 gap-2">
            <label className="p-2 rounded-xl border border-[#E4D5C3] bg-white flex items-center justify-between text-xs cursor-pointer">
              <span className="text-[11px] font-semibold">Text Colour</span>
              <input
                type="color"
                value={currentStyle.color || draft.primaryColor}
                onChange={(e) =>
                  handleUpdateTextStyle(fieldKey, {
                    color: sanitizeCreativeColor(e.target.value, draft.primaryColor),
                  })
                }
                className="w-6 h-6 rounded border-0 cursor-pointer"
              />
            </label>
            <label className="p-2 rounded-xl border border-[#E4D5C3] bg-white flex items-center justify-between text-xs cursor-pointer">
              <span className="text-[11px] font-semibold">Highlight Bg</span>
              <input
                type="color"
                value={currentStyle.backgroundColor || draft.canvasBg}
                onChange={(e) =>
                  handleUpdateTextStyle(fieldKey, {
                    backgroundColor: sanitizeCreativeColor(e.target.value, draft.canvasBg),
                    paddingPx: currentStyle.paddingPx ?? 8,
                    borderRadiusPx: currentStyle.borderRadiusPx ?? 10,
                  })
                }
                className="w-6 h-6 rounded border-0 cursor-pointer"
              />
            </label>
          </div>

          {/* Section 7: 12 Precise Slider + Numeric Inputs */}
          <div className="space-y-3 pt-2 border-t border-[#E4D5C3]">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#782F40]">
              Precise Typography, Dimensions &amp; Motion
            </div>

            <PreciseSliderNumberControl
              label="Font Size"
              unit="px"
              min={12}
              max={96}
              value={currentStyle.fontSizePx ?? (fieldKey === 'coupleNames' ? 48 : 18)}
              testIdPrefix="prop-font-size"
              onChange={(val) => handleUpdateTextStyle(fieldKey, { fontSizePx: val })}
            />

            <PreciseSliderNumberControl
              label="Letter Spacing"
              unit="px"
              min={-2}
              max={16}
              step={0.5}
              value={currentStyle.letterSpacingPx ?? 0}
              testIdPrefix="prop-letter-spacing"
              onChange={(val) => handleUpdateTextStyle(fieldKey, { letterSpacingPx: val })}
            />

            <PreciseSliderNumberControl
              label="Line Height"
              unit="×"
              min={1}
              max={2.4}
              step={0.05}
              value={currentStyle.lineHeightNum ?? 1.35}
              testIdPrefix="prop-line-height"
              onChange={(val) => handleUpdateTextStyle(fieldKey, { lineHeightNum: val })}
            />

            <PreciseSliderNumberControl
              label="Element Width"
              unit="%"
              min={25}
              max={100}
              value={currentStyle.widthPct ?? 100}
              testIdPrefix="prop-width"
              onChange={(val) => handleUpdateTextStyle(fieldKey, { widthPct: val })}
            />

            <PreciseSliderNumberControl
              label="Element Height"
              unit="px"
              min={0}
              max={600}
              value={currentStyle.heightPx ?? 0}
              testIdPrefix="prop-height"
              onChange={(val) =>
                handleUpdateTextStyle(fieldKey, { heightPx: val > 0 ? val : undefined })
              }
            />

            <PreciseSliderNumberControl
              label="Rotation"
              unit="deg"
              min={-45}
              max={45}
              value={currentStyle.rotationDeg ?? 0}
              testIdPrefix="prop-rotation"
              onChange={(val) => handleUpdateTextStyle(fieldKey, { rotationDeg: val })}
            />

            <PreciseSliderNumberControl
              label="Opacity"
              unit="%"
              min={10}
              max={100}
              value={currentStyle.opacityPct ?? 100}
              testIdPrefix="prop-opacity"
              onChange={(val) => handleUpdateTextStyle(fieldKey, { opacityPct: val })}
            />

            <PreciseSliderNumberControl
              label="Border Radius"
              unit="px"
              min={0}
              max={64}
              value={currentStyle.borderRadiusPx ?? 0}
              testIdPrefix="prop-border-radius"
              onChange={(val) => handleUpdateTextStyle(fieldKey, { borderRadiusPx: val })}
            />

            <PreciseSliderNumberControl
              label="Padding"
              unit="px"
              min={0}
              max={96}
              value={currentStyle.paddingPx ?? 0}
              testIdPrefix="prop-padding"
              onChange={(val) => handleUpdateTextStyle(fieldKey, { paddingPx: val })}
            />

            <PreciseSliderNumberControl
              label="Margin"
              unit="px"
              min={0}
              max={96}
              value={currentStyle.marginPx ?? 0}
              testIdPrefix="prop-margin"
              onChange={(val) => handleUpdateTextStyle(fieldKey, { marginPx: val })}
            />

            <PreciseSliderNumberControl
              label="Animation Duration"
              unit="ms"
              min={150}
              max={2500}
              step={50}
              value={currentStyle.animationDurationMs ?? 600}
              testIdPrefix="prop-animation-duration"
              onChange={(val) => handleUpdateTextStyle(fieldKey, { animationDurationMs: val })}
            />

            <PreciseSliderNumberControl
              label="Animation Delay"
              unit="ms"
              min={0}
              max={1500}
              step={50}
              value={currentStyle.animationDelayMs ?? 0}
              testIdPrefix="prop-animation-delay"
              onChange={(val) => handleUpdateTextStyle(fieldKey, { animationDelayMs: val })}
            />
          </div>

          {/* Explicit Apply Globally Button (Section 7) */}
          <div className="pt-2 border-t border-[#E4D5C3]">
            <button
              type="button"
              data-testid="apply-style-globally-btn"
              onClick={() => handleApplyTextStyleGlobally(fieldKey)}
              className="w-full py-2 px-3 rounded-xl border border-[#782F40] bg-white hover:bg-[#782F40] hover:text-white text-[#782F40] text-xs font-bold transition-colors cursor-pointer"
            >
              Apply Globally to All Text Elements
            </button>
          </div>
        </div>
      );
    }

    if (selectedElement.kind === 'photo') {
      const photoKey = selectedElement.photoFieldKey || 'heroImage';
      const isHero = photoKey === 'heroImage';
      const currentUrl = isHero ? draft.heroImage : draft.coupleImage;
      const transform = isHero ? draft.heroImageTransform : draft.coupleImageTransform;
      const photoOverride = getEffectivePhotoStyle(photoKey);

      return (
        <div className="space-y-4" data-testid="contextual-properties-photo">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E4D5C3]">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#782F40]">
                Selected Photograph
              </div>
              <div className="text-xs font-bold text-[#1C1412]">{selectedElement.label}</div>
            </div>
            <button
              type="button"
              data-testid="reset-photo-element-style-btn"
              onClick={() => {
                onUpdateDraft((prev) => {
                  const nextPhotoStyles = { ...prev.creativeStudio.photoStyles };
                  delete nextPhotoStyles[photoKey];
                  return {
                    ...prev,
                    ...(isHero
                      ? {
                          heroImageTransform: {
                            aspectRatio: '16:9',
                            focalPoint: 'center',
                            zoomPct: 100,
                            overlayOpacityPct: 36,
                          },
                        }
                      : {
                          coupleImageTransform: {
                            aspectRatio: '3:4',
                            focalPoint: 'center',
                            zoomPct: 100,
                            overlayOpacityPct: 24,
                          },
                        }),
                    creativeStudio: {
                      ...prev.creativeStudio,
                      photoStyles: nextPhotoStyles,
                    },
                  };
                });
                showTransientNotice('Reset photograph framing & focal settings.');
              }}
              className="px-2.5 py-1 rounded-lg border border-[#E4D5C3] hover:bg-[#FAF7F2] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Photo</span>
            </button>
          </div>

          {renderDeviceOverrideScopeSelector()}
          {renderElementLayoutControls(selectedElement.elementId)}

          <div className="aspect-16/10 rounded-xl overflow-hidden border border-[#E4D5C3] bg-[#FAF7F2]">
            {currentUrl ? (
              <img src={currentUrl} alt={selectedElement.label} className="w-full h-full object-cover" />
            ) : null}
          </div>

          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold text-[#1C1412]">
              Replace Photograph (Upload or HTTPS URL)
            </label>
            <label className="w-full py-2 px-3 rounded-xl border border-dashed border-[#782F40] bg-[#782F40]/5 hover:bg-[#782F40]/10 text-[#782F40] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>
                {uploadingPhotoTarget === photoKey ? 'Uploading...' : 'Upload From Device'}
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  void handleUploadImageFile(
                    file,
                    (url) =>
                      onUpdateDraft((prev) => ({
                        ...prev,
                        ...(isHero ? { heroImage: url } : { coupleImage: url }),
                      })),
                    photoKey
                  );
                }}
              />
            </label>
            <input
              type="url"
              value={currentUrl}
              onChange={(e) => {
                const safe = sanitizeCreativeMediaUrl(e.target.value);
                onUpdateDraft((prev) => ({
                  ...prev,
                  ...(isHero ? { heroImage: safe } : { coupleImage: safe }),
                }));
              }}
              placeholder="https://images.unsplash.com/..."
              className="w-full px-3 py-1.5 rounded-lg border border-[#E4D5C3] bg-white text-xs"
            />
          </div>

          {isHero && (
            <div className="space-y-1">
              <label className="block text-[11px] font-bold text-[#1C1412]">
                Cover Architecture (6 Styles)
              </label>
              <select
                aria-label="Cover architecture style"
                data-testid="manual-cover-architecture-select"
                value={draft.coverLayout}
                onChange={(e) =>
                  onUpdateDraft((prev) => ({
                    ...prev,
                    coverLayout: e.target.value as WebsiteCoverLayoutId,
                    heroPhotoPlacement: 'auto',
                  }))
                }
                className="w-full px-2.5 py-1.5 rounded-lg border border-[#E4D5C3] bg-white text-xs"
              >
                {WEBSITE_COVER_LAYOUTS.map((cl) => (
                  <option key={cl.id} value={cl.id}>
                    {cl.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Focal Point & Frame */}
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <label className="block text-[11px] font-bold text-[#1C1412]">Focal Point</label>
              <select
                aria-label="Photograph focal point"
                value={transform.focalPoint}
                onChange={(e) => {
                  const fp = e.target.value as 'center' | 'top' | 'bottom' | 'left' | 'right';
                  onUpdateDraft((prev) => ({
                    ...prev,
                    ...(isHero
                      ? { heroImageTransform: { ...prev.heroImageTransform, focalPoint: fp } }
                      : {
                          coupleImageTransform: {
                            ...prev.coupleImageTransform,
                            focalPoint: fp,
                          },
                        }),
                  }));
                }}
                className="w-full px-2 py-1.5 rounded-lg border border-[#E4D5C3] bg-white text-xs capitalize"
              >
                {(['center', 'top', 'bottom', 'left', 'right'] as const).map((fp) => (
                  <option key={fp} value={fp}>
                    {fp}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-bold text-[#1C1412]">
                Frame (15 Styles)
              </label>
              <select
                aria-label="Photograph frame style"
                value={photoOverride.frameId || draft.heroPhotoFrameId}
                onChange={(e) => {
                  const fId = e.target.value as HeroPhotoFrameId;
                  onUpdateDraft((prev) => ({
                    ...prev,
                    heroPhotoFrameId: fId,
                  }));
                  handleUpdatePhotoStyle(photoKey, { frameId: fId });
                }}
                className="w-full px-2 py-1.5 rounded-lg border border-[#E4D5C3] bg-white text-xs"
              >
                {HERO_PHOTO_FRAMES.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Precise Slider + Numeric Inputs for Photo */}
          <div className="space-y-3 pt-2 border-t border-[#E4D5C3]">
            <PreciseSliderNumberControl
              label="Crop Zoom"
              unit="%"
              min={90}
              max={150}
              value={transform.zoomPct}
              testIdPrefix="prop-photo-zoom"
              onChange={(z) =>
                onUpdateDraft((prev) => ({
                  ...prev,
                  ...(isHero
                    ? { heroImageTransform: { ...prev.heroImageTransform, zoomPct: z } }
                    : { coupleImageTransform: { ...prev.coupleImageTransform, zoomPct: z } }),
                }))
              }
            />

            <PreciseSliderNumberControl
              label="Overlay Tint"
              unit="%"
              min={0}
              max={75}
              value={transform.overlayOpacityPct ?? 28}
              testIdPrefix="prop-photo-overlay"
              onChange={(ov) =>
                onUpdateDraft((prev) => ({
                  ...prev,
                  ...(isHero
                    ? {
                        heroImageTransform: {
                          ...prev.heroImageTransform,
                          overlayOpacityPct: ov,
                        },
                      }
                    : {
                        coupleImageTransform: {
                          ...prev.coupleImageTransform,
                          overlayOpacityPct: ov,
                        },
                      }),
                }))
              }
            />

            <div className="space-y-1">
              <label className="block text-[11px] font-bold text-[#1C1412]">
                Aspect Ratio
              </label>
              <div className="grid grid-cols-4 gap-1">
                {(['16:9', '4:3', '1:1', '3:4'] as const).map((ar) => (
                  <button
                    key={ar}
                    type="button"
                    data-testid={`prop-photo-aspect-${ar}`}
                    onClick={() =>
                      onUpdateDraft((prev) => ({
                        ...prev,
                        ...(isHero
                          ? { heroImageTransform: { ...prev.heroImageTransform, aspectRatio: ar } }
                          : { coupleImageTransform: { ...prev.coupleImageTransform, aspectRatio: ar } }),
                      }))
                    }
                    className={`py-1 rounded border text-[10px] font-bold cursor-pointer ${
                      transform.aspectRatio === ar
                        ? 'border-[#782F40] bg-[#782F40] text-white'
                        : 'border-[#E4D5C3] bg-white'
                    }`}
                  >
                    {ar}
                  </button>
                ))}
              </div>
            </div>

            <PreciseSliderNumberControl
              label="Element Width"
              unit="%"
              min={25}
              max={100}
              value={photoOverride.widthPct ?? 100}
              testIdPrefix="prop-width"
              onChange={(val) => handleUpdatePhotoStyle(photoKey, { widthPct: val })}
            />

            <PreciseSliderNumberControl
              label="Element Height"
              unit="px"
              min={0}
              max={800}
              value={photoOverride.heightPx ?? 0}
              testIdPrefix="prop-height"
              onChange={(val) =>
                handleUpdatePhotoStyle(photoKey, { heightPx: val > 0 ? val : undefined })
              }
            />

            <PreciseSliderNumberControl
              label="Rotation"
              unit="deg"
              min={-45}
              max={45}
              value={photoOverride.rotationDeg ?? 0}
              testIdPrefix="prop-rotation"
              onChange={(val) => handleUpdatePhotoStyle(photoKey, { rotationDeg: val })}
            />

            <PreciseSliderNumberControl
              label="Opacity"
              unit="%"
              min={10}
              max={100}
              value={photoOverride.opacityPct ?? 100}
              testIdPrefix="prop-opacity"
              onChange={(val) => handleUpdatePhotoStyle(photoKey, { opacityPct: val })}
            />

            <PreciseSliderNumberControl
              label="Border Radius"
              unit="px"
              min={0}
              max={64}
              value={photoOverride.borderRadiusPx ?? 24}
              testIdPrefix="prop-border-radius"
              onChange={(val) => handleUpdatePhotoStyle(photoKey, { borderRadiusPx: val })}
            />

            <PreciseSliderNumberControl
              label="Padding"
              unit="px"
              min={0}
              max={96}
              value={photoOverride.paddingPx ?? 0}
              testIdPrefix="prop-padding"
              onChange={(val) => handleUpdatePhotoStyle(photoKey, { paddingPx: val })}
            />

            <PreciseSliderNumberControl
              label="Margin"
              unit="px"
              min={0}
              max={96}
              value={photoOverride.marginPx ?? 0}
              testIdPrefix="prop-margin"
              onChange={(val) => handleUpdatePhotoStyle(photoKey, { marginPx: val })}
            />

            <PreciseSliderNumberControl
              label="Animation Duration"
              unit="ms"
              min={150}
              max={2500}
              step={50}
              value={photoOverride.animationDurationMs ?? 600}
              testIdPrefix="prop-animation-duration"
              onChange={(val) => handleUpdatePhotoStyle(photoKey, { animationDurationMs: val })}
            />

            <PreciseSliderNumberControl
              label="Animation Delay"
              unit="ms"
              min={0}
              max={1500}
              step={50}
              value={photoOverride.animationDelayMs ?? 0}
              testIdPrefix="prop-animation-delay"
              onChange={(val) => handleUpdatePhotoStyle(photoKey, { animationDelayMs: val })}
            />
          </div>
        </div>
      );
    }

    if (selectedElement.kind === 'section' && selectedElement.sectionId) {
      const secId = selectedElement.sectionId;
      const secSetting = draft.sections.find((s) => s.id === secId);
      const catalogMeta = WEBSITE_SECTION_CATALOG.find((c) => c.id === secId);
      const secStyle = getEffectiveSectionStyle(secId);

      return (
        <div className="space-y-4" data-testid="contextual-properties-section">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E4D5C3]">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#782F40]">
                Selected Website Section
              </div>
              <div className="text-xs font-bold text-[#1C1412]">{selectedElement.label}</div>
            </div>
            <button
              type="button"
              data-testid="reset-section-style-btn"
              onClick={() => handleResetSectionStyle(secId)}
              className="px-2.5 py-1 rounded-lg border border-[#E4D5C3] hover:bg-[#FAF7F2] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Section</span>
            </button>
          </div>

          {renderDeviceOverrideScopeSelector()}
          {renderElementLayoutControls(selectedElement.elementId)}

          {secSetting && (
            <div className="space-y-2">
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-[#1C1412]">
                  Section Heading
                </label>
                <input
                  type="text"
                  value={secSetting.customHeading || ''}
                  placeholder={catalogMeta?.defaultHeading}
                  onChange={(e) =>
                    onUpdateDraft((prev) => ({
                      ...prev,
                      sections: prev.sections.map((s) =>
                        s.id === secId
                          ? { ...s, customHeading: e.target.value.slice(0, 90) }
                          : s
                      ),
                    }))
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-[#E4D5C3] bg-white text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-[#1C1412]">
                  Section Subtitle
                </label>
                <input
                  type="text"
                  value={secSetting.customSubtitle || ''}
                  placeholder={catalogMeta?.defaultSubtitle}
                  onChange={(e) =>
                    onUpdateDraft((prev) => ({
                      ...prev,
                      sections: prev.sections.map((s) =>
                        s.id === secId
                          ? { ...s, customSubtitle: e.target.value.slice(0, 140) }
                          : s
                      ),
                    }))
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-[#E4D5C3] bg-white text-xs"
                />
              </div>
            </div>
          )}

          {/* Section Container Styling */}
          <div className="grid grid-cols-2 gap-2">
            <label className="p-2 rounded-xl border border-[#E4D5C3] bg-white flex items-center justify-between text-xs cursor-pointer">
              <span className="text-[11px] font-semibold">Section Bg</span>
              <input
                type="color"
                value={secStyle.backgroundColor || draft.canvasBg}
                onChange={(e) =>
                  handleUpdateSectionStyle(secId, {
                    backgroundColor: sanitizeCreativeColor(e.target.value, draft.canvasBg),
                  })
                }
                className="w-6 h-6 rounded border-0 cursor-pointer"
              />
            </label>
            <label className="p-2 rounded-xl border border-[#E4D5C3] bg-white flex items-center justify-between text-xs cursor-pointer">
              <span className="text-[11px] font-semibold">Text Colour</span>
              <input
                type="color"
                value={secStyle.textColor || '#1C1412'}
                onChange={(e) =>
                  handleUpdateSectionStyle(secId, {
                    textColor: sanitizeCreativeColor(e.target.value, '#1C1412'),
                  })
                }
                className="w-6 h-6 rounded border-0 cursor-pointer"
              />
            </label>
          </div>

          {/* Precise Slider + Numeric Inputs for Section */}
          <div className="space-y-3 pt-2 border-t border-[#E4D5C3]">
            <PreciseSliderNumberControl
              label="Element Width"
              unit="%"
              min={40}
              max={100}
              value={secStyle.widthPct ?? 100}
              testIdPrefix="prop-width"
              onChange={(val) => handleUpdateSectionStyle(secId, { widthPct: val })}
            />

            <PreciseSliderNumberControl
              label="Min Height"
              unit="px"
              min={0}
              max={800}
              value={secStyle.heightPx ?? 0}
              testIdPrefix="prop-height"
              onChange={(val) =>
                handleUpdateSectionStyle(secId, { heightPx: val > 0 ? val : undefined })
              }
            />

            <PreciseSliderNumberControl
              label="Rotation"
              unit="deg"
              min={-15}
              max={15}
              value={secStyle.rotationDeg ?? 0}
              testIdPrefix="prop-rotation"
              onChange={(val) => handleUpdateSectionStyle(secId, { rotationDeg: val })}
            />

            <PreciseSliderNumberControl
              label="Opacity"
              unit="%"
              min={20}
              max={100}
              value={secStyle.opacityPct ?? 100}
              testIdPrefix="prop-opacity"
              onChange={(val) => handleUpdateSectionStyle(secId, { opacityPct: val })}
            />

            <PreciseSliderNumberControl
              label="Border Radius"
              unit="px"
              min={0}
              max={64}
              value={secStyle.borderRadiusPx ?? 0}
              testIdPrefix="prop-border-radius"
              onChange={(val) => handleUpdateSectionStyle(secId, { borderRadiusPx: val })}
            />

            <PreciseSliderNumberControl
              label="Padding"
              unit="px"
              min={0}
              max={96}
              value={secStyle.paddingPx ?? 24}
              testIdPrefix="prop-padding"
              onChange={(val) => handleUpdateSectionStyle(secId, { paddingPx: val })}
            />

            <PreciseSliderNumberControl
              label="Margin"
              unit="px"
              min={0}
              max={96}
              value={secStyle.marginPx ?? 0}
              testIdPrefix="prop-margin"
              onChange={(val) => handleUpdateSectionStyle(secId, { marginPx: val })}
            />

            <PreciseSliderNumberControl
              label="Animation Duration"
              unit="ms"
              min={150}
              max={2500}
              step={50}
              value={secStyle.animationDurationMs ?? 600}
              testIdPrefix="prop-animation-duration"
              onChange={(val) => handleUpdateSectionStyle(secId, { animationDurationMs: val })}
            />

            <PreciseSliderNumberControl
              label="Animation Delay"
              unit="ms"
              min={0}
              max={1500}
              step={50}
              value={secStyle.animationDelayMs ?? 0}
              testIdPrefix="prop-animation-delay"
              onChange={(val) => handleUpdateSectionStyle(secId, { animationDelayMs: val })}
            />
          </div>

          <div className="pt-2 border-t border-[#E4D5C3]">
            <button
              type="button"
              data-testid="apply-style-globally-btn"
              onClick={() => handleApplySectionStyleGlobally(secId)}
              className="w-full py-2 px-3 rounded-xl border border-[#782F40] bg-white hover:bg-[#782F40] hover:text-white text-[#782F40] text-xs font-bold transition-colors cursor-pointer"
            >
              Apply Globally to All Sections
            </button>
          </div>
        </div>
      );
    }

    if (selectedElement.kind === 'block' && selectedElement.blockId) {
      const blk = draft.creativeStudio.customBlocks.find(
        (b) => b.id === selectedElement.blockId
      );
      if (!blk) return null;

      return (
        <div className="space-y-4" data-testid="contextual-properties-block">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E4D5C3]">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#782F40]">
                Custom Visual Block
              </div>
              <div className="text-xs font-bold text-[#1C1412] capitalize">
                {blk.type.replace(/_/g, ' ')}
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                data-testid="reset-block-style-btn"
                onClick={() => handleResetCustomBlockStyle(blk.id)}
                className="px-2 py-1 rounded-lg border border-[#E4D5C3] hover:bg-[#FAF7F2] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          {renderElementLayoutControls(selectedElement.elementId)}

          {/* Slot Position */}
          <div className="space-y-1">
            <label className="block text-[11px] font-bold text-[#1C1412]">
              Canvas Placement Slot
            </label>
            <select
              aria-label="Custom block placement slot"
              value={blk.slot || 'after_hero'}
              onChange={(e) =>
                handleUpdateCustomBlock(blk.id, {
                  slot: e.target.value as CreativeCustomBlock['slot'],
                })
              }
              className="w-full px-2.5 py-1.5 rounded-lg border border-[#E4D5C3] bg-white text-xs"
            >
              <option value="after_hero">After Hero Banner</option>
              <option value="before_wishlist">Above Gift Wishlist</option>
              <option value="after_wishlist">Below Gift Wishlist</option>
              <option value="before_footer">Above Website Footer</option>
            </select>
          </div>

          {/* Content controls by block type */}
          {(blk.type === 'heading' ||
            blk.type === 'paragraph' ||
            blk.type === 'photo_text' ||
            blk.type === 'two_column' ||
            blk.type === 'three_column' ||
            blk.type === 'monogram' ||
            blk.type === 'decorative_shape') && (
            <div className="space-y-1">
              <label className="block text-[11px] font-bold text-[#1C1412]">Heading</label>
              <input
                type="text"
                data-testid="custom-block-heading-input"
                value={blk.headingText || ''}
                onChange={(e) =>
                  handleUpdateCustomBlockText(blk.id, 'headingText', e.target.value)
                }
                className="w-full px-3 py-1.5 rounded-lg border border-[#E4D5C3] bg-white text-xs"
              />
            </div>
          )}

          {(blk.type === 'paragraph' ||
            blk.type === 'heading' ||
            blk.type === 'photo_text' ||
            blk.type === 'quote' ||
            blk.type === 'monogram' ||
            blk.type === 'decorative_shape') && (
            <div className="space-y-1">
              <label className="block text-[11px] font-bold text-[#1C1412]">
                {blk.type === 'quote' ? 'Quote Text' : 'Body / Caption Copy'}
              </label>
              <textarea
                rows={3}
                data-testid="custom-block-body-input"
                value={blk.bodyText || ''}
                onChange={(e) =>
                  handleUpdateCustomBlockText(blk.id, 'bodyText', e.target.value)
                }
                className="w-full px-3 py-1.5 rounded-lg border border-[#E4D5C3] bg-white text-xs"
              />
            </div>
          )}

          {blk.type === 'quote' && (
            <div className="space-y-1">
              <label className="block text-[11px] font-bold text-[#1C1412]">
                Quote Attribution
              </label>
              <input
                type="text"
                value={blk.quoteAttribution || ''}
                onChange={(e) =>
                  handleUpdateCustomBlockText(blk.id, 'quoteAttribution', e.target.value)
                }
                className="w-full px-3 py-1.5 rounded-lg border border-[#E4D5C3] bg-white text-xs"
              />
            </div>
          )}

          {(blk.type === 'photograph' || blk.type === 'photo_text') && (
            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold text-[#1C1412]">
                Block Photograph URL
              </label>
              <input
                type="url"
                value={blk.imageUrl || ''}
                onChange={(e) =>
                  handleUpdateCustomBlock(blk.id, {
                    imageUrl: sanitizeCreativeMediaUrl(e.target.value),
                  })
                }
                className="w-full px-3 py-1.5 rounded-lg border border-[#E4D5C3] bg-white text-xs"
              />
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-[#1C1412]">
                  Photo Frame Style
                </label>
                <select
                  aria-label="Custom block photo frame"
                  value={blk.imageFrameId || 'royal-arch'}
                  onChange={(e) =>
                    handleUpdateCustomBlock(blk.id, {
                      imageFrameId: e.target.value as HeroPhotoFrameId,
                    })
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#E4D5C3] bg-white text-xs"
                >
                  {HERO_PHOTO_FRAMES.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {blk.type === 'button' && (
            <div className="space-y-2">
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-[#1C1412]">
                  Button Label
                </label>
                <input
                  type="text"
                  value={blk.buttonLabel || ''}
                  onChange={(e) =>
                    handleUpdateCustomBlockText(blk.id, 'buttonLabel', e.target.value)
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-[#E4D5C3] bg-white text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-[#1C1412]">
                  Target Section
                </label>
                <select
                  aria-label="Button target section"
                  value={blk.buttonTargetSection || 'schedule'}
                  onChange={(e) =>
                    handleUpdateCustomBlock(blk.id, {
                      buttonTargetSection: e.target.value as WebsiteSectionId,
                    })
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#E4D5C3] bg-white text-xs"
                >
                  {WEBSITE_SECTION_CATALOG.map((sec) => (
                    <option key={sec.id} value={sec.id}>
                      {sec.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {blk.type === 'decorative_divider' && (
            <div className="space-y-1">
              <label className="block text-[11px] font-bold text-[#1C1412]">
                Divider Motif (25)
              </label>
              <select
                aria-label="Decorative divider motif"
                value={blk.dividerId || 'lotus-garland'}
                onChange={(e) =>
                  handleUpdateCustomBlock(blk.id, {
                    dividerId: e.target.value as HeroDividerId,
                  })
                }
                className="w-full px-2.5 py-1.5 rounded-lg border border-[#E4D5C3] bg-white text-xs"
              >
                {HERO_DECORATIVE_DIVIDERS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {blk.type === 'monogram' && (
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-[#1C1412]">Initials</label>
                <input
                  type="text"
                  maxLength={5}
                  value={blk.monogramInitials || ''}
                  onChange={(e) =>
                    handleUpdateCustomBlock(blk.id, {
                      monogramInitials: e.target.value.slice(0, 5),
                    })
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#E4D5C3] bg-white text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-[#1C1412]">Crest Style</label>
                <select
                  aria-label="Monogram crest style"
                  value={blk.monogramStyle || 'royal-crest'}
                  onChange={(e) =>
                    handleUpdateCustomBlock(blk.id, {
                      monogramStyle: e.target.value as MonogramStyleId,
                    })
                  }
                  className="w-full px-2 py-1.5 rounded-lg border border-[#E4D5C3] bg-white text-xs"
                >
                  {MONOGRAM_STYLES.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* Container Colours */}
          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#E4D5C3]">
            <label className="p-2 rounded-xl border border-[#E4D5C3] bg-white flex items-center justify-between text-xs cursor-pointer">
              <span className="text-[11px] font-semibold">Block Bg</span>
              <input
                type="color"
                value={blk.backgroundColor || draft.canvasBg}
                onChange={(e) =>
                  handleUpdateCustomBlock(blk.id, {
                    backgroundColor: sanitizeCreativeColor(e.target.value, draft.canvasBg),
                  })
                }
                className="w-6 h-6 rounded border-0 cursor-pointer"
              />
            </label>
            <label className="p-2 rounded-xl border border-[#E4D5C3] bg-white flex items-center justify-between text-xs cursor-pointer">
              <span className="text-[11px] font-semibold">Text Colour</span>
              <input
                type="color"
                value={blk.textColor || '#1C1412'}
                onChange={(e) =>
                  handleUpdateCustomBlock(blk.id, {
                    textColor: sanitizeCreativeColor(e.target.value, '#1C1412'),
                  })
                }
                className="w-6 h-6 rounded border-0 cursor-pointer"
              />
            </label>
          </div>

          {/* Precise Sliders + Numeric Inputs for Custom Block */}
          <div className="space-y-3 pt-2 border-t border-[#E4D5C3]">
            <PreciseSliderNumberControl
              label="Element Width"
              unit="%"
              min={25}
              max={100}
              value={blk.widthPct ?? 100}
              testIdPrefix="prop-width"
              onChange={(val) => handleUpdateCustomBlock(blk.id, { widthPct: val })}
            />

            <PreciseSliderNumberControl
              label="Rotation"
              unit="deg"
              min={-45}
              max={45}
              value={blk.rotationDeg ?? 0}
              testIdPrefix="prop-rotation"
              onChange={(val) => handleUpdateCustomBlock(blk.id, { rotationDeg: val })}
            />

            <PreciseSliderNumberControl
              label="Opacity"
              unit="%"
              min={10}
              max={100}
              value={blk.opacityPct ?? 100}
              testIdPrefix="prop-opacity"
              onChange={(val) => handleUpdateCustomBlock(blk.id, { opacityPct: val })}
            />

            <PreciseSliderNumberControl
              label="Border Radius"
              unit="px"
              min={0}
              max={64}
              value={blk.borderRadiusPx ?? 20}
              testIdPrefix="prop-border-radius"
              onChange={(val) => handleUpdateCustomBlock(blk.id, { borderRadiusPx: val })}
            />

            <PreciseSliderNumberControl
              label="Padding"
              unit="px"
              min={0}
              max={96}
              value={blk.paddingPx ?? 24}
              testIdPrefix="prop-padding"
              onChange={(val) => handleUpdateCustomBlock(blk.id, { paddingPx: val })}
            />

            <PreciseSliderNumberControl
              label="Margin"
              unit="px"
              min={0}
              max={96}
              value={blk.marginPx ?? 0}
              testIdPrefix="prop-margin"
              onChange={(val) => handleUpdateCustomBlock(blk.id, { marginPx: val })}
            />
          </div>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E4D5C3]">
            <button
              type="button"
              onClick={() => handleDuplicateCustomBlock(blk.id)}
              className="px-2.5 py-1.5 rounded-lg border border-[#E4D5C3] bg-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Duplicate</span>
            </button>
            <button
              type="button"
              onClick={() => handleRemoveCustomBlock(blk.id)}
              className="px-2.5 py-1.5 rounded-lg border border-red-200 bg-red-50 text-red-700 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete Block</span>
            </button>
          </div>
        </div>
      );
    }

    // Fallback: Canvas Background & Backdrop properties
    const activeBgStyleType = draft.backgroundStyleType || 'solid';
    return (
      <div className="space-y-4" data-testid="contextual-properties-background">
        <div className="pb-2 border-b border-[#E4D5C3]">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#782F40]">
            Website Canvas &amp; Backdrop
          </div>
          <div className="text-xs font-bold text-[#1C1412]">Background &amp; Surface</div>
        </div>

        {/* Backdrop Style Mode */}
        <div className="space-y-1.5">
          <label className="block text-[11px] font-bold text-[#1C1412]">
            Background Mode
          </label>
          <div className="grid grid-cols-3 gap-1">
            {(
              [
                { id: 'solid', label: 'Solid' },
                { id: 'gradient', label: 'Gradient' },
                { id: 'pattern', label: 'Pattern' },
                { id: 'texture', label: 'Texture' },
                { id: 'custom_image', label: 'Custom Image' },
              ] as const
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                data-testid={`backdrop-style-type-${mode.id}`}
                onClick={() =>
                  onUpdateDraft((prev) => ({
                    ...prev,
                    backgroundStyleType: mode.id,
                    ...(mode.id === 'gradient' && !prev.backgroundGradientCss
                      ? {
                          backgroundGradientCss: `linear-gradient(155deg, ${prev.canvasBg} 0%, ${prev.accentColor}22 100%)`,
                        }
                      : {}),
                    ...(mode.id === 'pattern' && prev.backgroundPresetId === 'clean-ivory'
                      ? { backgroundPresetId: 'zari-weave' }
                      : {}),
                    ...(mode.id === 'texture' && prev.backgroundPresetId === 'clean-ivory'
                      ? { backgroundPresetId: 'silk-grain' }
                      : {}),
                  }))
                }
                className={`py-1.5 px-2 rounded-lg border text-[10px] font-bold cursor-pointer ${
                  activeBgStyleType === mode.id
                    ? 'border-[#782F40] bg-[#782F40] text-white'
                    : 'border-[#E4D5C3] bg-white text-[#1C1412]'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>
        </div>

        <label className="p-2 rounded-xl border border-[#E4D5C3] bg-white flex items-center justify-between text-xs cursor-pointer">
          <span className="text-[11px] font-semibold">Canvas Base Colour</span>
          <input
            type="color"
            data-testid="backdrop-canvas-color-input"
            value={draft.canvasBg}
            onChange={(e) =>
              onUpdateDraft((prev) => ({
                ...prev,
                canvasBg: sanitizeCreativeColor(e.target.value, prev.canvasBg),
              }))
            }
            className="w-6 h-6 rounded border-0 cursor-pointer"
          />
        </label>

        {activeBgStyleType === 'custom_image' && (
          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold text-[#1C1412]">
              Custom Backdrop Image URL
            </label>
            <input
              type="url"
              data-testid="backdrop-custom-image-url-input"
              value={draft.customBackgroundImageUrl || ''}
              onChange={(e) =>
                onUpdateDraft((prev) => ({
                  ...prev,
                  backgroundStyleType: 'custom_image',
                  customBackgroundImageUrl: sanitizeCreativeMediaUrl(e.target.value),
                }))
              }
              placeholder="https://images.unsplash.com/..."
              className="w-full px-2.5 py-1.5 rounded-lg border border-[#E4D5C3] bg-white text-xs"
            />
          </div>
        )}

        <PreciseSliderNumberControl
          label="Pattern / Wash Scale"
          unit="%"
          min={40}
          max={220}
          step={5}
          value={draft.backgroundPatternScalePct ?? 100}
          testIdPrefix="prop-backdrop-scale"
          onChange={(val) =>
            onUpdateDraft((prev) => ({ ...prev, backgroundPatternScalePct: val }))
          }
        />

        <PreciseSliderNumberControl
          label="Backdrop Opacity"
          unit="%"
          min={15}
          max={100}
          step={5}
          value={draft.backgroundOpacityPct ?? 100}
          testIdPrefix="prop-backdrop-opacity"
          onChange={(val) =>
            onUpdateDraft((prev) => ({ ...prev, backgroundOpacityPct: val }))
          }
        />

        <div className="space-y-1.5">
          <div className="text-[11px] font-bold text-[#1C1412]">Motif &amp; Texture Presets</div>
          {WEBSITE_BACKGROUND_PRESETS.map((bg) => (
            <button
              key={bg.id}
              type="button"
              data-testid={`creative-backdrop-preset-${bg.id}`}
              onClick={() =>
                onUpdateDraft((prev) => ({
                  ...prev,
                  backgroundPresetId: bg.id as WebsiteBackgroundPresetId,
                  backgroundStyleType:
                    bg.id === 'clean-ivory'
                      ? 'solid'
                      : bg.id === 'silk-grain' || bg.id === 'sandstone-arch'
                      ? 'texture'
                      : 'pattern',
                }))
              }
              className={`w-full p-2.5 rounded-xl border text-left cursor-pointer ${
                draft.backgroundPresetId === bg.id
                  ? 'border-[#782F40] bg-[#782F40]/5 ring-1 ring-[#782F40]'
                  : 'border-[#E4D5C3] bg-white'
              }`}
            >
              <div className="text-xs font-bold text-[#1C1412]">{bg.label}</div>
              <div className="text-[10px] text-[#262626]/65">{bg.description}</div>
            </button>
          ))}
        </div>
      </div>
    );
  };

  const canvasViewportWidthClass =
    studioViewport === 'mobile'
      ? 'w-[390px] max-w-full'
      : studioViewport === 'tablet'
      ? 'w-[768px] max-w-full'
      : 'w-full max-w-[1280px]';

  return (
    <div
      data-testid="creative-studio-workspace"
      className="fixed inset-0 z-50 bg-[#F3EDE3] text-[#1C1412] flex flex-col overflow-hidden"
    >
      {/* ====================================================================
          A. COMPACT TOP STUDIO TOOLBAR WITH PROMINENT TEMPLATE | MANUAL SWITCH
         ==================================================================== */}
      <header
        data-testid="creative-studio-top-toolbar"
        className="min-h-14 py-1.5 px-3 sm:px-4 bg-[#FAF7F2] border-b border-[#E4D5C3] flex flex-wrap lg:flex-nowrap items-center justify-between gap-2 shrink-0 z-30"
      >
        {/* Left: Back to Dashboard + Studio Branding + Celebration Name + Draft Status */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            data-testid="creative-studio-back-dashboard-btn"
            onClick={onBackToDashboard}
            className="min-h-[36px] px-2.5 py-1.5 rounded-xl border border-[#E4D5C3] bg-white hover:bg-[#FAF7F2] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            title="Return to Host Dashboard"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#782F40]" />
            <span className="hidden md:inline">Dashboard</span>
          </button>

          <div className="hidden sm:flex items-center gap-2 min-w-0">
            <span className="w-7 h-7 rounded-lg bg-[#782F40] text-[#FAF7F2] font-serif-luxury font-bold text-sm inline-flex items-center justify-center shrink-0">
              S
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-serif-luxury font-bold text-sm text-[#782F40] truncate">
                  {draft.partnerTwo.trim()
                    ? `${draft.partnerOne} & ${draft.partnerTwo}`
                    : draft.partnerOne || 'Celebration Studio'}
                </span>
                <span className="hidden xl:inline-flex px-2 py-0.5 rounded-full bg-[#782F40]/10 text-[#782F40] text-[10px] font-bold">
                  {currentTierDisplayName}
                </span>
              </div>
              <div className="text-[10px] text-[#262626]/65 truncate">
                {draftSaveStatusLabel}
              </div>
            </div>
          </div>
        </div>

        {/* Center: Prominent Segmented Switch (Template Mode | Manual Mode) + Undo / Redo */}
        <div className="flex items-center gap-2 shrink-0">
          <div
            data-testid="studio-mode-switch"
            role="tablist"
            aria-label="Website Editor Mode Switch"
            className="inline-flex items-center p-1 rounded-xl bg-white border border-[#D4C3AE] shadow-2xs"
          >
            <button
              type="button"
              role="tab"
              aria-selected={false}
              data-testid="studio-mode-template-btn"
              onClick={() => {
                savePreferredStudioMode('template');
                onSwitchToQuickBuilder();
              }}
              className="px-3 py-1 rounded-lg text-xs font-bold text-[#262626]/75 hover:text-[#782F40] transition-colors cursor-pointer"
            >
              Auto Mode
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={true}
              data-testid="studio-mode-manual-btn"
              className="px-3 py-1 rounded-lg text-xs font-bold bg-[#782F40] text-white shadow-2xs cursor-pointer"
            >
              Manual Mode
            </button>
          </div>

          <button
            type="button"
            data-testid="creative-studio-undo-btn"
            onClick={onUndo}
            disabled={!canUndo}
            title="Undo (Ctrl+Z)"
            aria-label="Undo last studio change"
            className="min-h-[36px] min-w-[36px] p-2 rounded-xl border border-[#E4D5C3] bg-white hover:bg-[#FAF7F2] disabled:opacity-40 cursor-pointer inline-flex items-center justify-center"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            data-testid="creative-studio-redo-btn"
            onClick={onRedo}
            disabled={!canRedo}
            title="Redo (Ctrl+Y)"
            aria-label="Redo last studio change"
            className="min-h-[36px] min-w-[36px] p-2 rounded-xl border border-[#E4D5C3] bg-white hover:bg-[#FAF7F2] disabled:opacity-40 cursor-pointer inline-flex items-center justify-center"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>

          {/* Legacy compatibility testid alias for switching back to Template Mode */}
          <button
            type="button"
            data-testid="switch-to-quick-builder-btn"
            onClick={() => {
              savePreferredStudioMode('template');
              onSwitchToQuickBuilder();
            }}
            className="sr-only"
          >
            Switch to Template Mode
          </button>
        </div>

        {/* Right: Save Draft / Full-Screen Preview / Publish Website */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            data-testid="creative-studio-save-draft-btn"
            onClick={() => {
              onSaveDraft();
              showTransientNotice('Draft saved.');
            }}
            className="min-h-[36px] px-3 py-1.5 rounded-xl border border-[#E4D5C3] bg-white hover:bg-[#FAF7F2] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5 text-[#782F40]" />
            <span className="hidden md:inline">Save Draft</span>
          </button>

          <button
            type="button"
            data-testid="creative-studio-fullscreen-preview-btn"
            onClick={onOpenFullScreenPreview}
            className="min-h-[36px] px-3 py-1.5 rounded-xl border border-[#782F40] bg-white hover:bg-[#782F40]/5 text-[#782F40] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Full-Screen Preview</span>
          </button>

          <button
            type="button"
            data-testid="creative-studio-publish-btn"
            onClick={onPublishWebsite}
            className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Rocket className="w-3.5 h-3.5 text-[#F3D89B]" />
            <span>Publish Website</span>
          </button>
        </div>
      </header>

      {/* Optional Toast / Error Banner */}
      {(studioToast || publishingError) && (
        <div className="px-4 py-1.5 bg-[#782F40] text-white text-xs font-semibold flex items-center justify-between gap-2 shrink-0 z-20">
          <span className="truncate">{publishingError || studioToast}</span>
          {studioToast && (
            <button
              type="button"
              onClick={() => setStudioToast(null)}
              className="text-white/80 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {/* ====================================================================
          MAIN 3-ZONE STUDIO BODY (LEFT RAIL+DRAWER | CENTER CANVAS | RIGHT PROPERTIES)
         ==================================================================== */}
      <div className="flex-1 min-h-0 flex overflow-hidden relative">
        {/* B1. LEFT VERTICAL TOOL ICON RAIL (Desktop & Tablet) */}
        <aside
          aria-label="Creative Studio Tool Rail"
          className="hidden lg:flex w-[74px] bg-[#1C1412] text-[#FAF7F2] flex-col items-center py-2.5 gap-1 shrink-0 z-20 overflow-y-auto"
        >
          {LEFT_TOOLBAR_ITEMS.map((item) => {
            const IconComp = item.icon;
            const isActive = activeLeftTool === item.id && !isLeftDrawerCollapsed;
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`creative-left-tool-${item.id}`}
                onClick={() => {
                  if (activeLeftTool === item.id && !isLeftDrawerCollapsed) {
                    setIsLeftDrawerCollapsed(true);
                  } else {
                    setActiveLeftTool(item.id);
                    setIsLeftDrawerCollapsed(false);
                  }
                }}
                className={`w-14 py-2 px-1 rounded-xl flex flex-col items-center justify-center gap-1 text-[10px] font-semibold transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#782F40] text-white shadow-xs'
                    : 'text-[#FAF7F2]/70 hover:text-white hover:bg-white/10'
                }`}
              >
                <IconComp className="w-4 h-4" />
                <span className="truncate max-w-full">{item.shortLabel}</span>
              </button>
            );
          })}
        </aside>

        {/* B2. LEFT EXPANDABLE TOOL DRAWER (Only 1 open at a time, collapsible) */}
        {!isLeftDrawerCollapsed && (
          <aside
            aria-label="Active Tool Panel"
            data-testid="creative-left-tool-drawer"
            className="hidden lg:flex w-80 bg-[#FAF7F2] border-r border-[#E4D5C3] flex-col shrink-0 z-10 overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-[#E4D5C3] flex items-center justify-between gap-2 shrink-0">
              <span className="font-serif-luxury font-bold text-base text-[#782F40]">
                {LEFT_TOOLBAR_ITEMS.find((i) => i.id === activeLeftTool)?.label}
              </span>
              <button
                type="button"
                onClick={() => setIsLeftDrawerCollapsed(true)}
                title="Collapse tool panel to expand canvas"
                aria-label="Collapse left tool panel"
                className="p-1.5 rounded-lg border border-[#E4D5C3] bg-white hover:bg-[#FAF7F2] text-xs cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3.5">
              {renderLeftToolPanelContent()}
            </div>
          </aside>
        )}

        {isLeftDrawerCollapsed && (
          <button
            type="button"
            onClick={() => setIsLeftDrawerCollapsed(false)}
            title="Expand tool panel"
            aria-label="Expand left tool panel"
            className="hidden lg:inline-flex absolute left-[78px] top-3 z-20 p-1.5 rounded-lg border border-[#E4D5C3] bg-[#FAF7F2] shadow-sm cursor-pointer"
          >
            <ChevronRight className="w-4 h-4 text-[#782F40]" />
          </button>
        )}

        {/* C. CENTRAL INTERACTIVE WEBSITE CANVAS */}
        <section
          aria-label="Interactive Website Canvas"
          className="flex-1 min-w-0 flex flex-col bg-[#E8DFD1] overflow-hidden"
        >
          {/* Canvas Sub-Toolbar: Viewport Switcher | Selection Breadcrumb | Zoom Controls */}
          <div className="min-h-11 px-3 py-1.5 bg-[#FAF7F2]/90 border-b border-[#E4D5C3] flex flex-wrap items-center justify-between gap-2 shrink-0">
            {/* Device Viewport Switcher */}
            <div className="inline-flex items-center rounded-xl border border-[#E4D5C3] bg-white p-0.5 shrink-0">
              {(
                [
                  { id: 'mobile', label: 'Mobile', icon: Smartphone },
                  { id: 'tablet', label: 'Tablet', icon: Tablet },
                  { id: 'desktop', label: 'Desktop', icon: Monitor },
                ] as const
              ).map((vp) => {
                const IconComp = vp.icon;
                const active = studioViewport === vp.id;
                return (
                  <button
                    key={vp.id}
                    type="button"
                    data-testid={`creative-canvas-viewport-${vp.id}`}
                    onClick={() => setStudioViewport(vp.id)}
                    className={`px-2 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#782F40] text-white'
                        : 'text-[#262626]/75 hover:text-[#782F40]'
                    }`}
                  >
                    <IconComp className="w-3.5 h-3.5" />
                    <span className="hidden 2xl:inline">{vp.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Active Selection Indicator */}
            <div className="hidden md:flex items-center gap-2 text-xs min-w-0">
              <span className="px-2 py-0.5 rounded-full bg-white border border-[#E4D5C3] font-semibold text-[#782F40] truncate max-w-[160px] text-[11px]">
                {selectedElement.label}
              </span>
              <button
                type="button"
                onClick={() =>
                  setSelectedElement({
                    kind: 'background',
                    elementId: 'background:canvas',
                    label: 'Website Canvas Background',
                  })
                }
                className="text-[11px] text-[#262626]/70 hover:text-[#782F40] underline cursor-pointer whitespace-nowrap shrink-0"
              >
                Canvas Bg
              </button>
            </div>

            {/* Zoom Controls + Snap Toggle + Fit to Screen */}
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                data-testid="creative-grid-snap-toggle-btn"
                onClick={() =>
                  onUpdateDraft((prev) => ({
                    ...prev,
                    creativeStudio: {
                      ...prev.creativeStudio,
                      gridSnapEnabled: !(prev.creativeStudio.gridSnapEnabled ?? true),
                    },
                  }))
                }
                title="Toggle center & grid alignment snapping"
                className={`px-2 py-1 rounded-lg border text-[10px] font-bold cursor-pointer whitespace-nowrap ${
                  draft.creativeStudio.gridSnapEnabled !== false
                    ? 'border-[#782F40] bg-[#782F40]/10 text-[#782F40]'
                    : 'border-[#E4D5C3] bg-white text-[#262626]/70'
                }`}
              >
                Snap {draft.creativeStudio.gridSnapEnabled !== false ? 'On' : 'Off'}
              </button>
              <button
                type="button"
                data-testid="creative-zoom-out-btn"
                onClick={() => setCanvasZoomPct((z) => Math.max(50, z - 10))}
                title="Zoom Out"
                aria-label="Zoom out canvas"
                className="p-1.5 rounded-lg border border-[#E4D5C3] bg-white hover:bg-[#FAF7F2] cursor-pointer"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span
                data-testid="creative-zoom-value"
                className="text-[11px] font-bold tabular-nums px-1 whitespace-nowrap"
              >
                {canvasZoomPct}%
              </span>
              <button
                type="button"
                data-testid="creative-zoom-in-btn"
                onClick={() => setCanvasZoomPct((z) => Math.min(125, z + 10))}
                title="Zoom In"
                aria-label="Zoom in canvas"
                className="p-1.5 rounded-lg border border-[#E4D5C3] bg-white hover:bg-[#FAF7F2] cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                data-testid="creative-zoom-reset-btn"
                onClick={() => setCanvasZoomPct(100)}
                title="Fit to Screen (100%)"
                className="px-2 py-1 rounded-lg border border-[#E4D5C3] bg-white hover:bg-[#FAF7F2] text-[10px] font-semibold cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
              >
                <Maximize2 className="w-3 h-3" />
                <span className="hidden 2xl:inline">Fit to Screen</span>
                <span className="2xl:hidden">Fit</span>
              </button>
            </div>
          </div>

          {/* Scrollable Live Celebration Website Stage */}
          <div
            ref={canvasScrollRef}
            data-testid="creative-studio-canvas-stage"
            className="flex-1 overflow-y-auto p-3 sm:p-6 pb-20 lg:pb-8 flex justify-center items-start"
          >
            <CanvasInteractionProvider
              isCreativeCanvas={true}
              selectedElementId={selectedElement.elementId}
              viewport={studioViewport}
              zoomPct={canvasZoomPct}
              gridSnapEnabled={draft.creativeStudio.gridSnapEnabled !== false}
              creativeConfig={draft.creativeStudio}
              stageContainerRef={canvasStageRef}
              onSelectElement={(sel) => {
                setSelectedElement(sel);
              }}
              onCommitElementLayout={handleCommitElementLayout}
              onGuidesChange={setCanvasGuides}
            >
              <div
                ref={canvasStageRef}
                className={`relative ${canvasViewportWidthClass} rounded-2xl shadow-xl border border-[#D4C3AE] overflow-hidden bg-white transition-all origin-top`}
                style={
                  canvasZoomPct !== 100
                    ? {
                        transform: `scale(${canvasZoomPct / 100})`,
                        transformOrigin: 'top center',
                      }
                    : undefined
                }
              >
                {/* Live Alignment Snap Guides Overlay (active only while dragging/resizing) */}
                {canvasGuides.verticalCenter && (
                  <div
                    data-canvas-ui="true"
                    className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-px bg-[#782F40]/75 z-50"
                  />
                )}
                {canvasGuides.snapHint && (
                  <div
                    data-canvas-ui="true"
                    className="pointer-events-none sticky top-3 left-1/2 -translate-x-1/2 w-fit mx-auto z-50 px-2.5 py-1 rounded-md bg-[#1C1412]/90 text-[#F3D89B] text-[10px] font-bold shadow-md tabular-nums"
                  >
                    {canvasGuides.snapHint}
                  </div>
                )}

                <DemoWeddingView
                  key={`canvas_motion_${motionReplayKey}`}
                  demoData={previewWeddingData}
                  onOpenCreateStudio={() => {}}
                  isStudioPreview={true}
                  hideStudioStatusStrip={true}
                  studioViewport={studioViewport}
                  studioCommand={studioCommand}
                  studioScrollContainerRef={canvasScrollRef}
                  isCreativeCanvas={true}
                  selectedCreativeElementId={selectedElement.elementId}
                  onSelectCreativeElement={(sel) => {
                    setSelectedElement(sel);
                  }}
                  onInlineTextUpdate={handleUpdateTextFieldValue}
                  onUpdateCustomBlockText={handleUpdateCustomBlockText}
                  onMoveCustomBlock={handleMoveCustomBlock}
                  onDuplicateCustomBlock={handleDuplicateCustomBlock}
                  onToggleCustomBlockVisibility={handleToggleCustomBlockVisibility}
                  onRemoveCustomBlock={handleRemoveCustomBlock}
                  onInsertCustomBlockAtSlot={(slot) => {
                    setTargetInsertSlot(slot);
                    setActiveLeftTool('elements');
                    setIsLeftDrawerCollapsed(false);
                    handleAddCustomBlock('photo_text', slot);
                  }}
                  onBlankCanvasAddElement={() => {
                    setActiveLeftTool('elements');
                    setIsLeftDrawerCollapsed(false);
                    setMobileSheetMode('left_tool');
                  }}
                />
              </div>
            </CanvasInteractionProvider>
          </div>
        </section>

        {/* D. RIGHT CONTEXTUAL PROPERTIES PANEL (Desktop) */}
        <aside
          aria-label="Contextual Element Properties"
          data-testid="creative-contextual-properties-panel"
          className="hidden lg:flex w-80 bg-[#FAF7F2] border-l border-[#E4D5C3] flex-col shrink-0 z-10 overflow-hidden"
        >
          <div className="px-4 py-3 border-b border-[#E4D5C3] flex items-center justify-between gap-2 shrink-0">
            <span className="font-serif-luxury font-bold text-base text-[#782F40]">
              Properties
            </span>
            <span className="px-2 py-0.5 rounded-full bg-[#782F40]/10 text-[#782F40] text-[10px] font-bold uppercase">
              {selectedElement.kind}
            </span>
          </div>
          <div className="flex-1 overflow-y-auto p-3.5">
            {renderContextualPropertiesPanel()}
          </div>
        </aside>
      </div>

      {/* ====================================================================
          E. MOBILE & TABLET BOTTOM EDITING TOOLBAR + CONTEXTUAL BOTTOM SHEETS
         ==================================================================== */}
      <div
        data-testid="creative-mobile-bottom-toolbar"
        className="lg:hidden h-14 bg-[#1C1412] text-[#FAF7F2] border-t border-white/15 px-2 flex items-center justify-start sm:justify-around gap-1 shrink-0 z-30 overflow-x-auto"
      >
        {LEFT_TOOLBAR_ITEMS.slice(0, 6).map((item) => {
          const IconComp = item.icon;
          const active =
            mobileSheetMode === 'left_tool' && activeLeftTool === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveLeftTool(item.id);
                setMobileSheetMode('left_tool');
              }}
              className={`shrink-0 px-2.5 py-1.5 rounded-xl flex flex-col items-center gap-0.5 text-[10px] font-semibold cursor-pointer ${
                active ? 'bg-[#782F40] text-white' : 'text-[#FAF7F2]/75'
              }`}
            >
              <IconComp className="w-4 h-4" />
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() =>
            setMobileSheetMode((m) => (m === 'properties' ? 'none' : 'properties'))
          }
          className={`shrink-0 px-2.5 py-1.5 rounded-xl flex flex-col items-center gap-0.5 text-[10px] font-semibold cursor-pointer ${
            mobileSheetMode === 'properties'
              ? 'bg-[#B89A5E] text-[#1C1412]'
              : 'text-[#F3D89B]'
          }`}
        >
          <Sliders className="w-4 h-4" />
          <span>Props</span>
        </button>
      </div>

      {mobileSheetMode !== 'none' && (
        <div className="lg:hidden fixed inset-x-0 bottom-14 z-40 max-h-[62vh] bg-[#FAF7F2] border-t-2 border-[#782F40] rounded-t-2xl shadow-2xl flex flex-col overflow-hidden">
          <div className="px-4 py-2.5 border-b border-[#E4D5C3] flex items-center justify-between">
            <span className="font-serif-luxury font-bold text-sm text-[#782F40]">
              {mobileSheetMode === 'properties'
                ? `Properties · ${selectedElement.label}`
                : LEFT_TOOLBAR_ITEMS.find((i) => i.id === activeLeftTool)?.label}
            </span>
            <button
              type="button"
              onClick={() => setMobileSheetMode('none')}
              className="p-1 rounded-lg border border-[#E4D5C3] bg-white text-xs cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-3.5">
            {mobileSheetMode === 'properties'
              ? renderContextualPropertiesPanel()
              : renderLeftToolPanelContent()}
          </div>
        </div>
      )}

      {/* ====================================================================
          F. SECTION 4: START WITH BLANK CANVAS CONFIRMATION MODAL
         ==================================================================== */}
      {blankCanvasConfirmOpen && (
        <div
          data-testid="confirm-blank-canvas-modal"
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
        >
          <div className="max-w-md w-full rounded-2xl bg-[#FAF7F2] border border-[#E4D5C3] p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#782F40]">
                  Manual Mode Starting Option
                </div>
                <h3 className="font-serif-luxury text-xl font-bold text-[#1C1412] mt-0.5">
                  Start with Blank Canvas?
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setBlankCanvasConfirmOpen(false)}
                className="p-1 rounded-lg text-[#262626]/60 hover:text-[#1C1412] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#262626]/80 leading-relaxed">
              This will replace your current template decorative styling with a clean, minimal canvas so you can design from scratch. Your celebration details, honoree names, photographs, itinerary, wishlist, and guest records will be completely preserved.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                data-testid="confirm-blank-canvas-cancel-btn"
                onClick={() => setBlankCanvasConfirmOpen(false)}
                className="px-3.5 py-2 rounded-xl border border-[#E4D5C3] bg-white text-xs font-semibold text-[#1C1412] cursor-pointer"
              >
                Keep Current Design
              </button>
              <button
                type="button"
                data-testid="confirm-blank-canvas-accept-btn"
                onClick={handleApplyBlankCanvas}
                className="px-4 py-2 rounded-xl bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-bold cursor-pointer"
              >
                Confirm Blank Canvas
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          G. SECTION 5: TEMPLATE / AUTO DESIGN SWITCH WITH MANUAL CUSTOMISATIONS MODAL
         ==================================================================== */}
      {(pendingThemeSwitchId || pendingDesignPresetId) && (
        <div
          data-testid="template-switch-confirmation-modal"
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
        >
          <div className="max-w-md w-full rounded-2xl bg-[#FAF7F2] border border-[#E4D5C3] p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#782F40]">
                  {pendingDesignPresetId ? 'Auto Design Switch' : 'Template Switch Options'}
                </div>
                <h3 className="font-serif-luxury text-xl font-bold text-[#1C1412] mt-0.5">
                  Keep manual customisations or reset to design defaults?
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPendingThemeSwitchId(null);
                  setPendingDesignPresetId(null);
                }}
                className="p-1 rounded-lg text-[#262626]/60 hover:text-[#1C1412] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#262626]/80 leading-relaxed">
              Your website contains manual layout, element, or layer customisations. Choose whether to keep your customisations alongside the new design, or apply the complete ready-made Auto Design cleanly.
            </p>
            <div className="space-y-2 pt-1">
              <button
                type="button"
                data-testid="template-switch-keep-customisations-btn"
                onClick={() => {
                  if (pendingDesignPresetId) {
                    const pId = pendingDesignPresetId;
                    setPendingDesignPresetId(null);
                    applyWebsiteDesignPreset(pId, false);
                  } else if (pendingThemeSwitchId) {
                    const tId = pendingThemeSwitchId;
                    setPendingThemeSwitchId(null);
                    applyNewTemplateKeepingCustomisations(tId);
                  }
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-bold text-left flex items-center justify-between cursor-pointer"
              >
                <span>Keep Customisations &amp; Apply Design</span>
                <Check className="w-4 h-4 text-[#F3D89B]" />
              </button>
              <button
                type="button"
                data-testid="template-switch-reset-defaults-btn"
                onClick={() => {
                  if (pendingDesignPresetId) {
                    const pId = pendingDesignPresetId;
                    setPendingDesignPresetId(null);
                    applyWebsiteDesignPreset(pId, true);
                  } else if (pendingThemeSwitchId) {
                    const tId = pendingThemeSwitchId;
                    setPendingThemeSwitchId(null);
                    applyNewTemplateResettingDefaults(tId);
                  }
                }}
                className="w-full py-2.5 px-4 rounded-xl border border-[#782F40] bg-white hover:bg-[#782F40]/5 text-[#782F40] text-xs font-bold text-left flex items-center justify-between cursor-pointer"
              >
                <span>Reset Defaults &amp; Apply Complete Design</span>
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setPendingThemeSwitchId(null);
                  setPendingDesignPresetId(null);
                }}
                className="w-full py-2 px-4 rounded-xl border border-[#E4D5C3] bg-white text-xs font-semibold text-[#262626]/75 hover:text-[#1C1412] cursor-pointer text-center"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
