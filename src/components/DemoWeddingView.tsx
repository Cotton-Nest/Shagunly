import React, { useState, useEffect, useMemo, useRef, Suspense } from 'react';
import {
  MapPin,
  Heart,
  Gift,
  CheckCircle2,
  Sparkles,
  X,
  Info,
  Clock,
  Lock,
  Maximize2,
  MessageSquareHeart,
  ShieldAlert,
  ExternalLink,
  QrCode,
  ShieldCheck,
  Music2,
  Volume2,
  VolumeX,
  Play,
  Pause,
  Calendar,
  BookOpen,
  Navigation,
  Users,
  Eye,
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Share2,
  Copy,
  Check,
  Camera,
  Plus,
} from 'lucide-react';
import {
  DemoWeddingData,
  WishlistGoal,
  GuestBlessing,
  WeddingThemeSpec,
  WebsiteSectionId,
  PRESET_SHAGUN_AMOUNTS,
  calculateShagunBreakdown,
  formatInr,
  ContributionRecord,
  INITIAL_SEEDED_WEDDINGS,
  SHAGUNLY_IMAGES,
} from '../data/shagunlyData';
import { evaluateWebsiteStudioEntitlements } from '../data/membershipArchitecture';
import { useTenant, ContentReportItem } from '../context/TenantContext';
import { useAuth } from '../context/AuthContext';
import { UpgradeToPublishModal } from './UpgradeToPublishModal';
import { getDynamicWeddingUrl, getDynamicCelebrationUrl } from '../utils/slugEngine';
import { getCelebrationProfile } from '../data/celebrationProfiles';
import { OptimizedPicture } from './OptimizedPicture';
import { generateSvgQrCodeDataUrl } from '../utils/qrCodeGenerator';
import {
  buildResolvedWebsiteStudioConfig,
  getHeadingFontClass,
  getBodyFontClass,
  sanitizeStudioUrl,
  resolveEffectiveWebsiteLayout,
  getModularNavigationSections,
  getCategoryAdaptedSectionCopy,
  resolveDirectSectionOpen,
  WEBSITE_SECTION_CATALOG,
  normalizeWishlistAppearanceConfig,
  resolveWishlistSectionHeadingText,
} from '../utils/websiteStudioEngine';
import {
  getImageObjectPositionCss,
  buildOptimizedStudioImageUrl,
  uploadStudioImage,
} from '../services/cloudinary';
import {
  getMusicTrackMeta,
  websiteMusicController,
  getVisitorMusicPreference,
  saveVisitorMusicPreference,
} from '../utils/websiteMusicEngine';
import {
  type SupportedLanguageCode,
  computeCelebrationCountdownState,
  isGuestMemoriesContributionAllowed,
  tLabel,
} from '../utils/phase5EngagementEngine';
import {
  buildSimulatedDynamicQrSvgDataUrl,
  evaluateCelebrationGiftingAvailability,
  type GiftingExecutionMode,
  type ProviderIndependentPaymentRequest,
  type ProviderWebhookProcessResult,
} from '../services/providerIndependentGiftingEngine';
import { renderWebsiteSectionTileIcon } from './CelebrationSectionTile';
import { PremiumTabGridLayout } from './PremiumTabGridLayout';
import { HeroDesignRenderer } from './HeroDesignRenderer';
import { HeroDecorativeDivider } from './HeroSvgMotifs';
import { CelebrationMonogramBadge } from './CelebrationMonogramBadge';
import {
  computeCelebrationInitials,
  normalizeWebsiteIdentityConfig,
  resolveCelebrationBrowserMetadata,
  resolveEffectiveHeaderIdentityMode,
  resolveEffectiveMonogramStyle,
} from '../utils/celebrationBrandingEngine';
import {
  resolveCreativeTextStyleProps,
  resolveCreativeSectionStyleProps,
  type CreativeBlockType,
  type CreativeCustomBlock,
  type CreativeSelectionDescriptor,
  type EditableTextFieldKey,
} from '../utils/creativeStudioEngine';
import { CreativeCustomBlockRenderer } from './studio/CreativeCustomBlockRenderer';
import { CanvasInteractiveElement } from './studio/CanvasInteractiveElement';

const LazyWeddingCardCanvasPreview = React.lazy(() =>
  import('./WeddingCardCanvasPreview').then((m) => ({
    default: m.WeddingCardCanvasPreview,
  }))
);

export interface DemoWeddingStudioCommand {
  seq: number;
  type:
    | 'open_section'
    | 'close_section'
    | 'scroll_to_wishlist'
    | 'scroll_to_top'
    | 'scroll_to_section';
  sectionId?: WebsiteSectionId;
}

interface DemoWeddingViewProps {
  demoData: DemoWeddingData;
  onAddSimulatedBlessing?: (goalId: string, blessing: GuestBlessing) => void;
  onSelectTheme?: (themeId: string) => void;
  onOpenCreateStudio: () => void;
  onOpenDashboard?: () => void;
  onOpenPlatformHome?: () => void;
  onSwitchCoupleSlug?: (slug: string) => void;
  onOpenWebInvitationCard?: (cardSlug: string) => void;
  isStudioPreview?: boolean;
  studioViewport?: 'desktop' | 'tablet' | 'mobile';
  studioCommand?: DemoWeddingStudioCommand | null;
  onStudioSectionSelect?: (sectionId: WebsiteSectionId | 'hero') => void;
  hideStudioStatusStrip?: boolean;
  studioScrollContainerRef?: React.RefObject<HTMLDivElement | null>;
  onOverlayOpenChange?: (isOpen: boolean) => void;
  isCreativeCanvas?: boolean;
  selectedCreativeElementId?: string | null;
  onSelectCreativeElement?: (selection: CreativeSelectionDescriptor) => void;
  onInlineTextUpdate?: (fieldKey: EditableTextFieldKey, value: string) => void;
  onUpdateCustomBlockText?: (
    blockId: string,
    field: 'headingText' | 'bodyText' | 'quoteAttribution' | 'buttonLabel',
    value: string
  ) => void;
  onMoveCustomBlock?: (blockId: string, direction: -1 | 1) => void;
  onDuplicateCustomBlock?: (blockId: string) => void;
  onToggleCustomBlockVisibility?: (blockId: string) => void;
  onRemoveCustomBlock?: (blockId: string) => void;
  onInsertCustomBlockAtSlot?: (
    slot: 'after_hero' | 'before_wishlist' | 'after_wishlist' | 'before_footer'
  ) => void;
  onBlankCanvasAddElement?: () => void;
}

/**
 * Theme-specific decorative SVG ornament header/divider
 */
const ThemeOrnamentMotif: React.FC<{
  styleType: WeddingThemeSpec['ornamentStyle'];
  primaryColor: string;
  accentColor: string;
  secondaryAccentColor?: string;
  festiveMoodTag?: string;
}> = ({ styleType, primaryColor, accentColor, secondaryAccentColor, festiveMoodTag }) => {
  const secondary = secondaryAccentColor || accentColor;

  if (styleType === 'minimal-hairline') {
    return (
      <div className="flex items-center gap-3 py-1">
        <span
          className="w-10 h-1 rounded-full"
          style={{ background: `linear-gradient(90deg, ${primaryColor}, ${accentColor})` }}
        />
        <span
          className="text-[11px] uppercase tracking-[0.22em] font-bold"
          style={{ color: primaryColor }}
        >
          {festiveMoodTag || 'Jodhpur Cobalt & Desert Terracotta'}
        </span>
      </div>
    );
  }

  if (styleType === 'floral-lotus') {
    return (
      <div className="flex items-center gap-2.5 py-1">
        <svg className="w-7 h-7" viewBox="0 0 32 32" fill="none">
          <path
            d="M16 4C13 10 9 14 9 19C9 22.866 12.134 26 16 26C19.866 26 23 22.866 23 19C23 14 19 10 16 4Z"
            stroke={primaryColor}
            strokeWidth="1.6"
            fill={primaryColor}
            fillOpacity="0.22"
          />
          <path
            d="M16 26C10 26 4 21 4 15C8 15 12 18 16 26ZM16 26C22 26 28 21 28 15C24 15 20 18 16 26Z"
            stroke={accentColor}
            strokeWidth="1.5"
            fill={accentColor}
            fillOpacity="0.18"
          />
        </svg>
        <span
          className="text-xs italic font-serif-luxury font-bold tracking-wide"
          style={{ color: primaryColor }}
        >
          {festiveMoodTag || 'Jaipur Gulabi & Bougainvillea'}
        </span>
      </div>
    );
  }

  if (styleType === 'marigold-toran') {
    return (
      <div className="flex items-center gap-2.5 py-1">
        <svg className="w-7 h-7" viewBox="0 0 32 32" fill="none">
          <circle cx="16" cy="16" r="10" fill={accentColor} fillOpacity="0.3" stroke={primaryColor} strokeWidth="1.6" />
          <circle cx="16" cy="16" r="5" fill={primaryColor} />
          <path d="M16 2V6M16 26V30M2 16H6M26 16H30M6 6L9 9M23 23L26 26M26 6L23 9M9 23L6 26" stroke={secondary} strokeWidth="1.6" strokeLinecap="round" />
        </svg>
        <span
          className="text-xs uppercase tracking-[0.18em] font-bold"
          style={{ color: primaryColor }}
        >
          {festiveMoodTag || 'Haldi Sunshine & Marigold Utsav'}
        </span>
      </div>
    );
  }

  if (styleType === 'botanical-sage') {
    return (
      <div className="flex items-center gap-2.5 py-1">
        <svg className="w-7 h-7" viewBox="0 0 32 32" fill="none">
          <path d="M6 26C12 20 18 14 26 6" stroke={primaryColor} strokeWidth="1.6" strokeLinecap="round" />
          <path
            d="M14 18C10 17 8 13 11 10C14 10 16 14 14 18ZM20 12C21 8 25 6 27 9C26 12 22 14 20 12Z"
            fill={primaryColor}
            fillOpacity="0.3"
            stroke={accentColor}
            strokeWidth="1.3"
          />
        </svg>
        <span
          className="text-xs uppercase tracking-[0.18em] font-bold"
          style={{ color: primaryColor }}
        >
          {festiveMoodTag || 'Mehendi Forest & Peacock Emerald'}
        </span>
      </div>
    );
  }

  if (styleType === 'peacock-mehendi') {
    return (
      <div className="flex items-center gap-2.5 py-1">
        <svg className="w-7 h-7" viewBox="0 0 32 32" fill="none">
          <path
            d="M16 4C10 9 7 15 10 22C12 26 20 26 22 22C25 15 22 9 16 4Z"
            fill={primaryColor}
            fillOpacity="0.22"
            stroke={primaryColor}
            strokeWidth="1.6"
          />
          <circle cx="16" cy="16" r="4" fill={accentColor} />
          <circle cx="16" cy="16" r="1.8" fill={secondary} />
        </svg>
        <span
          className="text-xs uppercase tracking-[0.18em] font-bold"
          style={{ color: primaryColor }}
        >
          {festiveMoodTag || 'Banarasi Peacock & Magenta Silk'}
        </span>
      </div>
    );
  }

  if (styleType === 'celestial-sangeet') {
    return (
      <div
        className="inline-flex items-center gap-2.5 px-3.5 py-1 rounded-md border"
        style={{ borderColor: accentColor, backgroundColor: 'rgba(251, 191, 36, 0.12)' }}
      >
        <Sparkles className="w-4 h-4" style={{ color: accentColor }} />
        <span
          className="text-[11px] uppercase tracking-[0.22em] font-bold"
          style={{ color: primaryColor }}
        >
          {festiveMoodTag || 'Starlit Sangeet Sapphire'}
        </span>
        <Sparkles className="w-4 h-4" style={{ color: secondary }} />
      </div>
    );
  }

  if (styleType === 'champagne-monogram') {
    return (
      <div
        className="inline-flex items-center gap-2.5 px-3.5 py-1 border-y-2"
        style={{ borderColor: accentColor }}
      >
        <span className="w-2 h-2 rotate-45" style={{ backgroundColor: accentColor }} />
        <span
          className="text-[11px] uppercase tracking-[0.22em] font-bold"
          style={{ color: primaryColor }}
        >
          {festiveMoodTag || 'Kesar Champagne & Paithani Plum'}
        </span>
        <span className="w-2 h-2 rotate-45" style={{ backgroundColor: primaryColor }} />
      </div>
    );
  }

  // Default: heritage-jharokha (Royal Heritage Sindoor)
  return (
    <div className="flex items-center gap-2.5 py-1">
      <svg className="w-7 h-7" viewBox="0 0 32 32" fill="none">
        <path
          d="M4 26V14C4 8.5 10 4 16 4C22 4 28 8.5 28 14V26H4Z"
          stroke={accentColor}
          strokeWidth="1.8"
          fill={accentColor}
          fillOpacity="0.16"
        />
        <path d="M16 8L20 15L16 22L12 15L16 8Z" fill={primaryColor} />
      </svg>
      <span
        className="text-xs uppercase tracking-[0.18em] font-bold"
        style={{ color: primaryColor }}
      >
        {festiveMoodTag || 'Shubh Vivah · Royal Heritage Sindoor'}
      </span>
    </div>
  );
};

function computeWeddingCountdown(
  weddingDateIso?: string,
  weddingDateStr?: string,
  countdownSuffix = 'Until The Celebration'
) {
  const targetStr = weddingDateIso || weddingDateStr || '2027-02-14';
  const parsed = new Date(targetStr);
  const now = new Date();
  const diffMs = parsed.getTime() - now.getTime();
  if (isNaN(parsed.getTime()) || diffMs <= 0) {
    return { days: 80, hours: 14, label: `80 Days · 14 Hours ${countdownSuffix}` };
  }
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diffMs / (1000 * 60 * 60)) % 24);
  return { days, hours, label: `${days} Days · ${hours} Hours ${countdownSuffix}` };
}

export const DemoWeddingView: React.FC<DemoWeddingViewProps> = ({
  demoData,
  onOpenCreateStudio,
  onOpenDashboard,
  onOpenPlatformHome,
  onSwitchCoupleSlug,
  onOpenWebInvitationCard,
  isStudioPreview = false,
  studioViewport = 'desktop',
  studioCommand = null,
  onStudioSectionSelect,
  hideStudioStatusStrip = false,
  studioScrollContainerRef,
  onOverlayOpenChange,
  isCreativeCanvas = false,
  selectedCreativeElementId = null,
  onSelectCreativeElement,
  onInlineTextUpdate,
  onUpdateCustomBlockText,
  onMoveCustomBlock,
  onDuplicateCustomBlock,
  onToggleCustomBlockVisibility,
  onRemoveCustomBlock,
  onInsertCustomBlockAtSlot,
  onBlankCanvasAddElement,
}) => {
  const {
    weddingCards,
    managedThemes,
    membershipPlans,
    platformSettings,
    reportGuestDirectUpiContribution,
    getUserMembershipForWedding,
    addGuestbookEntry,
    submitGuestbookWish,
    submitGuestMemoryContribution,
    setPublicationStatus,
    publishWeddingChanges,
    submitContentReport,
    secureQrStateByWedding,
    secureQrFetchStatusByWedding,
    refreshSecureQrState,
    paymentGovernanceConfig,
    createSimulatedPaymentRequest,
    markGuestIHavePaid,
    triggerSimulatedProviderNotification,
  } = useTenant();
  const { user, isSuperAdmin } = useAuth();
  const [upgradeModalOpen, setUpgradeModalOpen] = useState<boolean>(false);
  const [upgradeReason, setUpgradeReason] = useState<string | undefined>(undefined);

  const isSyntheticSeededShowcase = INITIAL_SEEDED_WEDDINGS.some(
    (w) => (w.id || 'wedding_aarav_ananya') === (demoData.id || 'wedding_aarav_ananya')
  );
  const isAuthorizedOwnerOrAdmin = Boolean(
    user &&
      (isSuperAdmin ||
        (user.weddingId && user.weddingId === demoData.id) ||
        (demoData.ownerEmail && user.email?.toLowerCase() === demoData.ownerEmail.toLowerCase()) ||
        (demoData.ownerUserId && user.id === demoData.ownerUserId))
  );

  const weddingIdKey = demoData.id || 'wedding_aarav_ananya';
  const secureQrState = secureQrStateByWedding[weddingIdKey] || null;
  const secureQrStatus = secureQrFetchStatusByWedding[weddingIdKey] || 'idle';

  const giftingAvailability = useMemo(
    () =>
      evaluateCelebrationGiftingAvailability({
        wedding: demoData,
        secureQrState,
        secureQrFetchStatus: secureQrStatus,
        governanceConfig: paymentGovernanceConfig,
      }),
    [demoData, secureQrState, secureQrStatus, paymentGovernanceConfig]
  );

  const hasVerifiedActiveQr =
    secureQrStatus === 'verified' &&
    Boolean(secureQrState) &&
    !secureQrState!.giftingFrozen &&
    Boolean(secureQrState!.activeConfig?.upiId);
  const isGiftingFrozen = Boolean(secureQrState?.giftingFrozen);
  const isPaymentBlocked = !giftingAvailability.isGiftingAllowed || !hasVerifiedActiveQr;

  const [isVerifyingModalSecurity, setIsVerifyingModalSecurity] = useState<boolean>(false);
  const [modalSecurityError, setModalSecurityError] = useState<string | null>(null);

  useEffect(() => {
    if (isStudioPreview) return;
    void refreshSecureQrState(weddingIdKey);
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        void refreshSecureQrState(weddingIdKey);
      }
    };
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    return () => {
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [weddingIdKey, isStudioPreview]);

  const hostMembership = getUserMembershipForWedding(weddingIdKey);
  const entitlements = useMemo(
    () => evaluateWebsiteStudioEntitlements(hostMembership, membershipPlans),
    [hostMembership, membershipPlans]
  );

  const [selectedGoal, setSelectedGoal] = useState<WishlistGoal | null>(null);
  const [showAllWishes, setShowAllWishes] = useState<boolean>(false);
  const [isDirectUpiShagunModal, setIsDirectUpiShagunModal] = useState<boolean>(false);
  const [giftAmount, setGiftAmount] = useState<number>(2101);
  const [guestName, setGuestName] = useState<string>('');
  const [guestRelation, setGuestRelation] = useState<string>('Family & Well-Wisher');
  const [guestMessage, setGuestMessage] = useState<string>('');
  const [upiRefInput, setUpiRefInput] = useState<string>('');
  const [isAnonymousGift, setIsAnonymousGift] = useState<boolean>(false);
  const [contributionReceipt, setContributionReceipt] = useState<ContributionRecord | null>(null);
  // Phase 6: Provider-Independent Payment Lifecycle Simulation State
  const [modalGiftingMode, setModalGiftingMode] = useState<GiftingExecutionMode>(
    () => paymentGovernanceConfig.activeGiftingMode
  );
  const [activePaymentRequest, setActivePaymentRequest] =
    useState<ProviderIndependentPaymentRequest | null>(null);
  const [webhookSimulationBanner, setWebhookSimulationBanner] =
    useState<ProviderWebhookProcessResult | null>(null);

  // Lightbox state for photo gallery
  const [lightboxPhoto, setLightboxPhoto] = useState<{
    url: string;
    caption: string;
    eventTag: string;
  } | null>(null);

  // Digital Guestbook standalone wish modal
  const [guestbookModalOpen, setGuestbookModalOpen] = useState<boolean>(false);
  const [wishGuestName, setWishGuestName] = useState<string>('');
  const [wishRelation, setWishRelation] = useState<string>('Wedding Guest');
  const [wishMessage, setWishMessage] = useState<string>('');
  const [wishErrorMsg, setWishErrorMsg] = useState<string | null>(null);
  const [wishSubmittedNotice, setWishSubmittedNotice] = useState<string | null>(null);

  // Phase 5: Multilingual guest language state ('en' | 'hi')
  const [guestLang, setGuestLang] = useState<SupportedLanguageCode>(() =>
    demoData.themeConfig?.defaultLanguage === 'hi' ? 'hi' : 'en'
  );
  useEffect(() => {
    setGuestLang(demoData.themeConfig?.defaultLanguage === 'hi' ? 'hi' : 'en');
  }, [demoData.id, demoData.themeConfig?.defaultLanguage]);

  // Phase 5: Celebration Memories Book Guest Contribution & Sorting state
  const [memoryModalOpen, setMemoryModalOpen] = useState<boolean>(false);
  const [memGuestName, setMemGuestName] = useState<string>('');
  const [memGuestRelation, setMemGuestRelation] = useState<string>('Invited Guest');
  const [memTitle, setMemTitle] = useState<string>('');
  const [memCaption, setMemCaption] = useState<string>('');
  const [memPhotoUrl, setMemPhotoUrl] = useState<string>('');
  const [memUploadingPhoto, setMemUploadingPhoto] = useState<boolean>(false);
  const [memErrorMsg, setMemErrorMsg] = useState<string | null>(null);
  const [memSuccessNotice, setMemSuccessNotice] = useState<string | null>(null);
  const [memoriesSortOrder, setMemoriesSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [memoriesLayoutView, setMemoriesLayoutView] = useState<'grid' | 'chronological'>(
    () =>
      demoData.themeConfig?.memoriesGalleryLayout === 'chronological'
        ? 'chronological'
        : 'grid'
  );

  // Private mode & demo passcode gate states
  const [demoOwnerBypassPrivate, setDemoOwnerBypassPrivate] = useState<boolean>(false);
  const [passcodeInput, setPasscodeInput] = useState<string>('');
  const [passcodeError, setPasscodeError] = useState<string | null>(null);
  const [passcodeUnlocked, setPasscodeUnlocked] = useState<boolean>(false);

  // Consent-based background audio & Share modal controls
  const [curtainDismissed, setCurtainDismissed] = useState<boolean>(false);
  const [shareModalOpen, setShareModalOpen] = useState<boolean>(false);
  const [shareLinkCopied, setShareLinkCopied] = useState<boolean>(false);
  const [isMusicPlaying, setIsMusicPlaying] = useState<boolean>(false);
  const [isMusicMuted, setIsMusicMuted] = useState<boolean>(
    () => getVisitorMusicPreference() === 'muted'
  );

  // Content Reporting Modal State (Step 3 Section 17)
  const [reportModalOpen, setReportModalOpen] = useState<boolean>(false);
  const [reportEmail, setReportEmail] = useState<string>('');
  const [reportReasonCategory, setReportReasonCategory] = useState<
    ContentReportItem['reasonCategory']
  >('Inappropriate imagery');
  const [reportDescription, setReportDescription] = useState<string>('');
  const [reportSubmittedMsg, setReportSubmittedMsg] = useState<string | null>(null);

  const { theme: activeTheme, config: resolvedConfig } = useMemo(
    () => buildResolvedWebsiteStudioConfig(demoData, managedThemes),
    [demoData, managedThemes]
  );

  const primaryColor = resolvedConfig.primaryColor || activeTheme.primaryColor;
  const accentColor = resolvedConfig.accentColor || activeTheme.accentColor;
  const secondaryAccentColor =
    resolvedConfig.secondaryAccentColor || activeTheme.secondaryAccentColor || accentColor;
  const canvasBg = resolvedConfig.canvasBg || activeTheme.canvasBg;
  const textColor = resolvedConfig.textColor || activeTheme.textColor;
  const borderColor = resolvedConfig.borderColor || activeTheme.borderColor;
  const heroBannerGradient =
    activeTheme.heroBannerGradient ||
    `linear-gradient(135deg, ${canvasBg} 0%, ${activeTheme.surfaceBg} 100%)`;

  const coverLayout =
    entitlements.canUseCustomLayouts || isStudioPreview
      ? resolvedConfig.coverLayout
      : activeTheme.defaultCoverLayout === 'editorial-split' ||
        activeTheme.defaultCoverLayout === 'cinematic-monogram'
      ? activeTheme.defaultCoverLayout
      : 'arch-frame';

  const fontPairing =
    entitlements.canCustomiseFonts || isStudioPreview
      ? resolvedConfig.fontPairing
      : activeTheme.defaultFontPairing;
  const headingFontClass = getHeadingFontClass(fontPairing);
  const bodyFontClass = getBodyFontClass(fontPairing);

  const effectiveAnimationsEnabled =
    Boolean(resolvedConfig.animationsEnabled) &&
    !resolvedConfig.reduceMotionOverride &&
    (entitlements.canUseStandardAnimations || isStudioPreview);

  const activeAnimationId = resolvedConfig.animationId || activeTheme.defaultAnimationId || 'soft-reveal';
  const animationEntranceClass = !effectiveAnimationsEnabled
    ? ''
    : activeAnimationId === 'liquid-silk'
    ? 'animate-liquid-silk'
    : activeAnimationId === 'liquid-gold-shimmer'
    ? 'animate-liquid-gold-shimmer shagun-liquid-sheen-ambient'
    : activeAnimationId === 'liquid-aura'
    ? 'animate-liquid-silk'
    : activeAnimationId === 'royal-curtain' ||
      activeAnimationId === 'palace-arch' ||
      activeAnimationId === 'cinematic-palace' ||
      activeAnimationId === 'luxury-opening'
    ? 'animate-palace-rise'
    : activeAnimationId === 'floral-entrance' ||
      activeAnimationId === 'floating-elements' ||
      activeAnimationId === 'festive-confetti'
    ? 'animate-floral-float'
    : activeAnimationId === 'golden-particles' ||
      activeAnimationId === 'layered-entrance' ||
      activeAnimationId === 'premium-layered'
    ? 'animate-golden-pulse'
    : activeAnimationId === 'gentle-slide'
    ? 'animate-gentle-slide'
    : 'animate-soft-reveal';

  const buttonRadiusClass =
    resolvedConfig.buttonStyle === 'sharp'
      ? 'rounded-sm'
      : resolvedConfig.buttonStyle === 'soft-pill'
      ? 'rounded-full'
      : 'rounded-xl';

  const cardVariantStyle =
    resolvedConfig.cardStyle === 'soft-tinted'
      ? {
          backgroundColor: activeTheme.isDarkTheme
            ? 'rgba(255,255,255,0.06)'
            : `${primaryColor}08`,
          borderColor: borderColor,
        }
      : resolvedConfig.cardStyle === 'bordered'
      ? {
          backgroundColor: activeTheme.surfaceBg,
          borderColor: primaryColor,
          boxShadow: 'none',
        }
      : {
          backgroundColor: activeTheme.surfaceBg,
          borderColor: borderColor,
          boxShadow: '0 8px 24px -10px rgba(24, 16, 12, 0.08)',
        };

  const sectionPadClass =
    resolvedConfig.sectionSpacing === 'cozy'
      ? 'py-9'
      : resolvedConfig.sectionSpacing === 'airy'
      ? 'py-16 sm:py-20'
      : 'py-12 sm:py-14';

  const isMusicFeatureEligible =
    entitlements.canUseBackgroundMusic && Boolean(resolvedConfig.musicConfig?.enabled);
  const currentMusicTrack = getMusicTrackMeta(resolvedConfig.musicConfig?.trackId);

  useEffect(() => {
    return () => {
      websiteMusicController.stop();
    };
  }, []);

  useEffect(() => {
    if (!isMusicFeatureEligible && isMusicPlaying) {
      websiteMusicController.stop();
      setIsMusicPlaying(false);
    }
  }, [isMusicFeatureEligible, isMusicPlaying]);

  const handleToggleVisitorMusic = () => {
    if (isMusicPlaying) {
      websiteMusicController.stop();
      setIsMusicPlaying(false);
      saveVisitorMusicPreference('muted');
      setIsMusicMuted(true);
      return;
    }
    const ok = websiteMusicController.start(
      resolvedConfig.musicConfig?.trackId || 'shehnai-morning',
      resolvedConfig.musicConfig?.volumePct ?? 35
    );
    if (ok) {
      setIsMusicPlaying(true);
      setIsMusicMuted(false);
      saveVisitorMusicPreference('accepted');
    }
  };

  const handleMuteMusic = () => {
    if (isMusicPlaying) {
      websiteMusicController.stop();
      setIsMusicPlaying(false);
    }
    setIsMusicMuted(true);
    saveVisitorMusicPreference('muted');
  };

  // Show royal curtain briefly if selected & active
  useEffect(() => {
    setCurtainDismissed(false);
  }, [activeAnimationId, demoData.slug]);

  const privacy = demoData.privacy || {
    visibility: 'public',
    hideVenue: false,
    hideTargetAmounts: false,
    hideContributionProgress: false,
    hideContributorNamesPublicly: false,
    disableGuestbook: false,
    guestbookModerationEnabled: false,
    deletionRequested: false,
  };

  const activeWishlist = demoData.wishlist.filter((g) => g.isActive !== false);
  const totalTarget = activeWishlist.reduce((sum, g) => sum + g.targetAmount, 0);
  const totalRaised = activeWishlist.reduce((sum, g) => sum + g.raisedAmount, 0);
  const totalContributors = activeWishlist.reduce((sum, g) => sum + g.contributorsCount, 0);
  const overallProgressPercent =
    totalTarget > 0 ? Math.min(100, Math.round((totalRaised / totalTarget) * 100)) : 0;

  const activeProfile = getCelebrationProfile(demoData.celebrationCategory);
  const routePrefix = activeProfile.slug === 'wedding' ? 'w' : 'c';
  const hasSecondPartner = Boolean(demoData.partnerTwo && demoData.partnerTwo.trim());

  const countdown = computeWeddingCountdown(
    demoData.weddingDateIso,
    demoData.weddingDate,
    activeProfile.countdownSuffix
  );
  const isPostCelebrationActive =
    platformSettings.postCelebrationModeEnabled !== false &&
    Boolean(resolvedConfig.postCelebrationMode?.enabled);
  const isPostCelebrationRsvpClosed =
    isPostCelebrationActive && Boolean(resolvedConfig.postCelebrationMode?.closeRsvp);
  const isPostCelebrationGiftingClosed =
    isPostCelebrationActive && Boolean(resolvedConfig.postCelebrationMode?.closeGifting);

  const phase5Countdown = useMemo(
    () =>
      computeCelebrationCountdownState({
        weddingDateDisplay: demoData.weddingDateIso || demoData.weddingDate,
        timezone: resolvedConfig.countdownTimezone || 'Asia/Kolkata',
        postCelebrationModeEnabled: isPostCelebrationActive,
        celebrationDayMessage: resolvedConfig.celebrationDayMessage,
        postCelebrationMessage:
          resolvedConfig.postCelebrationMode?.thankYouNote ||
          resolvedConfig.postCelebrationMessage,
        coupleNames: demoData.coupleNames,
      }),
    [
      demoData.weddingDateIso,
      demoData.weddingDate,
      resolvedConfig.countdownTimezone,
      isPostCelebrationActive,
      resolvedConfig.celebrationDayMessage,
      resolvedConfig.postCelebrationMode?.thankYouNote,
      resolvedConfig.postCelebrationMessage,
      demoData.coupleNames,
    ]
  );

  const guestMemoriesPermission = useMemo(
    () =>
      isGuestMemoriesContributionAllowed({
        canUseMemoriesBook: entitlements.canUseMemoriesBook,
        memoriesSectionEnabled: Boolean(
          resolvedConfig.sectionVisibility?.memories ?? true
        ),
        category: demoData.celebrationCategory,
        coupleNames: demoData.coupleNames,
        storyQuote: demoData.storyExcerpt,
        explicitAllowGuestMemoryUploads: resolvedConfig.allowGuestMemoryUploads,
        platformGuestMemoriesEnabled: platformSettings.guestMemoriesContributionEnabled,
      }),
    [
      entitlements.canUseMemoriesBook,
      resolvedConfig.sectionVisibility?.memories,
      demoData.celebrationCategory,
      demoData.coupleNames,
      demoData.storyExcerpt,
      resolvedConfig.allowGuestMemoryUploads,
      platformSettings.guestMemoriesContributionEnabled,
    ]
  );

  const dynamicWeddingUrl =
    routePrefix === 'c'
      ? getDynamicCelebrationUrl(demoData.slug, 'c')
      : getDynamicWeddingUrl(demoData.slug);

  const approvedGuestbookEntries = (demoData.guestbook || []).filter(
    (entry) => entry.status === 'approved'
  );
  const approvedMemoriesList = useMemo(() => {
    const raw = (demoData.memories || []).filter(
      (m) => (m.status || 'approved') === 'approved'
    );
    return [...raw].sort((a, b) => {
      const aTime = a.createdAtIso ? Date.parse(a.createdAtIso) : 0;
      const bTime = b.createdAtIso ? Date.parse(b.createdAtIso) : 0;
      return memoriesSortOrder === 'oldest' ? aTime - bTime : bTime - aTime;
    });
  }, [demoData.memories, memoriesSortOrder]);

  const identityConfig = useMemo(
    () => normalizeWebsiteIdentityConfig(resolvedConfig.websiteIdentity),
    [resolvedConfig.websiteIdentity]
  );

  const celebrationInitials = useMemo(
    () =>
      computeCelebrationInitials(
        demoData.partnerOne,
        demoData.partnerTwo,
        identityConfig.customInitials,
        demoData.coupleNames
      ),
    [
      demoData.partnerOne,
      demoData.partnerTwo,
      identityConfig.customInitials,
      demoData.coupleNames,
    ]
  );

  const effectiveHeaderMode = useMemo(
    () =>
      resolveEffectiveHeaderIdentityMode({
        identity: identityConfig,
        canUseCustomHeaderLogo: entitlements.canUseCustomHeaderLogo,
      }),
    [identityConfig, entitlements.canUseCustomHeaderLogo]
  );

  const effectiveMonogramStyle = useMemo(
    () =>
      resolveEffectiveMonogramStyle({
        style: identityConfig.monogramStyle,
        canUseCoutureMonogramStyles: entitlements.canUseCoutureMonogramStyles,
      }),
    [identityConfig.monogramStyle, entitlements.canUseCoutureMonogramStyles]
  );

  const celebrationShareMeta = useMemo(
    () =>
      resolveCelebrationBrowserMetadata({
        coupleNames: demoData.coupleNames,
        partnerOne: demoData.partnerOne,
        partnerTwo: demoData.partnerTwo,
        celebrationCategory: demoData.celebrationCategory,
        celebrationTitle: resolvedConfig.celebrationTitle,
        weddingDate: demoData.weddingDate,
        city: demoData.city,
        venue: demoData.venue,
        welcomeNote: demoData.welcomeNote,
        heroImage: demoData.heroImage,
        slug: demoData.slug,
        routePrefix,
        visibility: privacy.visibility,
        publicationStatus: demoData.publicationStatus,
        hideVenue: privacy.hideVenue,
        themePrimaryColor: primaryColor,
        themeAccentColor: accentColor,
        themeSurfaceBg: activeTheme.surfaceBg,
        isDarkTheme: activeTheme.isDarkTheme,
        websiteIdentity: identityConfig,
        canUseCustomHeaderLogo: entitlements.canUseCustomHeaderLogo,
        canUseCoutureMonogramStyles: entitlements.canUseCoutureMonogramStyles,
      }),
    [
      demoData.coupleNames,
      demoData.partnerOne,
      demoData.partnerTwo,
      demoData.celebrationCategory,
      resolvedConfig.celebrationTitle,
      demoData.weddingDate,
      demoData.city,
      demoData.venue,
      demoData.welcomeNote,
      demoData.heroImage,
      demoData.slug,
      routePrefix,
      privacy.visibility,
      demoData.publicationStatus,
      privacy.hideVenue,
      primaryColor,
      accentColor,
      activeTheme.surfaceBg,
      activeTheme.isDarkTheme,
      identityConfig,
      entitlements.canUseCustomHeaderLogo,
      entitlements.canUseCoutureMonogramStyles,
    ]
  );

  const shareDisplayUrl =
    typeof window !== 'undefined' && window.location?.origin
      ? `${window.location.origin}/${routePrefix}/${demoData.slug}`
      : dynamicWeddingUrl;

  const whatsappShareText = celebrationShareMeta.privacyRedacted
    ? `${celebrationShareMeta.title}: ${shareDisplayUrl}`
    : `${celebrationShareMeta.title}\n${celebrationShareMeta.description}\n${shareDisplayUrl}`;

  const whatsappShareHref = `https://wa.me/?text=${encodeURIComponent(whatsappShareText)}`;

  const heroImageUrl = demoData.heroImage
    ? buildOptimizedStudioImageUrl(
        demoData.heroImage,
        resolvedConfig.heroImageTransform,
        1400
      )
    : '';
  const coupleImageUrl = buildOptimizedStudioImageUrl(
    demoData.coupleImage || demoData.heroImage || SHAGUNLY_IMAGES.demoCouple,
    resolvedConfig.coupleImageTransform,
    1000
  );

  const openContributionSimulator = async (
    goal: WishlistGoal | null,
    presetAmt?: number,
    directShagun = false
  ) => {
    setModalSecurityError(null);
    setIsVerifyingModalSecurity(true);
    if (directShagun) {
      setIsDirectUpiShagunModal(true);
      setSelectedGoal({
        id: 'direct-upi-shagun',
        title: `Direct UPI Shagun for ${demoData.coupleNames}`,
        category: 'Direct UPI Shagun',
        description:
          '100% of your Shagun blessing goes directly to the celebration host’s own UPI account with 0% platform commission.',
        coupleNote: 'Thank you for showering us with your love and blessings!',
        targetAmount: 0,
        raisedAmount: 0,
        contributorsCount: 0,
        image: demoData.coupleImage,
        suggestedAmounts: [501, 1001, 2101, 5001],
      });
    } else if (goal) {
      setIsDirectUpiShagunModal(false);
      setSelectedGoal(goal);
    }
    setGiftAmount(presetAmt || PRESET_SHAGUN_AMOUNTS[2]);
    setGuestName('');
    setGuestRelation('Family & Well-Wisher');
    setGuestMessage('');
    setUpiRefInput('');
    setIsAnonymousGift(false);
    setContributionReceipt(null);
    setModalGiftingMode(paymentGovernanceConfig.activeGiftingMode);
    setActivePaymentRequest(null);
    setWebhookSimulationBanner(null);

    if (isStudioPreview) {
      setModalSecurityError(null);
      setIsVerifyingModalSecurity(false);
      return;
    }

    const latest = await refreshSecureQrState(weddingIdKey);
    if (!latest || latest.giftingFrozen || !latest.activeConfig?.upiId) {
      setModalSecurityError(
        latest?.freezeReason ||
          'Payment destination could not be verified or gifting is currently paused by ShagunShri Secure QR Lock.'
      );
    }
    setIsVerifyingModalSecurity(false);
  };

  const handleGeneratePaymentRequest = async () => {
    if (isStudioPreview || !selectedGoal || isPaymentBlocked) return;
    setModalSecurityError(null);
    const res = createSimulatedPaymentRequest({
      weddingId: weddingIdKey,
      giftingModeOverride: modalGiftingMode,
      giftCategory: isDirectUpiShagunModal ? 'direct_shagun' : 'gift_wishlist',
      goalId: isDirectUpiShagunModal ? 'direct-upi-shagun' : selectedGoal.id,
      amountInr: giftAmount,
      contributorDisplayName: guestName.trim() || `${demoData.coupleNames}’s Well-Wisher`,
      contributorRelation: guestRelation.trim() || 'Celebration Guest',
      isAnonymous: isAnonymousGift,
      blessingMessage:
        guestMessage.trim() ||
        `Wishing ${demoData.coupleNames} a lifetime of joy, harmony, and cherished memories!`,
    });
    if (!res.success || !res.request) {
      setModalSecurityError(res.error || 'Unable to create simulated payment request.');
      return;
    }
    setActivePaymentRequest(res.request);
    setWebhookSimulationBanner(null);
  };

  /**
   * Section 7: Guest clicking "I Have Paid" NEVER creates a verified payment.
   * It transitions the request to 'pending_verification' and creates a pending Bahi-Khata entry.
   */
  const handleSimulateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isStudioPreview || !selectedGoal || isPaymentBlocked) return;
    if (
      !isDirectUpiShagunModal &&
      (Boolean(selectedGoal.isFulfilled) ||
        (selectedGoal.targetAmount > 0 && selectedGoal.raisedAmount >= selectedGoal.targetAmount))
    ) {
      return;
    }

    setIsVerifyingModalSecurity(true);
    setModalSecurityError(null);
    const latest = await refreshSecureQrState(weddingIdKey);
    setIsVerifyingModalSecurity(false);
    if (!latest || latest.giftingFrozen || !latest.activeConfig?.upiId) {
      setModalSecurityError(
        latest?.freezeReason ||
          'Direct UPI gifting is paused or payment security state could not be re-verified. Submission blocked.'
      );
      return;
    }

    if (activePaymentRequest) {
      const paidRes = markGuestIHavePaid(
        activePaymentRequest.paymentRequestId,
        upiRefInput.trim() || undefined
      );
      if (!paidRes.success) {
        setModalSecurityError(paidRes.error || 'Could not report guest payment.');
        if (paidRes.request) setActivePaymentRequest(paidRes.request);
        return;
      }
      if (paidRes.request) setActivePaymentRequest(paidRes.request);
      if (paidRes.contribution) setContributionReceipt(paidRes.contribution);
      return;
    }

    const record = reportGuestDirectUpiContribution({
      weddingId: weddingIdKey,
      goalId: isDirectUpiShagunModal ? 'direct-upi-shagun' : selectedGoal.id,
      giftAmountInr: giftAmount,
      contributorName: guestName.trim() || `${demoData.coupleNames}’s Well-Wisher`,
      relation: guestRelation.trim() || 'Celebration Guest',
      blessingMessage:
        guestMessage.trim() ||
        `Wishing ${demoData.coupleNames} a lifetime of joy, harmony, and cherished memories!`,
      isAnonymous: isAnonymousGift,
      upiTransactionRef: upiRefInput.trim(),
      contributionMode: isDirectUpiShagunModal ? 'direct_upi_shagun' : 'wishlist_goal_upi',
    });

    setContributionReceipt(record);
  };

  const handleTriggerModalWebhookScenario = (
    scenario:
      | 'valid_verified'
      | 'duplicate_event'
      | 'wrong_amount'
      | 'wrong_recipient'
      | 'delayed_expired'
      | 'failed'
  ) => {
    if (isStudioPreview || !activePaymentRequest) return;
    const outcome = triggerSimulatedProviderNotification({
      paymentRequestId: activePaymentRequest.paymentRequestId,
      scenario,
    });
    setWebhookSimulationBanner(outcome);
    if (outcome.updatedRequest) {
      setActivePaymentRequest(outcome.updatedRequest);
    }
  };

  const handleLeaveGuestbookWish = (e: React.FormEvent) => {
    e.preventDefault();
    setWishErrorMsg(null);
    if (!wishGuestName.trim() || !wishMessage.trim()) return;
    if (isStudioPreview) {
      setWishGuestName('');
      setWishMessage('');
      setWishSubmittedNotice(
        'Studio Preview Mode — Guestbook wishes are not saved to production records while designing.'
      );
      setTimeout(() => {
        setWishSubmittedNotice(null);
        setGuestbookModalOpen(false);
      }, 2400);
      return;
    }
    const res = submitGuestbookWish({
      weddingId: demoData.id || 'wedding_aarav_ananya',
      guestName: wishGuestName,
      relation: wishRelation,
      message: wishMessage,
    });
    if (!res.success || !res.entry) {
      setWishErrorMsg(
        res.error || 'Your message could not be submitted. Please remove any links or contact info.'
      );
      return;
    }
    setWishGuestName('');
    setWishMessage('');
    setWishSubmittedNotice(
      res.entry.status === 'pending'
        ? guestLang === 'hi'
          ? 'आपकी शुभकामना दर्ज हो गई है और मेजबान की स्वीकृति के बाद प्रदर्शित होगी!'
          : 'Your blessing has been submitted and is awaiting host moderation!'
        : guestLang === 'hi'
        ? 'धन्यवाद! आपकी शुभकामना डिजिटल गेस्टबुक में प्रकाशित हो गई है।'
        : 'Thank you! Your blessing has been posted to the digital guestbook.'
    );
    setTimeout(() => {
      setWishSubmittedNotice(null);
      setGuestbookModalOpen(false);
    }, 2800);
  };

  const handleGuestMemoryFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setMemErrorMsg(null);
    setMemUploadingPhoto(true);
    try {
      const uploadRes = await uploadStudioImage({
        fileOrUrl: file,
        weddingId: weddingIdKey,
        category: 'memories',
      });
      if (!uploadRes.url) {
        setMemErrorMsg('Only JPG, PNG, or WebP images up to 5 MB are supported.');
        return;
      }
      setMemPhotoUrl(uploadRes.url);
    } catch (err) {
      setMemErrorMsg(
        err instanceof Error
          ? err.message
          : 'Only JPG, PNG, or WebP images up to 5 MB are supported.'
      );
    } finally {
      setMemUploadingPhoto(false);
    }
  };

  const handleGuestMemorySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setMemErrorMsg(null);
    if (isStudioPreview) {
      setMemGuestName('');
      setMemTitle('');
      setMemCaption('');
      setMemPhotoUrl('');
      setMemSuccessNotice(
        'Studio Preview Mode — Guest photo memories are not saved to production records while designing.'
      );
      setTimeout(() => {
        setMemSuccessNotice(null);
        setMemoryModalOpen(false);
      }, 2400);
      return;
    }
    const res = submitGuestMemoryContribution(weddingIdKey, {
      title: memTitle.trim() || 'Celebration Keepsake',
      authorName: memGuestName.trim(),
      authorRelation: memGuestRelation.trim() || 'Invited Guest',
      message: memCaption.trim(),
      photoUrl: memPhotoUrl.trim(),
    });
    if (!res.success) {
      setMemErrorMsg(res.error || 'Could not submit photo memory.');
      return;
    }
    setMemGuestName('');
    setMemTitle('');
    setMemCaption('');
    setMemPhotoUrl('');
    setMemSuccessNotice(
      guestLang === 'hi'
        ? 'धन्यवाद! आपकी उत्सव तस्वीर जमा हो गई है और मेजबान की स्वीकृति के बाद मेमोरीज़ बुक में दिखाई देगी।'
        : 'Thank you! Your celebration photo has been submitted and will appear publicly after host approval.'
    );
    setTimeout(() => {
      setMemSuccessNotice(null);
      setMemoryModalOpen(false);
    }, 3000);
  };

  const feeBreakdown = calculateShagunBreakdown(giftAmount, 0);
  // Strict Fail-Closed Authoritative Secure QR Lock Configuration (NEVER falls back to unverified cached UPI IDs)
  const lockedUpiId = hasVerifiedActiveQr ? secureQrState!.activeConfig!.upiId : '';
  const lockedRecipientName = hasVerifiedActiveQr
    ? secureQrState!.activeConfig!.recipientName
    : '';
  const demoUpiId = lockedUpiId;
  // Phase 7 Section 2 Corrective Requirement:
  // Ensure all simulated QR codes are strictly non-payable and NEVER generate a functional
  // payment QR (`upi://pay?pa=...`) using actual recipient information during development.
  const demoUpiQrDataUrl =
    !hasVerifiedActiveQr || !lockedUpiId
      ? ''
      : buildSimulatedDynamicQrSvgDataUrl({
          qrReferenceId: `DEMO-NONPAYABLE-${(secureQrState?.activeConfig?.configHash || 'LOCKED').slice(0, 12)}`,
          recipientUpiId: 'SIMULATED-NON-PAYABLE-DEMO',
          amountInr: giftAmount,
          giftingMode: modalGiftingMode,
        });

  // Background pattern / gradient / texture / image CSS overlay
  const backgroundPatternStyle = useMemo<React.CSSProperties>(() => {
    const bgCfg = resolvedConfig.backgroundConfig;
    if (!bgCfg) {
      return { backgroundColor: canvasBg };
    }
    const scalePct = Math.max(40, Math.min(220, bgCfg.patternScalePct ?? 100));
    const scalePx = Math.round((24 * scalePct) / 100);
    const bgPos = bgCfg.backgroundPosition || 'center';
    const opacityAlpha = Math.max(0.15, Math.min(1, (bgCfg.opacityPct ?? 100) / 100));
    const alphaHex = Math.round(opacityAlpha * 0.35 * 255)
      .toString(16)
      .padStart(2, '0');

    if (bgCfg.styleType === 'solid') {
      return { backgroundColor: canvasBg };
    }

    if (bgCfg.styleType === 'custom_image' && sanitizeStudioUrl(bgCfg.customImageUrl)) {
      const wash = Math.max(48, Math.min(94, 100 - (bgCfg.customImageBrightnessPct ?? 18)));
      const washHex = Math.round((wash / 100) * 255)
        .toString(16)
        .padStart(2, '0');
      return {
        backgroundColor: canvasBg,
        backgroundImage: `linear-gradient(${canvasBg}${washHex}, ${canvasBg}${washHex}), url("${sanitizeStudioUrl(
          bgCfg.customImageUrl
        )}")`,
        backgroundSize: 'cover',
        backgroundAttachment: 'fixed',
        backgroundPosition: bgPos,
      };
    }

    if (bgCfg.styleType === 'gradient') {
      const grad =
        bgCfg.gradientCss ||
        `linear-gradient(155deg, ${canvasBg} 0%, ${accentColor}22 50%, ${primaryColor}16 100%)`;
      return {
        backgroundColor: canvasBg,
        backgroundImage: grad,
        backgroundPosition: bgPos,
      };
    }

    if (bgCfg.styleType === 'pattern' && (!bgCfg.presetId || bgCfg.presetId === 'clean-ivory')) {
      return {
        backgroundColor: canvasBg,
        backgroundImage: `radial-gradient(${accentColor}${alphaHex} 1.6px, transparent 1.6px)`,
        backgroundSize: `${scalePx}px ${scalePx}px`,
        backgroundPosition: bgPos,
      };
    }

    if (bgCfg.styleType === 'texture' && (!bgCfg.presetId || bgCfg.presetId === 'clean-ivory')) {
      return {
        backgroundColor: canvasBg,
        backgroundImage: `repeating-linear-gradient(45deg, ${accentColor}1E 0, ${accentColor}1E 1px, transparent 1px, transparent ${Math.max(
          10,
          Math.round(scalePx * 0.75)
        )}px)`,
        backgroundPosition: bgPos,
      };
    }

    switch (bgCfg.presetId) {
      case 'silk-grain':
        return {
          backgroundColor: canvasBg,
          backgroundImage: `radial-gradient(${accentColor}48 1.5px, transparent 1.5px), radial-gradient(${primaryColor}1F 1px, transparent 1px)`,
          backgroundSize: `${scalePx}px ${scalePx}px, ${scalePx * 2}px ${scalePx * 2}px`,
          backgroundPosition: `0 0, ${Math.round(scalePx / 2)}px ${Math.round(scalePx / 2)}px`,
        };
      case 'zari-weave':
        return {
          backgroundColor: canvasBg,
          backgroundImage: `repeating-linear-gradient(45deg, ${accentColor}2E 0, ${accentColor}2E 1.5px, transparent 1.5px, transparent ${Math.max(
            12,
            scalePx
          )}px), repeating-linear-gradient(-45deg, ${primaryColor}18 0, ${primaryColor}18 1px, transparent 1px, transparent ${Math.max(
            16,
            Math.round(scalePx * 1.25)
          )}px)`,
          backgroundPosition: bgPos,
        };
      case 'lotus-watermark':
        return {
          backgroundColor: canvasBg,
          backgroundImage: `radial-gradient(circle at 18% 18%, ${primaryColor}28 0%, transparent 48%), radial-gradient(circle at 82% 82%, ${accentColor}34 0%, transparent 48%)`,
          backgroundPosition: bgPos,
        };
      case 'mandala-border':
        return {
          backgroundColor: canvasBg,
          backgroundImage: `radial-gradient(circle at 50% 0%, ${accentColor}36 0%, transparent 44%), radial-gradient(circle at 0% 50%, ${primaryColor}22 0%, transparent 40%), radial-gradient(circle at 100% 50%, ${primaryColor}22 0%, transparent 40%)`,
          backgroundPosition: bgPos,
        };
      case 'botanical-vine':
        return {
          backgroundColor: canvasBg,
          backgroundImage: `radial-gradient(circle at 10% 25%, ${primaryColor}26 0%, transparent 45%), radial-gradient(circle at 90% 70%, ${accentColor}2E 0%, transparent 45%)`,
          backgroundPosition: bgPos,
        };
      case 'starlit-velvet':
        return {
          backgroundColor: canvasBg,
          backgroundImage: `radial-gradient(${accentColor}52 1.6px, transparent 1.6px), radial-gradient(${secondaryAccentColor}3C 1.2px, transparent 1.2px)`,
          backgroundSize: `${scalePx}px ${scalePx}px`,
          backgroundPosition: `0 0, ${Math.round(scalePx / 2)}px ${Math.round(scalePx / 2)}px`,
        };
      case 'sandstone-arch':
        return {
          backgroundColor: canvasBg,
          backgroundImage: `linear-gradient(180deg, ${canvasBg} 0%, ${accentColor}22 50%, ${activeTheme.surfaceBg} 100%)`,
          backgroundPosition: bgPos,
        };
      default:
        return bgCfg.gradientCss
          ? { backgroundColor: canvasBg, backgroundImage: bgCfg.gradientCss }
          : { backgroundColor: canvasBg };
    }
  }, [
    resolvedConfig.backgroundConfig,
    canvasBg,
    accentColor,
    primaryColor,
    secondaryAccentColor,
    activeTheme.surfaceBg,
  ]);

  // Enforce Super Admin suspension on public wedding websites
  if (
    !isStudioPreview &&
    (demoData.publicationStatus === 'suspended' || demoData.accountStatus === 'suspended')
  ) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <div className="bg-white rounded-2xl border border-red-200 p-8 sm:p-10 text-center space-y-5">
          <div className="w-12 h-12 rounded-full bg-red-100 text-red-700 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div className="text-xs font-semibold text-red-700 uppercase tracking-wider">
            Platform Governance Notice · /{routePrefix}/{demoData.slug}
          </div>
          <h1 className="font-serif-luxury text-3xl sm:text-4xl font-bold text-[#262626]">
            This Celebration Website Is Temporarily Suspended
          </h1>
          <p className="text-sm text-[#262626]/75 max-w-lg mx-auto">
            Access to <code>/{routePrefix}/{demoData.slug}</code> has been suspended by ShagunShri
            Super Admin governance.
          </p>
        </div>
      </div>
    );
  }

  // Check if website is an unpublished private draft (Shubh Free Preview or Draft Celebration)
  if (!isStudioPreview && demoData.publicationStatus === 'draft' && !isAuthorizedOwnerOrAdmin) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <div className="bg-white rounded-2xl border border-[#E4D5C3] p-8 sm:p-10 text-center space-y-5">
          <div className="w-12 h-12 rounded-full bg-[#782F40]/10 text-[#782F40] flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <div className="text-xs font-semibold text-[#782F40] uppercase tracking-wider">
            Private Draft Preview · /{routePrefix}/{demoData.slug}
          </div>
          <h1 className="font-serif-luxury text-3xl sm:text-4xl font-bold text-[#262626]">
            This Celebration Website Is a Private Draft
          </h1>
          <p className="text-sm text-[#262626]/75 max-w-lg mx-auto leading-relaxed">
            Unpublished drafts are restricted strictly to the celebration host and authorised platform administrators. Sign in as the host to preview or upgrade to publish live.
          </p>
          {onOpenDashboard && (
            <button
              type="button"
              onClick={onOpenDashboard}
              className="px-5 py-2.5 rounded-lg bg-[#782F40] text-white text-xs font-semibold hover:bg-[#5E2331] cursor-pointer"
            >
              Host Login / Return to Dashboard
            </button>
          )}
        </div>
      </div>
    );
  }

  // Check if website is unpublished
  if (!isStudioPreview && demoData.publicationStatus === 'unpublished') {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <div className="bg-white rounded-2xl border border-[#E4D5C3] p-8 sm:p-10 text-center space-y-5">
          <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="font-serif-luxury text-3xl sm:text-4xl font-bold text-[#262626]">
            {demoData.coupleNames}’s Celebration Website Is Currently Unpublished
          </h1>
          <p className="text-sm text-[#262626]/75 max-w-lg mx-auto">
            The host has unpublished <code>/{routePrefix}/{demoData.slug}</code>.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {demoData.id && isAuthorizedOwnerOrAdmin && (
              <button
                type="button"
                onClick={() => {
                  const res = setPublicationStatus(demoData.id!, 'published');
                  if (!res.success && res.requiresUpgrade) {
                    setUpgradeReason(res.error);
                    setUpgradeModalOpen(true);
                  }
                }}
                className="px-5 py-2.5 rounded-lg bg-[#782F40] text-white text-xs font-semibold hover:bg-[#5E2331] cursor-pointer"
              >
                Republish /{routePrefix}/{demoData.slug} Now
              </button>
            )}
            {onOpenDashboard && isAuthorizedOwnerOrAdmin && (
              <button
                type="button"
                onClick={onOpenDashboard}
                className="px-5 py-2.5 rounded-lg bg-[#262626] text-white text-xs font-semibold cursor-pointer"
              >
                Return to Host Dashboard
              </button>
            )}
          </div>
        </div>

        <UpgradeToPublishModal
          isOpen={upgradeModalOpen}
          wedding={demoData}
          reasonMessage={upgradeReason}
          onClose={() => setUpgradeModalOpen(false)}
          onPublished={() => setUpgradeModalOpen(false)}
        />
      </div>
    );
  }

  if (!isStudioPreview && privacy.visibility === 'private' && !demoOwnerBypassPrivate && !isAuthorizedOwnerOrAdmin) {
    const canUseSeededDemoPreview = import.meta.env.DEV && isSyntheticSeededShowcase;
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <div className="bg-white rounded-2xl border border-[#E4D5C3] p-8 sm:p-10 text-center space-y-5">
          <div className="w-12 h-12 rounded-full bg-[#782F40]/10 text-[#782F40] flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <div className="text-xs font-semibold text-[#782F40] uppercase tracking-wider">
            Private Celebration Website · /{routePrefix}/{demoData.slug}
          </div>
          <h1 className="font-serif-luxury text-3xl sm:text-4xl font-bold text-[#262626]">
            {demoData.coupleNames}’s Celebration Page Is Private
          </h1>
          <p className="text-sm text-[#262626]/75 max-w-lg mx-auto leading-relaxed">
            This host has configured their celebration website visibility to <strong>Private</strong>. Access is restricted to the authorised host account.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {canUseSeededDemoPreview && (
              <button
                type="button"
                onClick={() => setDemoOwnerBypassPrivate(true)}
                className="px-5 py-2.5 rounded-lg bg-[#782F40] text-white text-xs font-semibold hover:bg-[#5E2331] cursor-pointer"
              >
                Preview Seeded Showcase as Owner (Dev Only)
              </button>
            )}
            {onOpenDashboard && (
              <button
                type="button"
                onClick={onOpenDashboard}
                className="px-5 py-2.5 rounded-lg bg-white border border-[#E4D5C3] text-[#262626] text-xs font-semibold cursor-pointer"
              >
                Host Login / Dashboard
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Demo UI Passcode Protection Gate (Rajsi / Shahi Demonstration UI Access Gate)
  const isPasscodeGateActive =
    !isStudioPreview &&
    entitlements.canUsePasswordDemo &&
    Boolean(resolvedConfig.passwordDemo?.enabled) &&
    Boolean(resolvedConfig.passwordDemo?.passcode) &&
    !passcodeUnlocked;

  if (isPasscodeGateActive) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4 py-16" style={backgroundPatternStyle}>
        <div
          className="max-w-md w-full rounded-2xl border p-7 sm:p-9 text-center space-y-4 shadow-lg"
          style={{
            backgroundColor: activeTheme.surfaceBg,
            borderColor: accentColor,
            color: textColor,
          }}
        >
          <div
            className="w-12 h-12 rounded-full mx-auto flex items-center justify-center"
            style={{ backgroundColor: `${primaryColor}15`, color: primaryColor }}
          >
            <Lock className="w-6 h-6" />
          </div>
          <div className="text-[11px] font-bold uppercase tracking-widest" style={{ color: primaryColor }}>
            Demo Passcode Gate · /{routePrefix}/{demoData.slug}
          </div>
          <h1 className={`${headingFontClass} text-3xl font-bold`}>
            {demoData.coupleNames}
          </h1>
          <p className="text-xs opacity-75">
            Enter the family celebration passcode shared by the host. (Demonstration UI preview gate — server-enforced private auth arrives in pre-launch launch infrastructure.)
          </p>
          {resolvedConfig.passwordDemo?.hint && (
            <div className="text-xs italic opacity-80">Hint: {resolvedConfig.passwordDemo.hint}</div>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (passcodeInput.trim() === (resolvedConfig.passwordDemo?.passcode || '')) {
                setPasscodeUnlocked(true);
                setPasscodeError(null);
              } else {
                setPasscodeError('Passcode did not match. Please verify with your host.');
              }
            }}
            className="space-y-3 pt-2"
          >
            <input
              type="password"
              value={passcodeInput}
              onChange={(e) => setPasscodeInput(e.target.value)}
              placeholder="Enter celebration passcode"
              className="w-full px-3.5 py-2.5 rounded-lg border text-xs bg-white text-[#1C1412]"
              style={{ borderColor }}
              required
            />
            {passcodeError && <div className="text-xs text-red-600 font-semibold">{passcodeError}</div>}
            <button
              type="submit"
              className={`w-full py-2.5 text-white text-xs font-semibold cursor-pointer ${buttonRadiusClass}`}
              style={{ backgroundColor: primaryColor }}
            >
              Unlock Celebration Page
            </button>
          </form>
        </div>
      </div>
    );
  }

  const orderedEnabledSections = (resolvedConfig.sections || []).filter((s) => {
    if (!s.enabled) return false;
    if (s.id === 'guestbook' && privacy.disableGuestbook) return false;
    if (s.id === 'memories' && !entitlements.canUseMemoriesBook && !isStudioPreview) return false;
    return true;
  });

  const effectiveWebsiteLayout = resolveEffectiveWebsiteLayout(resolvedConfig);
  const isModularLayout =
    effectiveWebsiteLayout === 'premium-tab-grid' ||
    effectiveWebsiteLayout === 'elegant-tile-list';

  const modularTileSections = useMemo(
    () =>
      getModularNavigationSections({
        sections: resolvedConfig.sections || [],
        disableGuestbook: privacy.disableGuestbook,
        canUseMemoriesBook: entitlements.canUseMemoriesBook,
        isStudioPreview,
        closeGifting: isPostCelebrationGiftingClosed,
        hasGalleryPhotos: Boolean(demoData.gallery && demoData.gallery.length > 0),
        hasThankYouNote: true,
      }),
    [
      resolvedConfig.sections,
      privacy.disableGuestbook,
      entitlements.canUseMemoriesBook,
      isStudioPreview,
      isPostCelebrationGiftingClosed,
      demoData.gallery,
    ]
  );

  const matchingPublishedCards = useMemo(() => {
    return (weddingCards || []).filter(
      (c) =>
        (c.weddingId === weddingIdKey || c.weddingSlug === demoData.slug) &&
        (c.status === 'published' || (isStudioPreview && c.status !== 'archived'))
    );
  }, [weddingCards, weddingIdKey, demoData.slug, isStudioPreview]);

  const [activeCardPreviewIndex, setActiveCardPreviewIndex] = useState<number>(0);
  const [activeTileSection, setActiveTileSection] = useState<WebsiteSectionId | null>(null);
  const savedScrollYRef = useRef<number>(0);
  const studioExpandedViewRef = useRef<HTMLDivElement | null>(null);
  const tileButtonRefs = useRef<Partial<Record<WebsiteSectionId, HTMLButtonElement | null>>>({});
  const lastOpenedSectionRef = useRef<WebsiteSectionId | null>(null);

  const registerTileButtonRef = (
    sectionId: WebsiteSectionId,
    node: HTMLButtonElement | null
  ) => {
    tileButtonRefs.current[sectionId] = node;
  };

  const lastProcessedStudioSeqRef = useRef<number>(0);

  const scrollElementInStudioOrPage = (
    el: HTMLElement | null,
    behavior: ScrollBehavior = 'smooth'
  ) => {
    if (!el) return;
    const container = studioScrollContainerRef?.current;
    if (isStudioPreview && container) {
      const top =
        el.getBoundingClientRect().top -
        container.getBoundingClientRect().top +
        container.scrollTop -
        12;
      container.scrollTo({ top: Math.max(0, top), behavior });
      return;
    }
    el.scrollIntoView({ behavior, block: 'start' });
  };

  useEffect(() => {
    if (isStudioPreview && activeTileSection && studioExpandedViewRef.current) {
      if (studioScrollContainerRef?.current) {
        studioScrollContainerRef.current.scrollTo({ top: 0, behavior: 'auto' });
      } else {
        studioExpandedViewRef.current.scrollIntoView({ behavior: 'auto', block: 'start' });
      }
    }
  }, [isStudioPreview, activeTileSection, studioScrollContainerRef]);

  const scrollToWishlistSection = () => {
    const el = document.getElementById('sec-wishlist');
    scrollElementInStudioOrPage(el, effectiveAnimationsEnabled ? 'smooth' : 'auto');
  };

  const scrollToHeroTop = () => {
    if (isStudioPreview && studioScrollContainerRef?.current) {
      studioScrollContainerRef.current.scrollTo({
        top: 0,
        behavior: effectiveAnimationsEnabled ? 'smooth' : 'auto',
      });
      return;
    }
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: effectiveAnimationsEnabled ? 'smooth' : 'auto' });
    }
  };

  useEffect(() => {
    if (!isStudioPreview || !studioCommand) return;
    if (studioCommand.seq === lastProcessedStudioSeqRef.current) return;
    lastProcessedStudioSeqRef.current = studioCommand.seq;

    if (studioCommand.type === 'close_section') {
      setActiveTileSection(null);
      setSelectedGoal(null);
      setLightboxPhoto(null);
      setGuestbookModalOpen(false);
      setMemoryModalOpen(false);
      setReportModalOpen(false);
      setShareModalOpen(false);
      if (studioScrollContainerRef?.current) {
        studioScrollContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    if (studioCommand.type === 'scroll_to_top') {
      setActiveTileSection(null);
      if (studioScrollContainerRef?.current) {
        studioScrollContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    if (studioCommand.type === 'scroll_to_wishlist') {
      setActiveTileSection(null);
      requestAnimationFrame(() => {
        const el = document.getElementById('sec-wishlist');
        scrollElementInStudioOrPage(el, 'smooth');
      });
      return;
    }

    if (studioCommand.type === 'open_section' && studioCommand.sectionId) {
      if (
        isModularLayout &&
        modularTileSections.some((s) => s.id === studioCommand.sectionId)
      ) {
        setActiveTileSection(studioCommand.sectionId);
        if (studioScrollContainerRef?.current) {
          studioScrollContainerRef.current.scrollTo({ top: 0, behavior: 'auto' });
        }
      } else {
        setActiveTileSection(null);
        requestAnimationFrame(() => {
          const el = document.getElementById(`sec-${studioCommand.sectionId}`);
          scrollElementInStudioOrPage(el, 'smooth');
        });
      }
      return;
    }

    if (studioCommand.type === 'scroll_to_section' && studioCommand.sectionId) {
      if (
        isModularLayout &&
        modularTileSections.some((s) => s.id === studioCommand.sectionId)
      ) {
        setActiveTileSection(studioCommand.sectionId);
      } else {
        setActiveTileSection(null);
        requestAnimationFrame(() => {
          const el =
            studioCommand.sectionId === 'welcome'
              ? studioScrollContainerRef?.current ?? null
              : document.getElementById(`sec-${studioCommand.sectionId}`);
          if (el && el === studioScrollContainerRef?.current) {
            el.scrollTo({ top: 0, behavior: 'smooth' });
          } else {
            scrollElementInStudioOrPage(el, 'smooth');
          }
        });
      }
    }
  }, [isStudioPreview, studioCommand, isModularLayout, modularTileSections, studioScrollContainerRef]);

  const restoreSavedScrollPositionAndFocus = () => {
    const returnSectionId = lastOpenedSectionRef.current;
    lastOpenedSectionRef.current = null;
    if (typeof window === 'undefined') return;
    const targetY = savedScrollYRef.current;
    requestAnimationFrame(() => {
      if (!isStudioPreview) {
        window.scrollTo({ top: targetY, behavior: 'auto' });
      }
      if (returnSectionId) {
        tileButtonRefs.current[returnSectionId]?.focus({ preventScroll: true });
      }
    });
  };

  const handleOpenSectionTile = (sectionId: WebsiteSectionId) => {
    if (!modularTileSections.some((s) => s.id === sectionId)) return;
    lastOpenedSectionRef.current = sectionId;
    if (isStudioPreview && onStudioSectionSelect) {
      onStudioSectionSelect(sectionId);
    }
    if (!isStudioPreview && typeof window !== 'undefined') {
      savedScrollYRef.current = window.scrollY;
      try {
        const url = new URL(window.location.href);
        url.searchParams.set('section', sectionId);
        window.history.pushState(
          { ...(window.history.state || {}), shagunSection: sectionId },
          '',
          url.pathname + url.search
        );
      } catch {
        // Ignore history mutation errors in restricted sandboxes
      }
    }
    setActiveTileSection(sectionId);
  };

  const handleCloseSectionTile = (viaPopState = false) => {
    if (
      !viaPopState &&
      !isStudioPreview &&
      typeof window !== 'undefined'
    ) {
      try {
        const url = new URL(window.location.href);
        if (window.history.state?.shagunSection && url.searchParams.has('section')) {
          window.history.back();
          return;
        }
        if (url.searchParams.has('section')) {
          url.searchParams.delete('section');
          window.history.replaceState(
            window.history.state,
            '',
            url.pathname + url.search
          );
        }
      } catch {
        // Ignore history mutation errors
      }
    }
    setActiveTileSection(null);
    restoreSavedScrollPositionAndFocus();
  };

  // Reset open section panel on tenant/slug/layout switch & inspect direct ?section= query param
  useEffect(() => {
    setActiveCardPreviewIndex(0);
    if (!isModularLayout) {
      setActiveTileSection(null);
      return;
    }
    if (isStudioPreview || typeof window === 'undefined') {
      if (!isStudioPreview) setActiveTileSection(null);
      return;
    }
    const params = new URLSearchParams(window.location.search);
    const rawSection = params.get('section');
    if (rawSection && rawSection.trim().toLowerCase() === 'wishlist') {
      setActiveTileSection(null);
      requestAnimationFrame(() => scrollToWishlistSection());
      return;
    }
    const validInitial = resolveDirectSectionOpen(rawSection, modularTileSections);
    setActiveTileSection(validInitial);
  }, [demoData.id, demoData.slug, isModularLayout]);

  // Listen to browser Back/Forward (popstate) and Escape key for expanded sections
  useEffect(() => {
    if (isStudioPreview || !isModularLayout || typeof window === 'undefined') return;
    const onPopState = () => {
      const params = new URLSearchParams(window.location.search);
      const rawSection = params.get('section');
      if (rawSection && rawSection.trim().toLowerCase() === 'wishlist') {
        setActiveTileSection(null);
        requestAnimationFrame(() => scrollToWishlistSection());
        return;
      }
      const next = resolveDirectSectionOpen(rawSection, modularTileSections);
      if (next) {
        lastOpenedSectionRef.current = next;
        setActiveTileSection(next);
      } else {
        setActiveTileSection(null);
        restoreSavedScrollPositionAndFocus();
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [isStudioPreview, isModularLayout, modularTileSections]);

  useEffect(() => {
    const hasInnerOverlay = Boolean(
      activeTileSection ||
        lightboxPhoto ||
        guestbookModalOpen ||
        memoryModalOpen ||
        selectedGoal ||
        reportModalOpen ||
        shareModalOpen
    );
    onOverlayOpenChange?.(hasInnerOverlay);
  }, [
    activeTileSection,
    lightboxPhoto,
    guestbookModalOpen,
    memoryModalOpen,
    selectedGoal,
    reportModalOpen,
    shareModalOpen,
    onOverlayOpenChange,
  ]);

  useEffect(() => {
    if (
      !activeTileSection &&
      !lightboxPhoto &&
      !guestbookModalOpen &&
      !memoryModalOpen &&
      !selectedGoal &&
      !reportModalOpen &&
      !shareModalOpen
    ) {
      return;
    }
    if (typeof window === 'undefined') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (lightboxPhoto) {
        e.stopPropagation();
        setLightboxPhoto(null);
        return;
      }
      if (shareModalOpen) {
        e.stopPropagation();
        setShareModalOpen(false);
        return;
      }
      if (reportModalOpen) {
        e.stopPropagation();
        setReportModalOpen(false);
        return;
      }
      if (guestbookModalOpen) {
        e.stopPropagation();
        setGuestbookModalOpen(false);
        return;
      }
      if (memoryModalOpen) {
        e.stopPropagation();
        setMemoryModalOpen(false);
        return;
      }
      if (selectedGoal) {
        e.stopPropagation();
        setSelectedGoal(null);
        return;
      }
      if (activeTileSection) {
        e.stopPropagation();
        handleCloseSectionTile(false);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [
    activeTileSection,
    lightboxPhoto,
    guestbookModalOpen,
    memoryModalOpen,
    selectedGoal,
    reportModalOpen,
    shareModalOpen,
  ]);

  const isCompactPreview = isStudioPreview && studioViewport === 'mobile';
  const isTabletPreview = isStudioPreview && studioViewport === 'tablet';
  const showWhiteLabelFooter =
    entitlements.canRemoveBranding && Boolean(resolvedConfig.hideShagunShriBranding);
  const directShagunSectionRendered = orderedEnabledSections.some((s) => s.id === 'direct_shagun');
  const wishlistSectionRendered = orderedEnabledSections.some((s) => s.id === 'wishlist');
  const [inlineCanvasField, setInlineCanvasField] = useState<EditableTextFieldKey | null>(null);

  const customBlocksList = useMemo(
    () => resolvedConfig.creativeStudio?.customBlocks || [],
    [resolvedConfig.creativeStudio?.customBlocks]
  );

  const renderCustomBlocksSlot = (
    slot: 'after_hero' | 'before_wishlist' | 'after_wishlist' | 'before_footer'
  ) => {
    const slotBlocks = [...customBlocksList]
      .filter((b) => (b.slot || 'after_hero') === slot && (isCreativeCanvas || b.enabled !== false))
      .sort((a, b) => (a.orderIndex ?? a.order ?? 0) - (b.orderIndex ?? b.order ?? 0));
    if (slotBlocks.length === 0 && !isCreativeCanvas) return null;

    const slotLabelMap: Record<typeof slot, string> = {
      after_hero: 'After Hero Banner',
      before_wishlist: 'Above Gift Wishlist',
      after_wishlist: 'Below Gift Wishlist',
      before_footer: 'Above Website Footer',
    };

    return (
      <div
        key={`custom-slot-${slot}`}
        data-custom-block-slot={slot}
        className="max-w-5xl mx-auto px-4 sm:px-6 space-y-4 my-4"
      >
        {slotBlocks.map((block) => (
          <CreativeCustomBlockRenderer
            key={block.id}
            block={block}
            creativeConfig={resolvedConfig.creativeStudio}
            studioViewport={studioViewport}
            primaryColor={primaryColor}
            accentColor={accentColor}
            canvasBg={canvasBg}
            surfaceBg={activeTheme.surfaceBg}
            textColor={textColor}
            borderColor={borderColor}
            headingFontClass={headingFontClass}
            bodyFontClass={bodyFontClass}
            celebrationTitleDisplay={resolvedConfig.celebrationTitle || activeProfile.shortTag}
            celebrationDateDisplay={demoData.weddingDate}
            honoreeDisplayName={demoData.coupleNames}
            defaultInitials={celebrationInitials}
            galleryPhotos={demoData.gallery}
            isDarkTheme={Boolean(activeTheme.isDarkTheme)}
            isStudioInteractive={isCreativeCanvas}
            isSelected={selectedCreativeElementId === `block:${block.id}`}
            onSelectBlock={(blockId) =>
              onSelectCreativeElement?.({
                kind: 'block',
                elementId: `block:${blockId}`,
                blockId,
                label: `Custom Block (${block.type.replace(/_/g, ' ')})`,
              })
            }
            onUpdateBlockText={onUpdateCustomBlockText}
            onMoveBlock={onMoveCustomBlock}
            onDuplicateBlock={onDuplicateCustomBlock}
            onToggleBlockVisibility={onToggleCustomBlockVisibility}
            onRemoveBlock={onRemoveCustomBlock}
            renderFunctionalModule={renderBlankCanvasModule}
          />
        ))}
        {isCreativeCanvas && onInsertCustomBlockAtSlot && (
          <div className="flex justify-center py-1">
            <button
              type="button"
              data-testid={`insert-block-slot-${slot}`}
              onClick={(e) => {
                e.stopPropagation();
                onInsertCustomBlockAtSlot(slot);
              }}
              className="px-3.5 py-1.5 rounded-full border border-dashed border-[#B89A5E] bg-[#FAF7F2]/90 hover:bg-[#782F40] hover:text-white hover:border-[#782F40] text-[#782F40] text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
            >
              <span>+ Add Custom Block ({slotLabelMap[slot]})</span>
            </button>
          </div>
        )}
      </div>
    );
  };

  const renderBlankCanvasModule = (
    moduleType: CreativeBlockType,
    _blk: CreativeCustomBlock
  ) => {
    switch (moduleType) {
      case 'countdown':
        return renderSectionBlock('countdown');
      case 'itinerary':
        return renderSectionBlock('schedule');
      case 'location':
        return renderSectionBlock('venue');
      case 'rsvp':
        return renderSectionBlock('rsvp');
      case 'our_moments':
        return renderSectionBlock('story');
      case 'digital_invitation':
        return renderSectionBlock('digital_invitation');
      case 'gift_wishlist':
        return renderSectionBlock('wishlist', { bypassEnabledCheck: true });
      case 'direct_shagun':
        return renderSectionBlock('direct_shagun');
      case 'guestbook':
        return renderSectionBlock('guestbook');
      case 'memories_book':
        return renderSectionBlock('memories');
      case 'footer':
        return renderSectionBlock('footer');
      default:
        return null;
    }
  };

  const renderSectionBlock = (
    sectionId: WebsiteSectionId,
    options?: { inModal?: boolean; bypassEnabledCheck?: boolean }
  ) => {
    const inModal = Boolean(options?.inModal);
    const bypassEnabledCheck = Boolean(options?.bypassEnabledCheck);
    const modalSectionAnim = inModal ? '' : animationEntranceClass;
    const modalSectionBorder = inModal ? '' : 'border-b';
    const modalSectionPad = inModal ? 'py-6 sm:py-8' : sectionPadClass;
    const sectionMeta = orderedEnabledSections.find((s) => s.id === sectionId);
    const customHeading = sectionMeta?.customHeading;
    const customSubtitle = sectionMeta?.customSubtitle;
    const creativeSectionStyle = resolveCreativeSectionStyleProps(
      resolvedConfig.creativeStudio,
      sectionId,
      isStudioPreview ? studioViewport : undefined
    );

    switch (sectionId) {
      case 'welcome': {
        if (resolvedConfig.heroDesignId) {
          return (
            <HeroDesignRenderer
              key="welcome"
              demoData={demoData}
              activeTheme={activeTheme}
              resolvedConfig={resolvedConfig}
              celebrationCategoryTag={activeProfile.shortTag}
              hideVenue={privacy.hideVenue}
              heroImageUrl={heroImageUrl}
              coupleImageUrl={coupleImageUrl}
              headingFontClass={headingFontClass}
              primaryColor={primaryColor}
              accentColor={accentColor}
              secondaryAccentColor={secondaryAccentColor}
              canvasBg={canvasBg}
              textColor={textColor}
              borderColor={borderColor}
              animationEntranceClass={animationEntranceClass}
              effectiveAnimationsEnabled={effectiveAnimationsEnabled}
              guestLang={guestLang}
              phase5Countdown={phase5Countdown}
              fallbackCountdownDays={countdown.days}
              fallbackCountdownHours={countdown.hours}
              showCountdownBlock={false}
              isStudioPreview={isStudioPreview}
              isCompactPreview={isCompactPreview}
              studioViewport={studioViewport}
              onStudioSectionSelect={
                onStudioSectionSelect ? () => onStudioSectionSelect('hero') : undefined
              }
              isCreativeCanvas={isCreativeCanvas}
              selectedCreativeElementId={selectedCreativeElementId}
              onSelectCreativeElement={onSelectCreativeElement}
              onInlineTextUpdate={onInlineTextUpdate}
              renderOrnamentMotif={() => (
                <ThemeOrnamentMotif
                  styleType={activeTheme.ornamentStyle}
                  primaryColor={primaryColor}
                  accentColor={accentColor}
                  secondaryAccentColor={secondaryAccentColor}
                  festiveMoodTag={activeTheme.festiveMoodTag}
                />
              )}
            />
          );
        }
        const heroTransform = resolvedConfig.heroImageTransform;
        const coupleTransform = resolvedConfig.coupleImageTransform;
        const overlayOpacity = (heroTransform?.overlayOpacityPct ?? 36) / 100;
        const heroZoom = (heroTransform?.zoomPct ?? 100) / 100;
        const coupleZoom = (coupleTransform?.zoomPct ?? 100) / 100;

        return (
          <section
            key="welcome"
            className={`border-b relative overflow-hidden ${animationEntranceClass}`}
            style={{
              borderColor,
              background: heroBannerGradient,
            }}
          >
            <div className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 ${isCompactPreview ? 'pt-6 pb-8' : 'pt-10 pb-14'}`}>
              {coverLayout === 'cinematic-monogram' ? (
                <div
                  className="rounded-3xl border-2 p-6 sm:p-12 text-center space-y-6 relative overflow-hidden shadow-sm"
                  style={{
                    backgroundColor: activeTheme.surfaceBg,
                    borderColor: accentColor,
                  }}
                >
                  <div
                    className="absolute inset-x-0 top-0 h-1.5"
                    style={{
                      background: `linear-gradient(90deg, ${primaryColor}, ${accentColor}, ${secondaryAccentColor})`,
                    }}
                  />
                  <div className="flex justify-center">
                    <ThemeOrnamentMotif
                      styleType={activeTheme.ornamentStyle}
                      primaryColor={primaryColor}
                      accentColor={accentColor}
                      secondaryAccentColor={secondaryAccentColor}
                      festiveMoodTag={activeTheme.festiveMoodTag}
                    />
                  </div>
                  <div
                    className="w-16 h-16 rounded-full border-2 mx-auto flex items-center justify-center font-serif-luxury text-2xl font-bold shadow-xs"
                    style={{
                      borderColor: accentColor,
                      color: activeTheme.isDarkTheme ? '#0F1A36' : '#FFFFFF',
                      background: `linear-gradient(135deg, ${primaryColor}, ${accentColor})`,
                    }}
                  >
                    {hasSecondPartner
                      ? `${demoData.partnerOne[0]}&${demoData.partnerTwo[0]}`
                      : demoData.partnerOne.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="space-y-2">
                    <div className="text-xs font-bold tracking-widest uppercase" style={{ color: primaryColor }}>
                      {activeProfile.shortTag} · {demoData.hashtag} · {demoData.weddingDate}
                      {!privacy.hideVenue && ` · ${demoData.venue}`}
                    </div>
                    <h1 className={`${headingFontClass} ${isCompactPreview ? 'text-3xl' : 'text-4xl sm:text-6xl'} font-bold tracking-tight`}>
                      {demoData.coupleNames}
                    </h1>
                  </div>
                  <p className="max-w-2xl mx-auto text-sm sm:text-base opacity-85 leading-relaxed">
                    {demoData.welcomeNote}
                  </p>
                  <div className="max-w-4xl mx-auto rounded-2xl overflow-hidden border aspect-16/9 relative" style={{ borderColor: accentColor }}>
                    <OptimizedPicture
                      src={heroImageUrl}
                      alt={`${demoData.coupleNames} celebration`}
                      className="w-full h-full object-cover"
                      style={{
                        objectPosition: getImageObjectPositionCss(heroTransform?.focalPoint),
                        transform: `scale(${heroZoom})`,
                      }}
                      loading="eager"
                    />
                    <div
                      className="absolute inset-0 pointer-events-none"
                      style={{ backgroundColor: `rgba(18, 12, 10, ${overlayOpacity * 0.45})` }}
                    />
                  </div>
                </div>
              ) : coverLayout === 'editorial-split' ? (
                <div className={`grid gap-10 items-center ${isCompactPreview ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12'}`}>
                  <div className={isCompactPreview ? 'order-2' : 'lg:col-span-6 order-2 lg:order-1'}>
                    <div className="rounded-xl overflow-hidden border aspect-4/3" style={{ borderColor }}>
                      <OptimizedPicture
                        src={coupleImageUrl}
                        alt={`${demoData.coupleNames} portrait`}
                        className="w-full h-full object-cover"
                        style={{
                          objectPosition: getImageObjectPositionCss(coupleTransform?.focalPoint),
                          transform: `scale(${coupleZoom})`,
                        }}
                        loading="eager"
                      />
                    </div>
                  </div>
                  <div className="lg:col-span-6 order-1 lg:order-2 space-y-5">
                    <ThemeOrnamentMotif
                      styleType={activeTheme.ornamentStyle}
                      primaryColor={primaryColor}
                      accentColor={accentColor}
                      festiveMoodTag={activeTheme.festiveMoodTag}
                    />
                    <h1 className={`${headingFontClass} ${isCompactPreview ? 'text-3xl' : 'text-4xl sm:text-5xl lg:text-6xl'} font-bold leading-tight`}>
                      {hasSecondPartner ? (
                        <>
                          {demoData.partnerOne} <br />
                          <span className="font-normal italic" style={{ color: primaryColor }}>
                            &amp;
                          </span>{' '}
                          {demoData.partnerTwo}
                        </>
                      ) : (
                        demoData.coupleNames
                      )}
                    </h1>
                    <div className="flex flex-wrap items-center gap-3 text-xs font-semibold" style={{ color: primaryColor }}>
                      <span>{demoData.weddingDate}</span>
                      <span>·</span>
                      <span>{privacy.hideVenue ? demoData.city : `${demoData.venue}, ${demoData.city}`}</span>
                    </div>
                    <p className="text-sm sm:text-base opacity-80 leading-relaxed">{demoData.welcomeNote}</p>
                  </div>
                </div>
              ) : coverLayout === 'palace-courtyard' ? (
                <div className="relative rounded-3xl overflow-hidden border-2 shadow-md" style={{ borderColor: accentColor }}>
                  <div className="aspect-16/9 min-h-[340px] relative">
                    <OptimizedPicture
                      src={heroImageUrl}
                      alt={`${demoData.coupleNames} courtyard banner`}
                      className="w-full h-full object-cover"
                      style={{
                        objectPosition: getImageObjectPositionCss(heroTransform?.focalPoint),
                        transform: `scale(${heroZoom})`,
                      }}
                      loading="eager"
                    />
                    <div
                      className="absolute inset-0 flex flex-col items-center justify-end p-6 sm:p-12 text-center text-white"
                      style={{
                        background: `linear-gradient(to top, rgba(16,10,8,${Math.max(0.55, overlayOpacity + 0.35)}) 0%, rgba(16,10,8,0.18) 60%, transparent 100%)`,
                      }}
                    >
                      <span className="text-[11px] uppercase tracking-[0.22em] font-bold text-amber-200 mb-2">
                        {activeProfile.shortTag} · {demoData.weddingDate}
                      </span>
                      <h1 className={`${headingFontClass} text-4xl sm:text-6xl font-bold text-white drop-shadow-sm`}>
                        {demoData.coupleNames}
                      </h1>
                      <p className="max-w-2xl text-xs sm:text-sm text-white/90 mt-2">
                        {demoData.welcomeNote}
                      </p>
                    </div>
                  </div>
                </div>
              ) : coverLayout === 'asymmetric-gallery' ? (
                <div className={`grid gap-8 items-center ${isCompactPreview ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12'}`}>
                  <div className={isCompactPreview ? 'space-y-4' : 'lg:col-span-6 space-y-4'}>
                    <ThemeOrnamentMotif
                      styleType={activeTheme.ornamentStyle}
                      primaryColor={primaryColor}
                      accentColor={accentColor}
                      festiveMoodTag={activeTheme.festiveMoodTag}
                    />
                    <h1 className={`${headingFontClass} text-4xl sm:text-5xl font-bold leading-tight`}>
                      {demoData.coupleNames}
                    </h1>
                    <p className="text-sm sm:text-base opacity-85 leading-relaxed">{demoData.welcomeNote}</p>
                    <div className="text-xs font-semibold" style={{ color: primaryColor }}>
                      {demoData.weddingDate} · {privacy.hideVenue ? demoData.city : demoData.venue}
                    </div>
                  </div>
                  <div className="lg:col-span-6 grid grid-cols-2 gap-3">
                    <div className="rounded-2xl overflow-hidden border aspect-3/4 translate-y-3" style={{ borderColor: accentColor }}>
                      <OptimizedPicture
                        src={coupleImageUrl}
                        alt={demoData.coupleNames}
                        className="w-full h-full object-cover"
                        style={{ objectPosition: getImageObjectPositionCss(coupleTransform?.focalPoint) }}
                        loading="eager"
                      />
                    </div>
                    <div className="rounded-2xl overflow-hidden border aspect-3/4 -translate-y-2" style={{ borderColor }}>
                      <OptimizedPicture
                        src={heroImageUrl}
                        alt="Celebration highlights"
                        className="w-full h-full object-cover"
                        style={{ objectPosition: getImageObjectPositionCss(heroTransform?.focalPoint) }}
                        loading="eager"
                      />
                    </div>
                  </div>
                </div>
              ) : coverLayout === 'royal-scroll' ? (
                <div
                  className="max-w-4xl mx-auto rounded-2xl border-2 p-7 sm:p-12 text-center space-y-5 shadow-md relative"
                  style={{
                    backgroundColor: activeTheme.surfaceBg,
                    borderColor: accentColor,
                  }}
                >
                  <div className="flex justify-center">
                    <ThemeOrnamentMotif
                      styleType={activeTheme.ornamentStyle}
                      primaryColor={primaryColor}
                      accentColor={accentColor}
                      festiveMoodTag={activeTheme.festiveMoodTag}
                    />
                  </div>
                  <div className="text-xs uppercase tracking-[0.2em] font-bold" style={{ color: primaryColor }}>
                    || Shri Ganeshaya Namah || · {activeProfile.shortTag}
                  </div>
                  <h1 className={`${headingFontClass} text-4xl sm:text-6xl font-bold`}>
                    {demoData.coupleNames}
                  </h1>
                  <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-full mx-auto overflow-hidden border-2 p-1" style={{ borderColor: accentColor }}>
                    <OptimizedPicture
                      src={coupleImageUrl}
                      alt={demoData.coupleNames}
                      className="w-full h-full object-cover rounded-full"
                      loading="eager"
                    />
                  </div>
                  <p className="max-w-xl mx-auto text-sm sm:text-base opacity-85 leading-relaxed">
                    {demoData.welcomeNote}
                  </p>
                  <div className="text-xs font-semibold" style={{ color: primaryColor }}>
                    {demoData.weddingDate} · {privacy.hideVenue ? demoData.city : `${demoData.venue}, ${demoData.city}`}
                  </div>
                </div>
              ) : (
                /* Default: arch-frame */
                <div className={`grid gap-8 items-center ${isCompactPreview ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12 lg:gap-12'}`}>
                  <div className={isCompactPreview ? 'space-y-5' : 'lg:col-span-7 space-y-5'}>
                    <ThemeOrnamentMotif
                      styleType={activeTheme.ornamentStyle}
                      primaryColor={primaryColor}
                      accentColor={accentColor}
                      festiveMoodTag={activeTheme.festiveMoodTag}
                    />
                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold" style={{ color: primaryColor }}>
                      <span>{demoData.hashtag}</span>
                      <span aria-hidden="true">·</span>
                      <span>{demoData.weddingDate}</span>
                      <span aria-hidden="true">·</span>
                      <span>{privacy.hideVenue ? demoData.city : demoData.venue}</span>
                    </div>
                    <h1 className={`${headingFontClass} ${isCompactPreview ? 'text-3xl' : 'text-4xl sm:text-5xl lg:text-6xl'} font-bold tracking-tight leading-tight`}>
                      {demoData.coupleNames}
                    </h1>
                    <p className="text-sm sm:text-base opacity-85 leading-relaxed max-w-2xl">
                      {demoData.welcomeNote}
                    </p>
                    {!privacy.hideContributionProgress && (
                      <div className="p-5 rounded-xl border" style={cardVariantStyle}>
                        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
                          <div>
                            <span className="text-xs font-medium opacity-70">
                              Collective Dream Wishlist Progress
                            </span>
                            <div className="text-xl sm:text-2xl font-bold tabular-nums mt-0.5" style={{ color: primaryColor }}>
                              {privacy.hideTargetAmounts ? (
                                <span>{totalContributors} Blessings Received</span>
                              ) : (
                                <>
                                  ₹{formatInr(totalRaised)}{' '}
                                  <span className="text-sm font-normal opacity-70">
                                    contributed of ₹{formatInr(totalTarget)} goal
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                          <div className="text-xs font-semibold opacity-80 tabular-nums">
                            {totalContributors} Contributors · {overallProgressPercent}% Complete
                          </div>
                        </div>
                        <div className="w-full h-2.5 bg-black/10 rounded-full overflow-hidden">
                          <div
                            className="h-full transition-all duration-500 rounded-full"
                            style={{ width: `${overallProgressPercent}%`, backgroundColor: primaryColor }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="lg:col-span-5">
                    <div
                      className="rounded-t-[140px] rounded-b-2xl overflow-hidden border-2 p-2.5 aspect-4/3 shadow-md"
                      style={{
                        borderColor: accentColor,
                        background: `linear-gradient(145deg, ${primaryColor}, ${accentColor}, ${secondaryAccentColor})`,
                      }}
                    >
                      <div className="w-full h-full rounded-t-[132px] rounded-b-xl overflow-hidden bg-white">
                        <OptimizedPicture
                          src={coupleImageUrl}
                          alt={`${demoData.coupleNames} portrait`}
                          className="w-full h-full object-cover"
                          style={{
                            objectPosition: getImageObjectPositionCss(coupleTransform?.focalPoint),
                            transform: `scale(${coupleZoom})`,
                          }}
                          loading="eager"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>
        );
      }

      case 'honoree':
        return (
          <section
            key="honoree"
            className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 ${sectionPadClass} border-b ${animationEntranceClass}`}
            style={{ borderColor }}
          >
            <div className="rounded-2xl border p-6 sm:p-8 flex flex-col md:flex-row items-center gap-6" style={cardVariantStyle}>
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden border-2 shrink-0" style={{ borderColor: accentColor }}>
                <OptimizedPicture src={coupleImageUrl} alt={demoData.coupleNames} className="w-full h-full object-cover" />
              </div>
              <div className="flex-1 text-center md:text-left space-y-1.5">
                <div className="text-xs font-bold uppercase tracking-wider" style={{ color: primaryColor }}>
                  {demoData.honoreeRoleLabel || activeProfile.shortTag}
                </div>
                <h2 className={`${headingFontClass} text-2xl sm:text-3xl font-bold`}>
                  {customHeading || (hasSecondPartner ? `Honouring ${demoData.partnerOne} & ${demoData.partnerTwo}` : `Celebrating ${demoData.coupleNames}`)}
                </h2>
                <p className="text-xs sm:text-sm opacity-80">
                  {customSubtitle || `${demoData.city} · ${demoData.weddingDate} · ${demoData.hashtag}`}
                </p>
              </div>
            </div>
          </section>
        );

      case 'countdown':
        return (
          <CanvasInteractiveElement
            key="countdown"
            elementId="section:countdown"
            creativeConfigOverride={resolvedConfig.creativeStudio}
            viewportOverride={studioViewport}
            selection={{
              kind: 'section',
              elementId: 'section:countdown',
              sectionId: 'countdown',
              label: 'Celebration Countdown',
            }}
          >
            <section
              id="sec-countdown"
              className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 border-b ${animationEntranceClass}`}
              style={{ borderColor }}
            >
              <div
                className="rounded-2xl border p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-4"
                style={cardVariantStyle}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0"
                    style={{ backgroundColor: primaryColor }}
                  >
                    <Clock className="w-5 h-5" style={{ color: accentColor }} />
                  </div>
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider" style={{ color: primaryColor }}>
                      {customHeading ||
                        (phase5Countdown.phase === 'celebration_day'
                          ? tLabel(guestLang, 'countdown_title_today')
                          : phase5Countdown.phase === 'post_celebration'
                          ? tLabel(guestLang, 'countdown_title_post')
                          : tLabel(guestLang, 'countdown_title_upcoming'))}
                    </div>
                    <div className="text-xs opacity-80">
                      {customSubtitle ||
                        (guestLang === 'hi'
                          ? phase5Countdown.headlineHi
                          : phase5Countdown.headlineEn)}
                    </div>
                    <div className="text-[11px] opacity-65 mt-0.5">
                      {guestLang === 'hi'
                        ? phase5Countdown.sublineHi
                        : phase5Countdown.sublineEn}
                    </div>
                  </div>
                </div>
                {phase5Countdown.phase === 'upcoming' ? (
                  <div className="flex items-center gap-3 tabular-nums">
                    <div className="px-4 py-2 rounded-xl border text-center" style={{ borderColor, backgroundColor: canvasBg }}>
                      <div className="text-xl font-bold" style={{ color: primaryColor }}>
                        {phase5Countdown.days || countdown.days}
                      </div>
                      <div className="text-[10px] uppercase tracking-wider opacity-70">
                        {tLabel(guestLang, 'countdown_days')}
                      </div>
                    </div>
                    <div className="px-4 py-2 rounded-xl border text-center" style={{ borderColor, backgroundColor: canvasBg }}>
                      <div className="text-xl font-bold" style={{ color: primaryColor }}>
                        {phase5Countdown.hours || countdown.hours}
                      </div>
                      <div className="text-[10px] uppercase tracking-wider opacity-70">
                        {tLabel(guestLang, 'countdown_hours')}
                      </div>
                    </div>
                    <div className="px-4 py-2 rounded-xl border text-center" style={{ borderColor, backgroundColor: canvasBg }}>
                      <div className="text-xl font-bold" style={{ color: primaryColor }}>
                        {phase5Countdown.minutes}
                      </div>
                      <div className="text-[10px] uppercase tracking-wider opacity-70">
                        {tLabel(guestLang, 'countdown_minutes')}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div
                    className="px-4 py-2 rounded-xl border text-xs font-bold"
                    style={{ borderColor: accentColor, color: primaryColor, backgroundColor: canvasBg }}
                  >
                    {phase5Countdown.phase === 'celebration_day'
                      ? guestLang === 'hi'
                        ? 'शुभ उत्सव आज है!'
                        : 'Auspicious Celebration Today!'
                      : tLabel(guestLang, 'post_celebration_badge')}
                  </div>
                )}
              </div>
            </section>
          </CanvasInteractiveElement>
        );

      case 'schedule': {
        const eventsList = demoData.events || [];
        return (
          <section
            id="sec-schedule"
            key="schedule"
            className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 ${modalSectionPad} ${modalSectionBorder} ${modalSectionAnim}`}
            style={{ borderColor }}
          >
            <div className="mb-6">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider" style={{ color: primaryColor }}>
                <Calendar className="w-3.5 h-3.5" />
                <span>{tLabel(guestLang, 'section_schedule_kicker')}</span>
              </div>
              <h2 className={`${headingFontClass} text-3xl font-bold mt-1`}>
                {customHeading ||
                  (guestLang === 'hi'
                    ? tLabel(guestLang, 'section_schedule_title')
                    : activeProfile.slug === 'wedding'
                    ? 'Wedding Festivities'
                    : `${activeProfile.shortTag} Itinerary`)}
              </h2>
              {customSubtitle && <p className="text-xs opacity-75 mt-1">{customSubtitle}</p>}
            </div>
            {eventsList.length === 0 ? (
              <div className="p-6 sm:p-8 rounded-2xl border text-center space-y-2" style={cardVariantStyle}>
                <Calendar className="w-6 h-6 mx-auto opacity-75" style={{ color: primaryColor }} />
                <h3 className={`${headingFontClass} text-xl font-bold`}>
                  Itinerary Details Coming Soon
                </h3>
                <p className="text-xs sm:text-sm opacity-75 max-w-md mx-auto">
                  The hosts are finalising ceremony timings and celebration functions. Please check back shortly.
                </p>
              </div>
            ) : (
              <div
                className={`grid gap-5 ${
                  isCompactPreview
                    ? 'grid-cols-1'
                    : isTabletPreview
                    ? 'grid-cols-2'
                    : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
                }`}
              >
                {eventsList.map((evt, index) => (
                  <div key={evt.id} className="p-5 rounded-xl border space-y-2" style={cardVariantStyle}>
                    <div className="text-xs font-semibold tabular-nums" style={{ color: primaryColor }}>
                      {String(index + 1).padStart(2, '0')}. {evt.date} · {evt.time}
                    </div>
                    <h3 className={`${headingFontClass} text-xl font-bold`}>{evt.title}</h3>
                    <p className="text-xs opacity-75 leading-relaxed">{evt.description}</p>
                    <div className="pt-2 border-t flex flex-wrap items-center gap-x-3 gap-y-1 text-xs opacity-75" style={{ borderColor }}>
                      {!privacy.hideVenue && (
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" style={{ color: accentColor }} />
                          {evt.venue}
                        </span>
                      )}
                      {evt.dressCode && <span>Attire: {evt.dressCode}</span>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        );
      }

      case 'story': {
        const hasStoryText = Boolean(demoData.storyExcerpt?.trim() || demoData.fullStory?.trim());
        const milestonesList = demoData.milestones || [];
        const storyHeadingStyle = resolveCreativeTextStyleProps(
          resolvedConfig.creativeStudio,
          'storyHeading',
          isStudioPreview ? studioViewport : undefined
        );
        const storyExcerptStyle = resolveCreativeTextStyleProps(
          resolvedConfig.creativeStudio,
          'storyExcerpt',
          isStudioPreview ? studioViewport : undefined
        );
        const fullStoryStyle = resolveCreativeTextStyleProps(
          resolvedConfig.creativeStudio,
          'fullStory',
          isStudioPreview ? studioViewport : undefined
        );
        return (
          <section
            id="sec-story"
            key="story"
            data-creative-element="section:story"
            onClick={() => {
              if (isCreativeCanvas) {
                onSelectCreativeElement?.({
                  kind: 'section',
                  elementId: 'section:story',
                  sectionId: 'story',
                  label: 'Our Story Section',
                });
              }
            }}
            className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 ${modalSectionPad} ${modalSectionBorder} ${modalSectionAnim} ${creativeSectionStyle.className} ${
              isCreativeCanvas && selectedCreativeElementId === 'section:story'
                ? 'ring-2 ring-inset ring-[#782F40]'
                : ''
            }`}
            style={{ borderColor, ...creativeSectionStyle.style }}
          >
            {!hasStoryText && milestonesList.length === 0 ? (
              <div className="p-6 sm:p-8 rounded-2xl border text-center space-y-2" style={cardVariantStyle}>
                <BookOpen className="w-6 h-6 mx-auto opacity-75" style={{ color: primaryColor }} />
                <h2 className={`${headingFontClass} text-2xl font-bold`}>
                  {customHeading || activeProfile.storyHeading}
                </h2>
                <p className="text-xs sm:text-sm opacity-75 max-w-md mx-auto">
                  Heartfelt moments and family story chapters from {demoData.coupleNames} will appear here shortly.
                </p>
              </div>
            ) : (
              <div className={`grid gap-10 items-start ${isCompactPreview || isTabletPreview ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12'}`}>
                <div className={isCompactPreview || isTabletPreview ? 'space-y-4' : 'lg:col-span-7 space-y-4'}>
                  <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: primaryColor }}>
                    {activeProfile.storyKicker}
                  </div>
                  <h2
                    data-creative-element="text:storyHeading"
                    onClick={(e) => {
                      if (!isCreativeCanvas) return;
                      e.stopPropagation();
                      onSelectCreativeElement?.({
                        kind: 'text',
                        elementId: 'text:storyHeading',
                        textFieldKey: 'storyHeading',
                        sectionId: 'story',
                        label: 'Story Section Heading',
                      });
                    }}
                    className={`${storyHeadingStyle.className || headingFontClass} text-3xl sm:text-4xl font-bold ${
                      isCreativeCanvas
                        ? `cursor-pointer rounded-lg px-1 transition-all ${
                            selectedCreativeElementId === 'text:storyHeading'
                              ? 'ring-2 ring-[#782F40]'
                              : 'hover:ring-1 hover:ring-[#B89A5E]'
                          }`
                        : ''
                    }`}
                    style={storyHeadingStyle.style}
                  >
                    {customHeading || activeProfile.storyHeading}
                  </h2>
                  {demoData.storyExcerpt && (
                    isCreativeCanvas && inlineCanvasField === 'storyExcerpt' ? (
                      <input
                        type="text"
                        value={demoData.storyExcerpt}
                        onChange={(e) => onInlineTextUpdate?.('storyExcerpt', e.target.value)}
                        onBlur={() => setInlineCanvasField(null)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === 'Escape') setInlineCanvasField(null);
                        }}
                        autoFocus
                        className="w-full px-3 py-1.5 rounded-lg border-2 border-[#782F40] bg-white text-[#1C1412] text-lg italic"
                      />
                    ) : (
                      <p
                        data-creative-element="text:storyExcerpt"
                        onClick={(e) => {
                          if (!isCreativeCanvas) return;
                          e.stopPropagation();
                          onSelectCreativeElement?.({
                            kind: 'text',
                            elementId: 'text:storyExcerpt',
                            textFieldKey: 'storyExcerpt',
                            sectionId: 'story',
                            label: 'Story Highlight Quote',
                          });
                        }}
                        onDoubleClick={(e) => {
                          if (!isCreativeCanvas || !onInlineTextUpdate) return;
                          e.stopPropagation();
                          setInlineCanvasField('storyExcerpt');
                        }}
                        className={`${storyExcerptStyle.className || 'font-serif-luxury italic'} text-xl sm:text-2xl ${
                          isCreativeCanvas
                            ? `cursor-pointer rounded-lg px-1 transition-all ${
                                selectedCreativeElementId === 'text:storyExcerpt'
                                  ? 'ring-2 ring-[#782F40]'
                                  : 'hover:ring-1 hover:ring-[#B89A5E]'
                              }`
                            : ''
                        }`}
                        style={{ color: primaryColor, ...storyExcerptStyle.style }}
                      >
                        “{demoData.storyExcerpt}”
                      </p>
                    )
                  )}
                  {(demoData.fullStory || demoData.storyExcerpt) && (
                    isCreativeCanvas && inlineCanvasField === 'fullStory' ? (
                      <textarea
                        rows={4}
                        value={demoData.fullStory || demoData.storyExcerpt}
                        onChange={(e) => onInlineTextUpdate?.('fullStory', e.target.value)}
                        onBlur={() => setInlineCanvasField(null)}
                        autoFocus
                        className="w-full px-3 py-2 rounded-lg border-2 border-[#782F40] bg-white text-[#1C1412] text-sm"
                      />
                    ) : (
                      <p
                        data-creative-element="text:fullStory"
                        onClick={(e) => {
                          if (!isCreativeCanvas) return;
                          e.stopPropagation();
                          onSelectCreativeElement?.({
                            kind: 'text',
                            elementId: 'text:fullStory',
                            textFieldKey: 'fullStory',
                            sectionId: 'story',
                            label: 'Full Story Paragraph',
                          });
                        }}
                        onDoubleClick={(e) => {
                          if (!isCreativeCanvas || !onInlineTextUpdate) return;
                          e.stopPropagation();
                          setInlineCanvasField('fullStory');
                        }}
                        className={`text-sm sm:text-base opacity-80 leading-relaxed ${fullStoryStyle.className} ${
                          isCreativeCanvas
                            ? `cursor-pointer rounded-lg px-1 transition-all ${
                                selectedCreativeElementId === 'text:fullStory'
                                  ? 'ring-2 ring-[#782F40]'
                                  : 'hover:ring-1 hover:ring-[#B89A5E]'
                              }`
                            : ''
                        }`}
                        style={fullStoryStyle.style}
                      >
                        {demoData.fullStory || demoData.storyExcerpt}
                      </p>
                    )
                  )}
                </div>
                {resolvedConfig.sectionVisibility.milestones && milestonesList.length > 0 && (
                  <div className="lg:col-span-5 p-6 rounded-2xl border space-y-4" style={cardVariantStyle}>
                    <h3 className={`${headingFontClass} text-2xl font-bold`}>
                      {activeProfile.milestonesHeading}
                    </h3>
                    <div className="space-y-4">
                      {milestonesList.map((ms) => (
                        <div key={ms.id} className="pb-3.5 border-b last:border-b-0 last:pb-0 space-y-1" style={{ borderColor }}>
                          <div className="text-xs font-bold tabular-nums" style={{ color: primaryColor }}>
                            {ms.year}
                          </div>
                          <div className="text-sm font-semibold">{ms.title}</div>
                          <p className="text-xs opacity-75 leading-relaxed">{ms.description}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        );
      }

      case 'gallery': {
        const galleryItems = demoData.gallery || [];
        if (galleryItems.length === 0 && !inModal) return null;
        return (
          <section
            id="sec-gallery"
            key="gallery"
            className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 ${modalSectionPad} ${modalSectionBorder} ${modalSectionAnim}`}
            style={{ borderColor }}
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: primaryColor }}>
                  Celebration Highlights
                </p>
                <h2 className={`${headingFontClass} text-3xl sm:text-4xl font-bold mt-1`}>
                  {customHeading || 'Photo Gallery'}
                </h2>
              </div>
              {galleryItems.length > 0 && (
                <span className="text-xs opacity-70">Click any photograph for fullscreen view</span>
              )}
            </div>
            {galleryItems.length === 0 ? (
              <div className="p-6 sm:p-8 rounded-2xl border text-center space-y-2" style={cardVariantStyle}>
                <Camera className="w-6 h-6 mx-auto opacity-75" style={{ color: primaryColor }} />
                <h3 className={`${headingFontClass} text-xl font-bold`}>
                  Photo Gallery Being Curated
                </h3>
                <p className="text-xs sm:text-sm opacity-75 max-w-md mx-auto">
                  No celebration photographs have been added yet. Add portraits in Website Studio → Photo Gallery.
                </p>
              </div>
            ) : (
              <div
                className={`grid gap-5 ${
                  isCompactPreview
                    ? 'grid-cols-1'
                    : isTabletPreview
                    ? 'grid-cols-2'
                    : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
                }`}
              >
                {galleryItems.map((photo) => (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => setLightboxPhoto(photo)}
                    className="group rounded-2xl border overflow-hidden text-left cursor-pointer transition-all"
                    style={cardVariantStyle}
                  >
                    <div className="relative aspect-4/3 overflow-hidden">
                      <OptimizedPicture
                        src={photo.url}
                        alt={photo.caption}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        loading="lazy"
                      />
                      <div className="absolute top-2.5 right-2.5 p-1.5 rounded-lg bg-black/50 text-white opacity-0 group-hover:opacity-100 transition-opacity">
                        <Maximize2 className="w-3.5 h-3.5" />
                      </div>
                    </div>
                    <div className="p-3.5 space-y-0.5">
                      <div className="text-[11px] font-semibold" style={{ color: primaryColor }}>
                        {photo.eventTag}
                      </div>
                      <div className="text-xs font-medium truncate">{photo.caption}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>
        );
      }

      case 'venue':
        return (
          <section
            id="sec-venue"
            key="venue"
            className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 ${modalSectionPad} ${modalSectionBorder} ${modalSectionAnim}`}
            style={{ borderColor }}
          >
            <div className="rounded-2xl border p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6" style={cardVariantStyle}>
              <div className="space-y-2">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider" style={{ color: primaryColor }}>
                  <Navigation className="w-3.5 h-3.5" />
                  <span>{customHeading || tLabel(guestLang, 'section_venue_title')}</span>
                </div>
                <h3 className={`${headingFontClass} text-2xl sm:text-3xl font-bold`}>
                  {privacy.hideVenue
                    ? `${demoData.city || 'Private Location'} (Private Family Venue)`
                    : [demoData.venue, demoData.city].filter(Boolean).join(', ') || 'Venue Details Being Finalised'}
                </h3>
                <p className="text-xs sm:text-sm opacity-80 max-w-2xl">
                  {privacy.hideVenue
                    ? 'Exact venue address is shared privately inside personalised family RSVP invitations.'
                    : resolvedConfig.venueDirectionsNote}
                </p>
              </div>
              {!privacy.hideVenue && (demoData.venue || demoData.city || resolvedConfig.venueMapQuery) && (
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    resolvedConfig.venueMapQuery || `${demoData.venue}, ${demoData.city}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`px-5 py-2.5 text-white text-xs font-semibold inline-flex items-center gap-2 shrink-0 ${buttonRadiusClass}`}
                  style={{ backgroundColor: primaryColor }}
                >
                  <MapPin className="w-4 h-4" style={{ color: accentColor }} />
                  <span>Open Venue in Maps</span>
                </a>
              )}
            </div>
          </section>
        );

      case 'rsvp':
        return (
          <section
            id="sec-rsvp"
            key="rsvp"
            className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 ${modalSectionPad} ${modalSectionBorder} ${modalSectionAnim}`}
            style={{ borderColor }}
          >
            <div className="rounded-2xl border p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6" style={cardVariantStyle}>
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider" style={{ color: primaryColor }}>
                  <Users className="w-3.5 h-3.5" />
                  <span>{tLabel(guestLang, 'section_rsvp_kicker')}</span>
                </div>
                <h3 className={`${headingFontClass} text-2xl sm:text-3xl font-bold`}>
                  {customHeading ||
                    resolvedConfig.rsvpSectionTitle ||
                    tLabel(guestLang, 'section_rsvp_title')}
                </h3>
                <p className="text-xs sm:text-sm opacity-80 max-w-2xl">
                  {isPostCelebrationRsvpClosed
                    ? tLabel(guestLang, 'post_celebration_rsvp_closed')
                    : customSubtitle ||
                      'Each invited family receives a private `/rsvp/:token` invitation link from the hosts with their designated ceremonies and party size.'}
                </p>
              </div>
              <div className="px-4 py-2.5 rounded-xl border text-xs font-semibold shrink-0" style={{ borderColor: accentColor, backgroundColor: canvasBg }}>
                {isPostCelebrationRsvpClosed
                  ? tLabel(guestLang, 'post_celebration_rsvp_closed')
                  : resolvedConfig.rsvpButtonLabel || 'Private /rsvp/:token Invite Enabled'}
              </div>
            </div>
          </section>
        );

      case 'direct_shagun':
        if (isPostCelebrationGiftingClosed) {
          return (
            <section
              id="sec-direct_shagun"
              key="direct_shagun"
              className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 ${modalSectionPad} ${modalSectionBorder} ${modalSectionAnim}`}
              style={{ borderColor }}
            >
              <div className="p-5 rounded-2xl border text-center text-xs font-semibold" style={cardVariantStyle}>
                {tLabel(guestLang, 'post_celebration_gifting_closed')}
              </div>
            </section>
          );
        }
        return (
          <section
            id="sec-direct_shagun"
            key="direct_shagun"
            className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 ${modalSectionPad} ${modalSectionBorder} ${modalSectionAnim}`}
            style={{ borderColor }}
          >
            {isPaymentBlocked ? (
              <div className="p-6 rounded-2xl border-2 border-red-300 bg-red-50 flex flex-col md:flex-row md:items-center justify-between gap-4 text-red-950">
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-red-800">
                    <Lock className="w-4 h-4" />
                    <span>
                      {secureQrStatus === 'error'
                        ? 'Payment Security Verification Unavailable (Fail-Closed)'
                        : isGiftingFrozen
                        ? 'Direct UPI Gifting & Wishlist Contributions Frozen (Secure QR Lock)'
                        : 'Direct UPI Gifting Verification Required'}
                    </span>
                  </div>
                  <h3 className="font-serif-luxury text-2xl font-bold text-red-950">
                    Digital Shagun &amp; Wishlist Payments Temporarily Paused
                  </h3>
                  <p className="text-xs sm:text-sm text-red-900/90 max-w-2xl">
                    {secureQrStatus === 'error'
                      ? 'Unable to verify the latest payment security status with the server. Cached UPI QR codes are never served.'
                      : secureQrState?.freezeReason ||
                        'Recipient UPI QR code is hidden and monetary contributions are paused during a security freeze or cooling period.'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {secureQrStatus === 'error' && !isStudioPreview && (
                    <button
                      type="button"
                      onClick={() => void refreshSecureQrState(weddingIdKey)}
                      className="px-3.5 py-2 rounded-xl bg-red-800 hover:bg-red-900 text-white text-xs font-semibold cursor-pointer"
                    >
                      Retry Verification
                    </button>
                  )}
                  <div className="px-4 py-2.5 rounded-xl bg-white border border-red-300 text-xs font-bold text-red-800 inline-flex items-center gap-2 shrink-0">
                    <Lock className="w-4 h-4" />
                    <span>UPI QR Hidden &amp; Gifting Paused</span>
                  </div>
                </div>
              </div>
            ) : (
              <div
                className="p-6 rounded-2xl border-2 flex flex-col md:flex-row md:items-center justify-between gap-6"
                style={{
                  backgroundColor: activeTheme.surfaceBg,
                  borderColor: accentColor,
                }}
              >
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider" style={{ color: primaryColor }}>
                    <QrCode className="w-4 h-4" />
                    <span>{tLabel(guestLang, 'section_gifting_kicker')}</span>
                  </div>
                  <h3 className={`${headingFontClass} text-2xl font-bold`}>
                    {customHeading || tLabel(guestLang, 'section_gifting_title')}
                  </h3>
                  <p className="text-xs sm:text-sm opacity-80 max-w-2xl">
                    Scan {demoData.coupleNames}’s direct UPI QR code (<code>{demoUpiId}</code>) to send any auspicious Shagun amount with zero platform commission.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  {PRESET_SHAGUN_AMOUNTS.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => openContributionSimulator(null, amt, true)}
                      className={`px-3 py-2 border text-xs font-semibold cursor-pointer tabular-nums hover:opacity-90 ${buttonRadiusClass}`}
                      style={{ borderColor, backgroundColor: canvasBg }}
                    >
                      ₹{formatInr(amt)}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => openContributionSimulator(null, 2101, true)}
                    className={`px-5 py-2.5 text-xs sm:text-sm font-semibold text-white cursor-pointer flex items-center gap-2 shadow-xs ${buttonRadiusClass}`}
                    style={{ backgroundColor: primaryColor }}
                  >
                    <QrCode className="w-4 h-4" style={{ color: accentColor }} />
                    <span>{tLabel(guestLang, 'hero_SendShagun')}</span>
                  </button>
                </div>
              </div>
            )}
          </section>
        );

      case 'wishlist': {
        if (!bypassEnabledCheck && !orderedEnabledSections.some((s) => s.id === 'wishlist')) return null;
        const wishlistAppearance = normalizeWishlistAppearanceConfig(
          resolvedConfig.wishlistAppearance,
          customHeading,
          customSubtitle
        );
        const resolvedWishlistHeading = resolveWishlistSectionHeadingText(
          wishlistAppearance,
          guestLang
        );
        const resolvedSupportingMessage = wishlistAppearance.showSupportingMessage
          ? wishlistAppearance.supportingMessage || 'Your presence is our greatest gift.'
          : '';
        const visibleWishes = showAllWishes
          ? activeWishlist
          : activeWishlist.slice(0, wishlistAppearance.initialVisibleCount);
        const hasMoreWishes =
          activeWishlist.length > wishlistAppearance.initialVisibleCount;

        const aspectRatioClass =
          wishlistAppearance.style === 'gallery'
            ? wishlistAppearance.cardImageAspectRatio === '1:1'
              ? 'aspect-square'
              : 'aspect-3/4'
            : wishlistAppearance.cardImageAspectRatio === '1:1'
            ? 'aspect-square'
            : wishlistAppearance.cardImageAspectRatio === '3:4'
            ? 'aspect-3/4'
            : 'aspect-4/3';

        const gridColsClass = isCompactPreview
          ? 'grid-cols-2 gap-3.5'
          : activeWishlist.length <= 2
          ? 'grid-cols-2 max-w-2xl mx-auto gap-4 sm:gap-6'
          : activeWishlist.length === 3
          ? 'grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6'
          : 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6';

        return (
          <section
            id="sec-wishlist-inner"
            key="wishlist"
            data-testid="public-wishlist-section"
            data-wishlist-style={wishlistAppearance.style}
            className={`${
              effectiveWebsiteLayout === 'premium-tab-grid'
                ? 'max-w-5xl mx-auto px-4 sm:px-6'
                : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-b'
            } ${sectionPadClass} ${animationEntranceClass}`}
            style={effectiveWebsiteLayout === 'premium-tab-grid' ? undefined : { borderColor }}
          >
            {/* Section 7: Elegant Wishlist Section Heading with Theme-Matching Decorative Divider */}
            <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-10 space-y-2.5">
              <div className="flex justify-center">
                <HeroDecorativeDivider
                  dividerId={resolvedConfig.heroDividerId || 'lotus-crest'}
                  primaryColor={primaryColor}
                  accentColor={accentColor}
                  animated={Boolean(resolvedConfig.heroAnimatedDivider)}
                  className="w-36 sm:w-44 h-6"
                />
              </div>
              <h2
                className={`${headingFontClass} text-2xl sm:text-4xl font-bold tracking-tight`}
                style={{ color: primaryColor }}
              >
                {resolvedWishlistHeading}
              </h2>
              {resolvedSupportingMessage && (
                <p className="text-xs sm:text-sm opacity-75 leading-relaxed max-w-lg mx-auto">
                  {resolvedSupportingMessage}
                </p>
              )}
            </div>

            {!directShagunSectionRendered && isPaymentBlocked && !isStudioPreview && (
              <div className="mb-8 p-4 rounded-2xl border border-red-300 bg-red-50/90 text-red-950 text-xs font-medium flex items-center justify-center gap-2.5 text-center">
                <Lock className="w-4 h-4 text-red-700 shrink-0" />
                <span>
                  Online contributions are currently paused ({secureQrState?.freezeReason || 'Secure QR Lock Active'}). You may still browse wishes below.
                </span>
              </div>
            )}

            {/* Section 8, 9, 11, 13: Minimal Wishlist Cards on the Main Website */}
            <div className={`grid ${gridColsClass}`} data-testid="wishlist-cards-grid">
              {visibleWishes.map((goal) => {
                const isFulfilled =
                  Boolean(goal.isFulfilled) ||
                  (goal.targetAmount > 0 && goal.raisedAmount >= goal.targetAmount);
                const hideTarget =
                  privacy.hideTargetAmounts ||
                  Boolean(goal.hideTargetPublicly) ||
                  !wishlistAppearance.showTargetAmountOnCards ||
                  wishlistAppearance.style === 'minimal';
                const buttonLabel =
                  wishlistAppearance.viewWishButtonLabel?.trim() || 'View Wish';
                const fulfilledLabel =
                  wishlistAppearance.fulfilledStatusLabel || 'Wish Fulfilled';

                if (wishlistAppearance.style === 'gallery') {
                  return (
                    <article
                      key={goal.id}
                      data-testid={`wishlist-card-${goal.id}`}
                      onClick={() => openContributionSimulator(goal, undefined, false)}
                      className="group rounded-2xl border overflow-hidden flex flex-col justify-between transition-all duration-300 hover:-translate-y-0.5 cursor-pointer"
                      style={{
                        ...cardVariantStyle,
                        borderColor,
                      }}
                    >
                      <div
                        className={`relative ${aspectRatioClass} w-full overflow-hidden border-b`}
                        style={{ borderColor }}
                      >
                        <OptimizedPicture
                          src={goal.image}
                          alt={goal.title}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>
                      <div className="p-3.5 sm:p-4 flex flex-col justify-between flex-1 gap-2.5 text-center">
                        <div className="space-y-1">
                          <h3
                            className={`${headingFontClass} text-base sm:text-lg font-bold leading-snug line-clamp-2`}
                          >
                            {goal.title}
                          </h3>
                          {isFulfilled ? (
                            <p
                              className="text-[11px] font-medium tracking-wide opacity-75"
                              style={{ color: primaryColor }}
                            >
                              {fulfilledLabel}
                            </p>
                          ) : (
                            !hideTarget &&
                            goal.targetAmount > 0 && (
                              <p className="text-xs font-medium opacity-70 tabular-nums">
                                ₹{formatInr(goal.targetAmount)}
                              </p>
                            )
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void openContributionSimulator(goal, undefined, false);
                          }}
                          className={`w-full py-2 px-3 border text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${buttonRadiusClass}`}
                          style={{
                            borderColor,
                            color: primaryColor,
                            backgroundColor: 'transparent',
                          }}
                        >
                          <span>{buttonLabel}</span>
                          <ChevronRight className="w-3.5 h-3.5 opacity-75" />
                        </button>
                      </div>
                    </article>
                  );
                }

                return (
                  <article
                    key={goal.id}
                    data-testid={`wishlist-card-${goal.id}`}
                    className="group rounded-2xl border overflow-hidden flex flex-col justify-between transition-all duration-300 hover:-translate-y-0.5"
                    style={{
                      ...cardVariantStyle,
                      borderColor,
                    }}
                  >
                    <div
                      onClick={() => openContributionSimulator(goal, undefined, false)}
                      className={`relative ${aspectRatioClass} w-full overflow-hidden border-b cursor-pointer`}
                      style={{ borderColor }}
                    >
                      <OptimizedPicture
                        src={goal.image}
                        alt={goal.title}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>

                    <div className="p-3.5 sm:p-5 flex flex-col justify-between flex-1 gap-3 text-center">
                      <div className="space-y-1">
                        <h3
                          className={`${headingFontClass} text-base sm:text-xl font-bold leading-snug line-clamp-2`}
                        >
                          {goal.title}
                        </h3>
                        {isFulfilled ? (
                          <p
                            className="text-xs font-medium tracking-wide opacity-80"
                            style={{ color: primaryColor }}
                          >
                            {fulfilledLabel}
                          </p>
                        ) : (
                          !hideTarget &&
                          goal.targetAmount > 0 && (
                            <p className="text-xs sm:text-sm font-medium opacity-75 tabular-nums">
                              ₹{formatInr(goal.targetAmount)}
                            </p>
                          )
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => openContributionSimulator(goal, undefined, false)}
                        className={`w-full py-2 sm:py-2.5 px-3.5 border text-xs font-semibold transition-all hover:opacity-90 inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${buttonRadiusClass}`}
                        style={{
                          borderColor: primaryColor,
                          color: primaryColor,
                          backgroundColor: 'transparent',
                        }}
                      >
                        <span>{buttonLabel}</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Section 12: Handling Large Wishlists */}
            {hasMoreWishes && (
              <div className="mt-8 text-center">
                <button
                  type="button"
                  data-testid="toggle-view-all-wishes"
                  onClick={() => setShowAllWishes((prev) => !prev)}
                  className={`inline-flex items-center gap-2 px-6 py-2.5 border text-xs sm:text-sm font-semibold transition-all hover:opacity-90 cursor-pointer whitespace-nowrap ${buttonRadiusClass}`}
                  style={{
                    borderColor: primaryColor,
                    color: primaryColor,
                    backgroundColor: activeTheme.surfaceBg,
                  }}
                >
                  <span>
                    {showAllWishes
                      ? 'Show Fewer Wishes'
                      : `View All Wishes (${activeWishlist.length})`}
                  </span>
                </button>
              </div>
            )}
          </section>
        );
      }

      case 'guestbook':
        return (
          <section
            id="sec-guestbook"
            key="guestbook"
            className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 ${sectionPadClass} border-b ${animationEntranceClass}`}
            style={{ borderColor }}
          >
            <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: primaryColor }}>
                  {tLabel(guestLang, 'section_guestbook_kicker')}
                </p>
                <h2 className={`${headingFontClass} text-3xl font-bold mt-1`}>
                  {customHeading || tLabel(guestLang, 'section_guestbook_title')}
                </h2>
                <p className="text-[11px] opacity-70 mt-1">
                  {tLabel(guestLang, 'section_guestbook_moderation_notice')}
                </p>
              </div>
              {platformSettings.guestbookEnabled !== false && !privacy.disableGuestbook && (
                <button
                  type="button"
                  onClick={() => {
                    setWishErrorMsg(null);
                    setGuestbookModalOpen(true);
                  }}
                  className={`px-4 py-2.5 text-white text-xs font-semibold transition-opacity hover:opacity-95 cursor-pointer inline-flex items-center gap-2 ${buttonRadiusClass}`}
                  style={{ backgroundColor: primaryColor }}
                >
                  <MessageSquareHeart className="w-4 h-4" style={{ color: accentColor }} />
                  <span>{tLabel(guestLang, 'section_guestbook_write_btn')}</span>
                </button>
              )}
            </div>
            {approvedGuestbookEntries.length === 0 && demoData.recentBlessings.length === 0 ? (
              <div className="p-6 sm:p-8 rounded-2xl border text-center space-y-2" style={cardVariantStyle}>
                <MessageSquareHeart className="w-6 h-6 mx-auto opacity-75" style={{ color: primaryColor }} />
                <h3 className={`${headingFontClass} text-xl font-bold`}>
                  Digital Guestbook Is Open
                </h3>
                <p className="text-xs sm:text-sm opacity-75 max-w-md mx-auto">
                  No public wishes posted yet. Be the first to send a warm blessing for {demoData.coupleNames}.
                </p>
              </div>
            ) : (
              <div
                className={`grid gap-4 ${
                  isCompactPreview ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'
                }`}
              >
                {approvedGuestbookEntries.map((entry) => (
                  <div key={entry.id} className="p-5 rounded-xl border space-y-2.5" style={cardVariantStyle}>
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold">
                          {privacy.hideContributorNamesPublicly ? 'Loved One & Well-Wisher' : entry.guestName}
                        </h3>
                        <div className="text-xs opacity-60">{entry.relation}</div>
                      </div>
                      <span className="text-[11px] opacity-60">{entry.displayDate}</span>
                    </div>
                    <p className="font-serif-luxury italic text-base sm:text-lg leading-relaxed opacity-90">
                      “{entry.message}”
                    </p>
                  </div>
                ))}
                {demoData.recentBlessings.map((b) => (
                  <div key={b.id} className="p-5 rounded-xl border space-y-2.5" style={cardVariantStyle}>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold">
                          {b.isAnonymous || privacy.hideContributorNamesPublicly
                            ? 'Anonymous Well-Wisher'
                            : b.guestName}
                        </h3>
                        <div className="text-xs opacity-65">
                          {b.relation} · Blessed <strong>{b.goalTitle}</strong>
                        </div>
                      </div>
                      {!privacy.hideTargetAmounts && (
                        <div className="text-right tabular-nums">
                          <div className="text-xs font-bold" style={{ color: primaryColor }}>
                            ₹{formatInr(b.giftAmount)} Shagun
                          </div>
                          <div className="text-[10px] opacity-55">{b.timestamp}</div>
                        </div>
                      )}
                    </div>
                    <p className="font-serif-luxury italic text-base sm:text-lg leading-relaxed opacity-90">
                      “{b.message}”
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        );

      case 'memories': {
        return (
          <section
            id="sec-memories"
            key="memories"
            className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 ${modalSectionPad} ${modalSectionBorder} ${modalSectionAnim}`}
            style={{ borderColor }}
          >
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider" style={{ color: primaryColor }}>
                  <BookOpen className="w-4 h-4" />
                  <span>{tLabel(guestLang, 'section_memories_kicker')}</span>
                </div>
                <h2 className={`${headingFontClass} text-3xl sm:text-4xl font-bold mt-1`}>
                  {customHeading || tLabel(guestLang, 'section_memories_title')}
                </h2>
                <p className="text-xs sm:text-sm opacity-75 mt-1">
                  {customSubtitle || tLabel(guestLang, 'section_memories_moderation_notice')}
                </p>
                {guestMemoriesPermission.isChildCelebrationDefaultOff &&
                  !guestMemoriesPermission.allowed && (
                    <p className="text-[11px] font-semibold mt-1" style={{ color: primaryColor }}>
                      {tLabel(guestLang, 'section_memories_child_disabled')}
                    </p>
                  )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Sort memories order"
                  value={memoriesSortOrder}
                  onChange={(e) =>
                    setMemoriesSortOrder(e.target.value === 'oldest' ? 'oldest' : 'newest')
                  }
                  className="px-2.5 py-1.5 rounded-lg border text-xs bg-white/80 text-[#1C1412]"
                  style={{ borderColor }}
                >
                  <option value="newest">Newest First</option>
                  <option value="oldest">Chronological (Oldest First)</option>
                </select>

                <button
                  type="button"
                  onClick={() =>
                    setMemoriesLayoutView((v) => (v === 'grid' ? 'chronological' : 'grid'))
                  }
                  className="px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer"
                  style={{ borderColor, backgroundColor: canvasBg }}
                >
                  {memoriesLayoutView === 'grid' ? 'Timeline View' : 'Grid View'}
                </button>

                {guestMemoriesPermission.allowed && (
                  <button
                    type="button"
                    onClick={() => {
                      setMemErrorMsg(null);
                      setMemSuccessNotice(null);
                      setMemoryModalOpen(true);
                    }}
                    className={`px-4 py-2 text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 ${buttonRadiusClass}`}
                    style={{ backgroundColor: primaryColor }}
                  >
                    <Sparkles className="w-3.5 h-3.5" style={{ color: accentColor }} />
                    <span>{tLabel(guestLang, 'section_memories_contribute_btn')}</span>
                  </button>
                )}
              </div>
            </div>

            {approvedMemoriesList.length === 0 && approvedGuestbookEntries.length === 0 ? (
              <div className="p-6 sm:p-8 rounded-2xl border text-center space-y-2" style={cardVariantStyle}>
                <BookOpen className="w-6 h-6 mx-auto opacity-75" style={{ color: primaryColor }} />
                <h3 className={`${headingFontClass} text-xl font-bold`}>
                  Memories Book Awaits Its First Keepsake
                </h3>
                <p className="text-xs sm:text-sm opacity-75 max-w-md mx-auto">
                  Approved family photographs and heartfelt keepsake notes for {demoData.coupleNames} will appear here.
                </p>
              </div>
            ) : memoriesLayoutView === 'chronological' ? (
              <div className="space-y-4 max-w-4xl">
                {approvedMemoriesList.map((mem, idx) => (
                  <article
                    key={mem.id}
                    className="rounded-2xl border p-5 flex flex-col sm:flex-row gap-5 items-start"
                    style={cardVariantStyle}
                  >
                    {mem.photoUrl && (
                      <div className="w-full sm:w-48 aspect-4/3 rounded-xl overflow-hidden border shrink-0" style={{ borderColor }}>
                        <OptimizedPicture src={mem.photoUrl} alt={mem.title} className="w-full h-full object-cover" />
                      </div>
                    )}
                    <div className="space-y-1.5 flex-1">
                      <div className="text-[11px] font-semibold tabular-nums" style={{ color: primaryColor }}>
                        #{idx + 1} · {mem.authorRelation} · {mem.createdAtDisplay}
                      </div>
                      <h3 className={`${headingFontClass} text-xl font-bold`}>{mem.title}</h3>
                      <p className="text-xs sm:text-sm opacity-80 leading-relaxed">“{mem.message}”</p>
                      <div className="text-xs font-semibold pt-1">— {mem.authorName}</div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div
                className={`grid gap-5 ${
                  isCompactPreview
                    ? 'grid-cols-1'
                    : isTabletPreview
                    ? 'grid-cols-2'
                    : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
                }`}
              >
                {approvedMemoriesList.map((mem) => (
                  <article key={mem.id} className="rounded-2xl border overflow-hidden flex flex-col" style={cardVariantStyle}>
                    {mem.photoUrl && (
                      <div className="aspect-4/3 overflow-hidden border-b" style={{ borderColor }}>
                        <OptimizedPicture src={mem.photoUrl} alt={mem.title} className="w-full h-full object-cover" />
                      </div>
                    )}
                    <div className="p-5 space-y-2 flex-1">
                      <div className="text-[11px] font-semibold" style={{ color: primaryColor }}>
                        {mem.authorRelation} · {mem.createdAtDisplay}
                      </div>
                      <h3 className={`${headingFontClass} text-xl font-bold`}>{mem.title}</h3>
                      <p className="text-xs sm:text-sm opacity-80 leading-relaxed">“{mem.message}”</p>
                      <div className="text-xs font-semibold pt-1">— {mem.authorName}</div>
                    </div>
                  </article>
                ))}
                {approvedMemoriesList.length === 0 &&
                  approvedGuestbookEntries.slice(0, 3).map((wish) => (
                    <article key={`mem_wish_${wish.id}`} className="p-5 rounded-2xl border space-y-2" style={cardVariantStyle}>
                      <div className="text-[11px] font-semibold" style={{ color: primaryColor }}>
                        Keepsake Blessing · {wish.displayDate}
                      </div>
                      <h3 className={`${headingFontClass} text-xl font-bold`}>
                        {privacy.hideContributorNamesPublicly ? 'Family Well-Wisher' : wish.guestName}
                      </h3>
                      <p className="text-xs sm:text-sm opacity-80 italic leading-relaxed">“{wish.message}”</p>
                    </article>
                  ))}
              </div>
            )}
          </section>
        );
      }

      case 'digital_invitation': {
        const adapted = getCategoryAdaptedSectionCopy(
          'digital_invitation',
          demoData.celebrationCategory,
          guestLang
        );
        const safeCardIndex =
          matchingPublishedCards.length > 0
            ? Math.min(activeCardPreviewIndex, matchingPublishedCards.length - 1)
            : 0;
        const activeCard = matchingPublishedCards[safeCardIndex] || null;

        return (
          <section
            id="sec-digital_invitation"
            key="digital_invitation"
            className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 ${modalSectionPad} ${modalSectionBorder} ${modalSectionAnim}`}
            style={{ borderColor }}
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
              <div>
                <div
                  className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider"
                  style={{ color: primaryColor }}
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{tLabel(guestLang, 'section_digital_invitation_kicker')}</span>
                </div>
                <h2 className={`${headingFontClass} text-3xl sm:text-4xl font-bold mt-1`}>
                  {customHeading || adapted.title}
                </h2>
                <p className="text-xs sm:text-sm opacity-75 mt-1">
                  {customSubtitle || adapted.subtitle}
                </p>
              </div>
              {activeCard && onOpenWebInvitationCard && (
                <button
                  type="button"
                  onClick={() => onOpenWebInvitationCard(activeCard.cardSlug)}
                  className={`min-h-[44px] px-5 py-2.5 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer shrink-0 ${buttonRadiusClass}`}
                  style={{ backgroundColor: primaryColor }}
                >
                  <ExternalLink className="w-4 h-4" style={{ color: accentColor }} />
                  <span>{tLabel(guestLang, 'tile_digital_invite_open_card')}</span>
                </button>
              )}
            </div>

            {activeCard ? (
              <div
                className="rounded-2xl border p-5 sm:p-8 space-y-6"
                style={cardVariantStyle}
              >
                {matchingPublishedCards.length > 1 && (
                  <div className="flex flex-wrap items-center gap-2">
                    {matchingPublishedCards.map((c, idx) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setActiveCardPreviewIndex(idx)}
                        className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                          idx === safeCardIndex ? 'text-white' : ''
                        }`}
                        style={
                          idx === safeCardIndex
                            ? { backgroundColor: primaryColor, borderColor: primaryColor }
                            : { borderColor, backgroundColor: canvasBg }
                        }
                      >
                        {c.cardTitle || `Invitation Card ${idx + 1}`}
                      </button>
                    ))}
                  </div>
                )}

                <div className={`grid gap-6 items-center ${isCompactPreview ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12'}`}>
                  <div className="lg:col-span-6 flex justify-center">
                    <div className="w-full max-w-md rounded-2xl overflow-hidden border shadow-sm" style={{ borderColor }}>
                      <Suspense
                        fallback={
                          <div className="p-10 text-center text-xs opacity-70">
                            Loading digital invitation card preview...
                          </div>
                        }
                      >
                        <LazyWeddingCardCanvasPreview
                          card={activeCard}
                          compactThumbnailMode={true}
                          disableAnimations={!effectiveAnimationsEnabled}
                          allowBrandingRemoval={entitlements.canRemoveBranding}
                          hideVenuePrivacy={privacy.hideVenue}
                        />
                      </Suspense>
                    </div>
                  </div>
                  <div className="lg:col-span-6 space-y-4">
                    <div className="text-xs font-bold uppercase tracking-wider" style={{ color: primaryColor }}>
                      {activeCard.auspiciousInvocation || activeProfile.shortTag}
                    </div>
                    <h3 className={`${headingFontClass} text-2xl sm:text-3xl font-bold`}>
                      {activeCard.coupleNamesDisplay || demoData.coupleNames}
                    </h3>
                    <p className="text-xs sm:text-sm opacity-80 leading-relaxed">
                      {activeCard.invitationWording || demoData.welcomeNote}
                    </p>
                    <div className="p-4 rounded-xl border text-xs space-y-1.5" style={{ borderColor, backgroundColor: canvasBg }}>
                      <div>
                        <strong>{activeProfile.dateLabel}:</strong>{' '}
                        {activeCard.weddingDate || demoData.weddingDate}
                      </div>
                      {!privacy.hideVenue && (
                        <div>
                          <strong>{activeProfile.venueLabel}:</strong>{' '}
                          {activeCard.weddingVenue || `${demoData.venue}, ${demoData.city}`}
                        </div>
                      )}
                      {activeCard.familyHostLine && (
                        <div>
                          <strong>Hosts:</strong> {activeCard.familyHostLine}
                        </div>
                      )}
                    </div>
                    <div className="text-[11px] opacity-70">
                      {tLabel(guestLang, 'privacy_no_contact_exposed')}
                    </div>
                    {onOpenWebInvitationCard && (
                      <button
                        type="button"
                        onClick={() => onOpenWebInvitationCard(activeCard.cardSlug)}
                        className={`min-h-[44px] px-5 py-2.5 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer ${buttonRadiusClass}`}
                        style={{ backgroundColor: primaryColor }}
                      >
                        <span>{tLabel(guestLang, 'tile_digital_invite_open_card')}</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border p-6 sm:p-8 text-center space-y-3" style={cardVariantStyle}>
                <Sparkles className="w-7 h-7 mx-auto" style={{ color: primaryColor }} />
                <h3 className={`${headingFontClass} text-2xl font-bold`}>
                  {demoData.coupleNames} · {activeProfile.shortTag}
                </h3>
                <p className="text-xs sm:text-sm opacity-80 max-w-xl mx-auto">
                  {tLabel(guestLang, 'tile_digital_invite_empty')}
                </p>
              </div>
            )}
          </section>
        );
      }

      case 'thank_you': {
        const thankYouHeadingStyle = resolveCreativeTextStyleProps(
          resolvedConfig.creativeStudio,
          'thankYouHeading',
          isStudioPreview ? studioViewport : undefined
        );
        const thankYouNoteStyle = resolveCreativeTextStyleProps(
          resolvedConfig.creativeStudio,
          'thankYouNote',
          isStudioPreview ? studioViewport : undefined
        );
        return (
          <section
            id="sec-thank_you"
            key="thank_you"
            data-creative-element="section:thank_you"
            onClick={() => {
              if (isCreativeCanvas) {
                onSelectCreativeElement?.({
                  kind: 'section',
                  elementId: 'section:thank_you',
                  sectionId: 'thank_you',
                  label: 'Thank You Section',
                });
              }
            }}
            className={`max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 ${modalSectionPad} text-center space-y-5 ${modalSectionAnim} ${creativeSectionStyle.className} ${
              isCreativeCanvas && selectedCreativeElementId === 'section:thank_you'
                ? 'ring-2 ring-inset ring-[#782F40]'
                : ''
            }`}
            style={creativeSectionStyle.style}
          >
            <Heart className="w-6 h-6 mx-auto" style={{ color: primaryColor }} />
            <h2
              data-creative-element="text:thankYouHeading"
              onClick={(e) => {
                if (!isCreativeCanvas) return;
                e.stopPropagation();
                onSelectCreativeElement?.({
                  kind: 'text',
                  elementId: 'text:thankYouHeading',
                  textFieldKey: 'thankYouHeading',
                  sectionId: 'thank_you',
                  label: 'Thank You Heading',
                });
              }}
              className={`${thankYouHeadingStyle.className || headingFontClass} text-3xl sm:text-4xl font-bold ${
                isCreativeCanvas
                  ? `cursor-pointer rounded-lg px-1 transition-all ${
                      selectedCreativeElementId === 'text:thankYouHeading'
                        ? 'ring-2 ring-[#782F40]'
                        : 'hover:ring-1 hover:ring-[#B89A5E]'
                    }`
                  : ''
              }`}
              style={thankYouHeadingStyle.style}
            >
              {customHeading || `With Gratitude, ${demoData.coupleNames}`}
            </h2>
            {isCreativeCanvas && inlineCanvasField === 'thankYouNote' ? (
              <textarea
                rows={3}
                value={
                  demoData.thankYouNote ||
                  'From the bottom of our hearts, thank you for celebrating our new beginning and blessing the dreams that will shape our life together.'
                }
                onChange={(e) => onInlineTextUpdate?.('thankYouNote', e.target.value)}
                onBlur={() => setInlineCanvasField(null)}
                autoFocus
                className="w-full max-w-2xl mx-auto px-3 py-2 rounded-lg border-2 border-[#782F40] bg-white text-[#1C1412] text-sm"
              />
            ) : (
              <p
                data-creative-element="text:thankYouNote"
                onClick={(e) => {
                  if (!isCreativeCanvas) return;
                  e.stopPropagation();
                  onSelectCreativeElement?.({
                    kind: 'text',
                    elementId: 'text:thankYouNote',
                    textFieldKey: 'thankYouNote',
                    sectionId: 'thank_you',
                    label: 'Thank You Message',
                  });
                }}
                onDoubleClick={(e) => {
                  if (!isCreativeCanvas || !onInlineTextUpdate) return;
                  e.stopPropagation();
                  setInlineCanvasField('thankYouNote');
                }}
                className={`max-w-2xl mx-auto text-sm sm:text-base opacity-80 leading-relaxed ${
                  thankYouNoteStyle.className || 'font-serif-luxury italic'
                } text-xl ${
                  isCreativeCanvas
                    ? `cursor-pointer rounded-lg px-1 transition-all ${
                        selectedCreativeElementId === 'text:thankYouNote'
                          ? 'ring-2 ring-[#782F40]'
                          : 'hover:ring-1 hover:ring-[#B89A5E]'
                      }`
                    : ''
                }`}
                style={thankYouNoteStyle.style}
              >
                “{demoData.thankYouNote ||
                  'From the bottom of our hearts, thank you for celebrating our new beginning and blessing the dreams that will shape our life together.'}”
              </p>
            )}
          </section>
        );
      }

      case 'footer': {
        const footerMessageStyle = resolveCreativeTextStyleProps(
          resolvedConfig.creativeStudio,
          'footerMessage',
          isStudioPreview ? studioViewport : undefined
        );
        const footerGreeting =
          resolvedConfig.creativeStudio?.footerMessage ||
          (guestLang === 'hi' ? 'सस्नेह,' : 'With love,');
        const footerVariant = resolvedConfig.footerVariant || 'signature-classic';
        return (
          <CanvasInteractiveElement
            key="footer"
            elementId="section:footer"
            creativeConfigOverride={resolvedConfig.creativeStudio}
            viewportOverride={studioViewport}
            enableResize={false}
            selection={{
              kind: 'section',
              elementId: 'section:footer',
              sectionId: 'footer',
              label: 'Website Footer',
            }}
          >
            <footer
              data-celebration-footer="true"
              data-footer-variant={footerVariant}
              data-creative-element="section:footer"
              className={`max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 ${
                footerVariant === 'compact-minimal' ? 'py-6' : 'py-10'
              } border-t text-center space-y-3 ${creativeSectionStyle.className}`}
              style={{
                borderColor:
                  footerVariant === 'royal-emblem' ? accentColor : borderColor,
                backgroundColor:
                  footerVariant === 'royal-emblem' ? `${activeTheme.surfaceBg}AA` : undefined,
                ...creativeSectionStyle.style,
              }}
            >
            <div className="space-y-1">
              {isCreativeCanvas && inlineCanvasField === 'footerMessage' ? (
                <input
                  type="text"
                  value={footerGreeting}
                  onChange={(e) => onInlineTextUpdate?.('footerMessage', e.target.value)}
                  onBlur={() => setInlineCanvasField(null)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === 'Escape') setInlineCanvasField(null);
                  }}
                  autoFocus
                  className="px-3 py-1 rounded-lg border-2 border-[#782F40] bg-white text-[#1C1412] text-sm text-center"
                />
              ) : (
                <p
                  data-creative-element="text:footerMessage"
                  onClick={(e) => {
                    if (!isCreativeCanvas) return;
                    e.stopPropagation();
                    onSelectCreativeElement?.({
                      kind: 'text',
                      elementId: 'text:footerMessage',
                      textFieldKey: 'footerMessage',
                      sectionId: 'footer',
                      label: 'Footer Message',
                    });
                  }}
                  onDoubleClick={(e) => {
                    if (!isCreativeCanvas || !onInlineTextUpdate) return;
                    e.stopPropagation();
                    setInlineCanvasField('footerMessage');
                  }}
                  className={`${footerMessageStyle.className || 'font-serif-luxury italic'} text-sm opacity-75 ${
                    isCreativeCanvas
                      ? `cursor-pointer rounded-lg px-1.5 py-0.5 inline-block transition-all ${
                          selectedCreativeElementId === 'text:footerMessage'
                            ? 'ring-2 ring-[#782F40]'
                            : 'hover:ring-1 hover:ring-[#B89A5E]'
                        }`
                      : ''
                  }`}
                  style={footerMessageStyle.style}
                >
                  {footerGreeting}
                </p>
              )}
              <p
                className={`${headingFontClass} text-lg sm:text-xl font-bold`}
                style={{ color: activeTheme.isDarkTheme ? accentColor : primaryColor }}
              >
                {demoData.coupleNames}
              </p>
            </div>

            <div
              className="w-16 h-px mx-auto opacity-45"
              style={{ backgroundColor: accentColor }}
            />

            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-[11px] opacity-75">
              <span className="font-mono">/{routePrefix}/{demoData.slug}</span>

              {!showWhiteLabelFooter && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (!isStudioPreview) {
                          if (onOpenPlatformHome) {
                            onOpenPlatformHome();
                          } else {
                            onOpenCreateStudio();
                          }
                        }
                      }}
                      className="underline underline-offset-2 hover:opacity-100 cursor-pointer font-semibold"
                      style={{ color: activeTheme.isDarkTheme ? accentColor : primaryColor }}
                    >
                      Powered by ShagunShri
                    </button>
                    <span className="italic opacity-80">Shagun se sapno tak...</span>
                  </span>
                </>
              )}

              {!isStudioPreview && (
                <>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => {
                      setReportSubmittedMsg(null);
                      setReportModalOpen(true);
                    }}
                    className="underline underline-offset-2 hover:opacity-100 cursor-pointer"
                  >
                    Report Inappropriate Content
                  </button>
                </>
              )}
            </div>
            </footer>
          </CanvasInteractiveElement>
        );
      }

      default:
        return null;
    }
  };

  const isBlankCanvasMode =
    resolvedConfig.creativeStudio?.canvasState === 'blank_empty' ||
    Boolean(resolvedConfig.creativeStudio?.isBlankCanvas);

  const blankCanvasBlocks = useMemo(
    () =>
      [...customBlocksList]
        .filter((b) => isCreativeCanvas || b.enabled !== false)
        .sort((a, b) => (a.orderIndex ?? a.order ?? 0) - (b.orderIndex ?? b.order ?? 0)),
    [customBlocksList, isCreativeCanvas]
  );

  return (
    <div
      data-disable-animations={!effectiveAnimationsEnabled ? 'true' : 'false'}
      data-backdrop-preset={resolvedConfig.backgroundConfig?.presetId || 'clean-ivory'}
      data-backdrop-style={resolvedConfig.backgroundConfig?.styleType || 'solid'}
      data-active-animation={effectiveAnimationsEnabled ? activeAnimationId : 'disabled'}
      data-cover-layout={coverLayout}
      data-design-preset={resolvedConfig.designPresetId || ''}
      data-composition={resolvedConfig.compositionType || ''}
      data-canvas-state={isBlankCanvasMode ? 'blank_empty' : 'designed'}
      className={`min-h-screen ${bodyFontClass} ${
        resolvedConfig.fontScale === 'compact'
          ? 'text-[15px]'
          : resolvedConfig.fontScale === 'editorial'
          ? 'text-[17px]'
          : ''
      } relative ${isStudioPreview && effectiveAnimationsEnabled ? animationEntranceClass : ''}`}
      style={{ ...backgroundPatternStyle, color: textColor }}
    >
      {/* Ceremonial Royal Curtain Entrance (Non-blocking, dismissible, reduced-motion safe) */}
      {effectiveAnimationsEnabled && activeAnimationId === 'royal-curtain' && !curtainDismissed && !isStudioPreview && (
        <div
          className="border-b px-4 py-2 text-center text-xs font-semibold flex items-center justify-center gap-3 animate-soft-reveal"
          style={{
            backgroundColor: primaryColor,
            color: '#FFFFFF',
            borderColor: accentColor,
          }}
        >
          <Sparkles className="w-3.5 h-3.5" style={{ color: accentColor }} />
          <span>Shubh Aagman · Welcome to {demoData.coupleNames}’s Celebration Website</span>
          <button
            type="button"
            onClick={() => setCurtainDismissed(true)}
            className="underline text-amber-200 hover:text-white cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Owner-only Unpublished Preview Notice (Shown strictly to authorized owner viewing an unpublished draft) */}
      {!isStudioPreview && isAuthorizedOwnerOrAdmin && demoData.publicationStatus === 'draft' && (
        <div className="bg-[#FAF7F2] border-b border-[#B89A5E]/50 px-4 sm:px-6 lg:px-8 py-3">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5 text-xs">
              <div className="font-semibold text-[#782F40] flex items-center gap-2">
                <Lock className="w-3.5 h-3.5 text-[#782F40]" />
                <span>Free Preview — Private Draft</span>
              </div>
              <p className="text-[#262626]/75">
                Only you can preview /{routePrefix}/{demoData.slug}. Activate a Membership Plan (from ₹499) or add a Website Publication Credit (₹399) to publish live and enable Direct Shagun &amp; guest sharing.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {onOpenDashboard && (
                <button
                  type="button"
                  onClick={onOpenDashboard}
                  className="px-3.5 py-2 rounded-lg bg-white hover:bg-[#E4D5C3]/30 border border-[#E4D5C3] text-[#262626] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5 text-[#782F40]" />
                  <span>Back to Editor</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (demoData.id) {
                    const res = publishWeddingChanges(demoData.id);
                    if (!res.success && res.requiresUpgrade) {
                      setUpgradeReason(res.error);
                      setUpgradeModalOpen(true);
                    } else if (res.success && onSwitchCoupleSlug) {
                      onSwitchCoupleSlug(res.wedding?.slug || demoData.slug);
                    }
                  } else {
                    setUpgradeModalOpen(true);
                  }
                }}
                className="px-4 py-2 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold cursor-pointer"
              >
                Upgrade &amp; Publish Website
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Subtle Studio Draft Indicator when previewed inside Studio */}
      {isStudioPreview && !hideStudioStatusStrip && (
        <div className="px-4 py-1.5 text-[11px] font-semibold flex items-center justify-between border-b" style={{ backgroundColor: activeTheme.surfaceBg, borderColor }}>
          <span className="inline-flex items-center gap-1.5" style={{ color: primaryColor }}>
            <Eye className="w-3.5 h-3.5" />
            <span>Studio Live Preview · {activeTheme.name}</span>
          </span>
          <span className="opacity-70">{demoData.hasUnpublishedDraft ? 'Unpublished Draft Active' : 'Synced with Published'}</span>
        </div>
      )}

      {isBlankCanvasMode ? (
        <main
          data-blank-canvas="true"
          data-canvas-state="blank_empty"
          className="relative min-h-[72vh] max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6"
        >
          {blankCanvasBlocks.length === 0 ? (
            isCreativeCanvas ? (
              <div
                data-testid="blank-canvas-empty-state"
                className="min-h-[58vh] rounded-2xl border-2 border-dashed border-[#B89A5E]/65 bg-white/55 flex flex-col items-center justify-center p-8 text-center space-y-4"
              >
                <div className="w-12 h-12 rounded-2xl bg-[#782F40]/10 text-[#782F40] flex items-center justify-center">
                  <Plus className="w-6 h-6" />
                </div>
                <div className="space-y-1.5 max-w-md">
                  <h2 className={`${headingFontClass} text-2xl font-bold text-[#1C1412]`}>
                    Blank Celebration Canvas
                  </h2>
                  <p className="text-xs text-[#1C1412]/70 leading-relaxed">
                    Start freely from an empty canvas. Add headings, photographs, layouts, RSVP, Itinerary, or Gift Wishlist modules anywhere you choose.
                  </p>
                </div>
                <button
                  type="button"
                  data-testid="blank-canvas-add-element-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (onBlankCanvasAddElement) {
                      onBlankCanvasAddElement();
                    } else {
                      onInsertCustomBlockAtSlot?.('after_hero');
                    }
                  }}
                  className="px-5 py-2.5 rounded-xl bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold inline-flex items-center gap-2 shadow-sm cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Element to Canvas</span>
                </button>
              </div>
            ) : (
              <div
                data-testid="blank-canvas-empty-public"
                className="min-h-[65vh] flex flex-col items-center justify-center p-8 text-center"
              >
                {isAuthorizedOwnerOrAdmin && (
                  <p className="text-xs opacity-50">
                    Blank Canvas active — add elements inside Manual Mode to populate this celebration page.
                  </p>
                )}
              </div>
            )
          ) : (
            <div className="space-y-6">
              <CreativeCustomBlockRenderer
                blocks={blankCanvasBlocks}
                creativeConfig={resolvedConfig.creativeStudio}
                studioViewport={studioViewport}
                primaryColor={primaryColor}
                accentColor={accentColor}
                canvasBg={canvasBg}
                surfaceBg={activeTheme.surfaceBg}
                textColor={textColor}
                borderColor={borderColor}
                headingFontClass={headingFontClass}
                bodyFontClass={bodyFontClass}
                celebrationTitleDisplay={resolvedConfig.celebrationTitle || activeProfile.shortTag}
                celebrationDateDisplay={demoData.weddingDate}
                honoreeDisplayName={demoData.coupleNames}
                defaultInitials={celebrationInitials}
                galleryPhotos={demoData.gallery}
                isDarkTheme={Boolean(activeTheme.isDarkTheme)}
                isCreativeCanvas={isCreativeCanvas}
                selectedElementId={selectedCreativeElementId}
                onSelectElement={onSelectCreativeElement}
                onUpdateBlockText={onUpdateCustomBlockText}
                onMoveBlock={onMoveCustomBlock}
                onDuplicateBlock={onDuplicateCustomBlock}
                onToggleBlockVisibility={onToggleCustomBlockVisibility}
                onRemoveBlock={onRemoveCustomBlock}
                onInsertBlockAtSlot={
                  isCreativeCanvas
                    ? () =>
                        onBlankCanvasAddElement
                          ? onBlankCanvasAddElement()
                          : onInsertCustomBlockAtSlot?.('after_hero')
                    : undefined
                }
                renderFunctionalModule={renderBlankCanvasModule}
              />
            </div>
          )}
        </main>
      ) : (
        <>
          {/* Festive Top Ribbon Accent */}
          <div
            className="h-2 w-full"
            style={{
              background: `linear-gradient(90deg, ${primaryColor} 0%, ${accentColor} 50%, ${secondaryAccentColor} 100%)`,
            }}
          />

          {/* PERSONALISED CELEBRATION HEADER + LANGUAGE SWITCHER + SHARE ACTION */}
          <nav
            aria-label="Celebration navigation"
            data-celebration-header="true"
            data-nav-style={resolvedConfig.navStyle || 'ivory-sticky'}
            className={`sticky top-0 z-30 px-4 sm:px-6 lg:px-8 py-2.5 backdrop-blur-md ${
              resolvedConfig.navStyle === 'minimal-transparent'
                ? 'border-b border-transparent'
                : resolvedConfig.navStyle === 'royal-bordered'
                ? 'border-b-2'
                : resolvedConfig.navStyle === 'editorial-bar'
                ? 'border-b uppercase tracking-wide'
                : 'border-b'
            }`}
            style={{
              backgroundColor:
                resolvedConfig.navStyle === 'dark-velvet'
                  ? 'rgba(26, 16, 20, 0.94)'
                  : resolvedConfig.navStyle === 'minimal-transparent'
                  ? 'rgba(255,255,255,0.45)'
                  : `${activeTheme.surfaceBg}EB`,
              color:
                resolvedConfig.navStyle === 'dark-velvet' ? '#FAF7F2' : undefined,
              borderColor:
                resolvedConfig.navStyle === 'royal-bordered' ||
                resolvedConfig.navStyle === 'dark-velvet'
                  ? accentColor
                  : borderColor,
            }}
          >
            <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          {/* Left: Personalised Celebration Identity + Subtle Quick Navigation */}
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            {effectiveHeaderMode !== 'none' && (
              <button
                type="button"
                onClick={scrollToHeroTop}
                title={`Back to top — ${demoData.coupleNames}`}
                className="inline-flex items-center text-left min-w-0 cursor-pointer hover:opacity-90 transition-opacity focus:outline-none"
              >
                <CelebrationMonogramBadge
                  mode={effectiveHeaderMode}
                  initials={celebrationInitials}
                  celebrationDisplayName={demoData.coupleNames}
                  monogramStyle={effectiveMonogramStyle}
                  customLogoUrl={identityConfig.customLogoUrl}
                  canUseCustomLogo={entitlements.canUseCustomHeaderLogo}
                  primaryColor={primaryColor}
                  accentColor={accentColor}
                  surfaceBg={activeTheme.surfaceBg}
                  textColor={textColor}
                  isDarkTheme={Boolean(activeTheme.isDarkTheme)}
                  headingFontClass={headingFontClass}
                  size="sm"
                  showSecondaryTitleWithMonogram={
                    effectiveHeaderMode === 'monogram' || effectiveHeaderMode === 'custom_logo'
                  }
                />
              </button>
            )}

            {isModularLayout ? (
              (wishlistSectionRendered ||
                (!isPostCelebrationGiftingClosed &&
                  modularTileSections.some((s) => s.id === 'direct_shagun'))) && (
                <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar py-0.5 text-xs font-semibold">
                  {effectiveHeaderMode !== 'none' && (
                    <span className="opacity-35 hidden sm:inline" aria-hidden="true">
                      ·
                    </span>
                  )}
                  {wishlistSectionRendered && (
                    <button
                      type="button"
                      onClick={scrollToWishlistSection}
                      className={`px-2.5 py-1.5 border text-[11px] font-semibold whitespace-nowrap cursor-pointer inline-flex items-center gap-1.5 ${buttonRadiusClass}`}
                      style={{ borderColor, color: primaryColor, backgroundColor: canvasBg }}
                    >
                      <Gift className="w-3.5 h-3.5" />
                      <span>{tLabel(guestLang, 'nav_wishlist')}</span>
                    </button>
                  )}
                  {!isPostCelebrationGiftingClosed &&
                    modularTileSections.some((s) => s.id === 'direct_shagun') && (
                      <button
                        type="button"
                        onClick={() => handleOpenSectionTile('direct_shagun')}
                        className={`px-2.5 py-1.5 text-[11px] font-semibold whitespace-nowrap cursor-pointer inline-flex items-center gap-1.5 text-white ${buttonRadiusClass}`}
                        style={{ backgroundColor: primaryColor }}
                      >
                        <QrCode className="w-3.5 h-3.5" style={{ color: accentColor }} />
                        <span>{tLabel(guestLang, 'nav_gifting')}</span>
                      </button>
                    )}
                </div>
              )
            ) : (
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5 text-xs font-semibold">
                {effectiveHeaderMode !== 'none' && (
                  <span className="opacity-35 hidden sm:inline mr-1" aria-hidden="true">
                    ·
                  </span>
                )}
                {orderedEnabledSections.some((s) => s.id === 'schedule') && (
                  <a
                    href="#sec-schedule"
                    className="px-2.5 py-1 rounded-lg hover:opacity-80 whitespace-nowrap"
                    style={{ color: primaryColor }}
                  >
                    {tLabel(guestLang, 'nav_schedule')}
                  </a>
                )}
                {orderedEnabledSections.some((s) => s.id === 'venue') && (
                  <a
                    href="#sec-venue"
                    className="px-2.5 py-1 rounded-lg hover:opacity-80 whitespace-nowrap"
                  >
                    {tLabel(guestLang, 'nav_venue')}
                  </a>
                )}
                {orderedEnabledSections.some((s) => s.id === 'rsvp') && (
                  <a
                    href="#sec-rsvp"
                    className="px-2.5 py-1 rounded-lg hover:opacity-80 whitespace-nowrap"
                  >
                    {tLabel(guestLang, 'nav_rsvp')}
                  </a>
                )}
                {!privacy.disableGuestbook &&
                  orderedEnabledSections.some((s) => s.id === 'guestbook') && (
                    <a
                      href="#sec-guestbook"
                      className="px-2.5 py-1 rounded-lg hover:opacity-80 whitespace-nowrap hidden md:inline"
                    >
                      {tLabel(guestLang, 'nav_guestbook')}
                    </a>
                  )}
                {(entitlements.canUseMemoriesBook || isStudioPreview) &&
                  orderedEnabledSections.some((s) => s.id === 'memories') && (
                    <a
                      href="#sec-memories"
                      className="px-2.5 py-1 rounded-lg hover:opacity-80 whitespace-nowrap hidden md:inline"
                    >
                      {tLabel(guestLang, 'nav_memories')}
                    </a>
                  )}
                {wishlistSectionRendered && (
                  <a
                    href="#sec-wishlist-inner"
                    className="px-2.5 py-1 rounded-lg hover:opacity-80 whitespace-nowrap"
                    style={{ color: primaryColor }}
                  >
                    {tLabel(guestLang, 'nav_wishlist')}
                  </a>
                )}
                {!isPostCelebrationGiftingClosed && directShagunSectionRendered && (
                  <a
                    href="#sec-direct_shagun"
                    className="px-2.5 py-1 rounded-lg hover:opacity-80 whitespace-nowrap"
                    style={{ color: primaryColor }}
                  >
                    {tLabel(guestLang, 'nav_gifting')}
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Right: Language Switcher + Share Website Button */}
          <div className="flex items-center gap-2 shrink-0">
            {platformSettings.multilingualSupportEnabled !== false &&
              resolvedConfig.allowGuestLanguageSwitch !== false && (
                <div
                  className="inline-flex items-center rounded-lg border p-0.5 text-[11px]"
                  style={{ borderColor, backgroundColor: canvasBg }}
                >
                  <button
                    type="button"
                    onClick={() => setGuestLang('en')}
                    className={`px-2 py-0.5 rounded font-bold cursor-pointer ${
                      guestLang === 'en' ? 'text-white' : 'opacity-75'
                    }`}
                    style={guestLang === 'en' ? { backgroundColor: primaryColor } : undefined}
                  >
                    EN
                  </button>
                  <button
                    type="button"
                    onClick={() => setGuestLang('hi')}
                    className={`px-2 py-0.5 rounded font-bold cursor-pointer ${
                      guestLang === 'hi' ? 'text-white' : 'opacity-75'
                    }`}
                    style={guestLang === 'hi' ? { backgroundColor: primaryColor } : undefined}
                  >
                    हिंदी
                  </button>
                </div>
              )}

            {identityConfig.showShareButton !== false && (
              <button
                type="button"
                onClick={() => {
                  setShareLinkCopied(false);
                  setShareModalOpen(true);
                }}
                aria-label="Share celebration website"
                className={`px-2.5 sm:px-3 py-1.5 border text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:opacity-90 transition-opacity ${buttonRadiusClass}`}
                style={{
                  borderColor: accentColor,
                  backgroundColor: canvasBg,
                  color: activeTheme.isDarkTheme ? accentColor : primaryColor,
                }}
              >
                <Share2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">
                  {guestLang === 'hi' ? 'साझा करें' : 'Share'}
                </span>
              </button>
            )}
          </div>
        </div>
      </nav>

      {/* PHASE 5: POST-CELEBRATION SHOWCASE BANNER (When enabled by host) */}
      {isPostCelebrationActive && (
        <section
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6"
          aria-label="Post-Celebration Thank You Showcase"
        >
          <div
            className="rounded-2xl border-2 p-6 sm:p-8 space-y-3"
            style={{
              backgroundColor: activeTheme.surfaceBg,
              borderColor: accentColor,
            }}
          >
            <div
              className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider"
              style={{ color: primaryColor }}
            >
              <Sparkles className="w-4 h-4" />
              <span>{tLabel(guestLang, 'post_celebration_badge')}</span>
            </div>
            <h2 className={`${headingFontClass} text-2xl sm:text-4xl font-bold`}>
              {resolvedConfig.postCelebrationMode?.headline ||
                (guestLang === 'hi'
                  ? `${demoData.coupleNames} के परिवार की ओर से हार्दिक आभार`
                  : `With Heartfelt Gratitude from ${demoData.coupleNames}`)}
            </h2>
            <p className="text-xs sm:text-sm opacity-85 max-w-3xl leading-relaxed">
              {resolvedConfig.postCelebrationMode?.thankYouNote ||
                demoData.thankYouNote ||
                phase5Countdown.headlineEn}
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {isModularLayout ? (
                <>
                  {modularTileSections.some((s) => s.id === 'memories') && (
                    <button
                      type="button"
                      onClick={() => handleOpenSectionTile('memories')}
                      className={`min-h-[44px] px-4 py-2 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${buttonRadiusClass}`}
                      style={{ backgroundColor: primaryColor }}
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>{tLabel(guestLang, 'nav_memories')}</span>
                    </button>
                  )}
                  {modularTileSections.some((s) => s.id === 'guestbook') && (
                    <button
                      type="button"
                      onClick={() => handleOpenSectionTile('guestbook')}
                      className={`min-h-[44px] px-4 py-2 border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${buttonRadiusClass}`}
                      style={{ borderColor, backgroundColor: canvasBg }}
                    >
                      <MessageSquareHeart className="w-3.5 h-3.5" style={{ color: primaryColor }} />
                      <span>{tLabel(guestLang, 'nav_guestbook')}</span>
                    </button>
                  )}
                </>
              ) : (
                <>
                  <a
                    href="#sec-memories"
                    className={`px-4 py-2 text-white text-xs font-semibold inline-flex items-center gap-1.5 ${buttonRadiusClass}`}
                    style={{ backgroundColor: primaryColor }}
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>{tLabel(guestLang, 'nav_memories')}</span>
                  </a>
                  <a
                    href="#sec-guestbook"
                    className={`px-4 py-2 border text-xs font-semibold inline-flex items-center gap-1.5 ${buttonRadiusClass}`}
                    style={{ borderColor, backgroundColor: canvasBg }}
                  >
                    <MessageSquareHeart className="w-3.5 h-3.5" style={{ color: primaryColor }} />
                    <span>{tLabel(guestLang, 'nav_guestbook')}</span>
                  </a>
                </>
              )}
            </div>
          </div>
        </section>
      )}

      {/* MAIN PUBLIC CELEBRATION CONTENT */}
      {effectiveWebsiteLayout === 'premium-tab-grid' ? (
        <PremiumTabGridLayout
          demoData={demoData}
          activeTheme={activeTheme}
          resolvedConfig={resolvedConfig}
          celebrationCategoryTag={activeProfile.shortTag}
          hideVenue={privacy.hideVenue}
          heroImageUrl={heroImageUrl}
          coupleImageUrl={coupleImageUrl}
          headingFontClass={headingFontClass}
          primaryColor={primaryColor}
          accentColor={accentColor}
          secondaryAccentColor={secondaryAccentColor}
          canvasBg={canvasBg}
          textColor={textColor}
          borderColor={borderColor}
          buttonRadiusClass={buttonRadiusClass}
          cardVariantStyle={cardVariantStyle}
          animationEntranceClass={animationEntranceClass}
          effectiveAnimationsEnabled={effectiveAnimationsEnabled}
          guestLang={guestLang}
          phase5Countdown={phase5Countdown}
          fallbackCountdownDays={countdown.days}
          fallbackCountdownHours={countdown.hours}
          showCountdownBlock={orderedEnabledSections.some((s) => s.id === 'countdown')}
          showFooterBlock={orderedEnabledSections.some((s) => s.id === 'footer')}
          showWishlistBlock={orderedEnabledSections.some((s) => s.id === 'wishlist')}
          modularTileSections={modularTileSections}
          activeTileSection={activeTileSection}
          isStudioPreview={isStudioPreview}
          studioViewport={studioViewport}
          studioExpandedViewRef={studioExpandedViewRef}
          onStudioSectionSelect={onStudioSectionSelect}
          onRegisterTileRef={registerTileButtonRef}
          onOpenSection={handleOpenSectionTile}
          onCloseSection={() => handleCloseSectionTile(false)}
          renderWishlistSection={() => renderSectionBlock('wishlist')}
          renderFooterSection={() => renderSectionBlock('footer')}
          renderExpandedSectionBody={(sectionId) => renderSectionBlock(sectionId, { inModal: true })}
          isCreativeCanvas={isCreativeCanvas}
          selectedCreativeElementId={selectedCreativeElementId}
          onSelectCreativeElement={onSelectCreativeElement}
          onInlineTextUpdate={onInlineTextUpdate}
          renderCustomBlocksSlot={renderCustomBlocksSlot}
          renderOrnamentMotif={() => (
            <ThemeOrnamentMotif
              styleType={activeTheme.ornamentStyle}
              primaryColor={primaryColor}
              accentColor={accentColor}
              secondaryAccentColor={secondaryAccentColor}
              festiveMoodTag={activeTheme.festiveMoodTag}
            />
          )}
        />
      ) : effectiveWebsiteLayout === 'elegant-tile-list' ? (
        <main className="relative" data-website-layout="elegant-tile-list">
          {!(isStudioPreview && activeTileSection) && (
            <>
              {orderedEnabledSections.some((s) => s.id === 'welcome') && renderSectionBlock('welcome')}
              {renderCustomBlocksSlot('after_hero')}
              {orderedEnabledSections.some((s) => s.id === 'honoree') && renderSectionBlock('honoree')}
              {orderedEnabledSections.some((s) => s.id === 'countdown') && renderSectionBlock('countdown')}

              {renderCustomBlocksSlot('before_wishlist')}
              {orderedEnabledSections.some((s) => s.id === 'wishlist') && (
                <div id="sec-wishlist">{renderSectionBlock('wishlist')}</div>
              )}
              {renderCustomBlocksSlot('after_wishlist')}

              {modularTileSections.length > 0 && (
                <section
                  aria-label="Interactive Celebration Sections"
                  className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 ${sectionPadClass} border-b ${animationEntranceClass}`}
                  style={{ borderColor }}
                >
                  <div className="mb-6">
                    <div
                      className="text-xs font-bold uppercase tracking-wider"
                      style={{ color: primaryColor }}
                    >
                      {activeProfile.shortTag} · {demoData.weddingDate}
                    </div>
                    <h2 className={`${headingFontClass} text-3xl sm:text-4xl font-bold mt-1`}>
                      {tLabel(guestLang, 'tile_explore_sections')}
                    </h2>
                    <p className="text-xs sm:text-sm opacity-75 mt-1 max-w-2xl">
                      {tLabel(guestLang, 'tile_explore_sections_sub')}
                    </p>
                  </div>

                  <div
                    className={`grid gap-3.5 ${
                      isStudioPreview && studioViewport === 'mobile'
                        ? 'grid-cols-1'
                        : 'grid-cols-1 md:grid-cols-2'
                    }`}
                  >
                    {modularTileSections.map((sec) => {
                      const adapted = getCategoryAdaptedSectionCopy(
                        sec.id,
                        demoData.celebrationCategory,
                        guestLang
                      );
                      const catalogMeta = WEBSITE_SECTION_CATALOG.find(
                        (c) => c.id === sec.id
                      );
                      const displayTitle =
                        sec.customHeading &&
                        sec.customHeading !== catalogMeta?.defaultHeading
                          ? sec.customHeading
                          : adapted.title;
                      const displaySubtitle =
                        sec.customSubtitle &&
                        sec.customSubtitle !== catalogMeta?.defaultSubtitle
                          ? sec.customSubtitle
                          : adapted.subtitle;
                      const isDirectShagun = sec.id === 'direct_shagun';

                      return (
                        <button
                          key={sec.id}
                          ref={(node) => registerTileButtonRef(sec.id, node)}
                          type="button"
                          onClick={() => handleOpenSectionTile(sec.id)}
                          className={`group w-full min-h-[84px] p-4 sm:p-5 rounded-2xl border text-left flex items-center justify-between gap-4 cursor-pointer ${
                            effectiveAnimationsEnabled
                              ? 'transition-transform duration-200 hover:-translate-y-0.5'
                              : ''
                          }`}
                          style={{
                            ...cardVariantStyle,
                            borderColor: isDirectShagun ? accentColor : borderColor,
                          }}
                        >
                          <div className="flex items-center gap-4 min-w-0">
                            <div
                              className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
                              style={{
                                backgroundColor: isDirectShagun
                                  ? primaryColor
                                  : activeTheme.isDarkTheme
                                  ? 'rgba(255,255,255,0.1)'
                                  : `${primaryColor}14`,
                                color: isDirectShagun ? '#FFFFFF' : primaryColor,
                              }}
                            >
                              {renderWebsiteSectionTileIcon(
                                sec.safeIconId || adapted.defaultIconId,
                                'w-5 h-5'
                              )}
                            </div>
                            <div className="min-w-0 space-y-0.5">
                              <div className={`${headingFontClass} text-xl font-bold leading-snug truncate`}>
                                {displayTitle}
                              </div>
                              <p className="text-xs opacity-75 line-clamp-2">{displaySubtitle}</p>
                            </div>
                          </div>
                          <div
                            className="inline-flex items-center gap-1 text-[11px] font-semibold shrink-0"
                            style={{ color: primaryColor }}
                          >
                            <span className="hidden sm:inline">
                              {tLabel(guestLang, 'tile_open_indicator')}
                            </span>
                            <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}

              {renderCustomBlocksSlot('before_footer')}
              {orderedEnabledSections.some((s) => s.id === 'footer') && renderSectionBlock('footer')}
            </>
          )}

          {activeTileSection && (
            <div
              ref={isStudioPreview ? studioExpandedViewRef : undefined}
              role="dialog"
              aria-modal="true"
              aria-label={`Section view: ${activeTileSection}`}
              className={
                isStudioPreview
                  ? 'relative z-40 w-full min-h-[640px]'
                  : 'fixed inset-0 z-40 md:bg-black/60 md:backdrop-blur-xs md:flex md:items-center md:justify-center md:p-6'
              }
              onClick={() => {
                if (!isStudioPreview) handleCloseSectionTile(false);
              }}
            >
              <div
                className={
                  isStudioPreview
                    ? 'w-full min-h-[640px] flex flex-col'
                    : 'w-full h-full md:h-auto md:min-h-[300px] md:max-h-[90vh] md:max-w-5xl md:rounded-3xl md:border overflow-hidden flex flex-col shadow-2xl'
                }
                style={{
                  backgroundColor: canvasBg,
                  borderColor,
                  color: textColor,
                }}
                onClick={(e) => e.stopPropagation()}
              >
                <div
                  className="sticky top-0 z-10 px-4 sm:px-6 py-3 border-b flex items-center justify-between gap-3 shrink-0 backdrop-blur-md"
                  style={{
                    backgroundColor: `${activeTheme.surfaceBg}F5`,
                    borderColor,
                  }}
                >
                  <button
                    type="button"
                    onClick={() => handleCloseSectionTile(false)}
                    className={`min-h-[44px] px-3.5 py-2 border text-xs font-semibold inline-flex items-center gap-2 cursor-pointer shrink-0 ${buttonRadiusClass}`}
                    style={{
                      borderColor,
                      backgroundColor: canvasBg,
                      color: primaryColor,
                    }}
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>{tLabel(guestLang, 'tile_back_to_page')}</span>
                  </button>

                  <div className="min-w-0 text-right hidden sm:block">
                    <div className="text-[11px] font-semibold opacity-70 truncate">
                      {demoData.coupleNames}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCloseSectionTile(false)}
                    aria-label={tLabel(guestLang, 'tile_close_section')}
                    className="min-h-[44px] min-w-[44px] rounded-xl border inline-flex items-center justify-center cursor-pointer hover:opacity-80 shrink-0"
                    style={{ borderColor, backgroundColor: canvasBg }}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex-auto min-h-0 overflow-y-auto">
                  {renderSectionBlock(activeTileSection, { inModal: true })}
                </div>
              </div>
            </div>
          )}
        </main>
      ) : (
        /* CLASSIC CONTINUOUS 15-SECTION CELEBRATION RENDERER (Legacy & Opt-In Default) */
        <main data-website-layout="classic-scroll">
          {orderedEnabledSections.map((sec) => (
            <React.Fragment key={sec.id}>
              {sec.id === 'wishlist' && renderCustomBlocksSlot('before_wishlist')}
              {sec.id === 'footer' && renderCustomBlocksSlot('before_footer')}
              {renderSectionBlock(sec.id)}
              {sec.id === 'welcome' && renderCustomBlocksSlot('after_hero')}
              {sec.id === 'wishlist' && renderCustomBlocksSlot('after_wishlist')}
            </React.Fragment>
          ))}
          </main>
        )}
        </>
      )}

      {/* FLOATING VISITOR-CONSENTED BACKGROUND MUSIC WIDGET */}
      {isMusicFeatureEligible && !isStudioPreview && (
        <div
          className="fixed bottom-4 right-4 z-40 rounded-2xl border px-3.5 py-2.5 shadow-lg flex items-center gap-3 text-xs backdrop-blur-sm"
          style={{
            backgroundColor: activeTheme.surfaceBg,
            borderColor: accentColor,
            color: textColor,
          }}
        >
          <Music2 className="w-4 h-4 shrink-0" style={{ color: primaryColor }} />
          <div className="min-w-0">
            <div className="font-semibold truncate max-w-[140px]">{currentMusicTrack.title}</div>
            <div className="text-[10px] opacity-70">
              {isMusicPlaying ? 'Playing ambient loop' : isMusicMuted ? 'Muted' : 'Click play to listen'}
            </div>
          </div>
          <button
            type="button"
            onClick={handleToggleVisitorMusic}
            className={`px-2.5 py-1.5 text-white font-semibold inline-flex items-center gap-1 cursor-pointer ${buttonRadiusClass}`}
            style={{ backgroundColor: primaryColor }}
            aria-label={isMusicPlaying ? 'Pause celebration music' : 'Play celebration music'}
          >
            {isMusicPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isMusicPlaying ? 'Pause' : 'Play'}</span>
          </button>
          <button
            type="button"
            onClick={handleMuteMusic}
            className="p-1.5 rounded-lg border cursor-pointer opacity-75 hover:opacity-100"
            style={{ borderColor }}
            title="Mute audio"
          >
            {isMusicMuted || !isMusicPlaying ? (
              <VolumeX className="w-3.5 h-3.5" />
            ) : (
              <Volume2 className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      )}

      {/* REPORT INAPPROPRIATE CONTENT MODAL (Step 3 Section 17) */}
      {reportModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#FAF7F2] border border-[#E4D5C3] p-6 text-[#262626] space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-semibold text-[#782F40]">
                  Trust &amp; Safety Moderation
                </span>
                <h3 className="font-serif-luxury text-2xl font-bold">
                  Report Wedding Page (/w/{demoData.slug})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setReportModalOpen(false)}
                className="p-1.5 rounded-lg text-[#262626]/60 hover:text-[#262626] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {reportSubmittedMsg ? (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-medium space-y-2 text-center">
                <CheckCircle2 className="w-6 h-6 text-emerald-700 mx-auto" />
                <div>{reportSubmittedMsg}</div>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submitContentReport({
                    weddingId: demoData.id || 'wedding_aarav_ananya',
                    slug: demoData.slug,
                    coupleNames: demoData.coupleNames,
                    reporterEmail: reportEmail.trim() || 'anonymous.guest@shagunly.in',
                    reasonCategory: reportReasonCategory,
                    description:
                      reportDescription.trim() || 'Submitted via public wedding page report form.',
                  });
                  setReportDescription('');
                  setReportSubmittedMsg(
                    'Thank you. Your report has been logged for ShagunShri Super Admin moderation review.'
                  );
                }}
                className="space-y-3"
              >
                <div>
                  <label className="block text-xs font-semibold mb-1">Violation Category</label>
                  <select
                    value={reportReasonCategory}
                    onChange={(e) =>
                      setReportReasonCategory(
                        e.target.value as ContentReportItem['reasonCategory']
                      )
                    }
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                  >
                    <option value="Inappropriate imagery">Inappropriate imagery</option>
                    <option value="Fake/impersonated couple">Fake/impersonated couple</option>
                    <option value="Spam or misleading links">Spam or misleading links</option>
                    <option value="Other violation">Other violation</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Your Email (Optional)
                  </label>
                  <input
                    type="email"
                    value={reportEmail}
                    onChange={(e) => setReportEmail(e.target.value)}
                    placeholder="guest@example.com"
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Details *</label>
                  <textarea
                    rows={3}
                    required
                    value={reportDescription}
                    onChange={(e) => setReportDescription(e.target.value)}
                    placeholder="Describe the issue for our moderation team..."
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-lg bg-[#782F40] text-white text-xs font-semibold cursor-pointer"
                >
                  Submit Report to Super Admin
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* FULLSCREEN GALLERY LIGHTBOX MODAL */}
      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          onClick={() => setLightboxPhoto(null)}
        >
          <div
            className="max-w-4xl w-full bg-[#262626] rounded-2xl overflow-hidden border border-[#B89A5E]/40"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3 text-white border-b border-white/10">
              <div>
                <span className="text-xs text-[#B89A5E] font-semibold">{lightboxPhoto.eventTag}</span>
                <h4 className="font-serif-luxury text-xl font-bold">{lightboxPhoto.caption}</h4>
              </div>
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                className="p-1.5 rounded-lg text-white/70 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="max-h-[75vh] overflow-hidden bg-black flex items-center justify-center">
              <OptimizedPicture
                src={lightboxPhoto.url}
                alt={lightboxPhoto.caption}
                className="max-h-[75vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}

      {/* DIGITAL GUESTBOOK LEAVE A WISH MODAL */}
      {guestbookModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#FAF7F2] border border-[#E4D5C3] p-6 sm:p-7 text-[#262626] space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-semibold text-[#782F40]">Digital Guestbook</span>
                <h3 className="font-serif-luxury text-2xl font-bold">
                  Leave a Wedding Blessing for {demoData.coupleNames}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setGuestbookModalOpen(false)}
                className="p-1.5 rounded-lg text-[#262626]/60 hover:text-[#262626] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {wishSubmittedNotice ? (
              <div className="p-5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold text-center space-y-2">
                <CheckCircle2 className="w-6 h-6 text-emerald-700 mx-auto" />
                <div>{wishSubmittedNotice}</div>
              </div>
            ) : (
              <form onSubmit={handleLeaveGuestbookWish} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold mb-1">Your Name *</label>
                  <input
                    type="text"
                    required
                    value={wishGuestName}
                    onChange={(e) => setWishGuestName(e.target.value)}
                    placeholder="e.g. Sunita & Rajesh Khanna"
                    className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Relation to Host</label>
                  <input
                    type="text"
                    value={wishRelation}
                    onChange={(e) => setWishRelation(e.target.value)}
                    placeholder="e.g. Family Friends"
                    className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Your Celebration Wish *</label>
                  <textarea
                    rows={3}
                    required
                    value={wishMessage}
                    onChange={(e) => setWishMessage(e.target.value)}
                    placeholder={`Write your heartfelt wishes for ${demoData.coupleNames}...`}
                    className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                  />
                  <p className="text-[10px] text-[#262626]/60 mt-1">
                    {tLabel(guestLang, 'section_guestbook_moderation_notice')}
                  </p>
                </div>
                {wishErrorMsg && (
                  <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-900 font-medium">
                    {wishErrorMsg}
                  </div>
                )}
                <button
                  type="submit"
                  className="w-full py-3 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold cursor-pointer"
                >
                  {tLabel(guestLang, 'section_guestbook_write_btn')}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* PHASE 5: CELEBRATION MEMORIES BOOK GUEST PHOTO CONTRIBUTION MODAL */}
      {memoryModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#FAF7F2] border border-[#E4D5C3] p-6 sm:p-7 text-[#262626] space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-semibold text-[#782F40]">
                  {tLabel(guestLang, 'section_memories_title')}
                </span>
                <h3 className="font-serif-luxury text-2xl font-bold">
                  {tLabel(guestLang, 'section_memories_contribute_btn')}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setMemoryModalOpen(false)}
                className="p-1.5 rounded-lg text-[#262626]/60 hover:text-[#262626] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {memSuccessNotice ? (
              <div className="p-5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold text-center space-y-2">
                <CheckCircle2 className="w-6 h-6 text-emerald-700 mx-auto" />
                <div>{memSuccessNotice}</div>
              </div>
            ) : (
              <form onSubmit={handleGuestMemorySubmit} className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Your Name *</label>
                    <input
                      type="text"
                      required
                      value={memGuestName}
                      onChange={(e) => setMemGuestName(e.target.value)}
                      placeholder="e.g. Rohan & Aditi"
                      className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Relation</label>
                    <input
                      type="text"
                      value={memGuestRelation}
                      onChange={(e) => setMemGuestRelation(e.target.value)}
                      placeholder="e.g. College Friends"
                      className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Memory Title *</label>
                  <input
                    type="text"
                    required
                    value={memTitle}
                    onChange={(e) => setMemTitle(e.target.value)}
                    placeholder="e.g. Sangeet Night Laughter"
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Celebration Photograph (JPG, PNG, WebP · Max 5 MB) *
                  </label>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleGuestMemoryFileUpload}
                    className="w-full text-xs file:mr-3 file:px-3 file:py-1.5 file:rounded-lg file:border-0 file:bg-[#782F40] file:text-white file:text-xs file:font-semibold"
                  />
                  {memUploadingPhoto && (
                    <div className="text-[11px] text-[#782F40] mt-1">
                      Validating &amp; optimising photograph via isolated media pipeline...
                    </div>
                  )}
                  {memPhotoUrl && (
                    <div className="mt-2 rounded-lg overflow-hidden border border-[#E4D5C3] h-28 bg-white">
                      <img
                        src={memPhotoUrl}
                        alt="Memory preview"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Memory Caption &amp; Note *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={memCaption}
                    onChange={(e) => setMemCaption(e.target.value)}
                    placeholder="Share the story behind this photograph..."
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs"
                  />
                </div>
                <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-950">
                  {tLabel(guestLang, 'section_memories_moderation_notice')}
                </div>
                {memErrorMsg && (
                  <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-900 font-medium">
                    {memErrorMsg}
                  </div>
                )}
                <button
                  type="submit"
                  disabled={memUploadingPhoto}
                  className="w-full py-3 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  Submit Photo for Host Approval
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* SECTION 10: DEDICATED VIEW WISH DETAIL PANEL & PROVIDER-INDEPENDENT DIGITAL GIFTING MODAL */}
      {selectedGoal && (() => {
        const isSelectedGoalFulfilled =
          !isDirectUpiShagunModal &&
          (Boolean(selectedGoal.isFulfilled) ||
            (selectedGoal.targetAmount > 0 &&
              selectedGoal.raisedAmount >= selectedGoal.targetAmount));
        const selectedGoalRemainingInr = Math.max(
          0,
          selectedGoal.targetAmount - selectedGoal.raisedAmount
        );
        const selectedGoalProgressPct =
          selectedGoal.targetAmount > 0
            ? Math.min(
                100,
                Math.round((selectedGoal.raisedAmount / selectedGoal.targetAmount) * 100)
              )
            : 0;
        const hideDetailTarget =
          privacy.hideTargetAmounts || Boolean(selectedGoal.hideTargetPublicly);
        const hideDetailProgress =
          privacy.hideContributionProgress || Boolean(selectedGoal.hideProgressPublicly);
        const wishlistApp = normalizeWishlistAppearanceConfig(
          resolvedConfig.wishlistAppearance
        );

        return (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label={selectedGoal.title}
          data-testid="view-wish-detail-panel"
        >
          <div className="relative w-full h-full sm:h-auto sm:max-h-[92vh] max-w-2xl rounded-none sm:rounded-3xl bg-[#FAF7F2] border border-[#E4D5C3] p-5 sm:p-8 shadow-2xl text-[#262626] overflow-y-auto sm:my-6">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E4D5C3]">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#782F40]">
                    <Gift className="w-3.5 h-3.5 text-[#B89A5E]" />
                    <span>
                      {isDirectUpiShagunModal
                        ? tLabel(guestLang, 'hero_ZeroCommission')
                        : selectedGoal.category || 'Celebration Wish'}
                    </span>
                  </span>
                </div>
                <h3 className="font-serif-luxury text-2xl sm:text-3xl font-bold text-[#262626] mt-1">
                  {selectedGoal.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedGoal(null)}
                className="p-2 rounded-xl text-[#262626]/60 hover:text-[#262626] hover:bg-[#E4D5C3]/40 transition-colors cursor-pointer"
                aria-label="Close wish detail panel"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Dedicated Wish Showcase Header (Larger Photograph, Full Description, Target, Confirmed Progress & Remaining Amount) */}
            {!isDirectUpiShagunModal && (
              <div className="pt-5 pb-4 border-b border-[#E4D5C3] space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-start">
                  <div className="sm:col-span-5">
                    <div className="aspect-4/3 w-full rounded-2xl overflow-hidden border border-[#E4D5C3] bg-white shadow-xs">
                      <OptimizedPicture
                        src={selectedGoal.image}
                        alt={selectedGoal.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                  <div className="sm:col-span-7 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-serif-luxury text-xl font-bold text-[#262626]">
                        About This Wish
                      </h4>
                      {selectedGoal.externalProductUrl && (
                        <a
                          href={selectedGoal.externalProductUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#E4D5C3] bg-white text-[11px] font-semibold text-[#782F40] hover:opacity-80 shrink-0"
                        >
                          <span>Product Reference</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm text-[#262626]/85 leading-relaxed">
                      {selectedGoal.description ||
                        `A cherished wish selected by ${demoData.coupleNames} for their upcoming milestone.`}
                    </p>
                    {selectedGoal.coupleNote && (
                      <p className="text-xs italic text-[#782F40] pt-0.5">
                        Note from {demoData.coupleNames}: “{selectedGoal.coupleNote}”
                      </p>
                    )}
                  </div>
                </div>

                {/* Confirmed Funding Summary (Excludes Pending/Unverified Reports) */}
                {selectedGoal.targetAmount > 0 && (!hideDetailTarget || !hideDetailProgress) && (
                  <div
                    className="rounded-2xl bg-white border border-[#E4D5C3] p-4 space-y-3 tabular-nums"
                    data-testid="wish-detail-funding-summary"
                  >
                    <div className="grid grid-cols-3 gap-3 text-center sm:text-left">
                      {!hideDetailTarget && (
                        <div>
                          <div className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
                            Target Amount
                          </div>
                          <div className="text-sm sm:text-base font-bold text-stone-900 mt-0.5">
                            ₹{formatInr(selectedGoal.targetAmount)}
                          </div>
                        </div>
                      )}
                      {!hideDetailProgress && (
                        <div>
                          <div className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
                            Confirmed Progress
                          </div>
                          <div className="text-sm sm:text-base font-bold text-[#782F40] mt-0.5">
                            ₹{formatInr(selectedGoal.raisedAmount)} ({selectedGoalProgressPct}%)
                          </div>
                        </div>
                      )}
                      {!hideDetailTarget && !hideDetailProgress && (
                        <div>
                          <div className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
                            Remaining Amount
                          </div>
                          <div className="text-sm sm:text-base font-bold text-stone-800 mt-0.5">
                            {isSelectedGoalFulfilled
                              ? wishlistApp.fulfilledStatusLabel
                              : `₹${formatInr(selectedGoalRemainingInr)}`}
                          </div>
                        </div>
                      )}
                    </div>

                    {!hideDetailProgress && (
                      <div className="space-y-1">
                        <div className="w-full h-2 bg-stone-200/80 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${selectedGoalProgressPct}%`,
                              backgroundColor: isSelectedGoalFulfilled ? '#059669' : '#782F40',
                            }}
                          />
                        </div>
                        <p className="text-[11px] text-stone-500">
                          Confirmed funding reflects verified contributions only. Unverified guest reports remain separate until confirmed.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {contributionReceipt ? (
              <div className="py-6 space-y-5 text-center">
                <div className="w-14 h-14 rounded-full bg-amber-100 text-amber-900 flex items-center justify-center mx-auto">
                  <Clock className="w-7 h-7" />
                </div>
                <div className="space-y-1.5">
                  <div className="text-xs font-mono font-bold text-[#782F40]">
                    Ref: {contributionReceipt.transactionRef} · UTR:{' '}
                    {contributionReceipt.upiTransactionRef}
                  </div>
                  <h4 className="font-serif-luxury text-3xl font-bold text-[#262626]">
                    {tLabel(guestLang, 'gifting_pending_verification')}
                  </h4>
                  <p className="text-xs text-[#262626]/75 max-w-md mx-auto leading-relaxed">
                    {tLabel(guestLang, 'gifting_thank_you_message')}{' '}
                    <strong>{contributionReceipt.contributorName}</strong>, your contribution of{' '}
                    <strong>₹{formatInr(contributionReceipt.giftAmountInr)}</strong> has been logged
                    as <strong>Pending Verification</strong> in{' '}
                    <strong>{demoData.coupleNames}</strong>’s Digital Bahi-Khata. Clicking “I Have
                    Paid” never automatically marks a payment as verified; confirmed wishlist
                    funding increases only after host verification or a verified provider
                    notification.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-white border border-[#E4D5C3] text-left text-xs space-y-2 tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-[#262626]/70">Payment Lifecycle State</span>
                    <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-bold text-[10px] uppercase">
                      {contributionReceipt.lifecycleState || 'pending_verification'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#262626]/70">
                      Locked Recipient ({demoUpiId})
                    </span>
                    <span className="font-semibold text-[#262626]">
                      ₹{formatInr(contributionReceipt.giftAmountInr)} (100%)
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#262626]/70">ShagunShri Gift Commission (0%)</span>
                    <span className="font-semibold text-emerald-800">₹0 (0% Commission)</span>
                  </div>
                  <div className="pt-2 border-t border-[#E4D5C3] flex justify-between text-sm font-bold text-[#782F40]">
                    <span>{tLabel(guestLang, 'gifting_contribution_amount')}</span>
                    <span>₹{formatInr(contributionReceipt.totalPayableInr)}</span>
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-[11px]">
                  Phase 6 Security Notice: Payment screenshots and guest self-reports are never
                  treated as proof of payment. No real banking transaction is processed.
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedGoal(null)}
                  className="w-full py-3 rounded-lg bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  Return to {demoData.coupleNames}’s Celebration Page
                </button>
              </div>
            ) : isSelectedGoalFulfilled ? (
              <div className="py-6 space-y-4 text-center" data-testid="wish-fulfilled-detail-state">
                <div className="p-5 rounded-2xl bg-white border border-[#E4D5C3] space-y-2">
                  <p className="text-sm font-bold text-[#782F40]">
                    {wishlistApp.fulfilledStatusLabel}
                  </p>
                  <p className="text-xs text-stone-600 max-w-md mx-auto leading-relaxed">
                    This wish has been completely fulfilled with heartfelt gratitude from{' '}
                    {demoData.coupleNames}. Further contributions to this specific item are closed.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedGoal(null)}
                  className="w-full py-2.5 rounded-xl bg-[#782F40] text-white text-xs font-semibold cursor-pointer"
                >
                  Return to Celebration Website
                </button>
              </div>
            ) : isVerifyingModalSecurity ? (
              <div className="py-10 text-center space-y-3">
                <ShieldCheck className="w-8 h-8 text-[#782F40] mx-auto animate-pulse" />
                <div className="text-sm font-bold text-[#262626]">
                  Verifying Live Secure QR Lock &amp; Payment Governance...
                </div>
                <p className="text-xs text-[#262626]/70 max-w-sm mx-auto">
                  Fetching the latest payment security state before displaying recipient UPI details.
                </p>
              </div>
            ) : !isStudioPreview && (isPaymentBlocked || modalSecurityError) ? (
              <div className="py-6 space-y-4">
                <div className="p-5 rounded-2xl bg-red-50 border-2 border-red-300 text-red-950 space-y-2.5">
                  <div className="flex items-center gap-2 text-sm font-bold text-red-900">
                    <Lock className="w-5 h-5 text-red-700 shrink-0" />
                    <span>
                      {tLabel(guestLang, 'gifting_unavailable')} —{' '}
                      {giftingAvailability.blockReasonTitle}
                    </span>
                  </div>
                  <p className="text-xs text-red-900 leading-relaxed">
                    {modalSecurityError ||
                      giftingAvailability.blockReasonDetail ||
                      secureQrState?.freezeReason}
                  </p>
                  <div className="text-[11px] text-red-800 pt-1 border-t border-red-200">
                    You can still leave a heartfelt blessing for {demoData.coupleNames} in their Digital Guestbook.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedGoal(null)}
                  className="w-full py-2.5 rounded-xl bg-[#782F40] text-white text-xs font-semibold cursor-pointer"
                >
                  Close &amp; Return to Celebration Page
                </button>
              </div>
            ) : (
              <form onSubmit={handleSimulateSubmit} className="pt-4 space-y-4">
                {isStudioPreview && (
                  <div
                    className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs flex items-center gap-2.5"
                    data-testid="wish-detail-studio-preview-notice"
                  >
                    <Info className="w-4 h-4 text-[#782F40] shrink-0" />
                    <span>
                      <strong>Website Preview Mode:</strong> You can inspect wish details and full or partial contribution options below. Actual guest submissions and financial records are disabled during preview.
                    </span>
                  </div>
                )}

                {/* Phase 6: Two Independent Gifting Modes Selector (Development Sandbox) */}
                <div className="p-3.5 rounded-xl bg-white border border-[#E4D5C3] space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#782F40]">
                      Gifting Mode &amp; Applicable Instructions
                    </span>
                    <span className="text-[10px] font-mono text-[#262626]/70">
                      0% ShagunShri Gift Commission
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setModalGiftingMode('direct_upi_mode');
                        setActivePaymentRequest(null);
                        setWebhookSimulationBanner(null);
                      }}
                      className={`p-2.5 rounded-lg border text-left text-xs transition-all cursor-pointer ${
                        modalGiftingMode === 'direct_upi_mode'
                          ? 'bg-[#782F40] text-white border-[#782F40]'
                          : 'bg-[#FAF7F2] text-[#262626] border-[#E4D5C3]'
                      }`}
                    >
                      <div className="font-bold">
                        1. {tLabel(guestLang, 'gifting_mode_direct_upi')}
                      </div>
                      <div className="text-[10px] opacity-85 mt-0.5">
                        Direct recipient UPI QR · Manual host verification in Bahi-Khata
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setModalGiftingMode('third_party_verified_mode');
                        setActivePaymentRequest(null);
                        setWebhookSimulationBanner(null);
                      }}
                      className={`p-2.5 rounded-lg border text-left text-xs transition-all cursor-pointer ${
                        modalGiftingMode === 'third_party_verified_mode'
                          ? 'bg-[#1E3A8A] text-white border-[#1E3A8A]'
                          : 'bg-[#FAF7F2] text-[#262626] border-[#E4D5C3]'
                      }`}
                    >
                      <div className="font-bold">
                        2. {tLabel(guestLang, 'gifting_mode_third_party')}
                      </div>
                      <div className="text-[10px] opacity-85 mt-0.5">
                        Provider dynamic QR demo · Simulated webhook auto-reconciliation
                      </div>
                    </button>
                  </div>
                </div>

                {/* Full or Partial Contribution Quick-Select Options */}
                {!isDirectUpiShagunModal && selectedGoal.targetAmount > 0 && (
                  <div className="p-3.5 rounded-xl bg-white border border-[#E4D5C3] space-y-2.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-[#262626]">
                        Full or Partial Contribution Options
                      </span>
                      <span className="font-mono text-[11px] text-[#782F40] font-semibold tabular-nums">
                        Remaining: ₹{formatInr(selectedGoalRemainingInr)}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setGiftAmount(
                            Math.max(501, Math.round(selectedGoalRemainingInr / 2))
                          );
                          setActivePaymentRequest(null);
                        }}
                        className="px-3 py-1.5 rounded-lg border border-[#E4D5C3] bg-[#FAF7F2] text-[11px] font-semibold cursor-pointer tabular-nums"
                      >
                        Partial Contribution (50% · ₹
                        {formatInr(Math.max(501, Math.round(selectedGoalRemainingInr / 2)))})
                      </button>
                      {selectedGoalRemainingInr > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setGiftAmount(selectedGoalRemainingInr);
                            setActivePaymentRequest(null);
                          }}
                          className="px-3 py-1.5 rounded-lg border border-[#782F40]/30 bg-[#782F40]/10 text-[#782F40] text-[11px] font-bold cursor-pointer tabular-nums"
                        >
                          Fulfil Full Remaining Amount (₹{formatInr(selectedGoalRemainingInr)})
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Preset Gift Amounts: ₹501, ₹1,001, ₹2,101 and ₹5,001 + Custom */}
                <div>
                  <label className="block text-xs font-semibold text-[#262626] mb-2">
                    Step 1: {tLabel(guestLang, 'gifting_contribution_amount')} (INR)
                  </label>
                  <div className="grid grid-cols-4 gap-2 mb-2.5">
                    {PRESET_SHAGUN_AMOUNTS.map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => {
                          setGiftAmount(amt);
                          setActivePaymentRequest(null);
                        }}
                        className={`py-2 px-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer tabular-nums ${
                          giftAmount === amt
                            ? 'bg-[#782F40] text-white border-[#782F40]'
                            : 'bg-white text-[#262626] border-[#E4D5C3] hover:border-[#B89A5E]'
                        }`}
                      >
                        ₹{formatInr(amt)}
                      </button>
                    ))}
                  </div>
                  <input
                    type="number"
                    min={101}
                    max={1000000}
                    value={giftAmount}
                    onChange={(e) => {
                      setGiftAmount(Math.max(0, Number(e.target.value) || 0));
                      setActivePaymentRequest(null);
                    }}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#E4D5C3] text-sm font-semibold text-[#262626] tabular-nums focus:outline-2 focus:outline-[#782F40]"
                    placeholder="Enter custom gift amount (₹)"
                    required
                  />
                </div>

                {/* Contributor Details */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#262626] mb-1">
                      Contributor Name (Optional if Anonymous)
                    </label>
                    <input
                      type="text"
                      required={!isAnonymousGift}
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      placeholder="e.g. Priya & Rahul Verma"
                      className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs text-[#262626]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#262626] mb-1">
                      Relation to Host
                    </label>
                    <input
                      type="text"
                      value={guestRelation}
                      onChange={(e) => setGuestRelation(e.target.value)}
                      placeholder="e.g. Family Friends"
                      className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs text-[#262626]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#262626] mb-1">
                      Optional UPI Ref / UTR (For Host Reconciliation)
                    </label>
                    <input
                      type="text"
                      value={upiRefInput}
                      onChange={(e) => setUpiRefInput(e.target.value)}
                      placeholder="e.g. 433219884120"
                      className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs font-mono text-[#262626]"
                    />
                  </div>
                  <div className="flex items-end pb-1">
                    <label className="flex items-center gap-2 text-xs text-[#262626] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isAnonymousGift}
                        onChange={(e) => setIsAnonymousGift(e.target.checked)}
                        className="rounded border-[#E4D5C3] text-[#782F40]"
                      />
                      <span>Contribute anonymously on public page</span>
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#262626] mb-1">
                    Optional Blessing Message
                  </label>
                  <textarea
                    rows={2}
                    value={guestMessage}
                    onChange={(e) => setGuestMessage(e.target.value)}
                    placeholder={`Write a warm blessing for ${demoData.coupleNames}...`}
                    className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#E4D5C3] text-xs text-[#262626]"
                  />
                </div>

                {/* Step 2: Dynamic QR & 9-State Payment Lifecycle Demonstration Box */}
                <div className="p-4 rounded-xl bg-white border-2 border-[#E4D5C3] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <QrCode className="w-4 h-4 text-[#782F40]" />
                      <span className="text-xs font-bold text-[#262626]">
                        Step 2: Dynamic QR &amp; Isolated Payment Lifecycle State Machine
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleGeneratePaymentRequest}
                      className="px-3 py-1.5 rounded-lg bg-[#782F40] text-white text-[11px] font-semibold cursor-pointer"
                    >
                      {activePaymentRequest
                        ? 'Regenerate Dynamic QR Request'
                        : 'Generate Amount-Specific Dynamic QR'}
                    </button>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center gap-4">
                    <img
                      src={
                        activePaymentRequest
                          ? activePaymentRequest.dynamicQrMetadata.qrSvgDataUrl
                          : demoUpiQrDataUrl
                      }
                      alt={`Dynamic QR Demo for ${demoData.coupleNames}`}
                      className="w-32 h-32 rounded-xl border border-[#E4D5C3] p-1 bg-white shrink-0"
                    />
                    <div className="space-y-1.5 text-xs flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 text-[10px] font-bold inline-flex items-center gap-1">
                          <Lock className="w-2.5 h-2.5" />
                          <span>
                            Secure QR Lock v{secureQrState?.activeConfig?.version || 1} (
                            {demoUpiId})
                          </span>
                        </span>
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-900 text-[10px] font-mono font-bold">
                          State:{' '}
                          {activePaymentRequest
                            ? activePaymentRequest.lifecycleState.toUpperCase()
                            : 'CREATED / READY'}
                        </span>
                      </div>
                      <div className="font-bold text-[#262626]">
                        Recipient: {lockedRecipientName} · Amount: ₹{formatInr(giftAmount)}
                      </div>
                      {activePaymentRequest && (
                        <div className="text-[11px] font-mono text-[#782F40] space-y-0.5">
                          <div>
                            Request Ref: {activePaymentRequest.paymentRequestId} · Order:{' '}
                            {activePaymentRequest.providerOrderReference}
                          </div>
                          <div>
                            QR Ref: {activePaymentRequest.dynamicQrMetadata.qrReferenceId} ·
                            Expires:{' '}
                            {new Date(activePaymentRequest.expiresAtIso).toLocaleTimeString()}
                          </div>
                        </div>
                      )}
                      <p className="text-[11px] text-[#262626]/70">
                        {modalGiftingMode === 'third_party_verified_mode'
                          ? 'Third-Party Verified Mode (Simulated): Unique payment request reference generated. Use the sandbox webhook simulator below to test automatic verification or duplicate/mismatch protection.'
                          : 'Direct UPI Mode (Simulated): Amount-specific QR bound to locked recipient UPI ID. Requires manual host verification in Digital Bahi-Khata.'}
                      </p>
                    </div>
                  </div>

                  {/* Interactive Sandbox Webhook Notification Controls when a Payment Request is active */}
                  {activePaymentRequest && (
                    <div className="pt-3 border-t border-[#E4D5C3] space-y-2">
                      <div className="text-[11px] font-bold text-[#1E3A8A]">
                        Sandbox Payment Notification Simulator (Test Lifecycle Transitions):
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleTriggerModalWebhookScenario('valid_verified')}
                          className="px-2.5 py-1 rounded bg-emerald-700 text-white text-[11px] font-semibold cursor-pointer"
                        >
                          Simulate Provider Verified Webhook
                        </button>
                        <button
                          type="button"
                          onClick={() => handleTriggerModalWebhookScenario('duplicate_event')}
                          className="px-2.5 py-1 rounded bg-amber-700 text-white text-[11px] font-semibold cursor-pointer"
                        >
                          Simulate Duplicate Notification (No Double Credit)
                        </button>
                        <button
                          type="button"
                          onClick={() => handleTriggerModalWebhookScenario('wrong_amount')}
                          className="px-2.5 py-1 rounded bg-rose-700 text-white text-[11px] font-semibold cursor-pointer"
                        >
                          Simulate Amount Mismatch
                        </button>
                        <button
                          type="button"
                          onClick={() => handleTriggerModalWebhookScenario('wrong_recipient')}
                          className="px-2.5 py-1 rounded bg-rose-800 text-white text-[11px] font-semibold cursor-pointer"
                        >
                          Simulate Recipient Hash Mismatch
                        </button>
                        <button
                          type="button"
                          onClick={() => handleTriggerModalWebhookScenario('failed')}
                          className="px-2.5 py-1 rounded bg-slate-700 text-white text-[11px] font-semibold cursor-pointer"
                        >
                          Simulate Payment Failure
                        </button>
                      </div>
                      {webhookSimulationBanner && (
                        <div
                          className={`p-2.5 rounded-lg border text-[11px] font-medium ${
                            webhookSimulationBanner.accepted &&
                            webhookSimulationBanner.resultingState === 'verified'
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                              : 'bg-amber-50 border-amber-300 text-amber-950'
                          }`}
                        >
                          <div className="font-bold">
                            Lifecycle State →{' '}
                            {webhookSimulationBanner.resultingState.toUpperCase()} (Code:{' '}
                            {webhookSimulationBanner.rejectionCode})
                          </div>
                          <div>{webhookSimulationBanner.summaryMessage}</div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Section 11: Transaction Fee Transparency Box */}
                <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-1 text-xs tabular-nums">
                  <div className="flex items-center justify-between text-[#262626]">
                    <span>Intended Recipient Gift Amount (100% Host Allocation)</span>
                    <span className="font-bold">₹{formatInr(feeBreakdown.coupleAllocation)}</span>
                  </div>
                  <div className="flex items-center justify-between text-emerald-800 font-semibold">
                    <span>ShagunShri Platform Gift Commission (0%)</span>
                    <span>₹0 (0% Commission)</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[#262626]/70 pt-1 border-t border-emerald-200/70">
                    <span>Third-Party Provider Transaction Charges &amp; Taxes</span>
                    <span>
                      {modalGiftingMode === 'direct_upi_mode'
                        ? 'Direct Bank-to-Bank UPI (NPCI Rules)'
                        : 'TBD Pending Final Provider Selection'}
                    </span>
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-[#E4D5C3]/35 text-[11px] text-[#262626]/80 flex items-start gap-2">
                  <Info className="w-4 h-4 text-[#782F40] shrink-0 mt-0.5" />
                  <span>
                    <strong>Section 7 Safety Rule:</strong> Clicking “I Have Paid” below records a{' '}
                    <strong>Pending Verification</strong> entry in Digital Bahi-Khata and{' '}
                    <strong>never</strong> automatically marks a payment as verified. Payment
                    screenshots are not accepted as proof of payment.
                  </span>
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setSelectedGoal(null)}
                    className="px-4 py-2.5 rounded-lg border border-[#E4D5C3] text-xs font-semibold text-[#262626] hover:bg-white cursor-pointer"
                  >
                    {isStudioPreview ? 'Close Wish Preview' : 'Cancel'}
                  </button>
                  <button
                    type="submit"
                    disabled={isStudioPreview}
                    className="px-6 py-2.5 rounded-lg bg-[#782F40] hover:bg-[#5E2331] disabled:opacity-55 disabled:cursor-not-allowed text-white text-xs font-semibold cursor-pointer tabular-nums"
                  >
                    {isStudioPreview
                      ? `Preview Only · Submissions Disabled (₹${formatInr(giftAmount)})`
                      : `I Have Paid · Report for Verification (₹${formatInr(giftAmount)})`}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
        );
      })()}

      {/* Share Celebration Website Modal */}
      {shareModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Share Celebration Website"
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShareModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border shadow-2xl p-6 space-y-4"
            style={{
              backgroundColor: activeTheme.surfaceBg,
              borderColor: accentColor,
              color: textColor,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <CelebrationMonogramBadge
                  mode={effectiveHeaderMode === 'none' ? 'monogram' : effectiveHeaderMode}
                  initials={celebrationInitials}
                  celebrationDisplayName={demoData.coupleNames}
                  monogramStyle={effectiveMonogramStyle}
                  customLogoUrl={identityConfig.customLogoUrl}
                  canUseCustomLogo={entitlements.canUseCustomHeaderLogo}
                  primaryColor={primaryColor}
                  accentColor={accentColor}
                  surfaceBg={activeTheme.surfaceBg}
                  textColor={textColor}
                  isDarkTheme={Boolean(activeTheme.isDarkTheme)}
                  headingFontClass={headingFontClass}
                  size="sm"
                  showSecondaryTitleWithMonogram={false}
                />
                <div className="min-w-0">
                  <h3 className={`${headingFontClass} text-xl font-bold truncate`}>
                    {celebrationShareMeta.privacyRedacted
                      ? 'Share Private Invitation Link'
                      : `Share ${demoData.coupleNames}`}
                  </h3>
                  <p className="text-xs opacity-75">
                    {celebrationShareMeta.privacyRedacted
                      ? 'Guest privacy active — shared preview omits personal names & venue.'
                      : 'Invite family & friends directly to this celebration website.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShareModalOpen(false)}
                aria-label="Close share dialog"
                className="p-1.5 rounded-lg border cursor-pointer hover:opacity-80 shrink-0"
                style={{ borderColor }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div
              className="p-3.5 rounded-xl border space-y-1.5 text-xs"
              style={{ borderColor, backgroundColor: canvasBg }}
            >
              <div className="text-[10px] font-bold uppercase tracking-wider opacity-60">
                Link Preview Card
              </div>
              <div className="font-bold text-sm" style={{ color: primaryColor }}>
                {celebrationShareMeta.whatsappPreview.title}
              </div>
              <p className="text-[11px] opacity-80 leading-relaxed">
                {celebrationShareMeta.whatsappPreview.description}
              </p>
              <div className="font-mono text-[11px] opacity-65 truncate">
                {shareDisplayUrl}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={() => {
                  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
                    void navigator.clipboard.writeText(shareDisplayUrl);
                  }
                  setShareLinkCopied(true);
                }}
                className={`flex-1 py-2.5 px-4 border text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer ${buttonRadiusClass}`}
                style={{
                  borderColor,
                  backgroundColor: canvasBg,
                  color: textColor,
                }}
              >
                {shareLinkCopied ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-600" />
                    <span>Link Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Copy Celebration Link</span>
                  </>
                )}
              </button>

              <a
                href={whatsappShareHref}
                target="_blank"
                rel="noopener noreferrer"
                className={`flex-1 py-2.5 px-4 text-xs font-semibold text-white inline-flex items-center justify-center gap-2 ${buttonRadiusClass}`}
                style={{ backgroundColor: '#15803D' }}
              >
                <ExternalLink className="w-4 h-4" />
                <span>Share on WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {!isStudioPreview && (
        <UpgradeToPublishModal
          isOpen={upgradeModalOpen}
          wedding={demoData}
          reasonMessage={upgradeReason}
          onClose={() => setUpgradeModalOpen(false)}
          onPublished={(updated) => {
            setUpgradeModalOpen(false);
            if (onSwitchCoupleSlug && updated?.slug) {
              onSwitchCoupleSlug(updated.slug);
            }
          }}
        />
      )}
    </div>
  );
};
